// THE HELPER'S BRAIN: which scene plays now, and what comes next.
// Nothing in this file knows about screens or cables, so it can be tested on any computer
// (firmware/test/sim.cpp does that).
//
// The rules:
//   - five signals mean something about your work: asked, working, needs-you, done (or big-done), wrong
//   - "special" is the unlocked boxing move
//   - "rest" means there is nothing to report: then the helper lives its own life, one scene after another
//   - tapping the glass changes the scene, but only while it is resting: a tap never hides a work signal
#pragma once
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// ---------- the picture book (made by tools/make_book.py) ----------
constexpr int W = 240, PIXELS = W * W, COLOURS = 64, MAX_PARTS = 48;
enum Kind : uint8_t { REST = 0, WORK = 1, SPECIAL = 2, LIFE = 3 };
struct Part { char name[20]; uint8_t kind, loop; uint16_t frames; uint32_t first; uint16_t busyFrom, busyTo; };   // 32 bytes
struct Frame { uint32_t at, info; int16_t gx, gy; };                                                               // 12 bytes
static_assert(sizeof(Part) == 32 && sizeof(Frame) == 12, "book layout");
struct Book {
  uint16_t nParts = 0; uint32_t nFrames = 0;
  const Part* part = nullptr; const Frame* frame = nullptr;
  const uint8_t *grain = nullptr, *palette = nullptr, *data = nullptr;
  // every number is checked, so a half-written book is refused and never crashes the cube
  bool open(const uint8_t* p, size_t size) {
    if (size < 32 || memcmp(p, "HELPER3", 8) != 0) return false;
    uint32_t total; memcpy(&nParts, p + 8, 2); memcpy(&nFrames, p + 12, 4); memcpy(&total, p + 16, 4);
    if (!nParts || nParts > MAX_PARTS || nFrames > 20000 || total > size) return false;
    size_t at = 32; grain = p + at; at += 128 * 128;
    part = (const Part*)(p + at); at += nParts * sizeof(Part);
    palette = p + at; at += nParts * COLOURS * 8;
    frame = (const Frame*)(p + at); at += nFrames * sizeof(Frame);
    if (at > total) return false;
    data = p + at; size_t room = total - at;
    for (int i = 0; i < nParts; i++) if (part[i].name[19] || !part[i].frames || part[i].first + part[i].frames > nFrames) return false;
    for (uint32_t i = 0; i < nFrames; i++) if (frame[i].at > room || (frame[i].info & 0xFFFFFF) > room - frame[i].at) return false;
    return find("rest") >= 0;
  }
  int find(const char* n) const { for (int i = 0; i < nParts; i++) if (!strcmp(part[i].name, n)) return i; return -1; }
};

// ---------- which colour goes where ----------
// The drawing uses three strong colours. A look says what each becomes, so they can trade places:
// body (drawn blue), arms and wheel (drawn pink), details and props (drawn lime).
struct Look {
  uint32_t body = 0x3A49EC, arms = 0xEE2A6B, detail = 0xD4EE68;       // its own colours
  bool operator==(const Look& o) const { return body == o.body && arms == o.arms && detail == o.detail; }
  bool operator!=(const Look& o) const { return !(*this == o); }
  bool read(const char* s) {                       // "FF5FA2-D4EE68-3A49EC"
    if (strlen(s) != 20 || s[6] != '-' || s[13] != '-') return false;
    for (int i = 0; i < 20; i++) if (i != 6 && i != 13 && !strchr("0123456789abcdefABCDEF", s[i])) return false;
    body = strtoul(s, nullptr, 16); arms = strtoul(s + 7, nullptr, 16); detail = strtoul(s + 14, nullptr, 16); return true;
  }
};

// ---------- turning a stored picture into screen pixels ----------
// A picture is 57,600 small numbers (which of 64 colours), packed like a zip file. Most pictures only
// store what changed since the one before. The crayon grain is added here, so it takes no space.
bool unpack(const uint8_t* in, size_t n, uint8_t* out, size_t outSize);      // main.cpp and sim.cpp each have one
struct Painter {
  const Book& b; uint8_t *now, *tmp;             // two buffers of PIXELS bytes
  uint16_t shade[COLOURS][8]; int shadePart = -1, shadeLight = -1; Look shadeLook; int32_t have = -1;
  Painter(const Book& book) : b(book), now(nullptr), tmp(nullptr) {}
  bool step(uint32_t f) {                        // unpack picture f; the one before it must be in "now" if f is a change
    const Frame& F = b.frame[f]; have = -1;
    if (!unpack(b.data + F.at, F.info & 0xFFFFFF, tmp, PIXELS)) return false;
    if (F.info >> 24) { for (int i = 0; i < PIXELS; i++) if (tmp[i]) now[i] = tmp[i] - 1; }
    else memcpy(now, tmp, PIXELS);
    have = f; return true;
  }
  // light: 0 (black) to 16 (full), used for the quick fade
  // look: the three colours to paint with. White, navy, fire and rain keep their own
  bool paint(int part, int pos, int light, const Look& look, uint16_t* screen) {
    const Part& P = b.part[part]; int32_t f = P.first + pos;
    if (have != f) {
      int32_t s = f; while (s > (int32_t)P.first && (b.frame[s].info >> 24) && s - 1 != have) s--;   // back to a whole picture
      for (; s <= f; s++) if (!step(s)) return false;
    }
    if (shadePart != part || shadeLight != light || shadeLook != look) {
      shadePart = part; shadeLight = light; shadeLook = look; const uint8_t* c = b.palette + part * COLOURS * 8;
      for (int i = 0; i < COLOURS; i++, c += 8) for (int g = 0; g < 8; g++) {
        static const Look drawn;
        int v[3]; for (int k = 0; k < 3; k++) { int b = 16 - 8 * k; auto d = [b](uint32_t to, uint32_t from) { return int(to >> b & 255) - int(from >> b & 255); };
          int y = c[k] + (d(look.body, drawn.body) * c[4] + d(look.arms, drawn.arms) * c[5] + d(look.detail, drawn.detail) * c[6]) / 255; y = y < 0 ? 0 : y > 255 ? 255 : y; int x = y + (255 - y) * c[3] * g / (255 * 7); v[k] = x * light / 16; }
        uint16_t q = ((v[0] >> 3) << 11) | ((v[1] >> 2) << 5) | (v[2] >> 3); shade[i][g] = (q >> 8) | (q << 8);
      }
    }
    const Frame& F = b.frame[f]; const uint8_t* s = now;
    for (int y = 0; y < W; y++) { const uint8_t* g = b.grain + ((y - F.gy) & 127) * 128;
      for (int x = 0; x < W; x++) *screen++ = shade[*s++ & 63][g[(x - F.gx) & 127]]; }
    return true;
  }
};

// ---------- what plays now, and what comes next ----------
struct Player {
  static constexpr uint32_t FPS = 24, FADE_MS = 170, HOST_QUIET_MS = 60000;
  const Book& b; void (*say)(const char*);
  int part = -1, mood = -1; bool tapped = false;
  const Look HOME;                                 // its own blue
  Look colour, moodColour;
  struct Todo { int part; bool tapped; Look colour; } todo[6]; int nTodo = 0;   // one-time scenes waiting their turn
  bool add(int p, bool t, const Look& c) { for (int i = 0; i < nTodo; i++) if (todo[i].part == p && todo[i].colour == c) return true; if (nTodo == 6) return false; todo[nTodo++] = {p, t, c}; return true; }
  uint32_t began = 0, fadeOut = 0, lastWord = 0; bool fadeIn = false, heard = false, restDone = false;
  int life[MAX_PARTS], nLife = 0, lifeAt = 0; uint32_t seed = 1;
  Player(const Book& book, void (*s)(const char*)) : b(book), say(s) {}
  int rest() const { return b.find("rest"); }
  void begin(uint32_t now, uint32_t s) {
    seed = s | 1; nLife = 0;
    for (int i = 0; i < b.nParts; i++) if (b.part[i].kind == LIFE) life[nLife++] = i;
    shuffle(); mood = rest(); start(mood, now, false);
  }
  uint32_t rnd(uint32_t n) { seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5; return seed % n; }
  void shuffle() {                                // every scene once before any repeats
    int last = nLife ? life[nLife - 1] : -1;
    for (int i = nLife - 1; i > 0; i--) { int j = rnd(i + 1), t = life[i]; life[i] = life[j]; life[j] = t; }
    if (nLife > 1 && life[0] == last) { life[0] = life[nLife - 1]; life[nLife - 1] = last; }
    lifeAt = 0;
  }
  int nextLife() { if (!nLife) return -1; if (lifeAt >= nLife) shuffle(); return life[lifeAt++]; }
  int joined(int p, const char* end) const { char n[28]; strcpy(n, b.part[p].name); strcat(n, end); return b.find(n); }
  void wear(const Look& c) { if (c == colour) return; colour = c; char m[20]; snprintf(m, sizeof m, "colour %06X", (unsigned)c.body); say(m); }
  void start(int p, uint32_t now, bool faded) {
    part = p; began = now; fadeOut = 0; fadeIn = faded; restDone = false;
    char m[48] = "playing "; strcat(m, b.part[p].name); if (tapped) strcat(m, " tapped"); say(m);
  }
  bool looping() const { return b.part[part].loop; }
  bool isWork(int p) const { return p >= 0 && b.part[p].kind != LIFE && b.part[p].kind != REST; }
  // A signal shows at once: resting joins smoothly, its own life fades out in a blink. One-time scenes
  // about work (asked, done, went wrong, the special move) are always played to the end first.
  void nudge(uint32_t now) {
    if (fadeOut) return;
    const Part& P = b.part[part]; if (P.kind == WORK && !P.loop && !strchr(P.name, '.')) return;
    if (P.kind == SPECIAL) return;
    fadeOut = now ? now : 1;
  }
  bool word(const char* text, uint32_t now) {     // a word from the Mac, or from any other app, e.g. "done" or "done FF5FA2-D4EE68-3A49EC"
    char c[40]; if (strlen(text) >= sizeof c) return false; strcpy(c, text); Look col;
    char* s = strrchr(c, ' '); if (s && col.read(s + 1)) *s = 0;
    lastWord = now; heard = true;
    if (!strcmp(c, "hello")) return true;
    if (!strcmp(c, "tap")) { tap(now); return true; }
    bool isLife = !strncmp(c, "life ", 5); int p = b.find(isLife ? c + 5 : c);
    if (p < 0 || strchr(c, '.')) return false;
    if (isLife) { if (b.part[p].kind != LIFE || mood != rest() || nTodo) return false; add(p, true, HOME); nudge(now); return true; }
    if (b.part[p].kind == LIFE) return false;
    if (b.part[p].loop) {                         // a lasting state: rest, working, needs-you
      moodColour = col; if (p == mood) return true;    // same state in another colour: from the next round on
      mood = p; if (nTodo && !isWork(todo[0].part)) nTodo = 0;
      if (p == rest() && b.part[part].kind == LIFE) return true;
      nudge(now); return true;
    }
    if (nTodo && !isWork(todo[0].part)) nTodo = 0;
    bool ok = add(p, false, col); nudge(now); return ok;      // a one-time scene
  }
  void tap(uint32_t now) {
    if (mood != rest() || isWork(part) || nTodo) return;
    add(nextLife(), true, HOME); nudge(now);
  }
  void arrive(uint32_t now, bool faded) {         // choose what follows
    if (nTodo) { Todo t = todo[0]; nTodo--; for (int i = 0; i < nTodo; i++) todo[i] = todo[i + 1]; tapped = t.tapped; wear(t.colour); return start(t.part, now, faded); }
    tapped = false; wear(mood == rest() ? HOME : moodColour); int p = mood, in = joined(mood, ".in"); start(in >= 0 ? in : p, now, faded);
  }
  // call often; says which picture to show and how bright
  void tick(uint32_t now, int& outPart, int& outPos, int& light) {
    // no word from the Mac for a minute: stop claiming to be busy, go back to its own life
    if (heard && mood != rest() && now - lastWord > HOST_QUIET_MS) { mood = rest(); nudge(now); }
    for (int guard = 0; guard < 4; guard++) {
      const Part& P = b.part[part]; uint32_t pos = (now - began) * FPS / 1000;
      if (fadeOut) {
        bool smooth = part == rest() && (pos % P.frames < P.busyFrom || pos % P.frames >= P.busyTo);   // already standing still
        if (smooth || now - fadeOut >= FADE_MS) { arrive(now, !smooth); continue; }
      }
      if (pos >= P.frames) {
        const char* dot = strchr(P.name, '.');
        if (P.loop) {
          if (part == rest() && !nTodo && nLife) { add(nextLife(), false, HOME); arrive(now, false); continue; }
          uint32_t len = P.frames * 1000UL / FPS; began += len * ((now - began) / len);
          if (part != rest()) wear(moodColour);
          start_again(); continue;
        }
        if (dot && !strcmp(dot, ".in")) { char n[20]; size_t k = dot - P.name; memcpy(n, P.name, k); n[k] = 0; int q = b.find(n);
          if (q == mood && !nTodo) { start(q, now, false); continue; } }
        arrive(now, false); continue;
      }
      outPart = part; outPos = pos; light = 16;
      if (fadeOut) light = 16 - 16 * (now - fadeOut) / FADE_MS;
      else if (fadeIn) { uint32_t a = now - began; if (a < FADE_MS) light = 16 * a / FADE_MS; else fadeIn = false; }
      return;
    }
    outPart = part; outPos = b.part[part].frames - 1; light = 16;
  }
  void start_again() { if (part != rest()) { char m[48] = "again "; strcat(m, b.part[part].name); say(m); } }   // so the sound can follow each round
};
