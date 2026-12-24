// The cube without the cube: runs the same player.h on any computer.
//   sim <helper.bin> frames <out.rgb565> <part>        every picture of one part, as the screen would get it
//   sim <helper.bin> live [speed]                      behaves like the cube on the end of a cable (stdin/stdout)
//   sim <helper.bin> script <out.rgb565> <ms> [t:word ...]   runs for ms, words at given times, 24 pictures a second
#include <stdio.h>
#include <stdlib.h>
#include <string>
#include <vector>
#include <chrono>
#include <poll.h>
#include <unistd.h>
#include <zlib.h>
#include "../src/player.h"
bool unpack(const uint8_t* in, size_t n, uint8_t* out, size_t outSize) {
  z_stream z{}; inflateInit2(&z, -15); z.next_in = (Bytef*)in; z.avail_in = n; z.next_out = out; z.avail_out = outSize;
  int r = inflate(&z, Z_FINISH); size_t got = z.total_out; inflateEnd(&z); return r == Z_STREAM_END && got == outSize;
}
static uint32_t T = 0; static bool stamp = false;
static void say(const char* s) { if (stamp) printf("%6u ", T); printf("%s\n", s); fflush(stdout); }
int main(int c, char** v) {
  FILE* f = fopen(v[1], "rb"); fseek(f, 0, SEEK_END); size_t n = ftell(f); rewind(f); std::vector<uint8_t> d(n); if (fread(d.data(), 1, n, f) != n) return 1;
  Book b; if (!b.open(d.data(), n)) { puts("bad book"); return 1; }
  Painter p(b); std::vector<uint8_t> A(PIXELS), B(PIXELS); p.now = A.data(); p.tmp = B.data(); std::vector<uint16_t> s(PIXELS);
  std::string m = v[2]; Player q(b, say);
  if (m == "frames") { FILE* o = fopen(v[3], "wb"); int k = b.find(v[4]); Look look; if (c > 5 && !look.read(v[5])) return 1; for (int i = 0; i < b.part[k].frames; i++) { if (!p.paint(k, i, 16, look, s.data())) { puts("bad picture"); return 1; } fwrite(s.data(), 2, PIXELS, o); } return 0; }
  if (m == "script") {
    stamp = true; FILE* o = fopen(v[3], "wb"); uint32_t end = atoi(v[4]); int next = 5; q.begin(0, 12345);
    for (int i = 0; (T = i * 1000 / 24) < end; i++) {
      while (next < c && (uint32_t)atoi(v[next]) <= T) { const char* w = strchr(v[next], ':') + 1; printf("%6u <- %s %s\n", T, w, q.word(w, T) ? "ok" : "err"); next++; }
      if (T % 15000 < 42) q.word("hello", T);
      int a, k, l; q.tick(T, a, k, l); if (!p.paint(a, k, l, q.colour, s.data())) { puts("bad picture"); return 1; } fwrite(s.data(), 2, PIXELS, o); }
    return 0; }
  double speed = c > 3 ? atof(v[3]) : 1; auto t0 = std::chrono::steady_clock::now(); std::string buf; puts("helper ready"); q.begin(0, 12345);
  for (;;) { T = std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - t0).count() * speed;
    pollfd P{0, POLLIN, 0}; if (poll(&P, 1, 5) > 0) { char x[200]; int r = read(0, x, 200); if (r <= 0) return 0; buf.append(x, r); size_t e; while ((e = buf.find('\n')) != std::string::npos) { std::string w = buf.substr(0, e); buf.erase(0, e + 1); if (w == "?") { puts("ok helper"); continue; } if (w == "tap") puts("tap"); puts(q.word(w.c_str(), T) ? "ok" : "err"); fflush(stdout); } }
    int a, k, l; q.tick(T, a, k, l); if (l < 0 || l > 16 || k < 0 || k >= b.part[a].frames) { puts("BUG"); return 2; } }
}
