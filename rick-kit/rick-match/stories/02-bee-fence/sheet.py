import sys, glob, os
from PIL import Image, ImageDraw
d = sys.argv[1]; out = sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6; sc = float(sys.argv[4]) if len(sys.argv) > 4 else 0.5
fs = sorted(glob.glob(os.path.join(d, "*.png")))
if len(sys.argv) > 5: fs = fs[::int(sys.argv[5])]
ims = [Image.open(f).convert("RGB") for f in fs]
w, h = ims[0].size; w2, h2 = int(w * sc), int(h * sc); rows = (len(ims) + cols - 1) // cols
S = Image.new("RGB", (cols * w2, rows * h2), (0, 0, 0)); dr = ImageDraw.Draw(S)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = (i % cols) * w2, (i // cols) * h2; S.paste(im.resize((w2, h2), Image.LANCZOS), (x, y)); dr.text((x + 4, y + 4), os.path.basename(f)[1:5], fill=(255, 255, 0))
S.save(out); print(S.size)
