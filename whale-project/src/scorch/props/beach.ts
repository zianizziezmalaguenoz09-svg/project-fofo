// BEACH set: terrain heightfield (sand / dunes / scrub / town ground, crater-capable), animated ocean + foam, swaying beach grass,
// driftwood, headland with conifers + lighthouse, Florence houses. Everything animated is a pure function of f.
import * as THREE from "three";
import { Batch, lam, quad, V as V3v, house } from "../build";
import { NOINK } from "../ink";
import { twoTone } from "../shade";
import { sandY, craterDrop, CRATER, DRIFT_LOG, clamp01, sm, hsh, smooth } from "./state";
import { sandTex, seaTex, foamTex, woodTex, barkTex, rockTex } from "./tex";
import { L, P, mesh, merge, M4, V, lathe } from "./util";
import { rep } from "../paint";

const noink = (o: THREE.Object3D) => { o.traverse((c) => c.layers.set(NOINK)); return o; };

// ---------------------------------------------------------------- terrain
const COLS = 240;
const xAt = (u: number) => 150 * u + 550 * u ** 5;
const ZS: number[] = [];
{ for (let z = -90; z < -10; z += 4) ZS.push(z); for (let z = -10; z < 45; z += 1.25) ZS.push(z); for (let z = 45; z < 130; z += 2.5) ZS.push(z); for (let z = 130; z <= 440; z += 5) ZS.push(z); }
export class Terrain {
  mesh: THREE.Mesh;
  private geo: THREE.BufferGeometry; private pos: Float32Array; private col: Float32Array; private nx = COLS + 1; private crater = false;
  private base: Float32Array; private baseCol: Float32Array;
  constructor() {
    const nx = this.nx, nz = ZS.length, n = nx * nz;
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.base = new Float32Array(n); this.baseCol = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2), idx: number[] = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = xAt((i / COLS) * 2 - 1), z = ZS[j], y = sandY(x, z);
      this.pos.set([x, y, z], k * 3); uv.set([x / 16, z / 16], k * 2); this.base[k] = y;
      const c = this.tint(x, y, z); this.baseCol.set(c, k * 3);
    }
    this.col.set(this.baseCol);
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx + 1, d = a + nx; idx.push(a, c, b, a, d, c); }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3)); this.geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); this.geo.setIndex(idx); this.geo.computeVertexNormals();
    const m = lam("w_terrain", () => ({ map: sandTex(), vertexColors: true }));
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.receiveShadow = true; this.mesh.castShadow = false; this.mesh.frustumCulled = false;
  }
  /** vertex tint multiplying the sand texture (~ (0.92, 0.85, 0.68) average) */
  private tint(x: number, y: number, z: number): [number, number, number] {
    let r = 1, g = 1, b = 1;
    // wet sand band near the waterline, darker and a little cooler; sea floor greener
    const wet = sm(2, -3, z) * 0.34 + sm(-3, -12, z) * 0.0; r *= 1 - wet * 1.05; g *= 1 - wet * 0.95; b *= 1 - wet * 0.8;
    if (z < -4) { const d = sm(-4, -30, z); r *= 1 - 0.3 * d; g *= 1 - 0.08 * d; b *= 1 - 0.02 * d; }
    // dry pale dune tops
    const top = clamp01((y - 1.5) / 3) * 0.06; r += top; g += top; b += top * 0.6;
    // grass on the back dunes, scrub patches, town meadow (target green / sand base)
    const nz = 0.5 + 0.5 * Math.sin(x * 0.09 + z * 0.05) * Math.cos(z * 0.11 - x * 0.03);
    const gr = clamp01(sm(40, 78, z) * (0.35 + 0.35 * nz) + sm(98, 150, z) * 0.55 + sm(196, 230, z) * 0.55);
    r = r * (1 - gr) + gr * 0.46; g = g * (1 - gr) + gr * 0.74; b = b * (1 - gr) + gr * 0.4;
    // dirt road behind the dunes
    return [r, g, b];
  }
  /** carve / fill the blast crater (call each frame, only does work when the state flips) */
  setCrater(on: boolean) {
    if (on === this.crater) return; this.crater = on;
    const nx = this.nx;
    for (let j = 0; j < ZS.length; j++) { const z = ZS[j]; if (z < -2 || z > CRATER.z + 14) continue; for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = this.pos[k * 3]; if (Math.abs(x - CRATER.x) > 14) continue;
      const d = on ? craterDrop(x, z) : 0; this.pos[k * 3 + 1] = this.base[k] + d;
      const char = on ? clamp01(1 - Math.hypot((x - CRATER.x) / 1.15, z - CRATER.z) / (CRATER.r * 1.5)) : 0;
      this.col[k * 3] = this.baseCol[k * 3] * (1 - 0.62 * char); this.col[k * 3 + 1] = this.baseCol[k * 3 + 1] * (1 - 0.66 * char); this.col[k * 3 + 2] = this.baseCol[k * 3 + 2] * (1 - 0.6 * char);
    } }
    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true; (this.geo.attributes.color as THREE.BufferAttribute).needsUpdate = true; this.geo.computeVertexNormals();
  }
}

// ---------------------------------------------------------------- ocean
export const SEA_LEVEL = -0.22;
const NC = 6, SPC = 40, SPEED = 0.26;
export const crestZ = (i: number, f: number, x: number) => {
  const p = (((i * SPC + f * SPEED) % (NC * SPC)) + NC * SPC) % (NC * SPC); // 0..240 : distance travelled
  return -246 + p + 2.4 * Math.sin(x * 0.034 + i * 2.1) + 1.2 * Math.sin(x * 0.09 + i);
};
const crestAmp = (zc: number) => { const s = zc + 6; return (0.22 + 0.78 * sm(-210, -22, s)) * (1 - sm(-12, 0.5, s)) * sm(-246, -226, zc); };
export const waterH = (x: number, z: number, f: number) => {
  let h = SEA_LEVEL + 0.12 * Math.sin(z * 0.07 - f * 0.02 + x * 0.01) + 0.07 * Math.sin(x * 0.05 + z * 0.13 - f * 0.045) + 0.04 * Math.sin(x * 0.21 - z * 0.17 + f * 0.08);
  for (let i = 0; i < NC; i++) {
    const zc = crestZ(i, f, x), A = crestAmp(zc), d = z - zc, s = zc + 6, w = 3.6 + 6 * sm(-6, -190, s);
    h += A * Math.exp(-((d / (d > 0 ? w * 0.5 : w * 1.35)) ** 2));
  }
  return h;
};
export class Ocean {
  mesh: THREE.Mesh; foams: THREE.Mesh[] = []; shore: THREE.Mesh; g = new THREE.Group();
  private pos: Float32Array; private col: Float32Array; private geo: THREE.BufferGeometry; private nx = 161; private nz = 111; private map: THREE.Texture;
  private foamPos: Float32Array[] = []; private shorePos: Float32Array; private fmaps: THREE.Texture[] = [];
  constructor() {
    const nx = this.nx, nz = this.nz, n = nx * nz;
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); const uv = new Float32Array(n * 2), idx: number[] = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const u = (i / (nx - 1)) * 2 - 1, x = 100 * u + 800 * u ** 5, z = 4 - 1300 * (j / (nz - 1)) ** 2.2, k = j * nx + i;
      this.pos.set([x, SEA_LEVEL, z], k * 3); uv.set([x / 36, z / 36], k * 2);
    }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx + 1, d = a + nx; idx.push(a, b, c, a, c, d); }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3)); this.geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); this.geo.setIndex(idx);
    this.map = rep(seaTex(), 1, 1);
    const m = lam("w_ocean", () => ({ map: this.map, vertexColors: true }));
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.g.add(this.mesh);
    // foam strips following every crest + the waterline
    const fm = foamTex();
    for (let i = 0; i < NC + 1; i++) {
      const NX = 96, NZ = 4, p = new Float32Array((NX + 1) * (NZ + 1) * 3), uvs: number[] = [], id: number[] = [];
      for (let b = 0; b <= NZ; b++) for (let a = 0; a <= NX; a++) uvs.push(a / 6, b / NZ);
      for (let b = 0; b < NZ; b++) for (let a = 0; a < NX; a++) { const q = b * (NX + 1) + a; id.push(q, q + 1, q + NX + 2, q, q + NX + 2, q + NX + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(id);
      const t = rep(fm, 1, 1);
      const mat = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.15, 1.2, 1.2), transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide });
      const s = new THREE.Mesh(g, mat); s.frustumCulled = false; s.renderOrder = 2; noink(s); this.g.add(s); this.foams.push(s); this.foamPos.push(p); this.fmaps.push(t);
    }
    this.shore = this.foams[NC]; this.shorePos = this.foamPos[NC];
  }
  update(f: number) {
    const nx = this.nx, nz = this.nz;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = this.pos[k * 3], z = this.pos[k * 3 + 2], h = waterH(x, z, f);
      this.pos[k * 3 + 1] = h;
      const d = -z, shallow = sm(60, 6, d), mid = sm(0, 260, d), crest = clamp01((h - SEA_LEVEL - 0.1) * 1.25);
      let r = 0.1 + (0.55 - 0.1) * shallow, g = 0.52 + (0.9 - 0.52) * shallow, b = 0.82 + (0.78 - 0.82) * shallow;
      r = r * (1 - 0.35 * mid) + 0.0; g = g * (1 - 0.5 * mid); b = b * (1 - 0.18 * mid);
      this.col[k * 3] = r + crest * 0.6; this.col[k * 3 + 1] = g + crest * 0.45; this.col[k * 3 + 2] = b + crest * 0.25;
    }
    const pa = this.geo.attributes.position as THREE.BufferAttribute; pa.needsUpdate = true; (this.geo.attributes.color as THREE.BufferAttribute).needsUpdate = true; this.geo.computeVertexNormals();
    this.map.offset.set((f * 0.0011) % 1, (f * 0.0007) % 1);
    for (let c = 0; c < NC; c++) {
      const p = this.foamPos[c], NX = 96, NZ = 4;
      let mean = 0;
      for (let a = 0; a <= NX; a++) {
        const x = -220 + (a / NX) * 440, zc = crestZ(c, f, x), zA = crestAmp(zc);
        for (let b = 0; b <= NZ; b++) { const zz = zc - 1.5 + (b / NZ) * 4.6 * (0.5 + 0.7 * zA), k = (b * (NX + 1) + a) * 3; p[k] = x; p[k + 2] = zz; p[k + 1] = Math.max(waterH(x, zz, f), sandY(x, zz)) + 0.06; }
        mean += zA;
      }
      (this.foams[c].geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      const zc0 = crestZ(c, f, 0), A = crestAmp(zc0), s = zc0 + 6;
      (this.foams[c].material as THREE.MeshBasicMaterial).opacity = clamp01(A * 1.3) * (0.25 + 0.75 * sm(-60, -6, s)) * sm(-200, -120, s * 1.0 + 0.0 * mean) ;
      this.fmaps[c].offset.x = (c * 0.31 + f * 0.0015) % 1;
      this.foams[c].visible = (this.foams[c].material as THREE.MeshBasicMaterial).opacity > 0.02;
    }
    // swash: foam sheet at the waterline (follows the water edge up and down the beach)
    { const p = this.shorePos, NX = 96, NZ = 4;
      for (let a = 0; a <= NX; a++) { const x = -220 + (a / NX) * 440, lvl = waterH(x, -4.5, f), zw = -4 + (lvl - 0.0) / 0.12;
        for (let b = 0; b <= NZ; b++) { const zz = zw - 2.8 + (b / NZ) * 3.6, k = (b * (NX + 1) + a) * 3; p[k] = x; p[k + 2] = zz; p[k + 1] = Math.max(waterH(x, zz, f), sandY(x, zz)) + 0.07; } }
      (this.shore.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true; (this.shore.material as THREE.MeshBasicMaterial).opacity = 0.85; this.shore.visible = true; }
  }
}

// ---------------------------------------------------------------- beach grass tufts (instanced, swaying)
const tuftGeo = () => {
  const pos: number[] = [], col: number[] = [], idx: number[] = []; let base = 0;
  const blades = 9;
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * 6.283 + hsh(b, 1), h = 0.65 + 0.6 * hsh(b, 2), w = 0.07 + 0.03 * hsh(b, 3), lean = 0.25 + 0.4 * hsh(b, 4), seg = 4;
    const dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx;
    for (let s = 0; s <= seg; s++) {
      const t = s / seg, ww = w * (1 - t * 0.9) * 0.5, cx = dx * (0.05 + lean * t * t * h * 0.55), cz = dz * (0.05 + lean * t * t * h * 0.55), y = t * h;
      for (const sd of [-1, 1]) { pos.push(cx + px * ww * sd, y, cz + pz * ww * sd); const c = new THREE.Color().setHSL(0.19 - 0.03 * t + 0.02 * hsh(b, 5), 0.5, 0.26 + 0.3 * t); col.push(c.r, c.g, c.b); }
    }
    for (let s = 0; s < seg; s++) { const q = base + s * 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); }
    base += (seg + 1) * 2;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
export class Grass {
  mesh: THREE.InstancedMesh; private d: { x: number; y: number; z: number; s: number; ph: number; ry: number }[] = []; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = new THREE.Vector3(); private p = new THREE.Vector3();
  constructor(n = 2600) {
    const mat = twoTone(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); mat.alphaTest = 0;
    this.mesh = new THREE.InstancedMesh(tuftGeo(), mat, n);
    for (let i = 0; i < n; i++) {
      let x = 0, z = 0, y = 0, tries = 0;
      do { x = (hsh(i, 1) * 2 - 1) * 170 * (tries ? hsh(i, 20 + tries) * 0.6 + 0.4 : 1); z = 34 + 190 * hsh(i, 2) ** 1.3 * (tries ? hsh(i, 30 + tries) : 1); y = sandY(x, z); tries++; if (hsh(i, 50 + tries) > 0.4 && z > 195) { z = 34 + 120 * hsh(i, 60 + tries); y = sandY(x, z); } } while (y < 0.3 && tries < 3);
      const near = Math.abs(x) < 40 && z < 100 ? 1.3 : 1;
      this.d.push({ x, y, z, s: (0.7 + 0.9 * hsh(i, 3)) * near, ph: hsh(i, 4) * 6.28, ry: hsh(i, 5) * 6.28 });
    }
    this.mesh.frustumCulled = false; this.mesh.layers.set(NOINK); this.mesh.castShadow = false; this.mesh.receiveShadow = true;
    this.update(0);
  }
  /** cam: tufts within 5 m of the camera are hidden, 5-8 m fade in (scale) so they never block the lens */
  update(f: number, cam?: THREE.Vector3) {
    for (let i = 0; i < this.d.length; i++) {
      const t = this.d[i], dk = cam ? Math.min(1, Math.max(0, (Math.hypot(t.x - cam.x, t.y - cam.y, t.z - cam.z) - 5) / 3)) : 1, w = 0.17 * Math.sin(f * 0.055 + t.x * 0.045 + t.z * 0.03 + t.ph) + 0.07 * Math.sin(f * 0.16 + t.ph * 2), g = 0.05 * Math.sin(f * 0.043 + t.ph * 3);
      this.e.set(g, t.ry, w); this.q.setFromEuler(this.e); this.p.set(t.x, t.y - 0.03, t.z); const sk = t.s * dk * dk * (3 - 2 * dk); this.s.set(sk, sk, sk); this.m.compose(this.p, this.q, this.s); this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- driftwood
export const makeLog = (len: number, r: number, seed: number) => {
  const G = new THREE.Group(), bark = lam("w_driftbark", () => ({ map: woodTex("w_drift", "#c9b79c", "#6a5a46") }));
  const segs = 14, rad = 9, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, x = (t - 0.5) * len, bend = 0.25 * Math.sin(t * 3 + seed) * r * 3, rr = r * (1 + 0.28 * Math.sin(t * 5 + seed) * 0.5 + 0.35 * (1 - t) * (seed % 2 ? 1 : 0.2));
    for (let k = 0; k <= rad; k++) { const a = (k / rad) * 6.283, wob = 1 + 0.1 * Math.sin(k * 3 + seed + t * 9); pos.push(x, Math.sin(a) * rr * wob + bend * 0.3, Math.cos(a) * rr * wob + bend); uv.push(t * len / 1.5, k / rad); }
  }
  for (let i = 0; i < segs; i++) for (let k = 0; k < rad; k++) { const a = i * (rad + 1) + k, b = a + 1, c = a + rad + 2, d = a + rad + 1; idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const body = new THREE.Mesh(g, bark); body.castShadow = true; body.receiveShadow = true; G.add(body);
  const ring = lam("w_logend", () => ({ color: "#e8dcc0" }));
  for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 1.0, 0.04, 14).rotateZ(Math.PI / 2), ring); cap.position.set(s * len / 2, 0, 0); G.add(cap); }
  for (let b = 0; b < 4; b++) { // root stubs / broken branches
    const t = 0.1 + 0.8 * hsh(b + seed, 1), a = hsh(b + seed, 2) * 6.283, bl = 0.4 + 0.7 * hsh(b + seed, 3);
    const br = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.28, bl, 6), bark); br.position.set((t - 0.5) * len, Math.sin(a) * r + Math.sin(a) * bl * 0.45, Math.cos(a) * r + Math.cos(a) * bl * 0.45); br.rotation.set(Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9); br.castShadow = true; G.add(br);
  }
  return G;
};
export const buildDriftwood = (parent: THREE.Object3D) => {
  const main = makeLog(DRIFT_LOG.len, DRIFT_LOG.r, 1); main.position.set(DRIFT_LOG.x, sandY(DRIFT_LOG.x, DRIFT_LOG.z) + DRIFT_LOG.r * 0.55, DRIFT_LOG.z); main.rotation.y = DRIFT_LOG.yaw; parent.add(main);
  const L2: [number, number, number, number, number][] = [[30, 5.5, 4.2, 0.5, 2], [-34, 13, 3.4, 0.3, 3], [48, 16, 5.0, 0.4, 4], [-52, 6, 3.0, 0.28, 5], [14, 33, 4.6, 0.36, 6], [-24, 30, 5.2, 0.42, 7], [70, 28, 3.6, 0.3, 8], [-70, 22, 4.0, 0.34, 9], [90, 8, 3.2, 0.3, 10]];
  for (const [x, z, len, r, s] of L2) { const l = makeLog(len, r, s); l.position.set(x, sandY(x, z) + r * 0.5, z); l.rotation.y = hsh(s, 3) * 3.1; l.rotation.z = 0.04 * (s % 3 - 1); parent.add(l); }
  // small rocks and seaweed clumps on the wet sand
  const rock = lam("w_pebble", () => ({ map: rockTex() }));
  for (let i = 0; i < 26; i++) { const x = -60 + 120 * hsh(i, 1), z = -8 + 30 * hsh(i, 2), s = 0.15 + 0.3 * hsh(i, 3); const g = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), rock); g.position.set(x, sandY(x, z) + s * 0.3, z); g.scale.set(1.3, 0.7, 1); g.rotation.y = i; g.castShadow = true; parent.add(g); }
  const weed = lam("w_weed", () => ({ color: "#4a5a2a" }));
  for (let i = 0; i < 16; i++) { const x = -50 + 100 * hsh(i, 5), z = -6 + 9 * hsh(i, 6); const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 5), weed); b.scale.set(1.6, 0.25, 0.5); b.position.set((hsh(i + k, 7) - 0.5) * 0.7, 0.04 + 0.02 * k, (hsh(i + k, 8) - 0.5) * 0.5); b.rotation.y = k * 1.3; g.add(b); } g.position.set(x, sandY(x, z), z); parent.add(g); }
};

// ---------------------------------------------------------------- headland + conifers + lighthouse
const headH = (x: number, z: number, cx: number, cz: number, rx: number, rz: number, h: number) => {
  const d = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2, noise = 0.12 * Math.sin(x * 0.07 + z * 0.05) + 0.08 * Math.sin(x * 0.17 - z * 0.11);
  const core = Math.max(0, 1 - d), cliff = Math.pow(core, 0.35);
  return h * (smooth(cliff * 1.2) * (0.78 + noise) + 0.2 * core);
};
export const pineGeo = (h: number, rBase: number) => {
  const parts: THREE.BufferGeometry[] = [];
  const tiers = 5;
  for (let t = 0; t < tiers; t++) { const u = t / tiers, hh = h * (0.34 - 0.04 * u), r = rBase * (1 - u * 0.75); const c = new THREE.ConeGeometry(r, hh, 9, 1).translate(0, h * (0.18 + u * 0.66) + hh * 0.5 - h * 0.1, 0); parts.push(c); }
  parts.push(new THREE.CylinderGeometry(rBase * 0.07, rBase * 0.1, h * 0.25, 6).translate(0, h * 0.1, 0));
  return merge(parts);
};
export const buildHeadland = (parent: THREE.Object3D) => {
  const defs = [
    { cx: -230, cz: -120, rx: 140, rz: 190, h: 46, name: "A", pines: 150, light: true },
    { cx: 420, cz: -300, rx: 190, rz: 170, h: 38, name: "B", pines: 80, light: false },
  ];
  const rockM = lam("w_headrock", () => ({ map: rockTex(), vertexColors: true }));
  for (const d of defs) {
    const nx = 64, nz = 56, pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = d.cx + (i / nx * 2 - 1) * d.rx * 1.25, z = d.cz + (j / nz * 2 - 1) * d.rz * 1.25, y = headH(x, z, d.cx, d.cz, d.rx, d.rz, d.h) - 2.5;
      pos.push(x, y, z); uv.push(x / 30, z / 30);
      const e = 0.5, sl = Math.abs(headH(x + e, z, d.cx, d.cz, d.rx, d.rz, d.h) - headH(x - e, z, d.cx, d.cz, d.rx, d.rz, d.h)) + Math.abs(headH(x, z + e, d.cx, d.cz, d.rx, d.rz, d.h) - headH(x, z - e, d.cx, d.cz, d.rx, d.rz, d.h));
      const cliff = clamp01((sl - 0.5) * 1.1), top = clamp01((y - 4) / 8);
      col.push(0.72 * (1 - cliff) * top + (1 - top * (1 - cliff)) * (cliff ? 0.9 : 1.2) * 0.92 + 0.0, 0.95 * (1 - cliff) * top + (1 - top * (1 - cliff)) * 0.88, 0.5 * (1 - cliff) * top + (1 - top * (1 - cliff)) * 0.78);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 2, e = a + nx + 1; idx.push(a, c, b, a, e, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // recolour: green meadow on tops, rock on cliffs
    const cA = g.attributes.color as THREE.BufferAttribute, pA = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pA.count; k++) { const y = pA.getY(k), s = cA.getX(k); void s; const top = clamp01((y - 5) / 6); const nrm = g.attributes.normal as THREE.BufferAttribute, ny = nrm.getY(k), flat = clamp01((ny - 0.62) / 0.3), grass = top * flat;
      cA.setXYZ(k, 0.95 * (1 - grass) + 0.5 * grass, 0.88 * (1 - grass) + 0.8 * grass, 0.78 * (1 - grass) + 0.36 * grass); }
    const mm = new THREE.Mesh(g, rockM); mm.receiveShadow = true; mm.castShadow = false; mm.frustumCulled = false; parent.add(mm);
    // conifers
    const pm = lam("w_pine_a", () => ({ color: "#2f7a40" })), pm2 = lam("w_pine_b", () => ({ color: "#3b8a4a" })), pm3 = lam("w_pine_c", () => ({ color: "#27683a" }));
    const b = new Batch(), gA = pineGeo(1, 0.3);
    for (let i = 0; i < d.pines; i++) {
      const x = d.cx + (hsh(i, 11) * 2 - 1) * d.rx * 0.8, z = d.cz + (hsh(i, 12) * 2 - 1) * d.rz * 0.8, y = headH(x, z, d.cx, d.cz, d.rx, d.rz, d.h) - 2.5;
      if (y < 8) continue;
      const h = 7 + 8 * hsh(i, 13), mtx = M4(x, y - 0.3, z, 0, hsh(i, 14) * 6, 0, h, h, h);
      b.add(gA, [pm, pm2, pm3][i % 3], mtx);
    }
    b.build(parent, false);
    if (d.light) { // lighthouse on the tip: white tower with a red band, gallery, glass lantern and cap
      const lx = d.cx + 62, lz = d.cz + 95, ly = headH(lx, lz, d.cx, d.cz, d.rx, d.rz, d.h) - 2.5, LH = new THREE.Group();
      const white = L("#f6f3ea", {}, "lh"), red = L("#c4352f", {}, "lhr"), dark = L("#2d2f38", {}, "lhd");
      LH.add(mesh(new THREE.CylinderGeometry(2.0, 3.0, 8, 18).translate(0, 4, 0), white), mesh(new THREE.CylinderGeometry(1.6, 2.0, 7, 18).translate(0, 11.5, 0), red), mesh(new THREE.CylinderGeometry(1.3, 1.6, 7, 18).translate(0, 18.5, 0), white));
      LH.add(mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.4, 18).translate(0, 22.2, 0), dark), mesh(new THREE.TorusGeometry(2.3, 0.1, 6, 20).rotateX(Math.PI / 2).translate(0, 23.2, 0), dark));
      LH.add(mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.2, 14, 1, true).translate(0, 23.5, 0), P("#bfe6f0", 90, "#ffffff", "lhg")));
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.2, 2.2) })); lamp.position.y = 23.5; lamp.layers.set(NOINK); LH.add(lamp);
      LH.add(mesh(new THREE.ConeGeometry(1.7, 2.2, 14).translate(0, 25.7, 0), red));
      for (let k = 0; k < 3; k++) LH.add(mesh(new THREE.BoxGeometry(0.5, 0.9, 0.12), dark, Math.sin(k * 2.1) * 1.7, 6 + k * 5.5, Math.cos(k * 2.1) * 1.7));
      LH.position.set(lx, ly, lz); LH.scale.setScalar(1.0); parent.add(LH);
      (parent as THREE.Group).userData.lighthouse = { pos: [lx, ly + 23.5, lz] };
    }
  }
};

// ---------------------------------------------------------------- Florence: houses behind the dunes
export const buildTown = (parent: THREE.Object3D) => {
  const b = new Batch();
  const spots: [number, number, number, number, number][] = [];
  for (let i = 0; i < 26; i++) { const x = -150 + i * 12.5 + 5 * hsh(i, 1), z = 132 + 78 * hsh(i, 2) ** 1.2 + (i % 3) * 5; spots.push([x, z, 5.5 + 3.5 * hsh(i, 3), 6 + 3 * hsh(i, 4), 6.5 + 2.5 * hsh(i, 5)]); }
  spots.forEach(([x, z, w, d, h], i) => { if (Math.abs(x) < 60 && z > 205) return; house(b, x, z, Math.PI + (hsh(i, 6) - 0.5) * 0.35, w + 1.5, d, h, i, sandY(x, z)); });
  b.build(parent, true);
  // distant town ridge: second row of houses and trees on the hill
  const b2 = new Batch();
  for (let i = 0; i < 30; i++) { const x = -260 + i * 17.5 + 9 * hsh(i, 21), z = 305 + 70 * hsh(i, 22); if (Math.abs(x) < 40 && z < 330) continue; house(b2, x, z, Math.PI + (hsh(i, 23) - 0.5) * 0.4, 7 + 3 * hsh(i, 24), 8, 7 + 3 * hsh(i, 25), i + 3, sandY(x, z)); }
  b2.build(parent, true);
  const gA = pineGeo(1, 0.3), b3 = new Batch(), pm = lam("w_pine_a", () => ({ color: "#2f7a40" })), pm2 = lam("w_pine_b", () => ({ color: "#3b8a4a" }));
  for (let i = 0; i < 140; i++) { const x = -330 + 660 * hsh(i, 31), z = 270 + 150 * hsh(i, 32); const y = sandY(x, z); if (z < 300 && Math.abs(x) < 90) continue; const h = 8 + 9 * hsh(i, 33); b3.add(gA, i % 2 ? pm : pm2, M4(x, y - 0.3, z, 0, hsh(i, 34) * 6, 0, h, h, h)); }
  b3.build(parent, false);
  void quad; void V3v; void lathe; void V; void barkTex;
};
