// Shared helpers for the procedural props (no external assets): materials, rounded/lofted/swept geometry.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "../shade";
import { lam, Batch } from "../build";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const hsh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const phong = (o: THREE.MeshPhongMaterialParameters, liftK = 0.2) => twoTone(new THREE.MeshPhongMaterial(o), liftK);
const mats = new Map<string, THREE.Material>();
export const mat = <T extends THREE.Material>(k: string, mk: () => T) => { let m = mats.get(k) as T; if (!m) { m = mk(); mats.set(k, m); } return m; };
/** cached two-tone lambert by colour */
export const L = (color: string, extra: Partial<THREE.MeshLambertMaterialParameters> = {}, key = "") => lam("pc" + color + key, () => ({ color, ...extra }));
/** cached glossy two-tone phong by colour */
export const P = (color: string, shininess = 80, specular = "#ffffff", key = "") => mat("pp" + color + shininess + specular + key, () => phong({ color, specular, shininess }, 0.3));
export const glow = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });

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
export const rbox = (w: number, h: number, d: number, r: number, sx = 6, sy = 4, sz = 4) => {
  const g = new THREE.BoxGeometry(w, h, d, sx, sy, sz), p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const half = [w / 2, h / 2, d / 2], e = new THREE.Vector3(), q = [0, 0, 0], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (let a = 0; a < 3; a++) { const c = v.getComponent(a), lim = half[a] - r; q[a] = THREE.MathUtils.clamp(c, -lim, lim); e.setComponent(a, c - q[a]); }
    const Ln = e.length();
    if (Ln < 1e-6) continue;
    e.divideScalar(Ln);
    p.setXYZ(i, q[0] + e.x * r, q[1] + e.y * r, q[2] + e.z * r); n.setXYZ(i, e.x, e.y, e.z);
  }
  return g;
};
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o;
};
/** lathe from [radius, y] pairs (axis = y) */
export const lathe = (pts: [number, number][], seg = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** box-section ribbon swept along a polyline: width w across (binormal), depth d out along nrm (from d0). Flat-shaded; use DoubleSide materials. */
export const sweepBox = (pts: THREE.Vector3[], nrm: THREE.Vector3[], w: number, d: number, d0 = 0) => {
  const n = pts.length, pos: number[] = [], T = V(0, 0, 0), B = V(0, 0, 0), N = V(0, 0, 0);
  const rings: THREE.Vector3[][] = [];
  for (let i = 0; i < n; i++) {
    T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    B.crossVectors(T, nrm[i]).normalize(); N.crossVectors(B, T).normalize();
    const c = [[-w / 2, d0], [w / 2, d0], [w / 2, d0 + d], [-w / 2, d0 + d]].map(([b, nn]) => pts[i].clone().addScaledVector(B, b).addScaledVector(N, nn));
    rings.push(c);
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % 4], c = rings[i + 1][(k + 1) % 4], e = rings[i + 1][k];
    for (const p of [a, b, c, a, c, e]) pos.push(p.x, p.y, p.z);
  }
  for (const [r, flip] of [[rings[0], true], [rings[n - 1], false]] as const) {
    const o = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    for (const k of o) pos.push(r[k].x, r[k].y, r[k].z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
};
/** tapered round tube along a curve; radius rFn(t), cross-section scaled by zs on the second axis */
export const taperTube = (curve: THREE.Curve<THREE.Vector3>, rFn: (t: number) => number, seg = 16, rad = 8, zs = 1) => {
  const pos: number[] = [], idx: number[] = [], up = V(0, 1, 0), uv: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = curve.getPointAt(t), T = curve.getTangentAt(t);
    let B = V(0, 0, 0).crossVectors(T, up); if (B.lengthSq() < 1e-6) B = V(1, 0, 0); B.normalize();
    const N = V(0, 0, 0).crossVectors(B, T).normalize(), r = rFn(t);
    for (let k = 0; k < rad; k++) {
      const a = (k / rad) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r * zs;
      pos.push(p.x + B.x * c + N.x * s, p.y + B.y * c + N.y * s, p.z + B.z * c + N.z * s); uv.push(k / rad, t);
    }
  }
  for (let i = 0; i < seg; i++) for (let k = 0; k < rad; k++) {
    const a = i * rad + k, b = i * rad + ((k + 1) % rad), c = (i + 1) * rad + ((k + 1) % rad), d = (i + 1) * rad + k;
    idx.push(a, d, c, a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
export const merge = (gs: THREE.BufferGeometry[]) => {
  const ng = gs.map((g) => { const x = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(x.attributes)) if (!["position", "normal", "uv"].includes(k)) x.deleteAttribute(k);
    if (!x.attributes.normal) x.computeVertexNormals(); if (!x.attributes.uv) x.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); return x; });
  return mergeGeometries(ng, false)!;
};
export const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
export const shadows = (o: THREE.Object3D, cast = true) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } });
export { Batch, lam };
