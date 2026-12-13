# project fofo: cartoon 3D story shorts (knowledge map)

This repo holds the source and docs for vertical YouTube Shorts in a "2D cartoon characters in a colourful 3D world" style, built with **three.js inside Remotion**. Renders, node_modules, temp bundles and audio files are left out; the originals live in `C:/Users/zian_/Downloads/claude-animated-shorts-e3b817b6afc6cd413466d43f11ba31209e034bbf/`.

This README is the main thing Graphify indexes from Markdown (the free plan reads only README.md). It sums up the decisions, rules and file map recorded in the other docs, so code questions can go to the graph and the rest can be answered from here.

## Folder map

| Folder | What it is |
|---|---|
| `claude-animated-shorts-…/` | The **skill**: `SKILL.md` (full pipeline), `templates/bridge/` (the base look code), `templates/scripts/` (stills, merge, side-by-side sheets, QA), `references/` (style bible plus measured look reports: characters, depth, grade, lighting, motion, outlines, textures) |
| `output/project/` | Remotion studio holding the original **Bridge** short (`src/videos/bridge/`) and the **audio template** (`audio_template/*.py`: timeline, sfx_gen, sfx, music, instruments, dsp, mix) |
| `output/` | Final deliverable notes: scripts, `SHOTPLAN.md`, YouTube post texts (videos are not in git) |
| `short-project/` | Short #1, **"The Skyscraper That Melted a Car"** (Walkie-Scorchie). `PLAN.md`, `UPGRADE.md` (v2 polish), `SCRIPT.md`, `src/scorch/*`; `src_v1_backup/` = v1 |
| `whale-project/` | Short #2, **"The Day It Rained Whale"** (Oregon 1970 exploding whale). `PLAN.md`, `STYLE_REF.md`, `WORLD_API.md`, `CAST_API.md`, `SCRIPT.md`, `src/scorch/*` |
| `rick-kit/` | Blender/Rick study & camera tools (`rick-match/study_camera/camera_measure.py`, `ricks-clips-study/tools/`, `cartoon-daily/`, `sfx_library/`) |
| `claudeguy-study/` | **`@claudeguyo` 5-Short measured style reference**: `style_reference.py` (Graphify-indexed code spec + QA gates), `references/*.md` (`research.md`, `script_and_story.md`, `visual_and_characters.md`, `camera_and_editing.md`, `audio_and_sound.md`, `production_spec.md`), `tools/*.py`, `analysis/camera/summary.json` |

## Shorts made

1. **The Bridge That Fell for a Song** (skill's proof, 67 s): 1831 Broughton bridge, 74 soldiers marching in step. Code: `templates/bridge/`.
2. **Walkie-Scorchie** (`short-project/`, 1815 f = 60.5 s): 20 Fenchurch Street's concave glass face focused sunlight and melted Martin's Jaguar (2013); twist: same architect's Vdara hotel in Las Vegas singed sunbathers. Composition `Short`, v2 = big polish pass (see UPGRADE.md). Output `output/walkie-scorchie_v2.mp4`, `_v3_loop.mp4`, `_UPLOAD.mp4`.
3. **The Day It Rained Whale** (`whale-project/`, 1900 f = 63.33 s): Florence, Oregon, Nov 1970: engineer George Thornton blasts a 45 ft sperm whale with 20 cases of dynamite; blubber hits a parking lot and a brand-new car; 2020 "Exploding Whale Memorial Park". Composition `WhaleShort`. **Seamless loop**: narration ends "...and this is what happens when" and frame 0 starts "Oregon tries to blow up a dead whale". Output `output/whale_final.mp4`, `whale_UPLOAD.mp4`, plus a STICKMAN variant.

## Standing user decisions

- **Captions ON** (word-by-word, yellow keywords), overriding the skill's no-caption rule. No other on-screen text: props, signs and crates are text-free.
- **Voice**: edge-tts `en-US-AndrewNeural` at +14%, one steady male tone, ~3.7 words/s. English only.
- **Format**: 1080x1920 @30 fps composition, final export **1440x2560** (`--scale 1.3333`), h264 crf 16.
- **Mix**: music +3 dB, SFX −6 dB, voice unchanged, ducked under voice; −14 LUFS, true peak ≤ −1 dBTP.
- **Facts**: jokes and claims are researched real facts, with sources at the top of SCRIPT.md. Never invent beyond them (e.g. the whale veteran is NOT the car owner).
- **Originality**: story, characters and voice are always our own. The style reference videos are private study material: never upload, publish or name them.
- **Workflow**: Opus plans, writes scripts and verifies quality; Sonnet subagents build (strict file ownership); Haiku handles small read-only checks. No drop in quality. Opus reviews contact sheets every round and sends numbered fixes back to the same agents.
- Tell the user about big changes. Target: YouTube Shorts retention.

## Style reference: @claudeguyo (5-short measured study)

Complete telemetry and craft study of all 5 Shorts on `https://www.youtube.com/@claudeguyo` (`UCy5_SDPHOWrcTpxT2DF19mw`, study date **2026-12-13**, `9,320` subs, `9,582,771` views). Structured in Python at `claudeguy-study/style_reference.py` and documented in `claudeguy-study/references/`.

### Measured dataset (`n = 5`, 100% of catalog)

| # | ID | Title | Upload | Views | Likes | Dur (s) | Words | w/s | Cuts/min | Med shot | LUFS | Bright |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `UtpVFebyEJs` | The Job Nobody Wants in France | 2026-11-10 | 44,953 | 1,045 | 57.66 | 206 | 3.57 | 31.26 | 1.60 s | -13.7 | 102.6 |
| 2 | `TbDcHX-0XOU` | How He Got Rich Selling Water | 2026-11-13 | 81,693 | 2,416 | 87.07 | 340 | 3.90 | 31.72 | 1.80 s | -13.8 | 118.5 |
| 3 | `00qEKkuZuZM` | Why Warships Were Painted Like Zebras | 2026-11-17 | 7,998,541 | 101,480 | 64.90 | 242 | 3.73 | 31.47 | 1.80 s | -13.9 | 135.1 |
| 4 | `OzOoA-_VlWg` | Why Pirates Carried Cheese | 2026-11-27 | 735,866 | 5,278 | 74.47 | 260 | 3.49 | 20.96 | 2.10 s | -8.2 | 130.2 |
| 5 | `rTxpJlk0HE8` | Why They Put Skis On a Plane | 2026-12-10 | 721,718 | 8,055 | 76.72 | 277 | 3.61 | 39.91 | 1.45 s | -13.8 | 146.8 |
| **Med** | — | **All 5 Shorts** | — | **721,718** | **5,278** | **74.47** | **260** | **3.61** | **31.47** | **1.80 s** | **-13.8** | **130.2** |

### Breakout pivot (`#3` 8.0M & `#4–#5` 720K+ vs `#1–#2` 45K–82K)

- **Recurring adapted mascot**: starting in `#3`, one consistent hero wears a signature cap/badge and changes torso outfits per era/story (sailor, pirate, aviator).
- **Bright Frame 0 exteriors**: `130.2–146.8/255` brightness vs `102.6` in `#1`, showing hero + massive hero prop mid-action at `0.00 s`.
- **Title formula**: `4–7` words, Title Case, zero `?`/emoji — top 3 videos all use `"Why [Group/They] [Surprising Action]"`.
- **Runtime sweet spot**: `60–66 s` (`225–275` words at `3.60–3.75 w/s`; `#3` = `64.90 s` / `242` words), zero dead air at `0.00 s`, end gap `0.25–0.50 s`, zero CTA.
- **Dedicated 2D visual-analogy cutaway**: plain-sight everyday metaphor on `"You see,"` (e.g., zigzagging fly vs torpedo; high heels in sand vs snowshoes).

### Craft targets & camera delta vs `rick-style-short`

- **Script beats**: Cold-open physical hook (`"He [verb] [object]..."`) → instant peer/authority mockery → `"And/But it gets weirder."` escalation + setup detail → crisis/test → `"You see,"` + 2D analogy cutaway → mass scale payoff → callback punchline on opening mockery.
- **Visuals & captions**: ~5 head-height white rounded-oval head with thick ink outline + directional cel face shading + 3D capsule torso tilt/turn + stick limbs + real ground shadows; `5–7` lit beats; legible in-world prop text + 1–2 2D diagrams; bold condensed italic uppercase white captions with black stroke + drop shadow at `70–75%` height (`1–2` words at a time).
- **Camera & editing deltas vs Rick median**: framing changes **`31.47/min`** vs `24.41`, median shot **`1.80 s`** vs `2.10 s`, hard cuts **`43.3%`** vs `10.5%`, locked frames **`2.6%`** vs `9.8%`, `speed_med` `0.065 fw/s` (same), `speed_p90` **`0.847 fw/s`** vs `0.443`, `push` **`52.7%`** vs `44.3%`, `pull` `16.2%` vs `20.9%`.
- **Audio & QA gates (`check_qa_gates`)**: target **`-13.8 LUFS`** (`-14.2` to `-13.5`), `LRA 2.6–3.1 LU` (`<= 3.2`), true peak `<= -1.5 dBTP` (avoid `#4`'s `-8.2 LUFS` clipping), `speech_start == 0.0`, `speech_end_gap` `0.20–0.55 s`, `wps` `3.50–3.85`, `changes_per_min` `28–40`, `smeared_frames < 0.05`.
- **Originality rule**: Borrow `@claudeguyo`'s craft, pacing, mascot branding pattern, and 2D analogy cutaways only; never reuse his topics, scripts, characters, or footage.

## Pipeline (from SKILL.md)

1. **Topic + facts**: one surprising true story with a visual cause and effect, plus an everyday analogy.
2. **Script beats**: hook (absurd fact, 1 line) → setting → 3-4 escalation beats → snap → deadpan "Luckily/Unluckily" → "You see," explanation via analogy → consequence → callback twist ending on the last word.
3. **Voice** → `voice.wav` + `words.json` (word timings, hand-fixed). Everything is timed to words.json; reactions land 0-3 frames before their word.
4. **Shot plan** in `story.ts`: `SHOTS`, `XFADE`, `FLASH_AT` (4-frame white flash after the hook), `CAMS`, `KICKS` (flip-sign shakes over 7 f), `dofAt`, `FOREGROUND`.
5. **World**: `lights.ts` (day/golden presets), `shade.ts`, `build.ts` (procedural props, sight-line culling), `paint.ts`/`textures.ts` (Canvas2D painted textures), `world.ts` (sky shader, fog, per-frame posing).
6. **Characters**: `toon.ts` (Canvas2D `Pen`, 600x1000 card, bean heads, plum ink #241726), `cast.ts` (billboards on the `NOINK` layer, walk cycles, blinks), `cardshade.ts`.
7. **Post**: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade, MSAA 4. Shorts add `fx/post.ts` (hero vignette, god rays, CA, haze, flare, bloom) and `hero.ts` (subject-focus light per shot).
8. **Sound**: event table (`scripts/events.mjs` → events.json) → synthesized SFX + original score → `mix.wav` exact length. Lock picture timing first.
9. **Look checks**: `node scripts/stills.mjs out/qa/<tag>_ <frames> 0.5`, side-by-side sheets, Opus verdicts. `npx tsc --noEmit -p .` must pass.
10. **Final render**: `npx remotion render src/index.ts <Comp> out/video.mp4 --codec h264 --crf 16 --scale 1.3333`; mux with `-map 0:v:0 -map 1:a:0`; QA with `short_qa.py`.

## Look values (keep)

- **Day light**: sun az 75 / el 48, sky #3e7fd2 → horizon #b8d0ec, fog = horizon colour, cool tint only in shade.
- **Golden light**: low backlit sun, key ~#FFB36B, violet-blue shadows (never brown/grey), peach horizon.
- **Ink**: world lines #030303, ~5 px near → 3.3 px far at 1080 wide; characters carry their own plum ink and are never outlined by the world ink.
- **Lens blur** (cInf px at 1080): CU 12-16, MS 10-12, wides/aerials 0; focus on eyes.
- **Camera**: hard cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (0.15-0.35 %/f, 0.6 %/f on punch words), rolls 4-5°, foreground props in ~1/3 of shots. The whale style ref asks for more: always moving, low cameras, whip pans, dutch tilts 5-15°, new shot every 1-2 s.
- **Characters**: ~3.5 head-heights, bean head h/w ~.94, stick limbs, no blush, blinks every 0.5-2.3 s, walk bob 3-7 %, contact shadows.
- **Film grain OFF** (it bloats files and turns to mush on YouTube).

## Gotchas

- Kenney GLBs don't exist here: build from three.js primitives; only procedural vegetation names work with `prop()`.
- Remotion bundles fill the temp drive: render with `TEMP/TMP/REMOTION_TMP` set to the project's `.remotion-tmp/`, and clear old bundles when nothing is rendering.
- In JS strings use forward slashes for Windows paths (`\r` becomes a carriage return).
- Remotion writes a silent audio track: always mux with `-map 0:v:0 -map 1:a:0`.
- Flat holds read as freezes in QA (≥12 frozen frames): every hold needs a creeping push-in.
- Scratch `.ts` files inside `out/` break `tsc`; name them `.txt`.
- `whale-project/node_modules` is a junction to `short-project/node_modules`: never npm install or delete it.
- Readability traps: one-rope swings read as hangings; props <2 m from the lens become blobs; cut-off bushes read as green balls; side-lit painted signs go unreadable; golden rim must be inner-only.

## Where to look in code (ask Graphify)

- Shot list and cameras: `*/src/scorch/story.ts` (`SHOTS`, `CAMS`, `camAt`, `KICKS`, `dofAt`)
- Whale state, explosion and chunks: `whale-project/src/scorch/props/state.ts` (`whaleAt`, `WHALE_KICKS`, `cratesAt`, `chalkAt`), `props/blast.ts`, `props/blastfx.ts`, `props/whale.ts` (`WhaleRig`)
- Characters: `toon.ts` / `cast.ts` (+ `castC.ts`, `stickS.ts` stickman variant), API in `whale-project/CAST_API.md`
- Sets: `whale-project/src/scorch/props/sets.ts`, `beach.ts`, `lot.ts`, `car70.ts`, `gulls.ts`; API in `WORLD_API.md`
- Captions: `*/src/scorch/captions.tsx` + `words.json`
- Post stack: `fx/post.ts`, `ink.ts`, `lensblur.ts`, `grade.ts`, `hero.ts`
- Audio: `output/project/audio_template/*.py` (`timeline.py` `shot_at`, `mix.py` `write_cues`)
- `@claudeguyo` style spec, telemetry & QA gates: `claudeguy-study/style_reference.py` (`CATALOG_METRICS`, `STORY_FORMULA`, `VISUAL_AND_MASCOT_SPEC`, `CAMERA_VS_RICK_DELTA`, `AUDIO_TARGETS`, `check_qa_gates`)
- `@claudeguyo` telemetry & camera study scripts: `claudeguy-study/tools/measure_claudeguy.py`, `claudeguy-study/tools/camera_study.py`, `claudeguy-study/tools/make_boards.py`, `claudeguy-study/tools/build_graphify.py`
- `@claudeguyo` full markdown reference docs: `claudeguy-study/references/` (`research.md`, `script_and_story.md`, `visual_and_characters.md`, `camera_and_editing.md`, `audio_and_sound.md`, `production_spec.md`)
