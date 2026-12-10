// "The Building That Cooked Breakfast": one three.js world (world.ts) posed per frame from story.ts. Post chain:
//   InkPass -> lens blur pre + main -> [bloom + NEUTRAL tone map + grade] (MSAA 4); crossfade layers via layersAt;
//   word-by-word captions are a React overlay above the canvas.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { TOTAL, FLASH_AT, SHOTS, KICKS, layersAt, dofAt, envAt, eff } from "./story";
import { heroAt } from "./hero";
import { SpotlightEffect, HazeCAEffect, GodRaysEffect, FlareEffect } from "./fx/post";
import { Captions } from "./captions";

export const SCORCH_FRAMES = TOTAL;
type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean; hero: boolean; rays: boolean; haze: boolean; flare: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: true, hero: true, rays: true, haze: true, flare: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });
// LOOK v2: stronger HDR bloom (was 0.5 / 1.0)
const BLOOM_I = 0.85, BLOOM_T = 1.05;
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: BLOOM_I, luminanceThreshold: BLOOM_T, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3(), tmpP = new THREE.Vector3();
const FACADE: [number, number, number] = [0, 62, -13]; // where the focused beam "comes from" (screen-space god-ray source)
/** project a world point: [u, v (0 = bottom), in front of the camera] */
const proj = (cam: THREE.PerspectiveCamera, p: THREE.Vector3): [number, number, boolean] => {
  const vz = p.clone().applyMatrix4(cam.matrixWorldInverse).z < 0;
  tmpP.copy(p).project(cam);
  return [tmpP.x * 0.5 + 0.5, tmpP.y * 0.5 + 0.5, vz];
};
const edgeFade = (u: number, v: number) => 1 - Math.min(1, Math.max(0, (Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) - 0.55) / 0.45));
const kickSpike = (f: number) => { let a = 0; for (const [f0] of KICKS) { const n = f - f0; if (n >= 0 && n < 3) a = Math.max(a, 1 - n / 3); } return a; };
const GLINTS: [number, number][] = [[936, 954], [982, 1000], [1926, 1936]]; // spoon + glass sparkles: lens flare at the hero point

const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.03, cellPx: 1.5 }),
    spot: new SpotlightEffect(), haze: new HazeCAEffect(), rays: new GodRaysEffect(), flare: new FlareEffect(),
  }), [camera, scene]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      <primitive object={fx.haze} dispose={null} />
      {on.rays ? <primitive object={fx.rays} dispose={null} /> : null}
      {on.flare ? <primitive object={fx.flare} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.hero ? <primitive object={fx.spot} dispose={null} /> : null}
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
      {on.grain ? <primitive object={fx.grain} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  fx.grain.seed = f;
  // ---- LOOK v2 per-frame post state (pure function of id + f) ----
  const res = 1; void res;
  const env = envAt(id, f), kick = kickSpike(f);
  const sunSprite = (world as unknown as { sunDisc: THREE.Sprite }).sunDisc;
  // subject spotlight
  const h = heroAt(f), hp = tmpP.set(h.pos[0], h.pos[1], h.pos[2]);
  const hd = Math.max(0.5, hp.distanceTo(cam.position)), [hu, hv, hin] = proj(cam, hp.clone());
  const hr = Math.min(1.1, Math.max(0.14, h.radius / (2 * Math.tan((cam.fov * Math.PI) / 360) * hd)));
  if (SHOTS[id - 1].light === "golden") fx.spot.setGlow(0.35, 0.16, 0.02); else fx.spot.setGlow(0, 0, 0);
  fx.spot.set(hu, hv, hr, hin ? edgeFade(hu, hv) * Math.min(1.3, h.boost) : 0);
  // heat haze + chromatic aberration (0.9 px edge, 4.1 px on kicks)
  fx.haze.set(eff(id, f)[1], env.beam > 0.3 ? 3.2 * Math.min(1, (env.beam - 0.3) / 0.4) : 0, 0.9 + 3.2 * kick);
  // god rays: from the sun when it is on screen, else from the tower facade while the beam burns
  let ru = 0.5, rv = 1.3, ri = 0, rt = 0.9, sunOn = false, su = 0.5, sv = 0.5;
  if (sunSprite.visible) {
    const [u, v, ok] = proj(cam, sunSprite.position.clone());
    if (ok) { ru = u; rv = v; ri = 0.55 * edgeFade(u, v) + 0.1; rt = 1.2; sunOn = Math.abs(u - 0.5) < 0.9 && Math.abs(v - 0.5) < 0.9; su = u; sv = v; }
  }
  if (!sunOn && env.beam > 0.05) {
    const [u, v, ok] = proj(cam, tmpP.set(...FACADE));
    if (ok) { ru = u; rv = v; ri = 0.45 * env.beam; rt = 0.8; } else { ru = 0.5; rv = 1.6; ri = 0.3 * env.beam; rt = 0.8; } // facade behind/above: shafts fall from the top edge
  }
  fx.rays.set(ru, rv, ri, rt);
  // lens flare: sun, and a glint at the hero point during the sparkle beats
  fx.flare.set(0, su, sv, sunOn && id !== 16 ? 1 : 0); // shot 16: the parasol canopies cover the sun (no ghost discs over them)
  const gl = GLINTS.some(([a, b]) => f >= a && f < b) && hin;
  fx.flare.set(1, hu, hv, gl ? 0.8 : 0);
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; alpha: number }> = ({ id, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const ScorchShort: React.FC = () => {
  const f = useCurrentFrame();
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      {!(f >= FLASH_AT && f < FLASH_AT + 4) && <Captions frame={f} />}
    </AbsoluteFill>
  );
};
