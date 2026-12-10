# WORLD_API (whale-project)

All world state is a pure function of the frame number (no hidden state). Code: `src/scorch/world.ts` (scene) and `src/scorch/props/*`.

## Sets (chosen from camera x by `placeAt(camX)`)
| Place | Origin | Light | Contents |
|---|---|---|---|
| beach | x<2000, whale at (0,0,0) lying along +x (head +x), sea at -z, dunes/town at +z | day | sand, ocean+foam, dunes+grass, driftwood log, 2 headlands (conifers, lighthouse), Florence houses, gulls |
| lot | z 212..282, x -75..75 (same scene as beach) | day | asphalt, bays, motel + diner, lamps, 9 70s cars, red hero car at (0,0,245) facing -z |
| woods | x=3000 | day | pines, mist, pond, decoys, log |
| dealer | x=4000 | day | bunting, balloons, mascot whale, glossy cars, spotlights |
| park | x=5000 | golden | grass, paths, trees, playground, tables, plaque boulder at (5000,0,8), perched gulls |

Beach object positions: crates (-2.4,y,3.1) | plunger (-10,y,70) | TV camera tripod (20,y,55) | chalkboard (-15,y,40) | trucks rest (-24,16),(-34,24),(-12,27) | crater centre (1.2, 5.6) r 6.2.
Camera y values are absolute; on the beach add `sandY(x,z)` (exported from `props/state.ts`).

## State functions (`props/state.ts`)
`whaleAt(f)` (mode intact/crater, crater from 1002 to 1860), `cratesAt(f)` (20 or 0), `fuseSpark(f)`, `plungerAt(f)` (0..1 push), `chalkAt(f)` (0..1 draw-on) + `chalkVisible`, `filmSpin(f)` + `filmVisible`, `truckAt(i,f)`, `carCrushAt(f)` / `carBounceAt(f)` (roof crush 0..1 with bounce, glass burst `GLASS_BURST_F=1682`), `winkAt(f)`, `mascotBob(f)`, `gullAt(i,f)` (16 gulls: circle/perch/takeoff/land/flee; flee far out to sea after `BLAST_F=1002`), `fleeing(f)`, `featherAt(f)`, `parkPose(i,f)` (peaceful park gulls). Loop-safe: everything resets to the frame-0 state from f>=1860.
Helpers: `placeAt`, `lightFor`, `sandY`, `groundY`, `craterDrop`.

## Explosion / chunks (`props/blast.ts`)
- `explosionAt(f)` -> `{t, flash, fireR, fireK, shockR, shockA, smokeTop, sandTop, active}`.
- 184 seeded chunks (`CHUNKS`, `CHUNK_N`). `chunkInfo(id,f)` / `chunkPos(id,f)` give pos/rot/scale/airborne/landed. Kinds: hero, big, crowd (land z 60-80), dune, lot (stream landing in lot at frames ~1140-1235), near, shard.
- `HERO_ID=0`: `heroChunkLot(f)`, `heroLandFrame()` (1218), `heroLandPos()` (-9, 238).
- `crowdRain()`, `lotStream()` return id lists.
- `carChunk(f)` / `CARCHUNK`: separate chunk falling from (-2.2,46,233) at 1640, lands on the red car roof at 1682.
- Splat and squash decals on impact are drawn by `BlastFx` (`props/blastfx.ts`), visible 1001..1859.

## Recommended cameras (pos -> look, fov; y above ground)
- Beach wide: (-70,45,-100)->(30,0,20) fov 58 | whale CU: (13,2,-5)->(5.5,1.7,0) fov 40
- Crates + plunger: (4,1.8,10)->(-2.4,1.3,3) fov 48 | plunger: (-9,1,64)->(-10,.7,70) fov 42
- Trucks: (-4,2.5,36)->(-24,1.8,18) fov 58 | chalkboard: (-10,1.8,50)->(-15,2,40) fov 42
- TV camera: (16.5,1.8,50.5)->(20,2.4,55) fov 36 | crowd zone: (0,1.7,70)->(0,40,36)
- Explosion: (20,2.5,52)->(0,12..50,0) fov 58..70
- Lot: (-8,4,205)->(-9,2,238) fov 50 | (62,12,195)->(0,1,245) | car crush: (6,2.4,235)->(0,1.1,245) fov 42
- Woods: (3000,1.7,-9)->(3001,1.4,12) | Dealer: (4000,2,-22)->(4002,7,44) | Park: (4970,18,-30)->(5000,2,15), plaque (5002,1.8,-4)->(5000,1.6,8)
(The temporary table is `DEBUG_CAMS` at the end of `story.ts`.)

## Notes for the story agent
- `World.update(id, f, cam, scene)` still depends on `camAt`/`envAt`/`eff` from story.ts and on `stage()` from cast.ts (guarded by input prop `world.cast !== false`; `stills.mjs ... nocast` disables it).
- story.ts is temporary: `TOTAL=1900`, `FLASH_AT=1000` (should be ~1000-1002), 3 light zones, `WHALE_TEMP` debug camera. Remove `WHALE_TEMP`/`debugCam` when rewriting.
- `src/scorch/words.json` is still the OLD London script copied from `voice/words.json`; the real whale words must be supplied.
- Short.tsx / cast.ts / toon.ts / captions.tsx were NOT edited. No text exists anywhere in the world geometry.
