// toonC: production rig for STYLE C (clean modern TV cartoon). Front-view flat card, 600x1000 design space, soles at y=975.
// Clean dark uniform line, one cel shadow tone, ~4.5 heads, almond eyes with lids, 3-finger+thumb hands, acting poses.
// Deterministic per (design, pose) so frames can be cached by key. Not used by the film yet.
import type { Pen } from "./toon";
type P2 = [number, number];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth01 = (u: number) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hash = (n: number) => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; };
let SEED = 1; const R = () => hash(++SEED);
// ---- colour
const toRgb = (c: string): [number, number, number] => { const h = c.replace("#", ""); const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hx = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
export const mixC = (a: string, b: string, t: number) => { const A = toRgb(a), B = toRgb(b); return hx(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); };
export const shadeC = (c: string, f: number) => { const A = toRgb(c); return f <= 1 ? hx(A[0] * f, A[1] * f, A[2] * f) : mixC(c, "#ffffff", f - 1); };
const mix = mixC, shade = shadeC;
const shd = (c: string) => mix(shade(c, 0.8), "#5a3f9a", 0.14);
const INK = "#2b2230", LW = 5.5;
// ---- geometry
const cmC = (pts: P2[], n = 6): P2[] => { const out: P2[] = [], N = pts.length; for (let i = 0; i < N; i++) { const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } } return out; };
const cmO = (pts: P2[], n = 8): P2[] => { const out: P2[] = [], N = pts.length, G = (i: number) => pts[clamp(i, 0, N - 1)]; for (let i = 0; i < N - 1; i++) { const p0 = G(i - 1), p1 = G(i), p2 = G(i + 1), p3 = G(i + 2); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } } out.push(pts[N - 1]); return out; };
const limb = (c: P2[], w: number[]): P2[] => {
  const cc = cmO(c, 8), ww = cc.map((_, i) => { const t = (i / (cc.length - 1)) * (w.length - 1), k = Math.min(w.length - 2, Math.floor(t)); return lerp(w[k], w[k + 1], t - k); });
  const Lp: P2[] = [], Rp: P2[] = [];
  cc.forEach((q, i) => { const a = cc[Math.max(0, i - 1)], b = cc[Math.min(cc.length - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; Lp.push([q[0] + (nx * ww[i]) / 2, q[1] + (ny * ww[i]) / 2]); Rp.push([q[0] - (nx * ww[i]) / 2, q[1] - (ny * ww[i]) / 2]); });
  const cap = (q: P2, nb: P2, h: number): P2[] => { const a = Math.atan2(q[1] - nb[1], q[0] - nb[0]), r: P2[] = []; for (let i = 1; i < 6; i++) { const t = a + Math.PI / 2 - (Math.PI * i) / 6; r.push([q[0] + Math.cos(t) * h, q[1] + Math.sin(t) * h]); } return r; };
  const n = cc.length;
  return [...Lp, ...cap(cc[n - 1], cc[n - 2], ww[n - 1] / 2), ...Rp.reverse(), ...cap(cc[0], cc[1], ww[0] / 2)];
};
const ik = (S: P2, W: P2, a: number, b: number, hint: P2) => {
  const dx = W[0] - S[0], dy = W[1] - S[1], d = Math.hypot(dx, dy) || 1, dd = Math.min(d, a + b - 0.5), ca = clamp((a * a + dd * dd - b * b) / (2 * a * dd), -1, 1), h = a * Math.sqrt(Math.max(0, 1 - ca * ca)), ux = dx / d, uy = dy / d;
  let nx = -uy, ny = ux; if (nx * hint[0] + ny * hint[1] < 0) { nx = -nx; ny = -ny; }
  return { E: [S[0] + ux * a * ca + nx * h, S[1] + uy * a * ca + ny * h] as P2, W: [S[0] + ux * dd, S[1] + uy * dd] as P2 };
};
const sup = (cx: number, cy: number, w: number, h: number, nt: number, nb: number, chin: number, n = 48): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? nt : nb); let x = Math.sign(c) * Math.abs(c) ** e, y = Math.sign(s) * Math.abs(s) ** e; if (y > 0) x *= 1 - chin * y * y; x *= 1 + 0.04 * Math.exp(-(((y - 0.35) / 0.3) ** 2)); pts.push([cx + (x * w) / 2, cy + (y * h) / 2]); }
  return pts;
};
const ell = (cx: number, cy: number, rx: number, ry: number, n = 28, rot = 0): P2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.2832, x = rx * Math.cos(t), y = ry * Math.sin(t); return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)] as P2; });
const rect = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const rrect = (x0: number, y0: number, x1: number, y1: number, r = 8): P2[] => cmC([[x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r]], 3);
const path = (g: CanvasRenderingContext2D, pts: P2[], close = true, dx = 0, dy = 0) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy))); if (close) g.closePath(); };
const bbox = (pts: P2[]) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; };

// ---- style primitives (clean uniform line + single cel tone)
type SO = { cel?: boolean; line?: boolean; lw?: number; lc?: string; dx?: number; dy?: number };
let G: CanvasRenderingContext2D;
const celFill = (pts: P2[], col: string, o: SO = {}) => {
  const g = G, b = bbox(pts);
  if (o.cel === false) { g.save(); path(g, pts); g.fillStyle = col; g.fill(); g.restore(); return; }
  g.save(); path(g, pts); g.clip(); g.fillStyle = shd(col); g.fillRect(b.x0 - 2, b.y0 - 2, b.w + 4, b.h + 4);
  path(g, pts, true, o.dx ?? -clamp(b.w * 0.1, 3, 12), o.dy ?? -clamp(b.h * 0.03, 2, 8)); g.fillStyle = col; g.fill(); g.restore();
};
const shape = (pts: P2[], col: string, o: SO = {}) => {
  const g = G; celFill(pts, col, o);
  if (o.line !== false) { g.save(); g.lineJoin = "round"; g.lineCap = "round"; g.lineWidth = o.lw ?? LW; g.strokeStyle = o.lc ?? INK; path(g, pts); g.stroke(); g.restore(); }
};
const stroke = (pts: P2[], w: number, col = INK, a = 1) => { const g = G; g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; path(g, pts, false); g.stroke(); g.restore(); };
const dotc = (x: number, y: number, r: number, col: string) => { G.fillStyle = col; G.beginPath(); G.arc(x, y, r, 0, 6.3); G.fill(); };
/** several overlapping parts drawn as ONE outlined silhouette (union outline), fills in order with cel tone */
type Part = { pts: P2[]; col: string; cel?: boolean };
const merged = (parts: Part[], lw = LW) => {
  const g = G; g.save(); g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = lw * 2;
  for (const p of parts) { path(g, p.pts); g.stroke(); g.fill(); }
  g.restore();
  for (const p of parts) celFill(p.pts, p.col, { cel: p.cel });
};

// ---------------------------------------------------------------- types
export type ExprC = "neutral" | "happy" | "grin" | "shocked" | "angry" | "worried" | "smug" | "sad" | "gag" | "scream" | "flinch";
export type ArmC = "down" | "hip" | "cross" | "point" | "pointUp" | "thumbs" | "wave" | "facepalm" | "mic" | "binos" | "binos2" | "sticks" | "keys" | "clip" | "notepad" | "umbrella" | "shield" | "cheeks" | "bag" | "pinch" | "fistUp" | "lapel" | "phone" | "selfie" | "plunger" | "shovel" | "cane" | "shrug" | "fan" | "leash" | "coffee" | "duck" | "shovelH" | "crate";
export type PoseC = {
  expr?: ExprC; look?: [number, number]; headTilt?: number; headDx?: number; L?: ArmC; R?: ArmC;
  run?: number; blubber?: number; sick?: number; umbrella?: number; talk?: number; lean?: number; hipX?: number; bend?: number; squash?: number;
  noIdle?: boolean; sink?: number; sit?: boolean; back?: boolean; nod?: number; slump?: number;
  /** arm raise 0 hanging .. 1 in place (>1 overshoots) per hand; blink 0 open .. 1 shut; push 0..1 (plunger); noLog: sit without drawing a log; propT: prop phase (shovel carry) */
  rL?: number; rR?: number; blink?: number; push?: number; noLog?: boolean; propT?: number;
};
type Body = { sh: number; wst: number; hp: number; cK: number; leg: [number, number]; arm: [number, number]; neck: number; shoeL: number; shoeH: number };
export type BodyKind = "lean" | "avg" | "stocky" | "round" | "fem" | "kid";
const BODY: Record<BodyKind, Body> = {
  lean: { sh: 0.115, wst: 0.082, hp: 0.092, cK: 0.475, leg: [0.052, 0.036], arm: [0.036, 0.026], neck: 0.4, shoeL: 0.105, shoeH: 28 },
  avg: { sh: 0.14, wst: 0.108, hp: 0.112, cK: 0.465, leg: [0.066, 0.045], arm: [0.045, 0.033], neck: 0.22, shoeL: 0.11, shoeH: 28 },
  stocky: { sh: 0.17, wst: 0.15, hp: 0.145, cK: 0.45, leg: [0.086, 0.058], arm: [0.062, 0.046], neck: 0.12, shoeL: 0.118, shoeH: 30 },
  round: { sh: 0.165, wst: 0.185, hp: 0.16, cK: 0.45, leg: [0.084, 0.058], arm: [0.058, 0.044], neck: 0.1, shoeL: 0.12, shoeH: 30 },
  fem: { sh: 0.118, wst: 0.088, hp: 0.126, cK: 0.46, leg: [0.058, 0.04], arm: [0.038, 0.028], neck: 0.28, shoeL: 0.1, shoeH: 26 },
  kid: { sh: 0.13, wst: 0.115, hp: 0.12, cK: 0.45, leg: [0.068, 0.05], arm: [0.045, 0.034], neck: 0.1, shoeL: 0.12, shoeH: 26 },
};
export type HairKind = "none" | "short" | "curly" | "afro" | "long" | "bob" | "bun" | "side" | "fringe" | "pony" | "flip";
export type HatKind = "hardhat" | "bucket" | "boater" | "beanie" | "scarf" | "flatcap" | "ballcap" | "beret" | "sunhat" | "headband" | "visor";
export type DC = {
  id: string; name: string; hm: number; skin: string; n: number; hwR: number; body: BodyKind; b?: Partial<Body>;
  shoe: { col: string; kind?: "shoe" | "boot" | "sneaker" | "pump" | "rain"; sole?: string };
  pants: { col: string; flare?: number; cuff?: string; skirt?: boolean; bib?: string };
  top: { kind: "shirt" | "jacket" | "coat" | "dress" | "vest" | "tee" | "hoodie" | "puffer"; col: string; under?: string; collar?: string; sleeve?: number; cuff?: string; hem?: number; flare?: number; tie?: string; bow?: string; belt?: string; zip?: boolean; pens?: boolean; pin?: boolean; turtle?: string; dots?: string; stripes?: string; plaid?: string; badge?: boolean; epaulets?: boolean; open?: boolean; lapel?: string; binoc?: boolean; duck?: boolean; vest?: string; strapsCol?: string; pocket?: boolean; tape?: boolean; stripeCol?: string; strings?: boolean; reflect?: boolean; buttons?: boolean; mac?: boolean; belly?: number };
  face: { nose?: "point" | "round" | "big" | "small" | "hook"; brow: string; browW?: number; eye?: number; cheek?: string; lashes?: boolean; lips?: string; ear?: number; mw?: number; shape?: "egg" | "round" | "square" | "long"; eyeY?: number; jaw?: number };
  hair?: { kind: HairKind; col: string; col2?: string };
  hat?: { kind: HatKind; col: string; col2?: string; pat?: "dots" | "paisley" };
  facial?: { kind: "stache" | "beard" | "chops" | "goatee" | "stubble"; col: string };
  glasses?: { kind: "round" | "square" | "aviator" | "shades"; col: string; up?: boolean };
  phones?: boolean; headset?: boolean; earbuds?: boolean; extra?: "dog" | "backpack" | "satchel";
  idle?: { L?: ArmC; R?: ArmC; lean?: number; hipX?: number; bend?: number; expr?: ExprC; headTilt?: number };
};

// ---------------------------------------------------------------- expressions
type ExD = { op: number; lidIn?: number; lidOut?: number; bIn: number; bOut: number; bAs?: number; m: string; pup?: number; look?: [number, number]; sweat?: boolean; tear?: boolean; green?: boolean; shut?: number; lo?: number; blush?: boolean };
const EXD: Record<ExprC, ExD> = {
  neutral: { op: 1, bIn: 0, bOut: 0, m: "flat" },
  happy: { op: 0.9, lo: 0.3, bIn: -6, bOut: -9, m: "smile" },
  grin: { op: 0.85, lo: 0.45, bIn: -8, bOut: -12, m: "grin" },
  shocked: { op: 1.5, bIn: -22, bOut: -24, m: "O", pup: 0.55 },
  angry: { op: 0.85, lidIn: 0.5, lidOut: 0.12, bIn: 12, bOut: -5, bAs: 14, m: "frown" },
  worried: { op: 1.15, lidOut: 0.12, bIn: -17, bOut: 3, m: "wobble", look: [0.5, 0.25], sweat: true, pup: 0.85 },
  smug: { op: 0.9, lidIn: 0.55, lidOut: 0.5, bIn: -2, bOut: -9, bAs: 12, m: "smirk" },
  sad: { op: 0.9, lidOut: 0.42, bIn: -15, bOut: 6, m: "sadm", look: [0, 0.4], tear: true, pup: 0.9 },
  gag: { op: 0.4, bIn: -5, bOut: 7, m: "gag", green: true, shut: 1 },
  scream: { op: 1.6, bIn: -27, bOut: -27, m: "scream", pup: 0.45 },
  flinch: { op: 0.4, bIn: 6, bOut: -3, m: "clench", shut: 2 },
};
export const EXPRS_C: ExprC[] = ["neutral", "happy", "shocked", "angry", "worried", "smug", "sad", "gag"];

// ---------------------------------------------------------------- hands (3 fingers + thumb)
type Gest = "relax" | "open" | "fist" | "point" | "thumbs" | "grip" | "pinch" | "flat";
type Pt = [number, number];
const GE: Record<Gest, { palm: Pt[]; digits: { p: Pt[]; w: number }[]; lines?: Pt[][]; thumbUp?: boolean }> = {
  relax: { palm: [[-0.1, -0.8], [0.1, -1.05], [0.5, -1.02], [0.58, 0], [0.5, 1.02], [0.1, 1.0], [-0.1, 0.8]],
    digits: [{ p: [[0.4, -0.7], [0.78, -0.74], [1.02, -0.58]], w: 0.62 }, { p: [[0.45, -0.02], [0.85, 0.0], [1.08, 0.16]], w: 0.62 }, { p: [[0.45, 0.6], [0.8, 0.62], [1.0, 0.78]], w: 0.58 }, { p: [[0.12, 0.85], [0.38, 1.3], [0.6, 1.45]], w: 0.66 }] },
  flat: { palm: [[-0.1, -0.8], [0.1, -1.05], [0.5, -1.02], [0.58, 0], [0.5, 1.02], [0.1, 1.0], [-0.1, 0.8]],
    digits: [{ p: [[0.4, -0.7], [0.8, -0.7], [1.15, -0.7]], w: 0.62 }, { p: [[0.45, -0.02], [0.85, -0.02], [1.22, -0.02]], w: 0.62 }, { p: [[0.45, 0.6], [0.8, 0.6], [1.12, 0.6]], w: 0.58 }, { p: [[0.15, 0.85], [0.45, 1.25], [0.75, 1.4]], w: 0.66 }] },
  open: { palm: [[-0.1, -0.8], [0.1, -1.05], [0.5, -1.02], [0.58, 0], [0.5, 1.02], [0.1, 1.0], [-0.1, 0.8]],
    digits: [{ p: [[0.4, -0.7], [0.82, -1.15], [1.08, -1.5]], w: 0.62 }, { p: [[0.45, -0.02], [0.92, -0.14], [1.25, -0.2]], w: 0.62 }, { p: [[0.45, 0.6], [0.86, 0.9], [1.05, 1.18]], w: 0.58 }, { p: [[0.12, 0.85], [0.4, 1.5], [0.55, 1.95]], w: 0.66 }] },
  fist: { palm: [[-0.1, -0.85], [0.3, -1.0], [0.85, -1.02], [1.0, -0.5], [1.0, 0.5], [0.85, 1.02], [0.3, 1.0], [-0.1, 0.85]],
    digits: [{ p: [[0.35, 0.8], [0.75, 0.55], [0.92, 0.15]], w: 0.62 }], lines: [[[0.62, -0.5], [1.0, -0.5]], [[0.62, 0.02], [1.0, 0.02]]] },
  grip: { palm: [[-0.1, -0.9], [0.3, -1.05], [0.85, -1.08], [1.02, -0.5], [1.02, 0.5], [0.85, 1.08], [0.3, 1.05], [-0.1, 0.9]],
    digits: [{ p: [[0.35, 0.85], [0.75, 0.6], [0.95, 0.2]], w: 0.62 }], lines: [[[0.62, -0.55], [1.02, -0.55]], [[0.62, 0.0], [1.02, 0.0]]] },
  point: { palm: [[-0.1, -0.85], [0.3, -1.0], [0.8, -1.02], [0.92, -0.5], [0.92, 0.5], [0.8, 1.02], [0.3, 1.0], [-0.1, 0.85]],
    digits: [{ p: [[0.45, -0.55], [1.0, -0.55], [1.55, -0.55]], w: 0.6 }, { p: [[0.35, 0.8], [0.7, 0.55], [0.85, 0.2]], w: 0.62 }], lines: [[[0.6, 0.0], [0.92, 0.0]], [[0.6, 0.42], [0.92, 0.42]]] },
  thumbs: { palm: [[-0.1, -0.85], [0.3, -1.0], [0.85, -1.02], [1.0, -0.5], [1.0, 0.5], [0.85, 1.02], [0.3, 1.0], [-0.1, 0.85]],
    digits: [{ p: [[0.3, 0.75], [0.42, 1.5], [0.5, 2.2]], w: 0.72 }], lines: [[[0.62, -0.5], [1.0, -0.5]], [[0.62, 0.02], [1.0, 0.02]]], thumbUp: true },
  pinch: { palm: [[-0.1, -0.85], [0.3, -1.0], [0.8, -1.0], [0.85, -0.3], [0.8, 0.8], [0.3, 1.0], [-0.1, 0.85]],
    digits: [{ p: [[0.45, -0.3], [0.95, -0.2], [1.2, 0.2]], w: 0.55 }, { p: [[0.15, 0.85], [0.7, 0.85], [1.15, 0.45]], w: 0.62 }], lines: [[[0.6, -0.7], [0.85, -0.7]]] },
};
// ---------------------------------------------------------------- designs
const SKN = ["#f4c9a4", "#e9b890", "#d49f78", "#a8714a", "#7a4a2e", "#5a3520"];
const D = (o: Partial<DC> & { id: string; name: string }): DC => {
  const body = o.body ?? "avg";
  const base: DC = { id: o.id, name: o.name, hm: 1.75, skin: SKN[0], n: 4.5, hwR: 0.9, body, shoe: { col: "#4a3428" }, pants: { col: "#4a5470" }, top: { kind: "shirt", col: "#c8683a", sleeve: 1 }, face: { brow: "#3a2a22" }, idle: { L: "down", R: "down", lean: -3, hipX: 8 } };
  return { ...base, ...o, shoe: { ...base.shoe, ...(o.shoe ?? {}) }, pants: { ...base.pants, ...(o.pants ?? {}) }, top: { ...base.top, ...(o.top ?? {}) }, face: { ...base.face, ...(o.face ?? {}) }, idle: { ...base.idle, ...(o.idle ?? {}) } } as DC;
};
export const DCs: Record<string, DC> = {};
const add = (d: DC) => { DCs[d.id] = d; return d; };
add(D({ id: "thornton", name: "THORNTON", hm: 1.88, skin: SKN[0], n: 4.8, hwR: 0.8, body: "lean", shoe: { col: "#3a2d2a" }, pants: { col: "#5c6f8e" },
  top: { kind: "shirt", col: "#f4f6fa", collar: "#f4f6fa", sleeve: 0.33, tie: "#d6322d", pens: true, belt: "#2e2a30", tape: true },
  face: { nose: "point", brow: "#4a3228", shape: "egg" }, hat: { kind: "hardhat", col: "#f5f2e4" }, glasses: { kind: "square", col: "#2b2230" },
  idle: { L: "clip", R: "down", lean: -8, hipX: 12, headTilt: 3 } }));
add(D({ id: "veteran", name: "VETERAN", hm: 1.63, skin: SKN[1], n: 4.3, hwR: 1.0, body: "stocky", shoe: { col: "#3a2d2a" }, pants: { col: "#a88a64", cuff: "#8e7250" },
  top: { kind: "jacket", col: "#2f4a76", sleeve: 1, cuff: "#223858", zip: true, pin: true, hem: 36 },
  face: { nose: "big", brow: "#a9abb2", browW: 9, eye: 0.95, shape: "square" }, hat: { kind: "bucket", col: "#7f8a4a" }, hair: { kind: "short", col: "#a9abb2" }, facial: { kind: "stache", col: "#a9abb2" },
  idle: { L: "down", R: "down", lean: -4, hipX: 6, headTilt: -2 } }));
add(D({ id: "reporter", name: "REPORTER", hm: 1.74, skin: SKN[2], n: 4.6, hwR: 0.86, body: "avg", b: { sh: 0.125, wst: 0.1 }, shoe: { col: "#5a3b28", kind: "boot" }, pants: { col: "#3a3f4c" },
  top: { kind: "coat", col: "#cba26a", under: "#2a2f3a", turtle: "#2a2f3a", sleeve: 1, cuff: "#b08850", hem: 120, flare: 1.15, belt: "#8a6a3e", epaulets: true, buttons: true, lapel: "#d8b57e" },
  face: { nose: "round", brow: "#3a2a22", shape: "egg" }, hair: { kind: "curly", col: "#3a2a22" },
  idle: { L: "notepad", R: "mic", lean: -6, hipX: 10, headTilt: 3, expr: "happy" } }));
add(D({ id: "salesman", name: "SALESMAN", hm: 1.64, skin: SKN[0], n: 3.95, hwR: 1.08, body: "round", b: { sh: 0.142, wst: 0.138, hp: 0.14, arm: [0.05, 0.04] }, shoe: { col: "#6a4430" }, pants: { col: "#2f3340" },
  top: { kind: "jacket", col: "#1f8a8a", under: "#f6f2e6", open: true, lapel: "#2b9a98", sleeve: 1, cuff: "#f6f2e6", bow: "#c8372d", badge: true, hem: 40, belly: 0.5 },
  face: { nose: "round", brow: "#2a1c14", cheek: "#f08a7a", shape: "round", mw: 1.3 }, hat: { kind: "boater", col: "#e6c878", col2: "#c8372d" }, hair: { kind: "side", col: "#2a1c14" },
  idle: { L: "hip", R: "down", lean: -10, hipX: 10, headTilt: -3, expr: "grin" } }));
add(D({ id: "boss", name: "BOSS", hm: 1.73, skin: SKN[1], n: 4.4, hwR: 0.9, body: "avg", b: { sh: 0.14, wst: 0.11 }, shoe: { col: "#2e3a2a", kind: "rain" }, pants: { col: "#5a6a44", bib: "#5a6a44" },
  top: { kind: "jacket", col: "#6b6f3a", under: "#5a6a44", open: true, sleeve: 1, cuff: "#4a4e28", hem: 30, binoc: true, duck: true, strapsCol: "#3a4430", pocket: true },
  face: { nose: "big", brow: "#cfcfd2", shape: "long" }, hat: { kind: "beanie", col: "#ff6a1a", col2: "#e85a10" }, facial: { kind: "beard", col: "#cfcfd2" },
  idle: { L: "hip", R: "hip", lean: -4, hipX: 6, headTilt: 4, expr: "happy" } }));
add(D({ id: "lady", name: "UMBRELLA LADY", hm: 1.56, skin: SKN[1], n: 4.4, hwR: 0.92, body: "fem", shoe: { col: "#2d4a7a", kind: "rain" }, pants: { col: "#e9b890", skirt: true },
  top: { kind: "coat", col: "#f2c230", mac: true, collar: "#f2c230", sleeve: 1, cuff: "#d9a820", hem: 150, flare: 1.35, buttons: true, belt: "#d9a820" },
  face: { nose: "small", brow: "#8a6a4a", lashes: true, lips: "#c8504a", cheek: "#f08a7a", shape: "egg" }, hat: { kind: "scarf", col: "#1f8a8a", col2: "#e8b030", pat: "paisley" },
  idle: { L: "bag", R: "down", lean: -3, hipX: 8, headTilt: 3 } }));
add(D({ id: "cameraman", name: "CAMERAMAN", hm: 1.8, skin: SKN[3], n: 4.5, hwR: 1.0, body: "stocky", b: { sh: 0.18 }, shoe: { col: "#6a4630", kind: "boot" }, pants: { col: "#7a6a52" },
  top: { kind: "jacket", col: "#4a6fa5", under: "#d8d4c8", open: true, sleeve: 0.52, cuff: "#3a5a8a", hem: 30, pocket: true, lapel: "#5a7fb5" },
  face: { nose: "round", brow: "#2a1c14", shape: "square" }, hair: { kind: "short", col: "#2a1c14" }, facial: { kind: "beard", col: "#2a1c14" }, headset: true,
  idle: { L: "down", R: "hip", lean: 6, hipX: -8, headTilt: 3 } }));
add(D({ id: "owner", name: "CAR OWNER", hm: 1.86, skin: SKN[0], n: 4.8, hwR: 0.82, body: "lean", shoe: { col: "#3a2a22" }, pants: { col: "#4a4a5e", flare: 1.1 },
  top: { kind: "jacket", col: "#7a4a2c", under: "#d9a21f", turtle: "#d9a21f", open: true, lapel: "#8e5a38", sleeve: 1, cuff: "#5e3820", hem: 36, stripes: "#6a3e24" },
  face: { nose: "hook", brow: "#2a1810", shape: "long", jaw: 1 }, hair: { kind: "side", col: "#2a1810" }, facial: { kind: "chops", col: "#2a1810" }, glasses: { kind: "aviator", col: "#2a2a30", up: true },
  idle: { L: "hip", R: "down", lean: -8, hipX: 14, headTilt: -3 } }));
const WSK = [0, 2, 4, 1];
const workerShirts = ["#d8d0b8", "#8da8c8", "#c8a87c", "#a8b888"];
for (let i = 0; i < 4; i++) add(D({ id: `worker${i}`, name: `WORKER ${i + 1}`, hm: [1.9, 1.68, 1.76, 1.66][i], skin: SKN[WSK[i]], n: [4.7, 4.2, 4.5, 4.3][i], hwR: [0.82, 1.0, 0.88, 0.96][i], body: (["lean", "round", "avg", "stocky"] as BodyKind[])[i],
  shoe: { col: "#5a4030", kind: "boot" }, pants: { col: ["#4a5a8a", "#6a5a3a", "#3f5f78", "#55503e"][i] },
  top: { kind: "vest", col: "#ff8a1a", under: workerShirts[i], sleeve: 1, cuff: workerShirts[i], reflect: true, belt: "#3a3028" },
  face: { nose: i % 2 ? "big" : "round", brow: i === 3 ? "#cfcfd4" : "#3a2a1c", shape: (["long", "round", "egg", "square"] as const)[i] },
  hat: { kind: "hardhat", col: ["#f5f2e4", "#f5f2e4", "#f5f2e4", "#f5f2e4"][i] }, facial: i === 1 ? { kind: "stache", col: "#3a2a1c" } : i === 3 ? { kind: "stache", col: "#cfcfd4" } : undefined,
  idle: { L: i % 2 ? "hip" : "down", R: "down", lean: [4, -4, 6, -2][i], hipX: [8, -6, 10, 4][i], headTilt: [2, -3, 3, -1][i] } }));
// 12 crowd archetypes (1970s)
export const CROWDC: DC[] = [
  add(D({ id: "hippie", name: "HIPPIE", skin: SKN[1], body: "lean", hm: 1.78, n: 4.7, hwR: 0.85, pants: { col: "#6a5ab0", flare: 1.0 }, shoe: { col: "#8a5a38" },
    top: { kind: "vest", col: "#e0782a", under: "#efe3c2", sleeve: 1, cuff: "#efe3c2", stripes: "#f4e0b0" }, hair: { kind: "long", col: "#8a5426" }, hat: { kind: "headband", col: "#d6322d" }, facial: { kind: "beard", col: "#a8702e" }, face: { brow: "#8a5426", shape: "long" }, idle: { L: "wave", R: "down", lean: -4, hipX: 12, headTilt: 5, expr: "happy" } })),
  add(D({ id: "mum", name: "MUM, FLIP", skin: SKN[0], body: "fem", hm: 1.64, hwR: 0.9, shoe: { col: "#c8504a", kind: "pump" }, pants: { col: "#e9c0a0", skirt: true },
    top: { kind: "dress", col: "#2e9ab8", sleeve: 0.45, hem: 95, flare: 1.4, collar: "#f6ead0", belt: "#f6ead0" }, hair: { kind: "flip", col: "#b0743a" }, face: { brow: "#8a5a30", lashes: true, lips: "#c8504a", cheek: "#f08a7a" }, idle: { L: "bag", R: "down", lean: -3, hipX: 8, expr: "happy" } })),
  add(D({ id: "bowlkid", name: "KID, BOWL CUT", skin: SKN[2], body: "kid", hm: 1.02, n: 3.7, hwR: 1.0, shoe: { col: "#d0342f", kind: "sneaker" }, pants: { col: "#2f5a8a" },
    top: { kind: "tee", col: "#f0b428", stripes: "#ffffff", sleeve: 0.35 }, hair: { kind: "bob", col: "#3a2616" }, face: { brow: "#3a2616", eye: 1.1 }, idle: { L: "down", R: "point", lean: -3, hipX: 6, expr: "shocked" } })),
  add(D({ id: "teen", name: "TEEN, AFRO", skin: SKN[4], body: "lean", hm: 1.74, n: 4.6, hwR: 0.85, pants: { col: "#7a5ab0", flare: 1.1 }, shoe: { col: "#e0a838", kind: "boot" },
    top: { kind: "shirt", col: "#c4306a", sleeve: 1, collar: "#f4ead0", cuff: "#a82858" }, hair: { kind: "afro", col: "#17171b" }, face: { brow: "#17171b" }, idle: { L: "hip", R: "down", lean: -6, hipX: 14, expr: "smug" } })),
  add(D({ id: "caneman", name: "OLD MAN, CANE", skin: SKN[1], body: "avg", hm: 1.66, n: 4.3, hwR: 0.95, shoe: { col: "#3a2d2a" }, pants: { col: "#5a5448" },
    top: { kind: "jacket", col: "#8a6a4a", under: "#efe6cc", open: true, sleeve: 1, cuff: "#6a4a30", hem: 36, buttons: true }, hat: { kind: "flatcap", col: "#6a6a5e" }, facial: { kind: "stache", col: "#d8d8dc" }, glasses: { kind: "square", col: "#6a4a30" },
    face: { brow: "#d8d8dc", nose: "big" }, idle: { L: "down", R: "cane", lean: 6, hipX: -4, headTilt: 3 } })),
  add(D({ id: "dad", name: "DAD, PLAID", skin: SKN[0], body: "round", hm: 1.74, n: 4.4, hwR: 1.0, shoe: { col: "#5a4030" }, pants: { col: "#6a6a52" },
    top: { kind: "shirt", col: "#3f8a3c", plaid: "#1c4a24", sleeve: 1, cuff: "#2c6a2c", collar: "#3f8a3c", belt: "#3a2a20", belly: 0.7 }, hair: { kind: "short", col: "#5a3b25" }, glasses: { kind: "shades", col: "#15151b" }, facial: { kind: "chops", col: "#5a3b25" }, face: { brow: "#5a3b25" }, idle: { L: "hip", R: "hip", lean: -3, hipX: 6, expr: "worried" } })),
  add(D({ id: "scarfgal", name: "SCARF WOMAN", skin: SKN[3], body: "fem", hm: 1.62, hwR: 0.9, shoe: { col: "#6a3a2a", kind: "pump" }, pants: { col: "#a8714a", skirt: true },
    top: { kind: "dress", col: "#f0b428", sleeve: 0.9, hem: 100, flare: 1.35, dots: "#c8372d" }, hat: { kind: "scarf", col: "#7a3a8a", col2: "#f0a030", pat: "paisley" }, face: { brow: "#2a1c14", lashes: true, lips: "#a8344a" }, idle: { L: "cheeks", R: "down", lean: -4, hipX: 8, expr: "shocked" } })),
  add(D({ id: "capkid", name: "KID, BALL CAP", skin: SKN[5], body: "kid", hm: 1.0, n: 3.7, hwR: 1.0, shoe: { col: "#f4f4f6", kind: "sneaker" }, pants: { col: "#7a6a52" },
    top: { kind: "tee", col: "#3b8af6", sleeve: 0.35 }, hat: { kind: "ballcap", col: "#e8453c" }, face: { brow: "#17171b", eye: 1.1 }, idle: { L: "wave", R: "down", lean: -3, hipX: 6, expr: "happy" } })),
  add(D({ id: "bigguy", name: "BIG GUY, CHOPS", skin: SKN[1], body: "round", hm: 1.8, n: 4.5, hwR: 1.02, shoe: { col: "#3a2d2a" }, pants: { col: "#6a5a40", flare: 0.8 },
    top: { kind: "shirt", col: "#7a8a2a", collar: "#f0e6c8", sleeve: 1, cuff: "#5a6a1a", belly: 0.8 }, hair: { kind: "fringe", col: "#8a5426" }, facial: { kind: "chops", col: "#8a5426" }, face: { brow: "#8a5426", shape: "square" }, idle: { L: "cross", R: "cross", lean: 0, hipX: 4, expr: "angry" } })),
  add(D({ id: "longgal", name: "LONG-HAIR GAL", skin: SKN[4], body: "fem", hm: 1.66, hwR: 0.9, shoe: { col: "#e0a838", kind: "boot" }, pants: { col: "#e9b890", skirt: true },
    top: { kind: "dress", col: "#efe6cc", dots: "#e0782a", sleeve: 0.7, hem: 125, flare: 1.3 }, hair: { kind: "long", col: "#18181c" }, hat: { kind: "headband", col: "#2e9ab8" }, face: { brow: "#18181c", lashes: true, lips: "#c8504a" }, idle: { L: "wave", R: "down", lean: -4, hipX: 10, expr: "happy" } })),
  add(D({ id: "granny", name: "GRANNY, PERM", skin: SKN[0], body: "fem", hm: 1.55, n: 4.2, hwR: 0.95, shoe: { col: "#5a4030", kind: "pump" }, pants: { col: "#e9b890", skirt: true },
    top: { kind: "jacket", col: "#9a3b7a", under: "#f6ead0", open: true, sleeve: 1, cuff: "#7a2b5a", hem: 90, flare: 1.2, buttons: true }, hair: { kind: "curly", col: "#d8d8dc" }, face: { brow: "#d8d8dc", lashes: true, lips: "#a8344a", cheek: "#f08a7a" }, idle: { L: "bag", R: "down", lean: 4, hipX: -4, expr: "worried" } })),
  add(D({ id: "student", name: "STUDENT, SATCHEL", skin: SKN[2], body: "avg", hm: 1.7, n: 4.5, hwR: 0.88, shoe: { col: "#3a2d2a" }, pants: { col: "#3b5a8a" },
    top: { kind: "jacket", col: "#8a3b2a", under: "#efe6cc", open: true, sleeve: 1, cuff: "#6a2a1a", hem: 36, stripes: "#c8a860" }, hair: { kind: "bob", col: "#2a1c14" }, face: { brow: "#2a1c14", eye: 1.05 }, extra: "satchel", idle: { L: "down", R: "pointUp", lean: -4, hipX: 8, expr: "shocked" } })),
];
export const VISITORS: DC[] = [
  add(D({ id: "v_scroll", name: "PHONE SCROLLER", skin: SKN[2], body: "avg", hm: 1.76, n: 4.6, hwR: 0.88, shoe: { col: "#f4f4f6", kind: "sneaker" }, pants: { col: "#3a4a6a" },
    top: { kind: "hoodie", col: "#e86a3a", sleeve: 1, cuff: "#c8542a", strings: true, pocket: true }, hat: { kind: "beanie", col: "#2b2d36", col2: "#1f2028" }, face: { brow: "#2a1c14" }, earbuds: true, idle: { L: "phone", R: "down", lean: -6, hipX: 8, expr: "neutral" } })),
  add(D({ id: "v_selfie", name: "SELFIE GIRL", skin: SKN[0], body: "fem", hm: 1.66, n: 4.5, hwR: 0.9, shoe: { col: "#f4f4f6", kind: "sneaker" }, pants: { col: "#2b2d36" },
    top: { kind: "puffer", col: "#3bb0a0", under: "#f4f6fa", sleeve: 1, cuff: "#2b8a80", zip: true, hem: 20 }, hair: { kind: "pony", col: "#8a4a22" }, face: { brow: "#6a3a1a", lashes: true, lips: "#d6584a" }, idle: { L: "down", R: "selfie", lean: 4, hipX: -6, expr: "happy" } })),
  add(D({ id: "v_jogger", name: "JOGGER", skin: SKN[3], body: "lean", hm: 1.8, n: 4.7, hwR: 0.84, shoe: { col: "#f0f060", kind: "sneaker" }, pants: { col: "#2b2d36" },
    top: { kind: "tee", col: "#2a8af0", sleeve: 0.28 }, hat: { kind: "headband", col: "#e8453c" }, face: { brow: "#17171b", shape: "egg" }, earbuds: true, idle: { L: "fistUp", R: "down", lean: 10, hipX: 0, expr: "neutral" } })),
  add(D({ id: "v_dogwalk", name: "DOG WALKER", skin: SKN[0], body: "fem", hm: 1.64, n: 4.4, hwR: 0.9, shoe: { col: "#5a3b28", kind: "boot" }, pants: { col: "#3a3f4c" },
    top: { kind: "coat", col: "#8a3b4a", sleeve: 1, cuff: "#6a2a38", hem: 110, flare: 1.15, buttons: true, collar: "#8a3b4a", belt: "#6a2a38" }, hat: { kind: "beanie", col: "#d8d0b8", col2: "#c8c0a8" }, hair: { kind: "bob", col: "#8a4a22" }, face: { brow: "#6a3a1a", lashes: true, lips: "#c8504a" }, extra: "dog", idle: { L: "down", R: "leash", lean: 4, hipX: -4, expr: "worried" } })),
  add(D({ id: "v_kid", name: "KID, POINTING", skin: SKN[4], body: "kid", hm: 1.04, n: 3.7, hwR: 1.0, shoe: { col: "#e8453c", kind: "sneaker" }, pants: { col: "#2f5a8a" },
    top: { kind: "hoodie", col: "#f0c428", sleeve: 1, cuff: "#d0a418", strings: true }, hair: { kind: "afro", col: "#17171b" }, face: { brow: "#17171b", eye: 1.1 }, idle: { L: "point", R: "down", lean: -3, hipX: 6, expr: "shocked" } })),
  add(D({ id: "v_dad", name: "DAD, BACKPACK", skin: SKN[1], body: "round", hm: 1.78, n: 4.4, hwR: 1.0, shoe: { col: "#6a5a42", kind: "boot" }, pants: { col: "#6a6a52" },
    top: { kind: "puffer", col: "#2f4a76", under: "#d8d4c8", sleeve: 1, cuff: "#223858", zip: true, hem: 20, belly: 0.6 }, hat: { kind: "ballcap", col: "#2b2d36" }, facial: { kind: "stubble", col: "#4a3228" }, face: { brow: "#3a2a22" }, extra: "backpack", idle: { L: "coffee", R: "phone", lean: -4, hipX: 6, expr: "shocked" } })),
  add(D({ id: "v_teen", name: "TEEN, STREAMER", skin: SKN[2], body: "lean", hm: 1.72, n: 4.6, hwR: 0.86, shoe: { col: "#2b2d36", kind: "sneaker" }, pants: { col: "#7a8a9a" },
    top: { kind: "hoodie", col: "#8a4ac8", sleeve: 1, cuff: "#6a34a8", strings: true }, hair: { kind: "side", col: "#17171b" }, face: { brow: "#17171b" }, earbuds: true, idle: { L: "down", R: "phone", lean: -8, hipX: 10, expr: "grin" } })),
  add(D({ id: "v_gran", name: "GRAN, SUN HAT", skin: SKN[3], body: "fem", hm: 1.58, n: 4.3, hwR: 0.94, shoe: { col: "#f4f4f6", kind: "sneaker" }, pants: { col: "#a8714a", skirt: true },
    top: { kind: "coat", col: "#f4a8a0", sleeve: 0.55, hem: 95, flare: 1.25, dots: "#ffffff", collar: "#f4a8a0" }, hat: { kind: "sunhat", col: "#e6d8a0", col2: "#c8372d" }, hair: { kind: "curly", col: "#d8d8dc" }, glasses: { kind: "round", col: "#a03a6a" }, face: { brow: "#d8d8dc", lashes: true, lips: "#c8504a" }, idle: { L: "bag", R: "phone", lean: 3, hipX: -4, expr: "happy" } })),
];

// ---------------------------------------------------------------- drawing
const hashStr = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const headCenterC = (d: DC, pose: PoseC = {}): [number, number, number] => {
  const H = Math.round(d.hm * 445), hh = H / d.n, chin = 975 - H + hh;
  const I = d.idle ?? {}, lean = pose.lean ?? I.lean ?? 0, drop = pose.sit ? 0.14 * H : 0;
  return [300 + lean * 1.5 + (pose.headDx ?? 0), chin - hh / 2 + drop, hh];
};
const skinOf = (d: DC) => d.skin;
export const drawCharC = (pen: Pen, d: DC, pose0: PoseC = {}) => {
  const g = pen.g; G = g; SEED = hashStr(d.id) % 997;
  const I = d.idle ?? {};
  const pose: PoseC = pose0.noIdle ? pose0 : { ...pose0 };
  const L = pose.L ?? (pose0.noIdle ? "down" : I.L ?? "down"), Rr = pose.R ?? (pose0.noIdle ? "down" : I.R ?? "down");
  const expr = pose.expr ?? (pose0.noIdle ? "neutral" : I.expr ?? "neutral");
  const hipS = pose.hipX ?? (pose0.noIdle ? 0 : I.hipX ?? 0), shS = pose.lean ?? (pose0.noIdle ? 0 : I.lean ?? 0);
  const bend = ((pose.bend ?? I.bend ?? 0) * Math.PI) / 180, headTiltDeg = (pose.headTilt ?? (pose0.noIdle ? 0 : I.headTilt ?? 0)) + (pose.nod ?? 0) * 0;
  const bk = d.body, B: Body = { ...BODY[bk], ...(d.b ?? {}) };
  const H = Math.round(d.hm * 445), hh = H / d.n, hw = hh * d.hwR, top = 975 - H, chin = top + hh, cx = 300;
  const shY = chin + B.neck * hh, crY = 975 - B.cK * H, sole = 975;
  const sh = B.sh * H, wst = B.wst * H, hp = B.hp * H, shoeL = B.shoeL * H, shH = B.shoeH;
  const skin = skinOf(d), T = d.top, back = !!pose.back, sit = !!pose.sit;
  const ankY = sole - shH + 6, beltY = crY - 16;
  const drop = sit ? 0.14 * H : 0, run = pose.run ?? 0;
  const tilt = hipS * 0.4;
  const waistY = shY + (crY - shY) * 0.6, apY = shY + (crY - shY) * 0.16;
  const sx = (y: number) => lerp(hipS, shS, clamp((crY - y) / (crY - shY), 0, 1));
  const SH = (x: number, y: number): P2 => [x + sx(y), y + (y < apY + 20 ? (x > cx ? tilt * 0.8 : -tilt * 0.8) * clamp((apY + 20 - y) / 40, 0, 1) : 0)];
  const headC: P2 = [cx + shS * 1.5 + (pose.headDx ?? 0), chin - hh / 2 + (pose.slump ?? 0) * 16];
  const neckW = hw * (d.body === "lean" ? 0.34 : d.body === "fem" ? 0.36 : d.body === "kid" ? 0.5 : 0.52);
  const pantsCol = d.pants.col, tcol = T.col;
  const long = (T.hem ?? 0) > 60;
  const hemY = T.kind === "shirt" || T.kind === "vest" || T.kind === "tee" ? beltY + 8 : crY + (T.hem ?? 36) + (T.kind === "coat" || T.kind === "dress" ? 0 : 0);
  // squash about soles
  g.save();
  const sq = pose.squash ?? 0; if (sq) { g.translate(cx, sole); g.scale(1 + 0.07 * sq, 1 - 0.1 * sq); g.translate(-cx, -sole); }
  const bob = run ? -14 * Math.abs(run) : 0;
  if (bob) g.translate(0, bob);
  // ---- sit: log
  if (sit && !pose.noLog) {
    const ly = crY + drop + 14;
    shape(rrect(cx - 230, ly, cx + 230, sole - 8, 26), "#8a5a38", { lw: 5.5 });
    for (let k = 0; k < 5; k++) stroke([[cx - 190 + k * 95, ly + 20 + (k % 2) * 14], [cx - 150 + k * 95, ly + 20 + (k % 2) * 14]], 3.5, "#6a4228", 0.8);
    shape(ell(cx - 230, (ly + sole - 8) / 2, 22, (sole - 8 - ly) / 2, 24), "#c8995a", { lw: 5.5 });
    shape(ell(cx - 230, (ly + sole - 8) / 2, 10, (sole - 8 - ly) / 4, 20), "#b0834a", { cel: false, lw: 3 });
  }
  // ---- legs
  const legW0 = B.leg[0] * H, legW1 = B.leg[1] * H, flare = d.pants.flare ?? 0;
  const legs = [-1, 1].map((s) => {
    const weight = s === 1;
    const hip: P2 = [cx + s * hp * 0.5 + hipS, crY - 8 + drop];
    let a: P2 = [cx + s * (hp * 0.55 + (weight ? 6 : 16)) + hipS * 0.6, ankY];
    let k: P2 = [lerp(hip[0], a[0], 0.5) + s * (weight ? 3 : 10), lerp(hip[1], a[1], 0.5)];
    if (run) { const r = run * (s === -1 ? 1 : -1); if (r > 0) { a = [a[0] - s * 10, a[1] - 95 * r]; k = [k[0] + s * 18 * r, k[1] - 30 * r]; } else { a = [a[0] + s * 26 * -r, a[1]]; k = [k[0] + s * 12 * -r, k[1]]; } }
    if (sit) { k = [hip[0] + s * 22, hip[1] + 34]; a = [hip[0] + s * (hp * 0.5 + 26), ankY]; }
    return { s, hip, k, a, lifted: run && a[1] < ankY - 8 };
  });
  for (const l of legs) {
    const s = l.s, ax = l.a[0], Ls = shoeL, sy = l.lifted ? l.a[1] + shH - 6 : sole;
    const shK = d.shoe.kind ?? "shoe", tall = shK === "boot" || shK === "rain", hS = shH * 1.3, top2 = sy - hS;
    const sp = (xs: number, ys: number): P2 => [ax + s * xs * Ls * (back ? 0.5 : 1), ys];
    const shoePts = back ? cmC([sp(-0.4, top2), sp(0.4, top2), sp(0.5, sy - 4), sp(0.4, sy), sp(-0.4, sy), sp(-0.5, sy - 4)], 3) : cmC([sp(-0.2, top2), sp(0.2, top2), sp(0.5, top2 + 0.45 * hS), sp(0.98, top2 + 0.75 * hS), sp(1.0, sy), sp(-0.25, sy), sp(-0.28, top2 + 0.5 * hS)]);
    const lc = d.pants.skirt ? skin : pantsCol;
    const w2 = legW1 * (1 + flare * 1.0), wm = (legW0 + legW1) / 2 * 0.98;
    const legPts = limb([l.hip, l.k, l.a], [sit ? legW0 * 1.1 : legW0, wm, w2]);
    // order: leg, then shoe over foot (boots shaft over the leg bottom)
    merged([{ pts: legPts, col: lc }]);
    if (d.pants.cuff && !d.pants.skirt) shape(limb([[l.a[0], l.a[1] - 24], l.a], [w2 + 4, w2 + 4]), d.pants.cuff, { cel: false, lw: 4 });
    if (tall) shape(cmC([[ax - legW1 / 2 - 6, top2 - 26], [ax + legW1 / 2 + 6, top2 - 26], [ax + legW1 / 2 + 8, top2 + 4], [ax - legW1 / 2 - 8, top2 + 4]], 3), shadeC(d.shoe.col, shK === "rain" ? 1.12 : 1.06), { lw: 5 });
    shape(shoePts, d.shoe.col, {});
    if (shK === "sneaker") shape(rect(ax - Ls * 0.28 * s - 2 * s, sy - 7, ax + s * Ls, sy), "#f4f4f6", { cel: false, lw: 3.5 });
    if (shK === "pump") stroke([[ax + s * Ls * 0.2, top2 + 3], [ax + s * Ls * 0.6, top2 + 0.4 * hS]], 3.5, INK, 0.5);
  }
  // pelvis
  const hipsPts = cmC([[cx - hp + hipS, beltY], [cx + hp + hipS, beltY], [cx + hp * 0.92 + hipS, crY + 20 + drop], [cx + hipS, crY + 36 + drop], [cx - hp * 0.92 + hipS, crY + 20 + drop]]);
  if (!d.pants.skirt) shape(hipsPts, pantsCol, { lw: 0.001 });

  // ================= upper body (rotated about hips)
  g.save();
  g.translate(0, drop);
  if (bend) { g.translate(cx + hipS, crY); g.rotate(bend); g.translate(-(cx + hipS), -crY); }
  const mx = cx + (hipS + shS) / 2;
  // neck
  const nb: P2[] = [[cx + shS * 0.6, shY + 10], [headC[0], chin - 14]];
  shape(limb(nb, [neckW * 1.15, neckW * 0.9]), skin, {});
  // torso
  const hemHalf = hp * (T.flare ?? (T.kind === "dress" ? 1.4 : T.kind === "coat" ? 1.2 : T.kind === "jacket" ? 1.04 : 1)) * (T.kind === "dress" || T.kind === "coat" ? 1.0 : 1);
  const belly = T.belly ?? 0;
  const half = (s: number): P2[] => {
    const w = [SH(cx + s * neckW * 0.6, shY - 8), SH(cx + s * sh * 0.72, shY - 2), SH(cx + s * sh, shY + 14), SH(cx + s * sh * 0.95, apY + 34)];
    if (belly) w.push(SH(cx + s * (wst + belly * hh * 0.1), lerp(waistY, crY, 0.25)));
    w.push(SH(cx + s * wst, waistY));
    if (long) { w.push(SH(cx + s * hp * 1.05, crY + 6)); w.push(SH(cx + s * hemHalf, hemY)); }
    else w.push(SH(cx + s * (T.kind === "shirt" ? hp * 0.98 : hemHalf), hemY));
    return w;
  };
  const rp = half(1), lp = half(-1);
  const tors = cmC([...lp, ...rp.slice().reverse()], 6);
  // arms resolver --------------------------------------------------
  const armLen = (crY + 4 - (shY + 26)) / 0.96, ua = armLen * 0.52, fa = armLen * 0.48, aw0 = B.arm[0] * H, aw1 = B.arm[1] * H, handL = H * (d.body === "kid" ? 0.1 : 0.1);
  const eyeY = headC[1] + hh * (d.face.eyeY ?? 0.01);
  const shoulder = (s: number): P2 => SH(cx + s * (sh - (d.body === "lean" ? 4 : 8)), shY + 26);
  type AT = { big?: number; W: P2; hint: P2; gest: Gest; front?: boolean; prop?: string; ang?: number; thumbFlip?: boolean };
  const hc = headC;
  const arm = (name: ArmC, s: number): AT => {
    const S = shoulder(s), o = (dx: number, dy: number): P2 => [S[0] + s * dx * armLen, S[1] + dy * armLen], hint: P2 = [s, 0.3];
    switch (name) {
      case "hip": return { W: [cx + s * Math.max(hp * 1.25, wst + 22) + hipS, beltY - 6], hint: [s, 0.1], gest: "relax" };
      case "cross": return { W: [cx - s * (sh * 0.55) + shS, shY + armLen * 0.4], hint: [0, 1], gest: "fist", front: false };
      case "point": return { W: o(1.0, -0.12), hint: [0, 1], gest: "point" };
      case "pointUp": return { W: o(0.42, -0.98), hint: [s, 0.4], gest: "point" };
      case "thumbs": return { W: o(0.5, -0.5), hint: [s, 0.9], gest: "thumbs", big: 1 };
      case "wave": case "fan": return { W: o(0.55, -0.82), hint: [s, 0.8], gest: "open" };
      case "fistUp": return { W: o(0.5, -0.9), hint: [s, 0.8], gest: "fist" };
      case "facepalm": return { W: [hc[0] + s * hw * 0.06, hc[1] + hh * 0.34], hint: [s, 0.8], gest: "flat", front: true, ang: -Math.PI / 2 };
      case "mic": return { W: [hc[0] + s * hw * 0.5, hc[1] + hh * 1.58], hint: [s * 0.6, 1], gest: "grip", front: true, prop: "mic" };
      case "binos": case "binos2": return { W: [hc[0] + s * hw * 0.62, eyeY + hh * 0.5], hint: [s * 1.2, -0.5], gest: "grip", front: true, prop: s === 1 ? "binos" : undefined };
      case "sticks": return { W: [hc[0] + s * hw * 1.0, hc[1] + hh * 0.2], hint: [s, 0.7], gest: "grip", prop: "sticks" };
      case "keys": return { W: o(0.78, 0.2), hint: [s, 0.6], gest: "pinch", prop: "keys" };
      case "clip": return { W: o(0.04, 0.9), hint: [s * 0.5, 0.3], gest: "grip", prop: "clip" };
      case "notepad": return { W: o(0.0, 0.84), hint: [s * 0.4, 0.3], gest: "grip", prop: "notepad" };
      case "umbrella": { const u = pose.umbrella ?? 0; return u > 0.3 ? { W: [hc[0] + s * 24, hc[1] - hh * 1.3 - 10], hint: [s, 0.5], gest: "grip", prop: "umbOpen" } : { W: o(0.18, 0.78), hint: [s, 0.2], gest: "grip", prop: "umbClosed" }; }
      case "shield": return { W: [hc[0] - s * hw * 0.12, hc[1] + hh * 0.16], hint: [s, 0.9], gest: "fist", front: true };
      case "cheeks": return { W: [hc[0] + s * hw * 0.58, hc[1] + hh * 0.24], hint: [s, 0.6], gest: "open", front: true, ang: -Math.PI / 2 + s * 0.4 };
      case "bag": return { W: o(0.12, 0.8), hint: [s, 0.2], gest: "grip", prop: "bag" };
      case "pinch": { const nz: P2 = [hc[0], hc[1] + hh * 0.2], W: P2 = [nz[0] + s * hw * 0.34, nz[1] + hh * 0.3]; return { W, hint: [s, 0.8], gest: "pinch", front: true, ang: Math.atan2(nz[1] - W[1], nz[0] - W[0]) }; }
      case "lapel": return { W: [cx - s * sh * 0.45 + shS, shY + armLen * 0.34], hint: [s, 0.9], gest: "flat" };
      case "phone": return { W: [hc[0] + s * hw * 0.05, shY + armLen * 0.42], hint: [s * 0.3, 1], gest: "grip", prop: "phone", front: true };
      case "selfie": return { W: o(0.78, -0.62), hint: [s, 0.6], gest: "grip", prop: "phoneBack" };
      case "plunger": case "shovel": return { W: [cx + s * 22 + shS * 0.5, shY + armLen * (0.56 + (s === 1 ? 0.18 : 0) + 0.3 * (pose.push ?? 0))], hint: [s, 0.6], gest: "grip", prop: s === 1 ? "plunger" : undefined };
      case "cane": return { W: o(0.2, 0.86), hint: [s, 0.2], gest: "grip", prop: "cane" };
      case "shrug": return { W: o(0.68, 0.5), hint: [s, 0.8], gest: "open", ang: 0 };
      case "leash": return { W: o(0.25, 0.82), hint: [s, 0.2], gest: "grip", prop: "leash" };
      case "duck": return { W: [hc[0] + s * hw * 0.34, hc[1] + hh * 0.66], hint: [s, 0.8], gest: "grip", front: true, prop: "duck" };
      case "shovelH": return { W: o(0.16, 0.86), hint: [s, 0.2], gest: "grip", prop: "shovelH" };
      case "crate": return { W: [cx + s * 96 + shS * 0.7, shY + armLen * 0.6], hint: [s * 0.4, 1], gest: "grip", prop: s === 1 ? "crate" : undefined };
      case "coffee": return { W: o(0.2, 0.55), hint: [s, 0.7], gest: "grip", prop: "coffee" };
      default: return { W: o(0.06 + (s === 1 ? 0.02 : 0), 0.99), hint, gest: "relax" };
    }
  };
  const sleeveCol = T.kind === "shirt" || T.kind === "tee" ? tcol : T.kind === "vest" ? (T.under ?? tcol) : tcol;
  const slFrac = T.kind === "vest" ? 1 : T.sleeve ?? 1;
  type Res = { s: number; Sp: P2; E: P2; W: P2; at: AT };
  const resolve = (name: ArmC, s: number): Res => {
    const at = arm(name, s), S = shoulder(s), rr = s === -1 ? pose.rL : pose.rR;
    if (rr !== undefined && rr !== 1) { const dn = arm("down", s).W; at.W = [lerp(dn[0], at.W[0], rr), lerp(dn[1], at.W[1], rr)]; if (rr < 0.5) { at.gest = "relax"; at.front = false; } }
    const r = ik(S, at.W, ua, fa, at.hint); return { s, Sp: S, E: r.E, W: r.W, at };
  };
  const armL = resolve(L, -1), armR = resolve(Rr, 1);
  // props
  const prop = (r: Res) => {
    const nm = r.at.prop, W = r.W, s = r.s; if (!nm) return;
    switch (nm) {
      case "clip": { g.save(); g.translate(W[0] - 4, W[1] - 8); g.rotate(-0.1); shape(rrect(-36, -6, 36, 104, 5), "#b4803f", { lw: 5 }); shape(rect(-27, 6, 27, 94), "#fbf8ee", { cel: false, lw: 3.5 }); for (let i = 0; i < 4; i++) stroke([[-18, 24 + i * 18], [i % 2 ? 6 : 18, 24 + i * 18]], 3, "#5a6a80", 0.9); shape(rrect(-14, -13, 14, 6, 3), "#aeb4bd", { cel: false, lw: 4 }); g.restore(); break; }
      case "notepad": { g.save(); g.translate(W[0], W[1] - 6); g.rotate(0.12 * s); shape(rrect(-30, -50, 30, 28, 4), "#f4ecd0", { lw: 4.5 }); stroke([[-30, -36], [30, -36]], 3.5, "#c8372d"); for (let i = 0; i < 3; i++) stroke([[-20, -18 + i * 14], [i === 2 ? 4 : 20, -18 + i * 14]], 2.6, "#5a6a80", 0.85); for (let i = 0; i < 6; i++) dotc(-24 + i * 10, -52, 2.6, INK); g.restore(); break; }
      case "mic": {
        const x = W[0], y = W[1];
        const tx = cx + hipS + s * 30, ty = beltY + 30; g.save(); g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = "round"; g.beginPath();
        for (let i = 0; i <= 60; i++) { const t = i / 60, bx = lerp(x, tx, t) + Math.sin(t * 3.14) * s * 40, by = lerp(y + 30, ty, t) + Math.sin(t * 3.14) * 14; const a = t * 6.2832 * 7; const px = bx + Math.cos(a) * 7, py = by + Math.sin(a) * 6.6; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); g.restore();
        g.save(); g.translate(x, y); g.rotate(-s * 0.32);
        shape(rrect(-9, -74, 9, 34, 5), "#2b2b34", { lw: 4.5 });
        shape(ell(0, -92, 28, 31, 22), "#c4c8d2", { lw: 5 }); shape(rect(-27, -80, 27, -68), "#d6322d", { cel: false, lw: 3 });
        for (let i = -2; i <= 2; i++) stroke([[i * 9, -116], [i * 9, -98]], 2.2, "#5a5e6a", 0.8);
        g.restore();
        break; }
      case "keys": { const x = W[0], y = W[1] + 8; stroke([[x, y], [x, y + 26]], 3, INK); shape(ell(x, y + 38, 14, 14, 18), "#e8c040", { cel: false, lw: 4 }); shape(ell(x, y + 38, 6, 6, 12), "#c8e0f0", { cel: false, lw: 3 });
        for (let i = 0; i < 3; i++) { const a = 0.5 + i * 0.5; shape(rrect(x - 6 + Math.cos(a) * 26, y + 58 + i * 4, x + 6 + Math.cos(a) * 26, y + 90 + i * 4, 3), i === 1 ? "#aeb4bd" : "#e8c040", { cel: false, lw: 3.5 }); }
        break; }
      case "sticks": { const x = W[0], y = W[1]; g.save(); g.translate(x, y + 16);
        for (let i = 0; i < 20; i++) { const t = i / 19 - 0.5, an = t * 1.15 + 0.1 * s * -1, len = 132 + (i % 3) * 8; g.save(); g.rotate(an); shape(rrect(-6, -len, 6, 6, 5), i % 2 ? "#d6322d" : "#e86050", { cel: false, lw: 3 }); stroke([[0, -len], [3, -len - 12]], 2.6, INK); g.restore(); }
        shape(rrect(-22, -42, 22, -22, 5), "#f4ecd0", { cel: false, lw: 3.6 }); g.restore(); break; }
      case "umbClosed": { const x = W[0], y = W[1]; g.save(); g.translate(x, y); g.rotate(-0.12 * s); stroke([[0, 22], [0, 250]], 8, INK); stroke([[0, 22], [0, 250]], 3.5, "#6a3a22"); shape(cmC([[-6, 40], [14, 60], [18, 150], [4, 236], [-4, 236], [-16, 150], [-14, 60]], 4), "#c8372d", { lw: 5 }); shape(rect(-9, 150, 9, 162), "#f4ecd0", { cel: false, lw: 3 }); stroke([[0, 22], [0, 10], [-12, 4], [-18, 16]], 8, INK); stroke([[0, 22], [0, 10], [-12, 4], [-18, 16]], 3.5, "#6a3a22"); g.restore(); break; }
      case "umbOpen": { const x = W[0], y = W[1]; const pop = clamp(pose.umbrella ?? 1, 0, 1.4), rw = 190 * Math.min(1, pop) + 8, rh = 78 * Math.min(1, pop) + 6; const cy = y - hh * 0.35 - 28;
        stroke([[x, y + 20], [x, cy]], 7, INK); stroke([[x, y + 20], [x, cy]], 3.5, "#6a3a22");
        const pts: P2[] = []; for (let i = 0; i <= 28; i++) { const a = Math.PI + (i / 28) * Math.PI; pts.push([x + Math.cos(a) * rw, cy + Math.sin(a) * rh]); }
        for (let i = 4; i >= 0; i--) { const px = x - rw + (i / 4) * 0 + ((4 - i) / 4) * (rw * 2); pts.push([px, cy + (i % 2 ? 0 : 0)]); }
        const sc: P2[] = []; for (let i = 0; i <= 28; i++) { const a = Math.PI + (i / 28) * Math.PI; sc.push([x + Math.cos(a) * rw, cy + Math.sin(a) * rh]); } for (let k = 4; k >= 0; k--) { const xx = x - rw + (k / 4) * 2 * rw; sc.push([xx - rw * 0.25, cy + 10]); sc.push([xx - rw * 0.0, cy + 2]); }
        const can = [...pts.slice(0, 29)]; for (let k = 0; k < 4; k++) { const x0 = x + rw - (k / 4) * 2 * rw, x1 = x + rw - ((k + 1) / 4) * 2 * rw; can.push([x0 - (x0 - x1) * 0.25, cy + 12], [(x0 + x1) / 2, cy + 3]); }
        can.push([x - rw, cy]);
        shape(can, "#c8372d", { lw: 5.5 });
        g.save(); path(g, can); g.clip(); for (let k = 1; k < 4; k++) { const a = Math.PI + (k / 4) * Math.PI; stroke([[x, cy - rh - 8], [x + Math.cos(a) * rw, cy]], 3.5, INK, 0.45); } g.restore();
        stroke([[x, cy - rh - 6], [x, cy - rh - 22]], 6, INK); break; }
      case "bag": { const x = W[0], y = W[1] + 6; stroke([[x - 20, y + 4], [x - 22, y - 26], [x + 22, y - 26], [x + 20, y + 4]], 5, INK); shape(rrect(x - 40, y + 2, x + 40, y + 72, 12), "#8a3b2a", { lw: 5 }); shape(rect(x - 40, y + 18, x + 40, y + 26), "#6a2a1a", { cel: false, lw: 3 }); shape(ell(x, y + 34, 6, 6, 12), "#e8c040", { cel: false, lw: 3 }); break; }
      case "phone": { const x = W[0], y = W[1] - 4; g.save(); g.translate(x, y); g.rotate(0.05 * s); shape(rrect(-17, -56, 17, 14, 6), "#20222a", { cel: false, lw: 4.5 }); shape(rrect(-13, -50, 13, 8, 3), "#8ad0f0", { cel: false, line: false }); stroke([[-8, -42], [8, -42]], 3, "#fff", 0.6); g.restore(); break; }
      case "phoneBack": { const x = W[0], y = W[1] - 4; g.save(); g.translate(x, y); g.rotate(0.3 * s); shape(rrect(-17, -58, 17, 14, 6), "#4a4e5a", { lw: 4.5 }); dotc(-6, -48, 5, "#15151b"); dotc(-6, -48, 2, "#8ad0f0"); g.restore(); break; }
      case "plunger": { const x = cx + 22 + shS * 0.5 - 10 * 0, y0 = W[1]; stroke([[x, y0 - 150], [x, sole - 90]], 14, INK); stroke([[x, y0 - 150], [x, sole - 90]], 7, "#b88450"); shape(cmC([[x - 52, sole - 8], [x - 40, sole - 70], [x, sole - 96], [x + 40, sole - 70], [x + 52, sole - 8], [x, sole - 20]], 4), "#d6322d", { lw: 5.5 }); break; }
      case "cane": { const x = W[0], y = W[1]; stroke([[x, y - 18], [x + 2, sole - 8]], 12, INK); stroke([[x, y - 18], [x + 2, sole - 8]], 6, "#8a5a38"); break; }
      case "leash": { const x = W[0], y = W[1], ex = cx + 290, ey = sole - 128; stroke(cmO([[x, y + 10], [lerp(x, ex, 0.5), lerp(y, ey, 0.5) + 60], [ex, ey]], 8), 3.8, "#c8372d"); break; }
      case "duck": { const mY2 = hc[1] + hh * 0.35; shape(limb([[hc[0] + s * 4, mY2 + 2], [hc[0] + s * hw * 0.42, mY2 + hh * 0.1]], [16, 28]), "#8a5a2a", { lw: 4.5 }); shape(limb([[hc[0] + s * hw * 0.22, mY2 + hh * 0.05], [hc[0] + s * hw * 0.27, mY2 + hh * 0.07]], [30, 30]), "#e8c040", { cel: false, lw: 3.5 }); break; }
      case "shovelH": { const x = W[0], y = W[1], tt = clamp(pose.propT ?? 0, 0, 1), Ls = lerp(sole - y - 24, 250, smooth01(tt)); g.save(); g.translate(x, y); g.rotate(-s * 1.15 * smooth01(tt)); stroke([[0, -46], [0, Ls]], 14, INK); stroke([[0, -46], [0, Ls]], 7, "#a8743c"); shape(rrect(-14, -58, 14, -38, 5), "#8a5a30", { lw: 4.5 }); shape(cmC([[-34, Ls - 74], [34, Ls - 74], [30, Ls - 8], [0, Ls + 14], [-30, Ls - 8]], 4), "#a2a9b2", { lw: 5 }); g.restore(); break; }
      case "crate": { const x = cx + shS * 0.7, y = W[1] + 4; shape(rrect(x - 96, y - 62, x + 96, y + 62, 6), "#c8a064", { lw: 5.5 }); for (const yy of [-26, 2, 30]) stroke([[x - 96, y + yy], [x + 96, y + yy]], 3.4, "#8a6a3a", 0.9); stroke([[x - 90, y - 56], [x + 90, y + 56]], 5, "#8a6a3a", 0.8); stroke([[x + 90, y - 56], [x - 90, y + 56]], 5, "#8a6a3a", 0.8); shape(rrect(x - 96, y - 62, x - 80, y + 62, 4), "#a8804a", { cel: false, lw: 4 }); shape(rrect(x + 80, y - 62, x + 96, y + 62, 4), "#a8804a", { cel: false, lw: 4 }); break; }
      case "coffee": { const x = W[0], y = W[1]; shape(cmC([[x - 20, y - 36], [x + 20, y - 36], [x + 15, y + 30], [x - 15, y + 30]], 3), "#f4f1e8", { lw: 4.5 }); shape(rect(x - 21, y - 44, x + 21, y - 34), "#2b2d36", { cel: false, lw: 3.5 }); shape(rect(x - 17, y - 14, x + 17, y + 6), "#8a5a38", { cel: false, lw: 3 }); break; }
      case "binos": { const x = hc[0], y = eyeY + 4, bw = hw * 0.34; for (const e of [-1, 1]) shape(rrect(x + e * bw * 1.05 - bw * 0.5, y - 34, x + e * bw * 1.05 + bw * 0.5, y + 40, 8), "#2e3430", { lw: 5 }); shape(rect(x - bw * 0.7, y - 6, x + bw * 0.7, y + 18), "#3a4240", { cel: false, lw: 5 }); for (const e of [-1, 1]) shape(ell(x + e * bw * 1.05, y - 36, bw * 0.5, 10, 18), "#6a7a8a", { cel: false, lw: 4 }); break; }
    }
  };
  // hand
  const handOf = (r: Res): Part[] => {
    const at = r.at, W = r.W, s = r.s; let ang = at.ang ?? Math.atan2(W[1] - r.E[1], W[0] - r.E[0]);
    if (at.gest === "thumbs") {
      const fw = hw * 1.0, fh = hw * 0.74, cxh = W[0], top = W[1] - fh - 4, bot = W[1] - 2, mid = (top + bot) / 2;
      const fist = sup(cxh, mid, fw / 2, fh / 2, 3.0, 3.0, 0);
      const tw = fw * 0.27, tx = cxh - s * fw * 0.18;
      const th = limb([[tx, top + 8], [tx, top - fh * 0.3], [tx, top - fh * 0.62]], [tw * 1.25, tw * 1.15, tw * 1.0]);
      const wr = limb([[cxh, bot - 6], [cxh, bot + 20]], [fw * 0.5, fw * 0.42]);
      const pp: Part[] = [{ pts: wr, col: skin }, { pts: fist, col: skin }, { pts: th, col: skin }];
      (pp as any).lines = [0.3, 0.55, 0.8].map((u) => { const yy = top + (bot - top) * u; return [[cxh - fw * 0.16, yy], [cxh, yy + 2], [cxh + fw * 0.16, yy]] as P2[]; });
      return pp;
    }
    const bg = at.big ?? 1, def = GE[at.gest], pw = (d.body === "kid" ? 0.05 : 0.054) * H * bg, L2 = handL * bg;
    let sg = s; const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
    const mk = (flip: boolean) => (p: Pt): P2 => { const u = p[0], v = p[1]; const sgn = flip ? -sg : sg; return [W[0] + ux * u * L2 + nx * v * (pw / 2) * sgn, W[1] + uy * u * L2 + ny * v * (pw / 2) * sgn]; };
    let flip = false;
    if (def.thumbUp) { const t = mk(false)(def.digits[0].p[2]); if (t[1] > W[1]) flip = true; }
    const P = mk(flip);
    const parts: Part[] = [{ pts: cmC(def.palm.map(P), 3), col: skin }];
    const fw = pw * 0.33;
    for (const dg of def.digits) parts.push({ pts: limb(dg.p.map(P), [fw * dg.w * 1.55, fw * dg.w * 1.45, fw * dg.w * 1.3]), col: skin });
    // finger lines drawn later by caller via closure
    (parts as any).lines = (def.lines ?? []).map((ln) => ln.map(P));
    return parts;
  };
  const drawArm = (r: Res) => {
    const aS = r.s, at = r.at;
    const long2 = slFrac >= 0.9 && T.kind !== "dress";
    const armPts = limb([r.Sp, r.E, r.W], [aw0, (aw0 + aw1) / 2, aw1 * 0.84]);
    const hand = handOf(r);
    const parts: Part[] = [];
    if (long2 || (T.kind === "dress" && slFrac >= 0.9)) parts.push({ pts: armPts, col: sleeveCol });
    else parts.push({ pts: armPts, col: skin });
    if (!(long2 || (T.kind === "dress" && slFrac >= 0.9))) {
      const e2: P2[] = [r.Sp, [lerp(r.Sp[0], r.E[0], clamp(slFrac * 1.5, 0.2, 1.1)), lerp(r.Sp[1], r.E[1], clamp(slFrac * 1.5, 0.2, 1.1))]];
      parts.push({ pts: limb(e2, [aw0 * 1.3, aw0 * 1.16]), col: sleeveCol });
    }
    for (const h of hand) parts.push(h);
    merged(parts);
    for (const ln of (hand as any).lines ?? []) stroke(ln, 3, INK, 0.8);
    if (long2 && (T.cuff || T.kind !== "shirt")) { const q = 0.84, w2: P2 = [lerp(r.E[0], r.W[0], q), lerp(r.E[1], r.W[1], q)]; shape(limb([w2, [lerp(r.E[0], r.W[0], 0.97), lerp(r.E[1], r.W[1], 0.97)]], [aw1 * 1.02, aw1 * 0.98]), T.cuff ?? shade(sleeveCol, 0.85), { cel: false, lw: 4 }); }
    else if (!long2 && T.cuff) { const k2 = clamp(slFrac * 1.5, 0.2, 1.1); const a2: P2 = [lerp(r.Sp[0], r.E[0], k2), lerp(r.Sp[1], r.E[1], k2)]; shape(limb([[lerp(r.Sp[0], r.E[0], k2 - 0.07), lerp(r.Sp[1], r.E[1], k2 - 0.07)], a2], [aw0 * 1.18, aw0 * 1.14]), T.cuff, { cel: false, lw: 4 }); }
    void aS; void at;
  };
  // torso drawing
  const drawTorso = () => {
    shape(tors, tcol, {});
    g.save(); path(g, tors); g.clip();
    if (back) { stroke([[mx, shY + 6], [mx + hipS * 0.3, hemY]], 3.4, INK, 0.5); if (T.belt) shape(rect(cx - hp * 1.3 + hipS, beltY - 4, cx + hp * 1.3 + hipS, beltY + 12), T.belt, { cel: false, lw: 3 }); g.restore(); return; }
    // patterns
    if (T.plaid) { for (let i = -6; i <= 6; i++) { stroke([[cx + i * 26, shY], [cx + i * 26, hemY]], 6, T.plaid, 0.55); } for (let j = 0; j < 12; j++) stroke([[cx - 200, shY + j * 30], [cx + 200, shY + j * 30]], 6, T.plaid, 0.55); }
    if (T.dots) for (let j = 0; j < 20; j++) for (let i = -6; i <= 6; i++) dotc(cx + i * 30 + (j % 2) * 15, shY + 20 + j * 28, 5, T.dots);
    if (T.stripes && (T.kind === "tee")) for (let j = 0; j < 8; j++) stroke([[cx - 200, shY + 30 + j * 34], [cx + 200, shY + 30 + j * 34]], 9, T.stripes, 0.95);
    if (T.kind === "vest") { shape(rect(mx - 12, shY - 4, mx + 12, hemY + 4), T.under ?? "#ddd", { cel: false, line: false }); }
    // open front (jacket/blazer with visible under layer)
    if (T.open || T.kind === "vest") {
      const pw2 = T.kind === "vest" ? sh * 0.16 : sh * 0.34, top2 = shY - 4, bot = T.kind === "vest" ? hemY + 4 : hemY + 4;
      if (T.kind !== "vest") shape([[mx - pw2, top2], [mx + pw2, top2], [mx + pw2 * 0.78, bot], [mx - pw2 * 0.78, bot]], T.under ?? "#ddd", { cel: false, lw: 4 });
      else { stroke([[mx - pw2, top2], [mx - pw2 * 0.9, bot]], 4.5, INK); stroke([[mx + pw2, top2], [mx + pw2 * 0.9, bot]], 4.5, INK); }
      if (T.kind === "jacket" && T.bow) { /* bow later */ }
    }
    if (d.pants.bib && T.open) { shape(cmC([[mx - sh * 0.3, shY + (crY - shY) * 0.28], [mx + sh * 0.3, shY + (crY - shY) * 0.28], [mx + sh * 0.38, hemY + 4], [mx - sh * 0.38, hemY + 4]], 3), d.pants.bib, { cel: true, lw: 4 }); for (const e of [-1, 1]) shape(limb([[mx + e * sh * 0.24, shY + 2], [mx + e * sh * 0.26, shY + (crY - shY) * 0.3]], [14, 14]), shade(d.pants.bib, 0.85), { cel: false, lw: 3.5 }); }
    if (T.reflect) for (const e of [-1, 1]) shape(rect(mx + e * sh * 0.5 - 12, shY + 2, mx + e * sh * 0.5 + 12, hemY + 4), "#f0efc0", { cel: false, lw: 3 }), void 0;
    if (T.reflect) { shape(rect(cx - hp * 1.3 + hipS, lerp(waistY, hemY, 0.3), cx + hp * 1.3 + hipS, lerp(waistY, hemY, 0.3) + 18), "#f0efc0", { cel: false, lw: 3 }); }
    if (T.zip) { stroke([[mx, shY + 6], [mx + hipS * 0.3, hemY]], 3.6, INK, 0.9); if (T.kind === "puffer") for (let j = 1; j < 5; j++) stroke([[cx - hp * 1.1 + hipS, shY + j * (hemY - shY) / 5], [cx + hp * 1.1 + hipS, shY + j * (hemY - shY) / 5]], 3, INK, 0.4); }
    if (T.kind === "puffer" && !T.zip) for (let j = 1; j < 5; j++) stroke([[cx - 120, shY + j * 50], [cx + 120, shY + j * 50]], 3, INK, 0.4);
    if (T.kind === "hoodie") { shape(rrect(mx - hp * 0.8, hemY - 80, mx + hp * 0.8, hemY - 20, 10), shade(tcol, 0.92), { cel: false, lw: 3.5 }); if (T.strings) { stroke([[mx - 16, shY + 14], [mx - 18, shY + 90]], 4, "#f4f4f6"); stroke([[mx + 16, shY + 14], [mx + 18, shY + 90]], 4, "#f4f4f6"); } }
    if (T.buttons) { for (let j = 0; j < 4; j++) { dotc(mx - 15, lerp(shY + 50, hemY - 30, j / 3), 4.5, INK); dotc(mx + 15, lerp(shY + 50, hemY - 30, j / 3), 4.5, INK); } stroke([[mx, shY + 8], [mx + hipS * 0.2, hemY]], 3.5, INK, 0.6); }
    if (T.mac) { shape(rrect(mx - sh * 0.62, waistY + 22, mx - sh * 0.1, waistY + 80, 8), shade(tcol, 0.9), { cel: false, lw: 3.5 }); shape(rrect(mx + sh * 0.1, waistY + 22, mx + sh * 0.62, waistY + 80, 8), shade(tcol, 0.9), { cel: false, lw: 3.5 }); }
    if (T.pocket && T.kind !== "hoodie" && !T.mac) { shape(rrect(mx + sh * 0.18, apY + 60, mx + sh * 0.62, apY + 112, 6), shade(tcol, 0.92), { cel: false, lw: 3.5 }); stroke([[mx + sh * 0.18, apY + 74], [mx + sh * 0.62, apY + 74]], 3, INK, 0.6); }
    if (T.tie) { shape(cmC([[mx - 11 + shS * 0.4, shY + 6], [mx + 11 + shS * 0.4, shY + 6], [mx + 17, waistY + 8], [mx + hipS * 0.3, waistY + 44], [mx - 17, waistY + 8]], 3), T.tie, { lw: 4.2 }); }
    if (T.pens) { const px = mx - sh * 0.5, py = apY + 40; shape(cmC([[px - 17, py], [px + 17, py], [px + 17, py + 40], [px, py + 46], [px - 17, py + 40]], 3), "#e4e8ee", { cel: false, lw: 3.8 }); stroke([[px - 7, py - 12], [px - 7, py + 12]], 4.5, "#2a58c8"); stroke([[px + 5, py - 10], [px + 5, py + 12]], 4.5, "#c8372d"); }
    if (T.pin) { const px = mx + sh * 0.5, py = apY + 30; shape(ell(px, py, 11, 11, 18), "#e8c040", { cel: false, lw: 3.4 }); dotc(px, py, 4.5, "#a07a10"); }
    if (T.badge) { const px = mx + sh * 0.5, py = apY + 44; shape(rrect(px - 24, py - 14, px + 24, py + 14, 4), "#f8f8f4", { cel: false, lw: 3.6 }); stroke([[px - 14, py + 4], [px + 14, py + 4]], 2.6, "#c8c8c0"); shape(rect(px - 24, py - 14, px + 24, py - 6), "#c8372d", { cel: false, lw: 3 }); }
    if (T.binoc) { stroke([[mx - sh * 0.28, shY + 6], [mx - 22, apY + 70]], 5, INK); stroke([[mx + sh * 0.28, shY + 6], [mx + 22, apY + 70]], 5, INK); for (const e of [-1, 1]) shape(rrect(mx + e * 20 - 15, apY + 62, mx + e * 20 + 15, apY + 112, 7), "#2e3430", { lw: 4.5 }); shape(rect(mx - 6, apY + 76, mx + 6, apY + 92), "#3a4240", { cel: false, lw: 3.5 }); }
    if (T.duck) { stroke([[mx + sh * 0.1, shY + 4], [mx + sh * 0.22, apY + 130]], 4, "#a07a3a"); stroke([[mx + sh * 0.5, shY + 8], [mx + sh * 0.22, apY + 130]], 4, "#a07a3a"); shape(cmC([[mx + sh * 0.14, apY + 128], [mx + sh * 0.3, apY + 124], [mx + sh * 0.3, apY + 164], [mx + sh * 0.18, apY + 168]], 3), "#8a5a2a", { lw: 4 }); shape(rect(mx + sh * 0.16, apY + 130, mx + sh * 0.28, apY + 140), "#e8c040", { cel: false, lw: 3 }); }
    if (T.epaulets) for (const e of [-1, 1]) shape(rrect(cx + e * sh * 0.9 - 22 + shS, shY + 2, cx + e * sh * 0.9 + 22 + shS, shY + 24, 5), shade(tcol, 0.88), { cel: false, lw: 3.5 });
    if (T.belt && (T.kind === "coat" || T.kind === "jacket" || T.kind === "vest")) { const by = T.kind === "coat" ? waistY - 2 : beltY; shape(rect(cx - sh * 1.05 + hipS * 0.6, by - 4, cx + sh * 1.05 + hipS * 0.6, by + 14), T.belt, { cel: false, lw: 4 }); shape(rrect(mx - 14, by - 6, mx + 14, by + 16, 3), "#d8b848", { cel: false, lw: 3.5 }); shape(rect(mx - 6, by, mx + 6, by + 10), T.belt, { cel: false, line: false }); }
    if (T.kind === "shirt" && T.belt) { shape(rect(cx - hp * 1.2 + hipS, beltY - 4, cx + hp * 1.2 + hipS, beltY + 14), T.belt, { cel: false, lw: 3.5 }); shape(rect(mx + hipS * 0.5 - 9 - (hipS + shS) / 2 + 0, beltY - 5, mx + hipS * 0.5 + 9 - (hipS + shS) / 2, beltY + 15), "#d8b848", { cel: false, lw: 3.5 }); }
    if (T.kind === "jacket" && T.hem && !T.open && !T.belt) { shape(rect(cx - hp * 1.1, hemY - 24, cx + hp * 1.1, hemY + 6), shade(tcol, 0.84), { cel: false, lw: 3.4 }); for (let k = -4; k <= 4; k++) stroke([[cx + k * hp * 0.24, hemY - 22], [cx + k * hp * 0.24, hemY + 4]], 1.8, INK, 0.35); }
    if (T.kind === "dress" && T.belt) shape(rect(cx - wst - 8, waistY - 6, cx + wst + 8, waistY + 12), T.belt, { cel: false, lw: 3.5 });
    g.restore();
    // lapels / collar
    const nx0 = headC[0];
    if (!back) {
      if (T.lapel || T.open) for (const s of [-1, 1]) shape(cmC([[nx0 + s * 4, shY - 10], [nx0 + s * neckW * 0.8, shY - 14], [nx0 + s * (neckW * 0.8 + 40), shY + 22 + (T.kind === "jacket" ? 20 : 0)], [nx0 + s * (sh * 0.33), shY + (crY - shY) * 0.34], [nx0 + s * 8, shY + 36]], 3), T.lapel ?? shade(tcol, 1.08), { lw: 4.5 });
      else if (T.turtle) {}
      else if (T.collar !== undefined) for (const s of [-1, 1]) shape(cmC([[nx0 + s * 4, shY - 12], [nx0 + s * (neckW * 0.72), shY - 16], [nx0 + s * (neckW * 0.72 + 26), shY + 12], [nx0 + s * 6, shY + 32]], 4), T.collar, { cel: false, lw: 4.2 });
      if (T.turtle) shape(limb([[nx0 - 2, shY + 4], [nx0 + 2, shY - 12]], [neckW * 1.5, neckW * 1.3]), T.turtle, { lw: 4.5 });
      if (T.bow) { const bx = nx0 + shS * 0.1, by = shY + 24; shape(cmC([[bx, by], [bx - 38, by - 18], [bx - 38, by + 18]], 3), T.bow, { lw: 4 }); shape(cmC([[bx, by], [bx + 38, by - 18], [bx + 38, by + 18]], 3), T.bow, { lw: 4 }); shape(ell(bx, by, 9, 11, 14), shade(T.bow, 0.85), { cel: false, lw: 3.8 }); }
      if (T.kind === "hoodie") shape(cmC([[nx0 - neckW * 1.1, shY - 4], [nx0 + neckW * 1.1, shY - 4], [nx0 + neckW * 1.6, shY + 22], [nx0, shY + 40], [nx0 - neckW * 1.6, shY + 22]], 4), shade(tcol, 0.9), { lw: 4.5 });
    } else if (T.kind === "hoodie") shape(cmC([[nx0 - neckW * 1.2, shY - 6], [nx0 + neckW * 1.2, shY - 6], [nx0 + neckW * 1.6, shY + 36], [nx0, shY + 60], [nx0 - neckW * 1.6, shY + 36]], 4), shade(tcol, 0.9), { lw: 4.5 });
  };
  const frontArms = [armL, armR].filter((r) => r.at.front), backArms = [armL, armR].filter((r) => !r.at.front);
  const crossFirst = L === "cross" || Rr === "cross";
  if (extraBack(d, g, cx, sole, shS)) { /* backpack behind */ }
  drawTorso();
  // arms behind head
  const PRE = new Set(["crate", "plunger", "binos"]);
  for (const r of backArms) if (r.at.prop && PRE.has(r.at.prop)) prop(r);
  for (const r of backArms) { if (!(r.at.prop && PRE.has(r.at.prop))) prop(r); drawArm(r); }
  void crossFirst;
  // ---- head
  g.save();
  g.translate(headC[0], chin - 14); g.rotate((headTiltDeg * Math.PI) / 180); g.translate(-headC[0], -(chin - 14));
  head(d, headC[0], headC[1], hw, hh, skin, expr, pose, back);
  g.restore();
  for (const r of frontArms) if (r.at.prop && PRE.has(r.at.prop)) prop(r);
  for (const r of frontArms) { if (!(r.at.prop && PRE.has(r.at.prop))) prop(r); drawArm(r); }
  // props that live above heads (umbrella open drawn with arm already)
  g.restore();
  g.restore();
  if (d.extra === "dog") { g.save(); g.translate(cx + 215, sole); g.scale(1.3, 1.3); g.translate(-(cx + 215), -sole); dog(g, cx + 215, sole); g.restore(); }
  if (pose.blubber) blubber(g, d, headC, hw, hh, shY, crY, sh, pose.blubber, cx + hipS);
};
const extraBack = (d: DC, g: CanvasRenderingContext2D, cx: number, sole: number, shS: number) => {
  if (d.extra === "backpack") { /* drawn as peeking straps/edges */ }
  return false;
};
const dog = (g: CanvasRenderingContext2D, x: number, y: number) => {
  G = g;
  const col = "#d9a35e", dk = "#9a6428", wh = "#fbf2e0";
  // wagging tail (behind)
  shape(limb([[x - 66, y - 86], [x - 96, y - 112], [x - 94, y - 142]], [20, 12]), col, { lw: 4.5 });
  // back legs, body, front legs
  for (const dx of [-48, -22]) { shape(rrect(x + dx - 11, y - 56, x + dx + 11, y - 6, 8), dx < -30 ? shade(col, 0.92) : col, { lw: 4.5 }); shape(rrect(x + dx - 12, y - 16, x + dx + 13, y, 6), wh, { cel: false, lw: 4 }); }
  shape(cmC([[x - 76, y - 80], [x - 50, y - 108], [x + 30, y - 108], [x + 66, y - 90], [x + 66, y - 58], [x + 30, y - 46], [x - 40, y - 46], [x - 76, y - 58]], 5), col, { lw: 5 });
  shape(cmC([[x + 20, y - 70], [x + 64, y - 80], [x + 64, y - 56], [x + 30, y - 48]], 4), wh, { cel: false, line: false });
  for (const dx of [26, 52]) { shape(rrect(x + dx - 11, y - 58, x + dx + 11, y - 6, 8), dx > 40 ? col : shade(col, 0.92), { lw: 4.5 }); shape(rrect(x + dx - 12, y - 16, x + dx + 13, y, 6), wh, { cel: false, lw: 4 }); }
  // head: round skull + snout, floppy ear, collar, tongue
  shape(rect(x + 52, y - 108, x + 70, y - 90), "#c8372d", { cel: false, lw: 4 });
  shape(ell(x + 86, y - 120, 33, 30, 24), col, { lw: 5 });
  shape(cmC([[x + 96, y - 124], [x + 132, y - 118], [x + 134, y - 100], [x + 100, y - 94]], 4), wh, { lw: 4.6 });
  shape(ell(x + 133, y - 117, 8, 6, 12), INK, { cel: false, line: false });
  shape(cmC([[x + 108, y - 98], [x + 118, y - 98], [x + 116, y - 80], [x + 108, y - 84]], 3), "#f08aa0", { cel: false, lw: 3.4 });
  dotc(x + 90, y - 128, 4.6, INK); dotc(x + 89, y - 130, 1.6, "#fff");
  stroke([[x + 82, y - 138], [x + 96, y - 141]], 3.4, INK);
  stroke([[x + 100, y - 98], [x + 116, y - 100]], 3, INK);
  shape(cmC([[x + 70, y - 142], [x + 94, y - 146], [x + 90, y - 100], [x + 66, y - 96], [x + 58, y - 120]], 4), dk, { lw: 4.6 });
};
/** glossy round blubber blob prop for a 256x256 card (centre 128,128) */
export const blubProp = (g: CanvasRenderingContext2D, seed: number) => {
  G = g; let sd = seed * 7 + 3; const r = () => hash(++sd);
  const col = "#f2a8be", rim = "#7a3550", pts: P2[] = [];
  for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.2832, rv = 66 * (0.86 + 0.22 * r()); pts.push([128 + Math.cos(a) * rv * 1.08, 124 + Math.sin(a) * rv * 0.86]); }
  const blob = cmC(pts, 5);
  shape(limb([[112, 168], [112, 214]], [30, 20]), col, { lw: 5, lc: rim });
  shape(limb([[160, 160], [160, 194]], [22, 14]), col, { lw: 5, lc: rim });
  shape(blob, col, { lw: 5, lc: rim });
  g.save(); path(g, blob); g.clip(); const gr = g.createRadialGradient(100, 92, 2, 128, 124, 100); gr.addColorStop(0, "rgba(255,232,242,0.6)"); gr.addColorStop(1, "rgba(200,90,130,0.3)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.restore();
  g.save(); g.fillStyle = "rgba(255,255,255,0.92)"; g.beginPath(); g.ellipse(98, 90, 22, 12, -0.6, 0, 6.3); g.fill(); g.beginPath(); g.arc(138, 78, 6, 0, 6.3); g.fill(); g.restore();
};
// glossy pink blubber splats with highlights and drips
const blubber = (g: CanvasRenderingContext2D, d: DC, hc: P2, hw: number, hh: number, shY: number, crY: number, sh: number, amt: number, cxx: number) => {
  G = g; let sd = hashStr(d.id + "b"); const r = () => hash(++sd);
  const col = "#f2a8be", rim = "#7a3550";
  const spots: [number, number, number, boolean][] = [[hc[0] - hw * 0.3, hc[1] - hh * 0.62, 30, true], [hc[0] + hw * 0.34, hc[1] - hh * 0.55, 22, false], [hc[0] - hw * 0.05, hc[1] + hh * 0.18, 13, true], [hc[0] + hw * 0.42, hc[1] + hh * 0.12, 17, false],
    [cxx - sh * 0.62, shY + 36, 40, true], [cxx + sh * 0.55, shY + 74, 34, true], [cxx - 14, shY + 150, 46, true], [cxx + sh * 0.25, crY - 70, 32, false], [cxx - sh * 0.6, crY - 34, 28, true], [cxx + sh * 0.9, shY + 18, 20, false]];
  const n = Math.min(spots.length, Math.round(spots.length * clamp(amt, 0, 1) + 0.5));
  for (let i = 0; i < n; i++) {
    const [x, y, rr, drip] = spots[i], lobes = 9, pts: P2[] = [];
    for (let k = 0; k < lobes; k++) { const a = (k / lobes) * 6.2832, rv = rr * (0.7 + 0.45 * r()) * (k % 2 ? 0.85 : 1.15); pts.push([x + Math.cos(a) * rv * 1.1, y + Math.sin(a) * rv * 0.9]); }
    const blob = cmC(pts, 5);
    if (drip) { const dl = rr * (1.0 + 0.8 * r()), dxx = x + (r() - 0.5) * rr * 0.8; shape(limb([[dxx, y + rr * 0.3], [dxx, y + rr * 0.3 + dl]], [rr * 0.42, rr * 0.34]), col, { lw: 4, lc: rim }); }
    shape(blob, col, { lw: 4.4, lc: rim });
    g.save(); path(g, blob); g.clip(); const gr = g.createRadialGradient(x - rr * 0.3, y - rr * 0.35, 1, x, y, rr * 1.3); gr.addColorStop(0, "rgba(255,230,240,0.55)"); gr.addColorStop(1, "rgba(200,90,130,0.28)"); g.fillStyle = gr; g.fillRect(x - rr * 2, y - rr * 2, rr * 4, rr * 4); g.restore();
    g.save(); g.fillStyle = "rgba(255,255,255,0.92)"; g.beginPath(); g.ellipse(x - rr * 0.32, y - rr * 0.38, rr * 0.28, rr * 0.16, -0.6, 0, 6.3); g.fill(); g.beginPath(); g.arc(x + rr * 0.18, y - rr * 0.5, Math.max(1.5, rr * 0.07), 0, 6.3); g.fill(); g.restore();
  }
};

// ---------------------------------------------------------------- head: face, hair, hats
const head = (d: DC, hxc: number, hyc: number, hw: number, hh: number, skin: string, expr: ExprC, pose: PoseC, back: boolean) => {
  const g = G, F = d.face, ed = EXD[expr], X = (a: number) => hxc + a * hw, Y = (b: number) => hyc + b * hh, kid = d.body === "kid", fem = d.body === "fem";
  const brA = F.brow;
  // hair back layer
  const hr = d.hair, hat = d.hat;
  const hairBack = () => {
    if (!hr) return;
    const c = hr.col;
    if (hr.kind === "afro") { const parts: Part[] = []; for (let i = 0; i < 14; i++) { const a = Math.PI * 1.05 + (i / 13) * Math.PI * 0.9 * 1.0 - 0.0; parts.push({ pts: ell(X(Math.cos(a) * 0.62), Y(-0.2 + Math.sin(a) * 0.62), hw * 0.26, hh * 0.24, 14), col: c }); } for (let i = 0; i < 8; i++) { const a = -0.2 + i * 0.12; parts.push({ pts: ell(X(Math.cos(Math.PI * 1.0 + a * 4) * 0.6 * 0 + (i - 3.5) * 0.17), Y(-0.62 + Math.abs(i - 3.5) * 0.04), hw * 0.28, hh * 0.22, 14), col: c }); } parts.push({ pts: ell(X(0), Y(-0.15), hw * 0.58, hh * 0.58, 30), col: c }); merged(parts, LW); }
    if (hr.kind === "long") shape(cmC([[X(-0.58), Y(-0.3)], [X(-0.5), Y(-0.55)], [X(0), Y(-0.62)], [X(0.5), Y(-0.55)], [X(0.58), Y(-0.3)], [X(0.6), Y(0.45)], [X(0.62), Y(0.85)], [X(0.3), Y(0.82)], [X(-0.3), Y(0.82)], [X(-0.62), Y(0.85)], [X(-0.6), Y(0.45)]], 5), c, {});
    if (hr.kind === "bob") shape(cmC([[X(-0.56), Y(-0.3)], [X(-0.48), Y(-0.55)], [X(0), Y(-0.62)], [X(0.48), Y(-0.55)], [X(0.56), Y(-0.3)], [X(0.6), Y(0.3)], [X(0.52), Y(0.42)], [X(-0.52), Y(0.42)], [X(-0.6), Y(0.3)]], 5), c, {});
    if (hr.kind === "flip") shape(cmC([[X(-0.56), Y(-0.3)], [X(-0.48), Y(-0.55)], [X(0), Y(-0.62)], [X(0.48), Y(-0.55)], [X(0.56), Y(-0.3)], [X(0.64), Y(0.3)], [X(0.76), Y(0.46)], [X(0.5), Y(0.5)], [X(-0.5), Y(0.5)], [X(-0.76), Y(0.46)], [X(-0.64), Y(0.3)]], 5), c, {});
    if (hr.kind === "bun") shape(ell(X(0), Y(-0.72), hw * 0.2, hh * 0.15, 20), c, {});
    if (hr.kind === "pony") shape(limb([[X(0.46), Y(-0.34)], [X(0.7), Y(-0.1)], [X(0.72), Y(0.5)]], [hw * 0.18, hw * 0.24, hw * 0.08]), c, {});
  };
  if (!back || true) hairBack();
  // ears
  for (const s of [-1, 1]) shape(ell(X(s * 0.52), Y(0.08), hw * (F.ear ?? 0.07), hh * 0.1, 18), shade(skin, 0.97), { lw: 4.4 });
  // head
  const shp = F.shape ?? "egg";
  const hd = shp === "egg" ? sup(hxc, hyc, hw, hh, 2.1, 2.4, 0.3) : shp === "round" ? sup(hxc, hyc, hw, hh, 2.3, 2.1, 0.1) : shp === "square" ? sup(hxc, hyc, hw, hh, 2.8, 3.4, 0.1) : sup(hxc, hyc, hw * 0.94, hh * 1.02, 2.3, 2.9, 0.36);
  shape(hd, skin, { dx: -8, dy: -4 });
  const sk = Math.max(ed.green ? 0.7 : 0, clamp(pose.sick ?? 0, 0, 1));
  if (sk > 0) { g.save(); path(g, hd); g.clip(); const gr = g.createLinearGradient(0, hyc - hh * 0.05, 0, hyc + hh * 0.95); gr.addColorStop(0, "rgba(140,205,95,0)"); gr.addColorStop(0.5, `rgba(140,205,95,${0.2 * sk})`); gr.addColorStop(1, `rgba(125,195,85,${0.3 * sk})`); g.fillStyle = gr; g.fillRect(hxc - hw, hyc - hh, hw * 2, hh * 2); for (const sd of [-1, 1]) { g.fillStyle = `rgba(150,210,100,${0.22 * sk})`; g.beginPath(); g.ellipse(hxc + sd * hw * 0.42, hyc + hh * 0.3, hw * 0.2, hh * 0.13, 0, 0, 6.3); g.fill(); } g.restore(); }
  if (back) {
    // back of head: hair/hat colour cap
    const c = hr?.col ?? F.brow;
    if (!hr || hr.kind !== "none") { g.save(); path(g, hd); g.clip(); g.fillStyle = c; g.fillRect(hxc - hw, hyc - hh * 0.62, hw * 2, hh * 1.0); g.restore(); stroke(hd, 5.5); }
    hairFront(d, hr, X, Y, hw, hh, true);
    hatDraw(d, hat, X, Y, hw, hh, back);
    if (d.headset) headset(X, Y, hw, hh);
    return;
  }
  // veteran-style temples under hats
  if (hr && (hr.kind === "short") && hat) for (const s of [-1, 1]) shape(cmC([[X(s * 0.5), Y(-0.3)], [X(s * 0.43), Y(-0.28)], [X(s * 0.44), Y(0.0)], [X(s * 0.51), Y(0.06)]], 3), hr.col, { cel: false, lw: 3.6 });
  // cheeks
  if (F.cheek) for (const s of [-1, 1]) { const gx = X(s * 0.3), gy = Y(0.2), gr = g.createRadialGradient(gx, gy, 0, gx, gy, hw * 0.16); gr.addColorStop(0, F.cheek + "99"); gr.addColorStop(1, F.cheek + "00"); g.fillStyle = gr; g.fillRect(gx - hw * 0.2, gy - hw * 0.2, hw * 0.4, hw * 0.4); }
  // nose
  const nk = F.nose ?? "point";
  if (nk === "point") stroke([[X(-0.01), Y(0.02)], [X(-0.07), Y(0.2)], [X(0.0), Y(0.24)], [X(0.08), Y(0.2)]], 4.2);
  else if (nk === "round") { shape(ell(X(0.0), Y(0.19), hw * 0.07, hh * 0.058, 16), shade(skin, 0.95), { cel: false, lw: 4 }); }
  else if (nk === "big") { stroke([[X(-0.01), Y(-0.02)], [X(-0.1), Y(0.2)], [X(0.0), Y(0.27)], [X(0.12), Y(0.21)]], 4.6); stroke([[X(-0.04), Y(0.22)], [X(-0.01), Y(0.25)]], 3.4); }
  else if (nk === "hook") stroke([[X(-0.01), Y(0.0)], [X(-0.06), Y(0.18)], [X(0.0), Y(0.27)], [X(0.09), Y(0.22)], [X(0.07), Y(0.19)]], 4.4);
  else stroke([[X(-0.04), Y(0.2)], [X(0.0), Y(0.235)], [X(0.05), Y(0.2)]], 3.8);
  // eyes + brows
  const eyeY = Y(F.eyeY ?? (d.id === "thornton" ? 0.0 : 0.02)), eX = hw * 0.215, es = (F.eye ?? 1) * (kid ? 1.15 : 1);
  const lk = pose.look ?? ed.look ?? [0, 0];
  const eye = (s: number) => {
    const e0 = hxc + s * eX, ew = hw * 0.125 * es * (hw > 140 ? 0.95 : 1), eh = hh * 0.048 * ed.op * es;
    const bl = pose.blink ?? 0, shutK = ed.shut ?? (bl >= 0.9 ? 1 : 0);
    if (shutK) {
      if (shutK === 1) { stroke(cmO([[e0 - ew, eyeY - eh * 0.5], [e0, eyeY + eh * 1.2 + 4], [e0 + ew, eyeY - eh * 0.5]], 8), 5); }
      else { stroke([[e0 - s * ew * 1.0, eyeY - 12], [e0 + s * ew * 0.8, eyeY], [e0 - s * ew * 1.0, eyeY + 12]], 5); }
    } else {
      const up: P2[] = cmO([[e0 - ew, eyeY + 3], [e0 - ew * 0.2, eyeY - eh * 1.5], [e0 + ew * 0.7, eyeY - eh * 1.2], [e0 + ew, eyeY + 2]], 8), lo: P2[] = cmO([[e0 + ew, eyeY + 2], [e0 + ew * 0.1, eyeY + eh * 1.4], [e0 - ew, eyeY + 3]], 8);
      const alm = [...up, ...lo];
      g.save(); path(g, alm); g.fillStyle = "#fbfcff"; g.fill(); g.clip();
      const px = e0 + s * 1.5 + lk[0] * ew * 0.45, py = eyeY + 1 + lk[1] * eh * 0.9, ir = Math.min(ew * 0.62, Math.max(eh * 2.0, 6)) * (ed.pup ?? 1) ** 0.3;
      dotc(px, py, ir, "#4a2f22"); dotc(px, py, ir * 0.55, "#15101a"); dotc(px - 3, py - 3, Math.max(2, ir * 0.22), "#fff");
      g.fillStyle = "rgba(60,40,120,0.16)"; g.fillRect(e0 - ew, eyeY - eh * 1.8, ew * 2, eh * 0.9);
      // lids
      const lIn = Math.max(ed.lidIn ?? 0, bl >= 0.4 ? 0.7 : 0), lOut = Math.max(ed.lidOut ?? 0, bl >= 0.4 ? 0.7 : 0);
      if (lIn || lOut) { const yi = eyeY - eh * 1.6 + lIn * eh * 2.2, yo = eyeY - eh * 1.6 + lOut * eh * 2.2; const lid: P2[] = [[e0 - s * ew - 4, eyeY - eh * 3], [e0 + s * ew + 4, eyeY - eh * 3], [e0 + s * ew + 4, yo], [e0 - s * ew - 4, yi]]; if (s === -1) { lid[2] = [e0 + ew + 4, yi]; lid[3] = [e0 - ew - 4, yo]; lid[0] = [e0 - ew - 4, eyeY - eh * 3]; lid[1] = [e0 + ew + 4, eyeY - eh * 3]; } path(g, lid); g.fillStyle = skin; g.fill(); stroke(s === 1 ? [[e0 - ew - 4, yi], [e0 + ew + 4, yo]] : [[e0 - ew - 4, yo], [e0 + ew + 4, yi]], 4.4); }
      if (ed.lo) { g.fillStyle = skin; g.beginPath(); g.moveTo(e0 - ew - 3, eyeY + eh * 1.6); g.quadraticCurveTo(e0, eyeY + eh * 1.6 - ed.lo * eh * 2.4, e0 + ew + 3, eyeY + eh * 1.6); g.closePath(); g.fill(); }
      g.restore();
      stroke(up, 4.6); stroke(lo.slice(0, Math.floor(lo.length * 0.5)), 2.2, INK, 0.7);
      if (F.lashes) { stroke([[e0 + s * ew * 0.95, eyeY - 2], [e0 + s * (ew * 1.25), eyeY - eh * 1.2]], 3.4); }
    }
    // brow
    const by = eyeY - hh * 0.1, bs = (F.browW ?? 5.5) * (hw > 150 ? 1.05 : 1), asy = s === 1 ? (ed.bAs ?? 0) * -1 : 0;
    g.save(); g.strokeStyle = brA; g.lineCap = "round"; g.lineWidth = bs; g.beginPath();
    const bi: P2 = [e0 - s * ew * 1.05, by + ed.bIn + asy * 0.5], bo: P2 = [e0 + s * ew * 1.25, by + ed.bOut + asy], bm: P2 = [e0 + s * ew * 0.1, by + (ed.bIn + ed.bOut) / 2 - 6 + asy * 0.6];
    g.moveTo(bi[0], bi[1]); g.quadraticCurveTo(bm[0], bm[1], bo[0], bo[1]); g.stroke(); g.restore();
  };
  eye(-1); eye(1);
  if (ed.tear) { for (const s of [-1, 1]) { const e0 = hxc + s * eX * 1.5; g.fillStyle = "#8ad0f0"; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(e0, eyeY + 18); g.quadraticCurveTo(e0 + 12, eyeY + 42, e0, eyeY + 46); g.quadraticCurveTo(e0 - 12, eyeY + 42, e0, eyeY + 18); g.fill(); g.stroke(); } }
  // glasses
  if (d.glasses && !d.glasses.up) glassesDraw(d, X, Y, hxc, hw, hh, eyeY, eX);
  // mouth
  const mY = Y(0.35), mw = hw * 0.14 * (F.mw ?? 1), talk = pose.talk ?? 0;
  mouth(ed.m, hxc, mY, mw, hw, hh, skin, talk, F.lips);
  if (ed.sweat) { g.fillStyle = "#8ad0f0"; g.strokeStyle = INK; g.lineWidth = 3.2; const sx0 = X(0.46), sy0 = Y(-0.38); g.beginPath(); g.moveTo(sx0, sy0); g.quadraticCurveTo(sx0 + 14, sy0 + 28, sx0, sy0 + 34); g.quadraticCurveTo(sx0 - 14, sy0 + 28, sx0, sy0); g.fill(); g.stroke(); }
  // facial hair
  facialDraw(d, X, Y, hw, hh, mY, ed.m, hxc);
  hairFront(d, hr, X, Y, hw, hh, false);
  if (d.glasses?.up) glassesDraw(d, X, Y, hxc, hw, hh, eyeY, eX);
  hatDraw(d, hat, X, Y, hw, hh, false);
  if (d.headset) headset(X, Y, hw, hh);
  if (d.earbuds) for (const s of [-1, 1]) shape(ell(X(s * 0.52), Y(0.14), 6, 9, 12), "#f4f4f6", { cel: false, lw: 3 });
};
const mouth = (m: string, hxc: number, mY: number, mw: number, hw: number, hh: number, skin: string, talk: number, lips?: string) => {
  const g = G;
  const open = (w: number, h: number, tongue = true) => { const mp = cmC([[hxc - w, mY], [hxc - w * 0.5, mY - h * 0.15], [hxc + w * 0.5, mY - h * 0.15], [hxc + w, mY], [hxc + w * 0.7, mY + h * 0.8], [hxc, mY + h], [hxc - w * 0.7, mY + h * 0.8]], 4); shape(mp, "#6a2430", { cel: false, lw: 4.6 }); if (tongue) { g.save(); path(g, mp); g.clip(); g.fillStyle = "#e46c78"; g.beginPath(); g.ellipse(hxc, mY + h * 0.98, w * 0.6, h * 0.4, 0, 0, 6.3); g.fill(); g.restore(); } };
  if (talk > 0.05 && (m === "flat" || m === "smile" || m === "grin")) { open(mw * (1.0 + talk * 0.15), hh * 0.07 * talk + 4); return; }
  switch (m) {
    case "flat": stroke(cmO([[hxc - mw, mY], [hxc, mY + 4], [hxc + mw * 1.05, mY - 1]], 6), 4.4); break;
    case "smile": stroke(cmO([[hxc - mw * 1.3, mY - 4], [hxc - mw * 0.5, mY + 6], [hxc + mw * 0.5, mY + 6], [hxc + mw * 1.3, mY - 4]], 6), 4.6); break;
    case "grin": { const w = mw * 1.7, h = hh * 0.1; const mp = cmC([[hxc - w, mY - 4], [hxc - w * 0.6, mY + 2], [hxc + w * 0.6, mY + 2], [hxc + w, mY - 4], [hxc + w * 0.75, mY + h * 0.7], [hxc, mY + h], [hxc - w * 0.75, mY + h * 0.7]], 4); shape(mp, "#6a2430", { cel: false, lw: 4.6 }); g.save(); path(g, mp); g.clip(); g.fillStyle = "#fbfcff"; g.fillRect(hxc - w, mY - 2, w * 2, h * 0.38); g.fillStyle = "#e46c78"; g.beginPath(); g.ellipse(hxc, mY + h, w * 0.55, h * 0.35, 0, 0, 6.3); g.fill(); g.restore(); break; }
    case "O": { const mp = ell(hxc, mY + 8, hw * 0.07, hh * 0.08, 20); shape(mp, "#6a2430", { cel: false, lw: 4.6 }); g.save(); path(g, mp); g.clip(); g.fillStyle = "#e46c78"; g.beginPath(); g.ellipse(hxc, mY + hh * 0.14, hw * 0.05, hh * 0.04, 0, 0, 6.3); g.fill(); g.restore(); break; }
    case "scream": open(hw * 0.17, hh * 0.2); break;
    case "frown": stroke(cmO([[hxc - mw * 1.1, mY + 5], [hxc - mw * 0.4, mY - 3], [hxc + mw * 0.5, mY - 3], [hxc + mw * 1.2, mY + 5]], 6), 4.6); break;
    case "wobble": stroke(cmO([[hxc - mw * 1.1, mY + 3], [hxc - mw * 0.5, mY - 3], [hxc, mY + 4], [hxc + mw * 0.5, mY - 3], [hxc + mw * 1.1, mY + 3]], 6), 4.4); break;
    case "smirk": stroke(cmO([[hxc - mw * 1.0, mY + 3], [hxc, mY + 4], [hxc + mw * 1.0, mY], [hxc + mw * 1.5, mY - 9]], 6), 4.6); break;
    case "sadm": stroke(cmO([[hxc - mw * 0.9, mY + 8], [hxc - mw * 0.3, mY], [hxc + mw * 0.3, mY], [hxc + mw * 0.9, mY + 8]], 6), 4.6); break;
    case "gag": { const mp = cmC([[hxc - mw * 1.2, mY], [hxc - mw * 0.5, mY - 6], [hxc, mY + 2], [hxc + mw * 0.5, mY - 6], [hxc + mw * 1.2, mY], [hxc + mw * 0.6, mY + 14], [hxc - mw * 0.6, mY + 14]], 4); shape(mp, "#4a8a3a", { cel: false, lw: 4.6 });  break; }
    case "clench": { const mp = cmC([[hxc - mw * 1.1, mY], [hxc - mw * 0.5, mY - 8], [hxc + mw * 0.5, mY - 8], [hxc + mw * 1.1, mY], [hxc + mw * 0.5, mY + 8], [hxc - mw * 0.5, mY + 8]], 4); shape(mp, "#fbfcff", { cel: false, lw: 4.6 }); stroke([[hxc - mw * 0.8, mY], [hxc + mw * 0.8, mY]], 2.6); for (const k of [-0.4, 0, 0.4]) stroke([[hxc + k * mw, mY - 6], [hxc + k * mw, mY + 6]], 2, INK, 0.7); break; }
  }
  void lips;
};
const facialDraw = (d: DC, X: (a: number) => number, Y: (b: number) => number, hw: number, hh: number, mY: number, mk: string, hxc: number) => {
  const f = d.facial; if (!f) return;
  const c = f.col, sc = (p: P2[], n = 3) => cmC(p, n);
  if (f.kind === "stache") { const my = Y(0.28); shape(sc([[X(-0.2), my + 4], [X(-0.12), my - 8], [X(0), my - 3], [X(0.12), my - 8], [X(0.2), my + 4], [X(0.1), my + 12], [X(-0.1), my + 12]]), c, { cel: false, lw: 4.2 }); }
  if (f.kind === "beard") { shape(sc([[X(-0.5), Y(0.06)], [X(-0.46), Y(0.34)], [X(-0.28), Y(0.54)], [X(0), Y(0.6)], [X(0.28), Y(0.54)], [X(0.46), Y(0.34)], [X(0.5), Y(0.06)], [X(0.4), Y(0.2)], [X(0.2), Y(0.3)], [X(0), Y(0.26)], [X(-0.2), Y(0.3)], [X(-0.4), Y(0.2)]], 4), c, { lw: 4.6 }); const my = Y(0.28); shape(sc([[X(-0.18), my + 5], [X(-0.1), my - 5], [X(0), my - 1], [X(0.1), my - 5], [X(0.18), my + 5], [X(0.1), my + 9], [X(-0.1), my + 9]]), c, { cel: false, lw: 3.6 }); mouthOver(mk, hxc, mY, hw); }
  if (f.kind === "chops") { for (const s of [-1, 1]) shape(sc([[X(s * 0.5), Y(-0.12)], [X(s * 0.43), Y(-0.1)], [X(s * 0.4), Y(0.34)], [X(s * 0.3), Y(0.4)], [X(s * 0.36), Y(0.1)], [X(s * 0.5), Y(0.08)]]), c, { cel: false, lw: 4 }); }
  if (f.kind === "goatee") shape(sc([[X(-0.12), Y(0.4)], [X(0.12), Y(0.4)], [X(0.08), Y(0.56)], [X(-0.08), Y(0.56)]]), c, { cel: false, lw: 4 });
  if (f.kind === "stubble") { G.save(); G.globalAlpha = 0.35; for (let i = 0; i < 70; i++) { const a = R() * 6.28, rr = Math.sqrt(R()) * 0.42; const x = X(Math.cos(a) * rr), y = Y(0.3 + Math.abs(Math.sin(a)) * 0.2 * rr / 0.42); if (y > Y(0.18)) dotc(x, y, 2, c); } G.restore(); }
};
const mouthOver = (mk: string, hxc: number, mY: number, hw: number) => { /* beard sits behind mouth; redraw mouth line over */ const g = G; void g; if (mk === "flat" || mk === "smile") { stroke(cmO([[hxc - hw * 0.1, mY + 2], [hxc, mY + 5], [hxc + hw * 0.1, mY + 2]], 5), 4, "#3a2a22", 0.9); } };
const glassesDraw = (d: DC, X: (a: number) => number, Y: (b: number) => number, hxc: number, hw: number, hh: number, eyeY: number, eX: number) => {
  const gl = d.glasses!, g = G;
  if (gl.up) { for (const s of [-1, 1]) { const gx = hxc + s * hw * 0.2, gy = Y(-0.42); shape(cmC([[gx - hw * 0.14, gy - hh * 0.05], [gx + hw * 0.14, gy - hh * 0.05], [gx + hw * 0.12, gy + hh * 0.1], [gx - hw * 0.1, gy + hh * 0.12]], 3), "#3a3a44", { lw: 4.5 }); } stroke([[hxc - hw * 0.06, Y(-0.44)], [hxc + hw * 0.06, Y(-0.44)]], 4.5); return; }
  const gw = hw * (gl.kind === "round" ? 0.3 : 0.31), gh = hh * (gl.kind === "shades" ? 0.16 : 0.2), gy = eyeY + 1;
  for (const s of [-1, 1]) {
    const gx = hxc + s * eX;
    const lens = gl.kind === "round" ? ell(gx, gy, gw * 0.52, gh * 0.6, 26) : gl.kind === "aviator" ? cmC([[gx - gw / 2, gy - gh / 2], [gx + gw / 2, gy - gh / 2], [gx + gw / 2 * 0.8, gy + gh / 2], [gx - gw / 2 * 0.8, gy + gh / 2]], 3) : cmC([[gx - gw / 2, gy - gh / 2], [gx + gw / 2, gy - gh / 2], [gx + gw / 2, gy + gh / 2], [gx - gw / 2, gy + gh / 2]], 3);
    g.save(); path(g, lens); g.fillStyle = gl.kind === "shades" ? "#1b1b22" : "rgba(210,236,255,0.22)"; g.fill(); g.restore();
    stroke([...lens, lens[0]], gl.kind === "shades" ? 5.5 : 5.2, gl.col);
    if (gl.kind !== "shades") stroke([[gx - gw * 0.34, gy - gh * 0.28], [gx - gw * 0.14, gy - gh * 0.4]], 3, "rgba(255,255,255,0.8)"); else stroke([[gx - gw * 0.3, gy - gh * 0.2], [gx - gw * 0.1, gy - gh * 0.3]], 3, "rgba(255,255,255,0.5)");
  }
  stroke([[hxc - eX + hw * 0.16, gy - 2], [hxc + eX - hw * 0.16, gy - 2]], 4.5, gl.col);
  for (const s of [-1, 1]) stroke([[hxc + s * (eX + hw * 0.15), gy - 2], [hxc + s * hw * 0.5, gy - 4]], 4, gl.col);
};
const headset = (X: (a: number) => number, Y: (b: number) => number, hw: number, hh: number) => {
  stroke(cmO([[X(-0.52), Y(0.02)], [X(-0.5), Y(-0.45)], [X(0), Y(-0.62)], [X(0.5), Y(-0.45)], [X(0.52), Y(0.02)]], 8), 14, INK); stroke(cmO([[X(-0.52), Y(0.02)], [X(-0.5), Y(-0.45)], [X(0), Y(-0.62)], [X(0.5), Y(-0.45)], [X(0.52), Y(0.02)]], 8), 7, "#3a3a44");
  for (const s of [-1, 1]) shape(rrect(X(s * 0.52) - 18, Y(-0.12), X(s * 0.52) + 18, Y(0.26), 14), "#3a3a44", { lw: 5 });
};
const hairFront = (d: DC, hr: DC["hair"], X: (a: number) => number, Y: (b: number) => number, hw: number, hh: number, back: boolean) => {
  if (!hr || hr.kind === "none") return; const c = hr.col, sc = (p: P2[], n = 4) => cmC(p, n);
  const hat = !!d.hat && d.hat.kind !== "headband";
  if (hr.kind === "short" || hr.kind === "side" || hr.kind === "bob" || hr.kind === "flip" || hr.kind === "long" || hr.kind === "pony" || hr.kind === "bun") {
    if (hr.kind === "short" && hat) return;
    const fr = hr.kind === "side" ? sc([[X(-0.52), Y(-0.1)], [X(-0.55), Y(-0.34)], [X(-0.4), Y(-0.55)], [X(0), Y(-0.62)], [X(0.4), Y(-0.55)], [X(0.55), Y(-0.32)], [X(0.52), Y(-0.1)], [X(0.46), Y(-0.28)], [X(0.12), Y(-0.34)], [X(-0.18), Y(-0.3)], [X(-0.4), Y(-0.2)]], 5) : sc([[X(-0.54), Y(-0.12)], [X(-0.56), Y(-0.34)], [X(-0.4), Y(-0.55)], [X(0), Y(-0.62)], [X(0.4), Y(-0.55)], [X(0.56), Y(-0.34)], [X(0.54), Y(-0.12)], [X(0.44), Y(-0.28)], [X(0.2), Y(-0.34)], [X(0), Y(-0.28)], [X(-0.3), Y(-0.34)], [X(-0.44), Y(-0.28)]], 5);
    shape(fr, c, {});
  }
  if (hr.kind === "curly") { const parts: Part[] = []; const n = 13; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = Math.PI * (1.05 + 0.9 * t); parts.push({ pts: ell(X(Math.cos(a) * 0.5), Y(-0.1 + Math.sin(a) * 0.52), hw * 0.14, hh * 0.13, 12), col: c }); } for (let i = 0; i < 6; i++) parts.push({ pts: ell(X(-0.3 + i * 0.12), Y(-0.5 + (i % 2) * 0.04), hw * 0.14, hh * 0.1, 12), col: c }); parts.push({ pts: sc([[X(-0.5), Y(-0.15)], [X(-0.5), Y(-0.45)], [X(0), Y(-0.55)], [X(0.5), Y(-0.45)], [X(0.5), Y(-0.15)], [X(0.4), Y(-0.3)], [X(0), Y(-0.32)], [X(-0.4), Y(-0.3)]]), col: c }); merged(parts, 5); }
  if (hr.kind === "afro") shape(sc([[X(-0.45), Y(-0.28)], [X(0), Y(-0.34)], [X(0.45), Y(-0.28)], [X(0.5), Y(-0.5)], [X(0), Y(-0.62)], [X(-0.5), Y(-0.5)]]), c, { line: false });
  if (hr.kind === "fringe") for (const s of [-1, 1]) shape(sc([[X(s * 0.52), Y(-0.28)], [X(s * 0.46), Y(-0.38)], [X(s * 0.28), Y(-0.32)], [X(s * 0.36), Y(-0.1)], [X(s * 0.5), Y(-0.06)]]), c, { lw: 4 });
  void back;
};
const hatDraw = (d: DC, hat: DC["hat"], X: (a: number) => number, Y: (b: number) => number, hw: number, hh: number, back: boolean) => {
  if (!hat) return; const g = G, base = hat.col, sc = (p: P2[], n = 4) => cmC(p, n);
  switch (hat.kind) {
    case "hardhat": { const brimY = Y(-0.28), topY = Y(-0.5) - hh * 0.26;
      shape(sc([[X(-0.56), brimY], [X(-0.5), brimY - hh * 0.14], [X(-0.34), topY + hh * 0.06], [X(0), topY], [X(0.34), topY + hh * 0.06], [X(0.5), brimY - hh * 0.14], [X(0.56), brimY], [X(0), brimY + 4]], 5), base, {});
      shape(sc([[X(-0.08), topY + 2], [X(0.08), topY + 2], [X(0.09), brimY], [X(-0.09), brimY]], 3), shade(base, 0.93), { cel: false, lw: 4.4 });
      shape(sc([[X(-0.74), brimY - 2], [X(0.74), brimY - 2], [X(0.68), brimY + hh * 0.07], [X(-0.68), brimY + hh * 0.07]]), shade(base, 0.96), {});
      g.save(); g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.ellipse(X(-0.26), topY + hh * 0.2, hw * 0.07, hh * 0.035, -0.5, 0, 6.3); g.fill(); g.restore(); break; }
    case "bucket": { const brimT = Y(-0.36), topY = Y(-0.5) - hh * 0.22;
      shape(sc([[X(-0.52), brimT], [X(-0.46), topY + hh * 0.06], [X(0), topY - 4], [X(0.46), topY + hh * 0.06], [X(0.52), brimT], [X(0), brimT + 4]], 5), base, {});
      shape(rect(X(-0.5), brimT - hh * 0.07, X(0.5), brimT + 2), shade(base, 0.8), { cel: false, lw: 4.4 });
      shape(sc([[X(-0.58), brimT - 2], [X(0.58), brimT - 2], [X(0.93), brimT + hh * 0.1], [X(0.84), brimT + hh * 0.18], [X(0.4), brimT + hh * 0.14], [X(0), brimT + hh * 0.12], [X(-0.4), brimT + hh * 0.14], [X(-0.84), brimT + hh * 0.18], [X(-0.93), brimT + hh * 0.1]]), shade(base, 1.04), {});
      for (let i = -5; i <= 5; i++) stroke([[X(i * 0.09), brimT + hh * 0.05], [X(i * 0.09 + 0.03), brimT + hh * 0.07]], 2, shade(base, 0.6), 0.7); break; }
    case "boater": { const by = Y(-0.4), ty = Y(-0.4) - hh * 0.3;
      shape(rrect(X(-0.4), ty, X(0.4), by, 6), base, {});
      shape(rect(X(-0.4), by - hh * 0.09, X(0.4), by), hat.col2 ?? "#c8372d", { cel: false, lw: 4.4 });
      g.save(); path(g, rect(X(-0.4), ty, X(0.4), by)); g.clip(); for (let i = 0; i < 6; i++) stroke([[X(-0.4), ty + 6 + i * (hh * 0.034)], [X(0.4), ty + 6 + i * (hh * 0.034)]], 2, shade(base, 0.7), 0.5); g.restore();
      shape(ell(X(0), ty + 2, hw * 0.4, hh * 0.05, 26), shade(base, 1.06), { lw: 4.4 });
      shape(ell(X(0), by + 2, hw * 0.78, hh * 0.1, 32), shade(base, 0.97), { lw: 5 });
      g.save(); path(g, ell(X(0), by + 2, hw * 0.78, hh * 0.1, 32)); g.clip(); for (let i = -6; i <= 6; i++) stroke([[X(i * 0.12), by - 4], [X(i * 0.12 + 0.02), by + 14]], 1.8, shade(base, 0.7), 0.5); g.restore(); break; }
    case "beanie": { const cy = Y(-0.3), ty = Y(-0.5) - hh * 0.14;
      shape(sc([[X(-0.54), cy], [X(-0.5), ty + hh * 0.1], [X(-0.3), ty], [X(0), ty - hh * 0.04], [X(0.3), ty], [X(0.5), ty + hh * 0.1], [X(0.54), cy]], 5), base, {});
      shape(rrect(X(-0.57), cy - hh * 0.1, X(0.57), cy + hh * 0.03, 6), hat.col2 ?? shade(base, 0.9), { lw: 5 });
      for (let i = -6; i <= 6; i++) stroke([[X(i * 0.085), cy - hh * 0.09], [X(i * 0.085), cy + hh * 0.02]], 2, shade(base, 0.6), 0.6); break; }
    case "scarf": { const c2 = hat.col2 ?? "#fff"; const cy = Y(-0.24);
      const sp = sc([[X(-0.6), Y(0.3)], [X(-0.56), Y(-0.3)], [X(-0.4), Y(-0.55)], [X(0), Y(-0.64)], [X(0.4), Y(-0.55)], [X(0.56), Y(-0.3)], [X(0.6), Y(0.3)], [X(0.5), Y(0.12)], [X(0.38), Y(-0.1)], [X(0.2), Y(-0.24)], [X(0), Y(-0.27)], [X(-0.2), Y(-0.24)], [X(-0.38), Y(-0.1)], [X(-0.5), Y(0.12)]], 5);
      shape(sp, base, {}); g.save(); path(g, sp); g.clip(); if (hat.pat === "paisley") { for (let j = 0; j < 6; j++) for (let i = -3; i <= 3; i++) { const px = X(i * 0.2 + (j % 2) * 0.1), py = Y(-0.6 + j * 0.16), an = (i + j) % 2 ? 0.7 : -0.7; g.save(); g.translate(px, py); g.rotate(an); g.fillStyle = c2; g.beginPath(); g.moveTo(0, -10); g.bezierCurveTo(9, -8, 9, 8, 0, 11); g.bezierCurveTo(-5, 6, -3, -4, 0, -10); g.fill(); g.fillStyle = base; g.beginPath(); g.arc(0, 1, 2.6, 0, 6.3); g.fill(); g.restore(); } for (let k = 0; k < 14; k++) dotc(X(((k * 37) % 100) / 100 - 0.5), Y(-0.55 + ((k * 53) % 90) / 100), 2.4, mix(c2, base, 0.35)); } else for (let j = 0; j < 9; j++) for (let i = -6; i <= 6; i++) dotc(X(i * 0.1 + (j % 2) * 0.05), Y(-0.62 + j * 0.1), 4.6, c2); g.restore(); void cy;
      shape(cmC([[X(-0.5), Y(0.4)], [X(-0.6), Y(0.62)], [X(-0.4), Y(0.66)], [X(-0.34), Y(0.46)]], 3), base, { lw: 4.4 }); break; }
    case "flatcap": { const by = Y(-0.34);
      shape(sc([[X(-0.54), by], [X(-0.5), Y(-0.52)], [X(-0.1), Y(-0.66)], [X(0.4), Y(-0.6)], [X(0.56), Y(-0.44)], [X(0.54), by], [X(0), by + 6]], 5), base, {});
      shape(sc([[X(-0.5), by - 2], [X(0.54), by - 2], [X(0.7), by + hh * 0.08], [X(0.3), by + hh * 0.1], [X(-0.2), by + hh * 0.05]]), shade(base, 0.9), {});
      stroke([[X(-0.1), Y(-0.64)], [X(0.0), by - 2]], 3, shade(base, 0.6), 0.5); break; }
    case "ballcap": { const by = Y(-0.32);
      shape(sc([[X(-0.54), by], [X(-0.5), Y(-0.5)], [X(-0.2), Y(-0.64)], [X(0.2), Y(-0.64)], [X(0.5), Y(-0.5)], [X(0.54), by], [X(0), by + 6]], 5), base, {});
      shape(sc([[X(-0.4), by - 2], [X(0.4), by - 2], [X(0.5), by + hh * 0.1], [X(0), by + hh * 0.13], [X(-0.5), by + hh * 0.1]]), shade(base, 0.9), {});
      dotc(X(0), Y(-0.64), 5, shade(base, 0.7)); break; }
    case "sunhat": { const by = Y(-0.34);
      shape(sc([[X(-0.5), by], [X(-0.46), Y(-0.55)], [X(0), Y(-0.64)], [X(0.46), Y(-0.55)], [X(0.5), by], [X(0), by + 4]], 5), base, {});
      shape(rect(X(-0.5), by - hh * 0.08, X(0.5), by), hat.col2 ?? "#c8372d", { cel: false, lw: 4.4 });
      shape(ell(X(0), by + 4, hw * 0.92, hh * 0.12, 34), shade(base, 1.02), { lw: 5 }); shape(sc([[X(-0.5), by - 2], [X(-0.46), Y(-0.55)], [X(0), Y(-0.64)], [X(0.46), Y(-0.55)], [X(0.5), by - 2], [X(0), by + 2]], 5), base, { lw: 5 }); shape(rect(X(-0.5), by - hh * 0.08, X(0.5), by - 2), hat.col2 ?? "#c8372d", { cel: false, lw: 4.4 }); break; }
    case "headband": { const y = Y(-0.28); shape(sc([[X(-0.54), y - hh * 0.05], [X(0), y - hh * 0.09], [X(0.54), y - hh * 0.05], [X(0.54), y + hh * 0.04], [X(0), y], [X(-0.54), y + hh * 0.04]], 4), base, { cel: false, lw: 4.4 }); break; }
    case "beret": shape(sc([[X(-0.5), Y(-0.34)], [X(-0.58), Y(-0.55)], [X(0), Y(-0.7)], [X(0.6), Y(-0.55)], [X(0.5), Y(-0.34)]], 5), base, {}); break;
    case "visor": break;
  }
  void back;
};
