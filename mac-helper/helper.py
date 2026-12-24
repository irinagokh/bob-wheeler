#!/usr/bin/env python3
"""THE MAC HELPER: listens to Claude, tells the cube, plays the sounds.

  Claude Code does something -> its hook sends a note here -> this program picks one of the five signals
  -> one word goes down the cable -> the cube says "playing <scene>" -> this program plays that scene's sound

Colours: tell Claude "this project is pink" once, and every thread in that folder makes the helper pink from then on.
"This thread is green" does it for one thread only. Anything you never named stays blue. Kept in colours.json here.

It uses only what Python already has, so there is nothing to install. Nothing leaves this Mac.
Start it with "Start My helper.command", stop it by closing that window. It never starts by itself.

Any other app can send a signal too:   curl -d done http://127.0.0.1:47823/signal
A signal can have a colour:          curl -d "done pink" http://127.0.0.1:47823/signal
Its own life, with sound or quiet:   curl -d show http://127.0.0.1:47823/life     (or: quiet)
Words: asked, working, needs-you, done, big-done, wrong, special, rest, tap, or life <scene>
While Claude is working, big-done and special are kept for the end and shown in place of "done".
"""
import glob, http.server, json, os, re, select, subprocess, sys, termios, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
SETTINGS = {
    "sound": True, "volume": 1.0,
    "private_life": "quiet",     # "quiet" = its own life has sound only when you tap; "show" = one scene after another, with sound
    "tick_rounds": 3,            # the clock ticks for this many 8-second rounds, then works on quietly
    "knock_rounds": 2,           # it knocks this many times, then waits quietly
    "big_after_minutes": 5,      # work that took at least this long gets the big "done"...
    "big_every": 4,              # ...and so does every 4th thing that gets finished (0 = never)
    "colours": {"blue": "3A49EC-EE2A6B-D4EE68", "pink": "FF5FA2-D4EE68-7F92FF", "green": "D4EE68-3A49EC-FF5FA2"},   # body - arms and wheel - details: the three colours trade places
    "forget_after_minutes": 8,   # you pressed Esc: Claude doesn't tell us, so stop showing "working" after this
}
try:
    with open(os.path.join(HERE, "settings.json")) as f: SETTINGS.update(json.load(f))
except FileNotFoundError: pass
TRACKS = os.environ.get("HELPER_TRACKS") or os.path.join(HERE, "../sounds/tracks")
PLAYER = os.environ.get("HELPER_PLAYER") or "afplay"
PORT = int(os.environ.get("HELPER_PORT") or 47823)
WORDS = {"asked", "working", "needs-you", "done", "big-done", "wrong", "special", "rest", "tap"}

def log(*a): print(time.strftime("%H:%M:%S"), *a, flush=True)


class Colours:
    """Which project or thread has which colour. A thread's own colour wins over its project's."""
    FILE = os.environ.get("HELPER_COLOURS") or os.path.join(HERE, "colours.json")
    def __init__(self):
        try:
            with open(self.FILE) as f: self.known = json.load(f)
        except (FileNotFoundError, ValueError): self.known = {}
        self.ask = re.compile(r"\b(?:make )?this (project|thread)(?: is|'s|\u2019s)?(?: now)? (" + "|".join(map(re.escape, SETTINGS["colours"])) + r")\b", re.I)
    def listen(self, text, sid, folder):
        if len(text) > 4000: return                    # a long paste isn't you naming a colour
        for kind, name in self.ask.findall(text):
            self.known["thread " + sid if kind.lower() == "thread" else "project " + folder] = name.lower(); log("this", kind.lower(), "is now", name.lower())
            with open(self.FILE + ".new", "w") as f: json.dump(self.known, f, indent=2)
            os.replace(self.FILE + ".new", self.FILE)
    def of(self, sid, folder): return self.hex(self.known.get("thread " + sid) or self.known.get("project " + folder))
    @staticmethod
    def hex(name): return SETTINGS["colours"].get(name) or SETTINGS["colours"].get("blue", "3A49EC-EE2A6B-D4EE68")


class Sound:
    """One sound at a time: a new scene stops the last one's sound."""
    def __init__(self): self.proc, self.rounds = None, {}
    def stop(self):
        if self.proc and self.proc.poll() is None: self.proc.terminate()
        self.proc = None
    def scene(self, name, tapped, again):
        self.stop()
        if name.endswith(".in"): return               # only on its way in: the sound starts with the scene itself
        self.rounds = {name: self.rounds.get(name, 0) + 1} if again else {name: 1}
        path = os.path.join(TRACKS, name + ".wav")
        if not SETTINGS["sound"] or not os.path.exists(path): return
        limit = {"working": SETTINGS["tick_rounds"], "needs-you": SETTINGS["knock_rounds"]}.get(name)
        if limit is not None:
            if self.rounds[name] > limit: return
        elif name not in WORDS and not tapped and SETTINGS["private_life"] != "show": return
        try: self.proc = subprocess.Popen([PLAYER, "-v", str(SETTINGS["volume"]), path], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except OSError as e: log("can't play sound:", e)


class Cube:
    """The cable. If the cube is unplugged, keep looking for it and carry on when it's back."""
    def __init__(self, sound, on_ready, on_scene):
        self.on_scene = on_scene
        self.fd, self.lock, self.sound, self.on_ready, self.was, self.scene = None, threading.Lock(), sound, on_ready, None, None
        threading.Thread(target=self.run, daemon=True).start()
    def open(self):
        for p in [os.environ["HELPER_CABLE"]] if os.environ.get("HELPER_CABLE") else sorted(glob.glob("/dev/cu.usbmodem*") + glob.glob("/dev/cu.wchusbserial*")):
            try:
                fd = os.open(p, os.O_RDWR | os.O_NOCTTY | os.O_NONBLOCK); a = termios.tcgetattr(fd)
                a[0] = a[1] = a[3] = 0; a[2] = termios.CS8 | termios.CREAD | termios.CLOCAL; a[4] = a[5] = termios.B115200
                a[6][termios.VMIN] = a[6][termios.VTIME] = 0
                termios.tcsetattr(fd, termios.TCSANOW, a); termios.tcflush(fd, termios.TCIFLUSH); return fd, p
            except (OSError, termios.error) as e:
                if self.was != str(e): self.was = str(e); log("can't use", p, "-", e)
        return None, None
    def send(self, word, quiet=False):
        with self.lock:
            if self.fd is None: return False
            try: os.write(self.fd, (word + "\n").encode())
            except OSError: return False
        if not quiet: log("to the cube:", word)
        return True
    def run(self):
        buf, hello = b"", 0
        while True:
            if self.fd is None:
                fd, p = self.open()
                if fd is None: time.sleep(2); continue
                self.fd, buf, self.was = fd, b"", None; log("cube found on", p); time.sleep(.3); self.send("hello", True); self.send("?", True); self.on_ready()
            if time.time() - hello > 15: hello = time.time(); self.send("hello", True)
            try:
                if not select.select([self.fd], [], [], .5)[0]: continue
                got = os.read(self.fd, 512)
                if not got: raise OSError("unplugged")
            except OSError as e:
                log("cube gone:", e); self.sound.stop()
                with self.lock: os.close(self.fd); self.fd = None
                continue
            buf += got
            while b"\n" in buf:
                line, buf = buf.split(b"\n", 1); self.heard(line.decode(errors="replace").strip())
    def heard(self, s):
        if s in ("", "ok"): return
        log("cube:", s); w = s.split()
        if w[0] in ("playing", "again") and len(w) > 1: self.scene = w[1]; self.sound.scene(w[1], "tapped" in w, w[0] == "again"); self.on_scene(w[1])
        elif s == "helper ready": self.on_ready()
        # show mode: a short breath, then the next scene. The cube ignores this while it has work to show.
        if w[0] == "playing" and w[1:2] == ["rest"]: self.show_next(1.5)
    def show_next(self, after):
        if SETTINGS["private_life"] != "show": return
        def go():
            if SETTINGS["private_life"] == "show" and self.scene == "rest": self.send("tap", True)
        t = threading.Timer(after, go); t.daemon = True; t.start()


class Work:
    """Turns what Claude Code reports into signals. Several Claude windows are added up:
    one that needs you beats one that is working, and that beats resting."""
    NEEDS = {"permission_prompt", "elicitation_dialog", "elicitation_url_dialog", "agent_needs_input"}
    def __init__(self):
        self.s, self.shown, self.finish, self.lock, self.cube, self.count = {}, "rest", None, threading.RLock(), None, 0
        self.colours, self.colour = Colours(), None
    def mood(self):
        m = [x["mood"] for x in self.s.values()]; return "needs-you" if "needs-you" in m else "working" if "working" in m else "rest"
    def busy(self, m):                                 # the colours of everything in this state, each once
        return list(dict.fromkeys(x["colour"] for x in self.s.values() if x["mood"] == m))
    def state(self, m, colour=None):
        self.shown, self.colour = m, colour; self.cube.send(m if m == "rest" else f"{m} {colour}")
    def show(self, once=None, colour=None):
        with self.lock:
            if once: self.cube.send(f"{once} {colour or Colours.hex(None)}")
            m = self.mood(); c = self.busy(m) if m != "rest" else [None]
            if m != self.shown or once or self.colour not in c: self.state(m, colour if colour in c else c[0])
    def turn(self, scene):                             # several at once: a different colour every round
        with self.lock:
            c = self.busy(scene) if scene == self.shown and scene != "rest" else []
            if len(c) > 1: self.state(scene, c[(c.index(self.colour) + 1) % len(c)] if self.colour in c else c[0])
    def resend(self):
        with self.lock:
            self.shown = self.colour = None
            if self.cube and self.mood() != "rest": self.show()
            else: self.shown = "rest"
    def hook(self, d):
        e, sid, now = d.get("hook_event_name"), d.get("session_id", "?"), time.time()
        with self.lock:
            x = self.s.setdefault(sid, {"mood": "rest", "since": now, "last": now, "folder": d.get("cwd") or "?"}); x["last"] = now
            if e == "UserPromptSubmit": self.colours.listen(d.get("prompt") or "", sid, x["folder"])
            x["colour"] = c = self.colours.of(sid, x["folder"])
            if e == "UserPromptSubmit": x.update(mood="working", since=now); self.show("asked", c)
            elif e in ("PermissionRequest", "Elicitation") or e == "PreToolUse" and d.get("tool_name") in ("AskUserQuestion", "ExitPlanMode") or e == "Notification" and d.get("notification_type") in self.NEEDS:
                x["mood"] = "needs-you"; self.show()
            elif e in ("PreToolUse", "PostToolUse", "PostToolUseFailure"):
                if x["mood"] != "working":
                    if x["mood"] == "rest": x["since"] = now
                    x["mood"] = "working"; self.show()
            elif e == "Stop" and x["mood"] != "rest":
                x["mood"] = "rest"; self.count += 1; every = SETTINGS["big_every"]
                big = now - x["since"] >= SETTINGS["big_after_minutes"] * 60 or every and self.count >= every
                once, self.finish = self.finish or ("big-done" if big else "done"), None
                if once == "big-done": self.count = 0
                self.show(once, c)
            elif e == "StopFailure": x["mood"], self.finish = "rest", None; self.show("wrong", c)
            elif e == "SessionEnd": self.s.pop(sid, None); self.show()
    def signal(self, w):
        with self.lock:
            name = w.split()[-1]; c = Colours.hex(name)
            if name in SETTINGS["colours"]: w = w[:-len(name)].strip()
            app = {"mood": w, "since": time.time(), "last": time.time(), "colour": c}
            if w in ("big-done", "special") and self.mood() != "rest": self.finish = w; log("kept for the end:", w); return
            if w in ("rest", "working", "needs-you"):
                self.s.pop("app", None)
                if w != "rest": self.s["app"] = app
                self.show()
            elif w in ("asked", "done", "big-done", "wrong"):
                if w == "asked": self.s["app"] = {**app, "mood": "working"}
                else: self.s.pop("app", None)
                self.show(w, c)
            else: self.cube.send(f"{w} {c}" if w == "special" else w)
    def tidy(self):
        while True:
            time.sleep(20)
            with self.lock:
                old = time.time() - SETTINGS["forget_after_minutes"] * 60
                for x in self.s.values():
                    if x["mood"] == "working" and x["last"] < old: x["mood"] = "rest"
                self.show()


def main():
    sound, work = Sound(), Work()
    class Ear(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            body = self.rfile.read(min(int(self.headers.get("Content-Length") or 0), 5_000_000)); code = 204
            try:
                if self.path == "/hook": work.hook(json.loads(body))
                elif self.path == "/signal":
                    w = body.decode().strip()
                    if w.rsplit(" ", 1)[0] in WORDS and w.split()[-1] in SETTINGS["colours"] or w in WORDS or w.startswith("life ") and w[5:].replace("-", "").isalpha(): work.signal(w)
                    else: code = 400
                elif self.path == "/life":
                    w = body.decode().strip()
                    if w in ("show", "quiet"): SETTINGS["private_life"] = w; log("its own life:", w); work.cube.show_next(0)
                    else: code = 400
                else: code = 404
            except Exception as e: log("couldn't read that:", repr(e)); code = 400
            self.send_response(code); self.end_headers()
        def log_message(self, *a): pass
    try: ear = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Ear)
    except OSError: sys.exit("Another helper is already running on this Mac. Stop that one first, then start this one again.")
    work.cube = Cube(sound, work.resend, work.turn)
    threading.Thread(target=work.tidy, daemon=True).start()
    log("My helper is listening. Close this window to stop it.")
    try: ear.serve_forever()
    except KeyboardInterrupt: pass
    finally: sound.stop()

if __name__ == "__main__": main()
