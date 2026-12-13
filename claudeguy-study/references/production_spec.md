# `@claudeguyo` Production Spec & QA Checklist

An actionable, numbers-first blueprint for producing **original** animated history/ingenuity Shorts inspired by `@claudeguyo`'s style using this workspace (`Blender 5.3` / `rick-kit` / `PROJECT_STRUCTURE.md`), noting exact adjustments vs `rick-style-short`.

> **Golden Rule:** Borrow `@claudeguyo`'s **story engine, recurring mascot branding, 2D analogy cutaways, camera pacing, and visual polish**. Never reuse his topics, scripts, or assets.

---

## 1. Concept & Script Gate (Pass Before Rendering)

- [ ] **Original true-history oddity / ingenuity:** Real historical event, engineering trick, or naval/military/workplace quirk not covered by `@claudeguyo` (`UtpVFebyEJs`, `TbDcHX-0XOU`, `00qEKkuZuZM`, `OzOoA-_VlWg`, `rTxpJlk0HE8`) or Rick's Clips `[measured/inferred]`.
- [ ] **Title:** `4–7` words, Title Case, no `?` or emoji. Prefer `"Why [Group/They] [Surprising Action] [Object]"` (3 of 3 top `@claudeguyo` videos use `"Why ..."`) `[measured]`.
- [ ] **Length & Word Count:** **`60–75 s`** (`225–275` words at **`3.6–3.75 w/s`**; target **`63–66 s` / `~240` words** to match `#3` `8.0M`'s sweet spot) `[measured]`.
- [ ] **Hook (`0.00–4.00 s`):** Starts at **`0.00 s`**, `10–13` words in first 3 s. Third-person past tense: `"He [strange physical act with concrete object], [immediate stakes]."` `[measured]`.
- [ ] **Instant Mockery (`4–11 s`):** Skeptical authority/peer delivers 1 dry comedic quote mocking the hero `[measured]`.
- [ ] **Escalation (`11–35 s`):** Optional `"And/But it gets weirder."` pivot + 1 specific preparation detail that looks foolish now and saves the day later `[measured]`.
- [ ] **Everyday Visual Analogy (`45–60 s`):** Include **1 dedicated 2D/3D cutaway metaphor** explaining the mechanism in plain sight (e.g., *catching a zigzagging fly*, *high heels in sand vs snowshoes*) `[seen]`.
- [ ] **Ending & Payoff:** Callback to the opening mockery on the final sentence; last word lands **`0.25–0.50 s`** before end; zero CTA `[measured]`.

---

## 2. Character & Visual Spec

- [ ] **Recurring Protagonist ("Channel Mascot"):** Keep one consistent hero face + **signature headwear/badge** (e.g., your own distinct colour cap/logo, NOT `@claudeguyo`'s `"C"` cap) and **adapt his torso outfit to every era/story** (sailor, pirate, aviator, etc.) `[seen, inferred]`.
- [ ] **Character Look:** White rounded/oval head (`~5` head-unit total height), thick dark ink outline, directional cel/half-Lambert face shading (not flat unshaded), pill torso with clothing inside the outline, thin black stick limbs, real ground shadows `[seen]`.
- [ ] **Supporting Cast:** `3–6+` distinct NPCs differentiated by silhouette hats, beards/moustaches, and coat colours `[seen]`.
- [ ] **World & Lighting (`5–7` lit beats):**
  - Open Frame 0 in **bright, readable lighting** (`bright ~130–147/255`, crisp sun shadows, foreground/midground depth, stylized puffy clouds) showing the hero mid-act with the giant hero object `[measured, seen]`.
  - Shift lighting per story act (war room warm → bright daylight → moody rain/night/storm with practical lanterns/fire → triumph) `[seen]`.
  - Build **in-world text** on props (newspapers, scoreboards, documents, signs) and include **1–2 clean 2D diagram/analogy cutaway shots** `[seen]`.
- [ ] **Captions:** Bold condensed **italic** uppercase white text with black outline + drop shadow, centred at **~70–75% height**, popping `1–2` words at a time in lockstep with `vo_words.json` `[seen]`.

---

## 3. Camera, Editing & Audio Spec (Delta vs `rick-style-short`)

| Parameter | `rick-style-short` Default | `@claudeguyo` Target | Notes |
|---|---|---|---|
| **Resolution / FPS** | `1080×1920`, `24 fps` (kit) | `1080×1920`, `30 fps` (or `24 fps` kit) | All 5 uploads delivered at `1080×1920`, `30 fps` `[measured]` |
| **Framing Changes / min** | `24.4/min` (`2.10 s` med shot) | **`30–35/min`** (`1.5–1.9 s` med shot) | Slightly tighter shot pacing `[measured]` |
| **Hard Cut Share** | `~10%` | **`35–65%`** | Use crisp hard cuts on reaction/dialogue/cutaway beats `[measured]` |
| **Camera Motion** | `speed_med 0.065`, `p90 0.44`, `locked 10%` | **`speed_med 0.065`**, **`p90 0.70–1.25`**, **`locked < 5%`** | Gentle continuous drift + faster swoops across large sets `[measured]` |
| **Push / Pull Ratio** | `44%` push / `21%` pull | **`50–55%` push / `16–25%` pull** | Swoop in fast over first `0.5–1.0 s`, pull back to reveal scale `[measured]` |
| **Audio Loudness** | `-14.1 LUFS`, LRA `2.3 LU`, TP `-2.1 dBTP` | **`-13.8 LUFS`**, LRA **`2.6–3.1 LU`**, TP **`-1.5 dBTP`** | Keep `@claudeguyo`'s `-13.8 LUFS` punch, cap peak cleanly at `-1.5 dBTP` `[measured/inferred]` |
| **Speech Timing** | Start `0.00 s`, `3.7 w/s`, end gap `0.64 s` | Start **`0.00 s`**, **`3.6–3.75 w/s`**, end gap **`0.25–0.50 s`** | Max `2–6` pauses >`0.25 s` (`< 1.7 s` total pause time) `[measured]` |

---

## 4. Automated Pre-Publish QA Checks
Run `claudeguy-study/tools/measure_claudeguy.py` and `camera_study.py` on your rendered final `.mp4` and verify:
1. `speech_start == 0.0` and `speech_end_gap` between `0.20` and `0.55 s` `[measured]`.
2. `wps` between `3.5` and `3.85`, `dur` between `58` and `77 s` (`60–66 s` preferred) `[measured]`.
3. `changes_per_min` between `28` and `40`, `median_shot` between `1.4` and `2.0 s`, `smeared_frames < 0.05` `[measured]`.
4. `lufs` between `-14.2` and `-13.5`, `lra <= 3.2`, `true_peak <= -1.0 dBTP` `[measured]`.
5. Visual Frame 0 check: hero mascot + key prop + action readable at `0.00 s` before any caption obscures the action `[seen]`.
