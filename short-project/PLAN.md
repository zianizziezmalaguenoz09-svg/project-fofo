# PLAN — "The Building That Cooked Breakfast" (planner: Opus; builders: Sonnet agents)

Paths (all absolute under ROOT = C:/Users/zian_/Downloads/claude-animated-shorts-e3b817b6afc6cd413466d43f11ba31209e034bbf):
- Skill + templates (READ ONLY): ROOT/claude-animated-shorts-e3b817b6afc6cd413466d43f11ba31209e034bbf/  (SKILL.md, templates/bridge/*, templates/audio/*, templates/scripts/*, references/)
- Remotion project (build here): ROOT/short-project/  (node_modules installed: remotion 4.0.549, @remotion/three, three 0.179, @react-three/fiber 9, @react-three/postprocessing 3, postprocessing 6, react 19)
- Voice: short-project/voice/voice.wav (48 kHz mono, 60.16 s), voice/words.json (word start/end seconds)
- Final deliverables: ROOT/output/  (final.mp4, plus a copy of SCRIPT.md)
- Render temp: set REMOTION_TMP / TEMP / TMP to ROOT/short-project/.remotion-tmp (C: has ~95 GB; there is no public/ folder so bundles are small)

## Format
1080x1920 composition, 30 fps, TOTAL = 1815 frames (60.5 s). Final export 1440x2560 (`--scale 1.3333`), h264 crf 16.
CAPTIONS ON (user decision, overrides the skill): word-by-word captions from voice/words.json drawn as a React
overlay in Short.tsx above the 3D canvas (not in the 3D scene): one word at a time (2-3 short words like "a", "the",
"it" may join the next word), hard swap at each word's start frame, white heavy sans (e.g. "Arial Black", Impact
fallback), uppercase, ~96 px at 1080 wide, thick black outline (-webkit-text-stroke ~10 px + paint-order stroke) and
a soft drop shadow, centred horizontally at ~68 % of the frame height; a 3-frame pop-in scale 1.18 -> 1.0 on each new
word; key words (melted, car, Jaguar, burning, candle, toffee, scorch, fries, breakfast, spoon, mirror, thousands,
burning, Walkie-Scorchie, sunshade, twist, before, Las Vegas, pool) in yellow #ffd23f. No captions during the 4-frame
flash. Other than captions, no on-screen text anywhere (signs/props must be text-free). English VO only. Characters/story are ours.
Retention: open mid-action, hard visual change every 1-3 s, punch-ins on key words, impact kicks, a 4-frame white
flash after the hook, payoff ends on the last word (splash).

## Look
Exactly the bridge template's look: copy templates/bridge/{ink,lensblur,grade,shade,lights,cardshade,paint,toon,build}.ts
unchanged except where noted, and write new story.ts / world.ts / cast.ts / Short.tsx (adapted from Bridge.tsx).
build.ts imports D0 from ./story: in our story D0 = 0 (flat street level). Kenney GLBs DO NOT EXIST: never load them;
use build.ts `prop()` only with vegetation names (tree_oak, tree_default, tree_fat, tree-high-round, tree, tree_cone,
plant_bush*, hedge) — those are procedural. Everything else is built from three.js primitives (ink outlines make
primitives read as cartoon). Light presets: "day" for London (shots 1-14), "golden" for Las Vegas (shot 15).

## World layout (metres, y up, D0 = 0)
- LONDON STREET along x (x -150..150). Road z -4..4 (dark warm grey asphalt, painted texture, a dashed centre line is
  fine — no text). Kerbs 0.15 m. Pavements z 4..7.5 (north) and -7.5..-4 (south), light paving slabs (stoneHD).
- NORTH SIDE (z > 7.5): continuous row of build.ts `house()` facades facing -z (yaw = PI), x -120..120, heights 7-12 m,
  plus a second row behind. One shop at x ≈ 9 is the BARBER: ground-floor shop window + door, red/white/blue striped
  pole (cylinder with painted spiral texture) beside the door, a doormat/carpet just inside the door (z ≈ 8.3).
- SOUTH SIDE: THE TOWER at x -25..25, street face at z ≈ -9 at ground level. ~95 m tall. Its street face is CONCAVE in
  plan (centre recessed ~5 m vs the edges: z_face(x) = -9 - 5*(1 - (x/25)^2)) AND it flares OUTWARD with height
  (top overhangs the street by ~8 m: add +8*(y/95)^1.5 to z). Clad in a painted glass texture: blue-teal panes, light
  mullion grid every 1.5 m, vertical sky-reflection gradient + a few bright streaks; MeshPhong with some specular so
  it glints. Back and sides: plain glass/grey boxes. UNFINISHED TOP: top 3 floors are exposed concrete slabs with
  columns (no glass), a yellow lattice TOWER CRANE on the roof (boxes), orange safety netting. Ground: lobby glass + a
  hoarding fence. Neighbouring office blocks (simple boxes with window texture) at x ±45..±90 on the south side.
- MARTIN'S CAR (a dark Jaguar-like saloon, deep navy #1c2436, chrome trim) parked at kerb x = 4, z = -2.6, nose +x.
  Built from rounded boxes: long low body (4.9 x 1.85 x 0.75), cabin/greenhouse with light-blue window panels, 4
  wheels (black tyres, silver hubs), headlights, a round silver BADGE on the bonnet front, 2 WING MIRRORS on short
  stalks. Animated parameters (function of shot + frame, all pure):
    mirrorMelt 0..1 (mirror housing droops down, stretches, a drip blob forms), badgeSlide 0..1 (badge slides down the
    bonnet and drops onto the road with a bounce), panelWave 0..1 (sine-wave vertex displacement on the body sides,
    toffee ripples, animated phase).
- THE BEAM: when "beam" is on, the sunlight focused by the tower lands on a STRIP of road/pavement around the car
  (x -6..14, z -6..-0.5). Draw: (a) a hot glowing ground decal (additive, warm white-yellow, HDR > 1 so bloom catches
  it), (b) 6-10 translucent additive light-shaft quads from points on the facade down to the strip (pale yellow, low
  opacity, NOINK layer), (c) heat-shimmer wavy-line fx cards and smoke wisps rising from the car. Intensity param 0..1.
- EGG PROP: frying pan (dark disc + handle) placed on the pavement at x = 12, z = -5.2; egg = flat fx card: raw (clear
  + yolk) -> fried (white set, crispy brown edge) with sizzle bubble fx.
- EXPLAINER SETS (same London world, out of the main street's sight lines):
  • KID-MIRROR WALL at x 60, a house end wall; kid stands 4 m in front holding a little mirror (fx card in hand); a
    bright round light SPOT dances on the wall (additive card).
  • MIRROR CROWD (shot 10): a grandstand of 5 rows x 12 people (cards) at x -60, z 30..45, each holding a mirror; beams
    (thin additive quads) from every mirror converge onto ONE parking spot where a tiny car sits; the spot glows.
  • GIANT SPOON (shot 8b): a polished silver spoon (ellipsoid bowl + tapered handle, MeshPhong high specular) about
    12 m long standing upright in the street beside the tower, bowl facing the street, matching the facade's curve.
- LAS VEGAS SET (far away at x = 3000 so nothing leaks, golden light): sand/stone deck, turquoise pool (12 x 6 m,
  bright water material with ripple rings), white loungers + parasols, 4-6 palm trees (procedural "tall" vegetation
  works; or trunk + fronds), and THE HOTEL: reuse the tower builder with a concave face (wider, 70 m, warm gold-tinted
  glass, no crane, finished). Its focused beam lands on the loungers.

## Characters (cast.ts + toon.ts; add new outfits, keep the drawing style)
- MARTIN: navy suit (jacket #2c3e66, pants #2a2f45), white shirt + red tie (draw the tie as a band on the torso),
  short brown "hair", skin SKINS[0]. Expressions: smile_closed / grin / shock / pained / relief.
- REPORTER: beige trench coat (#c9a46a), dark pants, "hair" black, holds egg / pan; grin.
- BARBER: white tunic (#f2f0ea), grey pants, moustache; CUSTOMER in chair with white cape (dress-like) — both shock.
- WORKERS: hi-vis orange jacket (#ff8a1e) with light stripes, yellow hard hat (hat "cap" with cap #f2c418), waving.
- DEVELOPERS: two in grey suits; one hands Martin a cash stack (fx card: green banded notes, no text).
- ARCHITECT: black turtleneck + black pants, round black-rim glasses (draw as 2 rings), grey hair, holds a small
  curved-tower model (fx card).
- KID: reuse KID outfit; holds a small mirror.
- LONDONERS/TOURISTS: mixed modern outfits (jackets, hoodies), some holding phones (small dark rectangle fx).
- VEGAS SUNBATHER: swim trunks (pants #ff5aa0), bare torso (jacket = skin tone), sunglasses; hair "hair" #6b4a2a
  that SMOKES (smoke wisps + frizz lines) in the beam; jumps into the pool at the end.
Billboard cards, NOINK layer, contact blobs, blinks, LEAD of 2 frames before words — all as in the template.

## Shot list (frames @30 fps; word frames from voice/words.json; every reaction lands 0-3 f before its word)
| # | frames | VO | picture / camera |
|---|---|---|---|
| 1 | 0-110 | "A London skyscraper(15) once melted(41) a parked car(60). Without(79) touching it(99)." | 0: in-media-res CU low on the car's wing mirror in the beam: drooping, dripping, smoke, glare (beam on, melt 0.3->0.8), lens blur 15. 34: HARD CUT low angle up at the tower looming, roll 4°, push 0.6%/f. 60: cut to MS car side, panels rippling. 79: cut WIDE across the street: tower left, car right, glowing beam between, slow push. Kick at 60. |
| FLASH | 110-113 | | white 4-frame flash |
| 2 | 110-280 | "Martin(112) parks(121) his Jaguar(134) on a sunny street(161) in the City(173), right across(193) from a shiny new tower(229) that isn't even finished yet(256)." | Beam OFF, melt 0. 110: street eye-level, car glides in from -x and stops at kerb at 145 (small kick), 150-190: Martin steps out, smiles, adjusts tie (DOF 10). 193: glide/tilt UP the tower facade (glide 30 f). 240: CUT to tower top: crane swinging slowly, exposed floors, a worker waving, netting (punch push 0.6%/f). |
| 3 | 280-362 | "When he gets back(297), something smells(321) like burning plastic(341)." | Martin walks back along the pavement holding a coffee cup (stroll), front 3/4 tracking. 312: stops, sniff (wavy smell-line fx drifting past his nose). 341: shock face, punch-in (roll). Beam starts glowing behind him (intensity ramps 0->1 from 300-340). |
| 4 | 362-535 | "His wing mirror(375) has drooped(388) like a candle(404). The badge(430) has slid right off(456), and the panels(477) have gone wavy(500) like toffee(515)." | 362: CU wing mirror (DOF 14), mirrorMelt 0.2->1 over 375-420, drip falls. 425: CU bonnet badge: slides 430-455, drops 456 (kick + tiny burst), bounces on road. 474: MS side of car, panelWave 0->1 ripples, Martin in background pained (DOF 10), roll 4° on "toffee". |
| 5 | 535-630 | "Next door(546), the carpet(562) in a barber shop(588) starts to scorch(607)." | 535: cut to barber shop door (beam spill hits the doorway), barber with scissors + customer in cape, both turn. 562: CU carpet at door: smoke curls, brown scorch spreading; 600-607: small flame puff (fx), barber + customer shock (wide eyes). |
| 6 | 630-766 | "So a reporter(639) cracks an egg(650) into a frying pan(677), sets it on the pavement(717), and it fries(743)." | 630: reporter enters frame grinning with pan. 650: CU crack (kick, shell fx). 704: pan set down on the glowing pavement (top-down-ish 3/4 CU, DOF 12). 741: egg turns raw->fried fast with sizzle bubbles + steam; reporter thumbs-up. |
| 7 | 766-835 | "Wait(767). How does a building(798) cook breakfast(813)?" | 767: Martin + reporter look up, puzzled (MS, DOF 10). 787: whip-glide UP the beam (follow the light shaft) to the tower (glide 24 f), roll -4°; hold push on the looming face. |
| 8 | 835-1006 | "You see(842), the tower's face(873) curves inward(890), like the inside of a giant spoon(941), and it's covered in mirror glass(979)." | 835: high aerial looking down at the tower roof + street so the CONCAVE plan reads (0 DOF). 880: glide around to emphasise the curve. 905: CUT to the GIANT SPOON beside the tower, sun glints on the bowl (sparkle fx at 941). 963: CU facade glass panes reflecting sky, a travelling glint streak; sparkle at 986. |
| 9 | 1006-1084 | "Ever bounced sunlight(1022) onto a wall(1045) with a little mirror(1065)?" | KID-MIRROR WALL: kid tilting a hand mirror, bright spot dancing across the house wall (spot follows a lissajous path), kid grins. 1045: cut CU spot on wall; 1060: CU mirror in hand glinting. |
| 10 | 1084-1190 | "Now picture thousands(1101) of mirrors(1115), all aiming(1141) at the same parking spot(1160)." | MIRROR CROWD: 1084 MS of a few mirror-holders; 1101: crane/pull back revealing the full grandstand (glide 40 f); 1141: all beams snap to converge (lines rotate to the target over 10 f); 1160: tiny car in the spot glows hot, kick at 1171 ("spot"). |
| 11 | 1190-1360 | "That's what the curve does(1202). For a couple of hours a day(1251), it squeezes(1278) the sunlight into one burning strip(1329) on the street(1342)." | Tower 3/4 wide from high across the street: 10-14 light shafts fan from the facade and converge on the strip. 1232-1270: time-lapse — shadows/sun swing (sun disc sprite arcs across the sky, beam strip slides along the street). 1278: shafts squeeze tighter (converge), strip brightens (bloom). 1320: cut low CU of the burning strip on the road, heat shimmer, car edge melting. |
| 12 | 1360-1426 | "Londoners nicknamed it(1376) the Walkie-Scorchie(1394)." | Street crowd of Londoners (8-12) on the north pavement pointing up and laughing, two snapping phone photos (flash sparkle fx), tower towering behind (low angle wide, roll 4°), punch on 1394. |
| 13 | 1426-1558 | "The developers(1432) paid for Martin's repairs(1470), and bolted(1494) a giant sunshade(1517) onto the building(1539)." | 1426: two developers hand Martin a cash stack at 1447 (MS), Martin relief grin. 1490: CUT to the tower face: huge horizontal sunshade fins (dark grey louvres, 3 bands across the curve) slam into place at 1494, 1517, 1539 (each: slide in over 4 f + kick + dust puff); the beam fades out after 1539; street cools. |
| 14 | 1558-1660 | "But here's the twist(1573). The same architect(1608) had done this before(1638)." | ARCHITECT in the street in front of the tower holding the small curved model. 1559: push toward him (DOF 12); 1608: grin with model raised; 1630: nervous, sweat drop; eyes dart. |
| 15 | 1660-1815 | "Three years earlier(1676), his curved hotel(1700) in Las Vegas(1731) was already singeing(1756) sunbathers' hair(1783) by the pool(1796)." | GOLDEN. 8-frame crossfade at 1660. 1660: wide Vegas pool + curved gold hotel + palms, sun low behind, beam shafts on the loungers. 1700: crane up the hotel's curve. 1745: cut MS sunbather on lounger with sunglasses, hair starts smoking; 1766: CU, hair frizzes, smoke, eyes go shock; 1783: he leaps up; 1796: CUT wide: he cannonballs into the pool — big SPLASH (fxSplash) + kick; hold the splash to 1814 (end). |

Crossfades: only 1660 (8 f). Everything else hard cuts or glides (glides 18-40 f, smootherstep, every hold creeps
0.15-0.35 %/f, 0.6 %/f punches on bold words). KICKS (7-frame flip-sign decaying) at frames:
60, 145, 456, 650, 1171, 1494, 1517, 1539, 1796 (strength 0.5-1.6, biggest on 1796).
DOF: CU/MS on (cInf 10-16 px, focus on faces / props), wides and aerials 0.
FOREGROUND props in a few shots (lamp-post, bollard, pavement bin, palm trunk) at 1/3 frame edge, never over a face.

## Audio (agent 2) — event table (frame -> sound), total length exactly 1815 frames = 60.5 s, 48 kHz stereo
- 0-110: beam hum/sizzle bed (rising), plastic creak/drip at 20 and 45, low boom hit at 34 (tower), sizzle at 60, whoosh 79.
- 108: riser into the FLASH at 110 (bright "shing").
- 110-150: car engine purr glides in, brake squeak + tyre stop 145, door open 160 / slam 185, cheerful whistle 190-220.
- 193-230: upward whoosh (camera tilt). 240: crane clank/creak, distant construction ambience.
- 280-312: footsteps (stroll ~1.8 steps/s); 312 sniff x2; 341 comic "sting" (shock).
- 375-420: melting creak/drip (descending slide whistle soft) ; 456 metallic "clink-clink-clink" badge bounce;
  477-535: wobbly "boing" rubber ripple.
- 546: shop bell ding; 562-607: crackle + small "fwoomp" flame puff at 604.
- 650: egg crack; 677 pan clank; 717 pan set down; 741-766 loud sizzle.
- 767: record-scratch-ish stop or "huh?" sting (no voice); 787 big whoosh up.
- 842: soft "reveal" swell; 941 sparkle chime; 986 glint chime.
- 1022: small twinkle; 1045 tiny "ping" when spot lands; 1101: crowd murmur swell; 1141 whoosh-converge; 1171 hot "fssh" + kick hit.
- 1232-1270: fast tick-tock time-lapse whoosh; 1278 tightening "zzzt"; 1329 sizzle peak.
- 1376-1426: crowd laughter + 2 camera shutter clicks (~1390, 1400).
- 1447: cash-register "cha-ching"; 1494, 1517, 1539: heavy metal CLANK + ratchet each; after 1539 sizzle bed fades out.
- 1573: comedic "dun-dun" twist sting; 1638: nervous gulp/boing.
- 1660: transition whoosh into Vegas; lounge/surf vibe; 1756-1790 sizzle + hair "fsss"; 1783 yelp-free jump swoosh;
  1796 BIG SPLASH (loudest SFX), music hit and ring-out to the end.
- MUSIC: original synthesized score, light comedic bounce (pizzicato bass + plucks + brushed percussion, ~118 bpm,
  major key) for London; brighter tropical/lounge variation (marimba/steel-drum-like synth) after the 1660 crossfade;
  short stops/hits on 110 (flash), 341, 767, 1573; ducked under the voice.
- MIX: standard mix rule from SKILL.md (music +3 dB, SFX -6 dB relative to the template's defaults, voice unchanged),
  ducking under voice, final integrated loudness about -14 LUFS, true peak <= -1 dBTP.
- Outputs: short-project/audio/mix.wav (48 kHz stereo, exactly 60.5 s), stems, cues.md.
