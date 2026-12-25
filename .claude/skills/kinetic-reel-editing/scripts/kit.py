import json, os, shutil, sys
from pathlib import Path

KIT = Path(os.environ.get("REEL_KIT", "H:/tools/reel-kit"))


def ffmpeg(name="ffmpeg"):
    exe = Path(os.environ.get("FFMPEG_DIR", "H:/tools/ffmpeg/bin")) / (name + ".exe")
    return str(exe) if exe.exists() else (shutil.which(name) or name)


def project(argv=None):
    p = Path((argv or sys.argv)[1]).resolve()
    cfg = json.loads((p / "reel.json").read_text(encoding="utf8"))
    (p / "out").mkdir(exist_ok=True)
    return p, cfg
