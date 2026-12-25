"""python new_project.py <folder>: a fresh reel project from the template."""
import shutil, sys
from pathlib import Path
from kit import KIT

skill = Path(__file__).resolve().parent.parent
dest = Path(sys.argv[1]).resolve()
if (dest / "reel.json").exists():
    sys.exit(f"{dest} already holds a reel project")
shutil.copytree(skill / "assets" / "template", dest, dirs_exist_ok=True)
a = dest / "web" / "a"
a.mkdir(parents=True, exist_ok=True)
for f in [*(KIT / "fonts").glob("*.ttf"), KIT / "lib" / "gsap.min.js"]:
    shutil.copy(f, a / f.name)
(dest / "out").mkdir(exist_ok=True)
print("new reel project at", dest)
