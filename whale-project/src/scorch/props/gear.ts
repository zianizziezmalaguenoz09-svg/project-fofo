// GEAR on the beach: 20 red crates (planked, battened, nailed, rope-handled, stencilled), fuse wire + spark, plunger detonator + sandbag bunker,
// orange 1970s dump trucks + pickup (smooth rolling, no shake), 16 mm film camera on a wooden tripod, microphone, A-frame chalkboard.
import * as THREE from "three";
import { lam } from "../build";
import { NOINK } from "../ink";
import { CRATE_BASE, PLUNGER_P, TV_P, CHALK_P, sandY, hsh, clamp01, smooth, TruckPose, V3, truckAt } from "./state";
import { starTex, makeChalk, woodTexV3, woodNormal, crateWood, dynamiteLabel, paintWear, burlapTex, softTex } from "./tex";
import { L, P, E, S, mesh, rbox, lathe, M4, box, mat, glow, bevBox, detail, bake, merge, tubeP, lumpy, uvScale } from "./util";

const TAU = Math.PI * 2;
const woodM = (key: string, base: string, dark: string, rough = 0.85) => S("wood" + key, { map: woodTexV3(key, base, dark), normalMap: woodNormal(), normalScale: new THREE.Vector2(0.7, 0.7), roughness: rough });

// ---------------------------------------------------------------- crates
/** one dynamite crate (1.0 x 0.56 x 0.64): corner posts, 4 planks per long face with gaps, 4 per end, 5 lid planks + 2 battens */
const crateParts = () => {
  const main: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4?][] = [], nails: THREE.BufferGeometry[] = [], rope: THREE.BufferGeometry[] = [], lab: THREE.BufferGeometry[] = [];
  const W = 1.0, H = 0.56, D = 0.64, red = S("crate", { map: crateWood(), normalMap: woodNormal(), normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.62 }), dk = S("crateD", { map: crateWood(), color: "#b8b0b0", normalMap: woodNormal(), roughness: 0.7 });
  const pb = (w: number, h: number, d: number, x: number, y: number, z: number, m = red) => main.push([bevBox(w, h, d, Math.min(0.012, w / 2.2, h / 2.2, d / 2.2), 1), m, M4(x, y, z)]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) pb(0.06, H, 0.06, sx * (W / 2 - 0.03), 0, sz * (D / 2 - 0.03), dk);       // corner battens
  const ph = 0.118, gap = 0.012;
  for (let i = 0; i < 4; i++) { const y = -H / 2 + 0.05 + ph / 2 + i * (ph + gap); for (const sz of [-1, 1]) pb(W - 0.1, ph, 0.026, 0, y, sz * (D / 2 - 0.013)); for (const sx of [-1, 1]) pb(0.026, ph, D - 0.1, sx * (W / 2 - 0.013), y, 0); }
  for (let i = 0; i < 5; i++) pb(0.18, 0.024, D - 0.02, -0.4 + i * 0.2, H / 2 - 0.006, 0, i % 2 ? red : dk);                  // lid planks
  for (const sx of [-0.36, 0.36]) pb(0.07, 0.022, D, sx, H / 2 + 0.014, 0, dk);                                                // lid battens
  pb(W - 0.04, 0.024, D - 0.04, 0, -H / 2 + 0.012, 0, dk);
  // nail heads (2 per plank end on the corner posts + lid battens), rope handles on all four faces, stencil labels on both long faces
  const nh = new THREE.CylinderGeometry(0.0085, 0.0085, 0.006, 6);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 4; i++) { const y = -H / 2 + 0.05 + ph / 2 + i * (ph + gap); nails.push(nh.clone().rotateX(Math.PI / 2).translate(sx * (W / 2 - 0.045), y, sz * (D / 2 + 0.002)), nh.clone().rotateZ(Math.PI / 2).translate(sx * (W / 2 + 0.002), y, sz * (D / 2 - 0.045))); }
  for (const sx of [-0.36, 0.36]) for (const z of [-0.2, 0, 0.2]) nails.push(nh.clone().translate(sx, H / 2 + 0.027, z));
  const loop = (ox: number, oz: number, dx: number, dz: number) => { const px = -dz, pz = dx, pts: [number, number, number][] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI, lo = Math.cos(a) * 0.11, out = Math.sin(a) * 0.085; pts.push([ox + px * lo + dx * out, -0.02 - (1 - Math.sin(a)) * 0.0, oz + pz * lo + dz * out]); } return tubeP(pts, 0.0125, 14, 5); };
  rope.push(loop(0, D / 2, 0, 1), loop(0, -D / 2, 0, -1), loop(W / 2, 0, 1, 0), loop(-W / 2, 0, -1, 0));
  const pl = new THREE.PlaneGeometry(0.62, 0.31); lab.push(pl.clone().translate(0, 0.02, D / 2 + 0.0275), pl.clone().rotateY(Math.PI).translate(0, 0.02, -D / 2 - 0.0275));
  const m = merge(main.map(([g, , mx]) => { const c = g.clone(); if (mx) c.applyMatrix4(mx); return c; }));
  // vertex tint to separate lacquered planks from battens (dk marks as 0.8 grey)
  const cols: number[] = []; let o = 0; for (const [g, mt, mx] of main) { void mx; const n = g.toNonIndexed().attributes.position.count, v = mt === dk ? 0.82 : 1; for (let k = 0; k < n; k++) cols.push(v, v * (mt === dk ? 0.9 : 1), v * (mt === dk ? 0.9 : 1)); o += n; } void o;
  m.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  return { main: m, nails: merge(nails), rope: merge(rope), lab: merge(lab), red };
};
export class Crates {
  g = new THREE.Group(); private ims: THREE.InstancedMesh[] = [];
  constructor() {
    const rows = [6, 5, 4, 3, 2], cp = crateParts(), mats: THREE.Matrix4[] = []; let n = 0;
    const woodRed = S("crate", {});
    const redM = S("crateV", { map: crateWood(), normalMap: woodNormal(), normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.62, vertexColors: true });
    rows.forEach((cnt, r) => { for (let i = 0; i < cnt; i++) {
      const x = CRATE_BASE[0] + (i - (cnt - 1) / 2) * 1.02 + (hsh(n, 1) - 0.5) * 0.06, z = CRATE_BASE[2] + (hsh(n, 2) - 0.5) * 0.12 + (r % 2) * 0.05, ry = (hsh(n, 3) - 0.5) * 0.09 + (r === 4 ? 0.05 : 0);
      mats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, sandY(x, z) + 0.28 + r * 0.57 - 0.04, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1))); n++;
    } });
    void woodRed;
    const mk = (g: THREE.BufferGeometry, m: THREE.Material, ink: boolean) => { const im = new THREE.InstancedMesh(g, m, mats.length); mats.forEach((mx, i) => im.setMatrixAt(i, mx)); im.castShadow = ink; im.receiveShadow = true; im.frustumCulled = false; if (!ink) im.layers.set(NOINK); this.g.add(im); this.ims.push(im); return im; };
    mk(cp.main, redM, true);
    mk(cp.nails, P("#3a3a3e", 60, "#aaaaaa", "nail"), false);
    mk(cp.rope, S("rope", { color: "#b59a6a", roughness: 0.95 }), false);
    mk(cp.lab, lam("w_dynlabel", () => ({ map: dynamiteLabel(), transparent: true, alphaTest: 0.35 })), false);
    // straps: a rope loop over the top crate
    const rope = S("rope", { color: "#b59a6a", roughness: 0.95 });
    for (const x of [-0.6, 0.6]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 16, Math.PI), rope); r.position.set(CRATE_BASE[0] + x, sandY(CRATE_BASE[0], CRATE_BASE[2]) + 2.84, CRATE_BASE[2] + 0.0); r.layers.set(NOINK); this.g.add(r); }
  }
  set(n: number) { this.g.visible = n > 0; this.ims.forEach((m) => { m.count = Math.min(n, 20); }); }
}

// ---------------------------------------------------------------- fuse + spark + plunger
const sandbagGeo = (seed: number) => { const g = lumpy(new THREE.SphereGeometry(1, 14, 10), 0.07, 2.4, seed, [0.42, 0.15, 0.22]); return g; };
export class Fuse {
  g = new THREE.Group(); wires = new THREE.Group(); curve: THREE.CatmullRomCurve3; private spark: THREE.Sprite; private bits: THREE.Mesh[] = []; private handle = new THREE.Group(); py: number;
  constructor() {
    this.g.add(this.wires);
    const a: V3 = [CRATE_BASE[0] + 2.2, 0, CRATE_BASE[2] + 0.8], b: V3 = [PLUNGER_P[0] + 0.8, 0, PLUNGER_P[2] - 1.2];
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40, x = a[0] + (b[0] - a[0]) * t + 3.2 * Math.sin(t * 5.2) * (1 - t) + 1.6 * Math.sin(t * 13) * 0.3, z = a[2] + (b[2] - a[2]) * t; pts.push(new THREE.Vector3(x, sandY(x, z) + 0.05, z)); }
    this.curve = new THREE.CatmullRomCurve3(pts);
    const wm = S("fusewire", { color: "#2b2420", roughness: 0.6 });
    const wire = new THREE.Mesh(new THREE.TubeGeometry(this.curve, 260, 0.032, 6), wm); wire.castShadow = true; this.wires.add(wire);
    const c0 = new THREE.CatmullRomCurve3([new THREE.Vector3(CRATE_BASE[0] + 0.2, sandY(0, 3) + 2.85, CRATE_BASE[2] + 0.1), new THREE.Vector3(CRATE_BASE[0] + 1.4, sandY(0, 3) + 2.6, CRATE_BASE[2] + 0.9), new THREE.Vector3(a[0], sandY(a[0], a[2]) + 1.0, a[2] + 0.1), pts[0]]);
    this.wires.add(new THREE.Mesh(new THREE.TubeGeometry(c0, 30, 0.032, 6), wm));
    this.spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex(), color: new THREE.Color(5, 2.6, 0.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.spark.layers.set(NOINK); this.g.add(this.spark);
    const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 0.8) });
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), bm); m.layers.set(NOINK); this.bits.push(m); this.g.add(m); }
    // plunger box on a plank base
    const y0 = sandY(PLUNGER_P[0], PLUNGER_P[2]); this.py = y0;
    const P0 = new THREE.Group(); P0.position.set(PLUNGER_P[0], y0, PLUNGER_P[2]); this.g.add(P0);
    const wood = woodM("plunger", "#a77b4b", "#5a3b22"), steel = E("#c7ccd3", { shin: 130, refl: 0.45, key: "plsteel" }), brass = E("#d8b24a", { shin: 140, refl: 0.4, spec: "#fff2b0", key: "brass" }), grip = S("plgrip", { color: "#b8322e", roughness: 0.5 }), plate = E("#5d5f66", { shin: 60, refl: 0.2, spec: "#c8ccd4", key: "plbox" });
    const bk: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4?][] = [];
    bk.push([bevBox(1.5, 0.08, 1.3, 0.025, 2), wood, M4(0, 0.04, 0)]);
    for (let i = 0; i < 4; i++) for (const sz of [-1, 1]) bk.push([bevBox(0.78, 0.14, 0.03, 0.01, 1), wood, M4(0, 0.15 + i * 0.145, sz * 0.285)], [bevBox(0.03, 0.14, 0.6, 0.01, 1), wood, M4(sz * 0.375, 0.15 + i * 0.145, 0)]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bk.push([bevBox(0.06, 0.62, 0.06, 0.015, 1), wood, M4(sx * 0.37, 0.39, sz * 0.285)]);
    bk.push([bevBox(0.86, 0.06, 0.68, 0.025, 2), plate, M4(0, 0.7, 0)], [bevBox(0.92, 0.02, 0.74, 0.01, 1), steel, M4(0, 0.665, 0)]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bk.push([new THREE.CylinderGeometry(0.02, 0.02, 0.02, 6), steel, M4(sx * 0.38, 0.74, sz * 0.29)]);
    for (const s of [-1, 1]) { bk.push([lathe([[0, 0], [0.06, 0], [0.06, 0.02], [0.04, 0.03], [0.04, 0.1], [0.05, 0.11], [0.05, 0.13], [0.0, 0.14]], 14), brass, M4(0.25 * s, 0.73, 0.18)], [new THREE.CylinderGeometry(0.055, 0.055, 0.03, 6), brass, M4(0.25 * s, 0.775, 0.18)]); }
    const bg = bake(bk); bg.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); P0.add(bg);
    // T-handle: chrome shaft in a guide sleeve + ribbed red grip bar
    this.handle.position.set(0, 0.73, -0.05); P0.add(this.handle);
    this.handle.add(mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 12).translate(0, 0.31, 0), steel), mesh(lathe([[0.058, 0], [0.058, 0.06], [0.04, 0.08], [0.04, 0.1]], 14), steel, 0, 0, 0));
    const bar = lathe([[0, -0.3], [0.05, -0.3], [0.062, -0.27], [0.062, -0.2], [0.05, -0.18], [0.05, 0.18], [0.062, 0.2], [0.062, 0.27], [0.05, 0.3], [0, 0.3]], 14).rotateZ(Math.PI / 2).translate(0, 0.66, 0);
    this.handle.add(mesh(bar, grip), mesh(new THREE.SphereGeometry(0.045, 10, 8), steel, 0, 0.64, 0));
    this.handle.children.forEach((c) => { void c; });
    // wires from the brass posts to the fuse
    const w2 = new THREE.CatmullRomCurve3([new THREE.Vector3(PLUNGER_P[0] + 0.25, y0 + 0.88, PLUNGER_P[2] + 0.18), new THREE.Vector3(PLUNGER_P[0] + 0.4, y0 + 0.3, PLUNGER_P[2] - 0.5), pts[pts.length - 1]]);
    this.wires.add(new THREE.Mesh(new THREE.TubeGeometry(w2, 14, 0.03, 6), wm));
    // sandbag bunker (open to the sea side, -z): lumpy tied sacks, 3 variants, instanced
    const bagM = S("sandbag", { map: burlapTex(), roughness: 1, color: "#e8dcc0" }), bagM2 = S("sandbag2", { map: burlapTex("#bfa97c"), roughness: 1 });
    const geos = [sandbagGeo(1), sandbagGeo(2), sandbagGeo(3)], list: THREE.Matrix4[][] = [[], [], []]; let k = 0;
    for (let row = 0; row < 4; row++) for (let i = -4 + (row % 2) * 0.5; i <= 4; i++) { const ang = i * 0.28, rr = 2.0; if (Math.abs(i) > 4 - (row > 1 ? 1 : 0)) continue; const v = k++ % 3;
      list[v].push(new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(ang) * rr, 0.16 + row * 0.27, Math.cos(ang) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler((hsh(k, 2) - 0.5) * 0.12, ang + Math.PI / 2 + (hsh(k, 3) - 0.5) * 0.2, (hsh(k, 1) - 0.5) * 0.14)), new THREE.Vector3(1.0 + 0.1 * hsh(k, 4), 1, 1))); }
    geos.forEach((gg, v) => { const im = new THREE.InstancedMesh(gg, v === 1 ? bagM2 : bagM, list[v].length); list[v].forEach((mx, i) => im.setMatrixAt(i, mx)); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; P0.add(im); });
  }
  /** t = 0..1 position of the spark along the wire (-1 hides); handle = plunger push 0..1 */
  set(t: number, f: number, push: number) {
    this.wires.visible = !(f >= 1002 && f < 1860); // burnt away by the blast; intact again for the loop
    this.handle.position.y = 0.73 - 0.5 * push; this.handle.scale.y = 1;
    const on = t >= 0; this.spark.visible = on; this.bits.forEach((b) => (b.visible = on));
    if (!on) return;
    const p = this.curve.getPoint(Math.min(1, t));
    this.spark.position.set(p.x, p.y + 0.12, p.z); const k = 0.55 + 0.35 * Math.sin(f * 1.9) + 0.25 * Math.sin(f * 3.7); this.spark.scale.setScalar(0.9 * k + 0.35); (this.spark.material as THREE.SpriteMaterial).rotation = f * 0.7;
    this.bits.forEach((b, i) => { const a = f * 0.9 + i * 2.4, r = 0.25 + 0.25 * ((f * 0.37 + i * 1.7) % 1); b.position.set(p.x + Math.cos(a) * r, p.y + 0.12 + Math.abs(Math.sin(a * 1.3)) * r * 1.2, p.z + Math.sin(a) * r); b.scale.setScalar(0.6 + 0.8 * ((i * 0.37 + f * 0.11) % 1)); });
  }
}

// ---------------------------------------------------------------- trucks
const ORANGE = "#ee7a1c", ORANGE_D = "#c75d0c";
/** wheel (axis = x): lathe tyre with sidewall bevel + circumferential grooves + block lugs, dished steel rim, hub, 8 lug nuts, brake-blur discs for fast rolling */
const wheelT = (r: number, w: number) => {
  const G = new THREE.Group(), tyre = L("#1b1b1f", {}, "tyre"), rimM = E("#c4c8cf", { shin: 100, refl: 0.35, key: "truckrim" }), hub = E("#8b9099", { shin: 80, refl: 0.3, key: "truckhub" }), lug = P("#4a4d55", 40, "#ffffff", "lug");
  const hw = w / 2, ri = r * 0.5;
  const prof: [number, number][] = [[ri, -hw], [r * 0.8, -hw], [r * 0.93, -hw * 0.92], [r * 0.985, -hw * 0.72], [r, -hw * 0.5], [r * 0.975, -hw * 0.3], [r * 0.975, -hw * 0.12], [r, -hw * 0.04], [r, hw * 0.04], [r * 0.975, hw * 0.12], [r * 0.975, hw * 0.3], [r, hw * 0.5], [r * 0.985, hw * 0.72], [r * 0.93, hw * 0.92], [r * 0.8, hw], [ri, hw]];
  G.add(mesh(lathe(prof, 32).rotateZ(Math.PI / 2), tyre));
  const lugs: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4?][] = [];
  const lg = bevBox(w * 0.4, r * 0.05, r * 0.16, 0.008, 1);
  for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; for (const s of [-1, 1]) lugs.push([lg, tyre, new THREE.Matrix4().compose(new THREE.Vector3(s * w * 0.24, Math.sin(a) * (r + 0.004), Math.cos(a) * (r + 0.004)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-a + (s * 0.001), 0, 0)), new THREE.Vector3(1, 1, 1))]); }
  G.add(detail(bake(lugs, false)));
  for (const s of [-1, 1]) {
    const sd = new THREE.Group(); sd.scale.x = s; G.add(sd);
    sd.add(mesh(lathe([[r * 0.18, hw * 0.55], [r * 0.5, hw * 0.78], [r * 0.52, hw * 0.98], [r * 0.5, hw * 1.0], [r * 0.5, hw * 0.92], [r * 0.42, hw * 0.78], [r * 0.18, hw * 0.5]], 28).rotateZ(Math.PI / 2), rimM, 0, 0, 0, false));
    sd.add(mesh(lathe([[0, hw * 1.02], [r * 0.2, hw * 1.02], [r * 0.24, hw * 0.88], [r * 0.18, hw * 0.78], [0, hw * 0.78]], 20).rotateZ(Math.PI / 2), hub, 0, 0, 0, false));
    const nuts = new THREE.Group(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; nuts.add(mesh(new THREE.CylinderGeometry(r * 0.04, r * 0.04, 0.045, 6).rotateZ(Math.PI / 2), lug, hw * 1.0, Math.sin(a) * r * 0.34, Math.cos(a) * r * 0.34, false)); }
    sd.add(detail(nuts));
    // fast-roll blur disc (opacity driven from pose)
    const bd = new THREE.Mesh(new THREE.CircleGeometry(r * 0.97, 24).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#2b2c32", transparent: true, opacity: 0, depthWrite: false })); bd.position.x = hw * 1.04; bd.layers.set(NOINK); bd.name = "blur"; sd.add(bd);
  }
  return G;
};
export type TruckRig = { g: THREE.Group; wheels: THREE.Group[]; beacon: THREE.Mesh; body: THREE.Group; dump?: THREE.Group; radius: number };
const truckBase = (pickup: boolean): TruckRig => {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const pm = (c: string, k: string) => E("#ffffff", { shin: 70, refl: 0.16, spec: "#ffd9a8", key: "tp" + k, map: paintWear(k, c, "#ffd0a0") });
  const or = pm("#f07c1e", "o"), orD = pm("#c9600e", "d"), dark = L("#26272d", {}, "truckdk"), chrome = E("#d9dde3", { shin: 150, refl: 0.55, key: "truckch" }), glass = E("#7fbad2", { shin: 200, refl: 0.6, key: "truckglass" }), white = pm("#f1ece0", "w"), rubber = L("#2a2a2e", {}, "truckrub");
  const wheels: THREE.Wheel[] | THREE.Group[] = [] as THREE.Group[]; const wl = wheels as THREE.Group[];
  const addW = (x: number, y: number, z: number, r: number, w: number) => { const wh = wheelT(r, w); wh.position.set(x, y, z); g.add(wh); wl.push(wh); };
  const pt: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4?][] = [], dt: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4?][] = [];
  const bb = (w: number, h: number, d: number, r: number, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => pt.push([bevBox(w, h, d, r, 3), m, M4(x, y, z, rx, ry, rz)]);
  const lamp = (x: number, y: number, z: number, rad: number, m: THREE.Material) => { // headlight: chrome bucket, glass dome, bulb
    const G = new THREE.Group(); G.position.set(x, y, z);
    G.add(mesh(lathe([[rad * 1.05, 0], [rad * 1.12, 0.02], [rad * 1.0, 0.07], [rad * 0.8, 0.07], [0, 0.07]], 16).rotateX(Math.PI / 2), chrome, 0, 0, -0.05, false), mesh(new THREE.SphereGeometry(rad * 0.9, 16, 10, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.55), m, 0, 0, 0.0, false), mesh(new THREE.SphereGeometry(rad * 0.42, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.7, 1.3) }), 0, 0, 0.01, false));
    body.add(G);
  };
  const hlM = E("#fff1c8", { shin: 220, refl: 0.5, key: "truckhl" });
  const mirror = (sx: number, x: number, y: number, z: number, big: boolean) => { // arm (tube) + bevelled housing with glass face
    const arm = tubeP([[sx * x, y - 0.3, z], [sx * (x + 0.12), y - 0.15, z + 0.02], [sx * (x + 0.28), y, z + 0.05]], 0.016, 8, 6); pt.push([arm, dark]);
    pt.push([bevBox(0.08, big ? 0.4 : 0.22, big ? 0.2 : 0.14, 0.03, 2), dark, M4(sx * (x + 0.3), y, z + 0.05)], [bevBox(0.02, big ? 0.34 : 0.18, big ? 0.16 : 0.1, 0.008, 1), glass, M4(sx * (x + 0.265), y, z + 0.05)]);
  };
  if (pickup) {
    bb(1.9, 0.25, 4.6, 0.08, dark, 0, 0.62, 0);
    bb(1.95, 0.55, 1.45, 0.17, or, 0, 1.0, 1.7);                                         // bonnet
    bb(1.9, 0.14, 1.4, 0.06, or, 0, 1.32, 1.7);
    pt.push([bevBox(0.5, 0.05, 0.8, 0.02, 1), orD, M4(0, 1.41, 1.8)]);                      // hood scoop
    bb(1.92, 1.0, 1.35, 0.2, or, 0, 1.7, 0.35);                                          // cab
    bb(1.9, 0.14, 1.45, 0.06, white, 0, 2.28, 0.35);
    pt.push([bevBox(1.7, 0.55, 0.05, 0.02, 2), glass, M4(0, 1.78, 1.0)], [bevBox(1.7, 0.5, 0.05, 0.02, 2), glass, M4(0, 1.78, -0.32)]);
    for (const s of [-1, 1]) { pt.push([bevBox(0.04, 0.46, 1.0, 0.02, 2), glass, M4(s * 0.96, 1.78, 0.35)], [bevBox(0.025, 0.04, 0.18, 0.01, 1), chrome, M4(s * 0.97, 1.55, 0.7)]); }
    pt.push([bevBox(1.9, 0.18, 2.3, 0.04, 2), orD, M4(0, 0.98, -1.7)]);
    for (const s of [-1, 1]) pt.push([bevBox(0.1, 0.56, 2.3, 0.03, 2), or, M4(s * 0.92, 1.32, -1.7)]);
    pt.push([bevBox(1.9, 0.56, 0.1, 0.03, 2), or, M4(0, 1.32, -2.82)], [bevBox(1.9, 0.56, 0.1, 0.03, 2), or, M4(0, 1.32, -0.6)]);
    for (let k = 0; k < 6; k++) pt.push([bevBox(0.04, 0.025, 2.2, 0.01, 1), dark, M4(-0.7 + k * 0.28, 1.08, -1.7)]);   // bed ribs
    pt.push([bevBox(0.15, 0.2, 0.3, 0.05, 2), chrome, M4(0, 0.82, 2.6)], [bevBox(1.98, 0.28, 0.14, 0.06, 3), chrome, M4(0, 0.74, 2.5)], [bevBox(1.7, 0.4, 0.06, 0.02, 2), dark, M4(0, 1.0, 2.43)]);
    for (let k = 0; k < 5; k++) pt.push([new THREE.CylinderGeometry(0.015, 0.015, 1.6, 6).rotateZ(Math.PI / 2), chrome, M4(0, 0.86 + k * 0.08, 2.46)]);
    for (const s of [-1, 1]) lamp(s * 0.62, 1.05, 2.45, 0.18, hlM);
    for (const s of [-1, 1]) for (const z of [1.5, -1.3]) pt.push([new THREE.TorusGeometry(0.58, 0.07, 8, 20, Math.PI).rotateY(Math.PI / 2), orD, M4(s * 0.94, 0.5, z)]);
    mirror(1, 0.98, 1.95, 0.95, false); mirror(-1, 0.98, 1.95, 0.95, false);
    addW(0.95, 0.5, 1.5, 0.5, 0.3); addW(-0.95, 0.5, 1.5, 0.5, 0.3); addW(0.95, 0.5, -1.3, 0.5, 0.3); addW(-0.95, 0.5, -1.3, 0.5, 0.3);
    for (const s of [-1, 1]) pt.push([bevBox(0.16, 0.1, 0.06, 0.02, 1), E("#d83a2a", { shin: 80, refl: 0.1, key: "tail" }), M4(s * 0.8, 1.12, -2.9)]);
  } else {
    // 6-wheel dump truck
    bb(1.7, 0.28, 7.0, 0.08, dark, 0, 0.95, 0);
    pt.push([bevBox(0.3, 0.3, 4.2, 0.05, 1), dark, M4(0.5, 0.75, -0.2)], [bevBox(0.3, 0.3, 4.2, 0.05, 1), dark, M4(-0.5, 0.75, -0.2)]);
    bb(2.4, 0.7, 1.7, 0.2, or, 0, 1.55, 2.5);                                            // engine hood
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) dt.push([new THREE.BoxGeometry(0.012, 0.3, 0.025), dark, M4(s * 1.2, 1.55, 2.0 + k * 0.12)]);
    pt.push([bevBox(0.5, 0.05, 1.2, 0.02, 1), orD, M4(0, 1.92, 2.5)]);
    bb(2.5, 1.55, 1.7, 0.26, or, 0, 2.35, 1.0);                                          // cab
    bb(2.5, 0.18, 1.78, 0.08, white, 0, 3.2, 1.0);
    pt.push([bevBox(2.04, 0.8, 0.06, 0.03, 2), glass, M4(0, 2.5, 1.86)], [bevBox(2.14, 0.9, 0.04, 0.02, 1), dark, M4(0, 2.5, 1.84)]);
    for (const s of [-1, 1]) { pt.push([bevBox(0.05, 0.75, 1.1, 0.02, 2), glass, M4(s * 1.26, 2.5, 1.0)], [bevBox(0.03, 0.85, 1.2, 0.01, 1), dark, M4(s * 1.255, 2.5, 1.0)]); pt.push([bevBox(0.05, 0.05, 0.3, 0.02, 1), chrome, M4(s * 1.28, 2.1, 1.35)]); // door handle
      for (const [y, z] of [[1.55, 1.6], [1.25, 1.6]]) pt.push([bevBox(0.28, 0.08, 0.34, 0.02, 1), dark, M4(s * 1.2, y, z)]);   // steps
      pt.push([bevBox(0.025, 0.36, 0.5, 0.01, 1), orD, M4(s * 1.28, 1.6, 0.8)]);
      mirror(s, 1.2, 2.7, 1.8, true); }
    pt.push([bevBox(2.5, 0.28, 0.2, 0.07, 3), chrome, M4(0, 1.0, 3.45)], [bevBox(1.7, 0.5, 0.07, 0.02, 2), dark, M4(0, 1.55, 3.37)]);
    for (let k = 0; k < 5; k++) pt.push([new THREE.CylinderGeometry(0.018, 0.018, 1.5, 6).rotateZ(Math.PI / 2), chrome, M4(0, 1.38 + k * 0.09, 3.41)]);
    pt.push([bevBox(0.05, 0.5, 0.05, 0.02, 1), chrome, M4(0, 1.55, 3.4)]);
    for (const s of [-1, 1]) lamp(s * 0.9, 1.55, 3.4, 0.2, hlM);
    for (const s of [-1, 1]) pt.push([bevBox(0.1, 0.16, 0.06, 0.02, 1), E("#e9a23a", { shin: 100, refl: 0.2, key: "truckamber" }), M4(s * 1.12, 1.15, 3.4)]);
    pt.push([lathe([[0.12, 0], [0.12, 2.0], [0.14, 2.04], [0.14, 2.2], [0.11, 2.22], [0, 2.22]], 12), chrome, M4(1.15, 2.4, 0.2)]);   // exhaust stack, ringed
    for (let k = 0; k < 4; k++) dt.push([new THREE.TorusGeometry(0.125, 0.012, 5, 14).rotateX(Math.PI / 2), dark, M4(1.15, 2.7 + k * 0.45, 0.2)]);
    pt.push([lathe([[0.2, 0], [0.2, 0.6], [0, 0.6]], 12).rotateZ(Math.PI / 2), E("#9aa0a8", { shin: 90, refl: 0.3, key: "tank" }), M4(1.0, 0.95, -0.2)]);   // fuel tank
    // tipper bed (own group so it can tilt)
    const dump = new THREE.Group(); dump.position.set(0, 1.25, -1.55); body.add(dump);
    const dp: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4?][] = [];
    dp.push([bevBox(2.5, 0.2, 4.4, 0.05, 2), orD, M4(0, 0, -0.4)]);
    for (const s of [-1, 1]) { dp.push([bevBox(0.16, 1.4, 4.4, 0.05, 2), or, M4(s * 1.2, 0.7, -0.4)], [bevBox(0.12, 0.2, 4.5, 0.05, 2), orD, M4(s * 1.2, 1.45, -0.4)]); }
    dp.push([bevBox(2.5, 1.2, 0.16, 0.05, 2), or, M4(0, 0.6, 1.85)], [bevBox(2.5, 0.2, 0.22, 0.05, 2), orD, M4(0, 1.25, 1.85)]);
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) dp.push([bevBox(0.07, 1.2, 0.12, 0.025, 1), orD, M4(s * 1.3, 0.62, -1.9 + k * 1.2)]);
    dp.push([bevBox(2.3, 0.35, 0.14, 0.05, 2), dark, M4(0, 0.18, -2.62)]);
    for (const s of [-1, 1]) dp.push([bevBox(0.12, 0.12, 0.08, 0.03, 1), chrome, M4(s * 1.0, 0.04, -2.7)]);
    const dg = bake(dp); dg.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); dump.add(dg);
    // load: a heap of grey rubble in the bed
    const rubble = lumpy(new THREE.IcosahedronGeometry(1, 3), 0.18, 2.2, 4, [1.05, 0.28, 1.9], -0.02); dump.add(mesh(rubble, S("rubble", { color: "#8d8b86", roughness: 1 }), 0, 0.25, -0.4));
    pt.push([new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8).rotateX(Math.PI / 2), dark, M4(0, 1.12, -2.2)]);
    // rear mud flaps + tail lights
    for (const s of [-1, 1]) pt.push([bevBox(0.7, 0.55, 0.04, 0.015, 1), rubber, M4(s * 1.1, 0.55, -3.2)], [bevBox(0.18, 0.2, 0.08, 0.04, 2), E("#d83a2a", { shin: 90, refl: 0.1, key: "tail" }), M4(s * 1.05, 1.2, -3.55)]);
    addW(1.1, 0.62, 2.55, 0.62, 0.42); addW(-1.1, 0.62, 2.55, 0.62, 0.42);
    addW(1.1, 0.62, -0.9, 0.62, 0.5); addW(-1.1, 0.62, -0.9, 0.62, 0.5); addW(1.1, 0.62, -2.3, 0.62, 0.5); addW(-1.1, 0.62, -2.3, 0.62, 0.5);
    for (const s of [-1, 1]) for (const z of [-0.9, -2.3, 2.55]) { pt.push([new THREE.TorusGeometry(0.76, 0.08, 8, 22, Math.PI).rotateY(Math.PI / 2), orD, M4(s * 1.15, 0.62, z)]); }
    (g as unknown as { dump: THREE.Group }).dump = dump;
  }
  const bg = bake(pt); bg.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); body.add(bg);
  if (dt.length) body.add(detail(bake(dt, false)));
  // roof beacon (amber, pulses) on a base
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.6, 0.2) })); beacon.position.set(0, pickup ? 2.5 : 3.45, pickup ? 0.35 : 1.0); beacon.layers.set(NOINK); g.add(beacon);
  g.add(mesh(lathe([[0.22, 0], [0.22, 0.05], [0.14, 0.1], [0.14, 0.12], [0, 0.12]], 14), dark, 0, pickup ? 2.37 : 3.29, pickup ? 0.35 : 1.0));
  void lam; void box; void mat; void glow; void rbox; void uvScale;
  return { g, wheels: wl, beacon, body, dump: (g as unknown as { dump?: THREE.Group }).dump, radius: pickup ? 0.5 : 0.62 };
};
/** metres driven so far along the path (exact: sums per-frame displacement of truckAt), so wheels roll at precisely distance / radius */
const pathLen = (() => { const cache = new Map<string, number>(); return (i: number, f: number) => {
  const k = `${i}_${f}`, hit = cache.get(k); if (hit !== undefined) return hit;
  const t0 = 350 + i * 6 - 8; let s = 0, p = truckAt(i, t0); for (let q = t0 + 1; q <= f; q++) { const c = truckAt(i, q); s += Math.hypot(c.x - p.x, c.z - p.z); p = c; }
  cache.set(k, s); return s; }; })();
export class Trucks {
  g = new THREE.Group(); rigs: TruckRig[] = [];
  constructor() { for (let i = 0; i < 3; i++) { const r = truckBase(i === 2); this.rigs.push(r); this.g.add(r.g); } }
  /** smooth, firmly grounded: position/yaw come straight from the eased path; wheels roll with the exact distance; braking pitches the body a hair (smooth) */
  pose(i: number, p: TruckPose, f: number) {
    const r = this.rigs[i]; r.g.visible = p.vis; if (!p.vis) return;
    r.g.position.set(p.x, p.y, p.z); r.g.rotation.y = p.yaw;
    const a = truckAt(i, f - 1), b = truckAt(i, f + 1), v1 = Math.hypot(p.x - a.x, p.z - a.z), v2 = Math.hypot(b.x - p.x, b.z - p.z), v = (v1 + v2) / 2, acc = v2 - v1;
    const ang = pathLen(i, f) / r.radius, w = v / r.radius;   // rad/frame
    r.wheels.forEach((wh) => { wh.rotation.x = ang; wh.traverse((o) => { if (o.name === "blur") { ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.9 * smooth((w - 0.35) / 0.9); } }); });
    const mv = smooth(v / 0.05);   // 0 when parked
    r.body.position.y = 0; r.body.rotation.x = THREE.MathUtils.clamp(-acc * 0.012, -0.012, 0.03) * mv; r.body.rotation.z = 0.004 * Math.sin(f * 0.045 + i * 2) * mv;
    (r.beacon.material as THREE.MeshBasicMaterial).color.setScalar(0).add(new THREE.Color(1, 0.55, 0.06).multiplyScalar(1.2 + 2.6 * (0.5 + 0.5 * Math.sin(f * 0.5 + i))));
  }
}
