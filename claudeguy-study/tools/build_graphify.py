"""Build the Graphify knowledge graph (graphify-out/) for the @claudeguyo channel study
and cross-reference it with the workspace's Rick's Clips baseline & tools.

Usage:
    python -I claudeguy-study/tools/build_graphify.py
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from graphify.analyze import god_nodes, suggest_questions, surprising_connections
from graphify.build import build_from_json, mint_external_stubs_in_data
from graphify.cluster import cluster, score_all
from graphify.diagnostics import diagnose_extraction, format_diagnostic_report
from graphify.export import to_json
from graphify.exporters.html import to_html
from graphify.extract import extract
from graphify.report import generate
from graphify.validate import assert_valid

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "graphify-out"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def node(nid: str, label: str, file_type: str, source_file: str, **extra) -> dict:
    d = {
        "id": nid,
        "label": label,
        "file_type": file_type,
        "source_file": source_file,
        "source_location": None,
        "source_url": None,
        "captured_at": None,
        "author": None,
        "contributor": None,
        "_origin": "semantic",
    }
    d.update(extra)
    return d


def edge(
    src: str,
    tgt: str,
    relation: str,
    confidence: str,
    score: float,
    source_file: str,
    weight: float = 1.0,
) -> dict:
    return {
        "source": src,
        "target": tgt,
        "relation": relation,
        "confidence": confidence,
        "confidence_score": score,
        "source_file": source_file,
        "source_location": None,
        "weight": weight,
        "_origin": "semantic",
    }


def build_semantic_corpus() -> dict:
    R_README = "claudeguy-study/references/README.md"
    R_RES = "claudeguy-study/references/research.md"
    R_SCRIPT = "claudeguy-study/references/script_and_story.md"
    R_VIS = "claudeguy-study/references/visual_and_characters.md"
    R_CAM = "claudeguy-study/references/camera_and_editing.md"
    R_AUD = "claudeguy-study/references/audio_and_sound.md"
    R_SPEC = "claudeguy-study/references/production_spec.md"

    B_HOOKS = "claudeguy-study/references/boards/01_frame0_hooks.jpg"
    B_CHARS = "claudeguy-study/references/boards/02_characters_and_faces.jpg"
    B_WORLD = "claudeguy-study/references/boards/03_worlds_and_lighting.jpg"
    B_CAPS = "claudeguy-study/references/boards/04_captions_and_worldtext.jpg"
    B_EVOL = "claudeguy-study/references/boards/05_evolution_timeline.jpg"

    D_SUM = "claudeguy-study/analysis/summary.json"
    D_CAM = "claudeguy-study/analysis/camera/summary.json"

    RICK_RES = ".claude/skills/rick-style-short/references/research.md"
    RICK_CAM = ".claude/skills/rick-style-short/references/camera.md"
    RICK_CHAR = ".claude/skills/rick-style-short/references/characters.md"
    RICK_SKILL = ".claude/skills/rick-style-short/SKILL.md"
    RICK_CAM_JSON = "rick-kit/rick-match/study_camera/summary.json"
    PROJ_STRUCT = "PROJECT_STRUCTURE.md"

    nodes = [
        # --- Channel & Reference Documents ---
        node(
            "cg_channel",
            "@claudeguyo Channel (9.32K subs, 9.58M views across 5 Shorts)",
            "concept",
            R_README,
            rationale="100% Shorts catalog uploaded 2026-11-10 to 2026-12-10; 3D-world + stylized character history-explainer format.",
        ),
        node("doc_readme", "claudeguy Style Pack Index (README.md)", "document", R_README),
        node("doc_research", "Channel Research & Breakout Analysis (research.md)", "document", R_RES),
        node("doc_script", "Script & Story Craft Guide (script_and_story.md)", "document", R_SCRIPT),
        node("doc_visual", "Visual & Character Bible (visual_and_characters.md)", "document", R_VIS),
        node("doc_camera", "Camera & Editing Telemetry (camera_and_editing.md)", "document", R_CAM),
        node("doc_audio", "Audio, Voice & Sound Guide (audio_and_sound.md)", "document", R_AUD),
        node("doc_spec", "Production Spec & QA Gate (production_spec.md)", "document", R_SPEC),

        # --- Visual Reference Boards & Raw Data ---
        node("board_01_hooks", "Board 01: All 5 Frame 0 Hooks", "image", B_HOOKS),
        node("board_02_chars", "Board 02: Characters, Mascot & Expressions", "image", B_CHARS),
        node("board_03_world", "Board 03: Worlds, Props & Lighting Arcs", "image", B_WORLD),
        node("board_04_caps", "Board 04: Captions, Signage & Analogy Cutaways", "image", B_CAPS),
        node("board_05_evol", "Board 05: Chronological Evolution Timeline", "image", B_EVOL),
        node("data_summary", "Measured Metrics Dataset (analysis/summary.json)", "document", D_SUM),
        node("data_camera", "Measured Camera Telemetry (analysis/camera/summary.json)", "document", D_CAM),

        # --- All 5 Shorts (Chronological Catalog) ---
        node(
            "vid_01_france",
            "Short #1: The Job Nobody Wants in France (UtpVFebyEJs | 44.95K views | 57.66s)",
            "document",
            "claudeguy-study/analysis/txt/UtpVFebyEJs.txt",
            rationale="2026-11-10 prototype: second-person 'Imagine you're...' framing, dark office (bright 102.6), 206 words (3.57 w/s), 31.2 cuts/min, -13.7 LUFS.",
        ),
        node(
            "vid_02_water",
            "Short #2: How He Got Rich Selling Water (TbDcHX-0XOU | 81.69K views | 87.07s)",
            "document",
            "claudeguy-study/analysis/txt/TbDcHX-0XOU.txt",
            rationale="2026-11-13 Frederic Tudor ice story: switched to third-person physical hook, 340 words (3.90 w/s), 65.2% hard cuts, -13.8 LUFS; long 87s runtime.",
        ),
        node(
            "vid_03_zebras",
            "Short #3: Why Warships Were Painted Like Zebras (00qEKkuZuZM | 7.998M views | 64.90s)",
            "document",
            "claudeguy-study/analysis/txt/00qEKkuZuZM.txt",
            rationale="2026-11-17 8.0M breakout: 64.90s, 242 words (3.73 w/s), debut of recurring C-cap mascot, bright daylight Frame 0 (135.1), 2D tactical map + flyswatter analogy.",
        ),
        node(
            "vid_04_cheese",
            "Short #4: Why Pirates Carried Cheese (OzOoA-_VlWg | 735.87K views | 74.47s)",
            "document",
            "claudeguy-study/analysis/txt/OzOoA-_VlWg.txt",
            rationale="2026-11-27 naval cheese battle: Luffy-homage C-cap outfit (top comment), 260 words (3.49 w/s), swirling 0.306 fw/s camera, 20.9 cuts/min, hot -8.2 LUFS mix.",
        ),
        node(
            "vid_05_skis",
            "Short #5: Why They Put Skis On a Plane (rTxpJlk0HE8 | 721.72K views | 76.72s)",
            "document",
            "claudeguy-study/analysis/txt/rTxpJlk0HE8.txt",
            rationale="2026-12-10 winter biplane rescue: C-cap + aviator goggles, 277 words (3.61 w/s), 39.9 changes/min (68.6% hard cuts), high-heels vs snowshoes cutaway, -13.8 LUFS.",
        ),

        # --- Story & Script Craft Pillars ---
        node(
            "rule_hook_3p",
            "Third-Person Concrete Physical Hook (0.00s, 10-14 words)",
            "rationale",
            R_SCRIPT,
            rationale="Open at 0.00s on 'He [did strange physical action to concrete object]': used in 4/4 videos after #1, including all hits (81K to 8.0M).",
        ),
        node(
            "rule_mockery",
            "Instant Authority Mockery Quote (4-11s)",
            "rationale",
            R_SCRIPT,
            rationale="Authority or peer immediately mocks the protagonist in one snappy quote voiced deadpan by the single narrator (e.g. 'war or to the circus?', 'making them a sandwich?').",
        ),
        node(
            "rule_weirder_pivot",
            "Escalation Pivot ('And/But it gets weirder.')",
            "rationale",
            R_SCRIPT,
            rationale="Used verbatim in #3 (16.5s) and #4 (11.8s) to stack absurd preparation details before the test/climax.",
        ),
        node(
            "rule_title_why",
            "Winning Title Pattern: 'Why [Group/They] [Verb] [Object]'",
            "rationale",
            R_SCRIPT,
            rationale="4-7 words, Title Case, no question marks/emoji; 3 of 3 top videos (#3 8.0M, #4 736K, #5 722K) follow 'Why ...'.",
        ),
        node(
            "rule_analogy",
            "Everyday Visual Physics Analogy",
            "rationale",
            R_SCRIPT,
            rationale="Explains mechanism via a 1-sentence everyday metaphor paired with a dedicated cutaway ('catch a zigzagging fly', 'high heels in sand vs snowshoes').",
        ),
        node(
            "rule_callback_end",
            "Delayed Reveal + Callback Payoff Ending (No CTA)",
            "rationale",
            R_SCRIPT,
            rationale="Final sentence callbacks the opening mockery ('nobody called it a circus anymore', 'Sorry, I'm just the ice fool'); stops 0.1-0.5s after last word with zero CTA.",
        ),
        node(
            "rule_no_names",
            "No Historical Names ('He' Only + Concrete Numbers)",
            "rationale",
            R_SCRIPT,
            rationale="Never names Frederic Tudor, Norman Wilkinson, or William Brown; uses 1-3 concrete numbers per short (20 ships/week, 4,000 ships, 10x wider).",
        ),

        # --- Visual, Character & Cutaway Pillars ---
        node(
            "vis_mascot_cap",
            "Recurring Mascot: White Head + Magenta 'C'-Cap",
            "rationale",
            R_VIS,
            rationale="Introduced in #3 (8.0M) and kept in #4 and #5: white round/oval head, spiky dark hair tufts, magenta cap with white 'C' branding.",
        ),
        node(
            "vis_costume_adapt",
            "Era-Adapted Mascot Costume (Cosplay Hook)",
            "rationale",
            R_VIS,
            rationale="Torso outfit adapts to every story while preserving face+'C' cap: sailor overalls (#3), Luffy-homage pirate vest (#4), bomber jacket+goggles (#5).",
        ),
        node(
            "vis_3d_rig_shade",
            "3D Capsule Torso + Tilt/Turn + Cel Face Shading",
            "rationale",
            R_VIS,
            rationale="Unlike strictly locked 2D cards, characters lean/tilt in 3D, caps rotate in perspective, faces carry directional half-Lambert shadow crescents, stick limbs + real ground shadows.",
        ),
        node(
            "vis_slapstick_fx",
            "Slapstick Face FX & Supporting Silhouette Cast",
            "rationale",
            R_VIS,
            rationale="Cyan sweat stress (#1), grey cheese dust+cobwebs (#4), dizzy yellow stars (#5); 3-8 NPCs differentiated by hats, beards, and coat colors.",
        ),
        node(
            "vis_cutaway_diagrams",
            "2D Tactical Maps & Analogy Cutaway Scenes",
            "rationale",
            R_VIS,
            rationale="Steps outside the main set to prove physics visually: 2D nautical torpedo chart + BOOM burst + kitchen fly-swatter (#3); beach high heels vs snowshoes (#5).",
        ),
        node(
            "vis_world_lighting",
            "5-7 Lit 3D Settings + Daylight Frame 0 + Practicals",
            "rationale",
            R_VIS,
            rationale="Bright readable exteriors on #3-#5 (130-147/255), stylized puffy clouds, crisp sun shadows, lantern/campfire point lights, atmospheric haze & DOF.",
        ),
        node(
            "vis_captions_signage",
            "Bold Condensed Italic Captions + In-World Text",
            "rationale",
            R_VIS,
            rationale="White condensed italic uppercase captions with thick black outline at 70-75% height (1-2 words/pop); story labels painted onto props/signs.",
        ),
        node(
            "vis_frame0_scale",
            "Frame 0 Scale Composition (Hero + Giant Object)",
            "rationale",
            R_VIS,
            rationale="Breakout #3 and #5 open wide on hero mid-act beside giant warship/biplane before pushing tight over 0.5-1.0s.",
        ),

        # --- Camera & Editing Telemetry Pillars ---
        node(
            "cam_cadence",
            "Fast Framing Turnover (31.47 changes/min, 1.80s med shot)",
            "rationale",
            R_CAM,
            rationale="~29% faster framing turnover than Rick's 24.41/min; #5 reaches 39.91/min (1.45s median shot).",
        ),
        node(
            "cam_hard_cuts",
            "Heavy Snappy Hard Cuts (43.3% pooled, up to 68.6%)",
            "rationale",
            R_CAM,
            rationale="4x higher hard-cut share than Rick's 10.5%; used on dialogue reactions, punchlines, and cutaway explanations.",
        ),
        node(
            "cam_swoops_drift",
            "Calm 0.065 fw/s Drift + Fast 0.847 fw/s p90 Swoops",
            "rationale",
            R_CAM,
            rationale="Matches Rick's 0.065 fw/s baseline drift while doubling p90 swoop speed (0.847 vs 0.443 fw/s) and staying unlocked (2.6% locked vs 9.8%).",
        ),
        node(
            "cam_transitions",
            "Opening Swoop, 1-Frame Doorway Wipe & Periscope Mask",
            "rationale",
            R_CAM,
            rationale="Wide-to-tight-to-wide opening swoop (0-3s), 1-frame dark beam/hull wipes on time jumps (#4 38s, #5 8s), circular periscope POV (#3).",
        ),

        # --- Audio & Pacing Pillars ---
        node(
            "aud_loudness",
            "-13.8 LUFS Mix Target (LRA 2.9 LU) + Clean Limiter Fix",
            "rationale",
            R_AUD,
            rationale="4 of 5 Shorts hit -13.7 to -13.9 LUFS (#4 -8.2 LUFS outlier); peaks run hot (+0.2 dBFS med), so spec caps cleanly at -1.5 dBTP.",
        ),
        node(
            "aud_cadence",
            "0.00s Start, 3.61 w/s Pace & 0.40s End Gap",
            "rationale",
            R_AUD,
            rationale="Zero dead air at frame 0 across 5/5 Shorts; 2-6 pauses >0.25s (incl. 0.96s pre-blast pause in #4); tight 0.10-0.53s ending tail.",
        ),
        node(
            "aud_vo_sfx",
            "Deadpan Single Narrator + Cartoon/Impact SFX + Music Bed",
            "rationale",
            R_AUD,
            rationale="Calm narrator voices all quotes; understated music bed stays under VO (2.9 LU LRA); cartoon/crash SFX punctuate physical beats.",
        ),

        # --- Cross-Reference Bridges to Workspace Rick's Clips Kit ---
        node(
            "rick_baseline",
            "Rick's Clips Baseline (31 Shorts | 299.9M views)",
            "concept",
            RICK_RES,
            rationale="Reference baseline documented in .claude/skills/rick-style-short/references/research.md.",
        ),
        node("rick_skill_doc", "rick-style-short Skill Spec (SKILL.md)", "document", RICK_SKILL),
        node("rick_cam_doc", "Rick Camera Rules (813 Framings)", "document", RICK_CAM),
        node("rick_char_doc", "Rick 2D Card Character Spec", "document", RICK_CHAR),
        node("rick_cam_data", "Rick Camera Summary JSON", "document", RICK_CAM_JSON),
        node("ws_project_struct", "Workspace Project Structure (PROJECT_STRUCTURE.md)", "document", PROJ_STRUCT),

        # --- Link to AST Code Nodes in claudeguy-study/tools/ ---
        node("code_measure", "measure_claudeguy.py", "code", "claudeguy-study/tools/measure_claudeguy.py", source_location="L1"),
        node("code_whisper", "transcribe_whisper.py", "code", "claudeguy-study/tools/transcribe_whisper.py", source_location="L1"),
        node("code_cam", "camera_study.py", "code", "claudeguy-study/tools/camera_study.py", source_location="L1"),
        node("code_boards", "make_boards.py", "code", "claudeguy-study/tools/make_boards.py", source_location="L1"),
    ]

    edges = [
        # Index & Docs <-> Channel
        edge("doc_readme", "cg_channel", "documents", "EXTRACTED", 1.0, R_README),
        edge("doc_readme", "doc_research", "indexes", "EXTRACTED", 1.0, R_README),
        edge("doc_readme", "doc_script", "indexes", "EXTRACTED", 1.0, R_README),
        edge("doc_readme", "doc_visual", "indexes", "EXTRACTED", 1.0, R_README),
        edge("doc_readme", "doc_camera", "indexes", "EXTRACTED", 1.0, R_README),
        edge("doc_readme", "doc_audio", "indexes", "EXTRACTED", 1.0, R_README),
        edge("doc_readme", "doc_spec", "indexes", "EXTRACTED", 1.0, R_README),
        edge("doc_research", "cg_channel", "analyzes", "EXTRACTED", 1.0, R_RES),
        edge("doc_script", "cg_channel", "documents", "EXTRACTED", 1.0, R_SCRIPT),
        edge("doc_visual", "cg_channel", "documents", "EXTRACTED", 1.0, R_VIS),
        edge("doc_camera", "cg_channel", "documents", "EXTRACTED", 1.0, R_CAM),
        edge("doc_audio", "cg_channel", "documents", "EXTRACTED", 1.0, R_AUD),
        edge("doc_spec", "cg_channel", "specifies", "EXTRACTED", 1.0, R_SPEC),

        # Docs <-> Visual Boards & Raw Data
        edge("doc_research", "data_summary", "cites", "EXTRACTED", 1.0, R_RES),
        edge("doc_camera", "data_camera", "cites", "EXTRACTED", 1.0, R_CAM),
        edge("doc_audio", "data_summary", "cites", "EXTRACTED", 1.0, R_AUD),
        edge("doc_visual", "board_01_hooks", "references", "EXTRACTED", 1.0, R_VIS),
        edge("doc_visual", "board_02_chars", "references", "EXTRACTED", 1.0, R_VIS),
        edge("doc_visual", "board_03_world", "references", "EXTRACTED", 1.0, R_VIS),
        edge("doc_visual", "board_04_caps", "references", "EXTRACTED", 1.0, R_VIS),
        edge("doc_research", "board_05_evol", "references", "EXTRACTED", 1.0, R_RES),

        # Channel -> All 5 Videos & Chronological Evolution
        edge("cg_channel", "vid_01_france", "published", "EXTRACTED", 1.0, R_RES),
        edge("cg_channel", "vid_02_water", "published", "EXTRACTED", 1.0, R_RES),
        edge("cg_channel", "vid_03_zebras", "published", "EXTRACTED", 1.0, R_RES),
        edge("cg_channel", "vid_04_cheese", "published", "EXTRACTED", 1.0, R_RES),
        edge("cg_channel", "vid_05_skis", "published", "EXTRACTED", 1.0, R_RES),
        edge("vid_01_france", "vid_02_water", "precedes", "EXTRACTED", 1.0, R_RES),
        edge("vid_02_water", "vid_03_zebras", "precedes", "EXTRACTED", 1.0, R_RES),
        edge("vid_03_zebras", "vid_04_cheese", "precedes", "EXTRACTED", 1.0, R_RES),
        edge("vid_04_cheese", "vid_05_skis", "precedes", "EXTRACTED", 1.0, R_RES),

        # Videos -> Story Rules
        edge("vid_02_water", "rule_hook_3p", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_03_zebras", "rule_hook_3p", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_04_cheese", "rule_hook_3p", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_05_skis", "rule_hook_3p", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_02_water", "rule_mockery", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_03_zebras", "rule_mockery", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_04_cheese", "rule_mockery", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_05_skis", "rule_mockery", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_03_zebras", "rule_weirder_pivot", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_04_cheese", "rule_weirder_pivot", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_03_zebras", "rule_title_why", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_04_cheese", "rule_title_why", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_05_skis", "rule_title_why", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_03_zebras", "rule_analogy", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_05_skis", "rule_analogy", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_02_water", "rule_callback_end", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("vid_03_zebras", "rule_callback_end", "implements", "EXTRACTED", 1.0, R_SCRIPT),
        edge("rule_no_names", "doc_script", "defined_in", "EXTRACTED", 1.0, R_SCRIPT),

        # Videos -> Visual & Character Traits
        edge("vid_03_zebras", "vis_mascot_cap", "debuts", "EXTRACTED", 1.0, R_VIS),
        edge("vid_04_cheese", "vis_mascot_cap", "features", "EXTRACTED", 1.0, R_VIS),
        edge("vid_05_skis", "vis_mascot_cap", "features", "EXTRACTED", 1.0, R_VIS),
        edge("vis_mascot_cap", "vis_costume_adapt", "uses", "EXTRACTED", 1.0, R_VIS),
        edge("vid_04_cheese", "vis_costume_adapt", "exemplifies", "EXTRACTED", 1.0, R_VIS),
        edge("vid_05_skis", "vis_costume_adapt", "exemplifies", "EXTRACTED", 1.0, R_VIS),
        edge("vis_mascot_cap", "vis_3d_rig_shade", "built_with", "EXTRACTED", 1.0, R_VIS),
        edge("vis_slapstick_fx", "board_02_chars", "shown_in", "EXTRACTED", 1.0, B_CHARS),
        edge("vid_01_france", "vis_slapstick_fx", "features", "EXTRACTED", 1.0, R_VIS),
        edge("vid_04_cheese", "vis_slapstick_fx", "features", "EXTRACTED", 1.0, R_VIS),
        edge("vid_05_skis", "vis_slapstick_fx", "features", "EXTRACTED", 1.0, R_VIS),
        edge("vid_03_zebras", "vis_cutaway_diagrams", "features", "EXTRACTED", 1.0, R_VIS),
        edge("vid_05_skis", "vis_cutaway_diagrams", "features", "EXTRACTED", 1.0, R_VIS),
        edge("rule_analogy", "vis_cutaway_diagrams", "visualized_by", "EXTRACTED", 1.0, R_VIS),
        edge("vis_cutaway_diagrams", "board_04_caps", "shown_in", "EXTRACTED", 1.0, B_CAPS),
        edge("vis_world_lighting", "board_03_world", "shown_in", "EXTRACTED", 1.0, B_WORLD),
        edge("vis_captions_signage", "board_04_caps", "shown_in", "EXTRACTED", 1.0, B_CAPS),
        edge("vis_frame0_scale", "board_01_hooks", "shown_in", "EXTRACTED", 1.0, B_HOOKS),
        edge("vid_03_zebras", "vis_frame0_scale", "exemplifies", "EXTRACTED", 1.0, R_VIS),
        edge("vid_05_skis", "vis_frame0_scale", "exemplifies", "EXTRACTED", 1.0, R_VIS),

        # Camera & Audio Connections
        edge("cam_cadence", "doc_camera", "documented_in", "EXTRACTED", 1.0, R_CAM),
        edge("cam_hard_cuts", "doc_camera", "documented_in", "EXTRACTED", 1.0, R_CAM),
        edge("cam_swoops_drift", "doc_camera", "documented_in", "EXTRACTED", 1.0, R_CAM),
        edge("cam_transitions", "doc_camera", "documented_in", "EXTRACTED", 1.0, R_CAM),
        edge("vid_05_skis", "cam_hard_cuts", "exemplifies", "EXTRACTED", 1.0, R_CAM),
        edge("vid_02_water", "cam_hard_cuts", "exemplifies", "EXTRACTED", 1.0, R_CAM),
        edge("vid_04_cheese", "cam_swoops_drift", "exemplifies", "EXTRACTED", 1.0, R_CAM),
        edge("vid_03_zebras", "cam_transitions", "exemplifies", "EXTRACTED", 1.0, R_CAM),
        edge("aud_loudness", "doc_audio", "documented_in", "EXTRACTED", 1.0, R_AUD),
        edge("aud_cadence", "doc_audio", "documented_in", "EXTRACTED", 1.0, R_AUD),
        edge("aud_vo_sfx", "doc_audio", "documented_in", "EXTRACTED", 1.0, R_AUD),
        edge("vid_04_cheese", "aud_loudness", "outlier_in", "EXTRACTED", 1.0, R_AUD),

        # Production Spec synthesis
        edge("doc_spec", "rule_hook_3p", "enforces", "EXTRACTED", 1.0, R_SPEC),
        edge("doc_spec", "rule_title_why", "enforces", "EXTRACTED", 1.0, R_SPEC),
        edge("doc_spec", "vis_mascot_cap", "adapts", "EXTRACTED", 1.0, R_SPEC),
        edge("doc_spec", "vis_cutaway_diagrams", "enforces", "EXTRACTED", 1.0, R_SPEC),
        edge("doc_spec", "cam_cadence", "enforces", "EXTRACTED", 1.0, R_SPEC),
        edge("doc_spec", "cam_hard_cuts", "enforces", "EXTRACTED", 1.0, R_SPEC),
        edge("doc_spec", "aud_loudness", "enforces", "EXTRACTED", 1.0, R_SPEC),
        edge("doc_spec", "aud_cadence", "enforces", "EXTRACTED", 1.0, R_SPEC),
        edge("doc_spec", "ws_project_struct", "maps_to", "EXTRACTED", 1.0, R_SPEC),
        edge("ws_project_struct", "rick_skill_doc", "defines_layout_for", "EXTRACTED", 1.0, PROJ_STRUCT),

        # Study Tools -> Outputs
        edge("code_measure", "data_summary", "produces", "EXTRACTED", 1.0, "claudeguy-study/tools/measure_claudeguy.py"),
        edge("code_whisper", "code_measure", "feeds_timings_to", "EXTRACTED", 1.0, "claudeguy-study/tools/measure_claudeguy.py"),
        edge("code_cam", "data_camera", "produces", "EXTRACTED", 1.0, "claudeguy-study/tools/camera_study.py"),
        edge("code_cam", "rick_cam_data", "compares_against", "EXTRACTED", 1.0, "claudeguy-study/tools/camera_study.py"),
        edge("code_boards", "board_01_hooks", "generates", "EXTRACTED", 1.0, "claudeguy-study/tools/make_boards.py"),
        edge("code_boards", "board_02_chars", "generates", "EXTRACTED", 1.0, "claudeguy-study/tools/make_boards.py"),
        edge("code_boards", "board_03_world", "generates", "EXTRACTED", 1.0, "claudeguy-study/tools/make_boards.py"),
        edge("code_boards", "board_04_caps", "generates", "EXTRACTED", 1.0, "claudeguy-study/tools/make_boards.py"),
        edge("code_boards", "board_05_evol", "generates", "EXTRACTED", 1.0, "claudeguy-study/tools/make_boards.py"),

        # Cross-Reference Bridges: @claudeguyo vs Rick's Clips
        edge("cg_channel", "rick_baseline", "semantically_similar_to", "INFERRED", 0.95, R_README),
        edge("rick_baseline", "rick_skill_doc", "codified_in", "EXTRACTED", 1.0, RICK_SKILL),
        edge("rick_baseline", "rick_cam_doc", "codified_in", "EXTRACTED", 1.0, RICK_CAM),
        edge("rick_baseline", "rick_char_doc", "codified_in", "EXTRACTED", 1.0, RICK_CHAR),
        edge("rick_baseline", "rick_cam_data", "measured_in", "EXTRACTED", 1.0, RICK_CAM_JSON),
        edge("vis_3d_rig_shade", "rick_char_doc", "diverges_from", "EXTRACTED", 1.0, R_VIS),
        edge("vis_mascot_cap", "rick_char_doc", "diverges_from", "EXTRACTED", 1.0, R_README),
        edge("cam_hard_cuts", "rick_cam_doc", "diverges_from", "EXTRACTED", 1.0, R_CAM),
        edge("cam_cadence", "rick_cam_doc", "faster_than", "EXTRACTED", 1.0, R_CAM),
        edge("cam_swoops_drift", "rick_cam_doc", "matches_drift_exceeds_p90", "EXTRACTED", 1.0, R_CAM),
        edge("rule_hook_3p", "rick_baseline", "semantically_similar_to", "INFERRED", 0.95, R_SCRIPT),
        edge("aud_cadence", "rick_baseline", "semantically_similar_to", "INFERRED", 0.95, R_AUD),
        edge("doc_spec", "rick_skill_doc", "adapts_deltas_from", "EXTRACTED", 1.0, R_SPEC),

        # Key Inferred Causal/Strategic Insights
        edge("vis_mascot_cap", "vid_03_zebras", "boosted_identity_in", "INFERRED", 0.85, R_RES),
        edge("vis_frame0_scale", "vid_03_zebras", "drove_thumb_stop_in", "INFERRED", 0.85, R_RES),
        edge("rule_analogy", "vid_03_zebras", "drove_comment_engagement", "INFERRED", 0.85, R_RES),
        edge("vid_02_water", "aud_cadence", "overlong_runtime_hurt", "INFERRED", 0.75, R_RES),
        edge("vid_01_france", "rule_hook_3p", "lacked_3p_physical_hook", "INFERRED", 0.85, R_RES),
    ]

    hyperedges = [
        {
            "id": "he_8m_breakout_formula",
            "label": "8.0M Breakout Formula (#3 Warships)",
            "nodes": [
                "vid_03_zebras",
                "rule_hook_3p",
                "rule_title_why",
                "rule_analogy",
                "vis_mascot_cap",
                "vis_frame0_scale",
                "vis_cutaway_diagrams",
            ],
            "relation": "form",
            "confidence": "INFERRED",
            "confidence_score": 0.85,
            "source_file": R_RES,
        },
        {
            "id": "he_mascot_costume_system",
            "label": "Recurring Mascot + Era Costume System",
            "nodes": [
                "vis_mascot_cap",
                "vis_costume_adapt",
                "vis_3d_rig_shade",
                "vid_03_zebras",
                "vid_04_cheese",
                "vid_05_skis",
            ],
            "relation": "implement",
            "confidence": "EXTRACTED",
            "confidence_score": 1.0,
            "source_file": R_VIS,
        },
        {
            "id": "he_rick_deltas",
            "label": "Four Key Deltas vs Rick's Clips",
            "nodes": [
                "vis_mascot_cap",
                "vis_3d_rig_shade",
                "vis_cutaway_diagrams",
                "cam_hard_cuts",
                "rick_baseline",
            ],
            "relation": "differentiate",
            "confidence": "EXTRACTED",
            "confidence_score": 1.0,
            "source_file": R_README,
        },
    ]

    return {"nodes": nodes, "edges": edges, "hyperedges": hyperedges, "input_tokens": 0, "output_tokens": 0}


def label_communities(G, communities: dict[int, list[str]]) -> dict[int, str]:
    labels: dict[int, str] = {}
    for cid, members in communities.items():
        srcs = " ".join(G.nodes[m].get("source_file", "") for m in members).lower()
        lbls = " ".join(G.nodes[m].get("label", "") for m in members).lower()
        if "measure_claudeguy.py" in srcs:
            labels[cid] = "Measurement Pipeline (measure_claudeguy.py)"
        elif "transcribe_whisper.py" in srcs:
            labels[cid] = "Whisper Transcription (transcribe_whisper.py)"
        elif "camera_study.py" in srcs:
            labels[cid] = "Camera Telemetry Script (camera_study.py)"
        elif "make_boards.py" in srcs:
            labels[cid] = "Visual Board Builder (make_boards.py)"
        elif "analysis/txt/" in srcs and "short #" in lbls:
            labels[cid] = "Catalog Shorts & Evolution"
        elif "01_frame0_hooks.jpg" in srcs or "board 01" in lbls:
            labels[cid] = "Visual Reference Boards & Bible"
        elif "2d tactical" in lbls or "analogy" in lbls:
            labels[cid] = "Visual Analogies & Script Hooks"
        elif "camera_and_editing.md" in srcs or "camera.md" in srcs:
            labels[cid] = "Camera Telemetry & Rick Comparison"
        elif "production_spec.md" in srcs or "audio_and_sound.md" in srcs:
            labels[cid] = "Production Spec, Audio & Layout"
        elif "research.md" in srcs and "board 05" in lbls:
            labels[cid] = "Channel Research & Summary Metrics"
        elif "characters.md" in srcs or "c'-cap" in lbls or "mascot" in lbls:
            labels[cid] = "Mascot, 3D Rig & Character Deltas"
        elif "rick-style-short" in srcs or "readme.md" in srcs:
            labels[cid] = "Channel Index & Rick's Clips Bridge"
        else:
            labels[cid] = f"Style Cluster {cid}"
    seen: dict[str, int] = {}
    for cid in sorted(labels):
        base = labels[cid]
        seen[base] = seen.get(base, 0) + 1
        if seen[base] > 1:
            labels[cid] = f"{base} ({seen[base]})"
    return labels


def main() -> None:
    tool_files = [
        p for p in sorted((ROOT / "claudeguy-study" / "tools").glob("*.py"))
        if p.name != "build_graphify.py"
    ]
    ast_res = extract(tool_files, cache_root=ROOT, root=ROOT)
    (OUT_DIR / ".graphify_ast.json").write_text(json.dumps(ast_res, indent=2, ensure_ascii=False), encoding="utf-8")

    sem_res = build_semantic_corpus()
    assert_valid(sem_res)
    (OUT_DIR / ".graphify_semantic.json").write_text(json.dumps(sem_res, indent=2, ensure_ascii=False), encoding="utf-8")

    seen = {n["id"] for n in ast_res["nodes"]}
    merged_nodes = list(ast_res["nodes"])
    for n in sem_res["nodes"]:
        if n["id"] not in seen:
            merged_nodes.append(n)
            seen.add(n["id"])
    merged_edges = ast_res["edges"] + sem_res["edges"]

    extraction = {
        "nodes": merged_nodes,
        "edges": merged_edges,
        "hyperedges": sem_res["hyperedges"],
        "input_tokens": 0,
        "output_tokens": 0,
    }
    mint_external_stubs_in_data(extraction)
    assert_valid(extraction)
    (OUT_DIR / ".graphify_extract.json").write_text(json.dumps(extraction, indent=2, ensure_ascii=False), encoding="utf-8")

    diag = diagnose_extraction(extraction, directed=False, root=str(ROOT))
    print(format_diagnostic_report(diag))

    # Build detection summary matching our curated reference + tools corpus
    corpus_files = [
        str(p.relative_to(ROOT)).replace("\\", "/")
        for p in [
            *sorted((ROOT / "claudeguy-study" / "tools").glob("*.py")),
            *sorted((ROOT / "claudeguy-study" / "references").glob("*.md")),
            *sorted((ROOT / "claudeguy-study" / "references" / "boards").glob("*.jpg")),
            *sorted((ROOT / "claudeguy-study" / "analysis" / "txt").glob("*.txt")),
            ROOT / "claudeguy-study" / "analysis" / "summary.json",
            ROOT / "claudeguy-study" / "analysis" / "camera" / "summary.json",
            ROOT / "PROJECT_STRUCTURE.md",
            ROOT / ".claude" / "skills" / "rick-style-short" / "SKILL.md",
            ROOT / ".claude" / "skills" / "rick-style-short" / "references" / "research.md",
            ROOT / ".claude" / "skills" / "rick-style-short" / "references" / "camera.md",
            ROOT / ".claude" / "skills" / "rick-style-short" / "references" / "characters.md",
        ]
        if p.exists()
    ]
    total_words = sum(
        len((ROOT / f).read_text(encoding="utf-8", errors="ignore").split())
        for f in corpus_files
        if f.endswith((".md", ".txt", ".py"))
    )
    detection = {"total_files": len(corpus_files), "total_words": total_words, "files": {"all": corpus_files}}

    G = build_from_json(extraction, root=str(ROOT), directed=False)
    communities = cluster(G)
    cohesion = score_all(G, communities)
    gods = god_nodes(G)
    surprises = surprising_connections(G, communities)
    labels = label_communities(G, communities)
    questions = suggest_questions(G, communities, labels)
    tokens = {"input": 0, "output": 0}

    wrote = to_json(G, communities, str(OUT_DIR / "graph.json"), community_labels=labels, force=True)
    if not wrote:
        raise RuntimeError("to_json refused to write graphify-out/graph.json")

    report = generate(
        G,
        communities,
        cohesion,
        labels,
        gods,
        surprises,
        detection,
        tokens,
        str(ROOT),
        suggested_questions=questions,
    )
    (OUT_DIR / "GRAPH_REPORT.md").write_text(report, encoding="utf-8")
    (OUT_DIR / ".graphify_labels.json").write_text(
        json.dumps({str(k): v for k, v in labels.items()}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    (OUT_DIR / ".graphify_root").write_text(str(ROOT), encoding="utf-8")

    # Generate interactive graph.html via Graphify CLI exporter
    subprocess.run(
        [sys.executable, "-m", "graphify", "export", "html", "--graph", str(OUT_DIR / "graph.json"), "--labels", str(OUT_DIR / ".graphify_labels.json")],
        check=True,
    )
    print(f"Built graphify-out/: {G.number_of_nodes()} nodes, {G.number_of_edges()} edges, {len(communities)} communities, {len(extraction['hyperedges'])} hyperedges")


if __name__ == "__main__":
    main()
