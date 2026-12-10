# The Walkie-Scorchie — shot plan & world contract (Opus, 2026-12-08)
Composition `ScorchieShort`, 1080x1920, 30 fps, final 1440x2560 (`--scale 1.3333`). Frames come from
`output/voice/words.json` / `lines.json` (Lx = script line x). Every reaction lands 0-3 f BEFORE its word.
Look engine (ink, lens blur, grade, card shading, toon Pen, bloom) is reused from the bridge template unchanged unless noted.

## World layout (metres; y up; +z = SOUTH, toward the camera side of the street)
- **Eastcheap street** runs along x (-60..+60). Road z 0..10, north pavement z -4..0, south pavement z 10..14.
  - Parked **Jaguar** (dark racing-green luxury saloon, chrome badge on bonnet, wing mirrors as separate meshes so they can droop) on the south kerb at `JAG = [4, 0, 8.6]`, nose toward +x.
  - **Re-Style barbershop** on the south side, front at z = 14, door at `BARBER = [-9, 0, 14]`: red/white striped pole, big window, a doormat on the pavement at `[-9, 0, 13.2]`.
  - Other south-side shopfronts: 3-4 storey brick/stone Victorian buildings (reuse bridge houses: brick/cream/ochre, cornices, sills), cafes with awnings, a red phone box, bins, black bollards, London street lamps, a red double-decker bus parked far +x (Kenney car kit or a procedural box bus).
- **The tower** (20 Fenchurch St) north of the street. Base footprint centred `TOWER = [0, 0, -38]`, base 36 m wide (x) x 26 m deep, 160 m tall, 37 floors (4.3 m). Top-heavy: each side flares outward with height so the top floor is ~1.35x the base width/depth.
  - **South face is CONCAVE in plan**: an arc whose centre of curvature lies south (focus roughly at street level, z ≈ +8), sagitta ~5 m.
  - Faint mullion grid (dark lines every floor and every 3 m), bright glass reflecting the sky, slightly blue-green tint.
  - A yellow tower crane on the roof plus scaffold/unfinished top 2 floors (it's "almost finished").
  - Smaller older buildings left/right of the tower along the north pavement (6-9 storey stone offices) so the tower towers.
- **Beam**: emissive additive light-shaft from the concave face to an elliptical hot spot (~3x2 m) on the street. `beamAt(f)` gives hot-spot centre + intensity (0..1); HDR emissive >1 so bloom catches it. Heat-shimmer streaks + steam/smoke wisp cards at the spot.
- **Park** (for L12) at `PARK = [80, 0, 60]`: grass, Kenney trees/bushes, a bench, a kid with a magnifying glass over a leaf on the path.
- **Las Vegas pool** (for L15) far away at `VEGAS = [0, 0, 600]` (own sky/fog): a curved glass hotel tower (concave face, 50 storeys, gold-tinted), a turquoise pool, white loungers, umbrellas, palm trees (procedural trunks + frond cards if Kenney has none), desert hills.
- **Explain set** (L10-11): same street, but the "blue" explanation light. Ray lines are emissive thin tubes (`RAYS` in story time), drawn in world space.

## Lights (lights.ts presets)
- `day` = bridge day preset (noon). `hot` = day with sun higher (el 62), +10 % warm key, slight orange haze near the beam, uSat 1.12.
- `blue` = explanation: dusk-blue sky (#22325e → #6b7fb8), cool key, warm emissive rays pop. `golden` = bridge golden preset re-used for Vegas (warmer, desert peach horizon).

## Shots (light, what we SEE, camera; Lx = line)
1. **L1 hook (hot)** — frame 0 already shows the Jaguar under the blazing beam, wing mirror drooping, smoke curling. Low 3/4 front of the car (lens 0.9 m high, 4 m away), quick glide up and back so the beam and the tower bulk fill the top 2/3 by "without ever touching it". DOF 14 on the car. **White flash** at the end of L1.
2. **L2 (day)** — aerial establishing over the City roofs: tower with crane, zoom push; second key crane down a bit on "almost finished" (the crane jib swinging).
3. **L3 (day)** — worm's-eye from the street up the concave south face (fov 50, roll 4°) gliding sideways to show the curve; on "spoon" a big 2D **spoon card** pops in beside the tower at the same curvature (squash-stretch pop, 6 f), then fades.
4. **L4 (day)** — street level: Jaguar glides in and parks (car slides & settles, tiny bounce); the **owner** (suit, briefcase, moustache) steps out, waves/locks the car (blink of lights), walks off screen right. Sun flare high frame.
5. **L5 (hot)** — hard cut, same framing but beam now on the car (time skip). Insert CU on the wing mirror drooping like wax + badge dripping (kick on "melted"), cut to MS of the owner back, briefcase dropped, shock face. DOF 12-14.
6. **L6 (hot)** — barbershop front: the doormat bursts into cartoon flames (kick on "fire"); barber with scissors and a half-shaved customer jump in the doorway. Pole spinning.
7. **L7 (hot)** — **reporter** (press lanyard, notebook in pocket) crouches, pan on the pavement, cracks an egg — sizzle sprite + steam on "fries" (kick), reporter grins at camera. CU low, DOF 14.
8. **L8 (hot)** — **thermometer card** shoots up into red on "ninety" (kick), then wide: crowd of office workers fanning themselves, shading eyes, under the tower with heat shimmer; a **newspaper card** spins into camera on "Walkie-Scorchie" (cartoon of the tower with flames, no readable text).
9. **L9 (hot → blue)** — over-the-shoulder low behind the owner looking up at the tower, dutch roll 5°; slow push. Light cross-fades to `blue` across the line.
10. **L10-11 (blue)** — side-on diagram in the street: golden sun rays (emissive) come down; "flat glass" — a flat neighbour building bounces them back as parallel rays spreading out (no hot spot); "a bowl" — the concave face bounces them all to ONE point on the Jaguar, which flares bright (kick). Camera glides between the two.
11. **L12 (day)** — park: kid holds a magnifying glass over a leaf; converging light cone, hot dot, wisp of smoke, tiny flame on "hot dot"; kid's delighted face. CU, DOF 12.
12. **L13 (hot)** — crane up from the street to the full tower height with a punch push on "thirty-seven floors tall"; the beam blazing. Kick on "tall".
13. **L14 (day)** — an exec in a grey suit hands the owner a fan of **banknotes card** (owner holds a melted wing mirror); then wide: a giant **sunshade** (horizontal fins) slides down/bolts onto the concave face with 2-3 clang kicks; the beam dies, street cools.
14. **L15 (day → golden)** — "And the architect?": the **architect** (round glasses, black turtleneck, rolled blueprints) beams proudly in front of the tower; XFADE 8 f to **Las Vegas** on "Las Vegas": the curved gold hotel; final shot: beam onto the pool deck — a sunbather on a lounger, hair smoking, leaps; splash card on "pool" (kick). Video ends on the last word + 6 f.

## Frame table (from voice/lines.json; voice.wav = 55.58 s → TOTAL = 1668 f)
Shot boundaries sit 2-3 f before each line's first word. Exact word frames for kicks/punches come from words.json (`round(s*30)`, react 0-3 f early).
| shot | lines | a | b | light | XFADE in |
|---|---|---|---|---|---|
| 1 | L1 0.06-4.00 | 0 | 118 | hot | – (white 4 f FLASH_AT 118) |
| 2 | L2 4.02-7.64 | 118 | 236 | day | – |
| 3 | L3 7.94-11.38 | 236 | 349 | day | – |
| 4 | L4 11.70-15.12 | 349 | 461 | day | – |
| 5 | L5 15.44-18.56 | 461 | 567 | hot | 6 |
| 6 | L6 18.96-21.52 | 567 | 652 | hot | – |
| 7 | L7 21.80-25.58 | 652 | 777 | hot | – |
| 8 | L8 25.96-29.94 | 777 | 905 | hot | – |
| 9 | L9 30.22-31.82 | 905 | 966 | hot→blue (grade ramp) | – |
| 10 | L10-11 32.26-38.66 | 966 | 1166 | blue | 8 |
| 11 | L12 38.94-44.08 | 1166 | 1328 | day | 8 |
| 12 | L13 44.34-45.84 | 1328 | 1382 | hot | – |
| 13 | L14 46.12-50.76 | 1382 | 1528 | day | – |
| 14a | L15 "And the architect? He'd already built one just like it." | 1528 | f("In") − 3 | day | – |
| 14b | L15 "In Las Vegas. Pointed at the pool." | f("In") − 3 | 1668 | golden | 8 |

## Kicks (impact flip-shakes)
"melted", "fire", "fries", "ninety", the bowl hot spot flare (L11 "one spot"), "tall", each sunshade clang, "pool".

## Captions (user-approved deviation from the folder rules)
Word-at-a-time from words.json, white bold heavy sans (Montserrat 900 or similar), black outline ~8 px at 1080, soft shadow, centred at 64 % height, max width 86 %; pop-in scale 1.12 → 1.0 over 4 f; punch words (melted, fire, fries, ninety, Walkie-Scorchie, thirty-seven, Vegas, pool) in warm yellow #FFD23F and 1.15x size. Captions live in a React overlay above the canvas (not in the 3D scene, not blurred, not inked).

## Sound
Bright, bouncy pizzicato/brass comedy score (not the bridge march), ducked under the voice; SFX: car engine/park, door, lock chirp, sizzle, whoosh on glides, fwoomp fire, egg crack, thermometer zing, newspaper spin, clang x3, cash register "ka-ching" on £946, crowd murmur, splash. Mix rule: music +3 dB, SFX -6 dB, voice unchanged; -14 LUFS.
