// Style samples: Thornton + the Veteran drawn in three original styles (A mid-century graphic, B soft gouache storybook, C clean modern TV cartoon).
// Self-contained (canvas 2D, 600x1000 design space, soles at y=975, front view). Not used by the film.
type P2 = [number, number];
export type StyleId = "A" | "B" | "C";
export type Who = "T" | "V";
export type Ex = "neutral" | "shocked";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hash = (n: number) => { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; };
let SEED = 1; const R = () => hash(++SEED);
// ---- colour
const toRgb = (c: string): [number, number, number] => { const h = c.replace("#", ""); const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hx = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
const mix = (a: string, b: string, t: number) => { const A = toRgb(a), B = toRgb(b); return hx(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); };
const shade = (c: string, f: number) => { const A = toRgb(c); return f <= 1 ? hx(A[0] * f, A[1] * f, A[2] * f) : mix(c, "#ffffff", f - 1); };
const rgba = (c: string, a: number) => { const A = toRgb(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; };
// ---- geometry
const cmC = (pts: P2[], n = 6): P2[] => { const out: P2[] = [], N = pts.length; for (let i = 0; i < N; i++) { const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } } return out; };
const cmO = (pts: P2[], n = 8): P2[] => { const out: P2[] = [], N = pts.length, G = (i: number) => pts[clamp(i, 0, N - 1)]; for (let i = 0; i < N - 1; i++) { const p0 = G(i - 1), p1 = G(i), p2 = G(i + 1), p3 = G(i + 2); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } } out.push(pts[N - 1]); return out; };
const limb = (c: P2[], w: number[], smooth: boolean): P2[] => {
  let cc = c, ww = w;
  if (smooth) { cc = cmO(c, 8); ww = cc.map((_, i) => { const t = (i / (cc.length - 1)) * (w.length - 1), k = Math.min(w.length - 2, Math.floor(t)); return lerp(w[k], w[k + 1], t - k); }); }
  const Lp: P2[] = [], Rp: P2[] = [];
  cc.forEach((q, i) => { const a = cc[Math.max(0, i - 1)], b = cc[Math.min(cc.length - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; Lp.push([q[0] + (nx * ww[i]) / 2, q[1] + (ny * ww[i]) / 2]); Rp.push([q[0] - (nx * ww[i]) / 2, q[1] - (ny * ww[i]) / 2]); });
  const cap = (q: P2, nb: P2, h: number): P2[] => { const a = Math.atan2(q[1] - nb[1], q[0] - nb[0]), r: P2[] = []; for (let i = 1; i < 6; i++) { const t = a + Math.PI / 2 - (Math.PI * i) / 6; r.push([q[0] + Math.cos(t) * h, q[1] + Math.sin(t) * h]); } return r; };
  const n = cc.length;
  return smooth ? [...Lp, ...cap(cc[n - 1], cc[n - 2], ww[n - 1] / 2), ...Rp.reverse(), ...cap(cc[0], cc[1], ww[0] / 2)] : [...Lp, ...Rp.reverse()];
};
const ik = (S: P2, W: P2, a: number, b: number, out: number) => {
  const dx = W[0] - S[0], dy = W[1] - S[1], d = Math.hypot(dx, dy) || 1, dd = Math.min(d, a + b - 0.5), ca = (a * a + dd * dd - b * b) / (2 * a * dd), h = a * Math.sqrt(Math.max(0, 1 - ca * ca)), ux = dx / d, uy = dy / d;
  let nx = -uy, ny = ux; if (nx * out < 0) { nx = -nx; ny = -ny; }
  return { E: [S[0] + ux * a * ca + nx * h, S[1] + uy * a * ca + ny * h] as P2, W: [S[0] + ux * dd, S[1] + uy * dd] as P2 };
};
const sup = (cx: number, cy: number, w: number, h: number, nt: number, nb: number, chin: number, n = 48): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? nt : nb); let x = Math.sign(c) * Math.abs(c) ** e, y = Math.sign(s) * Math.abs(s) ** e; if (y > 0) x *= 1 - chin * y * y; x *= 1 + 0.04 * Math.exp(-(((y - 0.35) / 0.3) ** 2)); pts.push([cx + (x * w) / 2, cy + (y * h) / 2]); }
  return pts;
};
const ell = (cx: number, cy: number, rx: number, ry: number, n = 28, rot = 0): P2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.2832, x = rx * Math.cos(t), y = ry * Math.sin(t); return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)] as P2; });
const path = (g: CanvasRenderingContext2D, pts: P2[], close = true, dx = 0, dy = 0) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy))); if (close) g.closePath(); };
const bbox = (pts: P2[]) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; };
const wob = (pts: P2[], amp: number, seed: number): P2[] => pts.map(([x, y]) => [x + amp * (Math.sin(x * 0.045 + y * 0.03 + seed) + Math.sin(y * 0.06 - seed * 1.7)) * 0.5, y + amp * (Math.sin(y * 0.05 + x * 0.022 + seed * 2.3) + Math.sin(x * 0.055 + seed)) * 0.5] as P2);

// ---------------------------------------------------------------- style primitives
type Opt = { line?: boolean; lw?: number; cel?: boolean; dir?: number; lineCol?: string; tex?: boolean };
type Sty = { smooth: boolean; shape: (g: CanvasRenderingContext2D, pts: P2[], col: string, o?: Opt) => void; ink: string; stroke: (g: CanvasRenderingContext2D, pts: P2[], w: number, col?: string, a?: number) => void };
let GRAIN: HTMLCanvasElement | null = null;
const grain = () => { if (GRAIN) return GRAIN; const c = document.createElement("canvas"); c.width = c.height = 160; const g = c.getContext("2d")!; let s = 99; const r = () => hash(++s);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(60,40,20,0.09)"; g.fillRect(r() * 160, r() * 160, 1 + r() * 1.6, 1 + r() * 1.6); }
  for (let i = 0; i < 60; i++) { g.strokeStyle = "rgba(60,40,20,0.05)"; g.lineWidth = 1; g.beginPath(); const x = r() * 160, y = r() * 160; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 18, y + (r() - 0.5) * 18); g.stroke(); }
  GRAIN = c; return c; };
const celFill = (g: CanvasRenderingContext2D, pts: P2[], col: string, sh: string, dx: number, dy: number) => { g.save(); path(g, pts); g.clip(); g.fillStyle = sh; g.fillRect(0, 0, 600, 1000); path(g, pts, true, dx, dy); g.fillStyle = col; g.fill(); g.restore(); };

const STY: Record<StyleId, Sty> = {
  // A: offset flat colour (mis-registered print), thin loose key line, paper grain
  A: { smooth: false, ink: "#3b2c26",
    shape(g, pts, col, o = {}) {
      g.save(); path(g, pts, true, 3, 3); g.clip();
      if (o.cel !== false) { g.fillStyle = shade(col, 0.82); g.fillRect(0, 0, 600, 1000); path(g, pts, true, 3 - 9, 3 - 4); g.fillStyle = col; g.fill(); } else { g.fillStyle = col; g.fillRect(0, 0, 600, 1000); }
      g.fillStyle = g.createPattern(grain(), "repeat")!; g.fillRect(0, 0, 600, 1000); g.restore();
      if (o.line !== false) { g.save(); g.lineJoin = "miter"; g.lineWidth = o.lw ?? 2.2; g.strokeStyle = o.lineCol ?? "#3b2c26"; path(g, pts); g.stroke(); g.restore(); }
    },
    stroke(g, pts, w, col = "#3b2c26", a = 1) { g.save(); g.lineCap = "butt"; g.lineJoin = "miter"; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; path(g, pts, false); g.stroke(); g.restore(); } },
  // B: painterly gouache: wobbly edge, brush strokes, soft shading, coloured-pencil edge
  B: { smooth: true, ink: "#5a3a34",
    shape(g, pts0, col, o = {}) {
      const pts = wob(pts0, 1.4, R() * 9), b = bbox(pts);
      g.save(); path(g, pts); g.clip();
      const gr = g.createLinearGradient(b.x0, b.y0, b.x1, b.y1); gr.addColorStop(0, shade(col, 1.07)); gr.addColorStop(0.55, col); gr.addColorStop(1, shade(col, 0.82)); g.fillStyle = gr; g.fillRect(b.x0 - 4, b.y0 - 4, b.w + 8, b.h + 8);
      const nS = clamp((b.w * b.h) / 380, 8, 90), dir = o.dir ?? 1.25;
      g.lineCap = "round";
      for (let i = 0; i < nS; i++) { const x = b.x0 + R() * b.w, y = b.y0 + R() * b.h, a = dir + (R() - 0.5) * 0.9, l = 14 + R() * 26; g.strokeStyle = rgba(R() > 0.45 ? shade(col, 0.88 + R() * 0.06) : shade(col, 1.08 + R() * 0.08), 0.2 + R() * 0.15); g.lineWidth = 6 + R() * 9; g.beginPath(); g.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); g.lineTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); g.stroke(); }
      g.globalAlpha = 0.7; g.fillStyle = g.createPattern(grain(), "repeat")!; g.fillRect(b.x0, b.y0, b.w, b.h); g.globalAlpha = 1;
      g.restore();
      if (o.line !== false) { const ec = mix(col, "#4a2a30", 0.5); for (let k = 0; k < 2; k++) { const jj = wob(pts, 1.6, R() * 20 + k * 5); g.save(); g.lineJoin = "round"; g.lineCap = "round"; g.lineWidth = o.lw ?? 2.6; g.strokeStyle = rgba(ec, k ? 0.5 : 0.75); path(g, jj); g.stroke(); g.restore(); } }
    },
    stroke(g, pts, w, col = "#5a3a34", a = 0.85) { g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; path(g, wob(pts, 0.9, R() * 9), false); g.stroke(); g.restore(); } },
  // C: clean modern TV cartoon: uniform line, one cel shadow tone
  C: { smooth: true, ink: "#2b2230",
    shape(g, pts, col, o = {}) {
      const b = bbox(pts);
      if (o.cel !== false) celFill(g, pts, col, mix(shade(col, 0.82), "#5a3f9a", 0.12), -clamp(b.w * 0.1, 4, 12), -clamp(b.h * 0.03, 3, 8)); else { g.save(); path(g, pts); g.fillStyle = col; g.fill(); g.restore(); }
      if (o.line !== false) { g.save(); g.lineJoin = "round"; g.lineCap = "round"; g.lineWidth = o.lw ?? 5.5; g.strokeStyle = o.lineCol ?? "#2b2230"; path(g, pts); g.stroke(); g.restore(); }
    },
    stroke(g, pts, w, col = "#2b2230", a = 1) { g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; path(g, pts, false); g.stroke(); g.restore(); } },
};

// ---------------------------------------------------------------- character configuration
type Cfg = { H: number; n: number; hwR: number; neck: number; sh: number; wst: number; hp: number; cK: number; leg: [number, number]; arm: [number, number]; shoeL: number; shoeH: number; hipS: number; shS: number; tilt: number; headTilt: number };
const CFG: Record<StyleId, Record<Who, Cfg>> = {
  A: { T: { H: 880, n: 6.9, hwR: 0.78, neck: 0.5, sh: 0.108, wst: 0.062, hp: 0.074, cK: 0.5, leg: [0.044, 0.027], arm: [0.03, 0.02], shoeL: 0.105, shoeH: 26, hipS: 12, shS: -8, tilt: 5, headTilt: 3 },
       V: { H: 735, n: 5.7, hwR: 0.98, neck: 0.12, sh: 0.17, wst: 0.125, hp: 0.14, cK: 0.45, leg: [0.082, 0.052], arm: [0.056, 0.042], shoeL: 0.118, shoeH: 28, hipS: 6, shS: -4, tilt: 2, headTilt: -2 } },
  B: { T: { H: 850, n: 5.9, hwR: 0.8, neck: 0.42, sh: 0.108, wst: 0.078, hp: 0.088, cK: 0.485, leg: [0.05, 0.034], arm: [0.034, 0.024], shoeL: 0.105, shoeH: 28, hipS: 12, shS: -8, tilt: 5, headTilt: 3 },
       V: { H: 725, n: 5.1, hwR: 1.0, neck: 0.12, sh: 0.17, wst: 0.15, hp: 0.145, cK: 0.455, leg: [0.084, 0.056], arm: [0.06, 0.044], shoeL: 0.118, shoeH: 30, hipS: 0, shS: 0, tilt: 0, headTilt: 0 } },
  C: { T: { H: 810, n: 4.8, hwR: 0.8, neck: 0.4, sh: 0.115, wst: 0.082, hp: 0.092, cK: 0.475, leg: [0.052, 0.036], arm: [0.036, 0.026], shoeL: 0.105, shoeH: 28, hipS: 12, shS: -8, tilt: 5, headTilt: 3 },
       V: { H: 700, n: 4.3, hwR: 1.0, neck: 0.12, sh: 0.17, wst: 0.15, hp: 0.145, cK: 0.45, leg: [0.086, 0.058], arm: [0.062, 0.046], shoeL: 0.118, shoeH: 30, hipS: 0, shS: 0, tilt: 0, headTilt: 0 } },
};
const PAL: Record<StyleId, Record<string, string>> = {
  A: { skinT: "#e6b48a", skinV: "#d49f78", shirt: "#efe3c2", tie: "#c8541c", pantsT: "#2f7f86", hat: "#d9a21f", hatV: "#b9a46a", jacket: "#6b7a3a", pantsV: "#5a4638", shoe: "#4a3226", hair: "#8c8c88", hairT: "#4a3226", metal: "#a09a8a", clip: "#a06a38", belt: "#3b2c26", pin: "#d9a21f", glass: "#3b2c26" },
  B: { skinT: "#f0c8a2", skinV: "#e2b48c", shirt: "#f6ecd6", tie: "#b5523a", pantsT: "#6f86a0", hat: "#e8c25a", hatV: "#c9b27a", jacket: "#8da072", pantsV: "#8a6e55", shoe: "#6a4a3a", hair: "#aaa6a0", hairT: "#6a4a3a", metal: "#b8b2a4", clip: "#b88450", belt: "#5a4036", pin: "#e0b840", glass: "#6a4a3a" },
  C: { T: "", skinT: "#f4c9a4", skinV: "#e9b890", shirt: "#f4f6fa", tie: "#d6322d", pantsT: "#5c6f8e", hat: "#f5f2e4", hatV: "#7f8a4a", jacket: "#2f4a76", pantsV: "#a88a64", shoe: "#3a2d2a", hair: "#a9abb2", hairT: "#4a3228", metal: "#aeb4bd", clip: "#b4803f", belt: "#2e2a30", pin: "#e8c040", glass: "#2b2230" },
};

// ---------------------------------------------------------------- the figure
export const drawSample = (g: CanvasRenderingContext2D, st: StyleId, who: Who, ex: Ex = "neutral") => {
  SEED = who === "T" ? 7 : 107;
  const S = STY[st], c = CFG[st][who], pal = PAL[st], T = who === "T", sm = S.smooth, cx = 300;
  const H = c.H, hh = H / c.n, hw = hh * c.hwR, top = 975 - H, chin = top + hh, shY = chin + c.neck * hh, crY = 975 - c.cK * H, sole = 975;
  const skin = T ? pal.skinT : pal.skinV, tiltR = (c.tilt * Math.PI) / 180;
  const sh = c.sh * H, wst = c.wst * H, hp = c.hp * H, shoeL = c.shoeL * H, shH = c.shoeH;
  const ankY = sole - shH + 6, beltY = crY - 16, waistY = shY + (crY - shY) * 0.6, apY = shY + (crY - shY) * 0.16;
  const sx = (y: number) => lerp(c.hipS, c.shS, clamp((crY - y) / (crY - shY), 0, 1));
  const sy = (x: number) => (x > cx ? c.tilt * 0.8 : -c.tilt * 0.8);
  const SH = (x: number, y: number): P2 => [x + sx(y), y + (y < apY + 20 ? sy(x) * clamp((apY + 20 - y) / 40, 0, 1) : 0)];
  const smoothC = (p: P2[], n = 5) => (sm ? cmC(p, n) : p);
  const headC: P2 = [cx + c.shS * 1.5, chin - hh / 2];
  const neckW = T ? hw * 0.34 : hw * 0.55;

  // ---- legs
  const legW0 = c.leg[0] * H, legW1 = c.leg[1] * H;
  const legs = [-1, 1].map((s) => {
    const weight = s === 1, hip: P2 = [cx + s * hp * 0.5 + c.hipS, crY - 8], a: P2 = [cx + s * (hp * 0.55 + (weight ? 6 : 16)) + c.hipS * 0.6, ankY];
    const k: P2 = [lerp(hip[0], a[0], 0.5) + s * (weight ? 3 : 10), lerp(hip[1], a[1], 0.5)];
    return { s, hip, k, a };
  });
  const pantsCol = T ? pal.pantsT : pal.pantsV;
  for (const l of legs) {
    const s = l.s, ax = l.a[0], L = shoeL, top2 = sole - shH * 1.3, h = shH * 1.3;
    const sp = (xs: number, ys: number): P2 => [ax + s * xs * L, ys];
    const shoe = smoothC([sp(-0.2, top2), sp(0.2, top2), sp(0.5, top2 + 0.45 * h), sp(0.98, top2 + 0.75 * h), sp(1.0, sole), sp(-0.25, sole), sp(-0.28, top2 + 0.5 * h)]);
    S.shape(g, shoe, pal.shoe, { cel: true });
    S.shape(g, limb([l.hip, l.k, l.a], [legW0, (legW0 + legW1) / 2 * 0.98, legW1], sm), pantsCol);
    if (!T) { const ay = l.a[1]; S.shape(g, smoothC([[l.a[0] - legW1 / 2 - 3, ay - 22], [l.a[0] + legW1 / 2 + 3, ay - 22], [l.a[0] + legW1 / 2 + 6, ay + 6], [l.a[0] - legW1 / 2 - 6, ay + 6]]), shade(pantsCol, 0.9), { cel: false }); }
  }
  // pelvis / seat block
  S.shape(g, smoothC([[cx - hp + c.hipS, beltY], [cx + hp + c.hipS, beltY], [cx + hp * 0.92 + c.hipS, crY + 20], [cx + c.hipS, crY + 36], [cx - hp * 0.92 + c.hipS, crY + 20]]), pantsCol, { line: true, lw: sm ? 0.001 : 0 });
  // ---- arms (behind torso: none; arms drawn after torso) ; neck first
  const nb: P2[] = [[cx + c.shS * 0.6, shY + 10], [headC[0], chin - 14]];
  S.shape(g, limb(nb, [neckW * 1.15, neckW * 0.9], sm), skin, { cel: true });

  // ---- torso
  const tcol = T ? pal.shirt : pal.jacket;
  const hemY = T ? beltY + 6 : crY + 36;
  const half = (s: number): P2[] => [SH(cx + s * neckW * 0.6, shY - 8), SH(cx + s * sh * 0.72, shY - 2), SH(cx + s * sh, shY + 14), SH(cx + s * sh * 0.95, apY + 34), SH(cx + s * wst, waistY), SH(cx + s * (T ? hp * 0.98 : hp * 1.04), hemY)];
  const rp = half(1), lp = half(-1);
  const tpts: P2[] = [...lp, ...rp.slice().reverse()];
  const tors = sm ? cmC(tpts, 6) : tpts;
  S.shape(g, tors, tcol, { cel: true });
  g.save(); path(g, tors); g.clip();
  const mx = cx + (c.hipS + c.shS) / 2;
  if (T) {
    // tie + collar + pocket + belt
    S.shape(g, smoothC([[mx - 11 + c.shS * 0.5, shY + 6], [mx + 11 + c.shS * 0.5, shY + 6], [mx + 17 + c.shS * 0.3, waistY + 8], [mx + c.hipS * 0.3, waistY + 44], [mx - 17 + c.hipS * 0.3, waistY + 8]]), pal.tie, { cel: true, lw: st === "C" ? 4 : undefined });
    const px = mx - sh * 0.5, py = apY + 40; S.shape(g, smoothC([[px - 17, py], [px + 17, py], [px + 17, py + 40], [px, py + 46], [px - 17, py + 40]]), shade(tcol, 0.94), { cel: false, lw: st === "A" ? 1.6 : 3.4 });
    S.stroke(g, [[px - 7, py - 12], [px - 7, py + 12]], st === "A" ? 3 : 4.5, "#2a58c8"); S.stroke(g, [[px + 5, py - 10], [px + 5, py + 12]], st === "A" ? 3 : 4.5, "#c8372d");
    S.shape(g, [[cx - hp * 1.2 + c.hipS, beltY - 4], [cx + hp * 1.2 + c.hipS, beltY - 4], [cx + hp * 1.2 + c.hipS, beltY + 14], [cx - hp * 1.2 + c.hipS, beltY + 14]], pal.belt, { cel: false, lw: 2 });
    S.shape(g, [[mx + c.hipS * 0.5 - 9, beltY - 5], [mx + c.hipS * 0.5 + 9, beltY - 5], [mx + c.hipS * 0.5 + 9, beltY + 15], [mx + c.hipS * 0.5 - 9, beltY + 15]], "#d8b848", { cel: false, lw: 2 });
  } else {
    S.stroke(g, [[mx, shY + 6], [mx + c.hipS * 0.3, hemY]], st === "A" ? 2 : 3.4, S.ink, 0.9);
    S.shape(g, [[cx - hp * 1.1, hemY - 24], [cx + hp * 1.1, hemY - 24], [cx + hp * 1.1, hemY + 6], [cx - hp * 1.1, hemY + 6]], shade(tcol, 0.84), { cel: false, lw: st === "A" ? 1.6 : 3.2 });
    for (let k = -4; k <= 4; k++) S.stroke(g, [[cx + k * hp * 0.24, hemY - 22], [cx + k * hp * 0.24, hemY + 4]], 1.6, S.ink, 0.35);
    // small service pin on the wearer's left chest (screen right)
    const px = mx + sh * 0.5, py = apY + 30; g.save(); S.shape(g, ell(px, py, 11, 11, 18), pal.pin, { cel: false, lw: st === "A" ? 1.6 : 3 }); S.shape(g, ell(px, py, 4.5, 4.5, 12), shade(pal.pin, 0.7), { cel: false, line: false }); g.restore();
  }
  g.restore();
  // collar
  const cw = T ? neckW * 0.62 : neckW * 0.75;
  for (const s of [-1, 1]) S.shape(g, smoothC([[headC[0] + s * 4, shY - 12], [headC[0] + s * (neckW * 0.72), shY - 16], [headC[0] + s * (neckW * 0.72 + (T ? 24 : 30)), shY + (T ? 14 : 8)], [headC[0] + s * 6, shY + (T ? 34 : 22)]], 4), T ? pal.shirt : shade(pal.jacket, 1.08), { cel: false, lw: st === "A" ? 1.8 : 3.4 }), void cw;

  // ---- arms
  const armLen = (crY + 4 - (shY + 26)) / 0.96;
  const ua = armLen * 0.52, fa = armLen * 0.48, aw0 = c.arm[0] * H, aw1 = c.arm[1] * H;
  const handL = H * (T ? 0.1 : 0.098);
  const Sh = (s: number): P2 => SH(cx + s * (sh - (T ? 4 : 8)), shY + 26);
  const reach = (s: number, dx: number, dy: number, bendOut = 1) => { const Sp = Sh(s), r = ik(Sp, [Sp[0] + s * dx, Sp[1] + armLen * dy], ua, fa, s * bendOut); return { Sp, ...r }; };
  type A = { Sp: P2; E: P2; W: P2; s: number };
  const armL: A = { ...reach(-1, T ? 10 : 18, 0.992), s: -1 }, armR: A = { ...reach(1, T ? 12 : 18, 0.992), s: 1 };
  if (T) { // clipboard arm bent a little: hand at hip front
    const r = reach(-1, 6, 0.96, 1.0); Object.assign(armL, r);
  }
  const sleeveCol = T ? pal.shirt : pal.jacket;
  const drawArm = (a: A) => {
    const sleeveEnd = T ? 0.33 : 1;
    S.shape(g, limb([a.Sp, a.E, a.W], [aw0, (aw0 + aw1) / 2, aw1 * 0.82], sm), T ? skin : sleeveCol, { cel: true });
    if (T) { const e2: P2 = [lerp(a.Sp[0], a.E[0], sleeveEnd * 1.6), lerp(a.Sp[1], a.E[1], sleeveEnd * 1.6)]; S.shape(g, limb([a.Sp, e2], [aw0 * 1.28, aw0 * 1.14], sm), sleeveCol, { cel: true }); }
    else { const q = lerp(0, 1, 0.88), w2: P2 = [lerp(a.E[0], a.W[0], q), lerp(a.E[1], a.W[1], q)]; S.shape(g, limb([w2, a.W], [aw1 * 1.0, aw1 * 0.95], sm), shade(pal.jacket, 0.86), { cel: false, lw: st === "A" ? 1.6 : 3.4 }); }
  };
  const drawHand = (a: A, grip = false) => {
    const dir = Math.atan2(a.W[1] - a.E[1], a.W[0] - a.E[0]), dx = Math.cos(dir), dy = Math.sin(dir), nx = -dy, ny = dx, L = handL, pw = (T ? 0.042 : 0.052) * H, ww = aw1 * 0.78;
    const Pt = (u: number, v: number): P2 => [a.W[0] + dx * u * L + nx * v * pw / 2 * a.s * -1, a.W[1] + dy * u * L + ny * v * pw / 2 * a.s * -1];
    if (grip) { S.shape(g, smoothC([Pt(0, -0.8), Pt(0.45, -1.1), Pt(0.95, -0.9), Pt(1.0, 0.2), Pt(0.9, 1.0), Pt(0.4, 1.1), Pt(0, 0.8)]), skin, { cel: true }); S.stroke(g, [Pt(0.7, -0.9), Pt(0.74, 0.7)], 2.4, S.ink, 0.7); S.stroke(g, [Pt(0.45, -0.95), Pt(0.5, 0.9)], 2.4, S.ink, 0.5); return; }
    const palm = smoothC([[Pt(0, -ww / pw * 0.9)[0], Pt(0, -ww / pw * 0.9)[1]], Pt(0.3, -1.0), Pt(0.78, -0.92), Pt(1.0, -0.4), Pt(1.0, 0.25), Pt(0.82, 0.85), Pt(0.35, 1.0), Pt(0, ww / pw * 0.9)]);
    // thumb on the inner side
    const th = smoothC([Pt(0.15, 0.85), Pt(0.42, 1.05), Pt(0.68, 1.5), Pt(0.58, 1.78), Pt(0.4, 1.4), Pt(0.2, 1.2)]);
    S.shape(g, th, skin, { cel: false, lw: st === "A" ? 1.8 : st === "C" ? 4.5 : 2.4 });
    S.shape(g, palm, skin, { cel: true, lw: st === "A" ? 1.8 : st === "C" ? 4.5 : 2.4 });
    if (st !== "B") { for (const v of [-0.45, 0.0, 0.42]) S.stroke(g, [Pt(0.7, v), Pt(1.0, v * 1.05)], st === "A" ? 1.6 : 3, S.ink, 0.85); }
  };
  // props behind the hand
  const drawClip = (a: A) => { const x = a.W[0] - 4, y = a.W[1]; g.save(); g.translate(x, y); g.rotate(-0.1); S.shape(g, [[-34, -6], [34, -6], [34, 100], [-34, 100]], pal.clip, { cel: true, lw: st === "A" ? 1.8 : st === "C" ? 4.5 : 2.4 }); S.shape(g, [[-26, 6], [26, 6], [26, 92], [-26, 92]], "#fbf8ee", { cel: false, lw: st === "A" ? 1.4 : 3 }); for (let i = 0; i < 4; i++) S.stroke(g, [[-17, 24 + i * 18], [i % 2 ? 6 : 17, 24 + i * 18]], 2.6, st === "B" ? "#7a8aa0" : "#5a6a80", 0.9); S.shape(g, [[-12, -12], [12, -12], [12, 6], [-12, 6]], pal.metal, { cel: false, lw: st === "A" ? 1.6 : 3 }); g.restore(); };
  const drawTape = () => { const x = cx + hp * 1.22 + c.hipS - 20, y = beltY + 2; S.shape(g, smoothC([[x - 22, y], [x + 22, y], [x + 24, y + 50], [x - 24, y + 50]], 3), "#e8c53a", { cel: true, lw: st === "A" ? 1.8 : st === "C" ? 4.2 : 2.4 }); S.shape(g, [[x - 12, y + 12], [x + 12, y + 12], [x + 12, y + 36], [x - 12, y + 36]], "#2b2b30", { cel: false, line: false }); S.stroke(g, [[x - 6, y + 20], [x + 6, y + 20]], 2.4, "#e8c53a"); };
  if (T) { drawArm(armR); drawHand(armR); drawTape(); drawClip(armL); drawArm(armL); drawHand(armL, true); } else { drawArm(armL); drawHand(armL); drawArm(armR); drawHand(armR); }

  // ---- head
  g.save();
  g.translate(headC[0], chin - 14); g.rotate((c.headTilt * Math.PI) / 180); g.translate(-headC[0], -(chin - 14));
  faceAndHat(g, st, who, ex, headC[0], headC[1], hw, hh, skin, pal);
  g.restore();
  void tiltR;
};

// ---------------------------------------------------------------- head, face, hair, hats
const faceAndHat = (g: CanvasRenderingContext2D, st: StyleId, who: Who, ex: Ex, hxc: number, hyc: number, hw: number, hh: number, skin: string, pal: Record<string, string>) => {
  const S = STY[st], sm = S.smooth, T = who === "T", sh = ex === "shocked";
  const X = (a: number) => hxc + a * hw, Y = (b: number) => hyc + b * hh;
  const sc = (p: P2[], n = 5) => (sm ? cmC(p, n) : p);
  const lwk = st === "A" ? 1.7 : st === "C" ? 4.4 : 2.4;
  // ears
  for (const s of [-1, 1]) {
    const e = st === "A" ? [[X(s * 0.5), Y(-0.04)], [X(s * 0.62), Y(0.04)], [X(s * 0.56), Y(0.2)], [X(s * 0.5), Y(0.16)]] as P2[] : ell(X(s * 0.52), Y(0.08), hw * 0.07, hh * 0.1, 18) as P2[];
    S.shape(g, e, shade(skin, 0.97), { cel: false, lw: lwk });
  }
  // head shape
  let head: P2[];
  if (st === "A") head = T ? [[X(0), Y(-0.5)], [X(0.32), Y(-0.42)], [X(0.47), Y(-0.1)], [X(0.4), Y(0.22)], [X(0.17), Y(0.5)], [X(0), Y(0.52)], [X(-0.17), Y(0.5)], [X(-0.4), Y(0.22)], [X(-0.47), Y(-0.1)], [X(-0.32), Y(-0.42)]] : [[X(-0.5), Y(-0.46)], [X(0.5), Y(-0.46)], [X(0.54), Y(-0.04)], [X(0.43), Y(0.3)], [X(0.2), Y(0.5)], [X(-0.2), Y(0.5)], [X(-0.43), Y(0.3)], [X(-0.54), Y(-0.04)]];
  else head = T ? sup(hxc, hyc, hw, hh, 2.1, 2.4, 0.3) : sup(hxc, hyc, hw, hh, 2.8, 3.4, 0.1);
  S.shape(g, head, skin, { cel: true, dir: 1.55 });
  // veteran: neat grey crew cut at the temples (under the hat)
  if (!T) for (const s of [-1, 1]) S.shape(g, sc([[X(s * 0.5), Y(-0.3)], [X(s * 0.43), Y(-0.28)], [X(s * 0.44), Y(0.0)], [X(s * 0.51), Y(0.06)]], 3), pal.hair, { cel: false, lw: lwk * 0.8 });
  // cheeks
  if (st === "B") for (const s of [-1, 1]) { const gx = X(s * 0.28), gy = Y(0.2), gr = g.createRadialGradient(gx, gy, 0, gx, gy, hw * 0.16); gr.addColorStop(0, "rgba(226,110,100,0.5)"); gr.addColorStop(1, "rgba(226,110,100,0)"); g.fillStyle = gr; g.fillRect(gx - hw * 0.2, gy - hw * 0.2, hw * 0.4, hw * 0.4); }
  // nose
  const nY = Y(0.17);
  if (st === "A") { S.shape(g, [[X(0.0), Y(-0.06)], [X(0.07), Y(0.2)], [X(0.0), Y(0.27)], [X(-0.07), Y(0.24)]], shade(skin, 0.94), { cel: false, lw: 1.5 }); }
  else if (st === "B") { S.stroke(g, [[X(-0.02), Y(0.0)], [X(-0.06), Y(0.18)], [X(0.0), Y(0.23)], [X(0.07), Y(0.2)]], 2.4, mix(skin, "#6a3a30", 0.6), 0.8); g.fillStyle = "rgba(255,240,220,0.45)"; g.beginPath(); g.ellipse(X(-0.02), Y(0.15), hw * 0.025, hh * 0.04, 0, 0, 6.3); g.fill(); }
  else { S.stroke(g, [[X(-0.01), Y(0.02)], [X(-0.07), Y(0.2)], [X(0.0), Y(0.24)], [X(0.08), Y(0.2)]], 4.2, "#2b2230"); }
  void nY;
  // eyes + brows
  const eyeY = Y(T ? 0.0 : 0.02), eX = hw * 0.215, browC = T ? pal.hairT : pal.hair;
  const eyeC = (s: number) => {
    const ex0 = hxc + s * eX;
    if (st === "A") {
      const ew = hw * 0.11, eh = sh ? hh * 0.05 : hh * 0.028;
      S.shape(g, [[ex0 - ew, eyeY], [ex0, eyeY - eh], [ex0 + ew, eyeY], [ex0, eyeY + eh * 0.9]], "#f7efd8", { cel: false, lw: 1.6 });
      g.fillStyle = "#2b2220"; g.beginPath(); g.arc(ex0 + s * 0.8, eyeY, sh ? 3 : 4.6, 0, 6.3); g.fill();
      S.stroke(g, [[ex0 - ew * 1.05, eyeY - 1], [ex0, eyeY - eh * 1.15], [ex0 + ew * 1.05, eyeY - 1]], 2.6);
      const br = sh ? -hh * 0.095 : -hh * 0.058; S.stroke(g, sh ? [[ex0 - s * ew * 1.0, eyeY + br + 3], [ex0, eyeY + br - 4], [ex0 + s * ew * 1.15, eyeY + br + 3]] : [[ex0 - s * ew * 1.0, eyeY + br + 3], [ex0 + s * ew * 1.15, eyeY + br]], T ? 2.4 : 4.2, browC);
    } else if (st === "B") {
      g.fillStyle = "#3a2528"; g.beginPath(); g.arc(ex0, eyeY, hw * (sh ? 0.036 : 0.03), 0, 6.3); g.fill(); g.fillStyle = "rgba(255,255,255,0.85)"; g.beginPath(); g.arc(ex0 - 1.6, eyeY - 1.8, 1.9, 0, 6.3); g.fill();
      S.stroke(g, [[ex0 - hw * 0.07, eyeY - hh * 0.04], [ex0, eyeY - hh * 0.052], [ex0 + hw * 0.07, eyeY - hh * 0.04]], 1.8, "#5a3a34", 0.55);
      const br = sh ? -hh * 0.12 : -hh * 0.085; S.stroke(g, [[ex0 - s * hw * 0.09, eyeY + br + (sh ? 0 : 3)], [ex0, eyeY + br - 3], [ex0 + s * hw * 0.1, eyeY + br + (sh ? 1 : 2)]], T ? 3.2 : 6, mix(browC, "#4a3028", 0.3), 0.9);
    } else {
      const ew = hw * 0.125, eh = sh ? hh * 0.085 : hh * 0.048;
      const up: P2[] = cmO([[ex0 - ew, eyeY + 3], [ex0 - ew * 0.2, eyeY - eh * 1.5], [ex0 + ew * 0.7, eyeY - eh * 1.2], [ex0 + ew, eyeY + 2]], 8), lo: P2[] = cmO([[ex0 + ew, eyeY + 2], [ex0 + ew * 0.1, eyeY + eh * 1.4], [ex0 - ew, eyeY + 3]], 8);
      const almond = [...up, ...lo];
      g.save(); path(g, almond); g.fillStyle = "#fbfcff"; g.fill(); g.clip();
      g.fillStyle = "#4a2f22"; g.beginPath(); g.arc(ex0 + s * 1.5, eyeY + 1, Math.min(ew * 0.62, eh * 2.0), 0, 6.3); g.fill(); g.fillStyle = "#15101a"; g.beginPath(); g.arc(ex0 + s * 1.5, eyeY + 1, Math.min(ew * 0.34, eh * 1.1), 0, 6.3); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(ex0 + s * 1.5 - 3, eyeY - 3, 2.8, 0, 6.3); g.fill();
      g.fillStyle = "rgba(60,40,120,0.18)"; g.fillRect(ex0 - ew, eyeY - eh * 1.6, ew * 2, eh * 0.9);
      g.restore();
      S.stroke(g, up, 4.6, "#2b2230"); S.stroke(g, lo.slice(0, Math.floor(lo.length * 0.5)), 2.2, "#2b2230", 0.7);
      const by = eyeY - (sh ? hh * 0.15 : hh * 0.1);
      const bs = T ? 5.5 : 9; g.save(); g.fillStyle = browC; g.strokeStyle = browC; g.lineCap = "round"; g.lineWidth = bs; g.beginPath(); g.moveTo(ex0 - s * ew * 1.0, by + (sh ? 3 : 5)); g.quadraticCurveTo(ex0, by - (sh ? 8 : 3), ex0 + s * ew * 1.15, by + (sh ? 2 : 3)); g.stroke(); g.restore();
    }
  };
  eyeC(-1); eyeC(1);
  // glasses (Thornton)
  if (T) {
    const gw = hw * (st === "A" ? 0.3 : 0.31), gh = hh * (st === "A" ? 0.15 : 0.2), gy = eyeY + 1;
    for (const s of [-1, 1]) {
      const gx = hxc + s * eX;
      const lens = st === "B" ? ell(gx, gy, gw * 0.52, gh * 0.58, 26) : sc([[gx - gw / 2, gy - gh / 2], [gx + gw / 2, gy - gh / 2], [gx + gw / 2, gy + gh / 2], [gx - gw / 2, gy + gh / 2]], 3);
      g.save(); path(g, lens); g.fillStyle = "rgba(210,236,255,0.22)"; g.fill(); g.restore();
      S.stroke(g, [...lens, lens[0]], st === "C" ? 5.2 : st === "A" ? 2.2 : 2.8, pal.glass);
      S.stroke(g, [[gx - gw * 0.34, gy - gh * 0.28], [gx - gw * 0.14, gy - gh * 0.4]], 3, "rgba(255,255,255,0.8)");
    }
    S.stroke(g, [[hxc - eX + hw * 0.16, gy - 2], [hxc + eX - hw * 0.16, gy - 2]], st === "C" ? 4.5 : 2.2, pal.glass);
    for (const s of [-1, 1]) S.stroke(g, [[hxc + s * (eX + hw * 0.15), gy - 2], [hxc + s * hw * 0.5, gy - 4]], st === "C" ? 4 : 2, pal.glass);
  }
  // mouth
  const mY = Y(T ? 0.34 : 0.36), mw = hw * (T ? 0.13 : 0.15);
  const openM = () => { const mp = sh ? ell(hxc, mY + 8, hw * 0.065, hh * 0.075, 20) : []; S.shape(g, mp, "#6a2430", { cel: false, lw: lwk }); if (st === "C") { g.save(); path(g, mp); g.clip(); g.fillStyle = "#e46c78"; g.beginPath(); g.ellipse(hxc, mY + hh * 0.1, hw * 0.05, hh * 0.04, 0, 0, 6.3); g.fill(); g.restore(); } };
  if (sh) openM();
  else if (st === "A") S.stroke(g, [[hxc - mw, mY + 1], [hxc, mY + 3], [hxc + mw * 1.1, mY - 1]], 2.6);
  else if (st === "B") S.stroke(g, [[hxc - mw, mY], [hxc - mw * 0.3, mY + 3], [hxc + mw * 0.4, mY + 3], [hxc + mw, mY - 1]], 2.6, mix(skin, "#9a3a40", 0.7), 0.9);
  else S.stroke(g, cmO([[hxc - mw, mY], [hxc, mY + 4], [hxc + mw * 1.05, mY - 1]], 6), 4.4);
  // veteran: neat trimmed moustache
  if (!T) { const my = Y(0.28), mo = sc([[X(-0.2), my + 4], [X(-0.12), my - 8], [X(0), my - 4], [X(0.12), my - 8], [X(0.2), my + 4], [X(0.1), my + 12], [X(-0.1), my + 12]], 3); S.shape(g, mo, pal.hair, { cel: false, lw: lwk }); }
  // hats
  const base = T ? pal.hat : pal.hatV, lw2 = lwk;
  if (T) {
    const brimY = Y(-0.28), topY = Y(-0.5) - hh * 0.26;
    const dome = st === "A" ? [[X(-0.55), brimY], [X(-0.44), topY + hh * 0.12], [X(-0.2), topY], [X(0.2), topY], [X(0.44), topY + hh * 0.12], [X(0.55), brimY]] as P2[] : cmC([[X(-0.56), brimY], [X(-0.5), brimY - hh * 0.14], [X(-0.34), topY + hh * 0.06], [X(0), topY], [X(0.34), topY + hh * 0.06], [X(0.5), brimY - hh * 0.14], [X(0.56), brimY], [X(0), brimY + 4]], 5);
    S.shape(g, dome, base, { cel: true });
    S.shape(g, sc([[X(-0.08), topY + 2], [X(0.08), topY + 2], [X(0.09), brimY], [X(-0.09), brimY]], 3), shade(base, 0.93), { cel: false, lw: lw2 * 0.8 });
    const brim = sc([[X(-0.74), brimY - 2], [X(0.74), brimY - 2], [X(0.68), brimY + hh * 0.07], [X(-0.68), brimY + hh * 0.07]], 4);
    S.shape(g, brim, shade(base, 0.96), { cel: true });
    if (st !== "A") { g.save(); g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.ellipse(X(-0.26), topY + hh * 0.2, hw * 0.07, hh * 0.035, -0.5, 0, 6.3); g.fill(); g.restore(); }
  } else {
    const brimT = Y(-0.36), topY = Y(-0.5) - hh * 0.22;
    const crown = st === "A" ? [[X(-0.5), brimT], [X(-0.4), topY], [X(0.4), topY], [X(0.5), brimT]] as P2[] : cmC([[X(-0.52), brimT], [X(-0.46), topY + hh * 0.06], [X(0), topY - 4], [X(0.46), topY + hh * 0.06], [X(0.52), brimT], [X(0), brimT + 4]], 5);
    S.shape(g, crown, base, { cel: true });
    S.shape(g, [[X(-0.5), brimT - hh * 0.07], [X(0.5), brimT - hh * 0.07], [X(0.51), brimT + 2], [X(-0.51), brimT + 2]], shade(base, 0.8), { cel: false, lw: lw2 * 0.8 });
    const brim = sc([[X(-0.58), brimT - 2], [X(0.58), brimT - 2], [X(0.93), brimT + hh * 0.1], [X(0.84), brimT + hh * 0.18], [X(0.4), brimT + hh * 0.14], [X(0), brimT + hh * 0.12], [X(-0.4), brimT + hh * 0.14], [X(-0.84), brimT + hh * 0.18], [X(-0.93), brimT + hh * 0.1]], 4);
    S.shape(g, brim, shade(base, 1.04), { cel: true });
    if (st !== "A") for (let i = -5; i <= 5; i++) S.stroke(g, [[X(i * 0.09), brimT + hh * 0.05], [X(i * 0.09 + 0.03), brimT + hh * 0.07]], 1.8, shade(base, 0.6), 0.7);
    S.stroke(g, [[X(-0.4), topY + 6], [X(0.4), topY + 6]], 1.6, shade(base, 0.7), 0.4);
  }
};

// ---------------------------------------------------------------- review sheets
const BG: Record<StyleId, string> = { A: "#efe5c9", B: "#f3e6cd", C: "#d9ecf7" };
const NAME: Record<StyleId, string> = { A: "A  1970 MID-CENTURY GRAPHIC", B: "B  SOFT STORYBOOK GOUACHE", C: "C  CLEAN MODERN TV CARTOON" };
const render = (st: StyleId, who: Who, ex: Ex): HTMLCanvasElement => { const cv = document.createElement("canvas"); cv.width = 600; cv.height = 1000; drawSample(cv.getContext("2d")!, st, who, ex); return cv; };
const headCrop = (g: CanvasRenderingContext2D, st: StyleId, who: Who, ex: Ex, ox: number, oy: number, S: number) => {
  const c = CFG[st][who], H = c.H, hh = H / c.n, chin = 975 - H + hh, hyc = chin - hh / 2, src = render(st, who, ex), z = S / (hh * 1.9);
  g.save(); g.beginPath(); g.rect(ox, oy, S, S); g.clip(); g.fillStyle = BG[st]; g.fillRect(ox, oy, S, S);
  g.drawImage(src, 0, 0, 600, 1000, ox + S / 2 - 300 * z - (c.shS * 1.5) * z, oy + S / 2 - (hyc - hh * 0.08) * z, 600 * z, 1000 * z); g.restore();
  g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1; g.strokeRect(ox + 0.5, oy + 0.5, S - 1, S - 1);
};
(globalThis as any).__styles = (name: string) => {
  const cv = document.getElementById("c") as HTMLCanvasElement;
  if (name === "compare") {
    cv.width = 1980; cv.height = 660; const g = cv.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, 1980, 660);
    (["A", "B", "C"] as StyleId[]).forEach((st, i) => { const ox = i * 660; g.fillStyle = BG[st]; g.fillRect(ox, 0, 660, 660); const k = 0.6; (["T", "V"] as Who[]).forEach((w, j) => g.drawImage(render(st, w, "neutral"), 0, 0, 600, 1000, ox + 30 + j * 300, 40, 600 * k, 1000 * k));
      g.fillStyle = "#2a2230"; g.font = "bold 22px Arial"; g.fillText(NAME[st], ox + 20, 30); });
    return;
  }
  const st = name as StyleId; cv.width = 1830; cv.height = 920; const g = cv.getContext("2d")!;
  g.fillStyle = BG[st]; g.fillRect(0, 0, 1830, 920);
  (["T", "V"] as Who[]).forEach((w, j) => g.drawImage(render(st, w, "neutral"), 0, 0, 600, 1000, 20 + j * 500, 10, 540, 900));
  const S = 340;
  (["T", "V"] as Who[]).forEach((w, j) => (["neutral", "shocked"] as Ex[]).forEach((e, i) => headCrop(g, st, w, e, 1070 + i * (S + 8), 70 + j * (S + 8), S)));
  g.fillStyle = "#2a2230"; g.font = "bold 24px Arial"; g.fillText(NAME[st], 1070, 40);
  g.font = "16px Arial"; g.fillText("neutral", 1070, 66); g.fillText("shocked", 1070 + S + 8, 66);
};
