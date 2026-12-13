# `@claudeguyo` (claudeguy) Style Reference Pack

Study date: **2026-12-13**. Channel: **claudeguy** ([`@claudeguyo`](https://www.youtube.com/@claudeguyo), ID `UCy5_SDPHOWrcTpxT2DF19mw`), bio: *"just a guy who tells you random cool stuff"*, **9,320 subscribers**, **9,350,714 channel views** (`9,582,771` summed across the 5 Shorts at download time) `[measured]`.

This reference pack studies **100% of the channel's catalog** (`n = 5` Shorts, uploaded `2026-11-10` through `2026-12-10`; 0 long-form videos, 0 playlists, 0 community posts) `[measured]`.

> **Evidence labels used across all documents:**
> - **`[measured]`** — computed directly by script (`measure_claudeguy.py`, `camera_study.py`, `transcribe_whisper.py`, `ffprobe`, `ffmpeg ebur128`) or read from YouTube metadata.
> - **`[seen]`** — directly observed in Frame 0 stills, 4 fps hook sheets, 1 fps full-video contact sheets, and visual reference boards.
> - **`[inferred]`** — analytical conclusion drawn from the measured and seen evidence (`n = 5` is a small sample; treat hypotheses accordingly).
>
> **Originality rule:** Learn the **craft, story architecture, pacing, mascot branding, camera grammar, lighting, and mix** — never copy `@claudeguyo`'s stories, scripts, or footage.

---

## 1. Document & Visual Board Index

### Graphify Knowledge Graph (`../../graphify-out/`)
- [GRAPH_REPORT.md](../../graphify-out/GRAPH_REPORT.md) — Community summary, god nodes, surprising cross-connections, and structural audit.
- [graph.html](../../graphify-out/graph.html) — Interactive node-link explorer (open directly in any browser).
- [graph.json](../../graphify-out/graph.json) — Queryable graph (`python -m graphify query "<question>" --graph graphify-out/graph.json`).

### Reference Guides
1. [research.md](research.md) — Quantitative & qualitative study of all 5 Shorts, growth curve (`44.9K` → `8.0M` → `722K`), engagement ratios, audience comment signals, and full Appendix table.
2. [script_and_story.md](script_and_story.md) — Story selection, hook anatomy, beat-by-beat breakdowns of all 5 scripts, pivot phrases, dialogue rhythm, visual-analogy explanation beats, payoff endings, and reusable script template.
3. [visual_and_characters.md](visual_and_characters.md) — Complete visual bible: character construction, the signature magenta `"C"`-cap protagonist, costume adaptation, supporting cast, 3D sets & lighting arcs, 2D analogy/diagram cutaways, burned-in captions, in-world signage, and Frame 0 design.
4. [camera_and_editing.md](camera_and_editing.md) — Measured optical-flow camera telemetry (`camera_study.py`) vs Rick's Clips, hard-cut vs soft-transition mix, framing cadence, and shot grammar.
5. [audio_and_sound.md](audio_and_sound.md) — Loudness (`LUFS`, `LRA`, true peak), 1-second RMS dynamics, voice cadence (`w/s`, pause distribution, start/end timing), music & SFX behavior, and mix targets.
6. [production_spec.md](production_spec.md) — Numbers-first production spec & QA gate checklist for building original shorts in `@claudeguyo`'s style on this workspace's pipeline.

### Curated Visual Boards (`references/boards/`)
- [01_frame0_hooks.jpg](boards/01_frame0_hooks.jpg) — All 5 Frame 0 opening frames side by side with titles, views, durations, and upload dates.
- [02_characters_and_faces.jpg](boards/02_characters_and_faces.jpg) — Character evolution (`UtpVFebyEJs` → `rTxpJlk0HE8`), `"C"`-cap mascot variants, facial expressions, supporting cast, and slapstick gags.
- [03_worlds_and_lighting.jpg](boards/03_worlds_and_lighting.jpg) — Day, rain, night/lantern, storm/lightning, interior war room, submarine, and snow environments.
- [04_captions_and_worldtext.jpg](boards/04_captions_and_worldtext.jpg) — Burned-in captions, in-world signs/documents/scoreboards, periscope masks, tactical maps, and 2D/3D analogy cutaways.
- [05_evolution_timeline.jpg](boards/05_evolution_timeline.jpg) — Chronological progression of setup & payoff frames across all 5 uploads.

### Raw Data & Tools
- [../analysis/summary.json](../analysis/summary.json) — Complete measured metrics and 1 s RMS audio profiles for all 5 Shorts.
- [../analysis/camera/summary.json](../analysis/camera/summary.json) — Optical-flow camera telemetry vs Rick's Clips medians/IQR.
- [../analysis/txt/](../analysis/txt/) — Word-timed Whisper transcripts + top comments for each video.

---

## 2. One-Page Style Cheat Sheet: `@claudeguyo` vs Rick's Clips

`@claudeguyo` operates in the **same 3D-world + stylized white-head stick-limb cartoon history-explainer niche** as `@RicksClips3000` (and commenters explicitly note the similarity and ask about Blender / three.js / Claude) `[seen]`, but he has **four clear stylistic signatures** that differentiate him:

| Dimension | Rick's Clips (31-short median / rule) | `@claudeguyo` (5-short median [range]) | Key Difference `[measured/seen]` |
|---|---|---|---|
| **Recurring Protagonist** | Different character per short; no persistent mascot | **Consistent protagonist from #3 onward**: white round/oval head, messy dark hair, **magenta/crimson cap with white `"C"`**, costume adapted to each story (sailor vest, Luffy-style pirate vest, aviator jacket) `[seen]` | Builds channel identity & comment recognition (`"C"` cap = his brand) |
| **Character Geometry** | Strictly flat 2D cards parallel to camera, zero local rotation | **3D pill/capsule torso + round/oval head & 3D hat/cap** that tilt, lean, and turn slightly in 3D space while keeping toon outlines and dark shade gradients `[seen]` | Characters bend/lean into props & camera depth instead of staying locked 2D |
| **Explanation Visuals** | Cross-sections and X-rays inside the 3D scene | **Dedicated 2D tactical maps & everyday visual-analogy cutaways** (zigzagging fly + flyswatter in a kitchen; high heels sinking in beach sand vs snowshoes on snow) `[seen]` | Explains physics/tactics with relatable everyday metaphors |
| **Runtime** | `59.6 s` (sweet spot `55–66 s`) | **`74.5 s`** (`57.7–87.1 s`; #3 8.0M hit = **`64.9 s`**) `[measured]` | Later shorts run `74–77 s`, though his biggest viral hit was `64.9 s` |
| **Words & Pace** | `221` words at `3.71 w/s`, start `0.00 s`, end gap `0.64 s` | **`260` words** (`206–340`) at **`3.61 w/s`** (`3.49–3.90`), start **`0.00 s`**, end gap **`0.40 s`** (`0.10–0.53 s`) `[measured]` | Virtually identical speech density and zero-delay start; slightly tighter end gap |
| **Framing Cadence** | `24.4` changes/min (`2.10 s` median shot) | **`31.5` changes/min** (`21.0–39.9`), **`1.80 s`** median shot (`1.45–2.10 s`) `[measured]` | **~29% faster framing turnover** |
| **Hard Cuts vs Soft** | `10.5%` hard cuts (mostly glides & dissolves) | **`43.3%` hard cuts** (`00qEKkuZuZM` 32%, `TbDcHX-0XOU` 65%, `rTxpJlk0HE8` 69%) `[measured]` | Heavy use of snappy hard cuts on action/dialogue beats |
| **Camera Motion** | Median pan `0.065 fw/s`, p90 `0.443 fw/s`, locked `9.8%`, push `44.3%`, pull `20.9%` | Median pan **`0.065 fw/s`**, p90 **`0.847 fw/s`**, locked **`2.6%`**, push **`52.7%`**, pull **`16.2%`** `[measured]` | Same calm drift baseline, **2× faster swoops** (`p90`) and almost never locked |
| **Captions** | White bold sans, upright, centred ~70% height | **White bold condensed italic uppercase**, black outline + drop shadow, centred at **~70–75% height**, 1–2 words at a time `[seen]` | Slanted/italicized kinetic word styling |
| **Audio Mix** | `-14.1 LUFS`, LRA `2.3 LU`, TP `-2.1 dBFS` | **`-13.8 LUFS`** (`-13.9` to `-13.7`, except `-8.2` outlier on #4), LRA **`2.9 LU`**, TP **`0.2 dBFS`** (`-0.3` to `+1.4`) `[measured]` | Hits `-13.8 LUFS` target on 4/5 videos, hotter true peak (borderline clipping) |
| **Brightness / Sat** | Bright `152/255`, Sat `109/255` | Bright **`130.2/255`** (`102.6–146.8`), Sat **`103.3/255`** (`69.1–125.6`) `[measured]` | Slightly moodier/higher-contrast average (`bright` rose from `103` → `147` over time) |
