"""Makes the jab for the special move: a short swish, then a smack. The smack lands 0.09 s after the start.
Made with code, to play together with the punch sound. Files: sounds/special-jab.wav and special-jab-light.wav"""
import os, wave
import numpy as np
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../sounds'); r = np.random.default_rng(3); HIT = .09
def band(n, lo, hi):
    f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(r.standard_normal(n)); s *= np.exp(-np.maximum(0, (lo - f) / (lo * .4)) ** 2) * np.exp(-np.maximum(0, (f - hi) / (hi * .4)) ** 2)
    x = np.fft.irfft(s, n); return x / np.abs(x).max()
def jab(low, thump, name):
    n = int(.45 * SR); t = np.arange(n) / SR; x = np.zeros(n)
    k = int(HIT * SR); u = np.arange(k) / k; x[:k] += .28 * band(k, 500, 1600) * u ** 2                    # the swish grows
    a = t[:n - k]
    x[k:] += .75 * band(n - k, 500, 2600) * np.exp(-a / .014) * np.minimum(1, a / .0008)                    # the smack
    x[k:] += thump * np.sin(2 * np.pi * (low * a + 90 * .02 * (1 - np.exp(-a / .02)))) * np.exp(-a / .055)  # the weight behind it
    d = int(.045 * SR); x[d:] += .16 * x[:-d]                                                               # the same small room
    x *= np.minimum(1, (t[-1] - t) / .05); x = x / np.abs(x).max() * .85
    w = wave.open(f'{OUT}/{name}.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
jab(75, .8, 'special-jab'); jab(120, .45, 'special-jab-light')
