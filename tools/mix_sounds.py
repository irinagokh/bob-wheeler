"""Puts the single sounds on one track per scene (sounds/tracks/<scene>.wav), following sounds/cues.json.
use: python3 mix_sounds.py <pictures folder>   (needs its parts.json for the length of each scene)"""
import json, os, sys, wave
import numpy as np
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../sounds'); SR = 44100
def read(n):
    w = wave.open(f'{HERE}/{n}.wav'); assert w.getframerate() == SR and w.getnchannels() == 1
    return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
cues = json.load(open(HERE + '/cues.json')); shape = cues.pop('_shape'); cues.pop('_how')
length = {p['name']: p['n'] / 24 for p in json.load(open(sys.argv[1] + '/parts.json'))['parts']}
loops = {s['name'] for s in json.load(open(sys.argv[1] + '/parts.json'))['scenes'] if s.get('loop')}
os.makedirs(HERE + '/tracks', exist_ok=True)
for scene, L in cues.items():
    n = round(length[scene] * SR); tail = 0 if scene in loops else SR // 2; x = np.zeros(n + tail); t = np.arange(len(x)) / SR; s = shape.get(scene)
    for f, at, vol in L:
        d = read(f) * vol; a = round(at * SR); d = d[:len(x) - a]
        if s and at < s['until']:
            tt = t[a:a + len(d)]; d = d * np.clip((tt - s['in'][0]) / (s['in'][1] - s['in'][0]), 0, 1) * np.clip((s['out'][1] - tt) / (s['out'][1] - s['out'][0]), 0, 1)
        x[a:a + len(d)] += d
    top = np.abs(x).max(); x *= min(1, .89 / top)                      # never let layered sounds distort
    k = SR // 100; x[-k:] *= np.linspace(1, 0, k)
    w = wave.open(f'{HERE}/tracks/{scene}.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close()
    print(f'{scene:10} {len(x)/SR:5.2f} s  loudest {top:.2f}')
