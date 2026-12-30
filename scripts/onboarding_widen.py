"""
The wide crop of Mox's story scenes (`<name>-w`), for windows much wider than
the film: more of the same landscape on both sides, drawn from the picture
itself, so Mox keeps his size and no side is ever blurred or cropped.

Used by scripts/onboarding-films.py. The stitching is planned on a film's first
frame and applied to every frame, so the added ground moves with the breeze and
never flickers.
"""

from itertools import chain

import cv2
import numpy as np

# Added on each side: 1280 + 2 * 320 wide covers screens up to 2.4 : 1.
SIDE = 320
# How far a stitched patch overlaps the picture it joins.
LAP = 110
# Where Mox (and what he holds) stands: never copied into a side.
MOX = {"writing": (440, 780), "looking": (470, 810), "planning": (450, 820), "relaxing": (450, 800)}
# Scenes whose far hills are built apart from the ground: the rows where the two meet.
BAND = {"planning": (432, 462), "relaxing": (372, 398)}


def ease(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def seam(cost):
    """The path down the overlap where the two pictures differ least."""
    acc = cost.copy()
    for y in range(1, len(acc)):
        p = acc[y - 1]
        acc[y] += np.minimum(np.minimum(np.r_[p[0], p[:-1]], p), np.r_[p[1:], p[-1]])
    x = np.zeros(len(acc), int)
    x[-1] = acc[-1].argmin()
    for y in range(len(acc) - 2, -1, -1):
        a = max(x[y + 1] - 1, 0)
        x[y] = a + acc[y, a : x[y + 1] + 2].argmin()
    return x


def melt(a, b, mask, levels=5):
    """`b` over `a` where mask is 1, blended band by band: colour and light melt
    over a wide stretch, fine detail over a narrow one, so no join can be seen."""
    a, b = a.astype(np.float32), b.astype(np.float32)
    m = mask.astype(np.float32)
    stack = []
    for _ in range(levels):
        small_a, small_b = cv2.pyrDown(a), cv2.pyrDown(b)
        size = (a.shape[1], a.shape[0])
        band_a = a - cv2.pyrUp(small_a, dstsize=size)
        band_b = b - cv2.pyrUp(small_b, dstsize=size)
        stack.append(band_a + (band_b - band_a) * m[..., None])
        a, b, m = small_a, small_b, cv2.pyrDown(m)
    out = a + (b - a) * m[..., None]
    for band in reversed(stack):
        out = band + cv2.pyrUp(out, dstsize=(band.shape[1], band.shape[0]))
    return out


def ground(frame, rows, keep):
    """More ground under the picture, so the buttons at the bottom of the screen
    never sit on Mox. Nothing is pasted: the nearest grass is drawn a little
    larger the lower it is, as nearer ground looks, so there is no join to see.
    Beside Mox the stretch starts higher and stays gentle; under him it starts
    below his feet."""
    h, w = frame.shape[:2]
    xs = np.arange(w, dtype=np.float32)
    under = ease((xs - (keep[0] - 220)) / 220) * (1 - ease((xs - keep[1]) / 220))
    start = (500 + (668 - 500) * under)[None, :]
    ys = np.arange(h + rows, dtype=np.float32)[:, None]
    k = (h + rows - start) / (h - start)
    u = np.clip((ys - start) / (h + rows - start), 0, 1)
    p = np.minimum(2.0, 0.9 * k / (k - 1))
    from_y = np.where(ys < start, ys, start + (h - 1 - start) * (k * u - (k - 1) * u**p))
    map_x = np.repeat(xs[None, :], h + rows, 0)
    return cv2.remap(frame, map_x, from_y.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def patch_plan(im, keep):
    """A stretch of the same scene that carries on beyond the left edge."""
    width = im.shape[1]
    edge = im[:, :LAP].astype(np.float32)
    soft = cv2.GaussianBlur(edge, (0, 0), 9)
    best = None
    for s in range(150, width - SIDE - LAP + 1, 4):
        if s < keep[1] and s + SIDE + LAP > keep[0]:
            continue
        part = im[:, s + SIDE : s + SIDE + LAP].astype(np.float32)
        score = np.abs(part - edge).mean() + 0.6 * np.abs(cv2.GaussianBlur(part, (0, 0), 9) - soft).mean()
        if best is None or score < best[0]:
            best = (score, s)
    s = best[1]
    src = im[:, s : s + SIDE + LAP].astype(np.float32)
    x = seam(((src[:, SIDE:] - edge) ** 2).sum(2))
    keep_picture = np.clip((np.arange(LAP)[None, :] - x[:, None] + 12) / 24, 0, 1).astype(np.float32)[..., None]
    step = cv2.GaussianBlur(edge - src[:, SIDE:], (0, 0), 14).mean(1)
    step = np.clip(cv2.GaussianBlur(step[:, None, :], (1, 41), 0)[:, 0, :], -14, 14)[:, None, :]
    return s, keep_picture, step


def patch_left(im, plan):
    """The new left side plus the overlap."""
    s, keep_picture, step = plan
    out = im[:, s : s + SIDE + LAP].astype(np.float32)
    out += step * np.r_[np.linspace(0, 1, SIDE), np.ones(LAP)][None, :, None]
    over = out.copy()
    over[:, SIDE:] = im[:, :LAP]
    mask = np.zeros(out.shape[:2], np.float32)
    mask[:, SIDE:] = keep_picture[..., 0]
    return melt(out, over, mask)


def patched(f, plans):
    left = patch_left(f, plans[0])
    right = patch_left(f[:, ::-1], plans[1])[:, ::-1]
    return np.concatenate([left, f[:, LAP:-LAP].astype(np.float32), right], 1)


def side_hill(f, old, new):
    """Beyond the right edge: sky down to the `new` ridge, then the hill's own
    texture measured down from its `old` ridge."""
    h, w = f.shape[:2]
    xs = np.arange(w)
    ridge_old = np.interp(xs, *zip(*old))
    k = np.arange(SIDE).astype(np.float32)
    ridge_new = np.interp(k, *zip(*new))
    ys = np.arange(h, dtype=np.float32)
    # The sky: the edge's own colours down to the old ridge, then the gradient of
    # a column that stays sky further down.
    cut = int(ridge_old[-1]) - 14
    soften = lambda c: cv2.GaussianBlur(c[:, None, :], (1, 9), 0)[:, 0]
    clean = soften(f[:, old[0][0] - 10 : old[0][0] + 30].astype(np.float32).mean(1))
    edge = soften(f[:, -6:].astype(np.float32).mean(1))
    fall = np.clip(1 - (ys - cut) / 160, 0, 1)[:, None]
    column = np.where((ys < cut)[:, None], edge, clean + (edge[cut] - clean[cut]) * fall)
    sky = np.repeat(column[:, None, :], SIDE, 1)
    mx = (w - 3 - k).astype(np.float32)
    depth = ys[:, None] - ridge_new[None, :]
    my = np.interp(mx, xs, ridge_old)[None, :] + np.maximum(depth, 0)
    hill = cv2.remap(f, np.repeat(mx[None, :], h, 0), my.astype(np.float32), cv2.INTER_CUBIC,
                     borderMode=cv2.BORDER_REFLECT).astype(np.float32)
    a = np.clip((depth + 1.5) / 3, 0, 1)[..., None]
    return sky * (1 - a) + hill * a


def meadow(f, rise):
    """Beyond the right edge: the edge of the meadow, stretched and lifted so it
    runs on instead of folding back like a mirror."""
    h, w = f.shape[:2]
    k = np.arange(1, SIDE + 1, dtype=np.float32)
    mx = w - (1.34 * k - 10 * (1 - np.exp(-k / 30)))
    ys = np.arange(h, dtype=np.float32)
    lift = np.clip((730 - ys) / (730 - 450), 0, 1) ** 1.4
    my = ys[:, None] + rise * k[None, :] * lift[:, None]
    return cv2.remap(f, np.repeat(mx[None, :], h, 0).astype(np.float32), my.astype(np.float32),
                     cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT).astype(np.float32)


def planning_sides(f):
    """The two hills carry on over their own crests, the meadow under them."""
    right = side_hill(
        f,
        [(850, 388), (1000, 336), (1100, 295), (1190, 262), (1279, 232)],
        [(0, 232), (50, 212), (100, 200), (140, 203), (200, 228), (260, 262), (319, 286)],
    )
    left = side_hill(
        f[:, ::-1],
        [(1010, 466), (1100, 428), (1190, 392), (1279, 354)],
        [(0, 354), (40, 336), (80, 326), (120, 330), (180, 352), (250, 378), (319, 392)],
    )[:, ::-1]
    far = np.concatenate([left, f.astype(np.float32), right], 1)
    near = np.concatenate([meadow(f[:, ::-1], 0.27)[:, ::-1], f.astype(np.float32), meadow(f, 0.34)], 1)
    # Flowers from further in on the left, so the foreground is never seen twice.
    k = np.arange(SIDE, 0, -1, dtype=np.float32)
    ys = np.arange(f.shape[0], dtype=np.float32)
    a = (ease((k[None, :] - 24) / 70) * ease((ys[:, None] - 470) / 60))[..., None]
    near[:, :SIDE] = near[:, :SIDE] * (1 - a) + f[:, 450 - SIDE : 450].astype(np.float32) * a
    return far, near


def widen(name, frames):
    """Every frame of a story scene, SIDE wider on each side, one at a time."""
    frames = iter(frames)
    first = next(frames)
    width = first.shape[1]
    keep = MOX[name]
    plans = None
    if name != "planning":
        plans = (patch_plan(first, keep), patch_plan(first[:, ::-1], (width - keep[1], width - keep[0])))
    for f in chain([first], frames):
        if name == "planning":
            far, near = planning_sides(f)
        else:
            near = patched(f, plans)
            # A far range mirrors unnoticed; its stitched ground would not line up.
            far = cv2.copyMakeBorder(f, 0, 0, SIDE, SIDE, cv2.BORDER_REFLECT).astype(np.float32)
        if name in BAND:
            top, bottom = BAND[name]
            k = np.clip((np.arange(f.shape[0]) - top) / (bottom - top), 0, 1)[:, None, None]
            near = melt(far, near, np.repeat(k[:, :, 0], near.shape[1], 1))
        yield near.clip(0, 255).astype(np.uint8)
