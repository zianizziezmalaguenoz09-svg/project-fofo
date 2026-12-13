"""Word-level transcription of @claudeguyo Shorts using cached faster-whisper.

Usage:
    tools/tts-env/Scripts/python.exe -I claudeguy-study/tools/transcribe_whisper.py [--model medium.en]
"""
import argparse
import glob
import json
import os
import subprocess
import ctranslate2
import numpy as np
from faster_whisper import WhisperModel


def load_pcm16k(path):
    pcm = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(pcm, np.float32).copy()


def probe_duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()
    return float(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default="claudeguy-study")
    ap.add_argument("--model", default="small.en")
    ap.add_argument("--skip-existing", action="store_true")
    args = ap.parse_args()

    vid_dir = os.path.join(args.root, "videos")
    out_dir = os.path.join(args.root, "analysis", "whisper")
    os.makedirs(out_dir, exist_ok=True)

    use_cuda = False
    try:
        use_cuda = ctranslate2.get_cuda_device_count() > 0
    except Exception:
        use_cuda = False

    if use_cuda:
        try:
            model = WhisperModel(args.model, device="cuda", compute_type="float16", local_files_only=True)
            print("Using CUDA float16", flush=True)
        except Exception as exc:
            print(f"CUDA init failed ({exc}), falling back to CPU int8", flush=True)
            use_cuda = False
            model = WhisperModel(args.model, device="cpu", compute_type="int8", local_files_only=True)
    else:
        print("Using CPU int8", flush=True)
        model = WhisperModel(args.model, device="cpu", compute_type="int8", local_files_only=True)

    for wav in sorted(glob.glob(os.path.join(vid_dir, "*.wav"))):
        vid = os.path.basename(wav)[:-4]
        out_path = os.path.join(out_dir, f"{vid}_words.json")
        if args.skip_existing and os.path.exists(out_path):
            print(f"{vid}: skipping existing", flush=True)
            continue
        mp4 = os.path.join(vid_dir, vid + ".mp4")
        dur = probe_duration(mp4 if os.path.exists(mp4) else wav)
        audio = load_pcm16k(wav)
        try:
            segs_it, info = model.transcribe(audio, language="en", beam_size=1, word_timestamps=True, vad_filter=False)
            segs = list(segs_it)
        except Exception as exc:
            if use_cuda:
                print(f"CUDA transcribe failed ({exc}), switching to CPU int8", flush=True)
                use_cuda = False
                model = WhisperModel(args.model, device="cpu", compute_type="int8", local_files_only=True)
                segs_it, info = model.transcribe(audio, language="en", beam_size=1, word_timestamps=True, vad_filter=False)
                segs = list(segs_it)
            else:
                raise
        segments = []
        words = []
        for s in segs:
            seg_words = []
            for w in s.words or []:
                ww = {"w": w.word.strip(), "s": round(float(w.start), 3), "e": round(float(w.end), 3), "p": round(float(w.probability), 3)}
                if ww["w"]:
                    words.append(ww)
                    seg_words.append(ww)
            segments.append({
                "s": round(float(s.start), 3),
                "e": round(float(s.end), 3),
                "text": s.text.strip(),
                "words": seg_words,
            })

        pauses = []
        for i in range(1, len(words)):
            gap = round(words[i]["s"] - words[i - 1]["e"], 3)
            if gap > 0.25:
                pauses.append({
                    "after": words[i - 1]["w"],
                    "before": words[i]["w"],
                    "s": words[i - 1]["e"],
                    "e": words[i]["s"],
                    "dur": gap,
                })

        first3 = [w["w"] for w in words if w["s"] < 3.0]
        span = (words[-1]["e"] - words[0]["s"]) if words else 0.0
        result = {
            "id": vid,
            "model": args.model,
            "dur": round(dur, 3),
            "word_count": len(words),
            "wps_total": round(len(words) / dur, 3) if dur > 0 else None,
            "wps_speech": round(len(words) / span, 3) if span > 0 else None,
            "speech_start": words[0]["s"] if words else None,
            "speech_end": words[-1]["e"] if words else None,
            "speech_end_gap": round(dur - words[-1]["e"], 3) if words else None,
            "words_first3": len(first3),
            "first3_text": " ".join(first3),
            "pauses_gt_250ms": pauses,
            "pause_total_gt_250ms": round(sum(p["dur"] for p in pauses), 3),
            "full_text": " ".join(w["w"] for w in words),
            "segments": segments,
            "words": words,
        }
        out_path = os.path.join(out_dir, f"{vid}_words.json")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(result, f, indent=1, ensure_ascii=False)
        print(f"{vid}: {len(words)} words, {dur:.2f}s, {result['wps_total']} w/s, start={result['speech_start']}, end_gap={result['speech_end_gap']}, pauses={len(pauses)}", flush=True)


if __name__ == "__main__":
    main()
