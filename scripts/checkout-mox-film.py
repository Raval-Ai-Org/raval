#!/usr/bin/env python3
"""
Builds the checkout's Mox film (light and dark) from the generated clips.

    python scripts/checkout-mox-film.py <ffmpeg.exe or ffmpeg>

Sources: docs/marketing/checkout-mox/clips/ (Veo 3.1 Lite in Google Flow,
2026-12-14, first and last frames from the k*-{light,dark}.png keyframes).
Output: public/brand/mox/checkout/mox-loop-{light,dark}.{mp4,webm,webp}.

Light sits on pure white (blended with multiply), dark on pure black (screen).
The edges are faded into that flat colour so no box can show.
"""

import os
import subprocess
import sys
import tempfile

from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
CLIPS = os.path.join(ROOT, "docs", "marketing", "checkout-mox", "clips")
OUT = os.path.join(ROOT, "public", "brand", "mox", "checkout")
FFMPEG = sys.argv[1] if len(sys.argv) > 1 else "ffmpeg"

CROP = (1088, 720, 116, 0)  # w, h, x, y: the character with room for its hands
SIZE = (680, 450)
# The clips play a little faster, livelier like Holo's (dark is shorter, so less).
SPEED = {"light": 1.4, "dark": 1.1}


def clip(name):
    return os.path.join(CLIPS, name + ".mp4")


def mask(path, dark):
    """White-to-black edge fade: multiplied onto dark, screened onto light."""
    w, h = SIZE
    side, top = 56, 8
    px = []
    for y in range(h):
        for x in range(w):
            k = min(1.0, x / side, (w - 1 - x) / side, y / top)
            k = k * k * (3 - 2 * k)
            px.append(round(255 * (k if dark else 1 - k)))
    im = Image.new("L", SIZE)
    im.putdata(px)
    im.convert("RGB").save(path)


def run(*args):
    subprocess.run([FFMPEG, "-y", "-v", "error", *args], check=True)


def prep(i, label, start=None, end=None):
    """One source, trimmed and on a common clock."""
    trim = ""
    if start is not None or end is not None:
        parts = []
        if start is not None:
            parts.append(f"start={start}")
        if end is not None:
            parts.append(f"end={end}")
        trim = "trim=" + ":".join(parts) + ",setpts=PTS-STARTPTS,"
    return f"[{i}:v]{trim}fps=24,format=gbrp,settb=AVTB[{label}]"


def graph(theme):
    if theme == "light":
        inputs = [clip("light-1-eyes-hearts"), clip("light-2-hearts-stars"), clip("light-3-stars-eyes")]
        # 8 s each, joined on their shared keyframes with a short dissolve.
        chain = [
            prep(0, "a"),
            prep(1, "b"),
            prep(2, "c"),
            "[a][b]xfade=transition=fade:duration=0.25:offset=7.75[ab]",
            "[ab][c]xfade=transition=fade:duration=0.25:offset=15.5[joined]",
        ]
    else:
        d1 = clip("dark-1-eyes-hearts")
        d2 = clip("dark-2-hearts-stars")
        inputs = [d1, d1, d2, d2, d1]
        # The first dark clip flashes pink behind Mox in its middle, so only its
        # start (eyes) and end (hearts) are used. There is no stars-to-eyes clip:
        # the last frame dissolves into the first eyes frame, same pose.
        # The second dark clip has a lens flare in its middle whose haze stops
        # at the frame's edges and reads as a grey box on the page: cut out.
        chain = [
            prep(0, "eyes", end=2.2),
            prep(1, "hearts", start=7.25, end=8),
            prep(2, "love", end=3.5),
            prep(3, "stars", start=6.25),
            f"[4:v]trim=end_frame=1,loop=loop=28:size=1,setpts=N/24/TB,fps=24,format=gbrp,settb=AVTB[back]",
            "[eyes][hearts]xfade=transition=fade:duration=0.15:offset=2.05[a]",
            "[a][love]xfade=transition=fade:duration=0.2:offset=2.55[ab]",
            "[ab][stars]xfade=transition=fade:duration=0.2:offset=5.85[abc]",
            "[abc][back]xfade=transition=fade:duration=0.8:offset=6.8[joined]",
        ]
    return inputs, chain


def build(theme, tmp):
    dark = theme == "dark"
    inputs, chain = graph(theme)
    edge = os.path.join(tmp, f"edge-{theme}.png")
    mask(edge, dark)
    # Snap the near-flat background to exactly black or white.
    lut = "if(lt(val,8),0,val)" if dark else "if(gt(val,246),255,val)"
    w, h, x, y = CROP
    chain += [
        f"[joined]setpts=PTS/{SPEED[theme]},fps=30,crop={w}:{h}:{x}:{y},scale={SIZE[0]}:{SIZE[1]}:flags=lanczos,"
        f"format=gbrp,lutrgb=r='{lut}':g='{lut}':b='{lut}'[film]",
        f"[{len(inputs)}:v]format=gbrp[edge]",
        f"[film][edge]blend=all_mode={'multiply' if dark else 'screen'}:shortest=1,format=yuv420p[v]",
    ]
    master = os.path.join(tmp, f"{theme}.mkv")
    args = []
    for path in inputs:
        args += ["-i", path]
    args += ["-loop", "1", "-framerate", "30", "-i", edge]
    run(*args, "-filter_complex", ";".join(chain), "-map", "[v]", "-an", "-c:v", "ffv1", master)

    name = os.path.join(OUT, f"mox-loop-{theme}")
    run("-i", master, "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-movflags", "+faststart", "-an", name + ".mp4")
    run("-i", master, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "36", "-row-mt", "1", "-an", name + ".webm")
    run("-i", master, "-frames:v", "1", "-c:v", "libwebp", "-quality", "86", name + ".webp")


def main():
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for theme in ("light", "dark"):
            build(theme, tmp)
            print("built", theme)


if __name__ == "__main__":
    main()
