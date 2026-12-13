# `@claudeguyo` Camera & Editing Telemetry

Measured using `rick-kit/rick-match/study_camera/camera_measure.py` (`--fps 12` optical flow + `cuts.py` dissolve-aware shot boundary detection at `24 fps` sharpness analysis) across all 5 `@claudeguyo` Shorts ([../analysis/camera/summary.json](../analysis/camera/summary.json)), and compared directly against the 31-short Rick's Clips baseline (`rick-kit/rick-match/study_camera/summary.json`) `[measured]`.

---

## 1. Per-Video Camera Telemetry vs Rick's Clips `[measured]`

| Video | Dur (s) | Changes/min | Med Shot (s) | Hard | Soft | Hard % | Locked | Speed Med (fw/s) | Speed p90 (fw/s) | Zoom Abs Med (%/s) | Push % | Pull % | Smeared Frames |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `#1` `UtpVFebyEJs` | `57.58` | `31.26` | `1.60` | `3` | `27` | `10.0%` | `5.4%` | `0.026` | `0.847` | `15.11` | `69.2%` | `12.6%` | `2.8%` |
| `#2` `TbDcHX-0XOU` | `87.00` | `31.72` | `1.80` | `30` | `16` | `65.2%` | `5.4%` | `0.012` | `0.332` | `5.27` | `38.7%` | `13.0%` | `1.2%` |
| `#3` `00qEKkuZuZM` | `64.83` | `31.47` | `1.80` | `11` | `23` | `32.4%` | `1.0%` | `0.131` | `1.250` | `12.23` | `50.6%` | `25.5%` | `4.5%` |
| `#4` `OzOoA-_VlWg` | `74.42` | `20.96` | `2.10` | `2` | `24` | `7.7%` | `0.8%` | `0.306` | `2.060` | `20.07` | `55.5%` | `25.8%` | `5.3%` |
| `#5` `rTxpJlk0HE8` | `76.67` | `39.91` | `1.45` | `35` | `16` | `68.6%` | `2.6%` | `0.065` | `0.698` | `7.97` | `52.7%` | `16.2%` | `1.2%` |
| **`@claudeguyo` Med** | **`74.42`** | **`31.47`** | **`1.80`** | — | — | **`43.3%`** *(pooled)* | **`2.6%`** | **`0.065`** | **`0.847`** | **`12.23`** | **`52.7%`** | **`16.2%`** | **`2.8%`** |
| **Rick's Clips Med** | **`59.6`** | **`24.41`** | **`2.10`** | — | — | **`10.5%`** *(pooled)* | **`9.8%`** | **`0.065`** | **`0.443`** | **`9.06`** | **`44.3%`** | **`20.9%`** | **`3.9%`** |
| **Rick's Clips IQR** | `47.2–64.6` | `21.82–26.72` | `1.88–2.33` | — | — | — | `7.1–14.2%` | `0.040–0.081` | `0.358–0.550` | `7.42–10.97` | `39.8–47.8%` | `15.8–24.2%` | `1.9–6.5%` |

*(Note: `camera_measure.py` reads 12 fps frame counts so durations differ by `~0.05–0.08 s` from `ffprobe` container duration.)*

---

## 2. Five Defining Camera & Editing Traits

### 1. Faster Framing Turnover (`31.5` changes/min, `1.80 s` median shot) `[measured]`
- Across 4 of his 5 videos (`#1`, `#2`, `#3`, `#5`), `@claudeguyo` hits **`31.3–39.9` framing changes per minute** (median shot **`1.45–1.80 s`**) — noticeably brisker than Rick's `24.4/min` (`2.10 s`) `[measured]`.
- The lone slower outlier (`#4` *Why Pirates Carried Cheese*, `20.96/min`, `max_shot 15.6 s`) compensated with **much higher continuous camera speed** (`speed_med 0.306 fw/s`, `speed_p90 2.060 fw/s`) — swirling continuously around the deck and storm rather than cutting `[measured, seen]`.

### 2. Heavy Use of Snappy Hard Cuts (`43.3%` pooled vs Rick's `10.5%`) `[measured]`
- Rick's Clips relies on `~89%` soft transitions (continuous glides/dissolves). `@claudeguyo` uses **hard cuts extensively** (`43.3%` overall; **`65.2%`** in `#2`, **`68.6%`** in `#5`, and **`32.4%`** in `#3`) `[measured]`.
- `[seen]` In `#3` and `#5`, hard cuts land **directly on action reactions and snappy dialogue lines**:
  - Cutting from wide warship → tight Admiral reaction → wide sailor line (`#3`, `7–10 s`).
  - Cutting from wide runway → tight wheel bounce → ski glide → commander binoculars (`#5`, `26–34 s`).
  - Cutting mid-explanation straight into 2D map / fly-swatter / high-heels cutaways (`#3` @ `47 s`, `51 s`; `#5` @ `66 s`, `68 s`).

### 3. Same Calm Baseline Drift (`0.065 fw/s`), Twice the Peak Swoop Speed (`0.847 fw/s`) `[measured]`
- His median pan speed (`0.065 fw/s`) matches Rick's (`0.065 fw/s`) to three decimal places `[measured]`.
- However, his **`speed_p90` (`0.847 fw/s`, up to `1.25–2.06 fw/s` on `#3`/`#4`) is ~2× Rick's `0.443 fw/s`** `[measured]`, and his camera is **almost never locked** (`2.6%` median vs Rick's `9.8%`) `[measured]`.
- `[seen]` Even during quiet dialogue or holds, the camera keeps a gentle push (`52.7%` push share vs Rick `44.3%`) or subtle parallax drift (`motion_still_share = 0.0` across all 5 Shorts) `[measured]`.

### 4. Signature Transition Devices `[seen]`
Inspecting the 1 fps and 4 fps sheets shows four recurring transition types:
1. **Continuous Opening Swoop (`0–3 s`):** `#3` and `#5` start wide (`0.00 s`), push fast into the hero character's action (`0.5–1.0 s`), then pull/pan out (`2.0–3.0 s`) to reveal the grand object or threat `[seen]`.
2. **Dark/Solid Foreground Wipe (Doorway Wipe):** A dark wall, wooden beam, or ship hull crosses the lens for 1 frame to bridge two scenes cleanly — e.g., `#4` @ `38 s` (dark hull/beam wipe into next-morning naval battle) and `#5` @ `8 s` (dark wooden beam/door wipe into snowy plane wreckage) `[seen]`.
3. **POV Lens / Circular Mask Cut:** `#3` @ `39 s`, `44 s`, `53 s`, `57 s` uses a circular periscope vignette with crosshairs over the sea view, cutting back and forth between the submarine captain and what he sees `[seen]`.
4. **Hard Cut Into Contrast Scale:** Rapid alternation between **EWS/WS** (ship/planes/armada) and **MCU/INSERT** (faces, cheese wheel, cracked ski, speedometer/check) `[seen]`.

### 5. Sharp Frames, Minimal Motion-Blur Smear (`2.8%` smeared frames) `[measured]`
- Smeared frames sit at **`2.8%` median** (`1.2%` in `#2` and `#5`; `4.5–5.3%` in `#3` and `#4`), lower than Rick's `3.9%`, with `smear_at_change = 0.751` (meaning cuts/transitions stay crisp, not muddy whip-smear blurs) `[measured]`.

---

## 3. Actionable Camera Rules for This Style `[inferred]`
1. **Frame 0 starts wide enough to show the hero object + protagonist**, then pushes straight into the action within `0.25–0.75 s`.
2. **Target `30–35` framing changes/min** (`~1.6–1.9 s` median shot) — use **hard cuts (`35–65%`)** for comedic reaction shots, dialogue back-and-forth, and cutaway analogies, and **continuous eased glides** for spatial reveals.
3. **Keep the camera gently alive (`locked < 5%`)**, creeping in (`zoom_abs_med ~10–15%/s`, `~50%` push share), with occasional fast swoops (`p90 ~0.7–1.2 fw/s`) across large sets.
4. **Use clean 1-frame foreground wipes** (beam/wall/wing) on time jumps (`"That night..."`, `"The next morning..."`) rather than crossfade dissolves.
