"""Generate Frame 0 stills, 1 fps high-res contact sheets, and visual reference boards for @claudeguyo."""
import argparse
import glob
import json
import os
import subprocess
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ROOT = os.path.join(REPO_ROOT, "claudeguy-study")
VID_DIR = os.path.join(ROOT, "videos")
META_DIR = os.path.join(ROOT, "meta")
STILLS_DIR = os.path.join(ROOT, "analysis", "stills")
SHEETS_DIR = os.path.join(ROOT, "analysis", "sheets")
FRAMES_DIR = os.path.join(ROOT, "analysis", "frames_1fps")
BOARDS_DIR = os.path.join(ROOT, "references", "boards")

for d in (STILLS_DIR, SHEETS_DIR, FRAMES_DIR, BOARDS_DIR):
    os.makedirs(d, exist_ok=True)

try:
    FONT = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 18)
    FONT_SM = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 14)
except Exception:
    FONT = ImageFont.load_default()
    FONT_SM = FONT

ORDERED_IDS = ["UtpVFebyEJs", "TbDcHX-0XOU", "00qEKkuZuZM", "OzOoA-_VlWg", "rTxpJlk0HE8"]


def run(cmd):
    subprocess.run(cmd, check=True)


def extract_all():
    for vid in ORDERED_IDS:
        mp4 = os.path.join(VID_DIR, f"{vid}.mp4")
        if not os.path.exists(mp4):
            continue
        # Frame 0 exact still
        f0 = os.path.join(STILLS_DIR, f"{vid}_frame0.png")
        run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", mp4, "-vf", "select=eq(n\\,0)", "-vframes", "1", f0])

        # 1 fps frames for inspection + board making
        fdir = os.path.join(FRAMES_DIR, vid)
        os.makedirs(fdir, exist_ok=True)
        for old in glob.glob(os.path.join(fdir, "*.jpg")):
            os.remove(old)
        run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", mp4, "-vf", "fps=1", "-q:v", "2", os.path.join(fdir, "s_%03d.jpg")])

        # Build 1 fps contact sheet (270x480 tiles, 8 columns)
        frames = sorted(glob.glob(os.path.join(fdir, "s_*.jpg")))
        w, h, cols = 270, 480, 8
        rows = (len(frames) + cols - 1) // cols
        im = Image.new("RGB", (cols * w, rows * h), "#111111")
        d = ImageDraw.Draw(im)
        for i, fp in enumerate(frames):
            tile = Image.open(fp).convert("RGB").resize((w, h), Image.Resampling.LANCZOS)
            x, y = (i % cols) * w, (i // cols) * h
            im.paste(tile, (x, y))
            d.rectangle([x, y, x + 52, y + 24], fill="black")
            d.text((x + 4, y + 3), f"{i}s", fill="#ffe040", font=FONT)
        out_sheet = os.path.join(SHEETS_DIR, f"{vid}_1fps.jpg")
        im.save(out_sheet, quality=88)
        print("Built", out_sheet, f"({len(frames)} tiles)")

    build_frame0_board()


def build_frame0_board():
    w, h = 360, 640
    header_h = 74
    pad = 16
    cols = len(ORDERED_IDS)
    canvas = Image.new("RGB", (cols * w + (cols + 1) * pad, h + header_h + 2 * pad), "#18181c")
    d = ImageDraw.Draw(canvas)
    for idx, vid in enumerate(ORDERED_IDS):
        info_p = os.path.join(META_DIR, f"{vid}.info.json")
        info = json.load(open(info_p, encoding="utf-8")) if os.path.exists(info_p) else {}
        f0 = os.path.join(STILLS_DIR, f"{vid}_frame0.png")
        if not os.path.exists(f0):
            continue
        im = Image.open(f0).convert("RGB").resize((w, h), Image.Resampling.LANCZOS)
        x = pad + idx * (w + pad)
        y = pad
        d.text((x, y), f"#{idx + 1} {vid}", fill="#99aaff", font=FONT_SM)
        title = (info.get("title") or vid)[:34]
        d.text((x, y + 18), title, fill="white", font=FONT_SM)
        views = info.get("view_count") or 0
        dur = info.get("duration") or 0
        dt = info.get("upload_date") or ""
        d.text((x, y + 38), f"{views:,} views | {dur}s | {dt}", fill="#ffdf60", font=FONT_SM)
        canvas.paste(im, (x, y + header_h))
    out = os.path.join(BOARDS_DIR, "01_frame0_hooks.jpg")
    canvas.save(out, quality=92)
    print("Built", out)


def build_custom_boards(spec_json):
    """Build curated visual boards from a JSON list of {out, cols, w, h, items: [{vid, sec, label, crop}]}."""
    specs = json.load(open(spec_json, encoding="utf-8"))
    for b in specs:
        cols = b.get("cols", 4)
        w = b.get("w", 360)
        h = b.get("h", 640)
        pad = 12
        cap_h = 44
        items = b["items"]
        rows = (len(items) + cols - 1) // cols
        canvas = Image.new("RGB", (cols * w + (cols + 1) * pad, rows * (h + cap_h) + (rows + 1) * pad), "#16161a")
        d = ImageDraw.Draw(canvas)
        for idx, it in enumerate(items):
            vid = it["vid"]
            sec = int(it["sec"])
            # 1-based ffmpeg numbering: s_001.jpg = ~0-1s, s_{sec+1:03d}.jpg
            fp = os.path.join(FRAMES_DIR, vid, f"s_{sec + 1:03d}.jpg")
            if not os.path.exists(fp):
                fp = os.path.join(STILLS_DIR, f"{vid}_frame0.png")
            im = Image.open(fp).convert("RGB")
            if it.get("crop"):
                # normalized [x0, y0, x1, y1]
                iw, ih = im.size
                x0, y0, x1, y1 = it["crop"]
                im = im.crop((int(x0 * iw), int(y0 * ih), int(x1 * iw), int(y1 * ih)))
            im = im.resize((w, h), Image.Resampling.LANCZOS)
            r, c = divmod(idx, cols)
            x = pad + c * (w + pad)
            y = pad + r * (h + cap_h + pad)
            canvas.paste(im, (x, y))
            d.text((x, y + h + 4), it.get("label", f"{vid} @ {sec}s"), fill="white", font=FONT_SM)
            if it.get("sub"):
                d.text((x, y + h + 22), it["sub"], fill="#ffd866", font=FONT_SM)
        out = os.path.join(BOARDS_DIR, b["out"])
        canvas.save(out, quality=92)
        print("Built", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--boards-spec", default=None)
    args = ap.parse_args()
    if args.boards_spec:
        build_custom_boards(args.boards_spec)
    else:
        extract_all()
