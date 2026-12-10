// Modern full-size luxury saloon (generic, no logos): ~5.1 m x 1.9 m x 1.45 m. The body, roof and bonnet/boot are ONE smooth lofted
// surface (section control points per station along x: plan taper, shoulder crease, tumblehome, fastback roof profile). Glass,
// grille, lamps, seams, trim are patches/tubes laid on that same surface. pose() keeps mirrorMelt / badgeSlide / panelWave /
// door working: wave = vertex displacement of every "wavy" mesh (body + things stuck to it); the street-side front door is a
// separate group hinged at its front edge. Paint/glass/chrome are MeshPhysicalMaterial (clearcoat, env map) run through the
// scene's two-tone patch (shade.ts) so they still match the ink + two-tone look.
import * as THREE from "three";
import { ctex } from "../paint";
import { clamp01, smooth } from "../story";
import { twoTone } from "../shade";
import { V, mat, glow, lathe, rbox, mesh, gridGeo, L, merge, M4 } from "./util";
import * as TX from "../textures";

// ---------------------------------------------------------------- surface model
const LH = 2.55;
type Key = [number, number];
const hermite = (k: Key[]) => {
  const n = k.length, m = k.map((_, i) => (i === 0 ? (k[1][1] - k[0][1]) / (k[1][0] - k[0][0]) : i === n - 1 ? (k[n - 1][1] - k[n - 2][1]) / (k[n - 1][0] - k[n - 2][0]) : (k[i + 1][1] - k[i - 1][1]) / (k[i + 1][0] - k[i - 1][0])));
  return (x: number) => {
    if (x <= k[0][0]) return k[0][1]; if (x >= k[n - 1][0]) return k[n - 1][1];
    let i = 0; while (x > k[i + 1][0]) i++;
    const h = k[i + 1][0] - k[i][0], t = (x - k[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
};
const topF = hermite([[-2.55, 0.9], [-2.5, 0.99], [-2.3, 1.045], [-2.0, 1.052], [-1.7, 1.17], [-1.45, 1.31], [-1.2, 1.405], [-0.8, 1.45], [-0.4, 1.455], [0, 1.44], [0.3, 1.3], [0.55, 1.15], [0.85, 1.03], [1.1, 1.0], [1.6, 0.955], [2.0, 0.9], [2.35, 0.845], [2.5, 0.8], [2.55, 0.7]]);
const beltF = hermite([[-2.55, 0.9], [-2.2, 1.03], [-1.0, 1.02], [0, 0.995], [1.0, 0.95], [2.0, 0.84], [2.5, 0.74], [2.55, 0.68]]);
const ybF = hermite([[-2.55, 0.42], [-2.4, 0.3], [-2.0, 0.2], [-1.0, 0.17], [1.0, 0.17], [1.9, 0.18], [2.3, 0.27], [2.55, 0.36]]);
const wSF = hermite([[-2.55, 0.84], [-2.3, 0.89], [-1.8, 0.93], [-1.0, 0.945], [0, 0.95], [1.0, 0.945], [1.8, 0.935], [2.3, 0.915], [2.55, 0.88]]);
const kw = (x: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / LH), 7.5)), 1 / 2.2);
const KP = 13;
/** half-section control points [z, y] at station x (z >= 0), bottom centre -> side -> shoulder -> greenhouse/deck -> top centre */
const ctrl = (x: number): number[][] => {
  const k = kw(x), a = wSF(x) * k, yb = ybF(x), yB = beltF(x), yT = Math.max(topF(x), yB + 0.015), h = yT - yB, c = smooth((h - 0.03) / 0.22);
  const wR = (0.6 - 0.07 * Math.pow(Math.abs(x + 0.6) / 1.8, 2)) * k, wG = 0.885 * a;
  const P: number[][] = [[0, yb], [0.45 * a, yb], [0.72 * a, yb + 0.012], [0.85 * a, yb + 0.09], [0.975 * a, yb + 0.56 * (yB - yb)], [a, yB - 0.2], [0.955 * a, yB - 0.04]];
  const dz = [0.915, 0.75, 0.5, 0.25, 0.1], df = [0, 0.55, 0.86, 0.97, 0.995], yc0 = yB + 0.03, yc1 = yT - 0.05, ck = [0, 0.42, 0.8];
  for (let i = 0; i < 5; i++) {
    const dk = [dz[i] * a, yB + 0.012 + (yT - yB - 0.012) * df[i]];
    const cb = i < 3 ? [wG + (wR - wG) * ck[i], yc0 + (yc1 - yc0) * ck[i]] : i === 3 ? [wR, yT - 0.022] : [wR * 0.5, yT - 0.004];
    P.push([dk[0] + (cb[0] - dk[0]) * c, dk[1] + (cb[1] - dk[1]) * c]);
  }
  P.push([0, yT]);
  return P;
};
const cr = (P: number[][], t: number): [number, number] => {
  const n = P.length, i = Math.max(0, Math.min(n - 2, Math.floor(t))), u = t - i;
  const p1 = P[i], p2 = P[i + 1], p0 = i > 0 ? P[i - 1] : [-P[1][0], P[1][1]], p3 = i + 2 < n ? P[i + 2] : [-P[n - 2][0], P[n - 2][1]], u2 = u * u, u3 = u2 * u;
  const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
};
const hp = (x: number, t: number) => cr(ctrl(x), t);
const tAtY = (x: number, y: number, t0 = 0, t1 = KP - 1) => {
  const P = ctrl(x); y = Math.max(P[0][1] + 0.004, Math.min(y, P[KP - 1][1] - 0.004));
  let prev = cr(P, t0);
  for (let t = t0 + 0.1; t <= t1 + 1e-6; t += 0.1) { const q = cr(P, t); if ((prev[1] - y) * (q[1] - y) <= 0 && q[1] !== prev[1]) return t - 0.1 + (0.1 * (y - prev[1])) / (q[1] - prev[1]); prev = q; }
  return t1;
};
const zAtY = (x: number, y: number) => { const t = tAtY(x, y); return hp(x, t)[0]; };
const tAtZ = (x: number, z: number, t0 = 7) => {
  const P = ctrl(x); let prev = cr(P, t0);
  if (z >= prev[0]) return t0;
  for (let t = t0 + 0.1; t <= KP - 1 + 1e-6; t += 0.1) { const q = cr(P, t); if (q[0] <= z) return t - 0.1 + (0.1 * (prev[0] - z)) / Math.max(1e-6, prev[0] - q[0]); prev = q; }
  return KP - 1;
};
/** outward unit normal in the section plane at (x, t): [nz, ny] */
const nrm = (x: number, t: number): [number, number] => {
  const P = ctrl(x), a = cr(P, Math.max(0, t - 0.03)), b = cr(P, Math.min(KP - 1, t + 0.03)), dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1;
  return [dy / l, -dz / l];
};
const sp = (x: number, t: number, s = 1, off = 0): [number, number, number] => { const [z, y] = hp(x, t), [nz, ny] = nrm(x, t); return [x, y + ny * off, s * (z + nz * off)]; };
const sideAt = (x: number, y: number, s: number, off = 0) => sp(x, tAtY(x, y, 0, 7.3), s, off);
const topAt = (x: number, z: number, s: number, off = 0) => sp(x, tAtZ(x, z, 7), s, off);
/** x of the nose (sx = 1) / tail (sx = -1) surface at |z| and height y */
const endX = (sx: number, z: number, y: number) => {
  let lo = 0.9, hi = LH - 0.0005; const f = (xx: number) => zAtY(sx * xx, y) - z;
  if (f(lo) <= 0) return sx * lo;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
  return sx * lo;
};

// ---------------------------------------------------------------- geometry helpers
const C0 = new THREE.Vector3(0, 0.65, 0);
/** grid patch on the surface, auto-oriented outward, lifted along its own normals by off */
const patch = (nu: number, nv: number, fn: (u: number, v: number) => [number, number, number], off = 0) => {
  const g = gridGeo(nu, nv, fn), p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  let s = 0; for (let i = 0; i < p.count; i++) s += n.getX(i) * (p.getX(i) - C0.x) + n.getY(i) * (p.getY(i) - C0.y) + n.getZ(i) * (p.getZ(i) - C0.z);
  if (s < 0) { const ix = g.index!, a = ix.array as Uint16Array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } ix.needsUpdate = true; g.computeVertexNormals(); }
  if (off) { const nn = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + nn.getX(i) * off, p.getY(i) + nn.getY(i) * off, p.getZ(i) + nn.getZ(i) * off); g.computeVertexNormals(); }
  return g;
};
const tube = (pts: THREE.Vector3[], r: number, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, "centripetal"), Math.max(8, pts.length * 2), r, 5, closed);
/** rounded polyline (corner radius r) densified to ~step */
const rpath = (pts: [number, number][], r: number, step = 0.08) => {
  const out: [number, number][] = [pts[0]];
  const seg = (a: [number, number], b: [number, number]) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let i = 1; i <= n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); };
  let cur = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], d0 = Math.hypot(p[0] - cur[0], p[1] - cur[1]), d1 = Math.hypot(q[0] - p[0], q[1] - p[1]), rr = Math.min(r, d0 * 0.45, d1 * 0.45);
    const a: [number, number] = [p[0] + ((cur[0] - p[0]) / d0) * rr, p[1] + ((cur[1] - p[1]) / d0) * rr], b: [number, number] = [p[0] + ((q[0] - p[0]) / d1) * rr, p[1] + ((q[1] - p[1]) / d1) * rr];
    seg(cur, a); for (let k = 1; k < 5; k++) { const u = k / 5; out.push([(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * p[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * p[1] + u * u * b[1]]); }
    cur = b; out.push(b);
  }
  seg(cur, pts[pts.length - 1]); return out;
};
const tex = {
  grille: () => ctex("grillT4", 256, 96, (g) => {
    g.fillStyle = "#07090c"; g.fillRect(0, 0, 256, 96); g.strokeStyle = "#2a313c"; g.lineWidth = 1.2;
    for (let i = -96; i < 256; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 96, 96); g.stroke(); g.beginPath(); g.moveTo(i + 96, 0); g.lineTo(i, 96); g.stroke(); }
    for (const y of [1, 95]) { g.fillStyle = "#aeb7c2"; g.fillRect(0, y - 2, 256, 3); }
  }),
  plate: (c: string, k: string) => ctex(k, 128, 28, (g) => { g.fillStyle = c; g.fillRect(0, 0, 128, 28); g.strokeStyle = "#20242a"; g.lineWidth = 2.4; g.strokeRect(2, 2, 124, 24); }),
};

// ---------------------------------------------------------------- build spec (cached: one for the hero, one for the cheap cars)
type Kind = "paint" | "glass" | "chrome" | "dark" | "grille" | "plW" | "plY" | "drl" | "lampW" | "tail" | "amber" | "arch" | "tailB";
type Slot = "main" | "door" | "nodoor";
type Ent = { g: THREE.BufferGeometry; k: Kind; wavy: boolean; slot: Slot; cast: boolean };
type Spec = { ents: Ent[]; pivX: number; pivZ: number };
const SPEC: Record<string, Spec> = {};
const RA = 0.41, WX = [1.62, -1.41], WR = 0.341, WZ = 0.775;

const buildSpec = (hero: boolean): Spec => {
  const ents: Ent[] = [];
  const add = (g: THREE.BufferGeometry, k: Kind, o: Partial<Ent> = {}) => { ents.push({ g, k, wavy: true, slot: "main", cast: false, ...o }); };
  const hi = hero, q = hi ? 1 : 0.6;
  // ---- body loft
  { const nx = hi ? 150 : 110, sub = hi ? 4 : 2, m = (KP - 1) * sub + 1, R = 2 * m - 2, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= nx; i++) {
      const x = -LH * Math.cos((Math.PI * i) / nx), P = ctrl(x), half: [number, number][] = [];
      for (let j = 0; j < m; j++) half.push(cr(P, j / sub));
      for (let j = 0; j < R; j++) {
        const h = j < m ? j : R - j; let y = half[h][1]; const z = (j < m ? 1 : -1) * half[h][0], yb0 = P[0][1];
        if (Math.abs(z) > 0.5) for (const wx of WX) { const dx = x - wx, dy = y - WR, r = Math.hypot(dx, dy); if (r < RA) { const k = RA / Math.max(r, 1e-4); y = Math.max(WR + (r < 1e-4 ? 1 : dy * k) * (r < 1e-4 ? RA : 1), yb0); const xx = r < 1e-4 ? x : wx + dx * k; pos.push(xx, y, z); y = NaN; break; } }
        if (!Number.isNaN(y)) pos.push(x, y, z);
      }
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + ((j + 1) % R), c = (i + 1) * R + ((j + 1) % R), d = (i + 1) * R + j; idx.push(a, c, b, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    add(g, "paint", { cast: true });
  }
  const pivX = 0.88, pivZ = zAtY(pivX, 0.6);
  const xf = (v: number) => 0.66 - 0.6 * v, xr = (v: number) => -1.55 + 0.23 * v, TB = 7.14, TT = 9.5, XB = -0.31, XP = -0.41;
  const gl = (s: number, xa: (v: number) => number, xb: (v: number) => number, nu: number) => patch(nu, 8, (u, v) => { const x0 = xa(v), x = x0 + (xb(v) - x0) * u; return sp(x, TB + (TT - TB) * v, s); }, 0.008);
  const loop = (s: number, xa: (v: number) => number, xb: (v: number) => number, r: number) => {
    const pts: THREE.Vector3[] = [], P = (u: number, v: number) => { const x0 = xa(v), x = x0 + (xb(v) - x0) * u; const [a, b, c] = sp(x, TB + (TT - TB) * v, s, 0.011); pts.push(V(a, b, c)); };
    for (let i = 0; i <= 18; i++) P(i / 18, 0); for (let i = 1; i <= 6; i++) P(1, i / 6); for (let i = 1; i <= 18; i++) P(1 - i / 18, 1); for (let i = 1; i < 6; i++) P(0, 1 - i / 6);
    return tube(pts, r, true);
  };
  const seam = (s: number, path: [number, number][]) => tube(rpath(path, 0.06).map(([x, y]) => { const [a, b, c] = sideAt(x, Math.min(y, beltF(x) - 0.006), s, 0.003); return V(a, b, c); }), 0.0045);
  const handle = (s: number, x: number, y: number) => { const [a, b, c] = sideAt(x, y, s, 0.008); return rbox(0.16, 0.024, 0.02, 0.009, 4, 2, 2).translate(a, b, c); };
  for (const s of [1, -1]) {
    const doorSide = hero && s > 0;
    // front door set (glass, chrome loop, seam, handle) -> door group (hero street side) or plain body parts
    const fd: [THREE.BufferGeometry, Kind][] = [
      [gl(s, xf, () => XB, 34), "glass"], [loop(s, xf, () => XB, 0.0065), "chrome"],
      [seam(s, [[0.88, 1.0], [0.88, 0.3], [-0.3, 0.3], [-0.3, 1.0]]), "dark"], [handle(s, -0.1, 0.915), "chrome"],
    ];
    if (doorSide) {
      const skin = patch(28, 8, (u, v) => { const x = pivX + (-0.3 - pivX) * u, t0 = tAtY(x, 0.3, 0, 7); return sp(x, t0 + (7.02 - t0) * v, s); }, 0.012);
      add(skin.clone().translate(-pivX, 0, -pivZ), "paint", { wavy: false, slot: "door", cast: true });
      for (const [g, k] of fd) { add(g.clone().translate(-pivX, 0, -pivZ), k, { wavy: false, slot: "door" }); add(g, k, { slot: "nodoor" }); }
    } else for (const [g, k] of fd) add(g, k);
    add(gl(s, () => XP, xr, 30), "glass");
    add(patch(2, 8, (u, v) => sp(XB + (XP - XB) * u, TB + (TT - TB) * v, s), 0.008), "glass");
    add(loop(s, () => XP, xr, 0.0065), "chrome");
    // belt chrome + roof-edge chrome
    { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const x = 0.7 - (2.35 * i) / 40, [a, b, c] = sp(x, 7.05, s, 0.012); pts.push(V(a, b, c)); } add(tube(pts, 0.0075), "chrome"); }
    // rear door + panel gaps
    add(seam(s, [[-0.34, 1.0], [-0.34, 0.3], [-1.08, 0.3], [-1.08, 1.02]]), "dark"); add(handle(s, -0.88, 0.93), "chrome");
    // bonnet gaps (cowl, side edges, front edge) and boot lid gaps
    { const pts: THREE.Vector3[] = [], P = (x: number, z: number) => { const [a, b, c] = topAt(x, z, s, 0.003); pts.push(V(a, b, c)); };
      const zb = (x: number) => 0.68 * wSF(x) * kw(x);
      for (let i = 0; i <= 12; i++) P(2.36 - (i / 12) * 1.46, zb(2.36 - (i / 12) * 1.46)); add(tube(pts, 0.0045), "dark"); }
    { const pts: THREE.Vector3[] = [], P = (x: number, z: number) => { const [a, b, c] = topAt(x, z, s, 0.003); pts.push(V(a, b, c)); };
      const zb = (x: number) => 0.66 * wSF(x) * kw(x);
      for (let i = 0; i <= 8; i++) P(-2.0 - (i / 8) * 0.42, zb(-2.0 - (i / 8) * 0.42)); add(tube(pts, 0.0045), "dark"); }
    // wheel arches (black wells) + intakes / lamps (built below)
    for (const wx of WX) add(new THREE.CylinderGeometry(RA, RA, 0.42, 28, 1, true).rotateX(Math.PI / 2).translate(wx, WR, s * 0.71), "arch", { wavy: false });
    // headlight (swept-back wedge), LED daytime strip, projector glow
    const hlF = (u: number, v: number): [number, number] => { const z = 0.46 + 0.34 * u, yl = 0.665 + 0.08 * u, yu = 0.745 + 0.045 * u; return [z, yl + (yu - yl) * v]; };
    const endP = (sx: number, nu: number, nv: number, fn: (u: number, v: number) => [number, number], off: number) => patch(Math.round(nu * q) || 1, nv, (u, v) => { const [z, y] = fn(u, v); return [endX(sx, Math.abs(z), y), y, z]; }, off);
    add(endP(1, 22, 5, (u, v) => { const [z, y] = hlF(u, v); return [s * z, y]; }, 0.006), "glass");
    add(endP(1, 22, 1, (u, v) => { const [z, y] = hlF(u, 0.04 + 0.2 * v); return [s * z, y]; }, 0.011), "drl");
    add(patch(12, 2, (u, v) => { const a = u * Math.PI * 2, r = v * 0.03, [zc, yc] = hlF(0.2, 0.5), z = zc + r * Math.cos(a), y = yc + r * 0.9 * Math.sin(a); return [endX(1, z, y), y, s * z]; }, 0.011), "lampW");
    { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) { const [z, y] = hlF(i / 14, 1.04); pts.push(V(endX(1, z, y) + 0.004, y, s * (z + 0.004))); } add(tube(pts, 0.006), "chrome"); }
    // lower corner intake
    add(endP(1, 12, 3, (u, v) => [s * (0.62 + 0.18 * u), 0.385 + 0.095 * v], 0.004), "dark");
    // tail lamp: tall vertical wrap, brighter LED line + chrome base
    const tlF = (u: number, v: number): [number, number] => { const z = 0.42 + 0.42 * u, yl = 0.8 - 0.05 * u, yu = 0.99 - 0.02 * u; return [z, yl + (yu - yl) * v]; };
    add(endP(-1, 20, 6, (u, v) => { const [z, y] = tlF(u, v); return [s * z, y]; }, 0.006), "tail");
    add(endP(-1, 20, 1, (u, v) => { const [z, y] = tlF(u, 0.38 + 0.1 * v); return [s * z, y]; }, 0.01), "tailB");
    add(endP(-1, 20, 1, (u, v) => { const [z, y] = tlF(u, 0.72 + 0.07 * v); return [s * z, y]; }, 0.01), "tailB");
    { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) { const [z, y] = tlF(i / 14, -0.03); pts.push(V(endX(-1, z, y) - 0.004, y, s * (z + 0.004))); } add(tube(pts, 0.006), "chrome"); }
    // twin exhaust tips
    { const ex = endX(-1, 0.5, 0.45) + 0.03, tg = new THREE.CylinderGeometry(0.044, 0.04, 0.16, 14, 1, true).rotateZ(Math.PI / 2).translate(ex - 0.06, 0.45, s * 0.5); add(tg, "chrome", { wavy: false });
      add(new THREE.CircleGeometry(0.036, 12).rotateY(-Math.PI / 2).translate(ex + 0.005, 0.45, s * 0.5), "dark", { wavy: false }); }
  }
  // ---- windscreen + backlight + their chrome surrounds
  const wsF = (u: number, v: number) => { const x = 0.8 - 0.78 * u, gw = 0.66 - 0.14 * u, z = Math.abs(v) * gw, s = v < 0 ? -1 : 1; return sp(x, tAtZ(x, z, 7), s); };
  add(patch(26, 10, (u, v) => wsF(u, v * 2 - 1), 0.008), "glass");
  { const pts: THREE.Vector3[] = [], P = (u: number, v: number) => { const x = 0.8 - 0.78 * u, gw = 0.66 - 0.14 * u, z = Math.abs(v) * gw, [a, b, c] = sp(x, tAtZ(x, z, 7), v < 0 ? -1 : 1, 0.011); pts.push(V(a, b, c)); };
    for (let i = 0; i <= 12; i++) P(0, -1 + i / 6); for (let i = 1; i <= 12; i++) P(i / 12, 1); for (let i = 1; i <= 12; i++) P(1, 1 - i / 6); for (let i = 1; i < 12; i++) P(1 - i / 12, -1); add(tube(pts, 0.0065, true), "chrome"); }
  const blF = (u: number, v: number) => { const x = -1.5 - 0.46 * u, gw = 0.5 + 0.1 * u, z = Math.abs(v) * gw; return sp(x, tAtZ(x, z, 7), v < 0 ? -1 : 1); };
  add(patch(20, 10, (u, v) => blF(u, v * 2 - 1), 0.008), "glass");
  { const pts: THREE.Vector3[] = [], P = (u: number, v: number) => { const x = -1.5 - 0.46 * u, gw = 0.5 + 0.1 * u, z = Math.abs(v) * gw, [a, b, c] = sp(x, tAtZ(x, z, 7), v < 0 ? -1 : 1, 0.011); pts.push(V(a, b, c)); };
    for (let i = 0; i <= 12; i++) P(0, -1 + i / 6); for (let i = 1; i <= 8; i++) P(i / 8, 1); for (let i = 1; i <= 12; i++) P(1, 1 - i / 6); for (let i = 1; i < 8; i++) P(1 - i / 8, -1); add(tube(pts, 0.0065, true), "chrome"); }
  // ---- nose: grille, chrome surround, lower intake, front plate
  const nose = (sx: number, nu: number, nv: number, fn: (u: number, v: number) => [number, number], off: number) => patch(Math.round(nu * q) || 1, nv, (u, v) => { const [z, y] = fn(u, v); return [endX(sx, Math.abs(z), y), y, z]; }, off);
  add(nose(1, 26, 5, (u, v) => [(-0.36 - 0.06 * v) + (0.72 + 0.12 * v) * u, 0.5 + 0.15 * v], 0.005), "grille");
  { const loopPts = rpath([[-0.375, 0.49], [0.375, 0.49], [0.44, 0.66], [-0.44, 0.66], [-0.4, 0.55]], 0.025, 0.05).slice(0, -1).map(([z, y]) => V(endX(1, Math.abs(z), y) + 0.008, y, z * 1.004)); add(tube(loopPts, 0.0065, true), "chrome"); }
  add(nose(1, 24, 3, (u, v) => [-0.62 + 1.24 * u, 0.385 + 0.095 * v], 0.004), "dark");
  { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 20; i++) { const z = -0.62 + (1.24 * i) / 20; pts.push(V(endX(1, Math.abs(z), 0.375) + 0.006, 0.375, z)); } add(tube(pts, 0.008), "chrome"); }
  add(nose(1, 6, 2, (u, v) => [-0.25 + 0.5 * u, 0.395 + 0.085 * v], 0.011), "plW");
  // ---- tail: rear plate, diffuser, chrome strip
  add(nose(-1, 6, 2, (u, v) => [-0.25 + 0.5 * u, 0.68 + 0.09 * v], 0.011), "plY");
  add(nose(-1, 24, 3, (u, v) => [-0.62 + 1.24 * u, 0.4 + 0.14 * v], 0.004), "dark");
  { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) { const z = -0.4 + (0.8 * i) / 14; pts.push(V(endX(-1, Math.abs(z), 0.93) - 0.005, 0.93, z)); } add(tube(pts, 0.006), "chrome"); }
  return { ents, pivX, pivZ };
};

// ---------------------------------------------------------------- wheels
const wheelGeos = (() => {
  const caches: Record<string, Record<string, THREE.BufferGeometry>> = {};
  return (hi: boolean) => {
    const ck = hi ? "h" : "n"; if (caches[ck]) return caches[ck];
    const seg = hi ? 40 : 20, o: Record<string, THREE.BufferGeometry> = {};
    o.tyre = lathe([[0.236, -0.1], [0.262, -0.118], [0.3, -0.124], [0.325, -0.115], [0.338, -0.085], [0.341, -0.03], [0.341, 0.03], [0.338, 0.085], [0.325, 0.115], [0.3, 0.124], [0.262, 0.118], [0.236, 0.1]], seg).rotateX(Math.PI / 2);
    o.barrel = lathe([[0.226, -0.1], [0.234, -0.09], [0.234, 0.07], [0.244, 0.098], [0.238, 0.108], [0.228, 0.1]], seg).rotateX(Math.PI / 2);
    const mk = (ang: number, w0: number, w1: number) => { const sh = new THREE.Shape(); sh.moveTo(0.04, -w0 / 2); sh.lineTo(0.232, -w1 / 2); sh.lineTo(0.232, w1 / 2); sh.lineTo(0.04, w0 / 2); sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: hi, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 }).rotateZ(ang).translate(0, 0, 0.07); };
    const sp5: THREE.BufferGeometry[] = []; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; if (hi) { sp5.push(mk(a + 0.14, 0.04, 0.03), mk(a - 0.14, 0.04, 0.03)); } else sp5.push(mk(a, 0.06, 0.045)); }
    o.spokes = merge(sp5);
    o.back = new THREE.CircleGeometry(0.232, seg).translate(0, 0, 0.03);
    o.disc = new THREE.RingGeometry(0.1, 0.205, seg).translate(0, 0, 0.045);
    o.hub = new THREE.CylinderGeometry(0.055, 0.06, 0.03, 16).rotateX(Math.PI / 2).translate(0, 0, 0.085);
    o.cap = new THREE.CircleGeometry(0.03, 12).translate(0, 0, 0.102);
    o.lip = new THREE.TorusGeometry(0.236, 0.008, 6, seg).translate(0, 0, 0.098);
    o.caliper = rbox(0.075, 0.14, 0.04, 0.012, 2, 3, 2);
    caches[ck] = o; return o;
  };
})();

// ---------------------------------------------------------------- the car
const shadowTex = () => ctex("carShadowT", 64, 32, (g) => { const gr = g.createRadialGradient(32, 16, 2, 32, 16, 30); gr.addColorStop(0, "rgba(10,8,18,0.8)"); gr.addColorStop(0.7, "rgba(10,8,18,0.5)"); gr.addColorStop(1, "rgba(10,8,18,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 32); });
const phys = (key: string, o: THREE.MeshPhysicalMaterialParameters, ei: number, lift = 0.3) => mat("carP_" + key, () => { const m = new THREE.MeshPhysicalMaterial(o); m.userData.ei = ei; return twoTone(m as unknown as THREE.MeshPhongMaterial, lift) as unknown as THREE.MeshPhysicalMaterial; });
export type CarPose = { melt: number; wave: number; badge: number; door: number; dripT: number; spin: number; phase: number };
export type CarOpts = { paint?: string; hero?: boolean; extra?: boolean };
type MirrorRig = { hous: THREE.Mesh; drip: THREE.Mesh; s: number; extra: THREE.Mesh[]; glass: THREE.Mesh };
export class Car {
  group = new THREE.Group();
  private wheels: { g: THREE.Group; s: number }[] = [];
  private mir: MirrorRig[] = [];
  private badge!: THREE.Object3D; private door = new THREE.Group();
  private wavy: { m: THREE.Mesh; base?: Float32Array; wgt?: Float32Array }[] = [];
  private noDoor: THREE.Mesh[] = [];
  private hero: boolean;
  constructor(public opts: CarOpts = {}) {
    const hero = (this.hero = !!opts.hero), paint = opts.paint ?? "#1c2e5c";
    const M: Record<Kind, THREE.Material> = {
      paint: phys("paint" + paint, { color: paint, metalness: 0.6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }, 1.0),
      glass: phys("glass", { color: "#0c1220", metalness: 0.35, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }, 1.15, 0.2),
      chrome: phys("chrome", { color: "#c4ccd6", metalness: 1, roughness: 0.1 }, 1.2, 0.35),
      dark: L("#0b0c10", {}, "cdk"), grille: L("#ffffff", { map: tex.grille() }, "cgrl"), arch: L("#07080b", { side: THREE.DoubleSide }, "carchw"),
      plW: L("#ffffff", { map: tex.plate("#f4f4ee", "plateW3") }, "cplW"), plY: L("#ffffff", { map: tex.plate("#e6bd14", "plateY3") }, "cplY"),
      drl: mat("carDRL", () => glow(2.4, 2.5, 2.7)), lampW: mat("carLampW", () => glow(2.0, 1.9, 1.5)),
      tail: mat("carTail", () => glow(1.5, 0.1, 0.08)), tailB: mat("carTailB", () => glow(2.4, 0.35, 0.25)), amber: mat("carAmber", () => glow(2.0, 1.2, 0.2)),
    };
    const alloy = phys("alloy", { color: "#c9d0d8", metalness: 1, roughness: 0.22 }, 1.0, 0.35), tyre = L("#18181c", {}, "ctyre"), dark = M.dark, discM = L("#6f757e", { side: THREE.DoubleSide }, "cdisc"), red = L("#a8141c", {}, "ccal");
    const G = this.group, key = hero ? "h" : "n", spec = (SPEC[key] ??= buildSpec(hero));
    { const sh = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sh.position.y = 0.012; sh.renderOrder = 1; sh.layers.set(3); G.add(sh);
      const bm = new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      for (const wx of WX) for (const zs of [1, -1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.6).rotateX(-Math.PI / 2), bm); b.position.set(wx, 0.014, zs * WZ); b.renderOrder = 2; b.layers.set(3); G.add(b); }
      const ub = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#050507" })); ub.position.y = 0.1; ub.layers.set(3); G.add(ub); }
    this.door.position.set(spec.pivX, 0, spec.pivZ);
    for (const e of spec.ents) {
      const m = new THREE.Mesh(e.g, M[e.k]); m.castShadow = e.cast; m.receiveShadow = true;
      if (e.slot === "door") this.door.add(m); else G.add(m);
      if (e.slot === "nodoor") this.noDoor.push(m);
      if (e.wavy) this.wavy.push({ m });
    }
    if (hero) G.add(this.door); else this.door.visible = false;
    // wheels (spinning tyre + alloy + disc; static caliper) and their black arch wells are part of the spec
    const wg = wheelGeos(hero);
    for (const wx of WX) for (const zs of [1, -1]) {
      const w = new THREE.Group(); w.position.set(wx, WR, zs * WZ); if (zs < 0) w.rotation.y = Math.PI;
      const inner = new THREE.Group(); w.add(inner);
      const t = new THREE.Mesh(wg.tyre, tyre); t.castShadow = true; inner.add(t);
      inner.add(new THREE.Mesh(wg.barrel, alloy), new THREE.Mesh(wg.spokes, alloy), new THREE.Mesh(wg.back, dark), new THREE.Mesh(wg.disc, discM), new THREE.Mesh(wg.hub, alloy), new THREE.Mesh(wg.cap, dark));
      if (hero) inner.add(new THREE.Mesh(wg.lip, alloy));
      const cal = new THREE.Mesh(wg.caliper, red); cal.position.set(0.19 * Math.cos(0.6), 0.19 * Math.sin(0.6), 0.058); cal.rotation.z = 0.6; w.add(cal);
      G.add(w); this.wheels.push({ g: inner, s: zs });
    }
    // badge (generic round chrome emblem) on the nose
    const bch = M.chrome, bdark = M.paint;
    this.badge = new THREE.Group();
    const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.03, 28).rotateZ(Math.PI / 2), bch); bd.castShadow = true; this.badge.add(bd);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 8, 28).rotateY(Math.PI / 2), bch); rim.position.x = 0.012; this.badge.add(rim);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.034, 24).rotateZ(Math.PI / 2), bdark); core.position.x = 0.004; this.badge.add(core);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8).scale(0.5, 1, 1), bch); dot.position.x = 0.022; this.badge.add(dot);
    this.badge.scale.setScalar(0.82); G.add(this.badge);
    // wing mirrors: housing + stalk + indicator strip (pose() animates the melt)
    const hg = rbox(2, 2, 2, 0.78, 6, 6, 6), ig = new THREE.BoxGeometry(0.9, 0.1, 0.12);
    for (const s of [1, -1]) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.2, 8).rotateX(Math.PI / 2).rotateY(0.35 * s).translate(0.88, 0.98, s * 0.945), M.paint); G.add(stalk);
      const hous = new THREE.Mesh(hg, M.paint); hous.castShadow = true; G.add(hous);
      const ind = new THREE.Mesh(ig, M.amber); ind.position.set(0.1, -0.35, s * 0.95); hous.add(ind);
      const drip = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), M.paint); G.add(drip);
      const extra = [0, 1, 2].map(() => { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), M.paint); G.add(d); return d; });
      const gm = new THREE.Mesh(new THREE.CircleGeometry(1, 18).rotateY(-Math.PI / 2), phys('mirror', { color: '#7d8a9c', metalness: 1, roughness: 0.04, side: THREE.DoubleSide }, 1.5, 0.15)); G.add(gm);
      this.mir.push({ hous, drip, s, extra, glass: gm });
    }
    this.pose({ melt: 0, wave: 0, badge: -1, door: 0, dripT: -1, spin: 0, phase: 0 });
    this.setEnv(TX.envMapFor("day"), 0.35);
  }
  spinOnly(spin: number) { for (const w of this.wheels) w.g.rotation.z = -spin * w.s; }
  /** call with an env map (CubeTexture) to make paint/chrome/glass glossy */
  setEnv(env: THREE.Texture | null, k = 0.35) {
    this.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial; if (m && m.isMeshPhysicalMaterial) { m.envMap = env; m.envMapIntensity = ((m.userData.ei as number) ?? 1) * (k / 0.35); m.needsUpdate = true; } });
  }
  private ownWavy() {
    for (const w of this.wavy) {
      if (w.base) continue;
      const g = w.m.geometry.clone(); w.m.geometry = g;
      const p = g.attributes.position as THREE.BufferAttribute; w.base = (p.array as Float32Array).slice(); w.wgt = new Float32Array(p.count);
      for (let i = 0; i < p.count; i++) { const x = w.base[i * 3], z = w.base[i * 3 + 2], Wl = wSF(x) * kw(x); w.wgt[i] = clamp01((Math.abs(z) / Math.max(0.1, Wl) - 0.8) / 0.2) * clamp01(Wl / 0.5); }
    }
  }
  pose(p: CarPose) {
    const waving = p.wave > 0.01;
    if (waving) {
      this.ownWavy(); const a = p.wave, ph = p.phase;
      for (const w of this.wavy) {
        const pos = w.m.geometry.attributes.position as THREE.BufferAttribute, b = w.base!, sw = w.wgt!;
        for (let i = 0; i < pos.count; i++) {
          const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], s = sw[i];
          pos.setXYZ(i, x, y + a * 0.045 * Math.sin(x * 2.4 + z * 3.1 + ph) * clamp01((y - 0.35) / 0.3), z + (z < 0 ? -1 : 1) * a * 0.17 * Math.sin(x * 2.7 + y * 4.2 - ph) * s);
        }
        pos.needsUpdate = true; w.m.geometry.computeVertexNormals();
      }
      this.waved = true;
    } else if (this.waved) {
      for (const w of this.wavy) { if (!w.base) continue; const g = w.m.geometry, pos = g.attributes.position as THREE.BufferAttribute; (pos.array as Float32Array).set(w.base); pos.needsUpdate = true; g.computeVertexNormals(); }
      this.waved = false;
    }
    for (const w of this.wheels) w.g.rotation.z = -p.spin * w.s;
    const doorOn = this.hero && !waving;
    this.door.visible = doorOn; for (const m of this.noDoor) m.visible = !doorOn;
    this.door.rotation.y = p.door * 1.15;
    for (const m of this.mir) {
      const mt = p.melt, hy = 0.095 * (1 + 3.2 * mt), top = 1.06, ax = 0.16 * (1 - 0.3 * mt), az = 0.085 * (1 - 0.3 * mt);
      m.hous.scale.set(ax, hy, az);
      m.hous.position.set(0.92 + 0.12 * mt, top - hy * 0.9, m.s * (1.07 + 0.05 * mt));
      m.hous.rotation.z = -0.9 * mt;
      m.glass.position.set(m.hous.position.x - ax * Math.cos(0.9 * mt) - 0.012, m.hous.position.y + hy * 0.9 * Math.sin(0.9 * mt) * 0.1, m.hous.position.z);
      m.glass.scale.set(1, hy * 0.8, az * 0.82); m.glass.rotation.z = -0.9 * mt;
      const bottom = m.hous.position.y - hy * 0.8;
      const r = 0.03 + 0.04 * clamp01((mt - 0.6) / 0.4);
      let dy = bottom - r * 1.4;
      if (p.dripT >= 0) dy = Math.max(r, dy - 4.9 * p.dripT * p.dripT);
      m.drip.visible = mt > 0.6;
      m.drip.scale.set(r, r * 1.5, r); m.drip.position.set(m.hous.position.x + 0.04, dy, m.hous.position.z);
      m.extra.forEach((d, k) => {
        const u = (p.phase * 0.12 + k / 3) % 1, rr = 0.026 * (1 - u * u);
        d.visible = mt > 0.3;
        d.scale.set(rr, rr * 1.7, rr); d.position.set(m.hous.position.x + 0.04 + (k - 1) * 0.04, bottom - 0.05 - u * 0.4, m.hous.position.z);
      });
    }
    const k = p.badge, bx = 2.585, by = 0.735;
    if (k < 0) this.badge.position.set(bx, by, 0), this.badge.rotation.set(0, 0, 0);
    else if (k < 26) this.badge.position.set(bx, by - 0.4 * smooth(k / 25), 0), this.badge.rotation.set(0, 0, 0);
    else {
      const t = (k - 26) / 30, e = Math.exp(-2.6 * t), fl = smooth((t - 0.5) / 1.2);
      this.badge.position.set(bx + 0.6 * (1 - Math.exp(-3 * t)), 0.086 * (1 - fl) + 0.014 * fl + 0.27 * e * Math.abs(Math.cos(8 * t)) * (1 - fl), 0.05 * t);
      this.badge.rotation.set(0, 0, 8 * t * Math.exp(-2 * t) * (1 - fl) + (Math.PI / 2) * fl);
    }
  }
  private waved = false;
}
void M4; void mesh;
