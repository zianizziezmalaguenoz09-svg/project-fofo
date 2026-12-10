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

// ================================================================ v3 modelling helpers (real 3D props)
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../ink";
import { envMapFor } from "../textures";

/** bevelled box (smooth rounded edges, uv'd). r = bevel radius */
export const bevBox = (w: number, h: number, d: number, r = 0.03, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
/** deterministic 3D value noise (0..1) */
const h3 = (x: number, y: number, z: number, s: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453; return v - Math.floor(v); };
export const vnoise = (x: number, y: number, z: number, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const c = (a: number, b: number, d: number) => h3(xi + a, yi + b, zi + d, s), l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
};
export const fbm = (x: number, y: number, z: number, s = 0, oct = 3) => { let a = 0, k = 0.5, f = 1; for (let i = 0; i < oct; i++) { a += k * vnoise(x * f, y * f, z * f, s + i * 7); k *= 0.5; f *= 2.03; } return a / (1 - 0.5 ** oct); };
/** smooth-shaded noise displaced blob: base geometry -> welded -> radial/vector displacement amp*(fbm-0.5)*2 along the normal-ish direction */
export const lumpy = (g: THREE.BufferGeometry, amp: number, freq: number, seed: number, scale: [number, number, number] = [1, 1, 1], flatBase = -1e9) => {
  const x = g.clone(); x.deleteAttribute("normal"); x.deleteAttribute("uv"); const m = mergeVertices(x, 1e-4), p = m.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  const uv: number[] = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize(), d = (fbm(n.x * freq + seed, n.y * freq, n.z * freq, seed, 3) - 0.5) * 2 * amp;
    v.addScaledVector(n, d * v.length()); v.set(v.x * scale[0], Math.max(v.y * scale[1], flatBase), v.z * scale[2]); p.setXYZ(i, v.x, v.y, v.z);
    uv.push(Math.atan2(n.z, n.x) / 6.283 + 0.5, n.y * 0.5 + 0.5);
  }
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); m.computeVertexNormals(); return m;
};
/** shape -> bevelled extrusion, centred on z */
export const extr = (s: THREE.Shape, depth: number, bevel = 0.02, seg = 3, curve = 10) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: seg, curveSegments: curve }); g.translate(0, 0, -depth / 2); return g; };
/** tube along points (CatmullRom) */
export const tubeP = (pts: [number, number, number][], r: number, seg = 24, rad = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, rad);
/** micro-detail (nails, lugs, tread) never gets an ink line; it also is not seen by the ink depth pass */
export const detail = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => c.layers.set(NOINK)); return o; };
/** Phong + painted env reflection, two-tone lit. refl = env reflectivity */
export const E = (color: string, o: { shin?: number; refl?: number; spec?: string; key?: string; light?: "day" | "golden"; map?: THREE.Texture | null; bump?: THREE.Texture | null; bs?: number; side?: THREE.Side; vc?: boolean; transparent?: boolean; opacity?: number } = {}) =>
  mat(`E${color}${o.shin ?? 80}${o.refl ?? 0.2}${o.spec ?? ""}${o.key ?? ""}${o.light ?? "day"}${o.vc ? "v" : ""}`, () => {
    const m = twoTone(new THREE.MeshPhongMaterial({ color, specular: o.spec ?? "#ffffff", shininess: o.shin ?? 80, envMap: (o.refl ?? 0.2) > 0 ? envMapFor(o.light ?? "day") : null, reflectivity: o.refl ?? 0.2, combine: THREE.MixOperation, map: o.map ?? null, bumpMap: o.bump ?? null, bumpScale: o.bs ?? 1, side: o.side ?? THREE.FrontSide, vertexColors: !!o.vc, transparent: !!o.transparent, opacity: o.opacity ?? 1 }), 0.3); return m;
  });
/** two-tone MeshStandard (roughness / normal / map), metalness 0 (colour carried by the toon diffuse; spec + env on top) */
export const S = (key: string, o: THREE.MeshStandardMaterialParameters & { env?: "day" | "golden"; envI?: number }) =>
  mat("S" + key, () => { const { env, envI, ...rest } = o; const m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.8, ...rest }); if (env) { m.envMap = envMapFor(env); m.envMapIntensity = envI ?? 0.5; } return twoTone(m as never, 0.3) as unknown as THREE.MeshStandardMaterial; });
/** world-space repeated box UV helper: scales uv of a geometry */
export const uvScale = <T extends THREE.BufferGeometry>(g: T, su: number, sv = su) => { const u = g.attributes.uv as THREE.BufferAttribute; if (u) for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * su, u.getY(i) * sv); return g; };
/** merge many meshes sharing nothing special into groups by material (static props): returns a Group with one mesh per material */
export const bake = (parts: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4?][], cast = true) => {
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>(), grp = new THREE.Group();
  for (const [g0, m, mx] of parts) { const g = g0.clone(); if (mx) g.applyMatrix4(mx); const a = by.get(m); if (a) a.push(g); else by.set(m, [g]); }
  for (const [m, l] of by) { const mm = new THREE.Mesh(merge(l), m); mm.castShadow = cast; mm.receiveShadow = true; grp.add(mm); }
  return grp;
};
