"""Run camera_measure.py on all @claudeguyo Shorts and compare against Rick's Clips summary.json."""
import glob
import json
import os
import subprocess
import sys
import numpy as np

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CAM_MEASURE = os.path.join(REPO_ROOT, "rick-kit", "rick-match", "study_camera", "camera_measure.py")
RICK_SUMMARY = os.path.join(REPO_ROOT, "rick-kit", "rick-match", "study_camera", "summary.json")

ROOT = os.path.join(REPO_ROOT, "claudeguy-study")
VID_DIR = os.path.join(ROOT, "videos")
OUT_DIR = os.path.join(ROOT, "analysis", "camera")
os.makedirs(OUT_DIR, exist_ok=True)

LOCK_SP, LOCK_Z = 0.02, 2.0


def load(p):
    d = json.load(open(p, encoding="utf-8"))
    r = d["rows"]
    lap = np.array([x["lap"] for x in r])
    med = float(np.median(lap)) if len(lap) else 1.0
    for x in r:
        x["sharp"] = x["lap"] / med if med else 1.0
    return d


def stats(d):
    ok = [x for x in d["rows"] if x["ok"]]
    sp = np.array([x["speed"] for x in ok])
    zm = np.array([x["zoom"] for x in ok])
    rot = np.array([abs(x.get("rot", 0.0)) for x in ok])
    locked = float(np.mean((sp < LOCK_SP) & (np.abs(zm) < LOCK_Z)))
    cuts = d["cuts"]
    edges = [0] + cuts + [d["dur"]]
    shots = np.diff(edges)
    sh = np.array([x["sharp"] for x in d["rows"]])
    smear = []
    for t in cuts:
        w = [x["sharp"] for x in d["rows"] if abs(x["t"] - t) <= 0.3]
        smear.append(min(w) if w else 1.0)
    return {
        "dur": d["dur"],
        "changes_per_min": len(cuts) / d["dur"] * 60.0,
        "median_shot": float(np.median(shots)),
        "hard": d["kinds"].count("hard"),
        "soft": d["kinds"].count("soft"),
        "locked": locked,
        "speed_med": float(np.median(sp)),
        "speed_p90": float(np.percentile(sp, 90)),
        "zoom_abs_med": float(np.median(np.abs(zm))),
        "rot_abs_med": float(np.median(rot)),
        "push": float(np.mean(zm > 5)),
        "pull": float(np.mean(zm < -5)),
        "smeared_frames": float(np.mean(sh < 0.35)),
        "smear_at_change": float(np.median(smear)) if smear else 1.0,
        "smear_changes": int(sum(1 for s in smear if s < 0.35)),
    }


def main():
    videos = sorted(glob.glob(os.path.join(VID_DIR, "*.mp4")))
    for v in videos:
        vid = os.path.basename(v)[:-4]
        out_json = os.path.join(OUT_DIR, f"{vid}.json")
        subprocess.run([sys.executable, "-I", CAM_MEASURE, v, out_json, "--fps", "12"], check=True)

    cg = {}
    for p in sorted(glob.glob(os.path.join(OUT_DIR, "*.json"))):
        if os.path.basename(p) == "summary.json":
            continue
        vid = os.path.basename(p)[:-5]
        cg[vid] = stats(load(p))

    keys = [
        "changes_per_min",
        "median_shot",
        "locked",
        "speed_med",
        "speed_p90",
        "zoom_abs_med",
        "push",
        "pull",
        "smeared_frames",
        "smear_at_change",
    ]
    med = {k: float(np.median([cg[v][k] for v in cg])) for k in keys}
    rng = {k: [float(np.min([cg[v][k] for v in cg])), float(np.max([cg[v][k] for v in cg]))] for k in keys}
    hard_share = sum(cg[v]["hard"] for v in cg) / max(1, sum(cg[v]["hard"] + cg[v]["soft"] for v in cg))

    rick_sum = json.load(open(RICK_SUMMARY, encoding="utf-8")) if os.path.exists(RICK_SUMMARY) else {}
    out = {
        "claudeguy": cg,
        "claudeguy_median": med,
        "claudeguy_range": rng,
        "claudeguy_hard_share": hard_share,
        "rick_median": rick_sum.get("rick_median", {}),
        "rick_iqr": rick_sum.get("rick_iqr", {}),
        "rick_hard_share": rick_sum.get("rick_hard_share"),
    }
    sp = os.path.join(OUT_DIR, "summary.json")
    json.dump(out, open(sp, "w", encoding="utf-8"), indent=1)
    print("\n--- Camera Comparison (claudeguy vs Rick median [IQR]) ---")
    for k in keys:
        rm = rick_sum.get("rick_median", {}).get(k)
        ri = rick_sum.get("rick_iqr", {}).get(k, [None, None])
        print(f"{k:18s}: cg_med={med[k]:.3f} (range {rng[k][0]:.3f}-{rng[k][1]:.3f}) | rick_med={rm:.3f} [{ri[0]:.3f}-{ri[1]:.3f}]")
    print(f"hard_share        : cg={hard_share:.3f} | rick={rick_sum.get('rick_hard_share'):.3f}")


if __name__ == "__main__":
    main()
