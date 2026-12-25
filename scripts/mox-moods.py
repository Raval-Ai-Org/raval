#!/usr/bin/env python3
"""
Builds Mox's mood films for the credits gauge (src/components/brand/mox/MoxMood.tsx).

    python scripts/mox-moods.py <ffmpeg.exe or ffmpeg> [name ...]

Sources: docs/marketing/mox-moods/ (blue-screen stills and Veo 3.1 Lite clips
made in Google Flow, 2026-12-24; every clip starts and ends on its own still).
Output: public/brand/mox/moods/<name>.webp (see-through still) and <name>.mp4
(colour on top, its matte below: plain H.264, so it plays everywhere; the
component puts the two together).

Only the clean stretches of a clip are used (CUTS), melted into each other;
stray marks the model drew in the air are dropped with the background.
"""

import os
import subprocess
import sys

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "docs", "marketing", "mox-moods")
OUT = os.path.join(ROOT, "public", "brand", "mox", "moods")
FFMPEG = sys.argv[1] if len(sys.argv) > 1 else "ffmpeg"
SIZE = 288  # one square frame
MELT = 9  # frames a cut takes to melt

# name: ([(first, last[, "back": then played backwards]) ...], (left, top, side) of the square crop)
CUTS = {
    "full": ([(0, 62, "back")], (280, 0, 720)),
    "calm": ([(0, 191)], (280, 0, 720)),
    "wow": ([(0, 60, "back")], (280, 0, 720)),
    "low": ([(0, 60, "back")], (280, 0, 720)),
    "empty": ([(0, 156), (174, 191)], (326, 42, 655)),
}


def read(path):
    cap = cv2.VideoCapture(path)
    frames = []
    while True:
        ok, frame = cap.read()
        if not ok:
            return frames
        frames.append(frame)


def cutout(bgr, name):
    """Colour without the blue, and a soft matte."""
    f = bgr.astype(np.float32)
    b, g, r = f[..., 0], f[..., 1], f[..., 2]
    # How much bluer than anything else: about 175 on the screen, near 0 on Mox.
    key = b - np.maximum(g, r)
    a = np.clip((118 - key) / 82, 0, 1)
    solid = (a > 0.5).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(solid, connectivity=4)
    keep = np.zeros(n, bool)
    big = stats[1:, cv2.CC_STAT_AREA].max() if n > 1 else 0
    for i in range(1, n):
        keep[i] = stats[i, cv2.CC_STAT_AREA] > max(2500, big * 0.012)
    body = keep[lab].astype(np.uint8)
    if name == "full":
        body = no_tail(f, body)
    if name == "calm":
        body[560:, :400] = 0  # a hand that pops up in the corner for six frames
    # Holes inside Mox (a blue reflection) belong to him.
    inv = 1 - body
    m, lab2, st2, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    for i in range(1, m):
        if st2[i, cv2.CC_STAT_AREA] < 900:
            body[lab2 == i] = 1
            a[lab2 == i] = 1
    near = cv2.dilate(body, np.ones((5, 5), np.uint8)).astype(np.float32)
    a = cv2.GaussianBlur(a * near, (0, 0), 0.9)
    a = np.clip((a - 0.22) / 0.72, 0, 1)
    # Blue light that spilled on the edges goes: never bluer than the rest.
    lim = np.maximum(g, r)
    f[..., 0] = np.minimum(b, lim * 1.03)
    return f, a


def no_tail(f, body):
    """The laugh grew a green tip behind the headphones: take it out. The
    headphones end in a dark shell, so lime to the right of it is the tip."""
    b, g, r = f[..., 0], f[..., 1], f[..., 2]
    top, low = f.max(axis=2), f.min(axis=2)
    hard = (top < 95) | (low > 150)  # the dark shell or the white cap
    xs = np.arange(body.shape[1])[None, :]
    head = np.zeros_like(body)
    head[150:470, 780:] = 1
    n, lab, st, _ = cv2.connectedComponentsWithStats((hard & (body > 0) & (head > 0)).astype(np.uint8), connectivity=4)
    real = np.isin(lab, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 700])
    shell = np.where(real, xs, 0).max(axis=1, keepdims=True)
    # Only the rows the headphones cover (the hair above has its own edge).
    rows = shell > shell.max() - 40
    head = head * rows
    # The shell's outline, smoothed down the rows so the cut follows its curve.
    edge = cv2.blur(shell.astype(np.float32), (1, 5))
    body[(head > 0) & (shell > 0) & (xs > edge + 1)] = 0
    return body


def square(f, a, crop):
    x, y, s = crop
    # Colour is spread past the edge first, so scaling never mixes blue back in.
    pm = f * a[..., None]
    k = (0, 0)
    spread = cv2.GaussianBlur(pm, k, 7) / np.maximum(cv2.GaussianBlur(a, k, 7), 1e-3)[..., None]
    f = pm + np.clip(spread, 0, 255) * (1 - a[..., None])
    f, a = f[y : y + s, x : x + s], a[y : y + s, x : x + s]
    f = cv2.resize(f, (SIZE, SIZE), interpolation=cv2.INTER_AREA)
    a = cv2.resize(a, (SIZE, SIZE), interpolation=cv2.INTER_AREA)
    # The shoulders fade out just above the bottom edge.
    a = a * np.clip((SIZE - 1 - np.arange(SIZE)) / 10, 0, 1)[:, None]
    return np.clip(f, 0, 255).astype(np.uint8), (np.clip(a, 0, 1) * 255).astype(np.uint8)


def build(name):
    cuts, crop = CUTS[name]
    src = read(os.path.join(SRC, "clips", name + ".mp4"))
    out = []
    for start, end, *back in cuts:
        part = [np.concatenate([c, np.repeat(m[..., None], 3, 2)]) for c, m in
                (square(*cutout(src[i], name), crop) for i in range(start, end + 1))]
        if back:
            part += part[-2::-1]
        if out:
            for i in range(MELT):
                k = (i + 1) / (MELT + 1)
                k = k * k * (3 - 2 * k)
                out[i - MELT] = cv2.addWeighted(out[i - MELT], 1 - k, part[i], k, 0)
            part = part[MELT:]
        out += part
    # The end melts into the still the component rests on.
    for i in range(MELT):
        k = (i + 1) / MELT
        out[i - MELT] = cv2.addWeighted(out[i - MELT], 1 - k, out[0], k, 0)
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name + ".mp4")
    p = subprocess.Popen(
        [FFMPEG, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{SIZE}x{SIZE * 2}", "-r", "24", "-i", "-",
         "-vf", "scale=out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-g", "48",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", "-an", path],
        stdin=subprocess.PIPE)
    for f in out:
        p.stdin.write(f.tobytes())
    p.stdin.close()
    if p.wait():
        raise SystemExit("ffmpeg failed on " + name)
    rgba = np.dstack([out[0][:SIZE], out[0][SIZE:, :, 0]])
    ok, buf = cv2.imencode(".webp", rgba, [cv2.IMWRITE_WEBP_QUALITY, 88])
    buf.tofile(os.path.join(OUT, name + ".webp"))
    print(f"{name}: {len(out) / 24:.1f} s, film {os.path.getsize(path) // 1024} KB, still {len(buf) // 1024} KB")


for name in sys.argv[2:] or list(CUTS):
    build(name)
