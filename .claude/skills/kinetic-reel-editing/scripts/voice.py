"""python voice.py <project> [--recording file]

Writes out/voice.wav (the whole track, 24 kHz) and web/a/timing.js with every
word's start and end. The voice is Kokoro (local, free), or the person's own
recording timed with faster-whisper.
"""
import difflib, json, re, subprocess, sys, wave
import numpy as np
from kit import KIT, ffmpeg, project

P, C = project()
LINES = C["lines"]
SR = 24000
key = lambda w: re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))


def save(x, lines, D):
    w = wave.open(str(P / "out" / "voice.wav"), "wb")
    w.setparams((1, 2, SR, 0, "NONE", ""))
    w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    w.close()
    D = round(D, 2)
    (P / "web" / "a" / "timing.js").write_text(
        f"window.D={D};window.T={json.dumps(lines)}", encoding="utf8")
    (P / "out" / "timing.json").write_text(json.dumps({"D": D, "lines": lines}), encoding="utf8")
    for L in lines:
        print(f"{L['words'][0][1]:6.2f}-{L['words'][-1][2]:6.2f}  " + " ".join(w[0] for w in L["words"]))
    print("length", D, "s")


def from_recording(path):
    sys.path.insert(0, str(KIT / "pyw"))
    from faster_whisper import WhisperModel

    raw = subprocess.run([ffmpeg(), "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    x *= 0.82 / max(np.abs(x).max(), 1e-6)
    x16 = np.interp(np.arange(0, len(x), 1.5), np.arange(len(x)), x).astype(np.float32)
    segs, _ = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=2).transcribe(
        x16, word_timestamps=True, beam_size=3)
    heard = [(key(w.word), w.start, w.end) for s in segs for w in s.words]
    script = [(i, w) for i, L in enumerate(LINES) for w in L["text"].split()]
    at = [None] * len(script)
    sm = difflib.SequenceMatcher(None, [key(w) for _, w in script], [h[0] for h in heard], autojunk=False)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            at[a + k] = heard[b + k][1:]
    if sum(v is not None for v in at) < 0.6 * len(script):
        sys.exit("the recording doesn't match the script in reel.json")
    i = 0
    while i < len(at):  # words recognition missed: spread between their neighbours
        if at[i]:
            i += 1
            continue
        j = next((k for k in range(i, len(at)) if at[k]), len(at))
        a = at[i - 1][1] if i else 0.0
        b = at[j][0] if j < len(at) else len(x) / SR
        for k in range(i, j):
            at[k] = (a + (b - a) * (k - i) / (j - i), a + (b - a) * (k - i + 1) / (j - i))
        i = j
    lines = [{"words": []} for _ in LINES]
    for (i, w), (a, b) in zip(script, at):
        lines[i]["words"].append([w, round(a, 3), round(b, 3)])
    D = C.get("length") or len(x) / SR + C.get("tail", 0.6)
    save(np.pad(x, (0, max(0, int(D * SR) - len(x))))[: int(D * SR)], lines, D)


# espeak's IPA -> the phoneme set Kokoro was trained on (from misaki, MIT)
E2M = {"ʔˌn̩": "tᵊn", "ʔn̩": "tᵊn", "ʔn": "tᵊn", "ʔ": "t", "a^ɪ": "I", "a^ʊ": "W", "d^ʒ": "ʤ",
       "e^ɪ": "A", "e": "A", "t^ʃ": "ʧ", "ɔ^ɪ": "Y", "ə^l": "ᵊl", "ʲo": "jo", "ʲə": "jə", "ʲ": "",
       "ɚ": "əɹ", "r": "ɹ", "x": "k", "ç": "k", "ɐ": "ə", "ɬ": "l", "̃": "", "o^ʊ": "O",
       "ɜːɹ": "ɜɹ", "ɜː": "ɜɹ", "ɪə": "iə", "ː": ""}


def phonemes():
    """espeak-ng through its C library (no other Python packages needed)."""
    sys.path.insert(0, str(KIT / "py"))
    import ctypes as ct
    import espeakng_loader

    es = ct.CDLL(str(espeakng_loader.get_library_path()))
    es.espeak_TextToPhonemes.restype = ct.c_char_p
    es.espeak_TextToPhonemes.argtypes = [ct.POINTER(ct.c_char_p), ct.c_int, ct.c_int]
    if es.espeak_Initialize(2, 0, str(espeakng_loader.get_data_path()).encode(), 0x8000) < 0:
        sys.exit("espeak-ng did not start")
    es.espeak_SetVoiceByName(b"en-us")
    say = {key(k): v for k, v in C.get("say", {}).items()}

    def ipa(text):  # UTF-8 text in, IPA with ^ ties out
        ptr, out = ct.c_char_p(text.encode("utf8")), []
        while ptr.value is not None:
            out.append(es.espeak_TextToPhonemes(ct.byref(ptr), 1, 0x02 | 0x80 | (ord("^") << 8)).decode("utf8"))
        s = " ".join(out).strip()
        for old in sorted(E2M, key=len, reverse=True):
            s = s.replace(old, E2M[old])
        return s.replace("^", "")

    def line(text):
        words, result, clause = text.split(), [], []
        for i, w in enumerate(words):
            clause.append(w)
            if w[-1] in ".,!?;:" or i == len(words) - 1:
                ph = ipa(" ".join(clause).rstrip(".,!?;:")).split()
                if len(ph) != len(clause):  # espeak joined words: one at a time
                    ph = [ipa(c.rstrip(".,!?;:")).replace(" ", "") for c in clause]
                if clause[-1][-1] in ".,!?;:":
                    ph[-1] += clause[-1][-1]
                result += zip(clause, ph)
                clause = []
        for i, (w, _) in enumerate(result):
            if key(w) in say:
                result[i] = (w, say[key(w)] + (w[-1] if w[-1] in ".,!?;:" else ""))
        return result

    return line


def from_kokoro():
    import onnxruntime as ort

    vocab = json.loads((KIT / "models" / "kconfig.json").read_text(encoding="utf8"))["vocab"]
    voices = np.load(KIT / "models" / "voices.bin")
    o = ort.SessionOptions()
    o.intra_op_num_threads = 2
    s = ort.InferenceSession(str(KIT / "models" / "kokoro_ts.onnx"), o, providers=["CPUExecutionProvider"])
    ph_line = phonemes()
    name, speed = C["voice"]["name"], C["voice"].get("speed", 1.0)
    lines, parts, t = [], [], 0.0
    for i, L in enumerate(LINES):
        pairs = [(w, "".join(c for c in p if c in vocab)) for w, p in ph_line(L["text"])]
        ids = [0] + [vocab[c] for c in " ".join(p for _, p in pairs)] + [0]
        wav, dur = s.run(None, {"input_ids": np.array([ids], np.int64),
                                "style": voices[name][len(ids) - 2].reshape(1, 256).astype(np.float32),
                                "speed": np.array([speed], np.float32)})[:2]
        wav, end = wav.ravel(), np.concatenate([[0], np.cumsum(dur.ravel())]) / 40
        words, n = [], 1
        for w, p in pairs:
            words.append([w, float(end[n]), float(end[n + len(p)])])
            n += len(p) + 1
        # gap = silence between the last word of one line and the first of this one
        start = t + L.get("gap", 0.1) - words[0][1]
        added, cuts = 0.0, []
        for idx, sec in sorted((int(k), v) for k, v in L.get("pauseAfter", {}).items()):
            cuts.append((words[idx][2] + 0.01, sec))
        prev = 0.0
        for at, sec in [*cuts, (len(wav) / SR, 0)]:
            seg = wav[int(prev * SR): int(at * SR)].copy()
            n_f = min(240, len(seg) // 2)
            seg[:n_f] *= np.linspace(0, 1, n_f)
            seg[len(seg) - n_f:] *= np.linspace(1, 0, n_f)
            parts.append((start + prev + added, seg))
            prev, added = at, added + sec
        out = []
        for w, a, b in words:
            shift = start + sum(sec for at, sec in cuts if a >= at - 0.02)
            out.append([w, round(a + shift, 3), round(b + shift, 3)])
        lines.append({"words": out})
        t = out[-1][2]
        print("voiced", i + 1, "/", len(LINES), flush=True)
    D = C.get("length") or t + C.get("tail", 1.0)
    x = np.zeros(int(D * SR))
    for at, seg in parts:
        a = int(at * SR)
        if a < 0:
            seg, a = seg[-a:], 0
        k = min(len(seg), len(x) - a)
        if k > 0:
            x[a: a + k] += seg[:k]
    if t > D:
        print(f"warning: speech ends at {t:.2f}s, after the set length {D}s")
    save(x * 0.82 / max(np.abs(x).max(), 1e-6), lines, D)


if "--recording" in sys.argv:
    from_recording(sys.argv[sys.argv.index("--recording") + 1])
else:
    from_kokoro()
