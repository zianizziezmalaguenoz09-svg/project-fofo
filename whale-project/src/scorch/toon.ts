// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build;
  tie?: string; collar?: string; stripe?: string; glasses?: boolean; bare?: boolean; legs?: string; trench?: boolean; trunks?: string;
  /** tie width multiplier (thin 0.55 .. wide 2.2) */
  tieW?: number;
  /** plaid overlay colour on the jacket / checked jacket second colour */
  plaid?: string; plaidStep?: number;
  /** chest / hip pockets (denim, field jacket, blazer) */
  pockets?: boolean;
  /** colour of the shirt showing in an open jacket (V opening) and a turtleneck colour under the chin */
  open?: string; turtle?: string;
  /** arm colour (shirt sleeves under a vest) and short sleeves (bare forearms) */
  sleeve?: string; shortSleeve?: boolean;
  /** reflective vest straps colour (vertical bands over the shoulders) */
  vest?: string;
  /** binoculars hanging on the chest */
  binos?: boolean;
  /** bell-bottom flares */
  flare?: boolean;
  /** ear flaps on a hunting cap */
  flaps?: boolean;
  /** long hair behind the head / afro / bun */
  long?: boolean; afro?: boolean; bun?: boolean;
  sideburns?: string; phones?: boolean; wrinkles?: boolean;
  /** polka dots on a headscarf / dress */
  dots?: string;
  /** dress hem pattern band */
  hem?: string;
  /** curly hair frizz 0..1, bow tie colour, short moustache, hat band colour, paisley scarf accent */
  frizz?: number; bow?: string; mshort?: boolean; hatBand?: string; paisley?: string;
  /** seen from behind: no face, no front details */
  back?: boolean; noButtons?: boolean;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** tapered limb: width w0 at the first point, w1 at the last, round caps */
  limb(pts: P2[], w0: number, w1: number, fill: string) {
    const g = this.g, n = pts.length, Lp: P2[] = [], Rp: P2[] = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const w = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
      Lp.push(this.P(pts[i][0] - ty * w, pts[i][1] + tx * w)); Rp.push(this.P(pts[i][0] + ty * w, pts[i][1] - tx * w));
    }
    g.fillStyle = fill; g.beginPath(); Lp.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); for (let i = n - 1; i >= 0; i--) g.lineTo(Rp[i][0], Rp[i][1]); g.closePath(); g.fill();
    for (const [i, w] of [[0, w0], [n - 1, w1]] as const) { const c = this.P(pts[i][0], pts[i][1]); g.beginPath(); g.arc(c[0], c[1], w / 2, 0, Math.PI * 2); g.fill(); }
  }
  /** subtle warm rim light just inside the contour on the side facing the light (light = canvas angle the light comes FROM) */
  rim(pts: P2[], light: number, w: number, a = 0.5, col = "255,238,205") {
    const g = this.g, n = pts.length, lx = Math.cos(light), ly = Math.sin(light);
    const inside: P2[] = []; let ok: boolean[] = [];
    let cx = 0, cy = 0; for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    pts.forEach((q, i) => {
      const A = pts[(i + n - 1) % n], B = pts[(i + 1) % n];
      let nx = B[1] - A[1], ny = A[0] - B[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const d = nx * lx + ny * ly;
      inside.push([q[0] - nx * w * 1.9, q[1] - ny * w * 1.9]); ok.push(d > 0.5);
    });
    g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = w;
    let on = false; g.beginPath();
    for (let i = 0; i < n; i++) {
      if (!ok[i]) { on = false; continue; }
      const q = this.P(inside[i][0], inside[i][1]);
      if (!on) { g.moveTo(q[0], q[1]); on = true; } else g.lineTo(q[0], q[1]);
    }
    g.stroke(); g.restore();
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick"
  | "confident" | "skeptical" | "smug" | "proud" | "sad" | "gag" | "scream" | "awe" | "wince";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "scream" | "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; brow2?: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  confident: { eye: ["lid", "lid"], brow: [-1, -3], mouth: "smileWide" },
  skeptical: { eye: ["lid", "lid"], brow: [-1, -5], brow2: [4, 3], mouth: "frown" },
  smug: { eye: ["slit", "slit"], brow: [0, -3], mouth: "smirk" },
  proud: { eye: ["happy", "happy"], brow: [-2, -3], mouth: "smile" },
  sad: { eye: ["small", "small"], brow: [-5, 3], mouth: "frown" },
  gag: { eye: ["squeeze", "squeeze"], brow: [-4, 3], mouth: "wave" },
  scream: { eye: ["shock", "shock"], brow: [-8, -7], mouth: "scream" },
  awe: { eye: ["dot", "dot"], brow: [-6, -4], mouth: "o" },
  wince: { eye: ["squeeze", "squeeze"], brow: [-4, 2], mouth: "teeth" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

let LY = 0; // vertical gaze for the current face (-1 up .. 1 down)
const EXTRA = { glasses: false, shades: false, wrinkles: false, sideburns: "" as string, sick: 0, mshort: false };
const BLUSH = new Set<Expr>(["grin", "laugh", "relief", "relief_open", "smile", "smile_closed", "confident", "proud", "lick"]);
const eye = (p: Pen, kind: EyeK, x: number, ey0: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 3 * u, lw = 3.8 * u, ey = ey0 + (kind === "dot" || kind === "small" || kind === "shock" ? LY * 3.5 * u : 0);
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); p.dot(lx - 1.3 * u, ey - 1.9 * u, 1.3 * u, "#fff"); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); p.dot(lx - 1 * u, ey - 1.5 * u, 1.1 * u, "#fff"); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); p.dot(lx - 2 * u, ey + 1.6 * u, 1.2 * u, "#fff"); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3.4 * u); p.dot(lx - side * 1.5 * u - 1.2 * u, ey + 0.2 * u, 1.2 * u, "#fff");
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "scream": {
      p.ell(mx, my + 5 * u, 15 * u * k, 19 * u, MOUTH, 3.4 * u);
      p.clip(ellPts(mx, my + 5 * u, 15 * u * k, 19 * u), () => { p.ell(mx, my - 11 * u, 13 * u * k, 5 * u, WHITE, 0); p.ell(mx, my + 20 * u, 9 * u * k, 8 * u, TONGUE, 0); });
      p.ell(mx, my + 5 * u, 15 * u * k, 19 * u, null, 3.4 * u);
      break;
    }
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = side < 0 && F.brow2 ? F.brow2 : F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  if (EXTRA.sideburns) for (const s of [-1, 1]) taper(p, [cx + s * 40 * u, cy - 16 * u], [cx + s * 37 * u, cy + 30 * u], 13 * u, 6 * u, EXTRA.sideburns);
  if (EXTRA.wrinkles) {
    const wc = mix(skin, INK, 0.5);
    for (const k of [0, 1]) p.arc(cx + 4 * u * facing, cy - (36 + 7 * k) * u, (24 - 4 * k) * u, 5 * u, 205, 335, 1.7 * u, wc);
    for (const s of [-1, 1]) { p.stroke([[fx + s * 34 * u, ey + 4 * u], [fx + s * 41 * u, ey + 9 * u]], 1.6 * u, wc); p.stroke([[fx + s * 12 * u, cy + 12 * u], [fx + s * 18 * u, cy + 24 * u]], 1.6 * u, wc); }
  }
  if (EXTRA.shades) {
    p.poly([[fx - 27 * u, ey - 8 * u], [fx + 27 * u, ey - 8 * u], [fx + 25 * u, ey + 10 * u], [fx + 3 * u, ey + 12 * u], [fx, ey + 6 * u], [fx - 3 * u, ey + 12 * u], [fx - 25 * u, ey + 10 * u]], "#17171d", 3 * u);
    p.stroke([[fx - 20 * u, ey - 4 * u], [fx - 10 * u, ey - 4 * u]], 2.4 * u, "#6d7480");
    p.stroke([[fx + 8 * u, ey - 4 * u], [fx + 18 * u, ey - 4 * u]], 2.4 * u, "#6d7480");
  } else if (EXTRA.glasses) {
    for (const side of [-1, 1]) p.ell(fx + side * ex, ey, 11.5 * u, 11.5 * u, null, 3 * u);
    p.stroke([[fx - ex + 11 * u, ey - 2 * u], [fx + ex - 11 * u, ey - 2 * u]], 2.6 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  if (BLUSH.has(expr)) for (const side of [-1, 1]) p.ell(fx + side * (ex + 6 * u), cy + 11 * u, 6.5 * u, 3.8 * u, "rgba(236,110,104,0.32)", 0);
  mouth(p, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (EXTRA.mshort ? 9.5 : stout ? 19 : 15) * u, cy + (EXTRA.mshort ? 14 : stout ? 10.5 : 15) * u], EXTRA.mshort ? 3.8 * u : stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
  if (expr === "sad") for (const s of [-1, 1]) p.ell(fx + s * ex + s * 2 * u, ey + 16 * u, 3.2 * u, 5.5 * u, "#9fd4ff", 1.6 * u);
  if (expr === "gag") p.ell(cx + 42 * u, cy + 26 * u, 3 * u, 5 * u, "#b5e07a", 1.6 * u);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + (EXTRA.mshort ? 33 : 25) * u, hy + (EXTRA.mshort ? 15 : stout ? 11.5 : 16) * u], EXTRA.mshort ? 3.8 * u : stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.afro) {
    const ab = blobPts(cx, hc - 0.12 * H.b, { ...H, a: H.a * 1.42, b: H.b * 1.3, asym: 0, egg: 0, nTop: 2, nBot: 2.4, noise: 0.03, seed: H.seed + 5 });
    p.shadedFill(ab, o.hair!, mul(o.hair!, SH_FELT), light, H.a * 1.4);
    p.inkRing(ab, ow * 0.85, thick);
    return;
  }
  if (o.long) {
    const lb = blobPts(cx - (side ? 14 : 0), hc + 0.1 * H.b, { ...H, a: H.a * 1.16, b: H.b * 1.22, asym: 0, egg: 0.1, nTop: 2, nBot: 2.6, seed: H.seed + 6 });
    p.shadedFill(lb, o.hair!, mul(o.hair!, SH_FELT), light, H.a * 1.2);
    p.inkRing(lb, ow * 0.85, thick);
    return;
  }
  if (o.bun) {
    p.ell(cx, hc - 1.12 * H.b, 0.3 * H.a, 0.3 * H.a, o.hair!, ow * 0.8);
    return;
  }
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" || o.hat === "hair" || o.hat === "hardhat" || o.hat === "flatcap" || o.hat === "scarf" || o.hat === "beanie" || o.hat === "bucket") {
    const cut = crown + (o.hat === "beanie" ? 0.38 : o.hat === "bucket" ? 0.34 : o.hat === "cap" ? 0.3 : o.hat === "flatcap" ? 0.27 : o.hat === "hardhat" ? 0.4 : o.hat === "scarf" ? 0.4 : 0.42) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" || o.hat === "hardhat" || o.hat === "flatcap" || o.hat === "scarf" || o.hat === "beanie" || o.hat === "bucket" ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    if (o.hat === "scarf" && o.paisley) p.clip(arc, () => { for (let i = 0; i < 11; i++) { const px = cx + (rnd(seed, 40 + i) - 0.5) * 2 * H.a, py = crown + (0.04 + rnd(seed, 60 + i) * 0.34) * HH, rot = (i % 2 ? 35 : -35); p.ell(px, py, 4.4 * u, 7 * u, o.paisley!, 0, 0, 360, rot); p.dot(px, py + u, 1.7 * u, col); } });
    if (o.hat === "scarf" && o.dots) p.clip(arc, () => { for (let i = 0; i < 14; i++) p.dot(cx + (rnd(seed, 40 + i) - 0.5) * 2 * H.a, crown + rnd(seed, 60 + i) * 0.6 * HH, 4.5 * u, o.dots); });
    p.poly(arc, null, ow);
    if (o.hat === "flatcap") { // puffy flat crown overhanging the band
      p.ell(cx - 6 * u, cut - 7 * u, 60 * u, 15 * u, col, ow * 0.9, 0, 360, (a * 180) / Math.PI);
      p.dot(cx - 6 * u, cut - 12 * u, 3.2 * u, shade(col, 0.7));
    }
    if (o.hat === "scarf") { // knot + tails under the chin side
      const kx = cx + (facing || 1) * -38 * u, ky = hc + H.b * 0.78;
      p.ell(kx, ky, 11 * u, 9 * u, col, ow * 0.7);
      p.poly([[kx, ky + 4 * u], [kx - 10 * u, ky + 26 * u], [kx + 2 * u, ky + 20 * u]], col, 2.4 * u);
      p.poly([[kx, ky + 4 * u], [kx + 12 * u, ky + 24 * u], [kx + 1 * u, ky + 18 * u]], shade(col, 0.85), 2.4 * u);
    }
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "beanie") {
      const deg = (a * 180) / Math.PI, [px, py] = R([[cx, cut + 1 * u]])[0], band = o.hatBand ?? shade(col, 0.88);
      p.ell(px, py, H.a * 1.03, 0.075 * HH, band, ow, 0, 180, deg);
      for (let i = -4; i <= 4; i++) { const [rx, ry] = R([[cx + i * 0.2 * H.a, cut + 0.035 * HH]])[0]; p.stroke([[rx, ry - 0.03 * HH], [rx, ry + 0.035 * HH]], 1.5 * u, shade(band, 0.72)); }
      const [tx, ty] = R([[cx + 3 * u, crown - 0.05 * HH]])[0];
      p.ell(tx, ty, 10 * u, 9 * u, mix(col, "#ffffff", 0.22), ow * 0.7);
    }
    if (o.hat === "bucket") {
      const deg = (a * 180) / Math.PI, [px, py] = R([[cx, cut + 1 * u]])[0];
      p.clip(arc, () => p.band(R([[cx - H.a * 1.2, cut - 0.065 * HH], [cx + H.a * 1.2, cut - 0.065 * HH]]), o.hatBand ?? shade(col, 0.8), 0.06 * HH, 0));
      p.ell(px, py + 2 * u, 76 * u, 0.1 * HH, shade(col, 0.9), ow, 0, 180, deg);
      p.stroke(R([[cx - 62 * u, cut + 0.06 * HH], [cx + 62 * u, cut + 0.06 * HH]]), 1.4 * u, shade(col, 0.7));
    }
    if (o.hat === "hardhat") {
      const deg = (a * 180) / Math.PI, [px, py] = R([[cx, cut + 1 * u]])[0];
      p.ell(px, py, 66 * u, 0.075 * HH, shade(col, 0.86), ow, 0, 180, deg);
      p.stroke(R([[cx, cut - 22 * u], [cx, cut - 0.2 * HH]]), 3.5 * u, shade(col, 0.8));
    }
    if (o.hat === "cap" && o.flaps) for (const sd of [-1, 1]) {
      const [fx0, fy0] = R([[cx + sd * 0.96 * H.a, hc - 0.05 * H.b]])[0];
      p.poly([[fx0 - sd * 8 * u, fy0 - 16 * u], [fx0 + sd * 12 * u, fy0 - 6 * u], [fx0 + sd * 8 * u, fy0 + 34 * u], [fx0 - sd * 10 * u, fy0 + 30 * u]], shade(col, 0.82), 2.6 * u);
    }
    if (o.hat === "cap" || o.hat === "flatcap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "boater") {
    const yb = crown + 0.31 * HH, ht = 0.3 * HH, wb = 0.3 * W, col = o.cap!;
    const body = R([...sag(yb, wb).reverse(), [cx - wb * 0.97, yb - ht], [cx + wb * 0.97, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wb, 0.4);
    p.clip(body, () => p.band(R([[cx - wb - 4 * u, yb - 0.09 * HH], [cx + wb + 4 * u, yb - 0.09 * HH]]), o.hatBand ?? "#c8372d", 0.085 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.52 * W, 0.075 * HH, shade(col, 0.9), ow, 0, 360, (a * 180) / Math.PI);
    p.clip(ellPts(bx, by, 0.5 * W, 0.07 * HH, 0, 360, (a * 180) / Math.PI), () => { for (let i = -6; i <= 6; i++) p.stroke([[bx + i * 0.075 * W, by - 0.07 * HH], [bx + i * 0.075 * W + 3 * u, by + 0.07 * HH]], 1.1 * u, shade(col, 0.72)); });
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type HoldKind = "phone" | "thumbs" | "tie" | "point" | "clipboard" | "binos" | "binos2" | "duckcall" | "mic" | "keys" | "shovel" | "dynamite"
  | "crate" | "crate2" | "selfie" | "cross" | "umbrella" | "facepalm" | "pinch" | "cheeks" | "fist" | "wave" | "hip" | "pointUp" | "shield";
/** t = prop animation (umbrella open 0..1, shovel carry 0..1, keys swing, ...); r = how far the arm has been raised from hanging
 *  (0 hanging .. 1 in position, values above 1 overshoot) */
export type Hold = { k: HoldKind; t?: number; r?: number };
/** hands that must be drawn over the face */
const OVER_HEAD = new Set<HoldKind>(["binos", "binos2", "duckcall", "facepalm", "pinch", "cheeks", "shield"]);
export type Prop = null | "icecream" | "shako" | ["hammer", number];

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall"; look?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number; hold?: Hold; holdL?: Hold; lookY?: number; shades?: boolean; frizz?: number;
  /** run-panic: arms flail overhead, 0..1 phase */
  flail?: number;
  /** 0..1 blubber bits stuck on shirt + hat + face */
  blubber?: number;
  /** 0..1 green-ish sick tint */
  sick?: number;
  /** head slides sideways (design units / u), used by the head shake */
  headDx?: number;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
};

/** small rounded shoe from heel (a) to toe (b), fatter at the heel, with a toe-cap highlight */
const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  const pts: P2[] = [a, [a[0] + dx * 0.5, a[1] + dy * 0.5], b];
  col = col === INK ? INK : mix(col, INK, 0.4);
  p.limb(pts, w * 1.95 + 3.6, w * 1.6 + 3.6, INK);
  p.limb(pts, w * 1.95, w * 1.6, col);
  if (col !== INK) { p.stroke([[a[0] + ux * l * 0.2 + uy * w * 0.2, a[1] + uy * l * 0.2 - ux * w * 0.2 - w * 0.38], [b[0] - ux * w * 0.3, b[1] - uy * w * 0.3 - w * 0.34]], Math.max(1.4, w * 0.16), mix(col, "#ffffff", 0.4)); }
  p.stroke([[a[0] - ux * w * 0.4, a[1] + w * 0.78], [b[0], b[1] + w * 0.6]], Math.max(1.4, w * 0.14), mix(col, INK, 0.6));
};
/** small round mitt hand with a thumb nub */
const MITT = "#3a3038";
const mitt = (p: Pen, x: number, y: number, u: number, _skin: string, side = 1) => {
  p.ell(x, y, 6 * u, 6.8 * u, MITT, 2.1 * u);
  p.ell(x - side * 4.9 * u, y - 1.2 * u, 2.6 * u, 3.7 * u, MITT, 1.7 * u, 0, 360, side * 22);
  p.ell(x, y, 6 * u, 6.8 * u, MITT, 0);
  p.ell(x - side * 1.5 * u, y - 2.4 * u, 2.4 * u, 1.5 * u, "rgba(255,255,255,0.28)", 0);
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = opts.sick ? mix(o.skin ?? SKIN, "#a8cf7c", opts.sick * 0.7) : o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, headFill = mix(skin, "#ffffff", 0.6);
  const legCol = o.legs ?? mix(o.pants, INK, 0.55), armCol = o.bare ? mix(skin, INK, 0.3) : o.sleeve ? mix(o.sleeve, INK, 0.45) : mix(o.jacket, INK, 0.5), footCol = o.boots;
  const skinArm = mix(skin, INK, 0.22);
  const legW = 5.8 * u, footW = 7.5 * u;
  LY = opts.lookY ?? 0; EXTRA.shades = !!opts.shades; EXTRA.glasses = !!o.glasses; EXTRA.wrinkles = !!o.wrinkles; EXTRA.sideburns = o.sideburns ?? ""; EXTRA.sick = opts.sick ?? 0; EXTRA.mshort = !!o.mshort;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.limb(curve(h, k, f), legW * 1.2, legW * 0.88, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.limb(curve([hx, hipY], k, [fx, fy]), legW * 1.22, legW * 0.86, legCol);
      if (o.flare) { const y0 = fy - 0.42 * (fy - hipY); p.poly([[(hx * 0.4 + fx * 0.6) - 6.5 * u, y0], [(hx * 0.4 + fx * 0.6) + 6.5 * u, y0], [fx + 22 * u, fy + 2 * u], [fx - 22 * u, fy + 2 * u]], shade(o.pants, 0.95), 2.4 * u); }
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "fall";
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean; hold?: Hold; side?: number; over?: boolean };
  const arms: Arm[] = [];
  if (mode === "sit") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    const hR = opts.hold, hL = opts.holdL;
    const holdArm = (h: Hold, side: number): [P2, P2, P2] => {
      const S = sh(side), a = T.a;
      const E: P2 = [tcx + side * (1.12 * a + 8 * u), S[1] + 0.4 * HH];
      const HP: Record<HoldKind, P2> = {
        phone: [tcx + side * 0.62 * a, S[1] - 0.48 * HH],
        thumbs: [tcx + side * (1.1 * a + 24 * u), S[1] - 0.3 * HH], tie: [tcx + side * 0.12 * a, S[1] + 0.02 * HH],
        point: [tcx + side * (1.15 * a + 30 * u), S[1] - 0.78 * HH],
        pointUp: [tcx + side * (1.0 * a + 16 * u), S[1] - 1.0 * HH],
        fist: [tcx + side * (1.1 * a + 26 * u), S[1] - 0.62 * HH],
        wave: [tcx + side * (1.15 * a + 38 * u), S[1] - 0.72 * HH],
        hip: [tcx + side * (0.98 * a), torsoBot - 0.14 * HH],
        clipboard: [tcx + side * (0.98 * a + 10 * u), S[1] + 0.44 * HH],
        binos: [300, hc + 0.02 * HH], binos2: [300 - side * 0.46 * H.a, hc + 0.16 * HH],
        duckcall: [300 + side * 20 * u, hc + 0.34 * HH],
        mic: [tcx + side * 0.55 * a, S[1] + 0.4 * HH],
        keys: [tcx + side * (1.1 * a + 24 * u), S[1] - 0.1 * HH],
        shovel: [tcx + side * (1.12 * a + 18 * u), S[1] + 0.62 * HH],
        dynamite: [tcx + side * (1.12 * a + 24 * u), S[1] - 0.66 * HH],
        selfie: [tcx + side * (1.2 * a + 46 * u), S[1] - 0.96 * HH],
        cross: [tcx - side * 0.5 * a, S[1] + 0.4 * HH],
        crate: [tcx + side * 0.3 * a, S[1] + 0.42 * HH], crate2: [tcx + side * 0.3 * a, S[1] + 0.42 * HH],
        umbrella: [tcx + side * (1.1 * a + 10 * u), S[1] - 0.2 * HH],
        facepalm: [300 + side * 6 * u, hc + 0.02 * HH], pinch: [300 + side * 6 * u, hc + 0.2 * HH],
        cheeks: [300 + side * 0.96 * H.a, hc + 0.26 * HH], shield: [300 + side * 0.42 * H.a, hc - 0.12 * HH],
      };
      const Hd0 = HP[h.k];
      const raise = h.k !== "tie" && h.k !== "cross" && h.k !== "clipboard" && h.k !== "shovel" && h.k !== "mic" && h.k !== "hip";
      const bent: P2 = [tcx + side * (1.15 * a + 6 * u), S[1] + 0.38 * HH];
      let E2: P2 = h.k === "hip" ? [tcx + side * (1.3 * a + 12 * u), (S[1] + Hd0[1]) / 2] : h.k === "cross" ? [tcx + side * (1.0 * a), S[1] + 0.55 * HH] : OVER_HEAD.has(h.k) ? [tcx + side * (1.25 * a + 12 * u), (S[1] + Hd0[1]) / 2 + 0.05 * HH]
        : raise ? [tcx + side * (1.2 * a + 14 * u), (S[1] + Hd0[1]) / 2 + 0.12 * HH] : h.k === "tie" ? bent : [(E[0] + Hd0[0]) / 2 + side * 4 * u, (S[1] + Hd0[1]) / 2 + 0.1 * HH];
      let Hd = Hd0;
      if (h.r !== undefined && h.r !== 1) { const hg = hang(side, 0); E2 = lerp2(hg[1], E2, h.r); Hd = lerp2(hg[2], Hd0, h.r); }
      return [S, E2, Hd];
    };
    if (opts.flail !== undefined) {
      for (const side of [-1, 1]) {
        const w = Math.sin(two * (opts.flail + (side > 0 ? 0 : 0.5))), w2 = Math.cos(two * (opts.flail + (side > 0 ? 0 : 0.5)));
        const S = sh(side);
        arms.push({ pts: [S, [tcx + side * (1.25 * T.a + 16 * u + 6 * u * w), S[1] - 0.3 * HH - 0.05 * HH * w2], [tcx + side * (1.12 * T.a + 22 * u + 30 * u * w), S[1] - 0.74 * HH - 0.2 * HH * w2]], front: false });
      }
    }
    else if (hL) arms.push({ pts: holdArm(hL, -1), front: true, hold: hL, side: -1, over: OVER_HEAD.has(hL.k) });
    else arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (opts.flail !== undefined) { /* both arms placed above */ }
    else if (hR) arms.push({ pts: holdArm(hR, 1), front: true, hold: hR, side: 1, over: OVER_HEAD.has(hR.k) });
    else if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const drawArm = (a: Arm) => {
    const cv = curve(a.pts[0], a.pts[1], a.pts[2]);
    if (o.shortSleeve) { // shirt sleeve to the elbow-ish, bare forearm below
      p.limb(cv, 6.2 * u, 4.5 * u, skinArm);
      p.limb(cv.slice(0, 5), 7.2 * u, 6.0 * u, o.jacket);
    } else p.limb(cv, 6.5 * u, 4.6 * u, armCol);
    mitt(p, a.pts[2][0], a.pts[2][1], u, skin, a.side ?? (a.pts[2][0] < 300 ? -1 : 1));
  };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    if (o.dots) p.clip(dp, () => { for (let i = 0; i < 16; i++) p.dot(300 + (rnd(seed, 90 + i) - 0.5) * 1.6 * W, sole - 0.35 * HH - 2 * D.b + rnd(seed, 110 + i) * 2 * D.b, 5.5 * u, o.dots); });
    if (o.hem) p.clip(dp, () => p.band([[300 - W, sole - 0.5 * HH], [300 + W, sole - 0.5 * HH]], o.hem!, 0.1 * HH, 0));
    p.inkRing(dp, ow, thick); p.rim(dp, light, 2.3 * u);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.stripe) for (const yy of [0.34, 0.74]) p.band([[tcx - 1.3 * T.a, chin + yy * (torsoBot - chin)], [tcx + 1.3 * T.a, chin + yy * (torsoBot - chin)]], o.stripe, 0.1 * HH, 1.2 * u);
      if (o.plaid) {
        const st = (o.plaidStep ?? 0.42) * T.a, pw = 6.5 * u;
        for (let x = tcx - 1.3 * T.a; x < tcx + 1.4 * T.a; x += st) p.band([[x, chin - 0.1 * HH], [x, torsoBot + 0.05 * HH]], o.plaid, pw, 0);
        for (let y = chin + 0.06 * HH; y < torsoBot; y += st * 0.85) p.band([[tcx - 1.3 * T.a, y], [tcx + 1.3 * T.a, y]], o.plaid, pw, 0);
      }
      if (o.open) p.poly([[tcx - 0.36 * T.a, chin - 0.06 * HH], [tcx + 0.36 * T.a, chin - 0.06 * HH], [tcx + 0.16 * T.a, torsoBot + 0.1 * HH], [tcx - 0.16 * T.a, torsoBot + 0.1 * HH]], o.open, 2.2 * u);
      if (o.vest) for (const s of [-1, 1]) p.band([[tcx + s * 0.46 * T.a, chin - 0.04 * HH], [tcx + s * 0.4 * T.a, torsoBot + 0.04 * HH]], o.vest, 9 * u, 1.3 * u);
      if (o.pockets) for (const s of [-1, 1]) {
        p.poly([[tcx + s * 0.34 * T.a - 11 * u, chin + 0.34 * HH], [tcx + s * 0.34 * T.a + 11 * u, chin + 0.34 * HH], [tcx + s * 0.34 * T.a + 11 * u, chin + 0.5 * HH], [tcx + s * 0.34 * T.a - 11 * u, chin + 0.5 * HH]], shade(o.jacket, 0.9), 1.8 * u);
        p.stroke([[tcx + s * 0.34 * T.a - 11 * u, chin + 0.39 * HH], [tcx + s * 0.34 * T.a + 11 * u, chin + 0.39 * HH]], 1.6 * u);
        p.poly([[tcx + s * 0.58 * T.a - 12 * u, torsoBot - 0.34 * HH], [tcx + s * 0.58 * T.a + 12 * u, torsoBot - 0.34 * HH], [tcx + s * 0.58 * T.a + 12 * u, torsoBot - 0.18 * HH], [tcx + s * 0.58 * T.a - 12 * u, torsoBot - 0.18 * HH]], shade(o.jacket, 0.9), 1.8 * u);
      }
      if (o.collar) {
        const cw = (o.collar && o.tieW && o.tieW > 1.5) ? 0.52 : 0.42; // wide 70s collars
        p.poly([[tcx - cw * T.a, chin - 0.04 * HH], [tcx - 0.06 * T.a, chin + 0.06 * HH], [tcx - 0.2 * T.a, chin + 0.44 * HH]], o.collar, 2 * u);
        p.poly([[tcx + cw * T.a, chin - 0.04 * HH], [tcx + 0.06 * T.a, chin + 0.06 * HH], [tcx + 0.2 * T.a, chin + 0.44 * HH]], o.collar, 2 * u);
        p.poly([[tcx - 0.4 * T.a, chin - 0.04 * HH], [tcx + 0.4 * T.a, chin - 0.04 * HH], [tcx, chin + 0.2 * HH]], shade(o.collar, 0.9), 0);
      }
      if (o.bow) {
        const by = chin + 0.13 * HH, bw = 11 * u;
        p.poly([[tcx, by], [tcx - bw * 1.8, by - bw * 0.95], [tcx - bw * 1.8, by + bw * 0.95]], o.bow, 1.9 * u);
        p.poly([[tcx, by], [tcx + bw * 1.8, by - bw * 0.95], [tcx + bw * 1.8, by + bw * 0.95]], shade(o.bow, 0.82), 1.9 * u);
        p.ell(tcx, by, bw * 0.55, bw * 0.72, o.bow, 1.9 * u);
      }
      if (o.tie) {
        const tw = o.tieW ?? 1;
        p.poly([[tcx - 5 * u * tw, chin + 0.1 * HH], [tcx + 5 * u * tw, chin + 0.1 * HH], [tcx + 8 * u * tw, chin + 0.52 * HH], [tcx, chin + 0.62 * HH], [tcx - 8 * u * tw, chin + 0.52 * HH]], o.tie, 2 * u);
        p.poly([[tcx - 6 * u * tw, chin + 0.08 * HH], [tcx + 6 * u * tw, chin + 0.08 * HH], [tcx + 4 * u * tw, chin + 0.17 * HH], [tcx - 4 * u * tw, chin + 0.17 * HH]], shade(o.tie, 0.8), 1.6 * u);
      }
      if (o.binos) {
        for (const s of [-1, 1]) p.stroke([[tcx + s * 0.62 * T.a, chin - 0.02 * HH], [tcx + s * 0.1 * T.a, chin + 0.56 * HH]], 2.6 * u, "#2b2724");
        for (const s of [-1, 1]) p.poly([[tcx + s * 14 * u - 10 * u, chin + 0.52 * HH], [tcx + s * 14 * u + 10 * u, chin + 0.52 * HH], [tcx + s * 14 * u + 10 * u, chin + 0.78 * HH], [tcx + s * 14 * u - 10 * u, chin + 0.78 * HH]], "#2b2f36", 2 * u);
        p.stroke([[tcx - 4 * u, chin + 0.56 * HH], [tcx + 4 * u, chin + 0.56 * HH]], 3 * u, "#7a7f88");
      }
      if (o.trunks) p.band([[tcx - 1.3 * T.a, torsoBot - 0.1 * HH], [tcx + 1.3 * T.a, torsoBot - 0.1 * HH]], o.trunks, 0.3 * HH, 0);
      if (o.trench) for (const s of [-1, 1]) p.stroke([[tcx + s * 0.1 * T.a, chin + 0.02 * HH], [tcx + s * 0.6 * T.a, chin + 0.5 * HH]], 3 * u, shade(o.jacket, 0.72));
      if (o.bare || o.noButtons) { /* no buttons */ } else
      for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        if (o.tie && Math.abs(tcx + 2 * u * facing - tcx) < 1 && y < chin + 0.65 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick); p.rim(tp, light, 2.3 * u);
    if (o.turtle) { p.ell(tcx, chin + 0.04 * HH, 0.33 * T.a, 0.1 * HH, o.turtle, 2.4 * u); p.ell(tcx, chin + 0.02 * HH, 0.2 * T.a, 0.05 * HH, shade(o.turtle, 0.84), 0); }
  }
  if (opts.blubber) {
    const nb = Math.round(opts.blubber * 13);
    p.clip(tp, () => { for (let i = 0; i < nb; i++) blub(p, tcx + (rnd(seed, 200 + i) - 0.5) * 1.5 * T.a, chin + 0.1 * HH + rnd(seed, 230 + i) * (torsoBot - chin - 0.2 * HH), (9 + 13 * rnd(seed, 260 + i)) * u, seed + i, u); });
  }
  // in front of the body: hands holding props
  for (const a of arms) if (a.front && !a.over) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (a.hold) drawHold(p, a.hold, a.side!, hx, hy, u, HH, skin, { hc, ha: H.a, crown, tcx });
    else if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]), hdx = (opts.headDx ?? 0) * u;
  p.rot = Ah || hdx ? [rad(Ah), 300, chin, cpx - 300 + hdx, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, headFill, mul(headFill, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick); p.rim(hp, light, 2.1 * u, 0.55);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  const frz = opts.frizz ?? o.frizz;
  if (frz) for (let i = 0; i < 11; i++) {
    const a0 = rad(-160 + i * 14 + 5 * Math.sin(i * 3.1 + seed)), r0 = H.b * 1.0, k = frz, col = o.hair ?? "#5a3b25";
    const bx = 300 + Math.cos(a0) * H.a * 0.9, by = hc + Math.sin(a0) * r0 * 0.95, L = (26 + 22 * (i % 3)) * u * k;
    p.stroke([[bx, by], [bx + Math.cos(a0 + 0.5 * Math.sin(i)) * L * 0.5, by + Math.sin(a0) * L * 0.5], [bx + Math.cos(a0 - 0.4) * L, by + Math.sin(a0) * L]], 3.4 * u, col);
  }
  if (opts.blubber && o.hat) {
    const nb = Math.round(opts.blubber * 5);
    for (let i = 0; i < nb; i++) blub(p, 300 + (rnd(seed, 300 + i) - 0.5) * 1.3 * H.a, crown + (0.02 + 0.3 * rnd(seed, 320 + i)) * HH, (7 + 8 * rnd(seed, 340 + i)) * u, seed + 40 + i, u);
  }
  if (o.phones) { // headphones: band over the crown, padded cups on the ears
    const band = "#2a2a30";
    p.arc(300, hc - 0.02 * HH, H.a * 1.04, H.b * 1.12, 188, 352, 6.5 * u, band);
    for (const s of [-1, 1]) { p.ell(300 + s * H.a * 1.03, hc + 0.06 * HH, 12 * u, 19 * u, band, 2.4 * u); p.ell(300 + s * H.a * 1.0, hc + 0.06 * HH, 6.5 * u, 12 * u, "#5a5f6a", 0); }
  }
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap" && o.hat !== "hardhat" && o.hat !== "flatcap" && o.hat !== "scarf";
  if (!o.back) faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
  else for (const sd of [-1, 1]) p.ell(300 + sd * H.a * 0.97, hc + 0.1 * HH, 6 * u, 11 * u, skin, 2.6 * u);
  if (opts.blubber) for (let i = 0; i < Math.round(opts.blubber * 2); i++) blub(p, 300 + (i ? 1 : -1) * 34 * u, hc + (10 + 20 * i) * u, 6.5 * u, seed + 70 + i, u);
  // hands that cover / hold at the face are drawn over it
  const armRot = A ? [rad(A), 300, hipY] : null;
  p.rot = armRot;
  for (const a of arms) if (a.over) { drawArm(a); const [hx, hy] = a.pts[2]; drawHold(p, a.hold!, a.side!, hx, hy, u, HH, skin, { hc, ha: H.a, crown, tcx }); }
  p.rot = null;
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
  /** cartoon panic run: long stride, deep lean, wild arm swing, big knees */
  run?: boolean; sick?: number; blubber?: number;
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = opts.run ? 2.3 : 1, pose = 0, stride = opts.run ? 1.55 : 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = opts.sick ? mix(o.skin ?? SKIN, "#a8cf7c", opts.sick * 0.7) : o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u, headFill = mix(skin, "#ffffff", 0.6);
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const ss = (x: number) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    // foot pitch (+ toe down): heel strike (-17 deg) at contact, flat through mid-stance, heel rises 0.78..1 (toe-off, +34 deg),
    // swing carries the toe-down pitch forward and brings the toe up again for the next heel strike
    const pitchOf = (L: { stance: boolean; s: number }) => L.stance ? (L.s < 0.16 ? -rad(17) * (1 - L.s / 0.16) : L.s > 0.78 ? rad(34) * ss((L.s - 0.78) / 0.22) : 0) : rad(34 - 51 * ss(L.s / 0.85));
    const toe = 13 * u, raise = (L: { stance: boolean; s: number }) => (L.stance ? Math.max(0, toe * Math.sin(pitchOf(L))) * 0.95 : 0);
    // knee flexion on loading (hip dips a little after contact), straight leg and highest hip at passing
    const flex = stance.s < 0.5 ? Math.sin(Math.PI * Math.min(1, stance.s * 2.2)) * 0.045 : 0;
    const Leff = legLen * (1 - flex);
    hipY = ankY - raise(stance) - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h - raise(L)], pitch: pitchOf(L), near });
    lean = (opts.run ? 12 : 4) + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.limb(curve(hp0, knee, L.ank), 7.0 * u, 5.0 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(10 + 38 * clamp(ang / rad(30), 0, 1.3));
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { const am = opts.run ? 2.6 : 1; near = swingArm(rad(-30) * nearFwd * am); far = mode === "march" ? swingArm(rad(30) * nearFwd * am) : null; }
  if (far) { p.limb(curve(far[0], far[1], far[2]), 6.3 * u, 4.4 * u, farArm); mitt(p, far[2][0], far[2][1], u, mix(skin, INK, 0.18), 1); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick); p.rim(tp, light, 2.3 * u);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  p.limb(curve(near[0], near[1], near[2]), 6.4 * u, 4.5 * u, armCol); mitt(p, near[2][0], near[2][1], u, skin, 1);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, headFill, mul(headFill, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick); p.rim(hp, light, 2.1 * u, 0.55);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  p.rot = null;
};



/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};



/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};


/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};



/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};


// ======================= Whale cast: outfits =======================
const WHITE_HAT = "#f7f7f1";
export const THORNTON: Outfit = { jacket: "#f6f5ef", shortSleeve: true, tie: "#23232b", tieW: 0.55, collar: "#ffffff", pants: "#8f9198", boots: "#33261f", hat: "hardhat", cap: WHITE_HAT, glasses: true, skin: SKINS[0], buttons: "#cdd2d8", pockets: false };
export const BOSS: Outfit = { jacket: "#b8262d", plaid: "#17171b", plaidStep: 0.36, pants: "#5a4a35", boots: "#46301f", hat: "beanie", cap: "#ff7a1a", hatBand: "#e8651a", binos: true, skin: SKINS[1], build: "stout", moustache: "#6a4a2c", buttons: "#2a2a2a" };
export const VETERAN: Outfit = { jacket: "#5d6e3b", pockets: true, pants: "#474d37", boots: "#2a2420", hat: "bucket", cap: "#7c8248", hatBand: "#5a5f34", moustache: "#c4c4c8", mshort: true, wrinkles: true, sideburns: "#c4c4c8", skin: SKINS[1], buttons: "#b8a35a", collar: "#6b7c45" };
export const REPORTER: Outfit = { jacket: "#7b5232", open: "#efe8d6", collar: "#e9e1cf", tie: "#ff7a1a", tieW: 2.3, pants: "#5e4630", flare: true, boots: "#2a1f1a", sideburns: "#6a3f1e", hat: "hair", hair: "#7a4a22", frizz: 1, skin: SKINS[0], pockets: true, buttons: "#3a2a1c" };
export const CAMERAMAN: Outfit = { jacket: "#4b709f", pockets: true, pants: "#3a3d4a", flare: true, boots: "#5a3b2a", hat: "hair", hair: "#3a2616", long: true, phones: true, moustache: "#3a2616", skin: SKINS[2], buttons: "#d9dde0" };
export const WORKER = (v = 0): Outfit => ({ jacket: "#ff7a14", stripe: "#f2f0c8", vest: "#eceab8", sleeve: ["#cfc9b8", "#8da0b8", "#bda37c", "#a2ad82"][v % 4], pants: ["#4a5160", "#5a4e3a", "#3f4a58", "#55503f"][v % 4], boots: "#4a3426",
  hat: "hardhat", cap: WHITE_HAT, skin: SKINS[(v * 3 + 1) % 4], buttons: "#ffcf8a", build: v === 2 ? "stout" : "adult", moustache: v === 1 ? "#3a2a1c" : undefined });
export const CAR_OWNER: Outfit = { jacket: "#6c4627", open: "#d9a21f", turtle: "#d9a21f", sideburns: "#2a1810", hat: "hair", hair: "#2a1810", pants: "#3b3f52", flare: true, boots: "#3a2a22", pockets: true, skin: SKINS[0], buttons: "#c9a14a", collar: "#7c5230" };
export const SALESMAN: Outfit = { jacket: "#1f9a96", collar: "#ffffff", bow: "#d6282a", pants: "#2c3350", boots: "#4a3020", hat: "boater", cap: "#e6cc84", hatBand: "#c8372d", hair: "#1c1612", moustache: "#1c1612", mshort: true, skin: SKINS[0], buttons: "#f2ead0", pockets: true };
export const LADY_UMBRELLA: Outfit = { jacket: "#8a4a7a", dress: "#6e4a8c", hem: "#e8b030", hat: "scarf", cap: "#1f8a8a", paisley: "#e8b030", pants: "#3b3f52", boots: "#6a3a2a", skin: SKINS[1] };

const SHIRTS70 = ["#c8651b", "#d9a21f", "#6b7a2a", "#7a3b1a", "#2e8097", "#b0305a", "#e7dcc0", "#5b3b8a", "#c0342f", "#3f6fb5"];
const PANTS70 = ["#3b3f52", "#6b5a48", "#2a4a6a", "#7a6a4a", "#2f2f34", "#8a5a3a"];
const HAIRS = ["#2a1c14", "#a06a32", "#17171b", "#7a4a22", "#c9a24a", "#5a3b25", "#8a8a90"];
/** 1970s crowd member v (0..39+): every v differs in kind, colours and head */
export const crowdOutfit = (v = 0): Outfit => {
  const kind = v % 8, k2 = (v >> 3) + v, sk = SKINS[(v * 3 + (v >> 3)) % 4], hair = HAIRS[(v * 5 + 2) % HAIRS.length];
  const sh = SHIRTS70[(v * 3 + (v >> 3)) % 10], sh2 = SHIRTS70[(v * 7 + 4) % 10], pa = PANTS70[(v + (v >> 3)) % 6];
  const base: Outfit = { jacket: sh, pants: pa, boots: v % 3 ? "#4a3426" : "#2a2420", skin: sk, buttons: "#d9d2c0" };
  switch (kind) {
    case 0: return { ...base, flare: true, collar: "#efe6cf", tie: undefined, hat: "hair", hair, sideburns: v % 2 ? hair : undefined, tieW: 2 }; // flares + wide collar
    case 1: return { ...base, jacket: v % 2 ? "#b8262d" : "#3d6b3a", plaid: v % 2 ? "#17171b" : "#d9d2a8", plaidStep: 0.4, hat: "hair", hair, flare: v % 3 === 0 }; // plaid shirt
    case 2: return { ...base, jacket: sh2, dress: SHIRTS70[(v * 5 + 1) % 10], dots: v % 2 ? "#f6efe0" : undefined, hat: "scarf", cap: SHIRTS70[(v * 3 + 6) % 10], pants: "#3b3f52", boots: "#6a3a2a" }; // headscarf + dress
    case 3: return { ...base, jacket: sh2, dress: SHIRTS70[(v * 5 + 3) % 10], hem: v % 2 ? "#f2e6bf" : undefined, hat: "hair", hair, long: true, boots: "#6a3a2a" }; // long hair + dress
    case 4: return { jacket: SHIRTS70[(v * 3 + 1) % 10], pants: v % 2 ? "#2a4a6a" : "#6b5a48", boots: "#f4f1ea", skin: sk, hat: v % 3 === 0 ? "cap" : "hair", cap: SHIRTS70[(v * 5) % 10], hair, build: "kid", stripe: v % 2 ? "#ffffff" : undefined, buttons: "#ffffff" }; // kid
    case 5: return { ...base, flare: true, hat: "hair", hair: "#17171b", afro: true, collar: v % 2 ? "#ffffff" : undefined, tieW: 2 }; // afro + flares
    case 6: return { ...base, jacket: v % 2 ? "#7a7a6a" : "#6b4a30", hat: "flatcap", cap: v % 2 ? "#5a5a52" : "#8a7a62", moustache: v % 3 === 0 ? "#b9b9bd" : undefined, wrinkles: true, pockets: true }; // older man, flat cap
    default: return { ...base, jacket: sh2, dress: SHIRTS70[(v * 3 + 5) % 10], hat: "hair", hair, bun: true, boots: "#4a3426" }; // bun + dress
  }
};
const MODERN = ["#e84a5f", "#2a9d8f", "#264653", "#f4a261", "#8a5cf6", "#3b82f6", "#f2f2f2", "#16a34a", "#ef4444", "#facc15"];
/** 2020 park visitor v (0..15): modern outfits */
export const visitorOutfit = (v = 0): Outfit => {
  const sk = SKINS[(v * 3 + 1) % 4], hair = HAIRS[(v * 3 + 1) % HAIRS.length], sh = MODERN[(v * 3) % 10], pa = ["#2f4a7a", "#1f1f24", "#8a8f99", "#3a5a3a"][v % 4];
  const base: Outfit = { jacket: sh, pants: pa, boots: "#f4f4f6", skin: sk, buttons: "#ffffff", hat: "hair", hair };
  switch (v % 5) {
    case 0: return { ...base, stripe: v % 2 ? "#ffffff" : undefined };
    case 1: return { ...base, hat: "cap", cap: MODERN[(v * 7 + 2) % 10], pants: "#2a2f45" };
    case 2: return { ...base, dress: MODERN[(v * 5 + 4) % 10], bun: true, boots: "#f4f4f6" };
    case 3: return { jacket: MODERN[(v * 3 + 1) % 10], pants: "#2f4a7a", boots: "#f4f4f6", skin: sk, hat: "hair", hair, build: "kid", stripe: "#ffffff" };
    default: return { ...base, hat: "hair", long: true, jacket: "#f4f1e8" };
  }
};

// ======================= Whale cast: held things =======================
/** blubber lump stuck on cloth: pinkish-white fat with a pale shadow side, a highlight and sometimes a drip */
export const blub = (p: Pen, cx: number, cy: number, r: number, seed: number, u: number) => {
  const pts: P2[] = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, rr = r * (0.76 + 0.42 * rnd(seed, i)); pts.push([cx + Math.cos(a) * rr * 1.14, cy + Math.sin(a) * rr * 0.92]); }
  if (rnd(seed, 21) > 0.45) p.line([[cx + r * 0.1, cy + r * 0.4], [cx + r * 0.2, cy + r * 1.35]], "#f3d5cf", Math.max(3 * u, r * 0.32), true);
  p.poly(pts, "#f6dcd5", 2.4 * u);
  p.ell(cx + r * 0.18, cy + r * 0.34, r * 0.72, r * 0.34, "#e7b9b4", 0, 0, 180);
  if (rnd(seed, 22) > 0.55) p.ell(cx - r * 0.2, cy - r * 0.55, r * 0.5, r * 0.18, "#7e7478", 0);
  p.ell(cx - r * 0.32, cy - r * 0.3, r * 0.3, r * 0.2, "#fff6f2", 0);
};

type HoldCtx = { hc: number; ha: number; crown: number; tcx: number };
const easeBack = (x: number) => { const t = Math.max(0, Math.min(1, x)), c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const drawHold = (p: Pen, h: Hold, side: number, hx: number, hy: number, u0: number, HH: number, skin: string, ctx: HoldCtx = { hc: hy, ha: 118, crown: hy - HH, tcx: 300 }) => {
  let u = u0;
  const t = h.t ?? 0, s = side;
  switch (h.k) {
    case "clipboard": {
      u *= 1.55;
      const cx = hx + s * 17 * u, cy = hy - 8 * u;
      p.poly(rrect(cx - 25 * u, cy - 33 * u, cx + 25 * u, cy + 33 * u, 5 * u), "#a8743c", 2.8 * u);
      p.poly([[cx - 19 * u, cy - 25 * u], [cx + 19 * u, cy - 25 * u], [cx + 19 * u, cy + 28 * u], [cx - 19 * u, cy + 28 * u]], "#fbfaf4", 1.6 * u);
      for (let i = 0; i < 5; i++) p.stroke([[cx - 14 * u, cy - 14 * u + i * 9 * u], [cx + (i % 2 ? 6 : 13) * u, cy - 14 * u + i * 9 * u]], 1.5 * u, "#5a6a80");
      p.poly([[cx - 9 * u, cy - 37 * u], [cx + 9 * u, cy - 37 * u], [cx + 9 * u, cy - 26 * u], [cx - 9 * u, cy - 26 * u]], "#9aa1aa", 2 * u);
      break;
    }
    case "binos": {
      for (const sd of [-1, 1]) {
        const bx = hx + sd * 15 * u;
        p.poly(rrect(bx - 12 * u, hy - 20 * u, bx + 12 * u, hy + 18 * u, 6 * u), "#2b2f36", 2.8 * u);
        p.ell(bx, hy - 2 * u, 8.5 * u, 8.5 * u, "#6fa6cf", 2 * u); p.ell(bx - 2.5 * u, hy - 5 * u, 2.6 * u, 2.6 * u, "#ffffff", 0);
      }
      p.poly([[hx - 5 * u, hy - 9 * u], [hx + 5 * u, hy - 9 * u], [hx + 5 * u, hy + 5 * u], [hx - 5 * u, hy + 5 * u]], "#3b4048", 2 * u);
      break;
    }
    case "binos2": break;
    case "duckcall": { // brown call tube with flared black end, held at the mouth
      const mx = hx - s * 15 * u, my = hy - 15 * u;
      p.band([[mx, my], [hx + s * 6 * u, hy + 12 * u]], "#7a4b2a", 8 * u, 2 * u, "round");
      p.poly([[hx + s * 6 * u - 7 * u, hy + 8 * u], [hx + s * 6 * u + 7 * u, hy + 8 * u], [hx + s * 6 * u + 12 * u, hy + 28 * u], [hx + s * 6 * u - 12 * u, hy + 28 * u]], "#1f1d1f", 2 * u);
      p.dot(mx, my, 3.4 * u, "#1f1d1f");
      break;
    }
    case "mic": {
      u *= 1.25;
      p.stroke([[hx, hy + 8 * u], [hx + s * 30 * u, hy + 50 * u], [hx + s * 62 * u, 940], [hx + s * 36 * u, 968]], 3 * u);
      p.band([[hx, hy + 6 * u], [hx, hy - 22 * u]], "#2a2a30", 8 * u, 2 * u, "round");
      p.ell(hx, hy - 36 * u, 13 * u, 15 * u, "#3d3d44", 2.8 * u);
      for (let i = -1; i <= 1; i++) p.stroke([[hx - 9 * u, hy - 36 * u + i * 6 * u], [hx + 9 * u, hy - 36 * u + i * 6 * u]], 1.4 * u, "#5a5a63");
      p.stroke([[hx - 8 * u, hy - 23 * u], [hx + 8 * u, hy - 23 * u]], 3 * u, "#c8ccd2");
      break;
    }
    case "keys": {
      const sw = Math.sin(t * 6.283) * 0.35;
      const cx = hx, cy = hy - 12 * u;
      p.ell(cx, cy, 8 * u, 8 * u, null, 2.6 * u);
      for (const [dx, col] of [[-9, "#d9b13a"], [0, "#c8ccd2"], [9, "#d9b13a"]] as const) {
        const a = sw + dx * 0.03, kx = cx + Math.sin(a) * 34 * u + dx * u * 0.8, ky = cy + 10 * u + Math.cos(a) * 34 * u;
        p.stroke([[cx, cy + 6 * u], [kx, ky]], 3.4 * u, INK);
        p.ell(kx, ky + 2 * u, 5.5 * u, 7 * u, col, 2 * u);
        p.stroke([[kx, ky + 8 * u], [kx, ky + 15 * u]], 3 * u, col);
      }
      break;
    }
    case "shovel": {
      const top: P2 = [hx, hy - 0.34 * (975 - hy)], bot: P2 = [hx, 972];
      const ang = rad(-s * 72 * t);
      const R = (q: P2): P2 => rotAbout(q, ang, [hx, hy]);
      const T0 = R(top), B0 = R(bot), L = Math.hypot(B0[0] - T0[0], B0[1] - T0[1]);
      const ux = (B0[0] - T0[0]) / L, uy = (B0[1] - T0[1]) / L, nx = -uy, ny = ux;
      const bl = 0.2 * L, bw = 15 * u0;
      const sp: P2 = [B0[0] - ux * bl, B0[1] - uy * bl];
      p.band([T0, sp], "#a8743c", 5 * u0, 1.6 * u0, "round");
      p.poly([[T0[0] + nx * 9 * u0, T0[1] + ny * 9 * u0], [T0[0] - nx * 9 * u0, T0[1] - ny * 9 * u0], [T0[0] - nx * 9 * u0 + ux * 6 * u0, T0[1] - ny * 9 * u0 + uy * 6 * u0], [T0[0] + nx * 9 * u0 + ux * 6 * u0, T0[1] + ny * 9 * u0 + uy * 6 * u0]], "#8a5a30", 2.2 * u0);
      p.poly([[sp[0] + nx * 5 * u0, sp[1] + ny * 5 * u0], [sp[0] - nx * 5 * u0, sp[1] - ny * 5 * u0], [B0[0] - nx * bw, B0[1] - ny * bw - 0 * uy], [B0[0] + ux * 4 * u0, B0[1] + uy * 4 * u0], [B0[0] + nx * bw, B0[1] + ny * bw]], "#8d949c", 2.6 * u0);
      break;
    }
    case "dynamite": {
      u *= 1.2;
      const cx = hx, cy = hy - 34 * u, rows = [0, 1];
      for (const r of rows) for (let i = 0; i < 10; i++) {
        const x = cx - 26 * u + i * 5.8 * u + r * 2.9 * u, y0 = cy - 24 * u - r * 3 * u, y1 = cy + 22 * u - r * 3 * u;
        if (r === 0 && i === 9) continue; if (r === 1 && i === 0) continue;
        p.poly([[x - 2.9 * u, y0], [x + 2.9 * u, y0], [x + 2.9 * u, y1], [x - 2.9 * u, y1]], r ? "#c32d28" : "#e23b30", 1.5 * u);
      }
      p.poly([[cx - 29 * u, cy - 4 * u], [cx + 29 * u, cy - 4 * u], [cx + 29 * u, cy + 3 * u], [cx - 29 * u, cy + 3 * u]], "#d7b98a", 1.6 * u);
      p.poly([[cx - 29 * u, cy + 13 * u], [cx + 29 * u, cy + 13 * u], [cx + 29 * u, cy + 20 * u], [cx - 29 * u, cy + 20 * u]], "#d7b98a", 1.6 * u);
      p.stroke([[cx - 6 * u, cy - 25 * u], [cx - 8 * u, cy - 34 * u], [cx + 2 * u, cy - 38 * u]], 1.8 * u, "#2a2326");
      p.stroke([[cx + 6 * u, cy - 25 * u], [cx + 10 * u, cy - 33 * u], [cx + 4 * u, cy - 41 * u]], 1.8 * u, "#2a2326");
      break;
    }
    case "phone": {
      u *= 1.5;
      p.poly([[hx - 8 * u, hy - 26 * u], [hx + 8 * u, hy - 26 * u], [hx + 8 * u, hy + 2 * u], [hx - 8 * u, hy + 2 * u]], "#1b1b22", 2.4 * u);
      p.poly([[hx - 5.5 * u, hy - 22 * u], [hx + 5.5 * u, hy - 22 * u], [hx + 5.5 * u, hy - 4 * u], [hx - 5.5 * u, hy - 4 * u]], "#9bd1ee", 0);
      break;
    }
    case "selfie": { // back of a modern phone held out at arm's length (screen faces the face)
      u *= 1.5;
      const cx = hx, cy = hy - 22 * u;
      p.poly(rrect(cx - 12 * u, cy - 24 * u, cx + 12 * u, cy + 24 * u, 5 * u), "#2d3342", 2.6 * u);
      p.ell(cx - 5 * u, cy - 14 * u, 5 * u, 5 * u, "#0f1218", 1.8 * u); p.ell(cx + 5 * u, cy - 14 * u, 5 * u, 5 * u, "#0f1218", 1.8 * u);
      p.ell(cx - 5.5 * u, cy - 15.5 * u, 1.6 * u, 1.6 * u, "#8ab4e8", 0);
      p.stroke([[cx - 8 * u, cy - 21 * u], [cx - 8 * u, cy + 8 * u]], 1.8 * u, "#5a6580");
      break;
    }
    case "umbrella": {
      const oc = Math.max(0, t), by = ctx.crown - 16 * u0, col = "#e0463c";
      if (oc < 0.14) { // furled, held diagonally
        const tip: P2 = [hx + s * 34 * u0, hy - 150 * u0];
        p.band([[hx, hy + 14 * u0], tip], "#2a2a30", 4 * u0, 1.6 * u0, "round");
        p.poly([[hx - 2 * u0, hy - 24 * u0], [hx + 9 * u0, hy - 30 * u0], [tip[0] + s * 1.5 * u0, tip[1] + 4 * u0], [hx - 5 * u0, hy - 52 * u0]], col, 2.4 * u0);
      } else {
        const k = easeBack(Math.min(oc, 1)) * (oc > 1 ? 1 + (oc - 1) : 1), xc = (ctx.tcx + hx) / 2, R = 1.55 * ctx.ha * k, hh = 0.62 * R;
        p.band([[hx, hy + 12 * u0], [xc, by + 4 * u0]], "#2a2a30", 4 * u0, 1.6 * u0, "round");
        const pts: P2[] = [];
        for (let i = 0; i <= 24; i++) { const a = Math.PI + (Math.PI * i) / 24; pts.push([xc + Math.cos(a) * R, by + Math.sin(a) * hh]); }
        for (let i = 0; i <= 8; i++) pts.push([xc + R - (2 * R * i) / 8, by + (i % 2 ? 10 * u0 : 0)]);
        p.poly(pts, col, 3 * u0);
        for (let i = 1; i < 4; i++) { const a = Math.PI + (Math.PI * i) / 4; p.stroke([[xc, by - hh * 1.0], [xc + Math.cos(a) * R * 0.96, by + Math.sin(a) * hh * 0.1 + 6 * u0]], 1.8 * u0, shade(col, 0.7)); }
        p.stroke([[xc, by - hh], [xc, by - hh - 12 * u0]], 3 * u0);
      }
      break;
    }
    case "facepalm": {
      p.ell(hx, hy, 26 * u, 30 * u, skin, 3 * u);
      for (const dx of [-15, -5, 5, 15]) p.ell(hx + dx * u, hy - 27 * u - (Math.abs(dx) < 10 ? 4 : 0) * u, 5.6 * u, 14 * u, skin, 2.4 * u);
      p.ell(hx - s * 25 * u, hy + 4 * u, 6 * u, 13 * u, skin, 2.4 * u, 0, 360, s * 20);
      break;
    }
    case "pinch": {
      p.ell(hx, hy, 11 * u, 8 * u, skin, 2.6 * u);
      p.ell(hx - 3 * u, hy - 11 * u, 5 * u, 9 * u, skin, 2.2 * u); p.ell(hx + 5 * u, hy - 10 * u, 4.6 * u, 8 * u, skin, 2.2 * u);
      break;
    }
    case "cheeks": {
      p.ell(hx, hy, 13 * u, 18 * u, skin, 2.8 * u);
      for (const dy of [-10, -2, 6]) p.stroke([[hx - s * 4 * u, hy + dy * u], [hx + s * 10 * u, hy + dy * u - 3 * u]], 1.6 * u);
      break;
    }
    case "shield": {
      p.ell(hx, hy, 15 * u, 21 * u, skin, 2.8 * u);
      for (const dx of [-8, 0, 8]) p.ell(hx + dx * u, hy - 20 * u, 4.4 * u, 10 * u, skin, 2 * u);
      break;
    }
    case "fist": p.ell(hx, hy - 4 * u, 11 * u, 10 * u, skin, 2.6 * u); break;
    case "wave": {
      p.ell(hx, hy - 6 * u, 13 * u, 14 * u, skin, 2.6 * u);
      for (const dx of [-9, -3, 3, 9]) p.ell(hx + dx * u, hy - 22 * u, 3.6 * u, 9 * u, skin, 2 * u);
      break;
    }
    case "thumbs": {
      u *= 1.45;
      p.ell(hx, hy - 8 * u, 11 * u, 12 * u, skin, 2.4 * u);
      p.ell(hx - s * 2 * u, hy - 26 * u, 5.5 * u, 11 * u, skin, 2.2 * u);
      break;
    }
    case "pointUp": p.stroke([[hx, hy], [hx + s * 2 * u, hy - 30 * u]], 4.6 * u, skin); break;
    case "point": p.stroke([[hx, hy], [hx + s * 5 * u, hy - 26 * u]], 4.6 * u, skin); break;
    case "crate": { // plain red wooden crate (no text) held against the belly
      u *= 1.5;
      p.poly(rrect(hx - 28 * u, hy - 30 * u, hx + 28 * u, hy + 12 * u, 3 * u), "#c9332b", 3 * u);
      for (const dx of [-16, 0, 16]) p.stroke([[hx + dx * u, hy - 28 * u], [hx + dx * u, hy + 10 * u]], 2 * u, "#8f1f1a");
      p.stroke([[hx - 26 * u, hy - 9 * u], [hx + 26 * u, hy - 9 * u]], 2 * u, "#8f1f1a");
      break;
    }
    case "tie": case "cross": case "hip": case "crate2": break;
  }
};

// ======================= Scorch cast: fx drawings =======================
const rgba = (c: string, a: number) => { const n = parseInt(c.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
/** soft radial blob (smoke, glow) on any canvas */
export const fxSoft = (p: Pen, cw: number, ch: number, col: string, a = 1, hard = 0.0) => {
  const g = p.g, gr = g.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, Math.min(cw, ch) / 2);
  gr.addColorStop(0, rgba(col, a)); gr.addColorStop(Math.max(0.01, hard), rgba(col, a * 0.85)); gr.addColorStop(1, rgba(col, 0));
  g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
};
/** smoke puff cluster on 256 x 256 */
export const fxSmokePuff = (p: Pen, seed: number, col = "#8f8d96") => {
  const g = p.g;
  for (let i = 0; i < 5; i++) {
    const a = rnd(seed, i), b = rnd(seed, i + 9), x = 70 + 120 * a, y = 90 + 90 * b, r = 38 + 30 * rnd(seed, i + 3);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(col, 0.85)); gr.addColorStop(0.65, rgba(col, 0.55)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
};
/** heat shimmer: wavy rising lines on 300 x 400, t in 0..1 */
export const fxShimmer = (p: Pen, t: number) => {
  const g = p.g;
  g.lineCap = "round";
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    for (let i = 0; i <= 30; i++) {
      const y = 390 - i * 12.5, x = 60 + k * 62 + 16 * Math.sin(i * 0.5 + t * 6.28 + k * 1.7);
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.strokeStyle = "rgba(255,248,225,0.55)"; g.lineWidth = 7; g.stroke();
  }
};
/** smell lines (burning plastic) on 300 x 300, t 0..1 */
export const fxSmell = (p: Pen, t: number) => {
  for (let k = 0; k < 3; k++) {
    const pts: P2[] = [];
    for (let i = 0; i <= 14; i++) pts.push([70 + k * 70 + 20 * Math.sin(i * 0.7 + t * 6.28 + k), 270 - i * 17]);
    p.line(pts, "#b9c98e", 9);
  }
};
/** 4-point sparkle on 300 x 300, t 0..1 (grow then shrink) */
export const fxSpark = (p: Pen, t: number, col = "#ffffff") => {
  const k = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI), L = 140 * k + 6, W = 18 * k + 3, c = 150;
  p.poly([[c, c - L], [c + W, c - W], [c + L, c], [c + W, c + W], [c, c + L], [c - W, c + W], [c - L, c], [c - W, c - W]], col, 0);
  p.ell(c, c, 22 * k + 4, 22 * k + 4, "#ffffff", 0);
};
/** long diagonal glint streak on 400 x 100 (soft) */
export const fxStreak = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 400, 0);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.ellipse(200, 50, 200, 13, 0, 0, Math.PI * 2); g.fill();
};
/** hot glow disc: bright white-yellow core on 256 x 256 (soft) */
export const fxGlowDisc = (p: Pen) => fxSoft(p, 256, 256, "#fff3c8", 1, 0.35);
/** crowd cheering line burst around a head: three short ticks, t 0..1 on 300 x 300 */
export const fxTicks = (p: Pen, t: number) => {
  for (const a of [-50, -90, -130]) { const b = rad(a), d = 80 + 40 * t; p.stroke([[150 + Math.cos(b) * d, 190 + Math.sin(b) * d], [150 + Math.cos(b) * (d + 40), 190 + Math.sin(b) * (d + 40)]], 11); }
};
