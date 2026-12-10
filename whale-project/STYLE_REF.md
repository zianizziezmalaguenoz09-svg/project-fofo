# STYLE_REF: the target look (from the user's reference video)

Reference: `C:/Users/zian_/Downloads/Why Are Train Wheels Conical？ [0wWMJd1muwg].webm`. It is 1080x1920, 30 fps, 78 s, a stickman story short in a stylised 3D world.
Frame sheets are in `out/ref/`: sec_01/02 are 1 fps sheets, mo_* are 6 fps motion strips, and full_a/full_b are full-res picks.
The user said: "That's how I want my 3D stuff ... the lighting like that ... the camera also like that."
This guide merges that reference with what already works in our film. Where the two conflict, the reference wins.

## 1. Overall read
The world looks like a polished stylised 3D animated film or a high-end stylised game environment. It has real modelled forms, PBR-ish materials, dense detail, filmic light and heavy camera motion.
The characters are simple 2D stickman cards that sit in that rich world. The contrast between simple characters and a rich world is the style.

## 2. 3D assets and materials
- **Hard-surface props** are real modelled objects, with no primitive-only shapes:
  - Chunky bevelled edges everywhere, so every edge catches a highlight.
  - Layered parts: rims, hubs, spokes, rivets, gold trim lines, domes, bells, pipes.
  - Saturated painted colours: teal, red, navy and mustard, with thin gold or brass pinstripes.
- **Metal** is polished and reflective, with bright specular streaks and sun glints on rims and edges. It reflects the sky, so there is a cool top and a warm bottom.
- **Wood** has visible grain, plank gaps, worn rounded edges and individual boards at slight angles. The boards are warm brown, lit gold on top.
- **Ground** is never flat colour:
  - Gravel and pebbles are scattered as individual 3D stones, each with its own shadow. They are denser near the camera.
  - There are dirt patches, ballast, ties, small debris and tufts of grass.
  - Clusters of flowers (red, yellow, white and blue dots on green stems) grow along edges and in the foreground.
- **Landscape depth:**
  - Hills are covered in hundreds of small tree clumps.
  - Crop or vineyard rows run in stripes across the slopes.
  - Distant mountains fade with haze.
  - Telegraph poles and wires, water towers, a depot with signs, crates, barrels and sacks fill the scene.
- **Smoke and steam** is soft, volumetric and billowing. It is lit warm on the sun side and greyed in the shade, and it fades out at the edges. There are no hard balls.
- **Sparks** are emissive streak particles with bloom.
- **Density:** every frame has foreground, midground and background layers. Foreground elements (flowers, gravel, props) sit close to the lens and are blurred.

## 3. Lighting
- **Golden-hour key light:** a low sun, warm orange-gold (about #FFB36B), giving long raking shadows across planks and gravel. Raking light is what makes the textures read.
- **Cool fill:** shadows are blue-violet (about #5A5A9A to #6B6FB0), never grey or black. The warm/cool contrast is strong.
- **Rim and back light:** the sun often comes from behind or the side, so edges glow and metal rims get hot specular highlights. There is a strong highlight line on edges.
- **Sky:**
  - Bright saturated blue with soft fluffy cumulus for day shots.
  - Lavender-pink-peach gradient for sunset shots.
  - The sky colour tints the shadows and reflections.
- **Atmosphere:** strong aerial perspective. Distant hills are desaturated, lighter and bluer, and there is warm haze near the horizon and a soft sun glow.
- **Post:**
  - Filmic tone mapping (ACES-like).
  - Bloom on highlights and sparks, and lens glints or flares on chrome.
  - A gentle vignette.
  - Rich saturation but soft highlights.
- **Characters** get the same warm key and cool shadow tint as the world, plus a soft contact shadow on the ground.

## 4. Camera (the biggest difference from our current film)
- **Always moving.** No locked-off shots. Even dialogue shots slowly push in, arc or drift sideways, at about 2-5% of frame per second, with parallax.
- **Low, ground-level camera.** It is often 10-40 cm off the ground, skimming over gravel and flowers that rush past in the foreground.
- **Heavy motion blur:**
  - Strong directional blur on fast moves, whip pans and passing foreground.
  - The foreground ground streaks.
  - The subject is relatively sharp because the camera tracks it.
- **Tracking shots:** the camera travels at the subject's speed alongside it (a train or a running character), so the background streams with parallax.
- **Extreme close-ups:** macro shots where a single object (a wheel rim) fills the frame, with very shallow depth of field and strong bokeh.
- **Top-down and high drone shots** that follow the action along a path. Rails converge in perspective.
- **Fast push-ins and pull-backs** on story beats, with snappy ease-in/ease-out.
- **Whip pans and blur-cuts** used as transitions between shots.
- **Dutch tilts** of 5-15 degrees in action and chaos moments.
- **Lens and depth of field:**
  - Wide lens (about 24-28 mm) close to the subject for action, which exaggerates perspective.
  - Long lens for landscape compression.
  - Shallow depth of field almost always: a blurred foreground and a softly blurred background.
- **Cutting rhythm:** a new shot every 1-2 s, cut on the narration beats.

## 5. Characters (they match our v1 stickmen, so keep that structure)
- **Body:**
  - A round white head with a thick dark outline.
  - An egg or bean-shaped coloured torso, used as the outfit: uniform, vest, coat, with buttons, pockets, belts and lapels drawn on.
  - Thin stick legs ending in chunky dark boots.
  - Thin stick arms with small dark mitts or gloves.
- **Hats carry the identity:** a captain's cap with a badge, a cap with goggles, a bowler, a top hat. They are drawn with shading so they look solid.
- **Facial hair** is a grey scribble-textured beard or a moustache.
- **Faces:** simple, droopy-lidded or wide eyes, strong brows and small mouths. Subtle smug or deadpan expressions work best.
- **Shading:** the torso and hat get a soft cel or gradient shade that matches the world's light direction, plus a soft contact shadow.
- **Placement:** characters stand in the scene, often half-occluded by foreground props, and are always lit by the scene's warm or cool light.

## 6. Captions
White bold rounded sans with a soft dark shadow, centred mid-low, 1-3 words at a time.
Ours is similar: white with a dark outline and yellow keywords. Keep ours.

## 7. Applying this to "The Day It Rained Whale"
- **Lighting:**
  - Move the 1970 beach to late-afternoon golden hour: a low warm sun from the side or back, long shadows across the sand, violet shadows, a warm haze over the sea, and a glinting wet whale skin.
  - The explosion lighting is warm, and the 2020 park shot stays sunset pink.
- **Whale:** a wet, glossy, solid form with rim light along its back and a hot specular sheen. It must look heavy and opaque.
- **Beach ground:**
  - Rippled sand, individual pebbles and shells as 3D instances with shadows, and drift seaweed.
  - Dune grass tufts and wildflower patches in the foreground near the camera.
  - Wet reflective sand at the waterline.
- **Props:** dynamite crates with planks, nails and stencils; trucks and 70s cars with bevels, chrome and glass; detailed houses, trees and lamp posts; telegraph poles and wires along the road.
- **Camera:**
  - Re-stage every shot with constant motion and low ground cameras.
  - Add tracking shots on the walk and run, macro close-ups (the detonator plunger, the dynamite fuse, a blubber chunk hitting the car), a top-down shot of the beach, whip-pan transitions with motion blur, and dutch tilts during the blast and blubber rain.
  - Keep all word timings and the seamless loop: S17 still lands on camAt(1, f-1900).
- **Motion blur:** add real camera motion blur in post (a velocity or reprojection blur from the depth buffer plus the previous-frame camera matrix), with strength tied to camera speed. Add object motion blur for fast chunks if feasible.
- **Depth of field:** stronger, with foreground elements deliberately placed near the lens.

## 8. Must keep
Deterministic, frame-pure world; 1900 frames; the seamless loop; captions; audio sync; render in 190-frame chunks at concurrency 4 with stills at 10 s or less; the ink outline pass, made subtler on the 3D world so it doesn't fight the rich materials. Characters stay as v1 stickmen, upgraded.
