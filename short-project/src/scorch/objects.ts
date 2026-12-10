// Scorch props built from primitives: the Jaguar (melting mirrors, sliding badge, wavy panels), the glass tower builder
// (concave + flared face, unfinished top, crane), light-ray bundles, palms, foreground props.
import * as THREE from "three";
import { ctex, jit, rng } from "./paint";
import { lam } from "./build";
import { twoTone } from "./shade";
import { towerFaceZ, clamp01, smooth } from "./story";
import * as TX from "./textures";
import { Crane } from "./props/crane";
import { sweepBox, merge as mergeG } from "./props/util";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const phong = (o: THREE.MeshPhongMaterialParameters, liftK = 0.2) => twoTone(new THREE.MeshPhongMaterial(o), liftK);
const mats = new Map<string, THREE.Material>();
const mat = <T extends THREE.Material>(k: string, mk: () => T) => { let m = mats.get(k) as T; if (!m) { m = mk(); mats.set(k, m); } return m; };

/** parametric grid surface; (u, v) in 0..1; default winding faces +z for x right / y up grids */
export const gridGeo = (nx: number, ny: number, fn: (u: number, v: number) => [number, number, number], flip = false, uvs = [1, 1]) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny; pos.push(...fn(u, v)); uv.push(u * uvs[0], v * uvs[1]); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 2, d = a + nx + 1;
    if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
export const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o;
};
/** rounded box with smooth normals (exact: inner box + radius), subdivided for vertex animation */
export const rbox = (w: number, h: number, d: number, r: number, sx = 6, sy = 4, sz = 4) => {
  const g = new THREE.BoxGeometry(w, h, d, sx, sy, sz), p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const half = [w / 2, h / 2, d / 2], e = new THREE.Vector3(), q = [0, 0, 0], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (let a = 0; a < 3; a++) { const c = v.getComponent(a), lim = half[a] - r; q[a] = THREE.MathUtils.clamp(c, -lim, lim); e.setComponent(a, c - q[a]); }
    const L = e.length();
    if (L < 1e-6) continue;
    e.divideScalar(L);
    p.setXYZ(i, q[0] + e.x * r, q[1] + e.y * r, q[2] + e.z * r); n.setXYZ(i, e.x, e.y, e.z);
  }
  return g;
};

export { Car } from "./props/car";
export type { CarPose } from "./props/car";

// ---------------- light rays (additive shafts) ----------------
export type RayDef = { a: [number, number, number]; b: [number, number, number]; wa: number; wb: number; k: number };
export const rayTex = () => ctex("rayTex", 64, 128, (g) => {
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
    const u = Math.abs(x / 63 - 0.5) * 2, v = y / 127; // v 0 = a (source) .. 1 = b (target)
    const a = Math.max(0, 1 - u ** 1.6) * (0.25 + 0.75 * v ** 1.3) * Math.min(1, v * 6);
    g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.fillRect(x, y, 1, 1);
  }
});
export class RayBundle {
  mesh: THREE.Mesh; private max: number; private col: Float32Array;
  constructor(max: number, public color = new THREE.Color(1, 0.85, 0.5)) {
    this.max = max;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(max * 8 * 3), 3));
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(max * 8 * 2), 2));
    this.col = new Float32Array(max * 8 * 3); g.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    const idx: number[] = [];
    for (let i = 0; i < max * 2; i++) { const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ map: rayTex(), color, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  set(rays: RayDef[]) {
    const g = this.mesh.geometry, P = g.attributes.position.array as Float32Array, U = g.attributes.uv.array as Float32Array;
    const n = Math.min(rays.length, this.max), A = V(0, 0, 0), B = V(0, 0, 0), d = V(0, 0, 0), w1 = V(0, 0, 0), w2 = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const r = rays[i]; A.set(...r.a); B.set(...r.b); d.subVectors(B, A).normalize();
      w1.crossVectors(d, V(0, 0, 1)); if (w1.lengthSq() < 1e-4) w1.crossVectors(d, V(1, 0, 0)); w1.normalize(); w2.crossVectors(d, w1).normalize();
      let o = i * 24, u = i * 16;
      for (const w of [w1, w2]) {
        const q: [THREE.Vector3, number, number, number][] = [[A, -r.wa, 0, 0], [A, r.wa, 1, 0], [B, r.wb, 1, 1], [B, -r.wb, 0, 1]];
        for (const [pt, s, uu, vv] of q) {
          P[o] = pt.x + w.x * s / 2; P[o + 1] = pt.y + w.y * s / 2; P[o + 2] = pt.z + w.z * s / 2; o += 3;
          U[u++] = uu; U[u++] = vv;
        }
      }
      for (let k = 0; k < 8; k++) { const c = i * 24 + k * 3; this.col[c] = this.col[c + 1] = this.col[c + 2] = r.k; }
    }
    g.setDrawRange(0, n * 12);
    g.attributes.position.needsUpdate = true; g.attributes.uv.needsUpdate = true; g.attributes.color.needsUpdate = true;
  }
}

// ---------------- tower ----------------
const glassTex = (key: string, gold: boolean, w: number, h: number) => ctex(key, 2048, 2048, (g, r) => {
  const nx = Math.round(w / 1.5), ny = Math.round(h / 1.5), pw = 2048 / nx, ph = 2048 / ny;
  const gr = g.createLinearGradient(0, 2048, 0, 0);
  if (gold) { gr.addColorStop(0, "#e2a850"); gr.addColorStop(0.5, "#ffd98a"); gr.addColorStop(1, "#fff4d0"); }
  else { gr.addColorStop(0, "#1f5f86"); gr.addColorStop(0.45, "#3f8fbb"); gr.addColorStop(1, "#8ccbea"); }
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 2048);
  // sky reflection: soft cloud blobs + bright streaks
  for (let i = 0; i < 26; i++) {
    const x = r() * 2048, y = r() * 1500, rad = 60 + r() * 160;
    const rg = g.createRadialGradient(x, y, 0, x, y, rad); rg.addColorStop(0, "rgba(255,255,255,0.28)"); rg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = (r() - 0.5) * 0.16; g.fillStyle = k > 0 ? `rgba(255,255,255,${k})` : `rgba(0,20,40,${-k})`; g.fillRect(i * pw, j * ph, pw, ph);
  }
  for (let s = 0; s < 9; s++) {
    const x = r() * 2048, wd = 30 + r() * 70; g.fillStyle = `rgba(255,255,245,${0.16 + r() * 0.16})`;
    g.beginPath(); g.moveTo(x, 2048); g.lineTo(x + wd, 2048); g.lineTo(x + wd + 700, 0); g.lineTo(x + 700, 0); g.fill();
  }
  g.strokeStyle = gold ? "rgba(255,240,200,0.8)" : "rgba(215,240,250,0.85)"; g.lineWidth = 3;
  for (let i = 0; i <= nx; i++) { g.beginPath(); g.moveTo(i * pw, 0); g.lineTo(i * pw, 2048); g.stroke(); }
  for (let j = 0; j <= ny; j++) { g.beginPath(); g.moveTo(0, j * ph); g.lineTo(2048, j * ph); g.stroke(); }
  g.fillStyle = "rgba(20,35,50,0.5)"; // floor spandrel bands every 4 m
  for (let y = 0; y < h; y += 4) g.fillRect(0, 2048 - (y / h) * 2048 - 8, 2048, 12);
  g.fillStyle = "rgba(10,20,30,0.6)"; g.fillRect(0, 2048 - (5.5 / h) * 2048, 2048, (5.5 / h) * 2048); // dark lobby glass
  for (let i = 1; i < nx; i += 3) { g.fillStyle = "rgba(255,255,255,0.2)"; g.fillRect(i * pw, 2048 - (5.5 / h) * 2048, 4, (5.5 / h) * 2048); }
});
const hotelGlass = () => ctex("hotelGlassT2", 1024, 1024, (g, r) => {
  // champagne-white glass: blue-violet sky fading to peach, big soft reflected clouds, a few thick floor bands, gold glints at the tile edges
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#4a62c2"); gr.addColorStop(0.3, "#8d96de"); gr.addColorStop(0.62, "#ecc8e0"); gr.addColorStop(1, "#ffe4c0");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9; i++) { const x = r() * 1024, y = 60 + r() * 700, w = 200 + r() * 260; for (let k = 0; k < 5; k++) { const cx = x + (k - 2) * w * 0.22, cy = y + Math.sin(k * 1.7) * 18, rg = g.createRadialGradient(cx, cy, 0, cx, cy, w * 0.3); rg.addColorStop(0, "rgba(255,255,255,0.5)"); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.fillRect(cx - w * 0.3, cy - w * 0.3, w * 0.6, w * 0.6); } }
  const N = 16, Pw = 1024 / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = r(); g.fillStyle = k < 0.35 ? `rgba(255,255,255,${0.05 + r() * 0.08})` : k < 0.6 ? `rgba(80,100,200,${0.04 + r() * 0.07})` : `rgba(255,225,185,${0.03 + r() * 0.06})`; g.fillRect(x * Pw, y * Pw, Pw, Pw); }
  g.fillStyle = "rgba(255,248,235,0.28)"; for (let i = 0; i <= N; i++) g.fillRect(i * Pw - 1, 0, 2, 1024);
  for (let y = 1; y < 5; y++) { const yy = y * 204.8; g.fillStyle = "#fff4e2"; g.fillRect(0, yy - 14, 1024, 28); g.fillStyle = "rgba(205,165,105,0.5)"; g.fillRect(0, yy + 14, 1024, 4); }
  for (const x0 of [0, 1024]) { const gg = g.createLinearGradient(x0 ? 1024 - 90 : 0, 0, x0 ? 1024 : 90, 0); gg.addColorStop(x0 ? 1 : 0, "rgba(255,200,100,0.55)"); gg.addColorStop(x0 ? 0 : 1, "rgba(255,200,100,0)"); g.fillStyle = gg; g.fillRect(x0 ? 1024 - 90 : 0, 0, 90, 1024); }
  for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(255,210,120,${0.22 + r() * 0.15})`; const x = r() * 1024; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 30, 0); g.lineTo(x - 200, 1024); g.lineTo(x - 240, 1024); g.fill(); }
});
const concrete = () => lam("concrete", () => ({ map: ctex("concreteT", 256, 256, (g, r) => { g.fillStyle = "#bdb8ae"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,85,75" : "240,235,225"},0.1)`; g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 8, 0, 7); g.fill(); } }) }));
const netTex = () => ctex("netTex", 128, 128, (g) => {
  g.strokeStyle = "#ff7a1a"; g.lineWidth = 7;
  for (let i = -128; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); }
});
const officeTex = (key: string, col: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const lit = r() < 0.1; g.fillStyle = lit ? "#ffe9a8" : jit(r, "#5a86a8", 0.15, 4, 0.2);
    g.fillRect(i * 64 + 8, j * 64 + 14, 48, 36); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(i * 64 + 8, j * 64 + 14, 48, 5);
  }
});
export { officeTex };
export type TowerOpt = { hw: number; h: number; rec: number; ov: number; z0: number; glassH: number; gold?: boolean; unfinished?: boolean; key: string; back?: number };
export class Tower {
  group = new THREE.Group(); crane: THREE.Group | null = null; fins: THREE.Group[] = []; crane3: Crane | null = null; net: THREE.Mesh | null = null; netBase: Float32Array | null = null;
  constructor(public o: TowerOpt) {
    const { hw, h, rec, ov, z0, glassH, gold, unfinished, key } = o, G = this.group;
    const fz = (x: number, y: number) => towerFaceZ(x, y, hw, rec, ov, h, z0);
    // gold hotel: blue-violet -> peach sky reflection with pane variation (textures.glassFacade), gold only as warm accents
    const gm: THREE.Material = gold ? new THREE.MeshBasicMaterial({ map: hotelGlass(), color: new THREE.Color(1.08, 1.06, 1.06) }) // self-lit sky reflection: the golden two-tone multiplier would wash it orange
      : phong({ map: glassTex(key + "Glass", false, hw * 2, glassH), specular: "#ffffff", shininess: 95, color: "#ffffff" }, 0.25);
    const face = new THREE.Mesh(gridGeo(64, 64, (u, v) => { const x = -hw + 2 * hw * u, y = glassH * v; return [x, y, fz(x, y)]; }, false, gold ? [3, 1] : [1, 1]), gm);
    face.castShadow = true; face.receiveShadow = true; G.add(face);
    // per-floor slab edges (thin bands every 4 m) and vertical fins every 3 m: real relief on the curved skin
    const nrmAt = (x: number, y: number) => { const e = 0.05, dzx = (fz(x + e, y) - fz(x - e, y)) / (2 * e), dzy = (fz(x, y + e) - fz(x, y - e)) / (2 * e); return V(-dzx, -dzy, 1).normalize(); };
    const slabs: THREE.BufferGeometry[] = [], finsG: THREE.BufferGeometry[] = [];
    for (let y = 8; y < glassH - 0.1; y += gold ? 12 : 4) { const pts: THREE.Vector3[] = [], nr: THREE.Vector3[] = []; for (let i = 0; i <= 32; i++) { const x = -hw + (2 * hw * i) / 32; pts.push(V(x, y, fz(x, y))); nr.push(nrmAt(x, y)); } slabs.push(sweepBox(pts, nr, 0.5, 0.18)); }
    for (let x = -hw + 3; x < hw - 0.1; x += gold ? 7 : 3) { const pts: THREE.Vector3[] = [], nr: THREE.Vector3[] = []; for (let i = 0; i <= 28; i++) { const y = 5.5 + ((glassH - 5.5) * i) / 28; pts.push(V(x, y, fz(x, y))); nr.push(nrmAt(x, y)); } finsG.push(sweepBox(pts, nr, 0.16, 0.24)); }
    const slabM = mat("slabM" + key, () => twoTone(new THREE.MeshLambertMaterial({ color: gold ? "#e8d6c4" : "#c9d2d8", side: THREE.DoubleSide }), 0.2));
    const finM2 = mat("finM2" + key, () => twoTone(new THREE.MeshLambertMaterial({ color: gold ? "#bfa8b8" : "#9fb0bc", side: THREE.DoubleSide }), 0.2));
    for (const [gs, m] of [[slabs, slabM], [finsG, finM2]] as const) { const mm = new THREE.Mesh(mergeG(gs), m); mm.castShadow = true; mm.receiveShadow = true; G.add(mm); }
    const back = o.back ?? -z0 + 36 + 10, zb = z0 - 38;
    const wallM = phong({ color: gold ? "#7d6a86" : "#6a8da4", specular: "#ffffff", shininess: 20 });
    // plain body behind the glass + side walls following the leaning face
    const bz1 = z0 - rec - 0.4, bodyZ = (bz1 + zb) / 2;
    G.add(box(2 * hw - 0.2, glassH, bz1 - zb, wallM, 0, glassH / 2, bodyZ));
    for (const s of [-1, 1]) {
      const sw = new THREE.Mesh(gridGeo(8, 32, (u, v) => { const y = glassH * v; return [s * hw, y, fz(s * hw, y) + (zb - fz(s * hw, y)) * u]; }, s < 0), wallM);
      sw.castShadow = true; sw.receiveShadow = true; G.add(sw);
    }
    void back;
    const concM = concrete();
    if (unfinished) {
      const tops = [glassH, glassH + 4, glassH + 8, glassH + 12];
      tops.forEach((ty, k) => {
        const slabTop = new THREE.Mesh(gridGeo(48, 2, (u, v) => { const x = -hw + 2 * hw * u, zf = fz(x, ty); return [x, ty, zf + (zb - zf) * v]; }, true, [8, 4]), concM);
        const slabBot = new THREE.Mesh(gridGeo(48, 2, (u, v) => { const x = -hw + 2 * hw * u, zf = fz(x, ty); return [x, ty - 0.5, zf + (zb - zf) * v]; }, false, [8, 4]), concM);
        const edge = new THREE.Mesh(gridGeo(48, 1, (u, v) => { const x = -hw + 2 * hw * u, y = ty - 0.5 + 0.5 * v; return [x, y, fz(x, y)]; }), concM);
        for (const m of [slabTop, slabBot, edge]) { m.castShadow = true; m.receiveShadow = true; G.add(m); }
        if (k < 3) for (let cx = -hw + 3; cx <= hw - 3; cx += 6) G.add(box(0.7, 3.5, 0.7, concM, cx, ty + 1.75, fz(cx, ty + 2) - 1.4));
      });
      G.add(box(14, 12, 12, concM, 0, glassH + 6, zb + 14));
      // orange safety netting over the open floors
      const net = this.net = new THREE.Mesh(gridGeo(40, 8, (u, v) => { const x = -hw + 2 * hw * u, y = glassH + 12 * v; return [x, y, fz(x, y) + 0.45]; }, false, [16, 3]),
        mat("net", () => twoTone(new THREE.MeshLambertMaterial({ map: netTex(), alphaTest: 0.5, side: THREE.DoubleSide }), 0.2)));
      net.receiveShadow = true; G.add(net); this.netBase = (net.geometry.attributes.position.array as Float32Array).slice();
      // detailed lattice tower crane on the roof (props/crane.ts), slewing + trolley + swinging hook
      const roofY = glassH + 12.5;
      this.crane3 = new Crane(); this.crane3.root.position.set(-hw * 0.28, roofY, fz(-hw * 0.28, glassH + 12) - 11); G.add(this.crane3.root);
      this.crane = this.crane3.top;
      // rebar stubs on the exposed columns
      const rb = lam("rebar", () => ({ color: "#6b4a3a" }));
      for (let k = 3; k < 4; k++) for (let cx = -hw + 3; cx <= hw - 3; cx += 6) for (const [dx, dz] of [[-0.25, -0.25], [0.25, 0.25], [-0.25, 0.25], [0.25, -0.25]]) G.add(box(0.04, 1.1, 0.04, rb, cx + dx, glassH + 12 + 0.55, fz(cx, glassH + 12) - 1.4 + dz, false));
      // sunshade louvres: 3 bands across the curve (shot 13)
      const finM = mat("finM", () => twoTone(new THREE.MeshLambertMaterial({ color: "#2a2e35", side: THREE.DoubleSide }), 0.2));
      [42, 54, 66].forEach((yb) => {
        const bandG = new THREE.Group();
        for (let k = 0; k < 4; k++) {
          const slat = new THREE.Mesh(gridGeo(48, 1, (u, v) => { const x = -hw + 2 * hw * u, y = yb + k * 1.4 + v * 1.0; return [x, y, fz(x, y) + 1.4 + v * 1.1]; }), finM);
          slat.castShadow = true; slat.receiveShadow = true; bandG.add(slat);
        }
        for (let cx = -hw; cx <= hw; cx += 8.33) bandG.add(box(0.18, 5.6, 0.18, finM, cx, yb + 2.4, fz(cx, yb + 2.4) + 1.1));
        bandG.visible = false; this.fins.push(bandG); G.add(bandG);
      });
    }
    // hoarding fence (curved, text-free) 1.2 m in front of the glass
    const hoard = new THREE.Mesh(gridGeo(40, 1, (u, v) => { const x = -hw + 2 * hw * u, y = 2.4 * v; return [x, y, fz(x, 0) + 1.3]; }, false, [10, 1]),
      mat("hoard" + key, () => twoTone(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: ctex("hoardT", 256, 64, (g) => { g.fillStyle = "#e6d3a4"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#3f7fbf"; g.fillRect(0, 22, 256, 18); for (let i = 0; i < 256; i += 64) { g.fillStyle = "rgba(60,40,20,0.3)"; g.fillRect(i, 0, 2, 64); } }) }), 0.2)));
    hoard.castShadow = true; hoard.receiveShadow = true; G.add(hoard);
  }
  /** ambient: crane slews/trolley, netting billows (pure function of f) */
  update(f: number) {
    this.crane3?.update(f);
    if (this.net && this.netBase) {
      const P = this.net.geometry.attributes.position as THREE.BufferAttribute, B = this.netBase;
      for (let i = 0; i < P.count; i++) { const x = B[i * 3], y = B[i * 3 + 1], w = Math.sin(x * 0.35 + f * 0.11) * 0.3 + Math.sin(y * 0.9 + f * 0.07) * 0.15; P.setXYZ(i, x, y, B[i * 3 + 2] + w * (0.4 + 0.6 * ((y - 83) / 12 > 0.5 ? 1 : 0.6))); }
      P.needsUpdate = true; this.net.geometry.computeVertexNormals();
    }
  }
  /** finish animation: bands slide in from outside */
  setFins(u: [number, number, number]) {
    this.fins.forEach((b, i) => { b.visible = u[i] > 0.001; b.position.set(0, -(1 - u[i]) * 4, (1 - u[i]) * 14); });
  }
}

// ---------------- palms + foreground props ----------------
const frondTex = () => ctex("frondT", 256, 96, (g) => {
  g.strokeStyle = "#2f7a3a"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 48); g.lineTo(250, 48); g.stroke();
  for (let i = 0; i < 24; i++) {
    const x = 12 + i * 10, L = 40 * Math.sin((i / 24) * Math.PI * 0.9 + 0.35) + 6;
    for (const s of [-1, 1]) { g.strokeStyle = i % 2 ? "#4c9a40" : "#3f8d3d"; g.lineWidth = 7; g.beginPath(); g.moveTo(x, 48); g.lineTo(x + 18, 48 + s * L); g.stroke(); }
  }
});
export const makePalm = (h: number, seed = 1) => {
  const G = new THREE.Group(), r = rng(seed * 17 + 3);
  const bark = mat("bark", () => lam("barkP", () => ({ color: "#8a6444" })));
  const lean = (r() - 0.5) * 0.5, seg = 7;
  let x = 0, z = 0, y = 0;
  for (let i = 0; i < seg; i++) {
    const L = h / seg, rad0 = 0.26 - 0.12 * (i / seg), rad1 = 0.26 - 0.12 * ((i + 1) / seg);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(rad1, rad0, L * 1.04, 8), bark);
    const nx = x + lean * L * 0.35 * (i / seg + 0.3), nz = z + 0.05 * L;
    c.position.set((x + nx) / 2, y + L / 2, (z + nz) / 2); c.rotation.z = -Math.atan2(nx - x, L); c.castShadow = true; G.add(c);
    x = nx; z = nz; y += L;
  }
  const fronds: { m: THREE.Object3D; ry: number }[] = [];
  const fm = mat("frond", () => twoTone(new THREE.MeshLambertMaterial({ map: frondTex(), alphaTest: 0.5, side: THREE.DoubleSide }), 0.2));
  for (let k = 0; k < 9; k++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.5, 6, 1), fm), pa = f.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) { const px = pa.getX(i) + 2.1; pa.setZ(i, -0.18 * px * px / 2.2 * (1 + 0.2 * Math.sin(k))); }
    f.geometry.translate(2.1, 0, 0); f.position.set(x, y, z); f.rotation.set(-Math.PI / 2 + 0.35, 0, 0, "YXZ"); f.rotation.order = "YXZ";
    f.rotation.y = (k / 9) * Math.PI * 2 + r(); f.rotation.x = -Math.PI / 2 + 0.2; f.castShadow = true;
    f.geometry.rotateY(0); G.add(f); fronds.push({ m: f, ry: f.rotation.y });
  }
  G.userData.fronds = fronds;
  const nut = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), bark); nut.position.set(x, y - 0.2, z); G.add(nut);
  return G;
};
export const makeFg = (kind: string, s: number) => {
  const G = new THREE.Group();
  const dark = lam("fgDark", () => ({ color: "#2f333b" })), white = lam("fgWhite", () => ({ color: "#f0ece2" })), green = lam("fgGreen", () => ({ color: "#2f6a4a" }));
  if (kind === "lamp") {
    G.add(box(0.2, s, 0.2, dark, 0, s / 2, 0)); G.add(box(0.7, 0.14, 0.3, dark, 0.3, s, 0)); G.add(box(0.5, 0.18, 0.28, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.35, 1.1) }), 0.5, s - 0.12, 0, false));
    G.add(box(0.5, 0.5, 0.5, dark, 0, 0.25, 0));
  } else if (kind === "bollard") {
    G.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, s, 12).translate(0, s / 2, 0), dark)); G.add(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.1, 12).translate(0, s * 0.8, 0), white));
  } else if (kind === "bin") {
    G.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, s, 14).translate(0, s / 2, 0), green)); G.add(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 14).translate(0, s + 0.02, 0), dark));
  } else if (kind === "palm") return makePalm(s, 9);
  G.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return G;
};
