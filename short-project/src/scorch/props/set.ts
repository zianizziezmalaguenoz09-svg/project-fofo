// Set pieces: giant lathe spoon, grandstand with rails + 3D hand mirrors, barber interior bits, Vegas pool extras.
import * as THREE from "three";
import { ctex } from "../paint";
import { NOINK } from "../ink";
import { V, L, P, mat, glow, box, mesh, lathe, Batch, M4, taperTube, gridGeo, hsh } from "./util";
import * as TX from "../textures";
import { twoTone } from "../shade";

/** giant polished spoon, standing upright facing +z; bowl dish is a lathe (axis z), handle a tapered swept tube */
export const makeSpoon = (sx: number, sz: number) => {
  const G = new THREE.Group(), sm = mat("spoonM2", () => P("#e4e9ee", 140, "#ffffff", "sp").clone());
  (sm as THREE.MeshPhongMaterial).map = TX.tSpoon(); (sm as THREE.MeshPhongMaterial).side = THREE.DoubleSide; (sm as THREE.MeshPhongMaterial).envMap = TX.envMapFor("day"); (sm as THREE.MeshPhongMaterial).reflectivity = 0.55;
  const prof: [number, number][] = [[0, -0.55]]; for (let i = 1; i <= 10; i++) { const r = i / 10; prof.push([r, -0.55 * (1 - r * r)]); } prof.push([1.04, 0.02], [1.0, 0.05], [0.96, 0.0]); for (let i = 10; i >= 1; i--) { const r = (i / 10) * 0.95; prof.push([r, -0.55 * (1 - (r / 1.0) ** 2) - 0.08]); } prof.push([0, -0.63]);
  const bowl = new THREE.Mesh(lathe(prof, 40).rotateX(Math.PI / 2).scale(2.4, 3.3, 3.4), sm);
  bowl.position.set(sx, 9.4, sz - 0.2); bowl.rotation.x = -0.08; bowl.castShadow = bowl.receiveShadow = true; G.add(bowl);
  const hm = P("#dfe6ee", 150, "#ffffff", "spH").clone(); (hm as THREE.MeshPhongMaterial).envMap = TX.envMapFor("day"); (hm as THREE.MeshPhongMaterial).reflectivity = 0.6;
  const curve = new THREE.CatmullRomCurve3([V(sx, 6.4, sz - 0.6), V(sx + 0.25, 5.0, sz - 0.62), V(sx + 0.1, 3.4, sz - 0.62), V(sx - 0.2, 1.8, sz - 0.6), V(sx - 0.05, 0.5, sz - 0.6), V(sx, 0.1, sz - 0.6)], false, "catmullrom", 0.5);
  const h = new THREE.Mesh(taperTube(curve, (t) => 0.48 - 0.26 * Math.min(1, t * 2.2) + 0.3 * Math.pow(Math.max(0, t - 0.6) / 0.4, 2), 60, 20, 0.4), hm); h.castShadow = true; G.add(h);
  return G;
};

/** tiered grandstand with steps, railings, back rail */
export const buildStand = (b: Batch, x0: number, z0: number) => {
  const st = L("#b9ae9a", {}, "stand"), rail = P("#8d949c", 50, "#ffffff", "rail"), tr = L("#d6cdb8", {}, "tread");
  for (let r = 0; r < 5; r++) {
    b.add(new THREE.BoxGeometry(18, 0.8 * (r + 1), 2.2), st, M4(x0, 0.4 * (r + 1), z0 + 1.1 + r * 2.2));
    b.add(new THREE.BoxGeometry(18.2, 0.08, 2.25), tr, M4(x0, 0.8 * (r + 1) + 0.04, z0 + 1.1 + r * 2.2));
  }
  for (const sx of [-9.1, 9.1]) for (let r = 0; r < 5; r++) { b.add(new THREE.BoxGeometry(0.1, 1.0, 0.1), rail, M4(x0 + sx, 0.8 * (r + 1) + 0.5, z0 + 0.2 + r * 2.2)); }
  for (const sx of [-9.1, 9.1]) b.add(new THREE.BoxGeometry(0.08, 0.08, 11.4), rail, M4(x0 + sx, 4.8, z0 + 6.0, 0.2, 0, 0));
  b.add(new THREE.BoxGeometry(18.2, 0.08, 0.08), rail, M4(x0, 5.3, z0 + 11.1)); for (let k = -9; k <= 9; k += 3) b.add(new THREE.BoxGeometry(0.07, 1.2, 0.07), rail, M4(x0 + k, 4.7, z0 + 11.1));
};
/** 60 hand mirrors as discs on handles, tilted toward the spot */
export const makeHandMirrors = (pos: [number, number, number][], target: [number, number, number]) => {
  const G = new THREE.Group(), n = pos.length;
  const disc = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 16).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.7, 1.55) }), n);
  const frame = new THREE.InstancedMesh(new THREE.TorusGeometry(0.145, 0.016, 6, 16), P("#c8a24e", 80, "#fff", "mframe"), n);
  const handle = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6).translate(0, -0.11 - 0.14, 0), P("#6a4a30", 20, "#fff", "mh"), n);
  const o = new THREE.Object3D(), t = V(...target);
  pos.forEach((p, i) => { o.position.set(p[0] + 0.05, p[1], p[2] - 0.12); o.lookAt(o.position.x + (t.x - o.position.x) * 0.2, o.position.y + (t.y - o.position.y) * 0.2 + 0.4, o.position.z + (t.z - o.position.z) * 0.2); o.updateMatrix(); disc.setMatrixAt(i, o.matrix); frame.setMatrixAt(i, o.matrix); handle.setMatrixAt(i, o.matrix); });
  for (const m of [disc, frame, handle]) { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; G.add(m); }
  return G;
};

/** barber shop interior dressing on the front wall (text-free): wall mirror, shelf of bottles, counter with jars */
export const buildBarberInterior = (b: Batch, sx: number, sz: number) => {
  const wood = L("#6a4430", {}, "bwood"), gold = P("#c9a24e", 80, "#fff", "bgold");
  const z = sz - 0.02;
  b.add(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 28).rotateX(Math.PI / 2).scale(1, 1.25, 1), gold, M4(sx + 1.35, 1.65, z - 0.04));
  b.add(new THREE.CylinderGeometry(0.54, 0.54, 0.04, 28).rotateX(Math.PI / 2).scale(1, 1.25, 1), mat("bmirror", () => glow(1.1, 1.2, 1.3)), M4(sx + 1.35, 1.65, z - 0.075));
  b.add(new THREE.BoxGeometry(1.8, 0.06, 0.3), wood, M4(sx - 2.3, 1.55, z - 0.15)); b.add(new THREE.BoxGeometry(1.8, 0.06, 0.3), wood, M4(sx - 2.3, 1.2, z - 0.15));
  const cols = ["#3a7fd0", "#d4503c", "#3caf6a", "#e6b52e", "#8a5ac8", "#f0f0e6"];
  for (let i = 0; i < 8; i++) for (const [y, k] of [[1.58, 0], [1.23, 3]] as const) b.add(lathe([[0, 0], [0.05, 0], [0.05, 0.14], [0.025, 0.2], [0.025, 0.26], [0, 0.26]], 10), L(cols[(i + k) % 6], {}, "bot" + ((i + k) % 6)), M4(sx - 3.0 + i * 0.22, y, z - 0.15));
  b.add(new THREE.BoxGeometry(2.0, 0.9, 0.55), wood, M4(sx - 2.3, 0.45, z - 0.3));
  b.add(new THREE.BoxGeometry(2.1, 0.05, 0.6), L("#d8d2c4", {}, "ctop"), M4(sx - 2.3, 0.92, z - 0.3));
  b.add(lathe([[0, 0], [0.08, 0], [0.08, 0.2], [0.06, 0.24], [0, 0.24]], 10), L("#cfe3ee", {}, "jar"), M4(sx - 2.7, 0.94, z - 0.3));
};

/** caustic overlay for the pool floor (additive, animated by offset) */
export const causticTex = () => ctex("causticT", 256, 256, (g, r) => {
  g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(200,255,255,0.8)"; g.lineWidth = 2.2;
  for (let i = 0; i < 70; i++) { const x = r() * 256, y = r() * 256, s = 14 + r() * 24; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + s, y + oy - s * 0.6, x + ox + 2 * s, y + oy + (r() - 0.5) * s); g.stroke(); } }
});
export const makeRing = () => { const G = new THREE.Group(); const segs = 12; for (let i = 0; i < segs; i++) { const a = i / segs * Math.PI * 2; const m = mesh(new THREE.TorusGeometry(0.5, 0.11, 8, 4, Math.PI * 2 / segs * 0.98).rotateX(Math.PI / 2), L(i % 2 ? "#ffffff" : "#ff5a8a", {}, "ring" + (i % 2)), 0, 0, 0, false); m.rotation.y = -a; G.add(m); } return G; };
void NOINK; void box; void taperTube; void gridGeo; void hsh;

/** rounded cartoon splash: crown of tapered petals, spray droplets, foam ring. u = 0..1 since the jump-in */
export class Splash {
  g = new THREE.Group(); private petals: THREE.Mesh[] = []; private drops: THREE.Mesh[] = []; private foam: THREE.Mesh; private col: THREE.Mesh;
  constructor() {
    const white = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.2, 1.25) }), aqua = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.95, 1.0) });
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12).translate(0, 0.8, 0), i % 2 ? white : aqua); this.petals.push(m); this.g.add(m); }
    this.col = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.4, 1, 18).translate(0, 0.5, 0), aqua); this.g.add(this.col);
    for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), i % 3 ? white : aqua); this.drops.push(m); this.g.add(m); }
    this.foam = new THREE.Mesh(new THREE.TorusGeometry(1, 0.16, 8, 32).rotateX(Math.PI / 2), white); this.g.add(this.foam);
  }
  /** u 0..1 over ~18 f; s scales the whole crown; col = false drops the solid water column (a person rises through it) */
  update(u: number, s = 1, col = true) {
    this.g.visible = u >= 0; this.g.scale.setScalar(s); this.col.visible = col; if (u < 0) return;
    const up = Math.min(1, u / 0.35), fall = Math.max(0, (u - 0.5) / 0.5), e = 1 - (1 - up) ** 3, h = e * (1 - 0.55 * fall * fall);
    this.col.scale.set(1 - 0.5 * fall, 3.2 * h, 1 - 0.5 * fall);
    this.petals.forEach((m, i) => { const a = (i / 9) * Math.PI * 2, spread = 0.8 + 1.5 * e + 0.5 * fall, len = (1.5 + 1.6 * (i % 3) * 0.3) * h + 0.2; m.position.set(Math.cos(a) * spread * 0.9, 0.1, Math.sin(a) * spread * 0.9); m.scale.set(0.62 + 0.08 * (i % 2), len * 0.8, 0.62); m.rotation.set(Math.sin(a) * 0.55 * e, 0, -Math.cos(a) * 0.55 * e); });
    this.drops.forEach((m, i) => { const a = hsh(i, 1) * 6.283, sp = 1.2 + 3.2 * hsh(i, 2), v = 5 + 5 * hsh(i, 3), t = Math.max(0, (u - 0.04 * hsh(i, 4)) * 1.3); m.position.set(Math.cos(a) * sp * t * 1.4, Math.max(0.05, v * t - 7 * t * t), Math.sin(a) * sp * t * 1.4); const r = 0.17 + 0.17 * hsh(i, 5); m.scale.setScalar(t > 0 && m.position.y > 0.06 ? r : 0.001); });
    const fr = 1.2 + 3.6 * Math.min(1, u * 1.3); this.foam.scale.set(fr, 1, fr); this.foam.visible = true;
  }
}

// ---------------- giant striped parasols (shot 16) ----------------
const PARA_COLS = [["#e0373f", "#fff6e6"], ["#2a6fd0", "#fff6e6"], ["#f2b418", "#fff6e6"], ["#e0579a", "#fff6e6"]];
const paraTex = (c: number) => ctex("paraStripe" + c, 256, 8, (g) => { const n = 12; for (let i = 0; i < n; i++) { g.fillStyle = PARA_COLS[c][i % 2]; g.fillRect((i * 256) / n, 0, 256 / n + 1, 8); } });
export type ParaRig = { g: THREE.Group; top: THREE.Group; mat: THREE.MeshLambertMaterial };
/** origin = the canopy centre on the deck (y 0); `pole` = optional cantilever pole offset [dx, dz, top y] (else a centre pole);
 *  scale `top` (rim plane at height y) to open / furl: x,z = radius, y = height */
export const makeParasol = (R: number, y: number, c: number, pole?: [number, number, number]): ParaRig => {
  const g = new THREE.Group(), top = new THREE.Group(), steel = L("#d9d2c0", {}, "paraPole");
  const m = twoTone(new THREE.MeshLambertMaterial({ map: paraTex(c), side: THREE.DoubleSide }), 0.2) as THREE.MeshLambertMaterial;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(new THREE.Vector2(R * k, 0.3 * R * Math.pow(Math.max(0, 1 - k * k), 0.7))); }
  const canopy = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), m); canopy.castShadow = true; canopy.receiveShadow = true; top.add(canopy);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.1 * Math.sqrt(R / 4), 10, 8), steel); fin.position.y = 0.3 * R + 0.02; top.add(fin);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.995, 0.06, 6, 36).rotateX(Math.PI / 2), L("#fff6e6", {}, "paraRim")); top.add(ring);
  top.position.y = y; g.add(top);
  const pr = 0.08 * Math.sqrt(R / 4) + 0.04;
  if (pole) {
    const [dx, dz, ty] = pole;
    g.add(mesh(new THREE.CylinderGeometry(pr, pr * 1.2, ty, 10).translate(dx, ty / 2, dz), steel, 0, 0, 0));
    const a = V(dx, ty, dz), b = V(0, y - 0.15, 0), d = b.clone().sub(a), len = d.length();
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(pr * 0.8, pr * 0.8, len, 8), steel);
    arm.position.copy(a).addScaledVector(d, 0.5); arm.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); arm.castShadow = true; g.add(arm);
    g.add(mesh(new THREE.CylinderGeometry(pr * 0.7, pr * 0.7, 0.4, 8).translate(0, y - 0.2, 0), steel, 0, 0, 0));
  } else g.add(mesh(new THREE.CylinderGeometry(pr, pr * 1.15, y, 10).translate(0, y / 2, 0), steel, 0, 0, 0));
  g.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) q.castShadow = true; });
  return { g, top, mat: m };
};
/** thin cord between two points (unit cylinder along y, re-aimed every frame) */
export const makeCord = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), L("#f4efe2", {}, "cord")); return m; };
export const setCord = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
  const d = b.clone().sub(a), len = Math.max(0.001, d.length());
  m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
};
