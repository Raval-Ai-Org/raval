"""python audio.py <project>: out/mix_voice.wav and out/mix_novoice.wav.

All sound is synthesised here (no sampled or licensed audio): a music bed, the
effects the page asked for with fx(), and the voice on top with ducking.
"""
import json, wave
import numpy as np
from numpy import pi
from kit import project

P, C = project()
TM = json.loads((P / "out" / "timing.json").read_text(encoding="utf8"))
T, D = TM["lines"], TM["D"]
SF = json.loads((P / "out" / "sfx.json").read_text(encoding="utf8"))
M = C.get("music", {})
SR = 48000
N = int(SR * D)
rng = np.random.default_rng(7)


def t_(d):
    return np.arange(int(d * SR)) / SR


def env(d, a=0.002, k=6):
    t = t_(d)
    return np.minimum(t / a, 1) * np.exp(-k * t / d)


def noise(d):
    return rng.standard_normal(int(d * SR))


def filt(x, lo=None, hi=None):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.ones_like(f)
    if lo:
        g *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi:
        g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, len(x))


def sweep(d, f0, f1, q=2.2, p=1.5):  # a moving band of noise: the whooshes
    n, h = int(d * SR), 1024
    x = np.pad(rng.standard_normal(n), (0, 2 * h))
    w, y, f = np.hanning(2 * h), np.zeros(n + 2 * h), np.fft.rfftfreq(2 * h, 1 / SR)
    for i in range(0, n, h):
        c = f0 * (f1 / f0) ** (min(i / n, 1) ** p)
        g = np.exp(-((np.log2(np.maximum(f, 20) / c) * q) ** 2) / 2)
        y[i: i + 2 * h] += np.fft.irfft(np.fft.rfft(x[i: i + 2 * h] * w) * g)
    y = y[:n]
    return y / np.abs(y).max()


def st(x, pan=0):
    return np.stack([x * np.cos((pan + 1) * pi / 4), x * np.sin((pan + 1) * pi / 4)], 1) * 1.414


def add(buf, x, t, g=1.0, pan=0):
    i = int(t * SR)
    x = st(x, pan) if x.ndim == 1 else x
    if i < 0:
        x, i = x[-i:], 0
    n = min(len(x), len(buf) - i)
    if n > 0:
        buf[i: i + n] += x[:n] * g


def bell(f, d=0.7, k=6):
    t = t_(d)
    return env(d, 0.002, k) * (np.sin(2 * pi * f * t) + 0.35 * np.sin(2 * pi * f * 2.01 * t) * np.exp(-9 * t)
                               + 0.18 * np.sin(2 * pi * f * 3.98 * t) * np.exp(-16 * t))


def tone(freq):  # a sine that follows a changing frequency
    return np.sin(2 * pi * np.cumsum(freq) / SR)


def clicks(width, lo, hi, k, second_at, gains, total=0.12):
    a = np.zeros(int(total * SR))
    c = filt(noise(width), lo, hi) * env(width, 0.0004, k)
    o = int(second_at * SR)
    a[: len(c)] += c * gains[0]
    a[o: o + len(c)] += c * gains[1]
    return a


def make(k):
    if k == "pop":
        return 0.5 * tone(420 + 520 * np.exp(-t_(0.11) * 38)) * env(0.11, 0.001, 6)
    if k == "tick":
        return (0.42 * filt(noise(0.03), 2500, 9000) + 0.12 * np.sin(2 * pi * 2100 * t_(0.03))) * env(0.03, 0.0005, 7)
    if k == "thud":
        y = 0.62 * tone(62 + 95 * np.exp(-t_(0.24) * 45)) * env(0.24, 0.001, 6)
        c = filt(noise(0.03), 600, 4000) * env(0.03, 0.0005, 6)
        y[: len(c)] += 0.1 * c
        return y
    if k == "boom":
        t = t_(0.95)
        return (0.85 * tone(40 + 85 * np.exp(-t * 20)) * env(0.95, 0.001, 5)
                + filt(noise(0.95), 200, 5200) * env(0.95, 0.001, 13) * 0.2)
    if k == "sub":
        return 0.4 * np.sin(2 * pi * np.cumsum(58 - 14 * t_(1.4) / 1.4) / SR) * env(1.4, 0.03, 4)
    if k in ("whoosh", "swipe", "riser", "suck"):
        d, f0, f1, q = {"whoosh": (0.42, 350, 5200, 2.2), "swipe": (0.16, 1400, 6500, 2.2),
                        "riser": (0.34, 500, 8500, 1.6), "suck": (0.34, 5200, 260, 1.8)}[k]
        x = sweep(d, f0, f1, q, 1 if k == "suck" else 1.5)
        u = np.linspace(0, 1, len(x))
        if k == "whoosh":
            return 0.42 * x * np.sin(pi * u ** 0.7) ** 2
        if k == "swipe":
            return 0.34 * x * np.sin(pi * u) ** 1.5
        if k == "riser":
            return 0.42 * x * u ** 2.2
        return 0.4 * x * u ** 1.4 + 0.25 * tone(900 * 0.12 ** (t_(d) / d)) * u
    if k == "shutter":
        return clicks(0.025, 1200, 8000, 6, 0.055, (0.5, 0.33))
    if k == "click":
        return clicks(0.012, 1500, 7000, 5, 0.075, (0.8, 0.45))
    if k == "chime":
        x = np.zeros(int(1.15 * SR))
        for i, f in enumerate([880, 1108.7, 1318.5, 1760]):
            a = int(i * 0.055 * SR)
            b = bell(f, 0.9, 6)
            x[a: a + len(b)] += b * 0.19
        return x
    if k.startswith("note"):
        return 0.34 * bell([659.3, 740, 880, 1108.7][int(k[4:]) % 4], 0.8, 6)
    raise SystemExit(f"unknown effect '{k}'")


fx = np.zeros((N, 2))
GAIN = {"pop": 0.55, "tick": 0.5, "thud": 0.62, "boom": 0.72, "sub": 0.6, "whoosh": 0.35, "swipe": 0.55,
        "riser": 0.55, "suck": 0.75, "shutter": 0.5, "click": 0.8, "chime": 0.5}
for i, (t, k, g) in enumerate(SF):
    pan = ((i * 37) % 7 - 3) / 8 if k in ("pop", "tick", "swipe") else 0
    add(fx, make(k), t - (0.36 if k == "whoosh" and t > 0.5 else 0), g * GAIN.get(k, 0.4), pan)

# --- music: a grid locked to one line's first word, A major / F# minor
BT = 60 / M.get("bpm", 117.2)
first = [L["words"][0][1] - 0.05 for L in T]
lock = first[min(M.get("lockLine", 2), len(T) - 1)]
g0 = lock - BT * int(np.ceil(lock / BT))
word = lambda ref: T[ref[0]]["words"][ref[1]][1]
hit = word(M["hit"]) - 0.02 if M.get("hit") else -9
suck = word(M["drop"]) - 0.1 if M.get("drop") else hit - 0.6
dark = (first[M["dark"][0]] - 0.05, first[M["dark"][1]] - 0.05) if M.get("dark") else (-9, -9)
m = lambda n: 440 * 2 ** ((n - 69) / 12)
CH = [[54, 61, 64, 69, 73], [50, 57, 62, 66, 69], [57, 61, 64, 69, 71], [52, 59, 64, 68, 71]]
BS = [42, 38, 45, 40]
ARP = [0, 2, 4, 3, 1, 4, 2, 3]
dr, mu, side = np.zeros((N, 2)), np.zeros((N, 2)), np.ones(N)


def kick():
    return tone(47 + 120 * np.exp(-t_(0.3) * 42)) * env(0.3, 0.001, 5.5)


def clap():
    t = t_(0.17)
    e = np.exp(-t * 28) + sum(0.7 * (t > o) * np.exp(-(t - o) * 160 * (t > o)) for o in (0.01, 0.021))
    return filt(noise(0.17), 900, 6500) * e * 0.42


def hat(open_=0):
    d = 0.15 if open_ else 0.045
    return filt(noise(d), 7000) * env(d, 0.0005, 6) * 0.3


def pluck(f, d=0.42):
    t = t_(d)
    return sum(np.sin(2 * pi * f * h * t + h) * np.exp(-t * (7 + 4.2 * h)) / h for h in range(1, 8)) * np.minimum(t / 0.003, 1)


def bass(f, d):
    t = t_(d)
    return (np.tanh(1.7 * (np.sin(2 * pi * f * t) + 0.33 * np.sin(4 * pi * f * t)))
            * np.minimum(t / 0.004, 1) * np.minimum((d - t) / 0.03, 1) * np.exp(-1.8 * t))


def pad(fs, d):
    t = t_(d)
    y = np.zeros((len(t), 2))
    for f in fs:
        for c, (dt, p) in enumerate(((-0.0035, -0.6), (0.0035, 0.6))):
            y += st(sum(np.sin(2 * pi * f * (1 + dt) * h * t + c + h) / h ** 1.7 for h in range(1, 6)), p)
    return y * (np.minimum(t / 0.12, 1) * np.minimum((d - t) / 0.18, 1))[:, None] * 0.05


for b in range(int((D - g0) / BT) + 2):
    t = g0 + b * BT
    q = (b // 4) % 4
    if t > D - 0.35:
        break
    gap = suck - 0.02 < t < hit - 0.02
    is_dark = dark[0] < t < dark[1]
    intro, end = t < lock - 0.1, t >= first[-1] - 0.1
    if b % 4 == 0 and not gap:
        add(mu, pad([m(n) for n in CH[q]], 4 * BT + 0.15), t, 1.25 if is_dark else 0.85)
    if gap:
        continue
    if not intro or b % 2 == 0:
        add(dr, kick(), t, 0.4 if intro else 0.62)
        i = max(int(t * SR), 0)
        n = min(int(0.24 * SR), N - i)
        side[i: i + n] = np.minimum(side[i: i + n], 0.35 + 0.65 * np.linspace(0, 1, n) ** 0.8)
    if b % 2 == 1 and not intro and not (is_dark and b % 4 == 1):
        add(dr, clap(), t, 0.6)
    for e in range(4):
        te = t + e * BT / 4 + (0.012 if e % 2 else 0)
        if suck < te < hit or te > D - 0.3:
            continue
        if e == 2:
            add(dr, hat(0 if intro or is_dark else 1), te, 0.42, 0.25)
        elif not intro and not is_dark:
            add(dr, hat(), te, 0.24, -0.25)
        if e % 2 == 0:
            n = CH[q][ARP[(b * 2 + e // 2) % 8]] + 12
            add(mu, pluck(m(n)), te, 0.11 if is_dark else 0.15, 0.35 if e else -0.35)
            add(mu, pluck(m(n)), te + 0.75 * BT, 0.05, -0.5 if e else 0.5)
    if not intro:
        for o, length, g in ((0, 0.42, 1), (0.75, 0.2, 0.8), (1.5 if b % 2 == 0 else 0.5, 0.2, 0.7)):
            if o < 1 and not (suck < t + o * BT < hit):
                add(mu, bass(m(BS[q]), length * BT * 1.6), t + o * BT, 0.26 * g)
add(mu, pad([m(n) for n in CH[2]], 1.3), D - 1.75, 0.9)
mu *= side[:, None]
if hit > 0:
    gate = np.ones(N)
    gate[max(int(suck * SR), 0): int(hit * SR)] = 0.04
    r = int(0.05 * SR)
    gate = np.convolve(gate, np.ones(r) / r, "same")
    mu *= gate[:, None]
    dr *= gate[:, None]
fade = np.ones(N)
tail = int(0.12 * SR)
fade[-tail:] = np.linspace(1, 0, tail)


def voice():
    w = wave.open(str(P / "out" / "voice.wav"))
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    X = np.fft.rfft(x)
    Y = np.zeros(len(x) + 1, complex)  # 24 kHz -> 48 kHz
    Y[: len(X)] = X
    y = np.fft.irfft(Y * 2, len(x) * 2)
    y = filt(np.pad(y, (0, max(0, N - len(y))))[:N], 85)
    f = np.fft.rfftfreq(N, 1 / SR)
    g = (1 + 0.42 * np.exp(-(np.log2(np.maximum(f, 1) / 3600)) ** 2)
         - 0.18 * np.exp(-(np.log2(np.maximum(f, 1) / 320) * 1.3) ** 2))
    y = np.fft.irfft(np.fft.rfft(y) * g, N)
    e = np.sqrt(np.convolve(y ** 2, np.ones(960) / 960, "same")) + 1e-5
    c = np.where(e > 0.09, (0.09 / e) ** 0.45, 1)
    y *= np.convolve(c, np.ones(480) / 480, "same")
    y = y / np.abs(y).max() * 0.82
    bright, lift = filt(y, 1800), np.zeros(N)
    for L in T:  # crisper first consonant of every line
        a = L["words"][0][1]
        lift[int(max(0, a - 0.03) * SR): int((a + 0.1) * SR)] = 1.1
    return y + bright * np.convolve(lift, np.ones(960) / 960, "same")


V = voice()
act, on = np.zeros(N), np.ones(N)
for i, L in enumerate(T):
    for j, (_, a, b) in enumerate(L["words"]):
        act[max(0, int((a - (0.16 if j == 0 else 0.05)) * SR)): int((b + 0.04) * SR)] = 1
    a = L["words"][0][1]
    on[int(max(0, a - 0.03) * SR): int((a + 0.2) * SR)] = 0.2 if i else 0.75
duck = np.convolve(1 - 0.55 * act, np.ones(3360) / 3360, "same")
on = np.convolve(on, np.ones(1920) / 1920, "same")


def save(name, x):
    x = np.tanh(x * 1.05) / np.tanh(1.05) * fade[:, None]
    x = x / np.abs(x).max() * 0.93
    w = wave.open(str(P / "out" / name), "wb")
    w.setparams((2, 2, SR, 0, "NONE", ""))
    w.writeframes((x * 32767).astype(np.int16).tobytes())
    w.close()


def dip(x):  # make room for the voice around 1.3 kHz
    f = np.fft.rfftfreq(N, 1 / SR)
    g = 1 - 0.5 * np.exp(-(np.log2(np.maximum(f, 1) / 1300) / 1.5) ** 2)
    return np.stack([np.fft.irfft(np.fft.rfft(x[:, c]) * g, N) for c in (0, 1)], 1)


music = mu + dr * 0.62
mg = 0.105 / max(float(np.sqrt((music ** 2).mean())), 1e-6)
pres = np.clip((1 - duck) / 0.55, 0, 1)[:, None]
bed = music * mg * 0.5
bed = (bed * (1 - pres) + dip(bed) * pres) * duck[:, None] * (0.45 + 0.55 * on[:, None])
efx = fx * 0.6 * on[:, None]
efx = efx * (1 - pres) + dip(efx) * pres * 0.85
save("mix_voice.wav", st(V) * 0.94 + bed + efx)
save("mix_novoice.wav", music * mg + fx * 0.7)
print("wrote out/mix_voice.wav and out/mix_novoice.wav")
