"""Measure @claudeguyo Shorts: stats, Whisper + VTT transcripts, cuts, loudness, 1s RMS curve, colour, motion, contact sheets.

Parity with rick-kit/ricks-clips-study/tools/measure_shorts.py plus Whisper integration and Pillow compatibility.
"""
import glob
import json
import math
import os
import re
import statistics
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageStat

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, os.path.join(REPO_ROOT, "rick-kit", "ricks-clips-study", "tools"))
from cuts import cuts as detect_cuts  # noqa: E402

ROOT = os.path.join(REPO_ROOT, "claudeguy-study")
META_DIR = os.path.join(ROOT, "meta")
VID_DIR = os.path.join(ROOT, "videos")
OUT_DIR = os.path.join(ROOT, "analysis")
WHISPER_DIR = os.path.join(OUT_DIR, "whisper")

for d in ("txt", "sheets", "json"):
    os.makedirs(os.path.join(OUT_DIR, d), exist_ok=True)

try:
    FONT = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 16)
except Exception:
    FONT = ImageFont.load_default()


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, errors="replace")


def ts(h, m, s):
    return int(h) * 3600 + int(m) * 60 + float(s)


def vtt_words(path):
    words, last_cue = [], None
    txt = open(path, encoding="utf-8").read()
    has_timed = "<c>" in txt
    for block in txt.split("\n\n"):
        lines = block.strip().split("\n")
        m = None
        for i, l in enumerate(lines):
            m = re.match(r"(\d\d):(\d\d):(\d\d\.\d+) --> (\d\d):(\d\d):(\d\d\.\d+)", l)
            if m:
                body = lines[i + 1 :]
                break
        if not m:
            continue
        start = ts(*m.groups()[:3])
        timed = [b for b in body if "<c>" in b or re.search(r"<\d\d:\d\d", b)]
        if timed:
            line = timed[-1]
            first = re.split(r"<\d\d:\d\d:\d\d\.\d+>", line)[0]
            first = re.sub(r"<[^>]+>", "", first).strip()
            if first:
                for w in first.split():
                    words.append((start, w))
            for tm, w in re.findall(r"<(\d\d:\d\d:\d\d\.\d+)><c>\s*([^<]*)</c>", line):
                h, mi, s = tm.split(":")
                for ww in w.split():
                    words.append((ts(h, mi, s), ww))
        elif not has_timed:
            clean = " ".join(re.sub(r"<[^>]+>", "", b).strip() for b in body).strip()
            if clean and clean != last_cue and not any(re.search(r"<\d\d:", b) for b in body):
                if not words or start >= words[-1][0]:
                    for w in clean.split():
                        words.append((start, w))
            last_cue = clean
    out = []
    for t, w in words:
        if out and out[-1] == (t, w):
            continue
        out.append((t, w))
    return out


def img_bytes(img):
    if hasattr(img, "get_flattened_data"):
        return list(img.get_flattened_data())
    return list(img.getdata())


def colour_stats(img):
    im = img.convert("RGB")
    r, g, b = [img_bytes(c) for c in im.split()]
    n = len(r)
    rg = [r[i] - g[i] for i in range(n)]
    yb = [0.5 * (r[i] + g[i]) - b[i] for i in range(n)]
    cf = math.sqrt(statistics.pstdev(rg) ** 2 + statistics.pstdev(yb) ** 2) + 0.3 * math.sqrt(
        statistics.mean(rg) ** 2 + statistics.mean(yb) ** 2
    )
    hsv = im.convert("HSV")
    _, s, v = ImageStat.Stat(hsv).mean
    luma = ImageStat.Stat(im.convert("L"))
    return dict(
        bright=v,
        sat=s,
        colourful=cf,
        warmth=statistics.mean(r) - statistics.mean(b),
        contrast=luma.stddev[0],
    )


def sheet(paths, labels, path, cols, w, h):
    rows = (len(paths) + cols - 1) // cols
    im = Image.new("RGB", (cols * w, rows * h), "black")
    d = ImageDraw.Draw(im)
    for i, (f, lab) in enumerate(zip(paths, labels)):
        fr = Image.open(f).convert("RGB").resize((w, h))
        x, y = (i % cols) * w, (i // cols) * h
        im.paste(fr, (x, y))
        d.rectangle([x, y, x + 56, y + 20], fill="black")
        d.text((x + 3, y + 2), lab, fill="yellow", font=FONT)
    im.save(path, quality=85)


def audio_rms_profile(mp4_path):
    """Return 1-second dBFS RMS profile across the video."""
    pcm = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", mp4_path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
        capture_output=True,
    ).stdout
    y = np.frombuffer(pcm, dtype=np.float32)
    sr = 16000
    secs = []
    for i in range(0, len(y), sr):
        seg = y[i : i + sr]
        if len(seg) < sr // 4:
            continue
        rms = float(np.sqrt(np.mean(seg ** 2)))
        db = round(20.0 * math.log10(max(rms, 1e-8)), 2)
        secs.append(db)
    return secs


def main():
    summary = {}
    for v in sorted(glob.glob(os.path.join(VID_DIR, "*.mp4"))):
        vid = os.path.basename(v)[:-4]
        info_p = os.path.join(META_DIR, vid + ".info.json")
        info = json.load(open(info_p, encoding="utf-8")) if os.path.exists(info_p) else {}
        dur = float(
            run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", v]).stdout.strip()
        )
        wh = run(
            [
                "ffprobe",
                "-v",
                "error",
                "-select_streams",
                "v:0",
                "-show_entries",
                "stream=width,height,r_frame_rate",
                "-of",
                "csv=p=0",
                v,
            ]
        ).stdout.strip()

        cuts = detect_cuts(v)[0]
        cuts = [c for c in cuts if 0.2 < c < dur - 0.2]
        shots = [b - a for a, b in zip([0] + cuts, cuts + [dur])]

        r = run(["ffmpeg", "-hide_banner", "-i", v, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"])
        I = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
        LRA = re.findall(r"LRA:\s+([\d.]+) LU", r.stderr)
        TP = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r.stderr)
        rms_1s = audio_rms_profile(v)

        tmp = os.path.join(OUT_DIR, "frames", vid)
        os.makedirs(tmp, exist_ok=True)
        for f in glob.glob(os.path.join(tmp, "*.jpg")):
            os.remove(f)
        run(
            [
                "ffmpeg",
                "-hide_banner",
                "-loglevel",
                "error",
                "-y",
                "-i",
                v,
                "-vf",
                "fps=4,scale=90:160",
                "-q:v",
                "3",
                os.path.join(tmp, "m_%05d.jpg"),
            ]
        )
        mf = sorted(glob.glob(os.path.join(tmp, "m_*.jpg")))
        cols = [colour_stats(Image.open(f)) for i, f in enumerate(mf) if i % 4 == 2]

        motion = []
        prev = None
        for i, f in enumerate(mf):
            cur = img_bytes(Image.open(f).convert("L"))
            t = i / 4.0
            if prev is not None and not any(t - 0.3 <= c <= t + 0.05 for c in cuts):
                motion.append(sum(abs(a - b) for a, b in zip(cur, prev)) / len(cur))
            prev = cur

        run(
            [
                "ffmpeg",
                "-hide_banner",
                "-loglevel",
                "error",
                "-y",
                "-i",
                v,
                "-vf",
                "fps=1/2,scale=180:320",
                "-q:v",
                "4",
                os.path.join(tmp, "o_%04d.jpg"),
            ]
        )
        of = sorted(glob.glob(os.path.join(tmp, "o_*.jpg")))
        sheet(of, [f"{i * 2 + 1}s" for i in range(len(of))], os.path.join(OUT_DIR, "sheets", vid + "_sheet.jpg"), cols=10, w=180, h=320)

        run(
            [
                "ffmpeg",
                "-hide_banner",
                "-loglevel",
                "error",
                "-y",
                "-t",
                "3",
                "-i",
                v,
                "-vf",
                "fps=4,scale=270:480",
                "-q:v",
                "3",
                os.path.join(tmp, "h_%04d.jpg"),
            ]
        )
        hf = sorted(glob.glob(os.path.join(tmp, "h_*.jpg")))[:12]
        sheet(hf, [f"{i * 0.25:.2f}s" for i in range(len(hf))], os.path.join(OUT_DIR, "sheets", vid + "_hook.jpg"), cols=6, w=270, h=480)

        # Transcripts: prefer Whisper word timings for full speech coverage; also keep VTT comparison
        vtts = sorted(glob.glob(os.path.join(META_DIR, vid + ".en*.vtt")), key=lambda p: ("orig" not in p, len(p)))
        vtt_w = vtt_words(vtts[0]) if vtts else []
        wh_p = os.path.join(WHISPER_DIR, f"{vid}_words.json")
        wh = json.load(open(wh_p, encoding="utf-8")) if os.path.exists(wh_p) else None

        if wh and wh.get("words"):
            words = [(w["s"], w["w"], w["e"]) for w in wh["words"]]
            text = wh["full_text"]
            speech_start = wh["speech_start"]
            speech_end = wh["speech_end"]
            speech_end_gap = wh["speech_end_gap"]
            span = (speech_end - speech_start) if (speech_end is not None and speech_start is not None) else None
            pauses = wh.get("pauses_gt_250ms", [])
            pause_total = wh.get("pause_total_gt_250ms", 0.0)
        else:
            words = [(t, w, t) for t, w in vtt_w]
            text = " ".join(w for _, w, _ in words)
            speech_start = round(words[0][0], 2) if words else None
            speech_end = round(words[-1][0], 2) if words else None
            speech_end_gap = round(dur - words[-1][0], 2) if words else None
            span = (words[-1][0] - words[0][0]) if len(words) > 1 else None
            pauses, pause_total = [], 0.0

        first3 = [w for t, w, _ in words if t < 3.0]
        sents = [s for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]

        s = {
            "id": vid,
            "title": info.get("title"),
            "channel": info.get("channel"),
            "uploader_id": info.get("uploader_id"),
            "subs": info.get("channel_follower_count"),
            "upload": info.get("upload_date"),
            "views": info.get("view_count"),
            "likes": info.get("like_count"),
            "comments": info.get("comment_count"),
            "res": wh,
            "dur": round(dur, 2),
            "like_per_view": round(info["like_count"] / info["view_count"] * 100, 2)
            if info.get("like_count") and info.get("view_count")
            else None,
            "comment_per_k": round(info["comment_count"] / info["view_count"] * 1000, 2)
            if info.get("comment_count") and info.get("view_count")
            else None,
            "cuts": len(cuts),
            "cuts_per_min": round(len(cuts) / (dur / 60), 1),
            "median_shot": round(statistics.median(shots), 2),
            "mean_shot": round(statistics.mean(shots), 2),
            "max_shot": round(max(shots), 2),
            "first_cut": round(cuts[0], 2) if cuts else None,
            "lufs": float(I[-1]) if I else None,
            "lra": float(LRA[-1]) if LRA else None,
            "true_peak": float(TP[-1]) if TP else None,
            "rms_1s_db": rms_1s,
            "bright": round(statistics.mean(c["bright"] for c in cols), 1) if cols else None,
            "sat": round(statistics.mean(c["sat"] for c in cols), 1) if cols else None,
            "colourful": round(statistics.mean(c["colourful"] for c in cols), 1) if cols else None,
            "warmth": round(statistics.mean(c["warmth"] for c in cols), 1) if cols else None,
            "contrast": round(statistics.mean(c["contrast"] for c in cols), 1) if cols else None,
            "motion": round(statistics.mean(motion), 2) if motion else None,
            "motion_still_share": round(sum(1 for m in motion if m < 1.0) / len(motion), 2) if motion else None,
            "words": len(words),
            "wps": round(len(words) / dur, 2) if words else None,
            "wps_speech": round(len(words) / span, 2) if span else None,
            "speech_start": speech_start,
            "speech_end": speech_end,
            "speech_end_gap": speech_end_gap,
            "pauses_gt_250ms": len(pauses),
            "pause_total_gt_250ms": pause_total,
            "words_first3": len(first3),
            "first3": " ".join(first3),
            "first_line": sents[0][:240] if sents else "",
            "last_words": " ".join(w for _, w, _ in words[-14:]),
            "vtt_word_count": len(vtt_w),
            "vtt_transcript": " ".join(w for _, w in vtt_w),
            "cut_times": [round(c, 2) for c in cuts],
            "transcript": text,
            "tags": info.get("tags"),
            "description": (info.get("description") or "")[:500],
        }
        summary[vid] = s
        json.dump(s, open(os.path.join(OUT_DIR, "json", vid + ".json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
        with open(os.path.join(OUT_DIR, "txt", vid + ".txt"), "w", encoding="utf-8") as o:
            o.write(
                f"TITLE: {s['title']}\nID: {vid}\nCHANNEL: {s['channel']} ({s['uploader_id']}) subs {s['subs']}\nUPLOAD: {s['upload']}\nDURATION: {s['dur']}s RES: {s['res']}\n"
            )
            o.write(
                f"VIEWS: {s['views']} LIKES: {s['likes']} ({s['like_per_view']}%) COMMENTS: {s['comments']} ({s['comment_per_k']}/1k)\n"
            )
            o.write(
                f"WORDS (Whisper): {s['words']} WPS: {s['wps']} (speech {s['wps_speech']}) START: {s['speech_start']}s END_GAP: {s['speech_end_gap']}s PAUSES>0.25s: {s['pauses_gt_250ms']} ({s['pause_total_gt_250ms']}s)\n"
            )
            o.write(
                f"AUDIO: {s['lufs']} LUFS, LRA {s['lra']} LU, TP {s['true_peak']} dBFS | CUTS: {s['cuts']} ({s['cuts_per_min']}/min, med {s['median_shot']}s, max {s['max_shot']}s)\n"
            )
            o.write(
                f"COLOUR: bright {s['bright']}, sat {s['sat']}, colourful {s['colourful']}, warmth {s['warmth']}, contrast {s['contrast']} | MOTION: {s['motion']} (still {s['motion_still_share']})\n"
            )
            o.write("DESCRIPTION: " + s["description"] + "\n\nTRANSCRIPT (Whisper word-timed, grouped by 3 s):\n")
            buf, bt = [], 0
            for t, w, _ in words:
                if t >= bt + 3 and buf:
                    o.write(f"[{bt:5.1f}] {' '.join(buf)}\n")
                    buf = []
                    bt = int(t // 3) * 3
                buf.append(w)
            if buf:
                o.write(f"[{bt:5.1f}] {' '.join(buf)}\n")
            if s["vtt_transcript"]:
                o.write(f"\nYOUTUBE VTT CAPTIONS ({s['vtt_word_count']} words):\n{s['vtt_transcript']}\n")
            o.write("\nTOP COMMENTS:\n")
            for c in sorted(info.get("comments") or [], key=lambda c: -(c.get("like_count") or 0))[:25]:
                o.write(
                    f"- ({c.get('like_count')} likes{' AUTHOR' if c.get('author_is_uploader') else ''}) {c.get('text', '').replace(chr(10), ' ')[:300]}\n"
                )
        print(
            vid,
            s["views"],
            s["dur"],
            "cuts/min",
            s["cuts_per_min"],
            "wps",
            s["wps"],
            "lufs",
            s["lufs"],
            "|",
            (s["title"] or "")[:50],
            flush=True,
        )
        for f in mf:
            os.remove(f)

    sp = os.path.join(OUT_DIR, "summary.json")
    json.dump(summary, open(sp, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("Wrote", sp)


if __name__ == "__main__":
    main()
