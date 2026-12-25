"""python sheet.py <frames folder> <out.jpg> <columns> <tile width>"""
import glob, os, sys
from PIL import Image, ImageDraw, ImageFont

folder, out, cols, w = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
files = sorted(glob.glob(folder + "/*.jpg"))
h = w * 16 // 9
sheet = Image.new("RGB", (cols * w, h * -(-len(files) // cols)))
try:
    font = ImageFont.truetype("arialbd.ttf", 20)
except OSError:
    font = ImageFont.load_default()
for i, f in enumerate(files):
    tile = Image.open(f).resize((w, h), Image.LANCZOS)
    ImageDraw.Draw(tile).text((6, 6), os.path.basename(f)[:-4], fill="red", font=font)
    sheet.paste(tile, (i % cols * w, i // cols * h))
sheet.save(out, quality=86)
print(out, len(files), "frames")
