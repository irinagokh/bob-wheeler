"""Packs the drawn pictures into the picture book the cube reads (helper.bin).
use: python3 make_book.py <pictures folder> <helper.bin>
Each scene gets its own 64 colours. A picture is stored whole or as "what changed since the last one",
whichever is smaller, and squeezed like a zip file. The crayon grain is one small tile, added by the cube."""
import glob, hashlib, json, struct, sys, zlib
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1:3]
COLOURS, ROOM = 64, 0xBE0000
KIND = {'rest': 0, 'work': 1, 'special': 2, 'life': 3}
GRAINY = {(0x3A,0x49,0xEC): .34, (0xEE,0x2A,0x6B): .28, (0xD4,0xEE,0x68): .30, (0xFF,0x8A,0x3D): .30, (0xFF,0xD6,0x6B): .30, (0xFF,0xB8,0x99): .30}
meta = json.load(open(SRC + '/parts.json')); scenes = {s['name']: s for s in meta['scenes']}
pose = {}
for f in glob.glob(SRC + '/pose-*.json'):
    for n, d in json.load(open(f)).items(): pose.setdefault(n, {}).update({int(k): v for k, v in d.items()})

# The three colours that trade places from project to project, and the ones that always stay the same.
SWAP = [(0x3A,0x49,0xEC), (0xEE,0x2A,0x6B), (0xD4,0xEE,0x68)]
STAY = [(0,0,0), (0xF4,0xF5,0xFE), (0x14,0x1A,0x5B), (0x2F,0xA8,0x9A), (0xFF,0x8A,0x3D), (0xFF,0xD6,0x6B), (0x18,0x54,0x4D), (0x7A,0x7A,0x7F)]
MIX = np.array(SWAP + STAY, float); PAIRS = [(i, k) for i in range(3) for k in range(len(MIX)) if k > i]
def beside(ims, near):
    """For each of the 64 colours: how often each pair of strong colours really lies next to it in the pictures."""
    both, seen = np.zeros((COLOURS, len(PAIRS))), np.zeros(COLOURS)
    for im in ims:
        a = np.asarray(im).astype(np.int32); idx = near[(a[..., 0] >> 3) << 11 | (a[..., 1] >> 2) << 5 | a[..., 2] >> 3].ravel(); by = []
        for c in MIX:
            m = np.pad(np.abs(a - c.astype(int)).sum(-1) < 24, 2); by.append(np.lib.stride_tricks.sliding_window_view(m, (5, 5)).any((2, 3)).ravel())
        seen += np.bincount(idx, minlength=COLOURS)
        for n, (i, k) in enumerate(PAIRS): both[:, n] += np.bincount(idx[by[i] & by[k]], minlength=COLOURS)
    return both / np.maximum(seen, 1)[:, None]

def amounts(c, flat, both):
    """How much blue, pink and lime is in a colour (0-255 each), so the cube can swap them, soft edges included."""
    w = [0, 0, 0]
    if tuple(c) in SWAP: w[SWAP.index(tuple(c))] = 255; return w
    if tuple(c) in flat: return w
    best = (120, None)
    for n, (i, k) in enumerate(PAIRS):                                     # a soft edge is a mix of the two colours it lies between
        d = MIX[i] - MIX[k]; a = np.clip(((np.array(c, float) - MIX[k]) @ d) / (d @ d), 0, 1); off = np.abs(MIX[k] + a * d - c).sum() + 70 * (1 - both[n])
        if off < best[0]: best = (off, (i, k, a))
    if best[1]:
        i, k, a = best[1]; w[i] = round(255 * a)
        if k < 3: w[k] = 255 - w[i]
    return w

def grain():
    r = np.random.default_rng(7); q = 4; n = 128 * q; a = np.zeros((n, n)); d = 2
    for _ in range(int(2600 / 128**2 * (128 / .45)**2)):
        x, y, v = r.integers(n), r.integers(n), .25 + .6 * r.random()
        ix = np.ix_((np.arange(d) + y) % n, (np.arange(d) + x) % n); a[ix] = 1 - (1 - a[ix]) * (1 - v)
    a = a.reshape(128, q, 128, q).mean((1, 3))
    return np.clip(np.round(a * 7), 0, 7).astype(np.uint8).tobytes()

def squeeze(a):
    c = zlib.compressobj(9, zlib.DEFLATED, -15); return c.compress(a.tobytes()) + c.flush()

def pack(q):
    ims = [Image.open(f).convert('RGB') for f in sorted(glob.glob(f"{SRC}/{q['name']}/*.png"))]
    assert len(ims) == q['n'], (q, len(ims))
    # the flat colours must be exact, the rest of the 64 are picked from the soft edges
    px = np.concatenate([np.asarray(i).reshape(-1, 3) for i in ims[::max(1, len(ims) // 24)]])
    flat = [(0, 0, 0)] + [c for c in [*GRAINY, (0xF4,0xF5,0xFE), (0x14,0x1A,0x5B), (0x8F,0xC4,0xFF)] if (px == c).all(1).sum() > 60]
    d = np.min([np.abs(px.astype(int) - c).sum(1) for c in flat], 0); edge = px[d > 24]
    pal = list(flat)
    if len(edge):
        e = edge[: len(edge) // 64 * 64].reshape(-1, 64, 3) if len(edge) >= 64 else np.resize(edge, (1, 64, 3))
        m = Image.fromarray(e).quantize(COLOURS - len(flat), method=0, dither=0); pp = m.getpalette()
        pal += [tuple(pp[3*i:3*i+3]) for i in range(min(COLOURS - len(flat), len(pp) // 3))]
    pal = (pal + [(0, 0, 0)] * COLOURS)[:COLOURS]
    # nearest colour for every possible 5-6-5 shade, once
    P = np.array(pal, np.int32); g = np.indices((32, 64, 32)).reshape(3, -1).T * [8, 4, 8] + [4, 2, 4]
    near = np.concatenate([((c[:, None] - P) ** 2 * [3, 5, 2]).sum(2).argmin(1) for c in np.array_split(g, 32)]).astype(np.uint8)
    for i in range(len(flat) - 1, -1, -1): r, gg, b = flat[i]; near[(r >> 3) << 11 | (gg >> 2) << 5 | b >> 3] = i
    out, prev = [], None
    for k, im in enumerate(ims):
        a = np.asarray(im).astype(np.int32); a = near[(a[..., 0] >> 3) << 11 | (a[..., 1] >> 2) << 5 | a[..., 2] >> 3]
        whole, best = squeeze(a), None
        if prev is not None and k % 48:                     # a whole picture at least every two seconds
            ch = squeeze(np.where(a == prev, 0, a + 1).astype(np.uint8))
            if len(ch) < len(whole): best = (1, ch)
        out.append(best or (0, whole)); prev = a
    both = beside(ims[::max(1, len(ims) // 12)], near)
    pb = b''.join(bytes([*c, round(255 * GRAINY.get(tuple(c), 0)), *amounts(c, flat, both[i]), 0]) for i, c in enumerate(pal))
    return pb, out

if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: packed = list(ex.map(pack, meta['parts'], chunksize=1))
    parts = pals = frames = blobs = b''; first = at = 0; pl, fl, bl = [], [], []
    for q, (pb, fr) in zip(meta['parts'], packed):
        s = scenes[q['scene']]; loop = int(bool(s.get('loop')) and '.' not in q['name'])
        busy = (50, 108) if q['name'] == 'rest' else (0, 0)  # while it glances over its glasses it shouldn't be cut off without a fade
        pl.append(struct.pack('<20sBBHIHH', q['name'].encode(), KIND[s['kind']], loop, len(fr), first, *busy)); first += len(fr); fl_p = pose[q['name']]
        for k, (change, z) in enumerate(fr): fl.append(struct.pack('<IIhh', at, len(z) | change << 24, *fl_p[k])); bl.append(z); at += len(z)
        pals += pb; print(f"{q['name']:14} {len(fr):4} pictures {sum(len(z) for _, z in fr)/1000:7.0f} KB")
    body = grain() + b''.join(pl) + pals + b''.join(fl) + b''.join(bl)
    body += b'\0' * (-len(body) % 4)
    out = b'HELPER3\0' + struct.pack('<HHII', len(pl), COLOURS, first, 32 + len(body)) + b'\0' * 12 + body
    assert len(out) <= ROOM, f'too big: {len(out)}'
    open(OUT, 'wb').write(out); open(OUT + '.sha256', 'w').write(hashlib.sha256(out).hexdigest() + '  ' + OUT.split('/')[-1] + '\n')
    print(f'{first} pictures, {len(out):,} bytes of {ROOM:,} ({100*len(out)/ROOM:.0f}% full)')
