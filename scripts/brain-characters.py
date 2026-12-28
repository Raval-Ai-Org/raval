#!/usr/bin/env python3
"""
Builds the four brain characters (src/components/app/brain/BrainCharacter.tsx).

    python scripts/brain-characters.py cut                    the owner's pictures -> see-through masters
    python scripts/brain-characters.py keys                   key-colour frames to animate in Google Flow
    python scripts/brain-characters.py stills                 public/brains/<name>.webp
    python scripts/brain-characters.py films <ffmpeg> [name]  public/brains/film/<name>.mp4 (acting)
    python scripts/brain-characters.py dance <ffmpeg> [name]  public/brains/film/<name>-dance.mp4

Sources: docs/marketing/brain-characters/ (the owner's four pictures, 2026-12-29).
A film is plain H.264 with the colour on top and its matte below, like Mox's
moods (scripts/mox-moods.py), so it plays see-through in every browser.
"""

import os
import subprocess
import sys

import cv2
import numpy as np

cv2.setNumThreads(2)  # four films can be made side by side

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "docs", "marketing", "brain-characters")
OUT = os.path.join(ROOT, "public", "brains")
NAMES = ["brand", "audience", "competitors", "market"]
# The key screen (BGR): never a colour the character or its props wear.
KEY = {"brand": (0, 255, 0), "audience": (0, 255, 0), "competitors": (0, 255, 0), "market": (255, 0, 0)}
# White gaps between an arm and the body (or a bag's handles): one point in each.
POCKETS = {"audience": [(175, 717), (208, 734)], "competitors": [(1356, 1150)], "market": [(243, 924), (300, 1092)]}
FILM = 400  # one square frame
FPS = 30
SECONDS = 6
KEY_BOX, KEY_FILL = 480, 0.92  # the character in a key frame
FILL = KEY_BOX * KEY_FILL / 700  # room for a whole dance: nothing is ever cut


def load(path, flag=cv2.IMREAD_COLOR):
    return cv2.imdecode(np.fromfile(path, np.uint8), flag)


def save(path, im, args=()):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    cv2.imencode(os.path.splitext(path)[1], im, list(args))[1].tofile(path)


def cut(name):
    im = load(os.path.join(SRC, name + ".jpg")).astype(np.float32)
    bg = np.median(np.concatenate([im[:12].reshape(-1, 3), im[-12:].reshape(-1, 3)]), axis=0)
    # Background: near-neutral, near-white, and joined to the border, plus the
    # gaps between an arm and the body (POCKETS). Eye glints and paper stay.
    pale = ((im.max(2) - im.min(2) < 14) & (im.min(2) > 232)).astype(np.uint8)
    _, lab = cv2.connectedComponents(pale, connectivity=4)
    back = (lab == lab[0, 0]).astype(np.uint8)
    for x, y in POCKETS.get(name, []):
        back[lab == lab[y, x]] = 1
    solid = 1 - back
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid, connectivity=4)
    solid = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    # Colour comes from just inside the edge, so no pale rim is left.
    core = cv2.erode(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    _, near = cv2.distanceTransformWithLabels(1 - core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(core)
    table = np.zeros((near.max() + 1, 3), np.float32)
    table[near[ys, xs]] = im[ys, xs]
    inner = cv2.GaussianBlur(table[near], (0, 0), 1.2)
    colour = np.where(core[..., None] > 0, im, inner)
    alpha = cv2.GaussianBlur(cv2.erode(solid, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.0)
    rgba = np.dstack([colour, alpha * 255])
    save(os.path.join(SRC, name + ".png"), np.clip(rgba, 0, 255).astype(np.uint8))


def framed(name, size, fill):
    """The character centred in a square, filling `fill` of it (premultiplied),
    and the map from the owner's picture to that square: (scale, dx, dy)."""
    im = load(os.path.join(SRC, name + ".png"), cv2.IMREAD_UNCHANGED).astype(np.float32)
    ys, xs = np.nonzero(im[..., 3] > 6)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    k = size * fill / max(x1 - x0, y1 - y0)
    dx, dy = size / 2 - k * (x0 + x1) / 2, size / 2 - k * (y0 + y1) / 2
    im[..., :3] *= im[..., 3:] / 255
    # Halve first where the picture is much bigger, so nothing shimmers.
    half = 1.0
    while k / half < 0.6:
        im, half = cv2.resize(im, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA), half / 2
    m = np.float32([[k / half, 0, dx], [0, k / half, dy]])
    return cv2.warpAffine(im, m, (size, size), flags=cv2.INTER_LINEAR), (k, dx, dy)


def straight(pm):
    """Premultiplied -> ordinary RGBA, the colour carried a little past the edge."""
    a = np.clip(pm[..., 3:], 0, 255)
    soft = cv2.GaussianBlur(pm, (0, 0), 3)
    rgb = np.where(a > 8, pm[..., :3] * 255 / np.maximum(a, 1), soft[..., :3] * 255 / np.maximum(soft[..., 3:], 1))
    return np.clip(np.concatenate([rgb, a], 2), 0, 255).astype(np.uint8)


def over(rgba, back):
    a = rgba[..., 3:].astype(np.float32) / 255
    return (rgba[..., :3] * a + np.float32(back) * (1 - a)).astype(np.uint8)


def keys(name):
    """1280x720, room to dance on every side: a tight frame is how a hat gets cut."""
    full = np.zeros((720, 1280, 4), np.uint8)
    full[120:600, 400:880] = straight(framed(name, KEY_BOX, KEY_FILL)[0])
    save(os.path.join(SRC, "keys", f"brain-{name}.png"), over(full, KEY[name]))


def stills(name):
    """The big still sits exactly on a film's first frame; the small one is tight, for icons."""
    for size, fill, tail in ((FILM * 2, FILL, ""), (128, 0.98, "-s")):
        big = framed(name, size * 2, fill)[0]
        pm = cv2.resize(big, (size, size), interpolation=cv2.INTER_AREA)
        save(os.path.join(OUT, name + tail + ".webp"), straight(pm), [cv2.IMWRITE_WEBP_QUALITY, 90])


# ── the films: a soft puppet rig ──────────────────────────────────────────────
#
# Every move is a warp of the owner's own picture, never a redraw. Points are in
# that picture's pixels. A part carries a prop rigidly and lets the jelly around
# it follow; an eye is lifted off, the skin under it filled, and laid back shut.


def ramp(t, a, b):
    x = np.clip((t - a) / (b - a), 0, 1)
    return x * x * x * (x * (x * 6 - 15) + 10)


def hold(t, a, b, c, d):
    """Up over a..b, held, down over c..d."""
    return ramp(t, a, b) * (1 - ramp(t, c, d))


def swing(t, a, b, turns):
    """A swing that starts and ends still."""
    return np.sin((t - a) / (b - a) * 2 * np.pi * turns) * hold(t, a, a + (b - a) * 0.25, b - (b - a) * 0.35, b)


def blink(t, *at):
    return max(hold(t, s, s + 0.10, s + 0.13, s + 0.27) for s in at)


# name: the parts (outline, pivot, how far the pull reaches over the body) and
# the eyes (outline as an ellipse: centre and half sizes; the height it closes
# to; the bend of the shut lid; a line above which nothing belongs to the eye).
RIG = {
    "brand": {
        "foot": (770, 1384),
        "parts": {
            "brush": ([(70, 630), (180, 640), (260, 800), (420, 1330), (360, 1350), (290, 1210), (180, 1190), (180, 1060), (90, 800)], (262, 1112), 70),
            "hat": ([(200, 640), (200, 500), (380, 200), (700, 200), (880, 300), (860, 415), (330, 650)], (600, 560), 90),
            "palette": ([(1070, 1000), (1210, 890), (1400, 880), (1520, 960), (1480, 1160), (1200, 1250), (1070, 1160)], (1290, 1050), 120),
        },
        "eyes": [((700, 816), (60, 82), 830, -16, None), ((1018, 815), (60, 82), 830, -16, None)],
    },
    "audience": {
        "foot": (590, 945),
        "parts": {
            "bag": ([(55, 720), (180, 625), (290, 640), (300, 760), (350, 985), (240, 995), (55, 940)], (232, 640), 60),
            "arm": ([(330, 640), (380, 570), (510, 580), (505, 620), (465, 680), (330, 720)], (270, 690), 46),
            "board": ([(815, 505), (930, 495), (1035, 545), (1035, 740), (945, 840), (720, 815)], (965, 715), 46),
            "browL": ([(430, 305), (545, 305), (545, 340), (430, 340)], (486, 322), 14),
            "browR": ([(662, 270), (765, 270), (765, 312), (662, 312)], (713, 290), 18),
        },
        "eyes": [((505, 440), (42, 45), 440, 8, ((440, 427), (560, 427))), ((709, 439), (42, 45), 440, 8, ((650, 426), (770, 426)))],
    },
    "competitors": {
        "foot": (850, 1505),
        "parts": {
            "glass": ([(345, 820), (400, 660), (590, 575), (770, 640), (832, 820), (760, 990), (600, 1065), (480, 1060), (390, 1240), (310, 1385), (225, 1330), (240, 1130), (390, 1000)], (312, 1175), 90),
            "hat": ([(765, 240), (930, 240), (1010, 80), (1330, 120), (1360, 380), (1460, 500), (1340, 545), (1000, 470)], (1120, 420), 80),
        },
        "eyes": [((640, 835), (93, 126), 850, -14, None), ((1040, 845), (70, 92), 868, -8, ((950, 801), (1130, 733)))],
    },
    "market": {
        "foot": (785, 1318),
        "parts": {
            "ruler": ([(85, 640), (110, 640), (615, 1135), (215, 1235), (180, 1115), (90, 1080), (95, 960), (140, 930)], (160, 1035), 70),
            "calc": ([(1225, 735), (1505, 830), (1515, 1060), (1370, 1232), (1095, 1130)], (1440, 1060), 120),
            "specs": ([(340, 690), (420, 600), (570, 555), (780, 660), (1000, 555), (1150, 630), (1220, 700), (1150, 770), (1000, 890), (780, 740), (570, 890), (430, 800), (340, 730)], (783, 700), 50),
        },
        "eyes": [((606, 735), (58, 83), 748, -16, None), ((957, 735), (58, 83), 748, -16, None)],
    },
}


def pose(name, t):
    """What moves at second t (0 and SECONDS are the picture itself).
    Parts: (degrees, dx, dy). Body: (squash, lean in degrees, lift). Eyes: 0 open, 1 shut."""
    breath = (1 - np.cos(2 * np.pi * t / 2)) / 2  # three breaths a film
    if name == "brand":
        look = hold(t, 0.7, 1.3, 3.2, 3.9)
        hop = hold(t, 4.15, 4.35, 4.4, 4.7)
        dab = swing(t, 0.8, 3.7, 4)
        return {
            "brush": (9 * look * 0.6 + 8 * dab, 8 * look, -26 * look + 14 * dab),
            "hat": (-3.5 * look + 2 * swing(t, 4.2, 5.6, 2), 0, -26 * hop - 4 * breath),
            "palette": (3.5 * swing(t, 1.0, 3.9, 2), 0, -9 * look - 8 * hop),
        }, (0.018 * breath - 0.035 * hop + 0.03 * hold(t, 4.65, 4.8, 4.8, 5.2), -2.6 * look, 34 * hop), [blink(t, 0.45, 3.45, 5.0)] * 2
    if name == "audience":
        look = hold(t, 0.6, 1.1, 2.9, 3.5)
        doubt = hold(t, 3.4, 3.8, 4.7, 5.3)
        tap = swing(t, 1.1, 3.0, 3)
        return {
            "bag": (4 * swing(t, 0.5, 5.6, 3), 0, 0),
            "arm": (5 * tap, 5 * look, 0),
            "board": (-5 * look + 1.6 * tap, 0, -13 * look),
            "browL": (5 * doubt, 0, 5 * doubt),
            "browR": (-5 * doubt, 0, -15 * doubt - 5 * look),
        }, (0.016 * breath + 0.012 * doubt, 2.0 * look - 2.4 * doubt, 0), [max(blink(t, 0.4, 3.1, 5.2), 0.35 * doubt), blink(t, 0.4, 3.1, 5.2)]
    if name == "competitors":
        scan = swing(t, 0.6, 4.4, 1.5)
        close = hold(t, 1.0, 1.7, 3.2, 3.9)
        return {
            "glass": (2.4 * scan, 12 * scan, -10 * close),
            "hat": (3.2 * swing(t, 0.8, 4.6, 1.5) + 4 * hold(t, 4.4, 4.7, 4.9, 5.4), 0, -7 * hold(t, 4.4, 4.7, 4.9, 5.4)),
            "loupe": (0.16 * close,),
        }, (0.016 * breath + 0.012 * close, 2.4 * scan, 0), [blink(t, 0.4, 4.45), max(blink(t, 0.4, 4.45), 0.42 * close)]
    nod = swing(t, 2.6, 4.6, 2)
    hop = hold(t, 4.5, 4.7, 4.75, 5.05)
    work = hold(t, 0.6, 1.1, 2.5, 3.0)
    return {
        "ruler": (-6 * swing(t, 2.4, 4.9, 2), 0, -12 * hop),
        "calc": (2.6 * work + 1.6 * swing(t, 0.9, 2.8, 4), 0, -10 * work - 8 * hop),
        "specs": (1.6 * nod, 0, 8 * work - 10 * hold(t, 2.9, 3.1, 3.4, 3.8)),
    }, (0.018 * breath - 0.035 * hop + 0.03 * hold(t, 5.0, 5.15, 5.15, 5.5), 2.6 * work - 1.6 * nod, 32 * hop), [blink(t, 0.45, 3.2, 5.2)] * 2


def rig(name, size, fill=FILL):
    """Weights on the working frame, and the frame itself."""
    im, (k, dx, dy) = framed(name, size, fill)
    to = lambda pts: np.float32(pts) * k + np.float32([dx, dy])
    r = RIG[name]
    parts = {}
    loose = None
    for key, (outline, pivot, reach) in r["parts"].items():
        inside = np.zeros((size, size), np.uint8)
        cv2.fillPoly(inside, [np.round(to(outline)).astype(np.int32)], 1)
        far = cv2.distanceTransform(1 - inside, cv2.DIST_L2, 5) / (reach * k)
        w = 1 - ramp(far, 0, 1)
        if key == "brush":  # held in thin air and swung wide: its own layer
            loose = im * cv2.GaussianBlur(inside.astype(np.float32), (0, 0), 1)[..., None]
            im = im - loose
        parts[key] = (w.astype(np.float32), to(pivot))
    skin, eyes = im.copy(), []
    Y, X = np.mgrid[:size, :size].astype(np.float32)
    for centre, (hw, hh), shut, bend, line in r["eyes"]:
        (ex, ey), hw, hh = to(centre), hw * k, hh * k
        d = np.hypot((X - ex) / hw, (Y - ey) / hh)
        m = np.clip((1 - d) * min(hw, hh) + 0.5, 0, 1)
        if line:
            (x0, y0), (x1, y1) = to(line)
            m *= np.clip(Y - (y0 + (X - x0) * (y1 - y0) / (x1 - x0)) + 0.5, 0, 1)
        x0, x1, y0, y1 = int(ex - hw * 1.6), int(ex + hw * 1.6), int(ey - hh * 1.6), int(ey + hh * 1.6)
        box = np.s_[y0:y1, x0:x1]
        hole = (m[box] > 0).astype(np.uint8)
        around = (d[box] < 1.12).astype(np.uint8)  # a brow on the eye never bleeds into the skin
        if line:
            around |= cv2.dilate((im[box][..., :3].max(2) < 110).astype(np.uint8), np.ones((7, 7), np.uint8)) * (d[box] < 1.5)
        filled = cv2.inpaint(np.clip(im[box][..., :3], 0, 255).astype(np.uint8), around.astype(np.uint8), 5, cv2.INPAINT_TELEA).astype(np.float32)
        filled = cv2.GaussianBlur(filled, (0, 0), 3)
        skin[box][..., :3] = np.where(hole[..., None] > 0, filled, im[box][..., :3])
        eyes.append((box, m[box].astype(np.float32), to((0, shut))[1] - y0, bend * k, ex - x0, hw))
    lens = (to((590, 820)), 212 * k, to(r["eyes"][0][0]))
    return im, k, to(r["foot"]), parts, (skin, eyes), lens, loose


def lids(im, skin, eyes, shut):
    """The picture with its eyes as far shut as `shut` says (0..1 each)."""
    if max(shut) < 0.002:
        return im
    out = im.copy()
    for (box, m, at, bend, ex, hw), v in zip(eyes, shut):
        if v < 0.002:
            continue
        h, w = m.shape
        Y, X = np.mgrid[:h, :w].astype(np.float32)
        q = 1 - 0.87 * v
        y = (Y - at - bend * v * (((X - ex) / hw) ** 2 - 0.4)) / q + at
        # Shut, the lid is a clean dark line: the glint melts into it.
        eye = np.dstack([im[box][..., :3] * m[..., None], m])
        eye = cv2.remap(eye, X, y.astype(np.float32), cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
        a = eye[..., 3:]
        ink = ramp(v, 0.45, 0.9)
        colour = eye[..., :3] * (1 - ink) + a * np.float32([24, 16, 20]) * ink
        out[box][..., :3] = colour + skin[box][..., :3] * (1 - a)
    return out


def frame(name, t, r, grid):
    im, k, foot, parts, (skin, eyes), lens, loose = r
    size = im.shape[0]
    moves, (squash, lean, lift), shut = pose(name, t)
    X, Y = grid
    # The whole body, standing on its foot.
    x, y = X - foot[0], Y - foot[1] + lift * k
    c, s = np.cos(np.radians(-lean)), np.sin(np.radians(-lean))
    x, y = x * c - y * s, x * s + y * c
    x, y = x / (1 + squash) + foot[0], y / (1 - squash) + foot[1]
    for key, move in moves.items():
        if key == "loupe":
            (lx, ly), far, (ex, ey) = lens
            d = np.hypot(x - lx, y - ly) / far
            z = 1 / (1 + move[0] * (1 - ramp(d, 0.55, 0.98)))
            x, y = ex + (x - ex) * z, ey + (y - ey) * z
            continue
        w, (px, py) = parts[key]
        w = cv2.remap(w, x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR)
        deg, mx, my = move
        if key == "brush":
            c, s = np.cos(np.radians(-deg)), np.sin(np.radians(-deg))
            rx, ry = x - px - mx * k, y - py - my * k
            held = [(rx * c - ry * s + px).astype(np.float32), (rx * s + ry * c + py).astype(np.float32)]
        a = np.radians(-deg) * w
        rx, ry = x - px - mx * k * w, y - py - my * k * w
        x = (rx * np.cos(a) - ry * np.sin(a) + px).astype(np.float32)
        y = (rx * np.sin(a) + ry * np.cos(a) + py).astype(np.float32)
    out = cv2.remap(lids(im, skin, eyes, shut), x.astype(np.float32), y.astype(np.float32), cv2.INTER_CUBIC, borderValue=(0, 0, 0, 0))
    if loose is not None:
        top = np.clip(cv2.remap(loose, *held, cv2.INTER_CUBIC, borderValue=(0, 0, 0, 0)), 0, 255)
        out = top + out * (1 - top[..., 3:] / 255)
    return np.clip(out, 0, 255)


def film_frames(name, every=1):
    size = FILM * 2
    r = rig(name, size)
    grid = [g.astype(np.float32) for g in np.meshgrid(np.arange(size), np.arange(size))]
    for i in range(0, FPS * SECONDS, every):
        yield cv2.resize(frame(name, i / FPS, r, grid), (FILM, FILM), interpolation=cv2.INTER_AREA)


def write(name, frames, fps):
    """Premultiplied RGBA frames -> the film, colour on top and matte below."""
    path = os.path.join(OUT, "film", name + ".mp4")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    p = subprocess.Popen(
        [FFMPEG, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{FILM}x{FILM * 2}", "-r", str(fps), "-i", "-",
         "-vf", "scale=out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-g", str(fps * 2),
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", "-an", path],
        stdin=subprocess.PIPE)
    n = 0
    for pm in frames:
        im = straight(pm)
        # A mid grey ground past the edge would tint it: keep the carried colour.
        p.stdin.write(np.concatenate([im[..., :3], np.repeat(im[..., 3:], 3, 2)]).tobytes())
        n += 1
    p.stdin.close()
    if p.wait():
        raise SystemExit("ffmpeg failed on " + name)
    print(f"{name}: {n / fps:.1f} s, {os.path.getsize(path) // 1024} KB")


def films(name):
    write(name, film_frames(name), FPS)


# ── the dances: Veo clips (Google Flow, clips/<name>.mp4) ─────────────────────
#
# Each clip starts and ends on the key frame. It is keyed, trimmed and played at
# 30 frames a second. Veo gave the ones with glasses white eyeballs and brown
# irises: the owner's own eyes are laid back inside the lenses, frame by frame.

# name: the frames kept (first, last, step); what is left out melts over MELT frames
CUTS = {
    "brand": [(0, 141), (142, 176, 2), (177, 186)],
    "audience": [(0, 148)],
    "competitors": [(0, 94), (128, 146)],
    "market": [(0, 174)],
}
MELT = 5
SIDE = 700  # the square of the 1280x720 clip that a film shows
FLOOR = {"brand": 505, "audience": 530, "competitors": 550, "market": 490}  # legs are below this
LENS = {"audience": (115, 76), "market": (133, 86)}  # between the lenses, and across one


def read_clip(name):
    cap, out = cv2.VideoCapture(os.path.join(SRC, "clips", name + ".mp4")), []
    while True:
        ok, f = cap.read()
        if not ok:
            return out
        out.append(f)


def lenses(f, name):
    """Middle of the left and the right lens, or None."""
    apart, wide = LENS[name]
    dark = cv2.morphologyEx((f.max(2) < 105).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    n, _, st, _ = cv2.connectedComponentsWithStats(1 - dark, connectivity=4)
    found = [(x + w / 2, y + h / 2, abs(w - wide) + abs(h - wide)) for x, y, w, h, _ in st[1:n] if abs(w - wide) < 14 and abs(h - wide) < 14]
    pairs = [(abs(np.hypot(b[0] - a[0], b[1] - a[1]) - apart) + a[2] + b[2], a[:2], b[:2]) for a in found for b in found if a[0] < b[0] and abs(a[1] - b[1]) < apart * 0.6]
    pairs = [q for q in pairs if q[0] < 40]
    return np.float32(min(pairs)[1:]) if pairs else None


def own_eyes(clip, name):
    """The clip with the owner's eyes inside the glasses."""
    at = [lenses(f, name) for f in clip]
    good = [i for i, a in enumerate(at) if a is not None]
    print(f"{name}: glasses found in {len(good)} of {len(clip)} frames")
    flat = np.float32([at[i].ravel() for i in good])
    at = np.stack([np.interp(range(len(clip)), good, flat[:, j]) for j in range(4)], 1)
    pad = np.pad(at, ((1, 1), (0, 0)), "edge")
    at = ((pad[:-2] + 2 * at + pad[2:]) / 4).reshape(-1, 2, 2).astype(np.float32)
    im, _, _, _, (skin, eyes), _, _ = rig(name, KEY_BOX, KEY_FILL)
    far = LENS[name][1] / 2 - 3
    Y, X = np.mgrid[:720, :1280].astype(np.float32)
    out = []
    for i, f in enumerate(clip):
        shut = blink(i / FPS, 0.9, 2.5, 4.1)
        face = np.zeros((720, 1280, 3), np.float32)
        face[120:600, 400:880] = lids(im, skin, eyes, [shut, shut])[..., :3]
        turn = lambda q: np.arctan2(q[1][1] - q[0][1], q[1][0] - q[0][0])
        a = turn(at[i]) - turn(at[0])
        f = f.astype(np.float32)
        for (sx, sy), (tx, ty) in zip(at[0], at[i]):
            d = np.hypot(X - tx, Y - ty)
            m = np.clip((far - d) / 3 + 0.5, 0, 1)
            c, s = np.cos(a), np.sin(a)
            got = cv2.warpAffine(face, np.float32([[c, -s, tx - c * sx + s * sy], [s, c, ty - s * sx - c * sy]]), (1280, 720), flags=cv2.INTER_CUBIC)
            f = f * (1 - m[..., None]) + np.clip(got, 0, 255) * m[..., None]
        out.append(np.clip(f, 0, 255).astype(np.uint8))
    return out


def legs(f, name, leg):
    """Legs that fade in or out are part screen: take the screen back out of them.
    `leg` is their own colour. Answers where, their colour, and how solid they are."""
    low, screen = f[FLOOR[name] :], np.median(f[:12].reshape(-1, 3), 0)
    way = leg - screen
    t = ((low - screen) @ way) / (way @ way)
    # Only what lies between the screen and the leg is a leg, never a prop.
    off = np.linalg.norm(low - screen - t[..., None] * way, axis=2)
    where = (off < (32 if name == "market" else 70)) & (t < 0.93)
    t = np.clip(t, 0, 1)
    own = (low - (1 - t[..., None]) * screen) / np.maximum(t, 0.35)[..., None]
    own = np.where(t[..., None] > 0.35, own, leg)
    return where, np.clip(own, 0, 255), np.clip((t - 0.08) / 0.82, 0, 1)


def keyed(f, name, leg):
    """Premultiplied RGBA without the screen."""
    f = f.astype(np.float32)
    where, own, solid = legs(f, name, leg)
    s = 0 if name == "market" else 1
    rest = np.maximum(f[..., 2], f[..., 1 - s])
    k = f[..., s] - rest
    k /= np.median(k[:50])
    a = np.clip((0.72 - k) / 0.6, 0, 1)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > 0.35).astype(np.uint8), connectivity=8)
    big = lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
    a *= cv2.dilate(big.astype(np.uint8), np.ones((7, 7), np.uint8))
    # Paint dabs and glints inside the body are the character's own.
    hole = cv2.erode(big.astype(np.uint8), np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(1 - hole, connectivity=4)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 500 and k[lab == i].max() < 0.75:
            a[lab == i] = 1
    # Screen light on the rim and in the glass goes.
    rim = cv2.GaussianBlur(cv2.dilate((a < 0.97).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32), (0, 0), 1.5)
    f[..., s] = np.where(k > -9, np.minimum(f[..., s], rest) * rim + f[..., s] * (1 - rim), f[..., s])
    a = np.clip((cv2.GaussianBlur(a, (0, 0), 0.8) - 0.12) / 0.8, 0, 1)
    low = np.s_[FLOOR[name] :]
    a[low] = np.where(where, np.minimum(solid, cv2.dilate(a[low], np.ones((3, 3))) if solid.max() > 0.9 else solid), a[low])
    f[low] = np.where(where[..., None], own, f[low])
    return np.dstack([f * a[..., None], a * 255])


def boxed(pm):
    """The square of the frame, a far-swung prop drawn in so it never touches the edge."""
    air = 0.04 * SIDE
    xs = np.nonzero((pm[..., 3] > 60).sum(0) > 2)[0]
    left, right = 640 - SIDE / 2, 640 + SIDE / 2
    x = np.float32(left + (np.arange(FILM * 2) + 0.5) * SIDE / (FILM * 2) - 0.5)
    inner = 200.0  # this far from the middle nothing is touched
    for edge, sign, far in ((left + air, -1, 640 - xs.min()), (right - air, 1, xs.max() - 640)):
        room = abs(edge - 640)
        if far > room:
            q = (far - inner) / (room - inner)
            r = sign * (x - 640)
            x = np.where(r > inner, 640 + sign * (inner + (r - inner) * q), x)
    y = np.float32(360 - SIDE / 2 + (np.arange(FILM * 2) + 0.5) * SIDE / (FILM * 2) - 0.5)
    big = cv2.remap(pm.astype(np.float32), *np.meshgrid(x.astype(np.float32), y), cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
    return cv2.resize(big, (FILM, FILM), interpolation=cv2.INTER_AREA)


def dance_frames(name):
    clip = read_clip(name)
    if name in LENS:
        clip = own_eyes(clip, name)
    solid = clip[60][FLOOR[name] + 35 :].reshape(-1, 3).astype(np.float32)
    s = 0 if name == "market" else 1
    solid = solid[solid[:, s] - np.maximum(solid[:, 2], solid[:, 1 - s]) < (-20 if s == 0 else 0)]
    leg = np.median(solid, 0)
    out = []
    last = -1
    for start, end, *step in CUTS[name]:
        part = [boxed(keyed(f, name, leg)) for f in clip[start : end + 1 : step[0] if step else 1]]
        if start != last + 1:
            for i in range(MELT):
                k = ramp((i + 1) / (MELT + 1), 0, 1)
                out[i - MELT] = out[i - MELT] * (1 - k) + part[i] * k
            part = part[MELT:]
        out += part
        last = end
    still = np.clip(cv2.resize(framed(name, FILM * 2, FILL)[0], (FILM, FILM), interpolation=cv2.INTER_AREA), 0, 255)
    for i in range(MELT + 1):  # both ends are the still itself
        k = ramp(1 - i / (MELT + 1), 0, 1)
        out[i] = out[i] * (1 - k) + still * k
        out[-1 - i] = out[-1 - i] * (1 - k) + still * k
    return out


def dance(name):
    write(name + "-dance", dance_frames(name), FPS)


if __name__ == "__main__":
    args = sys.argv[2:]
    if sys.argv[1] in ("films", "dance"):
        FFMPEG = args.pop(0)
    step = {"cut": cut, "keys": keys, "stills": stills, "films": films, "dance": dance}[sys.argv[1]]
    for each in args or NAMES:
        step(each)
