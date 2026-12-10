# PLAN — "The Day It Rained Whale" (planner/QA: Opus; builders: Sonnet agents)

ROOT = C:/Users/zian_/Downloads/claude-animated-shorts-e3b817b6afc6cd413466d43f11ba31209e034bbf
PROJECT = ROOT/whale-project — a COPY of ROOT/short-project (the finished "Walkie-Scorchie" v2/v3 short). node_modules
is a junction to short-project/node_modules (never npm install, never delete it). short-project is READ-ONLY reference.
Everything that made Walkie-Scorchie v2 look good stays: bridge-template ink/toon look, cardshade, lens blur, grade,
post stack in src/scorch/fx/post.ts (spotlight hero vignette, god rays, CA, haze, flare, grain, bloom), hero.ts
subject-focus light, procedural textures, eased character motion, dynamic camera, captions, events.json-driven SFX.
Read ROOT/short-project/UPGRADE.md: those quality rules apply here in full.
Folder `src/scorch` keeps its name (renaming = churn). Composition id becomes "WhaleShort".

## Format
1080x1920, 30 fps, TOTAL = 1900 frames (63.33 s). Final export 1440x2560 (`--scale 1.3333`), h264 crf 16.
Voice: voice/voice.wav (48 kHz mono, 63.2 s), words: voice/words.json (seconds) — copy words.json into src/scorch/words.json.
Captions ON exactly like Walkie-Scorchie (captions.tsx): yellow keywords = whale, dynamite, sperm, stinks, Thornton,
hunting, chunks, seagulls, twenty, sticks, nobody, boom, blubber, parking, runs, gone, exactly, memorial, park,
brand-new, car, whale (in "Get a Whale of a Deal"), deal. Word groups "November 1970" and "Exploding Whale Memorial
Park" are single tokens in words.json — show them as one caption line (wrap to 2 lines if wider than 90 % width).
No other on-screen text anywhere: signs, crates, trucks, plaques, cameras are text-free.
SEAMLESS LOOP: the narration ends "...and this is what happens when" and frame 0 begins "Oregon tries to blow up a dead
whale". Frame 1899 must cut invisibly into frame 0: the last shot's camera, world state, characters, light and
grade at frames 1880-1899 converge to EXACTLY the frame-0 state (same camera pose with velocity easing into the frame-0
move, whale intact, crates in place). No flash/fade at the end. Audio also loops (see AUDIO).

## Facts we may show (don't invent beyond these)
Florence, Oregon coast, Nov 1970. 45 ft sperm whale on the beach. Oregon Highway Division crew (orange trucks/vests).
Engineer George Thornton (boss had gone hunting). Plan: blast into chunks for seagulls. Veteran with explosives
training: 20 sticks enough, 20 cases used. KATU TV reporter + cameraman with a 16 mm film camera on a tripod. Crowd
on the dunes. Blubber flew ~800 ft into a parking lot. Gulls stayed away. Most of the whale stayed on the beach.
Thornton: "went exactly right". 2020 park. A brand-new car (bought in a "whale of a deal" dealer promotion) got hit.
The veteran is NOT the car owner — use different characters.

## Look / sets
Light presets: "day" for 1970 beach (slightly cool coastal day, big cumulus, saturated cartoon sea), "golden" for
the 2020 park shot, "day" for woods and dealership. Sets far apart so nothing leaks (x offsets).
- BEACH (origin): wide sand plane (procedural sand texture: ripples, wet dark band near the waterline, footprints,
  shells, seaweed), OCEAN to -z (animated: rolling wave crests with foam lines that run up the shore, sparkle
  highlights, deep-blue to turquoise gradient, swell displacement — pure function of frame), DUNES to +z with beach
  grass tufts that sway, driftwood logs, distant headland with conifer trees (build.ts prop tree_cone) and a small
  white lighthouse silhouette on the far headland, gulls circling (before the blast).
  WHALE at origin, lying along x, 14 m long: dark grey sperm whale — big blocky rounded head (1/3 of length), narrow
  lower jaw, small eye, wrinkly skin texture, tapered body, tail flukes resting on sand; slight barnacle/scar marks.
  A soft sand drift around its belly. Breathing? No — it's dead; but flies/stink-lines fx above it in shot 4.
  DYNAMITE: 20 plain red crates (no text) stacked against the whale's landward side + fuse wire running up the dune to
  a PLUNGER detonator box (T-handle) at the bunker point (x -10, z 70).
  CROWD: 30-40 onlookers (cast cards, 1970s outfits: flares, wide collars, plaid, headscarves, kids) on the dune ridge
  z 60..80. HIGHWAY DEPT: 2 orange dump trucks + 1 pickup on the sand (rounded 1970s cab shapes, no text), workers
  in orange vests + white hard hats, shovels.
  TV CREW at x 20, z 55: cameraman behind a chunky 16 mm film camera (box body, two round film magazines on top
  like mouse ears, lens barrel) on a wooden tripod; reporter in brown suit with wide tie + microphone with cable.
  CHALKBOARD (portable, A-frame) near Thornton at x -15, z 40 with chalk doodles that draw on over frames:
  whale outline -> dashed cut lines -> small chunks -> gull silhouettes with arrows (all drawings, no letters).
- PARKING LOT behind the dunes, 240 m inland (+z 240): asphalt with painted bays, 8-10 parked 1970s cars (reuse
  props/car.ts body builder with rounder 70s proportions; bright colours: avocado, mustard, sky blue, burnt orange,
  cream), lamp posts, a small motel/diner block, Florence houses beyond. THE NEW CAR: shiny brand-new sedan
  (candy apple red, chrome bumpers, whitewall tyres, a big dealer ribbon bow on the roof) at bay x 0, z 245.
- WOODS (x 3000): pine forest clearing, low mist shafts, a duck pond with decoys. THORNTON'S BOSS: red plaid jacket,
  orange hunting cap, binoculars, sitting on a log looking happy/relaxed, duck call in mouth. (No firearm shown.)
- DEALERSHIP (x 4000): 1970s car lot: triangle pennant bunting strings, balloons, a giant inflatable cartoon whale
  mascot on the showroom roof bobbing, glossy cars with price-tag-shaped blank cards on windshields (blank),
  a salesman in a loud checked jacket, spotlights sweeping.
- 2020 PARK (x 5000, golden light): modern green park, paths, trees, a playground, picnic tables, a stone plaque
  boulder with a bronze whale relief (no text), visitors with phones, kids. Gulls perched peacefully.

## Explosion system (pure function of frame; BOOM word at frame 1002)
f 1000-1003: 4-frame white flash (like Walkie-Scorchie flash). 1002: fireball core (HDR > 1 orange-white, bloom),
expanding smoke billows (stacked shaded spheres / soft billboard puffs, grey-brown, rising and rolling for 100+ f),
SAND COLUMN (hundreds of instanced sand grains + sand sheets shooting up 60-90 m, then falling), SHOCKWAVE ring on
the sand + air ripple (haze effect spike), 120-200 BLUBBER CHUNKS (pinkish-white fat with grey skin side; blobby
displaced icosahedrons, sizes 0.2-1.5 m, a few big 2-3 m) on deterministic ballistic arcs (seeded), tumbling; some
fly toward the crowd, a stream flies 240 m inland to the parking lot (landing 1140-1235). After the blast the whale
model is replaced by a CRATER version: most of the body still there (blasted open on the landward side, charred),
a crater hole in the sand beside it. Camera shake on 1002 (decaying 30 f), chromatic aberration spike (post.ts
already supports kicks). Splats/stains where chunks land; chunk bounce + squash on impact.

## Characters (cast.ts + toon.ts outfits; same drawing style)
THORNTON: white short-sleeve shirt, thin dark tie, grey slacks, white hard hat, clipboard, glasses; confident grin.
BOSS (woods only). VETERAN: olive army field jacket, flat cap, grey moustache, older; skeptical frown, head shake.
REPORTER: brown 70s suit, wide orange tie, sideburns, microphone. CAMERAMAN: denim jacket, headphones.
WORKERS (4): orange vests, white hard hats. CROWD (30+): 70s civilians. CAR OWNER: big sideburns, mustard turtleneck,
brown blazer; proud then devastated. SALESMAN (dealership): loud checked jacket, huge grin, gives car keys.
SEAGULLS: 3D-ish cartoon gulls (white body, grey wings, yellow beak, flapping wing animation) — flocks with boids-like
deterministic paths.

## Shot list (frames; words at frame in brackets)
S1  0-100     HOOK. Beach low angle, the whale in 3/4 view with the red crate stack and a fuse wire; gulls overhead; slow
              push-in + slight orbit. Oregon[3] dead whale[39-45] -> at dynamite[77] snap punch-in on the crates, a fuse
              spark. MUST equal the loop target (S17 lands here).
S2  100-245   November 1970[101]: big wide crane-down from the sky over the coast: sea, headland, lighthouse, dunes, the
              whale arriving in the surf — a wave pushes it onto the sand 105-170 (sand splash). sperm whale[154-164]
              orbit low around the head; forty-five feet[178-201] a lateral dolly along its full length with a worker
              walking beside for scale; eight tons heavy[216-229] whale settles with a squash/thump, sand puff (kick).
S3  245-300   washes up on the beach in Florence[249-276]: reverse wide from the surf line: whale in foreground,
              Florence houses + dunes + crowd gathering in background. Rack focus whale -> town.
S4  300-395   It stinks[307]: CU of the whale's head: green wavy stink-line fx + flies; cut to 3 onlookers pinching
              noses / gagging (comic). the highway department[362-373]: orange trucks roll onto the sand, workers hop off.
S5  395-520   engineer George Thornton[421-440]: hero intro — low angle, Thornton steps out of the pickup, adjusts hard
              hat, grin, light rim. Why him?[460] whip punch-in to his face (dutch tilt). His boss had gone
              hunting[480-503]: whip transition to WOODS — boss relaxing on a log with binoculars, duck decoys bob.
S6  520-660   The plan[527]: Thornton at the chalkboard on the beach; blast the whale into bite-sized chunks[550-588]:
              doodles draw on (whale -> cut lines -> chunks); let the seagulls clean up the rest[609-643]: cut to 3-4
              gulls on driftwood looking at camera, one licks beak; they take off.
S7  660-830   A veteran with explosives training[662-699]: veteran in the crowd, arms crossed; shakes his head[710-723]
              (eased head shake). Twenty cases?[740-749] whip to the huge crate stack (crane up to show the pile).
              Twenty sticks would do[774-795]: back on veteran holding up a small bundle of 20 sticks (fx card).
              Nobody listens[810-823]: two-shot: Thornton turns his back, workers keep stacking crates; veteran face-palm.
S8  830-1000  A TV crew starts filming[847-878]: cameraman + reporter; film camera CU, magazines spinning, reporter
              mic. The crowd steps back[897-921]: wide over the dune: crowd shuffles back. COUNTDOWN with escalating
              tension: Three[941] CU plunger handle up; Two[963] CU whale, a gull lands on it; One[982] extreme CU
              Thornton's hand pushing the plunger down (slow push-in, speed ramp).
S9  1000-1100 Boom[1002]: FLASH, explosion wide from the TV-crew position (the iconic view). Sand, smoke, and whale go
              straight up[1021-1085]: camera tilts/cranes up following the column into the sky, chunks tumbling past
              lens (foreground chunks with motion blur feel).
S10 1100-1245 Then it starts raining blubber[1100-1126]: crowd POV looking up, chunks falling toward camera, umbrella
              pops open on a lady (comic), splats on the sand. Chunks land two football fields away[1147-1189]: aerial
              tracking shot following one big chunk over the dunes inland; right in the parking lot[1209-1228]: chunk
              slams onto the lot asphalt beside parked cars (kick, debris).
S11 1245-1280 Everybody runs[1245-1259]: low wide, crowd sprinting toward camera with cartoon panic, chunks thudding.
S12 1280-1375 And the seagulls?[1281-1288]: empty sky over the beach, camera pans hopefully. Gone[1314]: a single
              feather drifts down. The bang scared them off[1336-1358]: telephoto: flock fleeing far out over the sea.
S13 1375-1440 Most of the whale is still lying on the beach[1377-1421]: wide, settling smoke, crater whale mostly intact,
              workers with shovels staring at it, one drops his shovel.
S14 1440-1495 Thornton said it went exactly right[1442-1477]: Thornton covered in blubber bits, hard hat askew, big
              grin + thumbs up to the camera (overshoot pose), a chunk plops onto his hat at 1477.
S15 1495-1625 Fifty years later[1496-1511]: time-skip transition (fast whip + light change to golden) to the 2020 PARK.
              the town named a park after it[1527-1562]: crane over the park; Exploding Whale Memorial Park[1575]:
              push-in to the plaque boulder with the bronze whale relief, families taking selfies.
S16 1625-1850 But the best part?[1628-1641]: back to 1970 parking lot, the shiny new red car with its ribbon bow, slow
              push. One chunk landed on a brand-new car[1659-1699]: slow-mo big chunk falling into frame and smashing
              the roof (kick at 1682, glass sparkle, car bounces, ribbon flops). Its owner[1720-1728]: owner runs in,
              freezes in shock. had bought it days earlier, in a promotion called[1735-1788]: flashback to DEALERSHIP —
              balloons, inflatable whale mascot, salesman hands owner the keys, owner proud. Get a Whale of a
              Deal[1818-1835]: punch-in on the giant inflatable whale mascot winking/bobbing; the caption carries the
              words (yellow).
S17 1850-1899 And this is what happens when[1852-1880]: fast whip from the dealership mascot (whale-to-whale match cut)
              back to the BEACH; the camera decelerates and lands EXACTLY on the S1 frame-0 pose with matching velocity.
              The dealership whale mascot and the real whale occupy the same screen area across the whip (match cut).

## Hero (hero.ts) subject per shot: whale/crates(S1) whale(S2-3) whale head + noses(S4) trucks(S4b) Thornton(S5) boss
(S5b) chalkboard(S6) gulls(S6b) veteran(S7) crates(S7b) sticks(S7c) camera/reporter(S8) plunger/whale/hand(S8 countdown)
blast core(S9) falling chunks(S10) lot chunk(S10c) crowd(S11) sky/feather/flock(S12) crater whale(S13) Thornton(S14)
plaque(S15) car roof(S16) owner(S16b) mascot(S16c) whale(S17).

## AUDIO (after events.json exists)
Like short-project audio v2/v3 (read short-project/audio/build_v2.py, tail_v3.py, sfx2.py, music.py; the aitrends kit
sfx at C:/Users/zian_/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/rpm/3f76886d/70c96869/plugin_01E8umMyLhAakpYWTwpq19BH/skills/make-2d-video/kit/audio/sfx.py).
Music: playful 70s-flavoured comedy march/funk (bouncy bass, brass stabs via synthesis), drops out on BOOM (1002) for
a huge layered explosion (sub thump + crack + debris rumble + sand hiss, 3-4 s tail), comes back on "raining blubber"
with a sillier variation; music hit on "exactly right", warm swell on the 2020 park, cheesy dealership jingle under
"Get a Whale of a Deal". Ambience: surf + wind + gulls (gulls absent after the blast until the park), crowd murmur.
SFX at every event: whale thump, sand splash, truck engines, chalk scrapes, crate stacks, plunger squeak, tick-tock
tension under the countdown, chunk whistles + wet splats (lots, varied, panned by screen x), car crunch + glass, car
alarm-free (1970), feather swish, whip whooshes, balloon squeaks. Voice clear (duck 8-10 dB). -14 LUFS, TP <= -1.
LOOP: total exactly 63.333 s; the audio of the last 0.5 s must flow into the first 0.5 s (ambience/music levels and
phase continuous: render music as a loop whose bar grid wraps at 1900 f, crossfade the ambience tail into the head).
Voice ends at ~62.9 s "when" and resumes at 0.1 s "Oregon" — natural.

## Verification
`node scripts/stills.mjs out/qa/<tag>_ <frames> 0.5` from PROJECT. Look at your stills yourself before reporting;
iterate until they're good. `npx tsc --noEmit -p .` must pass. Never run the full render. Report what changed,
frames checked, known issues. Opus reviews stills and sends fixes.
Representative frames: 0, 60, 90, 120, 160, 200, 230, 270, 320, 370, 430, 465, 500, 540, 590, 630, 680, 715, 745,
785, 815, 860, 910, 945, 970, 990, 1004, 1030, 1070, 1110, 1150, 1200, 1225, 1255, 1300, 1320, 1350, 1400, 1465,
1480, 1520, 1590, 1640, 1690, 1725, 1760, 1800, 1830, 1870, 1899.
