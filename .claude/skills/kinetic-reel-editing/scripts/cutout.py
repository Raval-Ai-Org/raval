"""python cutout.py <project> photo1.jpg [photo2.jpg ...] [--head 0.4]

Cuts the person out with BiRefNet-lite: web/a/p1.png, p2.png... A second,
closer pass on the top of the body (--head, share of its height) keeps hair
clean. Pixels are never reshaped.
"""
import sys
import cv2
import numpy as np
import onnxruntime as ort
from kit import KIT, project

args = sys.argv[1:]
head = 0.45
if "--head" in args:
    i = args.index("--head")
    head = float(args[i + 1])
    del args[i: i + 2]
P, _ = project(["", args[0]])
o = ort.SessionOptions()
o.intra_op_num_threads = 2
o.enable_cpu_mem_arena = False
o.enable_mem_pattern = False
s = ort.InferenceSession(str(KIT / "models" / "birefnet.onnx"), o, providers=["CPUExecutionProvider"])
name = s.get_inputs()[0].name


def mask(rgb):
    h, w = rgb.shape[:2]
    x = cv2.resize(rgb, (1024, 1024), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).astype(np.float32).transpose(2, 0, 1)[None]
    y = s.run(None, {name: x})[-1][0, 0]
    if y.min() < -0.01 or y.max() > 1.01:
        y = 1 / (1 + np.exp(-y))
    return cv2.resize(y, (w, h), interpolation=cv2.INTER_CUBIC).clip(0, 1)


for n, path in enumerate(args[1:], 1):
    bgr = cv2.imdecode(np.fromfile(path, np.uint8), cv2.IMREAD_COLOR)
    rgb = bgr[:, :, ::-1].copy()
    m = mask(rgb)
    H, W = m.shape
    ys, xs = np.where(m > 0.5)
    x0, x1 = max(xs.min() - 60, 0), min(xs.max() + 60, W)
    y0, y1 = max(ys.min() - 60, 0), min(ys.max() + 60, H)
    hh = int((y1 - y0) * head)
    cx, r = (x0 + x1) // 2, hh // 2 + 40
    a0, a1 = max(cx - r, 0), min(cx + r, W)
    top = mask(rgb[y0: y0 + hh, a0:a1])
    f = np.ones_like(top)
    k = min(60, f.shape[0] // 3, f.shape[1] // 3)
    f[-k:] *= np.linspace(1, 0, k)[:, None]
    if a0 > 0:
        f[:, :k] *= np.linspace(0, 1, k)[None]
    if a1 < W:
        f[:, -k:] *= np.linspace(1, 0, k)[None]
    region = m[y0: y0 + hh, a0:a1]
    m[y0: y0 + hh, a0:a1] = region * (1 - f) + top * f
    _, lab, stats, _ = cv2.connectedComponentsWithStats((m > 0.3).astype(np.uint8))
    big = 1 + stats[1:, 4].argmax()
    m *= cv2.dilate((lab == big).astype(np.uint8), np.ones((9, 9)))
    # pull edge colour from the solid inside, so no wall colour fringes the hair
    solid = (m > 0.96).astype(np.float32)
    col = rgb.astype(np.float32)
    num = cv2.GaussianBlur(col * solid[..., None], (0, 0), 5)
    den = cv2.GaussianBlur(solid, (0, 0), 5)[..., None]
    est = num / np.maximum(den, 1e-3)
    t = np.clip((0.98 - m) / 0.4, 0, 1)[..., None] * (den > 0.01)
    out = col * (1 - t) + est * t
    m = np.clip((m - 0.06) / 0.88, 0, 1)
    rgba = np.dstack([out.clip(0, 255), m * 255]).astype(np.uint8)
    ys, xs = np.where(m > 0.02)
    crop = rgba[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1]
    cv2.imencode(".png", cv2.cvtColor(crop, cv2.COLOR_RGBA2BGRA))[1].tofile(str(P / "web" / "a" / f"p{n}.png"))
    print(f"p{n}.png", crop.shape[1], "x", crop.shape[0], flush=True)
