# UPGRADE v2 — "make it look amazing" (planner: Opus; builders: Sonnet agents)

User feedback on v1 (output/walkie-scorchie_final.mp4): wants more texture, shading and lighting, with the light
FOCUSED ON WHATEVER THE SCRIPT IS TALKING ABOUT; more post-processing; a more dynamic camera; motion on characters
and the environment; less "basic geometry" assets and more 3D stuff; ease-in/ease-out on characters and props; more
SFX, timed properly. Movement is a must.

ROOT = C:/Users/zian_/Downloads/claude-animated-shorts-e3b817b6afc6cd413466d43f11ba31209e034bbf
Project: ROOT/short-project (Remotion, composition "ScorchShort", 1080x1920, 30 fps, 1815 frames).
v1 backup: short-project/src_v1_backup (never edit). PLAN.md = the v1 plan (story beats, word frames, shot list).
THE STORY, VO, WORD TIMINGS, SHOT BOUNDARIES AND CAPTIONS DO NOT CHANGE. Every beat stays on its word frame.

## v1 problems seen in stills (fix these)
- The BEAM (the story's main subject) barely reads: no visible shafts in street shots, the hot strip is weak.
- Flat lighting: everything is lit evenly; nothing directs the eye to the subject.
- Car = boxy primitives; tower facade = crude streak texture; barber shop, pan, crane look like placeholders.
- Shot 6 (630-766): the egg/pan isn't visible at 690 (CU of reporter's torso instead).
- Static stretches: 1200-1260 nearly frozen; 210-223 hold; many shots are a locked camera with a tiny push.
- Street is empty: no traffic, pigeons, trees moving, flags, clouds drifting, people walking.
- Characters snap between poses (no anticipation / ease); props appear/disappear without easing.

## Work split (file ownership: an agent edits ONLY its files; read anything)
### Agent LOOK (Short.tsx, lights.ts, grade.ts, lensblur.ts, textures.ts, shade.ts, NEW src/scorch/fx/*.ts)
1. SUBJECT FOCUS LIGHT: per-shot "hero" key. Export `heroAt(f): {pos:V3, radius:number, boost:number}` in a NEW file
   src/scorch/hero.ts (frames->subject table using PLAN.md: mirror, tower, car, Martin, badge, panels, carpet, egg/pan,
   spoon, glass, kid spot, mirror crowd spot, strip, crowd, sunshade, architect, sunbather). Implement as a
   post effect (screen-space) "spotlight vignette": project hero.pos to screen, brighten +12-20% inside radius, darken
   outside by 25-40% with a soft elliptical falloff, plus a warm-tinted rim. Ease the hero point between subjects
   (never jump mid-shot; hard cuts can jump).
2. POST STACK (in order after existing ink+lens): bloom stronger on HDR highlights (beam, glints, sun) — intensity 0.9,
   threshold 0.9; GOD RAYS / light-shaft screen effect (radial blur from the sun/beam source when beam is on or sun
   visible); subtle CHROMATIC ABERRATION at the edges (0.6-1.2 px, spikes to 4 px for 3 frames on each KICK);
   VIGNETTE (0.35); FILM GRAIN on (0.03, animated); HEAT HAZE screen distortion (low-frequency UV wobble masked to
   the lower half / the beam region) when beam intensity > 0.3; LENS FLARE (ghost discs + streak) when the sun or a
   bright glint is in frame. Golden grade gets warmer bloom tint. Keep everything deterministic in frame.
3. TEXTURES (procedural canvases, higher detail): asphalt with cracks, patches, tar seams and oil stains; paving with
   grout, wear and gum spots; brick with mortar variation; tower glass with per-pane tint variation, reflected
   clouds + neighbouring buildings + sky gradient, mullion bevels; concrete with stains; car paint gets a reflection
   gradient (sky above, ground below) via a simple env map (CubeTexture from a painted sky canvas) so the car and
   glass look glossy; sand/stone deck in Vegas. Add normal/bump maps where cheap.
4. FLASH stays at 110. Captions unchanged.

### Agent ASSETS (objects.ts, world.ts, build.ts, NEW src/scorch/props/*.ts)
Replace placeholder geometry with richer 3D (still cartoon + ink-outlined, procedural three.js, no external files):
- CAR: LatheGeometry/ExtrudeGeometry body with rounded profile (shoulder line, curved bonnet and boot, wheel arches),
  separate glass greenhouse, chrome window trim and grille, round headlights with emissive lenses, tail lights,
  wheels with 5-spoke rims and tyre bevel, door seams, wing mirrors on stalks. Keep mirrorMelt / badgeSlide /
  panelWave parameters working (vertex displacement on the new body).
- TOWER: real curved glass skin from a parametric surface (concave + flared, per-floor slab edges visible as thin
  bands, vertical fins every 3 m), exposed top floors with columns, rebar stubs, a detailed lattice crane
  (repeated truss segments, counter-jib, hook + cable), orange netting with a waving vertex animation.
- STREET: lamp posts (curved arm, lantern), bollards, red phone box (no text), post box, bus stop, benches, trees
  in planters (procedural vegetation), parked cars (simplified variant of the hero car in other colours), traffic
  cones, manhole covers, kerb drains, road markings, shop awnings in different colours, hanging flower baskets.
- BARBER: shop interior (chairs, mirror, counter, shelves of bottles), striped awning, ROTATING barber pole.
- PAN + EGG: real frying pan (lathe dish + handle + rivets), 3D egg shell halves, fried egg as a displaced disc
  with a domed yolk.
- SPOON: lathe bowl with a proper handle, high-gloss env-mapped.
- MIRROR-CROWD: grandstand with steps and railings; hand mirrors as 3D discs on handles.
- VEGAS: hotel curved gold facade (same parametric surface), palms with segmented trunks + drooping fronds that sway,
  loungers with slats, parasols with fringes, pool with tiled edge + animated caustic water, inflatable ring.
- AMBIENT MOTION (pure function of frame): 2-4 traffic cars and a red double-decker-style bus (no text) driving
  through background of street shots, pigeons pecking/flying off, trees and flower baskets swaying, clouds drifting,
  awnings fluttering, crane slewing, flags on poles, steam/smoke wisps rising, background pedestrians walking with
  a bob (reuse cast cards), heat-shimmer cards over the strip, Vegas palms sway + water ripples + floating ring bob.
  Must not cross in front of a hero face or the subject in CU shots (keep them in the far background lanes).
- BEAM: make it read. Volumetric-looking shafts (several stacked additive cones/quads with a soft gradient texture
  and animated dust motes inside), a hot strip decal with a white-yellow core > 1.0 HDR and orange edges, scorch
  marks that accumulate on the road, smoke wisps from anything in the strip. Intensity still from envAt().beam.
- FIX shot 6: pan + egg must be clearly visible (pan in reporter's hands, then on the pavement in a CU).

### Agent MOTION (story.ts, cast.ts, captions.tsx untouched) — runs AFTER LOOK + ASSETS land
- CAMERA: keep every shot's subject and cut frame, but no locked shots. Add: continuous drift (every frame moves),
  low-amplitude handheld noise (sum of 3 sines, 0.05-0.15 deg, stronger in CUs), orbit/arc moves around subjects
  (15-40 deg over the shot), dolly + crane combos, a SPEED RAMP into each kick (ease-in 6 f, snap, ease-out 10 f),
  whip-pan transitions with motion blur feel (12-18 deg in 4 f) at 4-5 cuts, dutch-roll accents on punch words,
  rack focus between foreground and subject in 3+ shots. Every glide uses easeInOut (smootherstep); never linear.
  Shot 11 (1190-1360) must be a sweeping crane-orbit move, not static. 210-223 hold gone.
- CHARACTERS: ease-in/ease-out on every move (walks start/stop with accel/decel, anticipation squash before
  jumps/turns, overshoot + settle on reactions, 2-3 f anticipation before a head turn). Idle breathing (scale y
  1.0-1.015, 0.3 Hz), weight shifts, arm gestures on key words, blinks, secondary motion (tie, hair frizz, coat
  hem lag). Props enter with ease (scale 0->1.1->1.0 over 6 f) and leave with ease, never pop.
- Write out/events.json: [{f, kind, note}] for every visual sound-worthy event (cuts, whips, kicks, impacts, prop
  appears, footsteps, crane clank, pigeon flap, traffic pass with x direction, splash...). Audio uses it.

### Agent AUDIO (audio/*) — runs after MOTION
- Rebuild SFX from out/events.json + PLAN.md audio table, SAMPLE-ACCURATE to the frame (frame/30 s). Add the
  aitrends kit library as a second source: import from
  C:/Users/zian_/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/rpm/3f76886d/70c96869/plugin_01E8umMyLhAakpYWTwpq19BH/skills/make-2d-video/kit/audio/sfx.py
  (whoosh, swish, impact, riser, stinger, ding, shimmer, footstep, carpass, flash, murmur, city, wind, applause, pop,
  hit...). Layer: continuous city ambience bed in London (traffic, distant horns, pigeons), pool/lounge ambience in
  Vegas, beam hum bed scaling with beam intensity, whoosh on every whip/fast glide, risers into big reveals, impacts
  on kicks, foley on every character action (footsteps on each step frame, cloth rustle, pan clank, egg crack...),
  pass-bys panned with traffic direction. Stereo panning by screen x. Music kept but re-mixed. Voice always clear
  (duck 8-10 dB). Final -14 LUFS, TP <= -1 dBTP, exactly 60.5 s.

## Verification (each agent)
`node scripts/stills.mjs out/v2/<agent>_ <frames> 0.5` (bundles once, ~10-30 s per still). Look at the stills
yourself before reporting. Typecheck: `npx tsc --noEmit -p .` if a tsconfig exists. Never run the full render.
Report: what changed, frames checked, known issues. Opus reviews stills and decides.
Representative frames: 15, 60, 95, 150, 200, 260, 330, 390, 445, 500, 575, 605, 660, 700, 750, 790, 850, 920,
970, 1040, 1100, 1165, 1230, 1300, 1340, 1395, 1450, 1520, 1600, 1680, 1760, 1800.
