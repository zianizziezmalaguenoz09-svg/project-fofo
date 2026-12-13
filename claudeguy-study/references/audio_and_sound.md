# `@claudeguyo` Audio, Voice & Sound Style

Measured via `ffmpeg ebur128`, 1-second RMS audio profiling (`measure_claudeguy.py`), and `faster-whisper` word-level timing (`transcribe_whisper.py`) across all 5 Shorts `[measured]`.

---

## 1. Loudness & Mastering Profile `[measured]`

| Video | Integrated (`LUFS`) | LRA (`LU`) | True Peak (`dBFS`) | Min 1s RMS (`dB`) | Max 1s RMS (`dB`) | First 3 s RMS (`dB`) | Last 3 s RMS (`dB`) |
|---|---|---|---|---|---|---|---|
| `#1` `UtpVFebyEJs` | `-13.7` | `2.6` | `0.0` | `-20.36` | `-10.37` | `-13.9, -12.0, -11.8` | `-13.9, -16.5, -16.1` |
| `#2` `TbDcHX-0XOU` | `-13.8` | `2.9` | `-0.3` | `-17.23` | `-10.27` | `-12.7, -14.4, -14.0` | `-12.0, -13.0, -16.3` |
| `#3` `00qEKkuZuZM` | `-13.9` | `3.0` | `+0.2` | `-18.17` | `-10.31` | `-10.9, -16.0, -15.5` | `-15.7, -12.8, -15.2` |
| `#4` `OzOoA-_VlWg` | **`-8.2`** | `2.6` | `+1.4` | `-21.29` | `-4.58` | `-8.0, -7.7, -6.3` | `-9.7, -6.9, -21.3` |
| `#5` `rTxpJlk0HE8` | `-13.8` | `3.1` | `+0.6` | `-20.42` | `-10.30` | `-13.2, -14.8, -11.8` | `-16.5, -10.3, -19.1` |
| **Median (`n=5`)** | **`-13.8`** | **`2.9`** | **`+0.2`** | **`-20.36`** | **`-10.30`** | — | — |
| **Rick's Clips Med** | **`-14.1`** | **`2.3`** | **`-2.1`** | — | — | — | — |

### Key Audio Findings `[measured, inferred]`
1. **Standard target is `-13.8` to `-13.9 LUFS` (`4/5` videos):** Almost identical to Rick's `-14.1 LUFS` target, with slightly wider loudness range (`LRA 2.6–3.1 LU`, median `2.9 LU` vs Rick's `2.3 LU`) `[measured]`.
2. **Hotter True Peak (`-0.3` to `+1.4 dBFS`) — don't copy the clipping:** `@claudeguyo` pushes his peaks right up to `0.0 dBFS` (and over on `#3`, `#4`, `#5`, plus `#4`'s `-8.2 LUFS` outlier). When reproducing the style, hit **`-13.8` to `-14.0 LUFS`** while keeping a clean limiter ceiling at **`-1.5` to `-2.0 dBTP`** so YouTube doesn't distort `[inferred]`.
3. **Strong Opening & Climax Energy:** Notice `#3` opens at **`-10.89 dB` in second 1** (the loudest opening of his `-13.8` mixes), `#5` hits **`-10.30 dB` near the end (`75s`)** during the snow crash payoff, and `#4` drops sharply to **`-21.29 dB` in the final `0.5 s` decay** after the last word `[measured]`.

---

## 2. Voiceover Cadence & Delivery `[measured]`

- **Zero dead air at frame 0:** Speech begins at **`0.00 s` in 5 of 5 Shorts** `[measured]`.
- **Consistent speaking pace (`3.61 w/s` median):** Range `3.49–3.90 w/s` across the 5 Shorts; `#3` (`8.0M` hit) sits right at **`3.73 w/s`** (`3.74 w/s` over speech span) `[measured]`.
- **Tighter end gap (`0.40 s` median):** Last spoken word finishes `0.095–0.526 s` before video end (`0.22 s` on `#3`, `0.40 s` on `#5`, `0.53 s` on `#4`), slightly tighter than Rick's `0.64 s` `[measured]`.
- **Minimal long pauses (`2–6` pauses > `0.25 s` per Short):**
  - Total pause time >`0.25 s` is just **`0.64–1.64 s` across an entire 60–87 s video** `[measured]`.
  - Most pauses sit around **`0.26–0.36 s`**, used cleanly before a punchline, twist, or quote (`"Bullying."`, `"And it worked!"`, `"You see,"`, `"Look, your ski's got a boo-boo!"`) `[measured]`.
  - One standout dramatic beat: **`0.96 s` pause** in `#4` (`59.54–60.50 s`) right between lighting the cannon fuses (`"every cannon on the ship at once."`) and the broadside explosion (`"Every cannon blasts..."`) `[measured]`.
- **Single deadpan narrator voices all characters:** Quoted dialogue lines (*"Are we going to war or to the circus?"*, *"One new plane, please!"*) are read by the same calm male narrator with dry comedic inflection; commenters repeatedly ask *"How to get this type of Voice ??"* / *"where are you generating the voiceover?"* `[measured, seen]`.

---

## 3. Music & SFX Usage `[measured, seen, inferred]`

- **Music bed:** Continuous low-key background score sits well underneath the dry VO (`LRA 2.9 LU` confirms the bed never overpowers narration), dipping cleanly at the end (`-16` to `-21 dB` in the final second) `[measured, inferred]`.
- **Action-locked SFX:** Commenters explicitly remark on *"The cartoon ahh sound"* (`#5`) `[seen]`, and the `0.96 s` pre-blast gap in `#4` (`59.54–60.50 s`) plus the `-10.3 dB` climax spike in `#5` (`75 s`) show audible SFX punctuation on big physical beats (explosions, impacts, snow crashes) `[measured, inferred]`.
- **Dynamic discipline:** Keep VO dominant at `-14 LUFS`, music bed tucked around `-30` to `-32 LUFS`, and crisp impact/cartoon foley peaking around `-26` to `-30 LUFS` on physical gags while limiting master output to `-1.5 dBTP` `[inferred]`.
