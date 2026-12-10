// Scorch cast: lit flat sprites in the 3D world (template cast.ts pool/actor/fx machinery) + the story's stage().
// Everything is a pure function of (shot id, frame).
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, KID, MARTIN, REPORTER, BARBER, CUSTOMER, WORKER, DEV, ARCHITECT, SUNBATHER, londoner,
  fxBurst, fxSplash, fxPuff, fxContact, fxShadow, fxRing, fxSoft, fxSmokePuff, fxShimmer, fxSmell, fxEgg, fxFlame, fxShell, fxSpark, fxStreak, fxScorch, fxGlowDisc,
} from "./toon";
import { FPS, D0, V3, SHOTS, Env, CAR_X, CAR_Z, PAN, SHOP, KID_X, KID_WALL_Z, SPOT, VEGAS_X, ARCH, CROWD_Z, martin3X, clamp01, smooth, lerp, towerFaceZ } from "./story";
import { LIGHTS } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; addm: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.addm = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean, add = false, hdr = 1) { this.mesh.material = add ? this.addm : soft ? this.soft : this.mat; this.addm.color.setScalar(hdr); this.mat.color.setScalar(hdr); this.soft.color.setScalar(hdr); }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.addm.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean; add?: boolean; hdr?: number };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const SWAPS: Record<number, number[]> = {};
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};


// ---------------- stage ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };
const BS = { side: false, mirror: false };
/** a front-view character card */
const who = (cam: CamInfo, out: Stage, i: number, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, scale = 1, shadow = true) => {
  out.places.push(person(cam, { i, o, okey }, x, y, z, BS, { ...fo, blink: fo.blink ?? false }, {}, scale));
  if (shadow) blob(out, x, D0 + (y > 0.3 ? 0 : y), z, scale);
};
const soft = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, more: Partial<FxPlace> = {}) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, soft: true, ...more });
const sparkAt = (out: Stage, f: number, f0: number, dur: number, x: number, y: number, z: number, s: number) => {
  if (f < f0 || f >= f0 + dur) return;
  const u = q((f - f0) / dur, 14);
  out.fx.push({ key: `spark${u}`, cw: 300, ch: 300, draw: (p) => fxSpark(p, u), x, y, z, w: s, h: s, hdr: 2.2 });
};
const puffAt = (out: Stage, f: number, f0: number, x: number, y: number, z: number, s: number) => {
  if (f < f0 || f >= f0 + 14) return;
  const u = q((f - f0) / 14, 14);
  soft(out, `puff${u}`, 300, 300, (p) => fxPuff(p, u), x, y, z, s, s);
};
/** rising smoke wisps: n puffs, looping every `period` frames */
const smokeCol = (out: Stage, f: number, n: number, x: number, y: number, z: number, rise: number, size: number, period = 60, col = "#8f8d96", seed = 1) => {
  for (let k = 0; k < n; k++) {
    const u = ((f / period) + k / n) % 1, a = 1 - u;
    const key = `smk${seed}${k % 3}${col}`;
    soft(out, key, 256, 256, (p) => fxSmokePuff(p, seed * 10 + (k % 3), col), x + 0.35 * Math.sin(u * 7 + k * 2), y + rise * u, z + 0.25 * Math.cos(u * 5 + k), size * (0.5 + u), size * (0.5 + u),
      { hdr: 0.5 + 0.5 * a });
  }
};

export const stage = (id: number, f: number, env: Env, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  LNAME = SHOTS[id - 1].light;
  findSun(cam, SUN);
  const L = (i: number) => lidAt(f / FPS, i);
  const wave = (i: number, sp = 0.3) => q(Math.sin(f * sp + i * 1.3), 30);
  // ---- car smoke + heat shimmer while the beam burns ----
  if (id <= 13 && env.beam > 0.3) {
    if (env.melt > 0.05) smokeCol(out, f, 3, env.carX + 0.4, 1.0, CAR_Z, 2.2, 1.5, 70, "#8f8d96", 1);
    for (let k = 0; k < 3; k++) {
      const u = ((f / 50) + k / 3) % 1, t0 = q(u, 12);
      soft(out, `shim${t0}`, 300, 400, (p) => fxShimmer(p, t0), env.stripX + (k - 1) * 3.5, 1.5 + 0.5 * u, -3.3 + (k % 2) * 0.8, 1.6, 2.2, { hdr: env.beam * 0.9 });
    }
  }
  // ---- Martin & friends ----
  if ((id === 1 && f < 34) || (id === 4 && f < 425)) {
    const mx = CAR_X + 1.05, mz = CAR_Z + 1.0;
    out.fx.push({ key: "mglow", cw: 256, ch: 256, draw: fxGlowDisc, x: mx, y: 0.85, z: mz - 0.35, w: 1.3, h: 1.3, soft: true, add: true, hdr: 1.3 });
    smokeCol(out, f, 3, mx, 1.05, mz, 1.1, 0.6, 50, "#a29fa8", 6);
  }
  if (id === 1 && f >= 60) who(cam, out, 90, MARTIN, "mar", 11.5, 0, -4.8, { mode: "stand", expr: "shock", blink: L(1) });
  if (id === 2) {
    if (f >= 152) who(cam, out, 1, MARTIN, "mar", 3.1, 0, -0.9, { mode: "stand", expr: f < 172 ? "smile_closed" : "grin", look: f > 188 ? 1 : 0, hold: f >= 166 && f < 192 ? { k: "tie" } : undefined, blink: L(1) });
    if (f >= 240) {
      const sx = [-2.5, 5.5, 12];
      sx.slice(0, 2).forEach((x, i) => {
        const y = 95.0, z = towerFaceZ(x, y) - 1.6;
        who(cam, out, 20 + i, WORKER(i), `wk${i}`, x, y, z, { mode: "stand", expr: "grin", wave: i === 0 ? wave(i, 0.35) : undefined, holdL: i === 1 ? undefined : undefined, blink: L(20 + i) }, 1.15, false);
      });
    }
  }
  if (id === 3) {
    const x = martin3X(f), walking = f < 312, ph = q((((f - 280) * 0.045) % 1 + 1) % 1, 60);
    const shock = f >= 339;
    who(cam, out, 1, MARTIN, "mar", x, 0, -5.6, { mode: walking ? "stroll" : "stand", phase: walking ? ph : 0, expr: shock ? "shock" : walking ? "smile_closed" : "neutral",
      hold: { k: "coffee" }, headTilt: !walking && !shock ? q(-5 + 2 * Math.sin(f * 0.5), 6) : 0, lookY: 0, blink: shock ? false : L(1) });
    if (f >= 312 && f < 341) {
      const u = q(((f - 312) / 29) % 1, 12);
      soft(out, `smell${u}`, 300, 300, (p) => fxSmell(p, u), x - 0.25, 1.75, -5.6, 0.7, 0.7);
    }
  }
  if (id === 4 && f >= 474) who(cam, out, 1, MARTIN, "mar", CAR_X + 2.1, 0, -5.0, { mode: "stand", expr: "pained", hold: { k: "coffee" }, blink: L(1), headTilt: q(4 * Math.sin(f * 0.2), 6) });
  if (id === 5) {
    const sk = f < 600 ? "neutral" : "shock";
    who(cam, out, 31, BARBER, "bar", SHOP.x - 1.25, 0, SHOP.z - 0.7, { mode: "stand", expr: f < 600 ? "smile" : sk, look: f < 560 ? -1 : f < 575 ? 0 : 1, hold: { k: "scissors", t: q(0.5 + 0.5 * Math.sin(f * 0.7), 6) }, blink: f < 600 ? lidAt(f / FPS, 31) : false });
    who(cam, out, 32, CUSTOMER, "cus", SHOP.x + 1.35, 0.42, SHOP.z - 0.7, { mode: "sit", expr: f < 600 ? "neutral" : "shock", look: f < 560 ? 1 : -1, blink: f < 600 ? lidAt(f / FPS, 32) : false }, 1);
  }
  if (id === 6 || id === 7) {
    const rx = id === 7 ? 10.35 : f < 704 ? (f < 650 ? Math.min(15.5, 15.5 - 4.7 * clamp01((f - 630) / 20)) : 10.5) : 12.3;
    const rz = id === 7 ? -5.4 : f < 704 ? -5.4 : -6.3;
    const walk = id === 6 && f < 650;
    let fo: FrontOpts;
    if (id === 7) fo = { mode: "stand", expr: "neutral", lookY: -1, headTilt: -5, blink: L(41) };
    else if (f < 650) fo = { mode: "stroll", phase: q(((f - 630) * 0.05) % 1, 60), expr: "grin", holdL: { k: "pan", t: 0 }, blink: L(41) };
    else if (f < 704) fo = { mode: "stand", expr: "grin", hold: { k: "egg", t: f < 650 ? 0.2 : q(0.4 + 0.6 * clamp01((f - 650) / 14), 14) }, holdL: { k: "pan", t: f >= 677 ? 1 : 0 }, blink: L(41) };
    else fo = { mode: "stand", expr: "grin", hold: f >= 745 ? { k: "thumbs" } : undefined, blink: L(41) };
    void walk;
    who(cam, out, 41, REPORTER, "rep", rx, 0, rz, fo);
    if (id === 6 && f >= 650 && f < 664) {
      const u = q((f - 650) / 14, 14);
      out.fx.push({ key: `shell${u}`, cw: 400, ch: 400, draw: (p) => fxShell(p, u), x: 10.62, y: 1.08, z: -5.15, w: 1.6, h: 1.6 });
    }
    if (id === 7) who(cam, out, 1, MARTIN, "mar", 8.95, 0, -5.2, { mode: "stand", expr: "neutral", lookY: -1, headTilt: -6, blink: L(1) });
  }
  // barber carpet effects (shots 5+)
  if (env.spill > 0 && id <= 13) {
    if (env.scorch > 0) { const u = q(env.scorch, 20); out.fx.push({ key: `scorch${u}`, cw: 400, ch: 400, draw: (p) => fxScorch(p, u), x: SHOP.x, y: 0.045, z: SHOP.z - 0.6, w: 2.2 * (0.4 + 0.6 * u), h: 2.2 * (0.4 + 0.6 * u), flat: true, soft: true }); }
    if (id === 5 && f >= 562) smokeCol(out, f, 4, SHOP.x, 0.15, SHOP.z - 0.6, 1.6, 0.8, 50, "#9a979f", 2);
    if (env.flame > 0) { const u = q(env.flame, 14); out.fx.push({ key: `flame${u}`, cw: 300, ch: 400, draw: (p) => fxFlame(p, u), x: SHOP.x, y: 0.4, z: SHOP.z - 0.7, w: 1.5, h: 2.0, hdr: 1.6 }); }
  }
  // egg on the pan (flat card on the pavement)
  if (env.panOn) {
    const fr = q(env.fried, 20), bub = q((f * 0.05) % 1, 12);
    out.fx.push({ key: `egg${fr}|${fr > 0.2 ? bub : 0}`, cw: 400, ch: 400, draw: (p) => fxEgg(p, fr, bub), x: PAN[0], y: 0.085, z: PAN[2], w: 0.46, h: 0.46, flat: true });
    if (env.fried > 0.05 && id <= 8) smokeCol(out, f, 3, PAN[0], 0.25, PAN[2], 1.0, 0.5, 40, "#e8e4e8", 3);
  }
  if (id === 8) {
    sparkAt(out, f, 936, 14, -33.5, 9.2, -4.2, 2.4);
    sparkAt(out, f, 982, 14, -3, 27, towerFaceZ(-3, 27) + 0.4, 3.0);
    if (f >= 963 && f < 1006) {
      const k = f - 963, x = -9 + k * 0.45, y = 17 + k * 0.3;
      out.fx.push({ key: "streak", cw: 400, ch: 100, draw: fxStreak, x, y, z: towerFaceZ(x, y) + 0.5, w: 9, h: 2.2, rot: 0.5, soft: true, add: true, hdr: 2.2 });
    }
  }
  if (id === 9) {
    const t = q(0.5 + 0.5 * Math.sin(f * 0.11), 8);
    who(cam, out, 51, KID, "kid", KID_X, 0, KID_WALL_Z + 4.8, { mode: "stand", expr: "grin", hold: { k: "mirror", t }, blink: L(51) }, 1.1);
    const sp = spotAt(f);
    const gl = 1.5 + 0.2 * Math.sin(f * 0.7);
    out.fx.push({ key: "spot", cw: 256, ch: 256, draw: fxGlowDisc, x: sp[0], y: sp[1], z: KID_WALL_Z + 0.06, w: gl * 1.5, h: gl * 1.5, soft: true, add: true, hdr: 4.5 });
  }
  if (id === 9 && f >= 1052 && f < 1072) sparkAt(out, f, 1052, 20, KID_X + 0.5, 1.9, KID_WALL_Z + 4.6, 0.4);
  if (id === 10) crowd(cam, out, f);
  if (id === 12) {
    for (let i = 0; i < 10; i++) {
      const row = i % 2, x = 12.2 + (i >> 1) * 0.85 + row * 0.45, z = CROWD_Z - row * 0.9, o = londoner(i + 1);
      const ph = i === 2 || i === 6, hop = Math.max(0, Math.sin(f * 0.5 + i)) * 0.07 * (f > 1376 ? 1 : 0);
      who(cam, out, 60 + i, o, `lo${(i + 1)}`, x, hop, z, { mode: "stand", expr: i % 3 === 0 ? "laugh" : "grin", lookY: -1, hold: ph ? { k: "phone" } : i % 2 ? { k: "point" } : undefined, headTilt: -5, blink: L(60 + i) });
      if (ph) {
        const f0 = i === 2 ? 1388 : 1398;
        sparkAt(out, f, f0, 6, x + 0.3, 1.8, z + 0.1, 0.9);
      }
    }
  }
  if (id === 13) {
    const recv = f >= 1447;
    who(cam, out, 1, MARTIN, "mar", -1.9, 0, -5.4, { mode: "stand", expr: recv ? "relief_open" : "smile_closed", hold: recv ? { k: "cash" } : undefined, blink: L(1) });
    who(cam, out, 71, DEV(0), "dv0", -0.75, 0, -5.5, { mode: "stand", expr: "smile_closed", holdL: recv ? undefined : { k: "cash" }, blink: L(71) });
    who(cam, out, 72, DEV(1), "dv1", 0.4, 0, -5.4, { mode: "stand", expr: "smile", blink: L(72) });
    if (f >= 1490) for (let k = 0; k < 3; k++) for (const x of [-14, 0, 14]) puffAt(out, f, [1494, 1517, 1539][k], x, 42 + k * 12, towerFaceZ(x, 46 + k * 12) + 2.0, 6);
  }
  if (id === 14) {
    const g = f >= 1608 && f < 1630;
    const nerv = f >= 1630;
    who(cam, out, 81, ARCHITECT, "arc", ARCH[0], 0, ARCH[2], { mode: "stand", expr: nerv ? "nervous" : g ? "grin" : "smile_closed", look: nerv ? (Math.floor(f / 6) % 2 ? 1 : -1) : 0,
      hold: { k: "model" }, blink: L(81) });
  }
  if (id === 15) vegas(cam, out, f);
  return out;
};

export const spotAt = (f: number): [number, number] => {
  const k = f - 1006, a = f < 1045 ? 1 : 0.4;
  return [KID_X + 0.4 + 1.5 * a * Math.sin(k * 0.085), 3.3 + 1.0 * a * Math.sin(k * 0.13 + 1)];
};
/** hand position of crowd member i (for the beams) */
export const crowdMirror = (i: number): V3 => {
  const row = Math.floor(i / 12), col = i % 12;
  return [SPOT[0] - 7.1 + col * 1.3 + (row % 2) * 0.6, 0.8 * row + 0.8 + 1.85, 35.5 + row * 2.2];
};
const crowd = (cam: CamInfo, out: Stage, f: number) => {
  for (let i = 0; i < 60; i++) {
    const row = Math.floor(i / 12), col = i % 12, p = crowdMirror(i);
    const t = q(0.5 + 0.5 * Math.sin(f * 0.15 + i * 0.9), 4);
    who(cam, out, 100 + i, londoner(i), `lo${i % 8}`, p[0] + 0.1, 0.8 * row + 0.8, p[2], { mode: "stand", expr: i % 4 === 0 ? "laugh" : "grin", hold: { k: "mirror", t }, blink: false }, 0.95, false);
    void col;
  }
};
const vegas = (cam: CamInfo, out: Stage, f: number) => {
  const X = VEGAS_X, lx = X + 4.1, lz = 5.4;
  if (f >= 1745 && f < 1783) {
    const smoking = f >= 1756, fr = smoking ? q(smooth((f - 1756) / 22), 10) : 0, shock = f >= 1766;
    who(cam, out, 91, SUNBATHER, "sun", lx, 0.42, lz, { mode: "sit", expr: shock ? "shock" : "smile", shades: !shock, frizz: fr, blink: shock ? false : lidAt(f / FPS, 91) });
    if (smoking) smokeCol(out, f, 4, lx, 1.35, lz + 0.05, 1.3, 0.6, 36, "#a9a6ae", 5);
  } else if (f >= 1783 && f < 1796) {
    const u = (f - 1783) / 13, x = lerp(lx, X + 3.6, u), z = lerp(lz, 11, u), y = 0.42 + 2.2 * 4 * u * (1 - u);
    who(cam, out, 91, SUNBATHER, "sun", x, y, z, { mode: "fall", expr: "shock", frizz: 1, blink: false }, 1, false);
    smokeCol(out, f, 3, x, y + 1.5, z, 0.8, 0.5, 20, "#a9a6ae", 5);
  }
  if (f >= 1796) {
    const u = (f - 1796) / 18;
    const k = q(Math.min(0.999, u), 30);
    out.fx.push({ key: `splash${k}`, cw: 800, ch: 800, draw: (p) => fxSplash(p, k), x: X + 3.6, y: 4.2, z: 11, w: 11, h: 11, soft: false });
    for (let r = 0; r < 2; r++) { const rk = q(Math.min(0.99, u * 1.2 + r * 0.1), 30); out.fx.push({ key: `ring${rk}`, cw: 600, ch: 600, draw: (p) => fxRing(p, rk), x: X + 3.6, y: 0.07, z: 11, w: 7, h: 7, flat: true }); }
  } else if (f >= 1660) {
    const u = q(((f / 70) % 1), 20);
    out.fx.push({ key: `ring${u}`, cw: 600, ch: 600, draw: (p) => fxRing(p, u), x: X - 1.5, y: 0.07, z: 11, w: 3.5, h: 3.5, flat: true });
  }
};
export { FPS };
