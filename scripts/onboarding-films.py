#!/usr/bin/env python3
"""
Builds the onboarding films: the teleport into the app, and the small living
scenes behind Mox's own screens.

    python scripts/onboarding-films.py <ffmpeg.exe or ffmpeg> [work folder] [name ...]

Sources: docs/marketing/onboarding-teleport/ (keyframes and Veo 3.1 Lite clips
made in Google Flow, 2026-12-24; every clip starts and ends on a keyframe).
Output: public/brand/mox/onboarding/film/<name>{,-m,-w}.{mp4,webp}.
Names: teleport, finish, writing, looking, planning, relaxing, day.

- teleport: Mox puts the headset on, the camera flies through the visor and out
  over a flower meadow, brightening to white. Its first frame is the finish
  screen's own picture, so it starts inside the page. `-m` follows Mox's face in
  a square crop, for phones.
- finish: Mox cheering quietly on that same picture (there and back).
- writing / looking / relaxing: 8 s loops; the tail melts into the head.
- The four scenes have a strip of extra meadow under them for the buttons, and
  `-m` is a tall crop around Mox for phones, `-w` a wider one for wide
  windows (scripts/onboarding_widen.py).
- planning: a still brought to life here (a blink, a lean, the breeze).
- day (Home's brands page): Mox from a Flow clip over the still keyframe.
"""

import math
import os
import subprocess
import sys
import tempfile

import cv2
import numpy as np

from onboarding_widen import MOX, SIDE, ground, widen

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SRC = os.path.join(ROOT, "docs", "marketing", "onboarding-teleport")
CLIPS = os.path.join(SRC, "clips")
OUT = os.path.join(ROOT, "public", "brand", "mox", "onboarding", "film")
FFMPEG = sys.argv[1] if len(sys.argv) > 1 else "ffmpeg"
WORK = sys.argv[2] if len(sys.argv) > 2 else None
ONLY = set(sys.argv[3:])
W, H = 1280, 720


def smooth(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def read(path):
    """Every frame of a clip, as BGR float32."""
    cap = cv2.VideoCapture(path)
    out = []
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        out.append(frame if frame.shape[1] == W else cv2.resize(frame, (W, H), interpolation=cv2.INTER_AREA))
    cap.release()
    return out


def still(name):
    im = cv2.imdecode(np.fromfile(os.path.join(SRC, name), np.uint8), cv2.IMREAD_COLOR)
    return cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)


def mix(a, b, k):
    return cv2.addWeighted(a, 1 - k, b, k, 0)


def write(name, frames, fps, crf, size=None):
    """mp4 + a webp poster (the first frame)."""
    film = Film(name, fps, crf, size)
    for f in frames:
        film.add(f)
    film.close()


class Film:
    """One film, fed a frame at a time so a long scene never sits in memory."""

    def __init__(self, name, fps, crf, size=None):
        self.name, self.fps, self.crf, self.size = name, fps, crf, size
        self.path = os.path.join(OUT, name + ".mp4")
        self.p, self.count = None, 0

    def add(self, frame):
        if self.p is None:
            h, w = frame.shape[:2]
            scale = f"scale={self.size[0]}:{self.size[1]}:flags=lanczos," if self.size else ""
            self.p = subprocess.Popen(
                [FFMPEG, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", str(self.fps),
                 "-i", "-", "-vf", f"{scale}unsharp=5:5:0.35:5:5:0,scale=out_color_matrix=bt709,format=yuv420p",
                 "-c:v", "libx264", "-preset", "slow", "-crf", str(self.crf), "-g", str(self.fps), "-threads", "2",
                 "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                 "-movflags", "+faststart", "-an", self.path],
                stdin=subprocess.PIPE,
            )
        self.p.stdin.write(frame.tobytes())
        self.count += 1

    def close(self):
        self.p.stdin.close()
        if self.p.wait():
            raise SystemExit("ffmpeg failed on " + self.name)
        # The poster is the film's own first frame, so the hand-over never jumps.
        subprocess.run([FFMPEG, "-y", "-v", "error", "-i", self.path, "-frames:v", "1", "-c:v", "libwebp", "-quality", "84",
                        os.path.join(OUT, self.name + ".webp")], check=True)
        print(f"{self.name}: {self.count / self.fps:.2f} s, {os.path.getsize(self.path) // 1024} KB", flush=True)


# ── The teleport ────────────────────────────────────────────────────────────

# Where Mox's face is across the first clip (seconds → share of the width).
FACE = [(0, 0.735), (1, 0.712), (2, 0.675), (2.5, 0.645), (3, 0.585), (4, 0.54), (4.5, 0.52), (8, 0.505)]


def teleport():
    a = read(os.path.join(CLIPS, "teleport-1-headset.mp4"))
    b = read(os.path.join(CLIPS, "teleport-2-flight.mp4"))
    # Played at 60 frames a second every source frame shows once: 2.5x faster
    # and still perfectly smooth. The two near-still moments go faster.
    pick = [("a", i) for i in range(0, 166)] + [("a", i) for i in range(166, 188, 2)]
    pick += [("b", i) for i in range(8, 22, 2)] + [("b", i) for i in range(22, 160)]
    clips = {"a": a, "b": b}
    join = next(i for i, (c, _) in enumerate(pick) if c == "b")
    wide, tall = [], []
    n = len(pick)
    for i, (c, f) in enumerate(pick):
        frame = clips[c][f]
        if c == "b" and i - join < 8:  # melt the shared keyframe
            frame = mix(a[-1], frame, (i - join + 1) / 9)
        # The last half second opens into white: the app builds in from it.
        k = float(smooth(np.array((i - (n - 34)) / 30)))
        if k > 0:
            frame = mix(frame, np.full_like(frame, 255), k)
        wide.append(frame)
        t = f / 24 if c == "a" else 8
        cx = np.interp(t, [p[0] for p in FACE], [p[1] for p in FACE]) if c == "a" else 0.5
        x0 = cx * W - H / 2
        x0 = min(max(x0, 0), W - H)
        m = np.float32([[1, 0, -x0], [0, 1, 0]])
        tall.append(cv2.warpAffine(frame, m, (H, H), flags=cv2.INTER_LINEAR))
    write("teleport", wide, 60, 23)
    write("teleport-m", tall, 60, 25)


def finish():
    """There and back over the first second: a slow, happy cheer."""
    a = read(os.path.join(CLIPS, "teleport-1-headset.mp4"))[:27]
    fps, secs, top = 30, 6, 24.0
    frames = []
    for i in range(fps * secs):
        u = i / (fps * secs)
        t = top * (0.5 - 0.5 * math.cos(2 * math.pi * u))
        j = int(t)
        frames.append(flow_mix(a[j], a[min(j + 1, len(a) - 1)], t - j))
    write("finish", frames, fps, 25)
    x0 = W - H
    write("finish-m", [f[:, x0:].copy() for f in frames], fps, 26)


_flow = {}


def flow_mix(a, b, k):
    """The moment between two frames, by moving pixels rather than ghosting them."""
    if k < 0.02:
        return a
    key = (id(a), id(b))
    if key not in _flow:
        ga, gb = (cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) for x in (a, b))
        _flow[key] = cv2.calcOpticalFlowFarneback(ga, gb, None, 0.5, 4, 25, 3, 7, 1.5, 0)
    fl = _flow[key]
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    fa = cv2.remap(a, gx - fl[..., 0] * k, gy - fl[..., 1] * k, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    fb = cv2.remap(b, gx + fl[..., 0] * (1 - k), gy + fl[..., 1] * (1 - k), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return mix(fa, fb, k)


# ── The loops ───────────────────────────────────────────────────────────────

def loop(name, clip, sky=None, centre=0.5):
    # The clip waits on disk too, mapped rather than loaded.
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        path, count = os.path.join(tmp, "clip"), 0
        cap = cv2.VideoCapture(os.path.join(CLIPS, clip + ".mp4"))
        plate = None
        with open(path, "wb") as raw:
            while True:
                ok, f = cap.read()
                if not ok:
                    break
                if f.shape[1] != W:
                    f = cv2.resize(f, (W, H), interpolation=cv2.INTER_AREA)
                if sky:
                    # A calm sky, always the same one: Veo faded clouds in and out of it.
                    if plate is None:
                        top, bottom = sky
                        k = 1 - smooth((np.arange(H, dtype=np.float32) - top) / (bottom - top))
                        k = k.astype(np.float32)[:, None, None]
                        plate = f.astype(np.float32) * k
                    f = (f.astype(np.float32) * (1 - k) + plate).round().astype(np.uint8)
                raw.write(f.tobytes())
                count += 1
        cap.release()
        frames = np.memmap(path, np.uint8, "r", shape=(count, H, W, 3))
        tail = 14
        n = count - tail
        out = (mix(frames[n + i], frames[i], float(smooth(np.array((i + 1) / (tail + 1))))) if i < tail else frames[i] for i in range(n))
        both(name, out, 24, centre)
        del out, frames


def both(name, frames, fps, centre=0.5):
    """The three crops of one story scene, all cut from the same wide picture
    with more ground under it: `-w` for wide windows, the plain one, `-m` for
    phones. Mox is the same size in the first two."""
    keep = tuple(x + SIDE for x in MOX[name])
    x0 = SIDE + int(min(max(centre * W - 288, 0), W - 576))
    # The finished pictures wait on disk and the films are encoded one at a
    # time: a long wide scene doesn't fit in a small machine's memory.
    with tempfile.TemporaryDirectory() as tmp:
        full, tall = os.path.join(tmp, "full"), os.path.join(tmp, "tall")
        with open(full, "wb") as a, open(tall, "wb") as b:
            for f in widen(name, frames):
                a.write(ground(f, 72, keep).tobytes())
                b.write(ground(f[:, x0 : x0 + 576], 160, (keep[0] - x0, keep[1] - x0)).tobytes())
        write(name + "-w", stored(full, H + 72, W + 2 * SIDE), fps, 26)
        write(name, (f[:, SIDE : SIDE + W] for f in stored(full, H + 72, W + 2 * SIDE)), fps, 26)
        write(name + "-m", stored(tall, H + 160, 576), fps, 27)


def stored(path, h, w):
    """The frames written to a work file, read back one by one."""
    with open(path, "rb") as f:
        while len(data := f.read(h * w * 3)) == h * w * 3:
            yield np.frombuffer(data, np.uint8).reshape(h, w, 3)


# ── Home's daylight scene: only Mox moves ──────────────────────────────────

def day():
    """Mox from the Flow clip, laid over the untouched keyframe, so nothing but
    Mox can ever move. The clip starts and ends on that keyframe, so it loops."""
    clip = read(os.path.join(CLIPS, "day-wave.mp4"))
    im = cv2.imdecode(np.fromfile(os.path.join(SRC, "k-day.jpg"), np.uint8), cv2.IMREAD_COLOR)
    big = (im.shape[1], im.shape[0])
    small = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
    # Everywhere Mox ever is: pixels that changed in a few frames, the one
    # solid shape of them, holes filled, with a soft edge.
    changed = sum((cv2.absdiff(f, clip[0]).max(axis=2) > 24).astype(np.uint16) for f in clip)
    mask = cv2.morphologyEx((changed >= 3).astype(np.uint8) * 255, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    shapes, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    mask = cv2.drawContours(np.zeros_like(mask), [max(shapes, key=cv2.contourArea)], -1, 255, -1)
    mask = cv2.GaussianBlur(cv2.dilate(mask, np.ones((13, 13), np.uint8)), (0, 0), 5)
    alpha = cv2.resize(mask, big, interpolation=cv2.INTER_LINEAR).astype(np.float32)[..., None] / 255
    # The clip's colours, nudged back to the picture's, so no edge shows.
    shift = (small - clip[0].astype(np.float32))[mask == 0].mean(axis=0)
    base = im.astype(np.float32)

    def frames():
        for f in clip[:-1]:
            up = cv2.resize(np.clip(f + shift, 0, 255).astype(np.uint8), big, interpolation=cv2.INTER_LANCZOS4)
            yield (base * (1 - alpha) + up * alpha).round().astype(np.uint8)

    write("day", frames(), 24, 22)


# ── A still brought to life ─────────────────────────────────────────────────

def alive(name, picture, act, eyes, blinks, secs=8, fps=30, centre=0.5):
    im = still(picture)
    bare = eyeless(im, eyes)
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    def moving():
        for i in range(secs * fps):
            dx, dy = act(gx, gy, i / (secs * fps))
            now = blink(im, bare, i / (secs * fps), blinks, eyes, secs)
            yield cv2.remap(now, gx - dx.astype(np.float32), gy - dy.astype(np.float32), cv2.INTER_CUBIC,
                            borderMode=cv2.BORDER_REPLICATE)

    both(name, moving(), fps, centre)


def blob(gx, gy, cx, cy, rx, ry, soft=0.45):
    """1 inside an oval, easing to 0 outside it."""
    d = np.sqrt(((gx - cx) / rx) ** 2 + ((gy - cy) / ry) ** 2)
    return 1 - smooth((d - 1) / soft)


def lean(gx, gy, mask, px, py, deg):
    """Turn what's under the mask about a point."""
    r = math.radians(deg)
    x, y = gx - px, gy - py
    return mask * (x * (math.cos(r) - 1) - y * math.sin(r)), mask * (x * math.sin(r) + y * (math.cos(r) - 1))


def eyeless(im, eyes):
    """The face with its eyes painted away, for the eyelids to close over."""
    mask = np.zeros((H, W), np.uint8)
    for cx, cy, rx, ry in eyes:
        cv2.ellipse(mask, (round(cx), round(cy)), (round(rx), round(ry)), 0, 0, 360, 255, -1)
    return cv2.inpaint(im, mask, 5, cv2.INPAINT_TELEA)


def blink(im, bare, u, at, eyes, secs):
    """Eyes close by getting flatter, never by bending the face around them."""
    shut = max((1 - float(smooth(np.array(abs(u - t) * secs / 0.14))) for t in at), default=0)
    if shut <= 0.01:
        return im
    s = 1 - 0.86 * shut
    out = im.astype(np.float32)
    clean = bare.astype(np.float32)
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    for cx, cy, rx, ry in eyes:
        cover = blob(gx, gy, cx, cy, rx, ry, 0.12)[..., None]
        flat = cv2.remap(im, gx, cy + 2 * shut + (gy - cy - 2 * shut) / s, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        lid = blob(gx, gy, cx, cy + 2 * shut, rx * 0.96, ry * 0.92 * s, 0.12)[..., None]
        out = out * (1 - cover) + clean * cover
        out = out * (1 - lid) + flat.astype(np.float32) * lid
    return out.round().clip(0, 255).astype(np.uint8)


def breeze(gx, gy, u, horizon, amount):
    """Flowers and grass sway more the nearer they are."""
    near = np.clip((gy - horizon) / (H - horizon), 0, 1)
    a = 2 * math.pi * u
    return amount * near * (np.sin(2 * a + gx * 0.011 + gy * 0.006) + 0.5 * np.sin(3 * a - gx * 0.02 + 1.3))


def act_planning(gx, gy, u):
    a = 2 * math.pi * u
    mox = blob(gx, gy, 598, 500, 100, 150)
    cal = blob(gx, gy, 716, 520, 80, 105, 0.3)
    dx, dy = lean(gx, gy, mox, 598, 632, 1.5 * math.sin(a) + 0.5 * math.sin(3 * a))
    dy = dy + mox * np.clip((632 - gy) / 240, 0, 1) * 2.2 * math.sin(2 * a)
    hand = blob(gx, gy, 672, 522, 20, 18, 0.7)
    dx = dx + hand * 2.6 * math.sin(4 * a)
    grass = 1 - np.maximum(mox, cal)
    dx = dx + grass * breeze(gx, gy, u, 440, 4.2)
    return dx, dy


JOBS = {
    "teleport": teleport,
    "finish": finish,
    "writing": lambda: loop("writing", "say-writing", sky=(200, 322)),
    "looking": lambda: loop("looking", "say-looking"),
    "relaxing": lambda: loop("relaxing", "say-relaxing"),
    "planning": lambda: alive("planning", "s3-calendar.jpg", act_planning,
                              ((568.5, 488.5, 14, 18), (623.6, 477, 14, 18)), (0.18, 0.62, 0.67), centre=0.505),
    "day": day,
}


def main():
    os.makedirs(OUT, exist_ok=True)
    if WORK:
        tempfile.tempdir = WORK
    for name, job in JOBS.items():
        if not ONLY or name in ONLY:
            job()


if __name__ == "__main__":
    main()
