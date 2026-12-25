"""python check.py <project> [video]: facts about the delivered file."""
import json, re, subprocess, sys
import numpy as np
from kit import KIT, ffmpeg, project

P, C = project()
video = sys.argv[2] if len(sys.argv) > 2 else str(P / "out" / "reel.mp4")
info = subprocess.run([ffmpeg("ffprobe"), "-v", "error", "-count_packets", "-show_entries",
                       "stream=codec_name,width,height,r_frame_rate,nb_read_packets:format=duration",
                       "-of", "json", video], capture_output=True, text=True, check=True).stdout
print(json.dumps(json.loads(info)))
loud = subprocess.run([ffmpeg(), "-hide_banner", "-i", video, "-af", "ebur128=peak=true", "-f", "null", "-"],
                      capture_output=True, text=True, errors="replace").stderr.split("Summary:")[-1]
print("loudness:", " ".join(re.findall(r"I:\s+\S+ LUFS|Peak:\s+\S+ dBFS", loud)))
sys.path.insert(0, str(KIT / "pyw"))
from faster_whisper import WhisperModel

raw = subprocess.run([ffmpeg(), "-v", "error", "-i", video, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                     capture_output=True, check=True).stdout
segs, _ = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=2).transcribe(
    np.frombuffer(raw, np.float32), beam_size=3)
print("script:", " ".join(L["text"] for L in C["lines"]))
print("heard: ", " ".join(s.text.strip() for s in segs))
