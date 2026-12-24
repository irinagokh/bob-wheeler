"""Tests the Mac helper against a pretend cube (firmware/test/sim). No Mac, cube or sound needed.
use: python3 test_helper.py <sim> <helper.bin> 1   (work signals)   and the same with 2   (colours and private life)"""
import json, os, pty, subprocess, sys, tempfile, threading, time, tty, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); sim, book, part = sys.argv[1:4]; port = "4799" + part; tmp = tempfile.mkdtemp()
m, s = pty.openpty(); tty.setraw(s); tty.setraw(m)
cube = subprocess.Popen([sim, book, "live"], stdin=m, stdout=m)
fake = tmp + "/player"; open(fake, "w").write(f'#!/bin/bash\necho "$(basename "$3")" >> {tmp}/heard\nexec sleep 30\n'); os.chmod(fake, 0o755); open(tmp + "/heard", "w")
env = {**os.environ, "HELPER_CABLE": os.ttyname(s), "HELPER_PLAYER": fake, "HELPER_PORT": port, "HELPER_COLOURS": tmp + "/colours.json"}
h = subprocess.Popen([sys.executable, HERE + "/helper.py"], env=env, stdout=subprocess.PIPE, text=True); L = []
threading.Thread(target=lambda: [L.append(x.strip()) for x in h.stdout], daemon=True).start()
def post(path, b): 
    try: return urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{port}" + path, b.encode()), timeout=3).status
    except urllib.error.HTTPError as e: return e.code
def hook(e, sid="a", **k): return post("/hook", json.dumps({"hook_event_name": e, "session_id": sid, **k}))
def wait(text, secs, since=0):
    end = time.time() + secs
    while time.time() < end:
        if any(x.endswith(text) if text.startswith('playing') else text in x for x in L[since:]): return
        time.sleep(.02)
    raise SystemExit(f"FAILED: never saw '{text}'\n" + "\n".join(L))
def heard(): return open(tmp + "/heard").read().split()
def never(text, since): assert not any(text in x for x in L[since:]), (text, L[since:])
try:
    wait("cube found", 5); wait("ok helper", 5)
    if part == "1":
        n = len(L); hook("UserPromptSubmit"); wait("playing asked", 1.5, n); wait("playing working", 5, n); print("ok  you ask -> asked, then working")
        n = len(L); hook("PreToolUse", tool_name="Bash"); hook("PostToolUse", tool_name="Bash"); hook("PostToolUseFailure", tool_name="Bash"); time.sleep(.4); never("to the cube", n); print("ok  ordinary steps change nothing")
        n = len(L); hook("PreToolUse", tool_name="AskUserQuestion"); wait("playing needs-you", 2, n); print("ok  a question -> needs-you")
        n = len(L); hook("PostToolUse", tool_name="AskUserQuestion"); wait("playing working", 2, n); print("ok  answered -> working")
        n = len(L); post("/signal", "tap"); time.sleep(.5); never("playing", n); print("ok  a tap while working hides nothing")
        n = len(L); hook("UserPromptSubmit", "b"); wait("playing asked", 2, n); hook("Stop", "b"); wait("playing done", 6, n); k = len(L); wait("playing working", 8, k); print("ok  one of two finishes -> done, then still working")
        n = len(L); post("/signal", "special"); wait("kept for the end", 1, n); hook("Stop"); wait("playing special", 3, n); wait("playing rest", 11, n); never("playing done", n); print("ok  special is kept for the end and replaces done")
        n = len(L); hook("Stop"); time.sleep(.4); never("to the cube", n); print("ok  a second stop does nothing")
        n = len(L); post("/signal", "life hero"); wait("playing hero tapped", 2, n); print("ok  another app can pick a scene")
        n = len(L); post("/signal", "working pink"); wait("colour FF5FA2", 2, n); post("/signal", "rest"); wait("colour 3A49EC", 3, n); print("ok  another app can use a colour")
        n = len(L); hook("UserPromptSubmit"); wait("playing asked", 1, n); hook("StopFailure"); wait("playing wrong", 4, n); print("ok  its own life gives way at once, failure -> wrong")
        time.sleep(.3); H = heard(); assert [x[:-4] for x in H][:11] == ["asked","working","needs-you","working","asked","done","working","special","hero","asked","wrong"], H; print("ok  the right sounds, in order")
    if part == "2":
        # three projects, three colours
        P, G = "FF5FA2", "D4EE68"
        n = len(L); hook("UserPromptSubmit", "p1", cwd="/two", prompt="Hi, this project is pink. Write a plan"); wait("colour " + P, 1, n); wait("playing asked", 1, n); print("ok  'this project is pink' -> pink straight away")
        hook("UserPromptSubmit", "g1", cwd="/three", prompt="This project is green"); wait("colour " + G, 5, n); wait("playing working", 6, n); k = len(L)
        wait("colour " + P, 18, k); wait("colour " + G, 18, k); print("ok  two at work -> pink and green take turns")
        n = len(L); hook("PreToolUse", "p1", tool_name="AskUserQuestion"); wait("colour " + P, 2, n); wait("playing needs-you", 2, n); never("colour " + G, n); print("ok  pink needs you -> it knocks in pink")
        n = len(L); hook("Stop", "g1"); wait("colour " + G, 2, n); wait("playing done", 2, n); k = len(L); wait("colour " + P, 7, k); wait("playing needs-you", 2, k); print("ok  green finishes -> green kiss, then pink still needs you")
        n = len(L); hook("Stop", "p1"); hook("UserPromptSubmit", "p2", cwd="/two", prompt="hello"); wait("playing done", 3, n); wait("playing asked", 7, n); never("colour 3A", n); print("ok  a new thread in the pink project is pink too")
        hook("Stop", "p2"); hook("UserPromptSubmit", "p2", cwd="/two"); k = len(L); hook("Stop", "p2"); wait("playing big-done", 12, k); print("ok  a 4th finish -> bodybuilder"); wait("colour 3A49EC", 14, k); print("ok  nothing left -> its own blue"); assert json.load(open(tmp + "/colours.json")) == {"project /two": "pink", "project /three": "green"}
        n = len(L); post("/life", "show"); wait("tapped", 4, n); print("ok  sound mode starts the next scene")
        n = len(L); hook("UserPromptSubmit"); hook("Stop"); wait("playing done", 5, n); wait("tapped", 16, n); print("ok  after work, its private life carries on by itself"); post("/life", "quiet")
        assert post("/life", "loud") == 400 and post("/signal", "nonsense") == 400 and post("/hook", "{") == 400; print("ok  nonsense is refused")
    never("BUG", 0); assert cube.poll() is None and h.poll() is None; print("ALL GOOD")
finally: h.kill(); cube.kill(); subprocess.run(["pkill", "-f", fake])
