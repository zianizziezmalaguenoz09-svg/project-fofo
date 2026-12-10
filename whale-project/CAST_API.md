# CAST_API — characters for "The Day It Rained Whale"

Files: `src/scorch/toon.ts` (drawing: outfits, faces, hands/props, fx drawings), `src/scorch/cast.ts` (pool/actors, roster, poses,
`placeCharacter`, default staging `stage()`), `src/scorch/captions.tsx`, `src/scorch/castgallery.ts` (review sheets only, not used by the film).
Cards are flat drawings billboarded to the camera (front view; side view for walk/run when `dir` is given). Every pose is a pure function of
frames, so `stage(id, f, env, cam)` is deterministic. Stage returns `{ places, fx }` exactly as before (world.ts code unchanged).

## What world.ts must call
```ts
import { Pool, Actor, Fx, stage } from "./cast";
const st = stage(id, f, env, { pos: cam.position, right });   // same as before; id/env are ignored (staging keys on f)
```
The old exports `spotAt`, `crowdMirror`, `workerDy`, `WORKER_X`, `WORKER_Z` are gone (London/Vegas); delete those imports/uses in world.ts.
cast.ts imports from `props/state.ts`: `groundY, TV_P, TRUCK_REST, NEWCAR_P, WOODS_X, DEAL_X, PARK_X, plungerY` (keep those names).

## Default staging (what `stage()` does today, all by frame; edit `SPOTS` / the frame ranges in `stage()` or call the API below yourself)
- f 0-244 and 1850-1899: NO characters (loop-safe: frame 1899 == frame 0).
- 172-232 worker0 walks along the whale; 245-1850 crowd of 36 on the dune ridge (z 61-76) appears 250-320 (scale-in), points, steps back 897-940,
  screams at 1002, looks up 1021-1108, flinches 1108-1140 (lady 14 pops her umbrella at 1114), gawks, RUNS from 1245 (toward -z, fanning), gone 1332+.
- 300-368 three onlookers (crowd40-42) pinch noses next to the whale head + stink lines + flies (propCard "stink"/"flies").
- 380+ workers 0-3 near the trucks; 740-835 workers 2,3 carry crates to the pile; 1375-1445 all stare at the crater, worker2 drops his shovel (1412-1420, shovel card on the ground).
- Thornton: 415-500 by the pickup (grin 440, confident 460); 500-740 at the chalkboard (point 550 / 609); 740-872 at the crates (back to camera 808+);
  872-1002 at the plunger (`plunge` 984); 1002-1440 shock/lookup/flinch/gawk; 1440-1500 `thornton_blubber` grin -> thumbs up 1459, blob plops on the hat 1477.
- Veteran 662-1332 at the crowd front: arms crossed, head shake 710, 20 sticks 770-808, face-palm 808-850, scream/lookup/flinch, runs from 1245.
- TV crew 800+: reporter talks 849-905 (mic), cameraman behind the camera; both react at 1002.
- Boss 470-530 sitting on a log in the woods (duck call in mouth, binoculars 494-514).
- Owner 1700-1736 runs in, screams, devastated at the parking lot; 1735-1850 dealership: salesman + owner, keys handed over 1764, owner proud.
- 2020 park 1496-1626: 12 visitors (selfies, waving, kids), golden shadow style from f 1500.
Positions to align with the set: `SPOTS` in cast.ts (veteran, Thornton spots, crew, boss log, owner, dealership, worker spots), `crowdSpot(i)`; park visitors are placed in an arc
around (PARK_X-1, z 5.5-12) — move them if the plaque boulder sits elsewhere.

## Placing a character yourself
```ts
const out = beginStage(f, "day" | "golden", cam);          // stage() does this for you
placeCharacter(cam, out, {
  id: "thornton", x, z, y?,          // y default = groundY(x, z); give y to sit on a log (0.44) or stand on the plunger mound
  pose: "thumbsup", t: f - 1459,     // t = frames since the pose started; -3..-1 = anticipation (switch to the pose 3 f early)
  expr?: "grin",                     // overrides the pose's expression
  dir?: [dx, dz],                    // run/walk heading -> front or side drawing (+ mirror) for this camera
  props?: { R?: Hold|null, L?: Hold|null },   // R = screen-right hand; null = empty hand
  blubber?: 0..1, sick?: 0..1, back?: true, flip?: true, scale?: 1,
  appear?: f0, vanish?: f1,          // eased scale-in with overshoot / eased scale-out (nothing drawn outside)
  mo?: { sx, sy, roll, dx, dy },     // extra card squash/lean/offset on top of the pose
  shadow?: false,
});
propCard(out, "dynamite" | "shovel" | "blubber" | "flies" | "stink", x, y, z, widthMetres, { rot, flat, seed, t, hdr });
```
Every character gets idle breathing (0.3 Hz), weight shift, blinks (4-frame, also hidden across pose changes) automatically. Poses add anticipation squash,
overshoot + settle (damped spring), hops and secondary motion. Walk/run use leg phase + waddle; run adds panic arm flail and big strides (side view `run`).

## Ids
thornton, thornton_blubber (pink-white blobs on shirt, hard hat and cheek), boss, veteran, reporter, cameraman, worker0-3, owner, salesman, lady (umbrella),
crowd0-47 (70s civilians: flares, wide collars, plaid, headscarves, long hair, afro, bun, flat caps, kids [crowd4,12,20,28,36,44 are kids, scale 0.66]),
visitor0-15 (2020 park: hoodies, caps, buns, kids [visitor3,8,13]). Default props: thornton clipboard (L), reporter mic (R), workers shovel (R), lady umbrella (R, closed).

## Poses (PoseName)  — t = frames since start
idle, talk, grin, confident (hand on hip), skeptical (arms crossed), headshake (28 f, eased, head slides + swaps bulge side), facepalm, pinch (nose-pinch + gag: green tint
ramps, other hand fans), shock, scream (hands on cheeks), run (panic cycle; pass `dir`), walk, thumbsup (arm drops 3 f, springs to ~1.12 and settles),
proud (chest out, chin up, hand to tie), devastated (slump 16 f, tears), lookup, gawk, umbrella (t<0 closed furled; t>=0 pops open with overshoot over 9 f),
selfie (phone raised at arm's length, back of phone shown), point, wave, cheer, plunge (both fists push down 14 f), flinch (hand shields face, crouch), binoculars,
sit (mode sit; give y), turnaway (back to camera: no face/tie).

## Expressions (Expr)
neutral stern grin laugh whistle nervous shock relief relief_open dazed pained smile smile_closed lick + new: confident, skeptical (one brow up), smug, proud, sad (tears),
gag, scream, awe, wince.

## Props (Hold kinds, set via `props` or by a pose; `{k, t?, r?}`; r = arm raise 0 hanging .. 1 in place, >1 overshoots)
clipboard, binos (+binos2 = other hand), duckcall, mic (with cable), keys (t = jingle phase 0..1), shovel (t 0 planted .. 1 carried/fallen), dynamite (bundle of 20 red sticks tied
with rope, fuses), phone, selfie, crate (+crate2 for the second hand), cross, umbrella (t = open amount 0..1.15), facepalm, pinch, cheeks, shield, fist, wave, hip, point, pointUp, thumbs, tie.
Binoculars on a chest strap are part of the BOSS outfit.

## Captions
Keyword list = PLAN.md. Multi-word tokens from words.json stay one caption; "Exploding Whale Memorial Park" wraps to two balanced lines (78 px), "November 1970"
stays one line. No caption on frames 1000-1003. Captions run to the last frame (no cut-off at the end).

## Review sheets
`out/qa/cast_roster.png, cast_crowd.png, cast_visitors.png, cast_poses.png, cast_extras.png` (2D sheets rendered with castgallery.ts through esbuild + headless Chrome;
rebuild: esbuild an entry that imports `src/scorch/castgallery`, open page, call `__gallery("roster"|"crowd"|"visitors"|"poses"|"extras")`).
