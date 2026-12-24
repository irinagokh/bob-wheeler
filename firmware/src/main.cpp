// THE CUBE'S OWN PROGRAM: screen, glass tap and cable. What to show is decided in player.h.
//
// Words it understands (one per line over the USB cable, 115200):
//   asked  working  needs-you  done  big-done  wrong     the five signals (big-done is the big version of done)
//   special                                              the unlocked boxing move
//   rest                                                 nothing to report: it lives its own life
//   life <scene>                                         show one scene from its own life, e.g. "life snorkel"
//   any signal can end with a look: body, arms and details, e.g. "done FF5FA2-D4EE68-7F92FF"; without one it is its own blue
//   tap                                                  the same as tapping the glass
//   hello                                                "I'm still here", sent by the Mac every 15 seconds
//   ?                                                    say what is playing
//   feel <number>                                        how hard a tap must be (default 0.35)
//   turn <0-7>                                           which way round the picture is (default 4, for the prism)
// It answers "ok" or "err", and says "playing <scene>" as each scene starts, so sounds can be played in step.
//
// The screen pins, screen settings, motion-sensor setup and picture storage follow Joe Bentham's desk-buddy
// firmware (MIT licence, see LICENSE-joe-bentham.txt). None of his drawings or sounds are used.
#include <Arduino.h>
#include <LovyanGFX.hpp>
#include <Wire.h>
#include <esp_partition.h>
#if __has_include(<rom/miniz.h>)
#include <rom/miniz.h>
#else
#include <miniz.h>
#endif
#include "player.h"

constexpr int PIN_SCLK = 40, PIN_MOSI = 41, PIN_DC = 38, PIN_CS = 39, PIN_RST = 42, PIN_LIGHT = 20, PIN_SDA = 47, PIN_SCL = 48;

class Screen : public lgfx::LGFX_Device {
  lgfx::Panel_ST7789 panel; lgfx::Bus_SPI bus;
 public:
  Screen() {
    auto b = bus.config();
    b.spi_host = SPI2_HOST; b.spi_mode = 0; b.freq_write = 80000000;
    b.pin_sclk = PIN_SCLK; b.pin_mosi = PIN_MOSI; b.pin_miso = -1; b.pin_dc = PIN_DC; b.dma_channel = SPI_DMA_CH_AUTO;
    bus.config(b); panel.setBus(&bus);
    auto p = panel.config();
    p.pin_cs = PIN_CS; p.pin_rst = PIN_RST; p.pin_busy = -1;
    p.panel_width = 240; p.panel_height = 240; p.memory_width = 240; p.memory_height = 320; p.invert = true; p.readable = false;
    panel.config(p); setPanel(&panel);
  }
};
static Screen screen;
static uint16_t* pixels = nullptr;
static Book book;
static Painter painter(book);
static void sayLine(const char* s) { Serial.println(s); }
static Player player(book, sayLine);
static bool ready = false;

// ---------- unpacking: the chip has this built in ----------
static tinfl_decompressor* unpacker = nullptr;
bool unpack(const uint8_t* in, size_t n, uint8_t* out, size_t outSize) {
  tinfl_init(unpacker); size_t inN = n, outN = outSize;
  return tinfl_decompress(unpacker, in, &inN, out, out, &outN, TINFL_FLAG_USING_NON_WRAPPING_OUTPUT_BUF) == TINFL_STATUS_DONE && outN == outSize;
}

// ---------- the glass: a tap is a sudden jolt on the motion sensor (QMI8658) ----------
static uint8_t sensor = 0;
static volatile bool tapped = false;
static volatile float feel = 0.35f;
static bool put(uint8_t reg, uint8_t v) { Wire.beginTransmission(sensor); Wire.write(reg); Wire.write(v); return Wire.endTransmission() == 0; }
static bool get(uint8_t reg, uint8_t* to, int n) {
  Wire.beginTransmission(sensor); Wire.write(reg); if (Wire.endTransmission(false) != 0 || Wire.requestFrom((int)sensor, n) != n) return false;
  for (int i = 0; i < n; i++) to[i] = Wire.read(); return true;
}
static bool sensorOn() {
  Wire.begin(PIN_SDA, PIN_SCL, 400000);
  for (uint8_t a : {0x6B, 0x6A}) { sensor = a; uint8_t who = 0;
    if (get(0x00, &who, 1) && who == 0x05) { put(0x60, 0xB0); delay(20); put(0x02, 0x40); put(0x03, 0x15); put(0x08, 0x01); return true; } }
  sensor = 0; return false;
}
static void watchGlass(void*) {
  float usual = 1; uint32_t last = 0;
  for (;;) { uint8_t b[6];
    if (get(0x35, b, 6)) {
      float x = int16_t(b[0] | b[1] << 8) / 8192.f, y = int16_t(b[2] | b[3] << 8) / 8192.f, z = int16_t(b[4] | b[5] << 8) / 8192.f;
      float m = sqrtf(x * x + y * y + z * z), jolt = fabsf(m - usual); usual += (m - usual) * 0.02f;
      if (jolt > feel && millis() > 3000 && millis() - last > 600) { last = millis(); tapped = true; }
    }
    vTaskDelay(pdMS_TO_TICKS(2)); }
}

// ---------- the cable ----------
static float shown = 0;
static void line(char* s) {
  while (*s == ' ') s++; if (!*s) return;
  if (!strcmp(s, "?")) { Serial.printf("ok helper %s, mood %s, %.1f pictures a second, %u scenes, %u pictures\n", ready ? book.part[player.part].name : "no book", ready ? book.part[player.mood].name : "-", shown, book.nParts, (unsigned)book.nFrames); return; }
  if (!strncmp(s, "feel ", 5)) { float v = atof(s + 5); if (v > 0.05f && v < 4) feel = v; Serial.printf("ok feel %.2f\n", (float)feel); return; }
  if (!strncmp(s, "turn ", 5)) { screen.setRotation(atoi(s + 5) & 7); Serial.println("ok"); return; }
  Serial.println(ready && player.word(s, millis()) ? "ok" : "err");
}
static void readCable() {
  static char buf[64]; static int n = 0;
  while (Serial.available()) { char c = Serial.read(); if (c == '\n' || c == '\r') { buf[n] = 0; if (n) line(buf); n = 0; } else if (n < 63) buf[n++] = c; }
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LIGHT, OUTPUT); analogWrite(PIN_LIGHT, 255);
  screen.init(); screen.setRotation(4); screen.fillScreen(TFT_BLACK);
  // quick inside memory where there is room, the big slow memory where there isn't
  auto room = [](size_t n) { void* p = heap_caps_malloc(n, MALLOC_CAP_INTERNAL | MALLOC_CAP_8BIT); return p ? p : ps_malloc(n); };
  painter.now = (uint8_t*)room(PIXELS); painter.tmp = (uint8_t*)room(PIXELS); unpacker = (tinfl_decompressor*)room(sizeof(tinfl_decompressor)); pixels = (uint16_t*)room(PIXELS * 2);
  const esp_partition_t* store = esp_partition_find_first(ESP_PARTITION_TYPE_DATA, (esp_partition_subtype_t)0x40, nullptr);
  const void* p = nullptr; static esp_partition_mmap_handle_t h;
  ready = painter.now && painter.tmp && unpacker && pixels && store && esp_partition_mmap(store, 0, store->size, ESP_PARTITION_MMAP_DATA, &p, &h) == ESP_OK && book.open((const uint8_t*)p, store->size);
  if (!ready) { Serial.println("err no helper book on this cube"); screen.setTextColor(TFT_WHITE); screen.setTextDatum(middle_center); screen.drawString("no pictures yet", 120, 120); return; }
  if (sensorOn()) xTaskCreatePinnedToCore(watchGlass, "glass", 4096, nullptr, 2, nullptr, 0); else Serial.println("no motion sensor found: taps won't work");
  Serial.println("helper ready");
  player.begin(millis(), esp_random());
}

void loop() {
  readCable();
  if (!ready) { delay(20); return; }
  if (tapped) { tapped = false; Serial.println("tap"); player.tap(millis()); }
  static int lastPart = -1, lastPos = -1, lastLight = -1; static Look lastColour; int part, pos, light;
  uint32_t now = millis(); player.tick(now, part, pos, light);
  if (part != lastPart || pos != lastPos || light != lastLight || player.colour != lastColour) {
    if (painter.paint(part, pos, light, player.colour, pixels)) screen.pushImage(0, 0, W, W, (lgfx::swap565_t*)pixels);
    lastPart = part; lastPos = pos; lastLight = light; lastColour = player.colour;
    static uint32_t t0 = now; static int n = 0; if (++n, now - t0 >= 2000) { shown = n * 1000.f / (now - t0); n = 0; t0 = now; }
  }
  delay(1);
}
