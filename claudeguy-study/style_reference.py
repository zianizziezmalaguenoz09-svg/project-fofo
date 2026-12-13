"""Structured @claudeguyo YouTube Shorts style reference for Graphify indexing.

Zero-dependency stdlib specification capturing verified telemetry, story beats,
visual/mascot rules, camera deltas vs rick-style-short, audio targets, and
pre-publish QA gates from the 5-short @claudeguyo channel study (2026-12-13).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


CHANNEL_PROFILE: dict[str, Any] = {
    "handle": "@claudeguyo",
    "channel_name": "claudeguy",
    "channel_id": "UCy5_SDPHOWrcTpxT2DF19mw",
    "study_date": "2026-12-13",
    "catalog_count": 5,
    "catalog_coverage": "100% of public uploads",
    "subscribers": 9320,
    "total_views": 9_582_771,
}


@dataclass(frozen=True)
class ShortMetrics:
    """Measured production and performance metrics for a single @claudeguyo Short."""

    video_id: str
    title: str
    upload_date: str
    views: int
    likes: int
    duration_s: float
    words: int
    wps: float
    cuts: int
    changes_per_min: float
    median_shot_s: float
    lufs: float
    brightness: float
    saturation: float
    hard_cuts: int
    soft_transitions: int


CATALOG_METRICS: tuple[ShortMetrics, ...] = (
    ShortMetrics(
        video_id="UtpVFebyEJs",
        title="The Job Nobody Wants in France",
        upload_date="2026-11-10",
        views=44_953,
        likes=1_045,
        duration_s=57.66,
        words=206,
        wps=3.57,
        cuts=30,
        changes_per_min=31.26,
        median_shot_s=1.60,
        lufs=-13.7,
        brightness=102.6,
        saturation=103.3,
        hard_cuts=3,
        soft_transitions=27,
    ),
    ShortMetrics(
        video_id="TbDcHX-0XOU",
        title="How He Got Rich Selling Water",
        upload_date="2026-11-13",
        views=81_693,
        likes=2_416,
        duration_s=87.07,
        words=340,
        wps=3.90,
        cuts=45,
        changes_per_min=31.72,
        median_shot_s=1.80,
        lufs=-13.8,
        brightness=118.5,
        saturation=110.2,
        hard_cuts=30,
        soft_transitions=16,
    ),
    ShortMetrics(
        video_id="00qEKkuZuZM",
        title="Why Warships Were Painted Like Zebras",
        upload_date="2026-11-17",
        views=7_998_541,
        likes=101_480,
        duration_s=64.90,
        words=242,
        wps=3.73,
        cuts=34,
        changes_per_min=31.47,
        median_shot_s=1.80,
        lufs=-13.9,
        brightness=135.1,
        saturation=96.8,
        hard_cuts=11,
        soft_transitions=23,
    ),
    ShortMetrics(
        video_id="OzOoA-_VlWg",
        title="Why Pirates Carried Cheese",
        upload_date="2026-11-27",
        views=735_866,
        likes=5_278,
        duration_s=74.47,
        words=260,
        wps=3.49,
        cuts=26,
        changes_per_min=20.96,
        median_shot_s=2.10,
        lufs=-8.2,
        brightness=130.2,
        saturation=125.6,
        hard_cuts=2,
        soft_transitions=24,
    ),
    ShortMetrics(
        video_id="rTxpJlk0HE8",
        title="Why They Put Skis On a Plane",
        upload_date="2026-12-10",
        views=721_718,
        likes=8_055,
        duration_s=76.72,
        words=277,
        wps=3.61,
        cuts=50,
        changes_per_min=39.91,
        median_shot_s=1.45,
        lufs=-13.8,
        brightness=146.8,
        saturation=69.1,
        hard_cuts=35,
        soft_transitions=16,
    ),
)


STORY_FORMULA: dict[str, Any] = {
    "title_pattern": "Why [Group/They] [Surprising Action] [Object]",
    "title_word_count": (4, 7),
    "title_rules": ("Title Case", "No question marks", "No emojis"),
    "runtime_breakout_s": (60.0, 66.0),
    "runtime_acceptable_s": (60.0, 75.0),
    "word_count_range": (225, 275),
    "wps_range": (3.60, 3.75),
    "speech_start_s": 0.00,
    "speech_end_gap_s": (0.25, 0.50),
    "cta_allowed": False,
    "beats": (
        "1. Cold-open physical hook at 0.00s: 'He [strange physical act with concrete object], [stakes].'",
        "2. Instant authority/peer mockery (4-11s): dry comedic spoken line voiced by narrator.",
        "3. Escalation pivot (11-20s): 'And/But it gets weirder.' doubling down on absurdity.",
        "4. Specific preparation detail that looks foolish now and pays off later.",
        "5. Crisis / high-stakes battle or survival test.",
        "6. Explanation pivot ('You see,') paired with 1 dedicated everyday 2D/3D visual-analogy cutaway.",
        "7. Mass adoption / historical scale payoff.",
        "8. Callback punchline returning to the opening mockery on the final sentence.",
    ),
}


VISUAL_AND_MASCOT_SPEC: dict[str, Any] = {
    "protagonist_rule": (
        "Use one recurring branded channel mascot with your own signature cap/badge "
        "(never copy @claudeguyo's magenta 'C' cap) and re-costume his torso per story/era."
    ),
    "character_proportions": {
        "total_height_heads": 5.0,
        "head_shape": "white rounded oval with thick dark ink outline",
        "face_shading": "directional cel / half-Lambert shading (not flat unshaded)",
        "torso": "3D pill/capsule tilt and turn with clothing inside ink outline",
        "limbs": "thin black stick limbs with real ground contact shadows",
    },
    "opening_frame_brightness": (130.0, 147.0),
    "lighting_beats_per_short": (5, 7),
    "world_text_and_diagrams": (
        "Include legible in-world text on props (papers, signs, scoreboards) "
        "and 1-2 clean 2D diagram/analogy cutaway shots."
    ),
    "captions": {
        "style": "bold condensed italic uppercase white",
        "outline": "black stroke + drop shadow",
        "vertical_position_pct": (70, 75),
        "chunk_words": (1, 2),
    },
}


CAMERA_VS_RICK_DELTA: dict[str, dict[str, float]] = {
    "claudeguy_median": {
        "changes_per_min": 31.47,
        "median_shot_s": 1.80,
        "hard_cut_share": 0.433,
        "locked_share": 0.026,
        "speed_med_fw_s": 0.065,
        "speed_p90_fw_s": 0.847,
        "zoom_abs_med": 12.23,
        "push_share": 0.527,
        "pull_share": 0.162,
        "smeared_frames": 0.028,
    },
    "rick_median": {
        "changes_per_min": 24.41,
        "median_shot_s": 2.10,
        "hard_cut_share": 0.105,
        "locked_share": 0.098,
        "speed_med_fw_s": 0.065,
        "speed_p90_fw_s": 0.443,
        "zoom_abs_med": 9.06,
        "push_share": 0.443,
        "pull_share": 0.209,
        "smeared_frames": 0.039,
    },
}


AUDIO_TARGETS: dict[str, Any] = {
    "lufs_median_observed": -13.8,
    "lufs_target_range": (-14.2, -13.5),
    "lra_lu_range": (2.6, 3.1),
    "true_peak_max_dbtp": -1.5,
    "bed_and_sfx": "Continuous calm music bed under dominant dry VO + punchy comic/impact SFX.",
}


ORIGINALITY_RULE: str = (
    "Borrow @claudeguyo's story engine, recurring mascot branding, 2D analogy cutaways, "
    "camera pacing, and audio mix targets; never reuse his topics, scripts, characters, or footage."
)


def get_production_spec() -> dict[str, Any]:
    """Return the consolidated @claudeguyo style production blueprint."""
    return {
        "channel": CHANNEL_PROFILE,
        "story": STORY_FORMULA,
        "visuals": VISUAL_AND_MASCOT_SPEC,
        "camera_delta": CAMERA_VS_RICK_DELTA,
        "audio": AUDIO_TARGETS,
        "originality": ORIGINALITY_RULE,
    }


def compare_to_rick() -> dict[str, dict[str, float]]:
    """Return per-metric deltas between @claudeguyo and Rick's Clips medians."""
    cg = CAMERA_VS_RICK_DELTA["claudeguy_median"]
    rk = CAMERA_VS_RICK_DELTA["rick_median"]
    return {
        key: {
            "claudeguy": cg[key],
            "rick": rk[key],
            "delta": round(cg[key] - rk[key], 3),
        }
        for key in cg
    }


def check_qa_gates(metrics: dict[str, float]) -> list[str]:
    """Validate rendered Short metrics against @claudeguyo pre-publish QA gates.

    Returns a list of failed gate descriptions (empty list means all provided gates pass).
    Expected optional keys: speech_start, speech_end_gap, wps, dur, changes_per_min,
    median_shot, smeared_frames, lufs, lra, true_peak, frame0_brightness.
    """
    failures: list[str] = []

    checks: tuple[tuple[str, float, float, str], ...] = (
        ("speech_start", 0.0, 0.0, "speech_start must be 0.0s"),
        ("speech_end_gap", 0.20, 0.55, "speech_end_gap must be in 0.20..0.55s"),
        ("wps", 3.50, 3.85, "wps must be in 3.50..3.85"),
        ("dur", 58.0, 77.0, "dur must be in 58..77s (60..66s preferred)"),
        ("changes_per_min", 28.0, 40.0, "changes_per_min must be in 28..40"),
        ("median_shot", 1.40, 2.00, "median_shot must be in 1.40..2.00s"),
        ("smeared_frames", 0.0, 0.0499, "smeared_frames must be < 0.05"),
        ("lufs", -14.2, -13.5, "lufs must be in -14.2..-13.5 LUFS"),
        ("lra", 0.0, 3.2, "lra must be <= 3.2 LU"),
        ("true_peak", -60.0, -1.0, "true_peak must be <= -1.0 dBTP"),
        ("frame0_brightness", 125.0, 175.0, "frame0_brightness should be bright & readable (130..147 target)"),
    )

    for key, lo, hi, message in checks:
        if key in metrics:
            val = float(metrics[key])
            if val < lo or val > hi:
                failures.append(f"{message} (got {val})")

    return failures
