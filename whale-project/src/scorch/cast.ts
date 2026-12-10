// Scorch cast: lit flat sprites in the 3D world (template cast.ts pool/actor/fx machinery) + the story's stage().
// Everything is a pure function of (shot id, frame).
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, Hold, drawHold, blub, INK, SKINS,
  THORNTON, BOSS, VETERAN, REPORTER, CAMERAMAN, WORKER, CAR_OWNER, SALESMAN, LADY_UMBRELLA, crowdOutfit, visitorOutfit,
  fxPuff, fxContact, fxShadow, fxSmokePuff, fxSmell, fxSpark, fxGlowDisc, fxBurst,
} from "./toon";
import { groundY, TV_P, TRUCK_REST, NEWCAR_P, WOODS_X, DEAL_X, PARK_X, plungerY } from "./props/state";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
export const FPS = 30;
export type V3 = [number, number, number];
/** per-frame environment passed by world.ts (unused by the cast; kept for the stage() signature) */
export type Env = Record<string, any>;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const D0 = 0;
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
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; }  }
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
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number]; sx?: number; sy?: number;
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean; add?: boolean; hdr?: number };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
/** positive fractional part (so loop-tail frames at negative f stay periodic) */
const fract = (x: number) => x - Math.floor(x);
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
let CUR_F = 0;
// ---- character motion: everything is a card TRANSFORM (no redraws): squash/stretch about the feet, lean, sway ----
type Mo = { sx?: number; sy?: number; roll?: number; dx?: number; dy?: number };
const mm = (...l: (Mo | undefined)[]): Mo => {
  const o = { sx: 1, sy: 1, roll: 0, dx: 0, dy: 0 };
  for (const m of l) if (m) { o.sx *= m.sx ?? 1; o.sy *= m.sy ?? 1; o.roll += m.roll ?? 0; o.dx += m.dx ?? 0; o.dy += m.dy ?? 0; }
  return o;
};
/** idle life: breathing (y-scale 1.0-1.015 at 0.3 Hz, offset per character) + a slow weight shift (lean + sway) */
const idleMo = (i: number, f: number): Mo => {
  const t = f / FPS, ph = hh(i, 3) * 6.283, br = 0.0075 * (1 + Math.sin(6.283 * 0.3 * t + ph)), w = Math.sin(6.283 * 0.13 * t + ph * 1.7);
  return { sy: 1 + br, sx: 1 - 0.4 * br, roll: 0.014 * w, dx: 0.02 * Math.sin(6.283 * 0.13 * t + ph * 1.7 + 1.2) };
};
/** a reaction landing at f0: `ant` frames of anticipation squash / counter-move, then overshoot + settle (damped spring), optional hop of h metres */
const react = (f: number, f0: number, amp = 1, ant = 3, h = 0): Mo => {
  if (f < f0 - ant || f > f0 + 44) return {};
  if (f < f0) { const u = smooth((f - (f0 - ant) + 1) / ant); return { sy: 1 - 0.05 * amp * u, sx: 1 + 0.03 * amp * u, dy: -0.012 * amp * u, roll: -0.012 * amp * u }; }
  const t = f - f0, e = Math.exp(-t / 7), sp = e * (-0.05 * Math.cos(0.45 * t) + 0.12 * Math.sin(0.45 * t)) * amp;
  return { sy: 1 + sp, sx: 1 - 0.5 * sp, dy: h * Math.sin(Math.PI * clamp01(t / 9)) * (t < 9 ? 1 : 0), roll: 0.02 * amp * e * Math.sin(0.6 * t) };
};
/** a head/body turn towards dir (+1 right, -1 left) at f0: counter-lean 3 f before, lean through, settle */
const turn = (f: number, f0: number, dir: number, amp = 1): Mo => {
  if (f < f0 - 3 || f > f0 + 30) return {};
  if (f < f0) return { roll: -dir * 0.03 * amp * smooth((f - (f0 - 3) + 1) / 3), dx: -dir * 0.02 * amp * smooth((f - (f0 - 3) + 1) / 3) };
  const t = f - f0, e = Math.exp(-t / 6);
  return { roll: dir * 0.045 * amp * e * Math.cos(0.4 * t - 0.4), dx: dir * 0.03 * amp * e };
};
/** step out / walk-in emergence: scale-in with overshoot over 6 f (0.5 -> 1.06 -> 1) */
const emerge = (f: number, f0: number): Mo => {
  const u = clamp01((f - f0) / 6), s = u < 0.6 ? lerp(0.5, 1.06, smooth(u / 0.6)) : 1.06 - 0.06 * smooth((u - 0.6) / 0.4);
  return { sx: s, sy: s };
};
/** prop / effect entrance 0 -> 1.1 -> 1.0 over 6 f; optional eased exit over the 5 f before f1 */
const entS = (f: number, f0: number, f1 = Infinity) => {
  if (f < f0) return 0;
  const u = (f - f0) / 6;
  let s = u >= 1 ? 1 : u < 0.6 ? 1.1 * smooth(u / 0.6) : 1.1 - 0.1 * smooth((u - 0.6) / 0.4);
  if (f1 < Infinity) s *= 1 - smooth((f - (f1 - 5)) / 5);
  return s;
};
/** walking waddle: weight shifts side to side with the stride */
const waddle = (ph: number, a = 0.025): Mo => ({ roll: a * Math.sin(6.283 * ph), dx: 0.03 * Math.sin(6.283 * ph + 1.2) });
/** scale the last pushed effect card (entrances / exits); drops it while it is 0 */
const fxS = (out: Stage, s: number) => {
  const l = out.fx[out.fx.length - 1];
  if (s < 0.02) out.fx.pop(); else { l.w *= s; l.h *= s; }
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
    const u = fract((f / period) + k / n), a = 1 - u;
    const key = `smk${seed}${k % 3}${col}`;
    soft(out, key, 256, 256, (p) => fxSmokePuff(p, seed * 10 + (k % 3), col), x + 0.35 * Math.sin(u * 7 + k * 2), y + rise * u, z + 0.25 * Math.cos(u * 5 + k), size * (0.5 + u), size * (0.5 + u),
      { hdr: 0.5 + 0.5 * a });
  }
};


// =====================================================================================================================
// ROSTER: ids -> outfit, size, default props
// =====================================================================================================================
export type CharDef = { i: number; o: Outfit; okey: string; scale: number; defR?: Hold; defL?: Hold; expr?: Expr; blubber?: number };
const KIDSCALE = 0.66;
/** "thornton" | "thornton_blubber" | "boss" | "veteran" | "reporter" | "cameraman" | "worker0".."worker3" | "owner" | "salesman" | "lady" |
 *  "crowd0".."crowd59" | "visitor0".."visitor15" */
export const charDef = (id: string): CharDef => {
  const num = (p: string) => parseInt(id.slice(p.length), 10) || 0;
  const mk = (i: number, o: Outfit, extra: Partial<CharDef> = {}): CharDef => ({ i, o, okey: id, scale: o.build === "kid" ? KIDSCALE : 1, ...extra });
  if (id === "thornton") return mk(1, THORNTON, { defL: { k: "clipboard" } });
  if (id === "thornton_blubber") return mk(1, THORNTON, { okey: "thornton_b", blubber: 1 });
  if (id === "boss") return mk(2, BOSS);
  if (id === "veteran") return mk(3, VETERAN);
  if (id === "reporter") return mk(4, REPORTER, { defR: { k: "mic" } });
  if (id === "cameraman") return mk(5, CAMERAMAN);
  if (id.startsWith("worker")) { const n = num("worker"); return mk(6 + n, WORKER(n), { defR: { k: "shovel", t: 0 } }); }
  if (id === "owner") return mk(10, CAR_OWNER);
  if (id === "salesman") return mk(11, SALESMAN);
  if (id === "lady") return mk(12, LADY_UMBRELLA, { defR: { k: "umbrella", t: 0 } });
  if (id.startsWith("crowd")) { const n = num("crowd"); return mk(100 + n, crowdOutfit(n), { okey: `cr${n}` }); }
  if (id.startsWith("visitor")) { const n = num("visitor"); return mk(200 + n, visitorOutfit(n), { okey: `vi${n}` }); }
  throw new Error(`unknown character id ${id}`);
};
export const CHAR_IDS = ["thornton", "thornton_blubber", "boss", "veteran", "reporter", "cameraman", "worker0", "worker1", "worker2", "worker3", "owner", "salesman", "lady",
  ...Array.from({ length: 48 }, (_, n) => `crowd${n}`), ...Array.from({ length: 16 }, (_, n) => `visitor${n}`)];

// =====================================================================================================================
// POSES: pure functions of t (frames since the pose started; t in -3..-1 = anticipation, so switch to a pose 3 f early)
// =====================================================================================================================
export type PoseName = "idle" | "talk" | "grin" | "confident" | "skeptical" | "headshake" | "facepalm" | "pinch" | "shock" | "scream" | "run" | "walk" | "thumbsup"
  | "proud" | "devastated" | "lookup" | "gawk" | "umbrella" | "selfie" | "point" | "wave" | "cheer" | "plunge" | "flinch" | "binoculars" | "sit" | "turnaway";
type PoseOut = { expr?: Expr; fo?: Partial<FrontOpts>; R?: Hold | null; L?: Hold | null; mo?: Mo; loco?: "walk" | "run"; wide?: boolean };
type PoseCtx = { i: number; f: number };
/** damped spring 0 -> ~1.1 -> 1 (u = t / duration) */
const spring = (u: number) => (u <= 0 ? 0 : 1 - Math.exp(-5.5 * u) * Math.cos(8.5 * u));
const qn = (v: number, n: number) => Math.round(v * n) / n;
/** arm drops a little during the 3 anticipation frames, then springs up */
const rise = (t: number, dur: number) => qn(t < 0 ? -0.14 * smooth((t + 3) / 3) : spring(t / dur), 12);
const POSES: Record<PoseName, (t: number, c: PoseCtx) => PoseOut> = {
  idle: () => ({}),
  talk: (t, c) => ({ expr: Math.floor((t + c.i) / 4) % 2 ? "smile" : "grin", mo: { roll: 0.01 * Math.sin(t * 0.21), dx: 0.012 * Math.sin(t * 0.17) } }),
  grin: (t) => ({ expr: "grin", mo: react(t, 0, 0.7, 3) }),
  confident: (t) => ({ expr: "confident", R: { k: "hip", r: rise(t, 10) }, fo: { headTilt: qn(-3 * smooth(t / 8), 2) }, mo: mm({ sy: 1 + 0.02 * smooth(t / 8), roll: -0.01 * smooth(t / 8) }, react(t, 0, 0.5, 3)) }),
  skeptical: (t) => ({ expr: "skeptical", R: { k: "cross", r: rise(t, 9) }, L: { k: "cross", r: rise(t, 9) }, fo: { headTilt: qn(4 * smooth(t / 8), 2) }, mo: react(t, 0, 0.5, 3) }),
  headshake: (t) => {
    // 28 f: two eased shakes, amplitude rises then decays; the face slides + swaps its bulge side
    const u = clamp01(t / 28), amp = 15 * Math.sin(Math.PI * u) ** 0.8, dx = qn(amp * Math.sin((2 * Math.PI * t) / 12), 0.5);
    return { expr: "skeptical", R: { k: "cross" }, L: { k: "cross" }, fo: { headDx: qn(dx, 0.4), facing: (dx > 4 ? 1 : dx < -4 ? -1 : 0) as -1 | 0 | 1, headTilt: qn(dx * 0.3, 2) }, mo: { roll: 0.008 * Math.sin((2 * Math.PI * t) / 12) } };
  },
  facepalm: (t) => {
    const r = rise(t, 9), d = smooth(t / 10);
    return { expr: "pained", R: { k: "facepalm", r }, fo: { headTilt: qn(7 * d, 2), lookY: 1 }, mo: mm({ sy: 1 - 0.03 * d, dy: -0.01 * d, roll: 0.012 * d }, react(t, 3, 0.5, 0)) };
  },
  pinch: (t, c) => ({ expr: "gag", R: { k: "pinch", r: rise(t, 8) }, L: { k: "wave", r: qn(0.82 + 0.12 * Math.sin(t * 0.55 + c.i), 12) },
    fo: { sick: qn(smooth(t / 24) * 0.9, 10), headTilt: -5 }, mo: { roll: -0.03 + 0.012 * Math.sin(t * 0.4), dx: -0.02, sy: 1 - 0.015 * smooth(t / 10) } }),
  shock: (t) => ({ expr: "shock", wide: true, fo: { headTilt: qn(-3 * Math.exp(-t / 10), 2) }, mo: react(t, 0, 1.5, 3, 0.07) }),
  scream: (t, c) => { const r = rise(t, 7); return { expr: "scream", wide: true, R: { k: "cheeks", r }, L: { k: "cheeks", r }, mo: mm(react(t, 0, 1.6, 3, 0.08), { roll: 0.02 * Math.sin(c.f * 1.7), dx: 0.012 * Math.sin(c.f * 2.3) }) }; },
  run: (t, c) => {
    const ph = qn((((t / 15) % 1) + 1) % 1, 12);
    return { expr: c.i % 2 ? "scream" : "nervous", wide: true, loco: "run", fo: { mode: "march", lift: 92, phase: ph, flail: ph }, mo: mm(waddle(ph, 0.05), { dy: 0.05 * Math.abs(Math.sin(Math.PI * ph * 2)) }) };
  },
  walk: (t) => { const ph = qn((((t / 32) % 1) + 1) % 1, 16); return { loco: "walk", fo: { mode: "stroll", phase: ph }, mo: waddle(ph, 0.025) }; },
  thumbsup: (t) => ({ expr: "grin", R: { k: "thumbs", r: rise(t, 12) }, fo: { headTilt: qn(-3 * smooth(t / 10), 2) }, mo: react(t, 0, 0.8, 3, 0.03) }),
  proud: (t) => ({ expr: "proud", R: { k: "tie" }, fo: { lookY: -0.5, headTilt: qn(-3 * smooth(t / 10), 2) }, mo: mm({ sy: 1 + 0.025 * smooth(t / 12), roll: 0.006 }, react(t, 0, 0.5, 3)) }),
  devastated: (t) => {
    const s = smooth(t / 16);
    return { expr: "sad", fo: { headTilt: qn(10 * s, 2), lookY: 1 }, mo: { sy: 1 - 0.07 * s, sx: 1 + 0.03 * s, dy: -0.012 * s, roll: 0.015 * s * Math.sin(t * 0.2) } };
  },
  lookup: (t) => ({ expr: "awe", fo: { lookY: -1, headTilt: qn(-9 * smooth(t / 10), 2) }, mo: react(t, 0, 0.4, 2) }),
  gawk: (t, c) => ({ expr: c.i % 3 ? "awe" : "nervous", fo: { look: (c.i % 3) - 1 as number, lookY: -0.3 }, mo: react(t, 0, 0.5, 2) }),
  umbrella: (t) => {
    const open = t < 0 ? 0 : qn(spring(t / 9), 12);
    return { expr: t < 0 ? "neutral" : t < 16 ? "nervous" : "relief", R: { k: "umbrella", t: open, r: 1 }, mo: mm(react(t, 0, 0.8, 3, 0.04)) };
  },
  selfie: (t, c) => ({ expr: t > 8 ? "grin" : "smile", R: { k: "selfie", r: rise(t, 10) }, fo: { headTilt: qn(7 * smooth(t / 10), 2), look: 1 }, mo: { roll: 0.012 * Math.sin(c.f * 0.1 + c.i), dx: 0.01 * Math.sin(c.f * 0.07) } }),
  point: (t) => ({ expr: "smile", R: { k: "point", r: rise(t, 8) }, mo: react(t, 0, 0.4, 2) }),
  wave: (t, c) => ({ expr: "grin", R: { k: "wave", r: qn(0.84 + 0.14 * Math.sin(t * 0.6 + c.i), 12) }, mo: react(t, 0, 0.4, 2) }),
  cheer: (t, c) => ({ expr: "laugh", R: { k: "fist", r: qn(0.9 + 0.12 * Math.sin(t * 0.5 + c.i), 12) }, L: { k: "fist", r: qn(0.9 + 0.12 * Math.sin(t * 0.5 + c.i + 2), 12) }, mo: { dy: 0.05 * Math.max(0, Math.sin(t * 0.5 + c.i)) } }),
  plunge: (t) => ({ expr: "stern", R: { k: "fist", r: qn(1 - 0.55 * smooth(t / 14), 12) }, L: { k: "fist", r: qn(1 - 0.55 * smooth(t / 14), 12) }, fo: { lookY: 0.5 }, mo: { sy: 1 - 0.03 * smooth(t / 14), dy: -0.01 * smooth(t / 14) } }),
  flinch: (t) => { const s = smooth(t / 5); return { expr: "wince", wide: true, R: { k: "shield", r: rise(t, 6) }, fo: { headTilt: qn(6 * s, 2) }, mo: { sy: 1 - 0.08 * s, sx: 1 + 0.04 * s, dy: -0.015 * s, roll: 0.03 * s } }; },
  binoculars: (t) => ({ expr: "neutral", R: { k: "binos", r: rise(t, 9) }, L: { k: "binos2", r: rise(t, 9) }, mo: react(t, 0, 0.3, 2) }),
  sit: () => ({ fo: { mode: "sit" } }),
  turnaway: () => ({ fo: {} }),
};

// =====================================================================================================================
// placeCharacter: the one call the story / stage code needs
// =====================================================================================================================
export type CharSpec = {
  id: string; x: number; z: number;
  /** absolute y (metres); default = terrain height groundY(x, z). Use y for sitting on a log (~0.45) etc. */
  y?: number;
  scale?: number;
  pose?: PoseName;
  /** frames since the pose started (negative = anticipation window, -3..-1) */
  t?: number;
  /** expression override (otherwise the pose's own, otherwise neutral) */
  expr?: Expr;
  /** run / walk heading in world (dx, dz): picks the front or side drawing for the camera and flips it */
  dir?: [number, number];
  /** override held props per hand (null = empty hand). R = screen-right hand */
  props?: { R?: Hold | null; L?: Hold | null };
  blubber?: number; sick?: number;
  /** seen from behind (no face) */
  back?: boolean;
  /** mirror the front card */
  flip?: boolean;
  /** extra card transform (squash/lean/offset) and drawing options merged on top */
  mo?: Mo; fo?: Partial<FrontOpts>;
  /** scale-in with overshoot starting at this frame (nothing drawn before it) / eased scale-out ending at `vanish` */
  appear?: number; vanish?: number;
  shadow?: boolean;
};
export type { Mo };
const WIDE = new Set<Expr>(["shock", "scream", "wince", "pained", "gag"]);
/** draw one character card into `out`. Pure function of (cam, spec, current stage frame). Returns the Place. */
export const placeCharacter = (cam: CamInfo, out: Stage, sp: CharSpec): Place | null => {
  const f = CUR_F;
  if (sp.appear !== undefined && f < sp.appear) return null;
  if (sp.vanish !== undefined && f >= sp.vanish) return null;
  const def = charDef(sp.id), pose = sp.pose ?? "idle", t = Math.round(sp.t ?? 0);
  const po = POSES[pose](t, { i: def.i, f });
  const x = sp.x, z = sp.z, y = sp.y ?? groundY(x, z), scale = (sp.scale ?? 1) * def.scale;
  const expr = sp.expr ?? po.expr ?? def.expr ?? "neutral";
  const pick = (a: Hold | null | undefined, b: Hold | null | undefined, c: Hold | undefined) => (a !== undefined ? a : b !== undefined ? b : c) ?? undefined;
  const hR = pick(sp.props?.R, po.R, def.defR), hL = pick(sp.props?.L, po.L, def.defL);
  const posing = pose !== "idle" && pose !== "walk" && pose !== "run" && t >= -2 && t < 2;
  const lid = WIDE.has(expr) || po.wide ? false : posing ? LID[t + 2] : lidAt(f / FPS, def.i);
  const back = !!sp.back || pose === "turnaway";
  const o: Outfit = back ? { ...def.o, back: true, tie: undefined, collar: undefined, open: undefined, turtle: undefined, binos: false, noButtons: true, glasses: false, moustache: undefined } : def.o;
  const okey = def.okey + (back ? "|b" : "");
  const loco = po.loco;
  const fo: FrontOpts = { mode: "stand", ...po.fo, ...sp.fo, expr, blink: lid, hold: hR, holdL: hL, blubber: sp.blubber ?? def.blubber, sick: sp.sick ?? po.fo?.sick };
  if (loco) { delete fo.hold; delete fo.holdL; if (hR) fo.hold = hR; if (hL) fo.holdL = hL; if (loco === "run") { delete fo.hold; delete fo.holdL; } }
  const m = mm(loco ? undefined : idleMo(def.i, f), po.mo, sp.mo, sp.appear !== undefined ? emerge(f, sp.appear) : undefined);
  let vs = 1;
  if (sp.vanish !== undefined) vs = 1 - smooth((f - (sp.vanish - 6)) / 6);
  if (vs <= 0.02) return null;
  let view = BS as { side: boolean; mirror: boolean }, so: SideOpts = {};
  if (loco && sp.dir) {
    const v = viewOf(cam, x, z, sp.dir[0], sp.dir[1]);
    if (v.side) {
      view = v;
      const ph = fo.phase ?? 0;
      so = { mode: "march", phase: ph, expr, blink: lid, run: loco === "run", stride: v.fs * (loco === "run" ? 1.55 : 1), sick: fo.sick, blubber: fo.blubber };
    }
  }
  const pl = person(cam, { i: def.i, o, okey }, x + cam.right.x * m.dx, y + m.dy, z + cam.right.z * m.dx, view, fo, so, scale);
  pl.sx = m.sx * vs; pl.sy = m.sy * vs; pl.roll = m.roll;
  if (sp.flip && !view.side) pl.mirror = true;
  out.places.push(pl);
  if (sp.shadow !== false) blob(out, x, y, z, scale * vs);
  return pl;
};

/** start a stage for frame f. `light` picks the shadow style ("golden" = world casts real card shadows) */
export const beginStage = (f: number, light: "day" | "golden", cam: CamInfo): Stage => {
  CUR_F = f; LNAME = light; findSun(cam, SUN);
  return { places: [], fx: [] };
};

// ---------------- prop cards (drawings standing / lying in the world) ----------------
export type PropKind = "dynamite" | "shovel" | "blubber" | "flies" | "stink";
const drawProp = (k: PropKind, seed: number, t: number): { cw: number; ch: number; draw: (p: Pen) => void; soft?: boolean } => {
  switch (k) {
    case "dynamite": return { cw: 400, ch: 400, draw: (p) => drawHold(p, { k: "dynamite" }, 1, 200, 300, 3, 100, "#ffe2c2") };
    case "shovel": return { cw: 200, ch: 600, draw: (p) => { p.band([[100, 40], [100, 420]], "#a8743c", 14, 4, "round"); p.poly([[60, 410], [140, 410], [128, 540], [100, 570], [72, 540]], "#8d949c", 8); p.poly([[84, 30], [116, 30], [116, 52], [84, 52]], "#8a5a30", 6); } };
    case "blubber": return { cw: 256, ch: 256, draw: (p) => { blub(p, 128, 128, 74, seed, 5); blub(p, 98, 150, 34, seed + 3, 5); } };
    case "flies": return { cw: 300, ch: 300, soft: true, draw: (p) => { const g = p.g; for (let i = 0; i < 5; i++) { const a = t * 6.283 * (1 + i * 0.3) + i * 1.9, x = 150 + 95 * Math.cos(a) * (0.6 + 0.4 * Math.sin(i)), y = 150 + 60 * Math.sin(a * 1.3 + i); g.fillStyle = INK; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = "rgba(220,230,240,0.9)"; g.beginPath(); g.ellipse(x - 5, y - 8, 7, 4, -0.5, 0, 7); g.ellipse(x + 5, y - 8, 7, 4, 0.5, 0, 7); g.fill(); } } };
    case "stink": return { cw: 300, ch: 300, soft: false, draw: (p) => fxSmell(p, t) };
  }
};
/** an effect card for a prop / stink-lines / flies. w = card width in metres (cards are square, except shovel 1:3). t 0..1 phase for animated kinds */
export const propCard = (out: Stage, k: PropKind, x: number, y: number, z: number, w: number, opt: { rot?: number; flat?: boolean; seed?: number; t?: number; hdr?: number } = {}) => {
  const t = qn(opt.t ?? 0, 24), seed = opt.seed ?? 1, d = drawProp(k, seed, t);
  out.fx.push({ key: `prop|${k}|${seed}|${t}`, cw: d.cw, ch: d.ch, draw: d.draw, x, y, z, w, h: (w * d.ch) / d.cw, rot: opt.rot, flat: opt.flat, soft: d.soft, hdr: opt.hdr });
};

// =====================================================================================================================
// DEFAULT STAGING (stage() is what world.ts calls every frame). Everything is a pure function of the frame.
// =====================================================================================================================
const hsh = hh;
const CROWD_N = 36;
/** home position of crowd member i on the dune ridge (z 60..80) */
export const crowdSpot = (i: number): { x: number; z: number } => {
  const col = i % 12, row = Math.floor(i / 12);
  return { x: -28 + col * 5.1 + (row % 2) * 2.3 + (hsh(i, 1) - 0.5) * 2.4, z: 61 + row * 7.4 + (hsh(i, 2) - 0.5) * 3 };
};
export const SPOTS = {
  veteran: [-2.0, 61.5] as [number, number],
  thorntonTruck: [-9.6, 23.8] as [number, number], thorntonBoard: [-13.2, 38.2] as [number, number], thorntonCrates: [-5.6, 8.6] as [number, number],
  thorntonPlunger: [-10.0, 71.3] as [number, number], thorntonFinal: [-9.0, 64.0] as [number, number],
  cameraman: [TV_P[0] - 0.2, TV_P[2] + 1.3] as [number, number], reporter: [TV_P[0] + 2.6, TV_P[2] - 0.7] as [number, number],
  boss: [WOODS_X + 0.4, 1.2] as [number, number],
  workers: [[-17.5, 15.2], [-22.0, 19.5], [-6.5, 11.8], [-1.0, 12.8]] as [number, number][],
  owner: [NEWCAR_P[0] - 3.4, NEWCAR_P[2] - 2.6] as [number, number],
  dealSalesman: [DEAL_X - 0.55, 0.0] as [number, number], dealOwner: [DEAL_X + 0.55, 0.4] as [number, number],
};
const lightAt = (f: number): "day" | "golden" => (f >= 1495 && f < 1625 ? "golden" : "day");
/** where the camera-side of a front card is oriented does not matter: cards billboard */
const runPos = (i: number, f0: number, f: number, x0: number, z0: number, spd = 0.23): [number, number, number, number] => {
  const k = Math.max(0, f - f0), d = spd * (k < 8 ? (k * k) / 16 : k - 4), ang = (hsh(i, 4) - 0.5) * 0.9;
  const dx = Math.sin(ang), dz = -Math.cos(ang);
  return [x0 + dx * d, z0 + dz * d, dx, dz];
};
export const stage = (id: number, f: number, env: Env, cam: CamInfo): Stage => {
  void id; void env;
  const out = beginStage(f, lightAt(f), cam);
  const P = (sp: CharSpec) => placeCharacter(cam, out, sp);
  const L = SPOTS;
  const beachSet = f >= 245 && f < 1850; // the crowd is on the dunes from "Florence" until the loop tail
  // ---------------- S2: a worker walks beside the whale for scale (178-215) ----------------
  if (f >= 172 && f < 232) {
    const wx = lerp(-6.5, 6.5, smooth((f - 176) / 42)), mv = f >= 176 && f < 218;
    P({ id: "worker0", x: wx, z: 4.1, pose: mv ? "walk" : "idle", t: f - 176, dir: [1, 0], props: { R: { k: "shovel", t: 0.0 } }, appear: 172, vanish: 232 });
  }
  // ---------------- crowd (36) on the dune ridge ----------------
  if (beachSet) {
    for (let i = 0; i < CROWD_N; i++) {
      const home = crowdSpot(i);
      if (Math.hypot(home.x + 10, home.z - 69) < 5.2 && f < 1002) continue; // keep the plunger clear
      if (Math.abs(home.x + 2) < 3.8 && home.z < 65.5 && f < 1245) continue; // nobody stands in front of the veteran
      const ap = 250 + Math.floor(hsh(i, 5) * 70), who = i === 14 ? "lady" : `crowd${i}`;
      let x = home.x, z = home.z, pose: PoseName = "idle", t = 0, dir: [number, number] | undefined, expr: Expr | undefined;
      const lead = Math.floor(hsh(i, 6) * 8);
      if (f >= 897 && f < 940) { // "the crowd steps back": shuffle away, eased
        const k = smooth((f - 897 - lead) / 26); z += 2.6 * k; if (k > 0.02 && k < 0.98) { pose = "walk"; t = f; dir = [0, 1]; }
      } else if (f >= 940) z += 2.6;
      if (f >= 1002 + lead && f < 1021 + lead) { pose = "scream"; t = f - (1002 + lead); }
      else if (f >= 1021 + lead && f < 1108) { pose = "lookup"; t = f - (1021 + lead); }
      else if (f >= 1108 + lead && f < 1140) { pose = who === "lady" ? "umbrella" : "flinch"; t = f - (1108 + lead); if (who === "lady") t = f - 1114; }
      else if (f >= 1140 && f < 1245) { pose = who === "lady" ? "umbrella" : "gawk"; t = f - 1114; }
      else if (f < 897 && i % 5 === 0 && f >= 330) { pose = "point"; t = f - 330; }
      if (who === "lady" && f >= 1108 && f < 1330) { pose = "umbrella"; t = f - 1114; }
      let vanish: number | undefined;
      if (f >= 1245 + lead) { // everybody runs (1245-1330), toward the camera side (-z) and fanning out
        const [rx, rz, dx, dz] = runPos(i, 1245 + lead, f, x, z); x = rx; z = rz; pose = "run"; t = f - (1245 + lead); dir = [dx, dz]; vanish = 1332 + lead;
        if (who === "lady" || f >= 1245 + lead) { /* umbrella lady drops the brolly when she runs */ }
      }
      if (f >= 1332 + lead && f < 1850) continue;
      const sp: CharSpec = { id: who, x, z, pose, t, dir, appear: ap, vanish, expr, shadow: true };
      if (who === "lady" && pose === "run") sp.props = { R: null };
      if (f >= 1700) continue;
      P(sp);
    }
  }
  // ---------------- umbrella lady: a blubber chunk bounces off her umbrella (1126) and rolls away ----------------
  if (beachSet && f >= 1114 && f < 1150) {
    const lh = crowdSpot(14), top = groundY(lh.x, lh.z) + 2.75;
    let cx = lh.x, cy = top, cz = lh.z - 0.1;
    if (f < 1126) { const u = (f - 1114) / 12; cy = lerp(top + 8, top + 0.2, u * u); cx = lh.x + 0.5 * (1 - u); }
    else { const k = f - 1126; cx = lh.x + 0.25 * k; cy = Math.max(groundY(cx, lh.z) + 0.3, top + 0.2 + 0.32 * k - 0.026 * k * k); cz = lh.z - 0.1 + 0.05 * k; }
    propCard(out, "blubber", cx, cy, cz, 0.8, { seed: 5 });
  }
  // ---------------- S4: three onlookers pinch their noses next to the whale head (305-365) ----------------
  if (f >= 300 && f < 368) for (let k = 0; k < 3; k++) {
    const gagT = f - 318 - k * 5;
    P({ id: `crowd${40 + k}`, x: 7.4 + k * 1.35, z: 5.6 - 0.5 * (k % 2), pose: gagT >= -3 ? (k === 1 ? "pinch" : "pinch") : "gawk", t: gagT, appear: 300, vanish: 368 });
  }
  if (f >= 304 && f < 368) { // stink lines + flies over the whale head
    const a = smooth((f - 306) / 8) * (1 - smooth((f - 358) / 8)), ph = (f / 40) % 1;
    for (let k = 0; k < 3; k++) { const u = (ph + k / 3) % 1; if (a > 0.02) propCard(out, "stink", 4.6 + (k - 1) * 1.7, 2.7 + u * 0.8, 0.2, 1.5 * a, { t: u, hdr: 1 }); }
    if (a > 0.02) propCard(out, "flies", 4.2, 3.0, 0.5, 2.2 * a, { t: (f / 60) % 1 });
  }
  // ---------------- Highway Dept workers (hop off the trucks 380-420, stack crates, stare at the crater) ----------------
  if (f >= 380 && f < 1860) {
    for (let w = 0; w < 4; w++) {
      const [hx, hz] = L.workers[w], ap = 380 + w * 7 + (w > 1 ? 340 : 0);
      let x = hx, z = hz, pose: PoseName = "idle", t = f - ap, dir: [number, number] | undefined, props: CharSpec["props"];
      if (w >= 2 && f >= 740 && f < 835) { // keep stacking crates: carry a crate back and forth to the pile (CRATE_BASE ~ (-2.4, 3.1))
        const cyc = ((f - 740 + w * 23) % 60) / 60, to = cyc < 0.5, u = smooth(to ? cyc / 0.5 : (cyc - 0.5) / 0.5);
        x = to ? lerp(-9.5 + w, -3.4, u) : lerp(-3.4, -9.5 + w, u); z = to ? lerp(11.5, 4.9, u) : lerp(4.9, 11.5, u);
        pose = "walk"; t = f; dir = [to ? 0.6 : -0.6, to ? -1 : 1]; props = { R: { k: "crate" }, L: { k: "crate2" } };
      }
      if (f >= 1002 && f < 1030) { pose = w % 2 ? "shock" : "scream"; t = f - 1002 - w; }
      else if (f >= 1030 && f < 1100) { pose = "lookup"; t = f - 1030; }
      else if (f >= 1100 && f < 1140) { pose = "flinch"; t = f - 1100 - w * 3; }
      if (f >= 1375 && f < 1445) { // stare at the crater, one drops his shovel
        x = [-3.9, 1.6, -1.3, 3.6][w]; z = [14.4, 13.6, 16.6, 15.8][w] + (w === 2 ? 0 : 0);
        pose = "gawk"; t = f - 1375 - w * 4;
        if (w === 2) { const k = clamp01((f - 1412) / 8); if (f < 1420) props = { R: { k: "shovel", t: k } }; else props = { R: null }; }
        if (w === 2 && f >= 1412 && f < 1420) pose = "shock", t = f - 1412;
      }
      if (f >= 1002 && f < 1375 && w < 2 && pose === "idle") { x = hx + 1; }
      P({ id: `worker${w}`, x, z, pose, t, dir, props, appear: ap, vanish: f >= 1860 ? 1860 : undefined });
    }
    if (f >= 1420 && f < 1460) propCard(out, "shovel", -1.3 + 0.4, groundY(-0.9, 17.0) + 0.1, 17.2, 0.28, { flat: true, rot: 1.2 });
  }
  // ---------------- Thornton ----------------
  {
    let sp: CharSpec | null = null;
    if (f >= 415 && f < 500) { // steps out of the pickup, adjusts his hard hat, grins
      const [x, z] = L.thorntonTruck;
      const pose: PoseName = f < 440 ? "idle" : f < 460 ? "grin" : "confident";
      sp = { id: "thornton", x, z, pose, t: f < 440 ? 0 : f < 460 ? f - 440 : f - 460, appear: 415, vanish: 500, expr: f < 440 ? "smile_closed" : undefined };
    } else if (f >= 500 && f < 740) {
      const [x, z] = L.thorntonBoard, pt = f >= 550 && f < 580 ? "point" : f >= 609 && f < 645 ? "point" : "confident";
      sp = { id: "thornton", x, z, pose: f >= 527 ? pt : "idle", t: f >= 609 ? f - 609 : f >= 550 ? f - 550 : f - 527, appear: 500, props: pt === "point" ? { L: { k: "clipboard" }, R: undefined } : undefined };
    } else if (f >= 740 && f < 872) {
      const [x, z] = L.thorntonCrates;
      sp = { id: "thornton", x, z, pose: f >= 808 ? "turnaway" : "confident", t: f - 740, appear: 740, vanish: 872 };
    } else if (f >= 872 && f < 1002) {
      const [x, z] = L.thorntonPlunger;
      sp = { id: "thornton", x, z, y: plungerY(), pose: f >= 984 ? "plunge" : "confident", t: f - 984, appear: 872 };
    } else if (f >= 1002 && f < 1440) {
      const [x, z] = f < 1100 ? L.thorntonPlunger : L.thorntonFinal;
      const pose: PoseName = f < 1030 ? "shock" : f < 1100 ? "lookup" : f < 1140 ? "flinch" : f < 1245 ? "gawk" : "idle";
      sp = { id: "thornton", x, z, pose, t: f < 1030 ? f - 1002 : f < 1100 ? f - 1030 : f < 1140 ? f - 1100 : f - 1140, y: f < 1100 ? plungerY() : undefined };
    } else if (f >= 1440 && f < 1500) {
      const [x, z] = L.thorntonFinal, k = f - 1442;
      sp = { id: "thornton_blubber", x, z, pose: f < 1458 ? "grin" : "thumbsup", t: f < 1458 ? k : f - 1459, fo: { headTilt: f < 1477 ? 10 : 14 }, vanish: 1500 };
      if (f >= 1459) sp.fo = { headTilt: f < 1477 ? 8 : 12 };
    }
    if (sp) { if (sp.fo && sp.pose === "thumbsup") sp.fo = { ...sp.fo }; P(sp); }
    if (f >= 1462 && f < 1500) { // a last blob plops onto the hard hat at 1477 (squash + settle)
      const [x, z] = L.thorntonFinal, y0 = groundY(x, z), u = clamp01((f - 1462) / 15), fall = u * u;
      const w = 0.42 * (f < 1477 ? 1 : 1 - 0.0), sq = f >= 1477 ? 1 + 0.5 * Math.exp(-(f - 1477) / 3) * Math.cos(0.9 * (f - 1477)) : 1;
      propCard(out, "blubber", x + 0.08, y0 + lerp(3.2, 1.84, fall) , z - 0.05, w * 0.75 * (f >= 1477 ? 1 : 0.9) * sq, { seed: 7 });
    }
  }
  // ---------------- veteran (crowd front) ----------------
  if (beachSet && f >= 662 && f < 1332) {
    let x = L.veteran[0], z = L.veteran[1], pose: PoseName = "skeptical", t = f - 665, dir: [number, number] | undefined, props: CharSpec["props"], appear: number | undefined = 662;
    if (f >= 710 && f < 738) { pose = "headshake"; t = f - 710; }
    else if (f >= 738 && f < 768) { pose = "skeptical"; t = f - 738 + 12; }
    else if (f >= 768 && f < 808) { pose = "point"; t = f - 770; props = { R: { k: "dynamite", r: rise(f - 770, 10) } }; }
    else if (f >= 808 && f < 850) { pose = "facepalm"; t = f - 811; }
    else if (f >= 850 && f < 1002) { pose = "skeptical"; t = f - 850 + 12; }
    if (f >= 808 && f < 850) { x = -1.7; z = 12.4; } // two-shot at the crates: face-palm in the foreground
    if (f >= 897) z += 2.6 * smooth((f - 897) / 26);
    if (f >= 1002 && f < 1030) { pose = "scream"; t = f - 1003; }
    else if (f >= 1030 && f < 1108) { pose = "lookup"; t = f - 1030; }
    else if (f >= 1108 && f < 1140) { pose = "flinch"; t = f - 1108; }
    else if (f >= 1140 && f < 1245) { pose = "gawk"; t = f - 1140; }
    if (f >= 1245) { const [rx, rz, dx, dz] = runPos(77, 1245, f, x, z); x = rx; z = rz; pose = "run"; t = f - 1245; dir = [dx, dz]; }
    P({ id: "veteran", x, z, pose, t, dir, props, appear });
  }
  // ---------------- TV crew (cameraman behind the 16 mm camera, reporter with the microphone) ----------------
  if (f >= 800 && f < 1860) {
    const talk = f >= 849 && f < 905;
    const rp: PoseName = f >= 1002 && f < 1030 ? "shock" : f >= 1030 && f < 1245 ? "lookup" : talk ? "talk" : "idle";
    P({ id: "reporter", x: L.reporter[0], z: L.reporter[1], y: groundY(L.reporter[0], L.reporter[1]), pose: rp, t: f >= 1030 ? f - 1030 : f >= 1002 ? f - 1002 : f - 849, appear: 800,
      props: f >= 1002 ? { R: { k: "mic" } } : undefined, vanish: f >= 1500 ? 1500 : undefined });
    const cp: PoseName = f >= 1002 && f < 1030 ? "flinch" : "idle";
    P({ id: "cameraman", x: L.cameraman[0], z: L.cameraman[1], pose: cp, t: f - 1002, appear: 805, vanish: f >= 1500 ? 1500 : undefined });
  }
  // ---------------- woods: the boss relaxes on a log with binoculars and a duck call (480-525) ----------------
  if (f >= 470 && f < 530) {
    const bp: PoseName = f >= 494 && f < 514 ? "binoculars" : "idle";
    P({ id: "boss", x: L.boss[0], z: L.boss[1], y: 0.86, pose: bp, t: f - 495, fo: { mode: "sit" }, props: bp === "binoculars" ? undefined : { R: { k: "duckcall" } } });
  }
  // ---------------- parking lot: the owner runs in and freezes (1712-1735) ----------------
  if (f >= 1700 && f < 1736) {
    const [ox, oz] = L.owner, k = clamp01((f - 1712) / 16), x = ox - 4.6 * (1 - smooth(k)), run = f >= 1712 && f < 1728;
    P({ id: "owner", x, z: oz - 0.3 * (1 - k), pose: run ? "run" : f < 1731 ? "scream" : "devastated", t: run ? f - 1712 : f < 1731 ? f - 1728 : f - 1731, dir: [1, 0.2], appear: 1706, expr: f >= 1728 && f < 1731 ? "shock" : undefined });
  }
  // ---------------- dealership flashback (1735-1850): salesman hands over the keys, owner proud ----------------
  if (f >= 1735 && f < 1850) {
    const [sx, sz] = L.dealSalesman, [ox, oz] = L.dealOwner, give = f >= 1764;
    P({ id: "salesman", x: sx, z: sz, y: 0, pose: f < 1745 ? "grin" : "talk", t: f - 1735, props: { R: give ? null : { k: "keys", t: (f / 40) % 1, r: 1 } }, appear: 1735 });
    P({ id: "owner", x: ox, z: oz, y: 0, pose: give ? "proud" : "idle", t: f - 1764, props: { R: give ? { k: "keys", t: ((f - 1764) / 30) % 1, r: rise(f - 1764, 10) } : null }, expr: give ? undefined : "smile", appear: 1735 });
  }
  // ---------------- 2020 park (1500-1626): visitors with phones, families, kids ----------------
  if (f >= 1496 && f < 1626) {
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 1.1 - Math.PI * 0.05, r = 6.2 + (i % 3) * 1.6, x = PARK_X + Math.cos(a) * r * 1.2 - 1, z = 5.5 + Math.sin(a) * r * 0.5 + (i % 2) * 1.2;
      const kid = i % 5 === 3 ? "visitor3" : `visitor${(i * 3 + 1) % 16}`;
      const pose: PoseName = i % 3 === 0 ? "selfie" : i % 3 === 1 ? "wave" : i % 4 === 0 ? "point" : "idle";
      P({ id: kid, x, z, y: groundY(x, z), pose, t: f - 1500 - i * 3, appear: 1496 + i * 2, vanish: 1628 });
    }
  }
  return out;
};
export { FPS as CAST_FPS };
