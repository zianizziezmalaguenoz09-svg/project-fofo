// Rounded 1970s American cars (generic, no logos, no text). Front = +z, width along x. Local origin on the ground, centre of the car.
// v3: lofted (rounded cross-section) body with real wheel-arch notches, tapered glasshouse loft with tube pillars, bevelled chrome bumpers,
// lathe wheels (tyre with tread grooves, whitewall, hubcap, lug nuts), tail lights, grille bars, headlight domes, mirrors, door handles.
// Car70.setCrush(c, bounce) dents the roof (hero car): the dent is monotonic and the suspension bounce is one short, heavily damped settle.
import * as THREE from "three";
import { P, L, mesh, gridGeo, M4, E, bevBox, detail, bake, merge, tubeP, lathe } from "./util";
import { ctex } from "../paint";

export type Car70Opts = { paint: string; roof?: string; stripe?: string; kind?: 0 | 1 | 2; glossy?: boolean; hero?: boolean; seed?: number; bow?: boolean };
const crackTex = () => ctex("w_crack", 256, 256, (g, r) => {
  g.clearRect(0, 0, 256, 256); g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineCap = "round";
  const cx = 128, cy = 120;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283 + r() * 0.3; let x = cx, y = cy; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { const l = 12 + r() * 22; x += Math.cos(a + (r() - 0.5) * 0.5) * l; y += Math.sin(a + (r() - 0.5) * 0.5) * l; g.lineTo(x, y); } g.stroke(); }
  for (let k = 1; k < 5; k++) { g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * 6.283, rr = k * 26 + (r() - 0.5) * 10; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
});
const TAU = Math.PI * 2;
const ss = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** loft: rings of equal point count -> smooth indexed surface (rings[i][k]); wraps around k */
const loftGeo = (rings: THREE.Vector3[][], cols?: number[][]) => {
  const n = rings[0].length, pos: number[] = [], idx: number[] = [], uv: number[] = [], col: number[] = [];
  rings.forEach((r, i) => r.forEach((p, k) => { pos.push(p.x, p.y, p.z); uv.push(k / n, i / (rings.length - 1)); if (cols) col.push(...cols[i][k] ? [cols[i][k], cols[i][k], cols[i][k]] : [1, 1, 1]); }));
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n, c = (i + 1) * n + (k + 1) % n, d = (i + 1) * n + k; idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); if (cols) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const wheelGeos = (() => {
  let c: { tyre: THREE.BufferGeometry; wall: THREE.BufferGeometry; rim: THREE.BufferGeometry; cap: THREE.BufferGeometry } | undefined;
  return () => c ??= {
    tyre: lathe([[0.2, -0.125], [0.3, -0.127], [0.352, -0.112], [0.368, -0.085], [0.372, -0.06], [0.363, -0.05], [0.363, -0.03], [0.372, -0.02], [0.374, 0], [0.372, 0.02], [0.363, 0.03], [0.363, 0.05], [0.372, 0.06], [0.368, 0.085], [0.352, 0.112], [0.3, 0.127], [0.2, 0.125]], 30).rotateZ(Math.PI / 2),
    wall: new THREE.RingGeometry(0.235, 0.3, 28).rotateY(Math.PI / 2),
    rim: lathe([[0.2, 0.1], [0.235, 0.12], [0.2, 0.135], [0.0, 0.135]], 24).rotateZ(Math.PI / 2),
    cap: lathe([[0.0, 0.175], [0.04, 0.172], [0.1, 0.16], [0.17, 0.138], [0.19, 0.13], [0.0, 0.13]], 24).rotateZ(Math.PI / 2),
  };
})();
export const wheel70 = (white = true) => {
  const G = new THREE.Group(), gg = wheelGeos(), tyre = L("#18181c", {}, "c70tyre"), wall = L("#f4f1e6", {}, "c70wall"), chrome = E("#e4e8ee", { shin: 140, refl: 0.5, key: "c70chrome" }), nut = P("#8a8f98", 60, "#ffffff", "c70nut");
  G.add(mesh(gg.tyre, tyre));
  for (const s of [-1, 1]) {
    const sd = new THREE.Group(); sd.scale.x = s; G.add(sd);
    if (white) sd.add(mesh(gg.wall, wall, 0.1262, 0, 0, false));
    sd.add(mesh(gg.rim, chrome, 0, 0, 0, false), mesh(gg.cap, chrome, 0, 0, 0, false));
    const lugs = new THREE.Group(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; lugs.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 6).rotateZ(Math.PI / 2), nut, 0.15, Math.sin(a) * 0.085, Math.cos(a) * 0.085, false)); }
    sd.add(detail(lugs));
  }
  return G;
};
// body profile: t 0 = rear, 1 = nose
const bodyProfile = (kind: number) => (t: number) => {
  const deck = kind === 1 ? 0.99 : 1.0, hood = 0.97;
  let yt = t < 0.1 ? 0.9 + (deck - 0.9) * ss(0, 0.1, t) : t < 0.6 ? deck : deck + (hood - deck) * ss(0.6, 0.78, t);
  if (t > 0.9) yt -= 0.07 * ss(0.9, 1, t);
  return yt;
};
const bodyGeo = (kind: number, L_: number) => {
  const hl = L_ / 2, prof = bodyProfile(kind), wz = [hl - 1.0, -hl + 1.05], R = 0.44;
  const zs = new Set<number>();
  for (const e of [0, 0.012, 0.03, 0.06, 0.1, 0.16, 0.26, 0.4]) { zs.add(-hl + e); zs.add(hl - e); }
  for (const zw of wz) for (const d of [0, 0.1, 0.2, 0.3, 0.38, 0.45, 0.52, 0.62]) { zs.add(zw + d); zs.add(zw - d); }
  for (let z = -hl + 0.8; z < hl - 0.8; z += 0.55) zs.add(Math.round(z * 100) / 100);
  const zl = [...zs].filter((z) => z >= -hl && z <= hl).sort((a, b) => a - b);
  const rings: THREE.Vector3[][] = [], cols: number[][] = [];
  for (const z of zl) {
    const t = (z + hl) / L_, u = Math.min(z + hl, hl - z), e = 0.36, kEnd = u < e ? Math.pow(1 - Math.pow((e - u) / e, 4), 0.25) : 1;
    const yt = prof(t), arch = Math.max(0, ...wz.map((zw) => Math.abs(z - zw) < R ? Math.sqrt(R * R - (z - zw) ** 2) : 0));
    const w = 1.0 + 0.025 * Math.sin(t * Math.PI) - 0.02 * ss(0.55, 1, t), wt = w * 0.9, yb = 0.26, rt = 0.13, B = arch > 0 ? 0.37 + arch : yb, rb = Math.min(0.12, Math.max(0.02, (yt - 0.08 - B) * 0.3)), ysh = Math.max(B + rb + 0.02, yt - 0.17);
    const bot = (x: number) => yb + (arch > 0 ? (0.37 + arch - yb) * ss(0.74, 0.8, Math.abs(x)) : 0);
    const hy = 0.5 * (yb + yt), sc = 0.55 + 0.45 * kEnd;
    const half: [number, number, number][] = []; // x, y, shade
    half.push([0, bot(0), 0.35], [w * 0.4, bot(w * 0.4), 0.35], [0.66, bot(0.66), 0.35], [0.74, bot(0.74), 0.38], [0.8, bot(0.8), 0.4], [w - rb, bot(w - rb), 0.45]);
    for (const a of [-60, -30]) { const ar = (a * Math.PI) / 180, x = w - rb + rb * Math.cos(ar); half.push([x, bot(x) + rb * (1 + Math.sin(ar)), 0.55 + (a + 60) / 60 * 0.3]); }
    half.push([w, bot(w) + rb, 1], [w, 0.5 * (bot(w) + rb + ysh), 1], [w, ysh, 1]);
    for (const a of [20, 45, 70]) { const ar = (a * Math.PI) / 180; half.push([wt - rt + (w - wt + rt) * Math.cos(ar), ysh + (yt - ysh) * Math.sin(ar), 1]); }
    half.push([wt - rt, yt, 1], [(wt - rt) * 0.5, yt + 0.012, 1], [0, yt + 0.02, 1]);
    const ring = [...half, ...half.slice(1, -1).reverse().map(([x, y, s]) => [-x, y, s] as [number, number, number])];
    rings.push(ring.map(([x, y]) => new THREE.Vector3(x * kEnd, hy + (y - hy) * sc, z)));
    cols.push(ring.map(([, , s]) => s));
  }
  return loftGeo(rings, cols);
};
const bodyCache = new Map<string, THREE.BufferGeometry>();
/** glasshouse: tapered loft (tumblehome + front/back rake) from beltline y=0 up to height h; returns geometry with local y from 0 */
const cabinGeo = (cabB: number, cabZ: number, topLen: number, topZ: number, h: number) => {
  const rings: THREE.Vector3[][] = [], NS = 7, N = 28;
  for (let i = 0; i <= NS; i++) {
    const s = i / NS, hw = 0.9 - 0.16 * Math.pow(s, 0.9), zf = (cabZ + cabB / 2) + ((topZ + topLen / 2) - (cabZ + cabB / 2)) * Math.pow(s, 0.85), zb = (cabZ - cabB / 2) + ((topZ - topLen / 2) - (cabZ - cabB / 2)) * Math.pow(s, 0.85), rc = 0.1 + 0.12 * s, y = h * s;
    const ring: THREE.Vector3[] = [], cx = 0, cz = (zf + zb) / 2, ew = hw, ed = (zf - zb) / 2;
    for (let k = 0; k < N; k++) { const a = (k / N) * TAU, c = Math.cos(a), sn = Math.sin(a), ex = Math.sign(c) * Math.pow(Math.abs(c), 0.32), ez = Math.sign(sn) * Math.pow(Math.abs(sn), 0.32); void rc; ring.push(new THREE.Vector3(cx + ex * ew, y, cz + ez * ed)); }
    rings.push(ring);
  }
  return loftGeo(rings);
};
const archTube = (xs: number, zw: number, up = 0.37) => { const pts: [number, number, number][] = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12); pts.push([xs, up + Math.sin(a) * 0.475, zw + Math.cos(a) * 0.475]); } return tubeP(pts, 0.026, 20, 6); };
export class Car70 {
  g = new THREE.Group(); private body = new THREE.Group(); private roof?: THREE.Mesh; private roofBase?: Float32Array; private glass?: THREE.Mesh; private pillars: THREE.Mesh[] = []; wheels: THREE.Group[] = [];
  private bow?: THREE.Group; private crackF?: THREE.Mesh; private crackR?: THREE.Mesh; private crush = -1; hero: boolean; roofY = 1.43; private bowBase = new THREE.Vector3();
  constructor(o: Car70Opts) {
    this.hero = !!o.hero; const kind = o.kind ?? 0, glossy = !!o.glossy || this.hero, seed = o.seed ?? 1;
    const paint = E(o.paint, { shin: glossy ? 140 : 60, refl: glossy ? 0.3 : 0.1, key: "c70p", vc: true }), roofM = o.roof ? E(o.roof, { shin: glossy ? 140 : 60, refl: glossy ? 0.3 : 0.1, key: "c70r" }) : E(o.paint, { shin: glossy ? 140 : 60, refl: glossy ? 0.3 : 0.1, key: "c70r" });
    const paintNV = E(o.paint, { shin: glossy ? 140 : 60, refl: glossy ? 0.3 : 0.1, key: "c70nv" }), stripe = L(o.stripe ?? "#f4efe0", {}, "c70s");
    const chrome = E("#e4e8ee", { shin: 150, refl: 0.55, key: "c70chrome" }), dark = L("#22232a", {}, "c70dark"), glass = E("#7fb4cf", { shin: 180, refl: 0.6, key: "c70glass", spec: "#ffffff" }), red = E("#c8242b", { shin: 120, refl: 0.2, key: "c70red" }), amber = E("#e9a23a", { shin: 100, refl: 0.2, key: "c70amber" }), plate = L("#f3f1e8", {}, "c70plate");
    const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.7, 1.3) }), bodyDark = L("#1b1b20", {}, "c70under");
    const g = this.g; g.add(this.body);
    const L_ = kind === 1 ? 5.5 : 5.2, hl = L_ / 2, WZ = [hl - 1.0, -hl + 1.05];
    const key = `${kind}`; let bg = bodyCache.get(key); if (!bg) { bg = bodyGeo(kind, L_); bodyCache.set(key, bg); }
    const parts: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4?][] = [], dets: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4?][] = [];
    parts.push([bg, paint]);
    parts.push([bevBox(1.5, 0.12, L_ - 0.7, 0.04, 2), bodyDark, M4(0, 0.24, 0)]);   // chassis pan
    // cabin
    const cabB = kind === 2 ? 1.9 : kind === 1 ? 3.0 : 2.4, cabZ = kind === 2 ? -0.3 : kind === 1 ? -0.45 : -0.15, topLen = cabB * 0.58, topZ = cabZ - (kind === 2 ? 0.15 : 0.08), top = this.roofY, bot = 0.96;
    const gm = new THREE.Mesh(cabinGeo(cabB, cabZ, topLen, topZ, top - bot), glass); gm.position.y = bot; gm.castShadow = true; this.glass = gm; this.body.add(gm);
    // pillars: smooth tubes up each corner + a B pillar, painted
    for (const sx of [-1, 1]) for (const [zb, zt, rr] of [[cabZ + cabB / 2, topZ + topLen / 2, 0.045], [cabZ - cabB / 2, topZ - topLen / 2, 0.06], [cabZ + (kind === 1 ? 0.2 : 0.05), topZ + 0.05, 0.04]] as const) {
      const ex = (s: number) => 0.9 - 0.16 * Math.pow(s, 0.9) - 0.01, pts: [number, number, number][] = []; for (let i = 0; i <= 6; i++) { const s = i / 6; pts.push([sx * ex(s) * (zb === cabZ + (kind === 1 ? 0.2 : 0.05) ? 0.97 : 0.9), bot + (top - bot) * s, zb + (zt - zb) * Math.pow(s, 0.85)]); }
      const p = new THREE.Mesh(tubeP(pts, rr, 12, 6), roofM); p.castShadow = true; this.pillars.push(p); this.body.add(p);
    }
    // roof: dynamic grid (crushable)
    const RW = 0.8, RZ = topLen / 2 + 0.1, nx = 12, nz = 12;
    const rg = gridGeo(nx, nz, (u, v) => [(u - 0.5) * 2 * RW, 0, topZ + (v - 0.5) * 2 * RZ], true);
    this.roofBase = (rg.attributes.position as THREE.BufferAttribute).array.slice() as Float32Array;
    const rm = new THREE.Mesh(rg, roofM.clone()); (rm.material as THREE.Material).side = THREE.DoubleSide; rm.position.y = top; rm.castShadow = true; this.roof = rm; this.body.add(rm);
    parts.push([bevBox(1.66, 0.07, topLen + 0.12, 0.03, 2), roofM, M4(0, top - 0.04, topZ)]);
    // door seams, belt chrome, handles, mirrors, fuel cap, wheel-arch trim
    for (const sx of [-1, 1]) {
      parts.push([bevBox(0.03, 0.035, L_ - 0.6, 0.012, 1), chrome, M4(sx * 1.012, 0.9, 0)]);
      parts.push([bevBox(0.03, 0.09, L_ - 0.9, 0.012, 1), stripe, M4(sx * 1.02, 0.68, 0)]);
      for (const z of [cabZ + cabB / 2 - 0.25, cabZ - 0.2, cabZ - cabB / 2 + 0.1]) dets.push([new THREE.BoxGeometry(0.012, 0.5, 0.02), dark, M4(sx * 1.02, 0.62, z)]);
      for (const z of [cabZ + 0.55, cabZ - 0.55]) parts.push([bevBox(0.05, 0.035, 0.17, 0.014, 1), chrome, M4(sx * 1.035, 0.84, z)]);
      parts.push([bevBox(0.1, 0.1, 0.17, 0.04, 2), paintNV, M4(sx * 1.06, 1.03, cabZ + cabB / 2 + 0.06)], [new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6).rotateZ(Math.PI / 2), chrome, M4(sx * 0.99, 0.99, cabZ + cabB / 2 + 0.02)]);
      parts.push([new THREE.CylinderGeometry(0.075, 0.075, 0.02, 14).rotateZ(Math.PI / 2), chrome, M4(sx * 1.01, 0.88, -hl + 0.55)]);
      for (const zw of WZ) parts.push([archTube(sx * 1.0, zw), chrome]);
    }
    // front end: bumper (bent tube-ish bevel), grille with chrome bars, headlight domes, indicators, plate
    parts.push([bevBox(2.16, 0.17, 0.17, 0.07, 3), chrome, M4(0, 0.4, hl + 0.07)]);
    for (const sx of [-1, 1]) { parts.push([new THREE.SphereGeometry(0.075, 12, 8), chrome, M4(sx * 0.78, 0.4, hl + 0.17, 0, 0, 0, 1, 1, 1.4)]); parts.push([bevBox(0.22, 0.26, 0.05, 0.02, 1), chrome, M4(sx * 0.9, 0.52, hl + 0.02)]); }
    parts.push([bevBox(1.78, 0.34, 0.08, 0.03, 2), dark, M4(0, 0.7, hl - 0.07)]);
    for (let k = 0; k < 5; k++) parts.push([new THREE.CylinderGeometry(0.014, 0.014, 1.74, 6).rotateZ(Math.PI / 2), chrome, M4(0, 0.58 + k * 0.07, hl - 0.015)]);
    parts.push([bevBox(0.04, 0.38, 0.05, 0.015, 1), chrome, M4(0, 0.7, hl - 0.02)]);
    for (const sx of [-1, 1]) {
      const hl_ = new THREE.Group(); hl_.position.set(sx * 0.7, 0.8, hl - 0.04); this.body.add(hl_);
      hl_.add(mesh(new THREE.TorusGeometry(0.165, 0.03, 8, 22), chrome, 0, 0, 0.02, false), mesh(new THREE.SphereGeometry(0.15, 16, 10, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.5), E("#fff6d8", { shin: 200, refl: 0.5, key: "hlglass" }), 0, 0, 0.0, false), mesh(new THREE.SphereGeometry(0.07, 8, 6), lamp, 0, 0, 0.03, false));
      parts.push([bevBox(0.18, 0.08, 0.05, 0.02, 1), amber, M4(sx * 0.9, 0.55, hl - 0.04)]);
    }
    parts.push([bevBox(0.46, 0.14, 0.02, 0.008, 1), plate, M4(0, 0.4, hl + 0.17)]);
    // rear: bumper, tail-light lenses with ribs, reverse lamps, plate, exhaust tips
    parts.push([bevBox(2.16, 0.17, 0.17, 0.07, 3), chrome, M4(0, 0.4, -hl - 0.07)]);
    for (const sx of [-1, 1]) {
      parts.push([bevBox(0.5, 0.18, 0.05, 0.03, 2), red, M4(sx * 0.7, 0.84, -hl + 0.02)]);
      for (let k = 0; k < 4; k++) dets.push([new THREE.BoxGeometry(0.012, 0.15, 0.02), dark, M4(sx * (0.5 + k * 0.13), 0.84, -hl - 0.012)]);
      parts.push([new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12).rotateX(Math.PI / 2), E("#f6efe0", { shin: 120, refl: 0.3, key: "c70rev" }), M4(sx * 0.3, 0.84, -hl - 0.0)]);
      parts.push([new THREE.CylinderGeometry(0.04, 0.04, 0.2, 10).rotateX(Math.PI / 2), chrome, M4(sx * 0.6, 0.27, -hl - 0.12)]);
    }
    parts.push([bevBox(0.46, 0.14, 0.02, 0.008, 1), plate, M4(0, 0.68, -hl - 0.0)], [bevBox(1.2, 0.04, 0.03, 0.012, 1), chrome, M4(0, 0.95, -hl + 0.04)]);
    parts.push([new THREE.CylinderGeometry(0.012, 0.012, 1.0, 6), dark, M4(0.82, 1.35, cabZ - cabB / 2 + 0.2)]);
    if (kind === 1) for (const sx of [-0.55, 0.55]) parts.push([bevBox(0.04, 0.045, 1.8, 0.015, 1), chrome, M4(sx, top + 0.07, topZ)], [bevBox(0.04, 0.09, 0.04, 0.012, 1), chrome, M4(sx, top + 0.04, topZ + 0.8)]);
    if (kind === 2) parts.push([bevBox(0.6, 0.06, 0.9, 0.03, 2), paintNV, M4(0, 1.02, hl - 1.4)]);
    const sg = bake(parts); sg.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); this.body.add(sg);
    if (dets.length) this.body.add(detail(bake(dets, false)));
    // wheels
    for (const [sx, z] of [[1, WZ[0]], [-1, WZ[0]], [1, WZ[1]], [-1, WZ[1]]] as const) { const w = wheel70(true); w.position.set(sx * 0.93, 0.37, z); if (sx < 0) w.rotation.y = Math.PI; this.g.add(w); this.wheels.push(w); }
    if (this.hero) { // crack decals on glass
      const cm = new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide, color: new THREE.Color(1.6, 1.6, 1.8), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const mk = (w: number, h: number) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), cm.clone());
      this.crackF = mk(1.5, Math.hypot(0.5, 0.45)); this.crackR = mk(1.5, Math.hypot(0.5, 0.45));
      for (const c of [this.crackF, this.crackR]) { c.layers.set(3); this.body.add(c); }
      this.crackF.position.set(0, (bot + top) / 2 + 0.01, (cabZ + cabB / 2 + topZ + topLen / 2) / 2 + 0.01); this.crackR.position.set(0, (bot + top) / 2 + 0.01, (cabZ - cabB / 2 + topZ - topLen / 2) / 2 - 0.01);
      this.crackF.rotation.set(-(Math.PI / 2 - Math.atan2(0.5, 0.45)), 0, 0); this.crackR.rotation.set(Math.PI / 2 - Math.atan2(0.5, 0.45), Math.PI, 0);
    }
    if (o.bow) { this.bow = this.makeBow(); this.bowBase.set(0, top + 0.02, topZ + 0.1); this.bow.position.copy(this.bowBase); this.body.add(this.bow); }
    void seed; void merge;
  }
  private makeBow() {
    const G = new THREE.Group(), rib = P("#f6f4ee", 70, "#ffffff", "ribbon"), gold = P("#e8b43c", 100, "#fff2c0", "ribgold"), ribD = L("#d8d4c6", {}, "ribd");
    const loop = (sgn: number, ph: number) => { const gg = new THREE.Mesh(gridGeo(14, 4, (u, v) => { const a = u * Math.PI * 2, rx = 0.52 + 0.04 * Math.sin(u * 12 + ph), x = sgn * (0.12 + (1 - Math.cos(a)) * rx * 0.5), y = Math.sin(a) * 0.36 * (0.9 + 0.2 * Math.sin(ph)), z = (v - 0.5) * 0.3 + Math.sin(a) * 0.04; return [x, 0.2 + y * 0.9 + (1 - Math.cos(a)) * 0.07, z]; }, sgn > 0), rib); gg.material = (rib as THREE.MeshPhongMaterial).clone(); (gg.material as THREE.Material).side = THREE.DoubleSide; gg.castShadow = true; return gg; };
    G.add(loop(1, 0.4), loop(-1, 1.7), loop(1, 3), loop(-1, 5)); G.children.forEach((c, i) => { c.rotation.y = (i > 1 ? 0.5 : 0) * (i % 2 ? -1 : 1); c.scale.set(1, i > 1 ? 0.8 : 1, 1); });
    G.add(mesh(new THREE.SphereGeometry(0.13, 12, 10), gold, 0, 0.2, 0));
    const tail = (sx: number, rot: number) => { const t = new THREE.Mesh(gridGeo(6, 8, (u, v) => [(u - 0.5) * 0.2, -v * 0.62 * (1 + 0.1 * u), 0.03 * Math.sin(v * 8)], false), (ribD as THREE.Material)); (t.material as THREE.Material) = (rib as THREE.MeshPhongMaterial).clone(); (t.material as THREE.Material).side = THREE.DoubleSide; t.position.set(sx * 0.1, 0.16, 0.05); t.rotation.z = rot; return t; };
    G.add(tail(1, 0.55), tail(-1, -0.65));
    G.scale.setScalar(1.35);
    return G;
  }
  /** Wheels roll with the distance travelled: rotation = d / radius (call with the metres driven; sign + = forward). */
  roll(distance: number) { this.wheels.forEach((w) => { w.rotation.x = distance / 0.37; }); }
  /** crush 0..1 (1 = fully dented; may overshoot to 1.1). bounce = body y offset + pitch + bow flop (0..1). The dent only ever deepens; the body does one short damped settle. */
  setCrush(c: number, bounce?: { y: number; pitch: number; bow: number }) {
    if (bounce) { this.body.position.y = bounce.y; this.body.rotation.x = bounce.pitch; }
    if (!this.roof || !this.roofBase) return;
    if (Math.abs(c - this.crush) > 1e-4) {
      this.crush = c; const rg = this.roof.geometry as THREE.BufferGeometry, p = rg.attributes.position as THREE.BufferAttribute, b = this.roofBase;
      for (let i = 0; i < p.count; i++) {
        const x = b[i * 3], z = b[i * 3 + 2], ux = x / 0.8, vz = (b[i * 3 + 2] - (b[2] + b[b.length - 1]) / 2) / (Math.abs(b[b.length - 1] - b[2]) / 2 || 1);
        const edge = Math.max(Math.abs(ux), Math.abs(vz)), bowl = Math.max(0, 1 - (ux * ux * 1.05 + vz * vz * 1.2)), rim = Math.exp(-(((edge - 0.78) / 0.14) ** 2));
        const d = -0.5 * c * (bowl ** 0.8) + 0.07 * c * rim + 0.03 * c * Math.sin(ux * 9 + vz * 7) * bowl;
        p.setXYZ(i, x, d, z);
      }
      p.needsUpdate = true; rg.computeVertexNormals();
      this.glass!.scale.y = 1 - 0.3 * c; this.glass!.scale.x = 1 + 0.07 * c;
      this.pillars.forEach((q) => { q.scale.y = 1 - 0.26 * c; });
      if (this.crackF) { const o = Math.min(1, Math.max(0, (c - 0.15) / 0.5)); (this.crackF.material as THREE.MeshBasicMaterial).opacity = o; (this.crackR!.material as THREE.MeshBasicMaterial).opacity = o; }
      if (this.bow) this.bow.position.set(this.bowBase.x, this.bowBase.y - 0.45 * c, this.bowBase.z);
    }
    if (this.bow) { const f = bounce?.bow ?? 0; this.bow.rotation.set(0.6 * f * 0.5, 0.2 * f, 0.9 * f); this.bow.position.y = this.bowBase.y - 0.45 * this.crush - 0.06 * f; }
  }
}
export const COLORS70 = ["#8aa23a", "#e0a52a", "#5fb4e0", "#d9622b", "#f2e8c6", "#2fa59a", "#8b5a35", "#e07b1f", "#c8b032", "#6b8fd0"];
