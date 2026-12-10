// London street dressing + ambient motion (pure functions of frame): furniture, traffic + bus, pigeons, swaying trees,
// fluttering awning, hanging baskets, flags, chimney smoke; plus pan + egg props and the beam extras (motes, hot core, scorch, smoke).
import * as THREE from "three";
import { ctex } from "../paint";
import { NOINK } from "../ink";
import { inTheWay } from "../build";
import { Car } from "./car";
import { V, L, P, mat, glow, box, mesh, lathe, Batch, M4, gridGeo, hsh, smooth, clamp01, taperTube } from "./util";

const free = (x: number, z: number, hw: number, h: number, hd = hw) => !inTheWay(x - hw, x + hw, 0, h, z - hd, z + hd);

// ---------------- static furniture (merged) ----------------
export const buildFurniture = (parent: THREE.Object3D) => {
  const b = new Batch();
  const red = L("#c4262e", {}, "red"), dk = L("#2b2f37", {}, "dkp"), glassM = L("#8fb7cf", {}, "glp"), steel = P("#9aa2ab", 60, "#ffffff", "steel"), wood = L("#8a5a38", {}, "wood"), green = L("#2f6a4a", {}, "grn");
  const put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0) => b.add(g, m, M4(x, y, z, 0, ry, 0));
  const lamp = (x: number, z: number, ry: number) => { // curved-arm lamp post with lantern
    const pts = [V(0, 0, 0), V(0, 3, 0), V(0, 5, 0), V(0.35, 5.5, 0), V(1.0, 5.65, 0), V(1.5, 5.55, 0)];
    b.add(taperTube(new THREE.CatmullRomCurve3(pts), (t) => 0.11 - 0.05 * t, 22, 8), dk, M4(x, 0, z, 0, ry, 0));
    b.add(new THREE.CylinderGeometry(0.2, 0.26, 0.5, 10), dk, M4(x, 0.25, z, 0, ry, 0));
    const c = Math.cos(ry), s = Math.sin(ry);
    b.add(new THREE.SphereGeometry(0.22, 10, 8).scale(1.6, 0.7, 1), mat("lant", () => glow(1.9, 1.7, 1.2)), M4(x + 1.5 * c, 5.4, z - 1.5 * s));
  };
  const bollard = (x: number, z: number) => { put(lathe([[0, 0], [0.13, 0], [0.12, 0.7], [0.15, 0.85], [0.11, 0.92], [0, 0.95]], 12), dk, x, 0, z); put(new THREE.CylinderGeometry(0.125, 0.125, 0.06, 12), L("#e8e4d8", {}, "wt"), x, 0.78, z); };
  const phone = (x: number, z: number, ry: number) => { // red phone box, text-free
    const g = new THREE.Group();
    g.add(box(1.0, 0.25, 1.0, red, 0, 0.125, 0)); g.add(box(1.0, 0.15, 1.0, red, 0, 2.3, 0));
    for (const [dx, dz] of [[-0.46, -0.46], [0.46, -0.46], [-0.46, 0.46], [0.46, 0.46]]) g.add(box(0.08, 2.2, 0.08, red, dx, 1.2, dz));
    for (const k of [0, 1, 2, 3]) { const a = k * Math.PI / 2; g.add(mesh(new THREE.BoxGeometry(0.84, 1.8, 0.03), glassM, Math.sin(a) * 0.47, 1.25, Math.cos(a) * 0.47, false)); g.children[g.children.length - 1].rotation.y = a; }
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.5, 0.3, 4, 1).rotateY(Math.PI / 4), red, 0, 2.55, 0));
    g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrixWorld(true); b.addObject(g, new THREE.Matrix4());
  };
  const post = (x: number, z: number) => { put(lathe([[0, 0], [0.3, 0], [0.28, 1.1], [0.3, 1.3], [0.2, 1.45], [0, 1.5]], 14), red, x, 0, z); put(new THREE.BoxGeometry(0.28, 0.05, 0.02), dk, x + 0.0, 1.0, z + 0.29); };
  const bench = (x: number, z: number, ry: number) => { const g = new THREE.Group(); for (let k = 0; k < 4; k++) g.add(box(1.6, 0.04, 0.09, wood, 0, 0.46, -0.15 + k * 0.1)); for (let k = 0; k < 3; k++) g.add(box(1.6, 0.04, 0.09, wood, 0, 0.75 + k * 0.1, -0.2).rotateX?.(0.2) ?? box(1,1,1,wood)); for (const dx of [-0.7, 0.7]) g.add(box(0.05, 0.45, 0.45, dk, dx, 0.22, 0)); g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrixWorld(true); b.addObject(g, new THREE.Matrix4()); };
  const shelter = (x: number, z: number) => { const g = new THREE.Group(); g.add(box(3.2, 0.1, 1.4, steel, 0, 2.5, 0)); for (const dx of [-1.55, 1.55]) g.add(box(0.07, 2.5, 0.07, steel, dx, 1.25, -0.6)); g.add(mesh(new THREE.BoxGeometry(3.1, 2.1, 0.03), glassM, 0, 1.3, -0.62, false)); g.add(box(1.8, 0.05, 0.4, wood, 0, 0.5, -0.4)); g.position.set(x, 0, z); g.updateMatrixWorld(true); b.addObject(g, new THREE.Matrix4()); put(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6), steel, x + 2.3, 1.6, z + 0.3); };
  const cone = (x: number, z: number) => { put(new THREE.ConeGeometry(0.17, 0.6, 12).translate(0, 0.3, 0), L("#ff6a1a", {}, "cone"), x, 0.04, z); put(new THREE.BoxGeometry(0.4, 0.04, 0.4), L("#ff6a1a", {}, "cone"), x, 0.02, z); put(new THREE.CylinderGeometry(0.1, 0.12, 0.08, 10).translate(0, 0.35, 0), L("#f4f0e6", {}, "cw"), x, 0, z); };
  const planter = (x: number, z: number) => { put(new THREE.CylinderGeometry(0.55, 0.45, 0.6, 12).translate(0, 0.3, 0), L("#9a8470", {}, "pl"), x, 0, z); put(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 12).translate(0, 0.6, 0), L("#4a3426", {}, "soil"), x, 0, z); };
  const manhole = (x: number, z: number) => put(new THREE.CylinderGeometry(0.42, 0.42, 0.015, 20).translate(0, 0.012, 0), L("#3d3a38", {}, "mh"), x, 0, z);
  const drain = (x: number, z: number) => put(new THREE.BoxGeometry(0.7, 0.012, 0.18).translate(0, 0.01, 0), L("#2a2826", {}, "dr"), x, 0, z);
  // spots (checked against every shot's sight lines; blocked ones are dropped)
  const sp = (x: number, z: number, hw: number, h: number, fn: () => void) => { if (free(x, z, hw, h)) fn(); };
  for (const lx of [-96, -72, -48, 48, 72, 96]) sp(lx, 6.9, 0.4, 5.7, () => lamp(lx, 6.9, 0));
  for (const lx of [-84, -60, 60, 84]) sp(lx, -6.9, 0.4, 5.7, () => lamp(lx, -6.9, Math.PI));
  for (let i = 0; i < 14; i++) { const x = -58 + i * 9; sp(x, 4.4, 0.2, 1, () => bollard(x, 4.4)); }
  sp(-32, 5.6, 0.7, 3, () => phone(-32, 5.6, Math.PI)); sp(40, 5.9, 0.7, 3, () => phone(40, 5.9, Math.PI)); sp(-20, 5.5, 0.4, 1.6, () => post(-20, 5.5)); sp(54, 5.6, 0.4, 1.6, () => post(54, 5.6));
  sp(-44, 5.8, 1.7, 2.6, () => shelter(-44, 5.8)); sp(66, 5.8, 1.7, 2.6, () => shelter(66, 5.8));
  for (const [x, z] of [[-26, 5.3], [30, 5.3], [-38, -5.6], [36, -5.6]]) sp(x, z, 0.9, 1.2, () => bench(x, z, z > 0 ? Math.PI : 0));
  for (const [x, z] of [[-14, 4.9], [-50, -5], [60, -5]]) sp(x, z, 0.5, 1, () => planter(x, z));
  for (let i = 0; i < 7; i++) { const x = 44 + i * 1.8; sp(x, -3.6, 0.2, 0.7, () => cone(x, -3.6)); }
  for (const [x, z] of [[-24, 0], [-8, 1.5], [18, 0.5], [34, 0], [-66, 1]]) sp(x, z, 0.5, 0.1, () => manhole(x, z));
  for (let x = -70; x < 70; x += 14) { sp(x, 3.9, 0.4, 0.1, () => drain(x, 3.9)); sp(x + 7, -3.9, 0.4, 0.1, () => drain(x + 7, -3.9)); }
  b.build(parent, true);
};

// ---------------- animated trees + hanging baskets ----------------
export class Trees {
  g = new THREE.Group(); private items: { grp: THREE.Group; ph: number; a: number }[] = [];
  constructor() {
    const bark = L("#7a5236", {}, "bark2"); const leaves = ["#4c9a37", "#5aa83c", "#69b545", "#3f8f3c"].map((c, i) => L(c, {}, "lf" + i));
    const spots: [number, number, number][] = [[-64, 6.2, 6], [-18, 6.4, 7], [26, 6.4, 6.4], [62, 6.2, 7], [90, 6.3, 6.5], [-92, 6.3, 7], [-30, -6.3, 5.5], [34, -6.4, 6]];
    this.addBaskets();
    spots.forEach(([x, z, h], k) => {
      if (inTheWay(x - 2.2, x + 2.2, 0, h + 1, z - 2.2, z + 2.2)) return;
      const t = new THREE.Group(); t.position.set(x, 0, z);
      t.add(mesh(new THREE.CylinderGeometry(0.14, 0.24, h * 0.5, 8).translate(0, h * 0.25, 0), bark));
      t.add(mesh(new THREE.CylinderGeometry(0.1, 0.24, 0.1, 8).translate(0, 0.05, 0), L("#2b2f37", {}, "grate")));
      const can = new THREE.Group(); can.position.y = h * 0.5; t.add(can);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28 + k, rr = i ? 1.2 : 0; can.add(mesh(new THREE.SphereGeometry(1.15 + 0.35 * hsh(i, k), 12, 9), leaves[(i + k) % 4], Math.cos(a) * rr, 0.9 + (i % 3) * 0.55, Math.sin(a) * rr)); }
      this.g.add(t); this.items.push({ grp: can, ph: hsh(k, 4) * 6, a: 0.02 });
    });
  }
  private baskets: THREE.Group[] = [];
  addBaskets() {
    const pot = L("#7a4a2a", {}, "bsk"), fl = ["#ff5a8a", "#ffd23f", "#ff8a3a", "#b46cff"].map((c, i) => L(c, {}, "fl" + i)), lf = L("#3f8f3c", {}, "bl");
    for (const lx of [-96, -72, -48, 48, 72, 96]) { if (inTheWay(lx - 0.6, lx + 0.6, 2.5, 4, 6.2, 7.6)) continue; const g = new THREE.Group(); g.position.set(lx, 3.9, 6.9);
      const sw = new THREE.Group(); sw.position.y = 0.2; g.add(sw); sw.add(mesh(new THREE.SphereGeometry(0.3, 12, 8, 0, 6.283, Math.PI / 2, Math.PI / 2).translate(0, -0.3, 0), pot));
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; sw.add(mesh(new THREE.SphereGeometry(0.13, 7, 6), i % 3 === 0 ? lf : fl[(i + (lx > 0 ? 1 : 0)) % 4], Math.cos(a) * 0.22, -0.28 + 0.05 * (i % 2), Math.sin(a) * 0.22, false)); }
      sw.add(mesh(new THREE.SphereGeometry(0.17, 8, 6), fl[0], 0, -0.2, 0, false)); this.baskets.push(sw); this.g.add(g); }
  }
  update(f: number) { this.baskets.forEach((b, i) => { b.rotation.z = 0.08 * Math.sin(f * 0.1 + i); b.rotation.x = 0.05 * Math.sin(f * 0.07 + i * 2); }); for (const it of this.items) { it.grp.rotation.z = it.a * Math.sin(f * 0.07 + it.ph) + 0.01 * Math.sin(f * 0.19 + it.ph); it.grp.rotation.x = 0.7 * it.a * Math.sin(f * 0.057 + it.ph * 2); } }
}

// ---------------- traffic + bus ----------------
const busTex = () => ctex("busT", 8, 8, (g) => { g.fillStyle = "#c4262e"; g.fillRect(0, 0, 8, 8); });
const makeBus = () => {
  const G = new THREE.Group(), red = L("#cc2a30", {}, "busR"), win = P("#bcd9e8", 80, "#ffffff", "busW"), dk = L("#1b1c20", {}, "busD"), cream = L("#efe6cc", {}, "busC");
  for (const y0 of [0.45, 2.35]) G.add(mesh(new THREE.BoxGeometry(8.6, 1.9, 2.5), red, 0, y0 + 0.95, 0));
  G.add(mesh(new THREE.BoxGeometry(8.7, 0.2, 2.55), cream, 0, 2.3, 0));
  for (const s of [-1, 1]) for (const y of [1.45, 3.35]) for (let k = 0; k < 6; k++) G.add(mesh(new THREE.BoxGeometry(1.1, 0.75, 0.04), win, -3.4 + k * 1.36, y, s * 1.27, false));
  G.add(mesh(new THREE.BoxGeometry(0.04, 0.9, 2.2), win, 4.32, 1.5, 0, false), mesh(new THREE.BoxGeometry(0.04, 0.8, 2.2), win, 4.32, 3.4, 0, false));
  for (const x of [-2.9, 2.9]) for (const s of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16).rotateX(Math.PI / 2), dk, x, 0.5, s * 1.2); G.add(w); G.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.32, 10).rotateX(Math.PI / 2), P("#b8c0c8", 60), x, 0.5, s * 1.2, false)); }
  void busTex;
  return G;
};
type Veh = { car?: Car; g: THREE.Group; x0: number; v: number; z: number; dir: number; win: [number, number][] };
export class Traffic {
  g = new THREE.Group(); private veh: Veh[] = [];
  constructor() {
    const mk = (g: THREE.Group | Car, x0: number, v: number, z: number, dir: number, win: [number, number][]) => { const car = g instanceof Car ? g : undefined, gg = car ? car.group : (g as THREE.Group); gg.rotation.y = dir > 0 ? 0 : Math.PI; this.g.add(gg); this.veh.push({ car, g: gg, x0, v, z, dir, win }); };
    // far lanes only, and only in shots whose camera sits far from the lane (wide / aerial) so nothing crosses a hero
    const WIDE: [number, number][] = [[79, 110], [835, 905], [1190, 1320]];
    mk(new Car({ paint: "#c9a227" }), -60, 0.36, 0.7, 1, WIDE);
    mk(makeBus(), 90, -0.30, 0.9, -1, WIDE);
    mk(new Car({ paint: "#8b2c3a" }), 40, -0.4, 0.8, -1, WIDE);
    mk(new Car({ paint: "#d9d6cc" }), -20, 0.33, 0.9, 1, WIDE);
    for (const [x, z, ry, c] of [[-35, -2.6, 0, "#2d6a4f"], [-48, 2.8, Math.PI, "#b3bec8"], [24, -2.7, 0, "#7a2f6b"], [58, 2.8, Math.PI, "#d1782a"]] as [number, number, number, string][]) {
      if (inTheWay(x - 2.7, x + 2.7, 0, 1.7, z - 1.1, z + 1.1)) continue;
      const c2 = new Car({ paint: c }); c2.group.position.set(x, 0, z); c2.group.rotation.y = ry; this.g.add(c2.group);
    }
  }
  update(f: number) {
    for (const v of this.veh) {
      const on = v.win.some(([a, b]) => f >= a && f < b); v.g.visible = on;
      if (!on) continue;
      const span = 180; let x = ((v.x0 + v.v * f + span / 2) % span + span) % span - span / 2;
      v.car?.spinOnly(x / 0.34 * (v.dir > 0 ? 1 : -1)); v.g.position.set(x, 0, v.z); v.g.position.y = 0.012 * Math.sin(f * 0.8 + v.x0);
    }
  }
}

// ---------------- pigeons ----------------
export class Pigeons {
  g = new THREE.Group(); private birds: { grp: THREE.Group; head: THREE.Mesh; wl: THREE.Mesh; wr: THREE.Mesh; x: number; z: number; fly: number; ph: number }[] = [];
  constructor() {
    const bd = L("#8a93a3", {}, "pg"), hd = L("#5f6b86", {}, "pgh"), bk = L("#e0a030", {}, "pgb"), nk = L("#4d9a8a", {}, "pgn");
    const spots: [number, number, number][] = [[-30, 5.4, 900], [-33, 5.7, 900], [-28.5, 5.2, 905], [25, 5.5, 1230], [27, 5.2, 1230], [-12, -6, 290], [41, -6.2, 1200], [43, -5.8, 1200], [-56, 5.2, 120]];
    spots.forEach(([x, z, fly], i) => {
      if (inTheWay(x - 0.4, x + 0.4, 0, 0.5, z - 0.4, z + 0.4)) return;
      const grp = new THREE.Group(), body = mesh(new THREE.SphereGeometry(0.1, 10, 8).scale(1.5, 1, 1), bd, 0, 0.17, 0);
      const head = mesh(new THREE.SphereGeometry(0.055, 8, 6), nk, 0.13, 0.27, 0); head.add(mesh(new THREE.ConeGeometry(0.018, 0.05, 5).rotateZ(-Math.PI / 2), bk, 0.055, -0.005, 0, false));
      const tail = mesh(new THREE.ConeGeometry(0.05, 0.16, 5).rotateZ(Math.PI / 2), hd, -0.19, 0.17, 0);
      const wl = mesh(new THREE.BoxGeometry(0.14, 0.015, 0.1).translate(-0.04, 0, 0.06), hd, 0, 0.21, 0.06), wr = mesh(new THREE.BoxGeometry(0.14, 0.015, 0.1).translate(-0.04, 0, -0.06), hd, 0, 0.21, -0.06);
      grp.add(body, head, tail, wl, wr, mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 4), bk, 0.02, 0.04, 0.03, false), mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 4), bk, 0.02, 0.04, -0.03, false));
      grp.rotation.y = hsh(i, 3) * 6.28; this.g.add(grp); this.birds.push({ grp, head, wl, wr, x, z, fly, ph: hsh(i, 9) * 6 });
    });
  }
  update(f: number) {
    for (const b of this.birds) {
      const t = f - b.fly, g = b.grp;
      if (t < 0) { g.visible = true; g.position.set(b.x, 0, b.z); g.position.y = 0; b.head.rotation.z = Math.max(0, Math.sin(f * 0.4 + b.ph)) * 0.9; b.head.position.y = 0.27 - 0.05 * Math.max(0, Math.sin(f * 0.4 + b.ph)); b.wl.rotation.x = b.wr.rotation.x = 0; }
      else if (t < 70) { g.visible = true; const u = t / 70; g.position.set(b.x + 6 * u * Math.cos(b.ph), 0.1 + 9 * u * u + 0.15 * Math.sin(t * 0.9), b.z + 5 * u * Math.sin(b.ph)); g.rotation.y = -b.ph; b.wl.rotation.x = 0.9 * Math.sin(t * 1.5); b.wr.rotation.x = -0.9 * Math.sin(t * 1.5); b.head.rotation.z = 0; }
      else g.visible = false;
    }
  }
}

// ---------------- sky life + roof flags + awning flutter + baskets ----------------
export const makeFlag = (col: string) => {
  const G = new THREE.Group(); G.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.4, 6).translate(0, 1.7, 0), L("#3a3d44", {}, "fp")));
  const geo = gridGeo(8, 3, (u, v) => [u * 1.5, 3.3 - v * 0.9, 0]);
  const fl = new THREE.Mesh(geo, L(col, { side: THREE.DoubleSide }, "flag")); fl.castShadow = true; G.add(fl);
  const base = (geo.attributes.position.array as Float32Array).slice();
  (G as THREE.Group & { wave: (f: number, ph: number) => void }).wave = (f, ph) => { const P_ = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P_.count; i++) { const x = base[i * 3]; P_.setZ(i, Math.sin(x * 3.2 - f * 0.3 + ph) * 0.15 * x); } P_.needsUpdate = true; geo.computeVertexNormals(); };
  return G as THREE.Group & { wave: (f: number, ph: number) => void };
};
export class Birds {
  g = new THREE.Group(); private b: { m: THREE.Group; l: THREE.Mesh; r: THREE.Mesh; ph: number }[] = [];
  constructor() {
    const m = mat("birdM", () => new THREE.MeshBasicMaterial({ color: "#2a2a33", side: THREE.DoubleSide }));
    for (let i = 0; i < 7; i++) { const G = new THREE.Group(), l = mesh(new THREE.PlaneGeometry(0.5, 0.18).translate(-0.25, 0, 0), m, 0, 0, 0, false), r = mesh(new THREE.PlaneGeometry(0.5, 0.18).translate(0.25, 0, 0), m, 0, 0, 0, false); G.add(l, r); G.layers.set(NOINK); l.layers.set(NOINK); r.layers.set(NOINK); this.g.add(G); this.b.push({ m: G, l, r, ph: hsh(i, 1) * 6 }); }
  }
  update(f: number) { this.b.forEach((o, i) => { const u0 = f * 0.004 * (1 + 0.2 * hsh(i, 2)) + hsh(i, 5), u = u0 - Math.floor(u0); o.m.position.set(-140 + u * 280, 38 + 14 * hsh(i, 3) + 3 * Math.sin(f * 0.02 + i), -60 - 40 * hsh(i, 4)); o.m.rotation.y = 0; const w = Math.sin(f * 0.4 + o.ph) * 0.7; o.l.rotation.z = w; o.r.rotation.z = -w; o.m.scale.setScalar(2.2); }); }
}

// ---------------- pan + egg ----------------
export const makePan = () => {
  const G = new THREE.Group(), pm = P("#2c2c33", 40, "#9fa4b0", "pan"), rv = P("#c8ccd2", 90, "#ffffff", "rivet");
  const dish = new THREE.Mesh(lathe([[0, 0.0], [0.2, 0.0], [0.26, 0.012], [0.3, 0.045], [0.315, 0.08], [0.3, 0.082], [0.285, 0.056], [0.24, 0.032], [0.19, 0.022], [0, 0.022]], 32), pm); dish.castShadow = true; G.add(dish);
  const hp = new THREE.CatmullRomCurve3([V(-0.28, 0.07, 0), V(-0.5, 0.09, 0), V(-0.75, 0.13, 0), V(-0.95, 0.16, 0)]);
  G.add(new THREE.Mesh(taperTube(hp, (t) => 0.034 - 0.008 * t, 10, 8, 0.5), pm));
  for (const x of [-0.36, -0.44]) G.add(mesh(new THREE.SphereGeometry(0.014, 8, 6), rv, x, 0.103, 0, false));
  G.add(mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 10).rotateX(Math.PI / 2), pm, -0.96, 0.15, 0, false));
  return G;
};
export class Egg {
  g = new THREE.Group(); private white: THREE.Mesh; private yolk: THREE.Mesh; private edge: THREE.Mesh; private shells: THREE.Mesh[] = []; private whole: THREE.Mesh;
  constructor() {
    const wm = mat("eggW", () => new THREE.MeshLambertMaterial({ color: "#e3ece8" })), ym = mat("eggY", () => new THREE.MeshLambertMaterial({ color: "#f5ae18" })), em = mat("eggE", () => new THREE.MeshLambertMaterial({ color: "#a8662a" })), sm = L("#f3e9d6", { side: THREE.DoubleSide }, "shell");
    const blob = (r: number) => gridGeo(24, 6, (u, v) => { const a = u * 6.283, rr = r * v * (1 + 0.16 * Math.sin(3 * a + 1) + 0.09 * Math.sin(5 * a + 2)); return [Math.cos(a) * rr, 0.012 + 0.02 * (1 - v * v), Math.sin(a) * rr]; }, true);
    this.white = new THREE.Mesh(blob(0.17), wm); this.edge = new THREE.Mesh(gridGeo(24, 1, (u, v) => { const a = u * 6.283, rr = 0.17 * (1 + 0.16 * Math.sin(3 * a + 1) + 0.09 * Math.sin(5 * a + 2)) * (0.96 + 0.06 * v); return [Math.cos(a) * rr, 0.01 + 0.012 * v, Math.sin(a) * rr]; }, true), em);
    this.yolk = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10).scale(1, 0.62, 1), ym); this.yolk.position.set(0.02, 0.025, -0.01);
    for (const s of [1, -1]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.2, 1), sm); h.visible = false; this.shells.push(h); this.g.add(h); void s; }
    this.whole = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10).scale(1, 1.3, 1), sm); this.whole.visible = false;
    this.g.add(this.white, this.edge, this.yolk, this.whole);
    this.g.traverse((o) => { (o as THREE.Mesh).castShadow = false; });
  }
  /** fried 0 raw .. 1 fried; show: 0..1 spread of the white (egg landing) */
  set(fried: number, spread = 1) {
    this.white.scale.set(spread, 1, spread); this.edge.scale.set(spread, 1, spread); this.yolk.scale.set(spread, spread, spread);
    (this.white.material as THREE.MeshLambertMaterial).color.set(fried < 0.5 ? "#dfe9e6" : "#fbf8ef").lerp(new THREE.Color("#fbf8ef"), smooth((fried - 0.3) / 0.5));
    (this.edge.material as THREE.MeshLambertMaterial).color.set("#e6d8b8").lerp(new THREE.Color("#b2702e"), smooth((fried - 0.3) / 0.6));
    this.yolk.position.y = 0.026 + 0.02 * (1 - smooth(fried));
  }
  crack(t: number) { // t<0: hidden; 0..1 whole egg hovering and splitting; shells fly apart
    this.whole.visible = false;
    this.shells.forEach((s, i) => { s.visible = t >= 0; if (t < 0) return; const k = smooth(t), d = i ? 1 : -1; s.position.set(0.06 * d * k, 0.35 - 0.3 * k * k, 0); s.rotation.set(Math.PI * (i ? 1 : 0) - 0.3 * d * k, 0, 0.9 * d * k * (i ? -1 : 1)); });
  }
  showSplit(on: boolean) { this.white.visible = this.edge.visible = this.yolk.visible = on; }
}

// ---------------- beam extras: dust motes, hot core, scorch, smoke ----------------
const softTex = () => ctex("softDot", 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const sootTex = () => ctex("sootT", 128, 128, (g, r) => { for (let i = 0; i < 30; i++) { const x = 64 + (r() - 0.5) * 60, y = 64 + (r() - 0.5) * 60, rd = 14 + r() * 30, gr = g.createRadialGradient(x, y, 0, x, y, rd); gr.addColorStop(0, "rgba(20,14,10,0.35)"); gr.addColorStop(1, "rgba(20,14,10,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } });
const hazeTex = () => ctex("hazeT", 64, 128, (g) => { const im = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const nx = Math.abs(x - 31.5) / 32, v = y / 127, a = Math.max(0, 1 - nx * nx) ** 2 * (1 - v) ** 1.2 * Math.min(1, v * 8) * 0.55; const i = (y * 64 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * a); } g.putImageData(im, 0, 0); });
const coreTex = () => ctex("coreT", 256, 32, (g) => { const im = g.createImageData(256, 32); for (let y = 0; y < 32; y++) for (let x = 0; x < 256; x++) { const nx = Math.abs(x - 127.5) / 128, ny = Math.abs(y - 15.5) / 16, a = Math.max(0, 1 - nx ** 4) * Math.max(0, 1 - ny * ny) ** 1.5; const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * a); } g.putImageData(im, 0, 0); });
export class BeamFx {
  cz = -3.25; g = new THREE.Group(); private haze: THREE.Mesh[] = []; private strip2!: THREE.Mesh; private pts: THREE.Points; private pa: Float32Array; private core: THREE.Mesh; private edge: THREE.Mesh; private soot: THREE.Mesh[] = []; private smoke: THREE.Sprite[] = [];
  constructor() {
    const N = 220; this.pa = new Float32Array(N * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(this.pa, 3));
    this.pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: softTex(), color: new THREE.Color(2.2, 1.8, 1.0), size: 0.22, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.pts.frustumCulled = false; this.pts.layers.set(NOINK); this.g.add(this.pts);
    const flat = (tex: THREE.Texture, c: [number, number, number], w: number, d: number, y: number, ro: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(...c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); m.position.y = y; m.renderOrder = ro; m.layers.set(NOINK); this.g.add(m); return m; };
    this.core = flat(coreTex(), [5, 4.2, 2.4], 16, 2.4, 0.035, 6);
    this.edge = flat(coreTex(), [2.2, 0.8, 0.15], 24, 6.5, 0.032, 5);
    this.strip2 = flat(coreTex(), [4.4, 3.6, 2.0], 15, 1.5, 0.036, 7);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 26).translate(0, 13, 0), new THREE.MeshBasicMaterial({ map: hazeTex(), color: new THREE.Color(1.6, 1.15, 0.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })); m.rotation.y = i * 1.05; m.layers.set(NOINK); m.renderOrder = 4; this.g.add(m); this.haze.push(m); }
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: sootTex(), transparent: true, depthWrite: false, opacity: 0, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.rotation.y = i * 1.3; m.layers.set(NOINK); m.renderOrder = 2; this.g.add(m); this.soot.push(m); }
    for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: new THREE.Color("#6e6c74"), transparent: true, depthWrite: false, opacity: 0.4, fog: false })); this.g.add(s); this.smoke.push(s); }
  }
  /** beam 0..1 intensity, hot glow, stripX; scorch 0..1 accumulation of road marks */
  update(f: number, beam: number, hot: number, stripX: number, scorch: number, rays: { a: [number, number, number]; b: [number, number, number] }[], close = 1) {
    const on = beam > 0.02; this.g.visible = on || scorch > 0.02;
    this.pts.visible = on && rays.length > 0;
    if (this.pts.visible) { const N = this.pa.length / 3, n = rays.length; for (let i = 0; i < N; i++) { const r = rays[i % n], u = ((q) => q - Math.floor(q))(hsh(i, 1) + f * (0.0035 + 0.003 * hsh(i, 2))), w = (hsh(i, 3) - 0.5) * 2.4 * (1 - 0.7 * u); this.pa[i * 3] = r.a[0] + (r.b[0] - r.a[0]) * u + w + 0.4 * Math.sin(f * 0.05 + i); this.pa[i * 3 + 1] = r.a[1] + (r.b[1] - r.a[1]) * u + 0.5 * Math.sin(f * 0.04 + i * 2); this.pa[i * 3 + 2] = r.a[2] + (r.b[2] - r.a[2]) * u + (hsh(i, 4) - 0.5) * 2; } this.pts.geometry.attributes.position.needsUpdate = true; (this.pts.material as THREE.PointsMaterial).opacity = beam; }
    const fl = 0.9 + 0.1 * Math.sin(f * 0.7) + 0.05 * Math.sin(f * 1.9);
    this.core.visible = this.edge.visible = this.strip2.visible = on;
    this.strip2.position.set(stripX + 1, 0.036, this.cz + 2.3); (this.strip2.material as THREE.MeshBasicMaterial).color.setRGB(4.4 * hot * beam * fl * close, 3.6 * hot * beam * fl * close, 2 * hot * beam * fl * close);
    this.haze.forEach((m, i) => { m.visible = on; m.position.set(stripX + (i - 1) * 1.8, 0, this.cz - 0.95 - i * 0.9); (m.material as THREE.MeshBasicMaterial).opacity = 0.55 * beam * close * (0.85 + 0.15 * Math.sin(f * 0.09 + i)); });
    this.core.position.set(stripX, 0.035, this.cz); this.edge.position.set(stripX, 0.032, this.cz);
    (this.core.material as THREE.MeshBasicMaterial).color.setRGB(Math.min(5 * hot * beam * fl, 5 * (0.3 + 0.7 * close) * 0.32 + 5 * 0.68 * close), 4.2 * hot * beam * fl, 2.4 * hot * beam * fl);
    (this.edge.material as THREE.MeshBasicMaterial).color.setRGB(2.2 * hot * beam, 0.8 * hot * beam, 0.15 * hot * beam);
    this.soot.forEach((m, i) => { m.position.set(stripX + (i - 3) * 2.6 + 0.6 * hsh(i, 1), 0.03, this.cz - 0.05 + (hsh(i, 2) - 0.5) * 3.2); (m.material as THREE.MeshBasicMaterial).opacity = scorch * (0.7 + 0.3 * hsh(i, 3)); m.visible = scorch > 0.02; });
    this.smoke.forEach((s, i) => { const u = ((q) => q - Math.floor(q))(f / 80 + i / 6); s.visible = on; s.position.set(stripX + (i - 2.5) * 2.3, 0.4 + u * 3.2, this.cz + 0.25 + (hsh(i, 5) - 0.5) * 2.5 + Math.sin(f * 0.05 + i) * 0.3); const sz = 0.8 + u * 2.4; s.scale.set(sz, sz, 1); (s.material as THREE.SpriteMaterial).opacity = 0.32 * beam * Math.sin(u * Math.PI); });
  }
}
void clamp01; void V; void M4;
