// "Premium stickman" sample cast (SAMPLE ONLY - not used by the film). 600x1000 card, soles at y=975.
// Tapered curved single strokes, big round head, one signature colour item per character, warm rim light + soft shadow.
import type { Pen } from "./toon";

type P2 = [number, number];
const INK = "#2a2330", RIM = "rgba(255,208,146,0.72)";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export type ExprS = "neutral" | "happy" | "grin" | "shocked" | "gag" | "sad" | "proud" | "worried" | "angry" | "scream";
export type ArmS = { a?: P2; h?: P2; hint?: P2; hold?: "dot" | "thumbs" | "palm"; prop?: "clip" | "mic" | "micDrop" | "keys" | "umbOpen" | "umbClosed" };
export type PoseS = {
  expr?: ExprS; look?: P2; tilt?: number; lean?: number; bow?: number; hipX?: number; hipLift?: number;
  L?: ArmS; R?: ArmS; fL?: P2; fR?: P2; kL?: P2; kR?: P2; talk?: number; hatUp?: boolean;
};
export type DS = { id: string; name: string; Ll: number; Lt: number; R: number; lw: number; tw: number; round?: boolean; skin: string; shade: string };

export const DSs: Record<string, DS> = {
  thornton: { id: "thornton", name: "THORNTON", Ll: 365, Lt: 255, R: 100, lw: 28, tw: 36, skin: "#fbe9d4", shade: "#ebc9a8" },
  veteran: { id: "veteran", name: "VETERAN", Ll: 205, Lt: 165, R: 92, lw: 34, tw: 50, skin: "#f6dfc4", shade: "#e2b78f" },
  reporter: { id: "reporter", name: "REPORTER", Ll: 315, Lt: 222, R: 95, lw: 29, tw: 38, skin: "#f3d2b0", shade: "#dcab82" },
  salesman: { id: "salesman", name: "SALESMAN", Ll: 275, Lt: 215, R: 97, lw: 30, tw: 32, round: true, skin: "#fbe3cc", shade: "#e8bd98" },
  lady: { id: "lady", name: "UMBRELLA LADY", Ll: 300, Lt: 215, R: 93, lw: 27, tw: 34, skin: "#e9bd96", shade: "#cf9870" },
};
const SHOE: Record<string, string> = { thornton: "#5a3a28", veteran: "#3f4a26", reporter: "#6a4328", salesman: "#9a2e26", lady: "#176f70" };

// ---------------------------------------------------------------- geometry helpers
const cr = (pts: P2[], n = 12): P2[] => {
  const p = [pts[0], ...pts, pts[pts.length - 1]], out: P2[] = [];
  for (let i = 1; i < p.length - 2; i++) for (let k = 0; k < n; k++) {
    const t = k / n, t2 = t * t, t3 = t2 * t;
    out.push([0, 1].map((j) => 0.5 * (2 * p[i][j] + (-p[i - 1][j] + p[i + 1][j]) * t + (2 * p[i - 1][j] - 5 * p[i][j] + 4 * p[i + 1][j] - p[i + 2][j]) * t2 + (-p[i - 1][j] + 3 * p[i][j] - 3 * p[i + 1][j] + p[i + 2][j]) * t3)) as P2);
  }
  out.push(pts[pts.length - 1]); return out;
};
const ik = (A: P2, B: P2, l1: number, l2: number, hint: P2, bowMin: number): P2 => {
  let dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1; const dm = l1 + l2 - 0.5; if (d > dm) { dx *= dm / d; dy *= dm / d; d = dm; }
  const ux = dx / d, uy = dy / d, a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.max(Math.sqrt(Math.max(l1 * l1 - a * a, 0)), bowMin);
  let px = -uy, py = ux; if (px * hint[0] + py * hint[1] < 0) { px = -px; py = -py; }
  return [A[0] + ux * a + px * h, A[1] + uy * a + py * h];
};
type WF = (t: number) => number;
const taper = (g: CanvasRenderingContext2D, pts: P2[], wf: WF, col = INK, rim = true) => {
  const n = pts.length, Lp: P2[] = [], Rp: P2[] = [], Ns: P2[] = [], Ws: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n - 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const w = wf(i / (n - 1)) / 2, nx = -ty, ny = tx; Ns.push([nx, ny]); Ws.push(w);
    Lp.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); Rp.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  g.fillStyle = col; g.beginPath(); g.moveTo(Lp[0][0], Lp[0][1]); for (const p of Lp) g.lineTo(p[0], p[1]); for (let i = n - 1; i >= 0; i--) g.lineTo(Rp[i][0], Rp[i][1]); g.closePath(); g.fill();
  for (const i of [0, n - 1]) { g.beginPath(); g.arc(pts[i][0], pts[i][1], Ws[i], 0, 6.2832); g.fill(); }
  if (rim && col === INK) {
    g.save(); g.strokeStyle = RIM; g.lineWidth = 3; g.lineCap = "round"; g.lineJoin = "round";
    let on = false; g.beginPath();
    for (let i = 1; i < n - 1; i++) {
      let [nx, ny] = Ns[i]; if (nx * -0.7 + ny * -0.7 < 0) { nx = -nx; ny = -ny; }
      if (Ws[i] < 6) { on = false; continue; }
      const px = pts[i][0] + nx * (Ws[i] - 4.6), py = pts[i][1] + ny * (Ws[i] - 4.6);
      if (!on) { g.moveTo(px, py); on = true; } else g.lineTo(px, py);
    }
    g.stroke(); g.restore();
  }
};
const poly = (g: CanvasRenderingContext2D, pts: P2[], fill: string, lw = 5.5, close = true) => {
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); }
};
const ellp = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, lw = 5.5, rot = 0) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 6.2832); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
};
// ---------------------------------------------------------------- layout
export const layoutS = (d: DS, p: PoseS) => {
  const cx = 300, sole = 975, FH = 13, R = d.R;
  const hipY = sole - FH - d.Ll - (p.hipLift ?? 0);
  const Hp: P2 = [cx + (p.hipX ?? 0), hipY], Np: P2 = [Hp[0] + (p.lean ?? 0), hipY - d.Lt];
  const M: P2 = [(Hp[0] + Np[0]) / 2 + (p.bow ?? 0), (Hp[1] + Np[1]) / 2];
  const spine = cr([Hp, M, Np], 14), at = (f: number): P2 => spine[Math.round(clamp(f, 0, 1) * (spine.length - 1))];
  const S0 = at(0.88), Hc: P2 = [Np[0] + Math.sin(((p.tilt ?? 0) * Math.PI) / 180) * R * 0.88, Np[1] - Math.cos(((p.tilt ?? 0) * Math.PI) / 180) * R * 0.88];
  const A = 0.86 * d.Lt + 0.32 * d.Ll;
  return { cx, sole, FH, R, Hp, Np, spine, at, S0, Hc, A };
};
export const headCenterS = (d: DS, p: PoseS): [number, number, number] => { const L = layoutS(d, p); return [L.Hc[0], L.Hc[1], d.R]; };

// ---------------------------------------------------------------- faces
type ED = { bl: number; bt: number; es: number; m: string; sweat?: boolean; tear?: boolean; green?: boolean; lid?: number; shut?: boolean; blush?: boolean };
const EX: Record<ExprS, ED> = {
  neutral: { bl: 0, bt: 0, es: 1, m: "flat" },
  happy: { bl: 7, bt: 3, es: 0.95, m: "smile", blush: true },
  grin: { bl: 12, bt: 4, es: 1, m: "grin", blush: true },
  shocked: { bl: 30, bt: 6, es: 1.3, m: "O" },
  gag: { bl: -2, bt: 14, es: 0.9, m: "gag", green: true, shut: true },
  sad: { bl: 2, bt: 26, es: 1, m: "frown", tear: true },
  proud: { bl: 9, bt: -12, es: 0.95, m: "smirk", lid: 0.38, blush: true },
  worried: { bl: 15, bt: 26, es: 1.1, m: "wobble", sweat: true },
  angry: { bl: -4, bt: -28, es: 0.95, m: "frown2", lid: 0.2 },
  scream: { bl: 30, bt: 10, es: 1.35, m: "scream" },
};

const drawHeadFace = (g: CanvasRenderingContext2D, d: DS, p: PoseS, R: number) => {
  const ed = EX[p.expr ?? "neutral"], look = p.look ?? [0, 0];
  // head disc: base shade, lit disc shifted up-left, outline, warm rim arc
  const disc = () => { g.beginPath(); g.arc(0, 0, R, 0, 6.2832); };
  g.save(); disc(); g.clip(); g.fillStyle = d.shade; g.fillRect(-R, -R, R * 2, R * 2);
  g.fillStyle = d.skin; g.beginPath(); g.arc(-R * 0.1, -R * 0.1, R * 0.98, 0, 6.2832); g.fill();
  if (ed.green) { const gr = g.createLinearGradient(0, -R * 0.1, 0, R); gr.addColorStop(0, "rgba(140,205,95,0)"); gr.addColorStop(1, "rgba(125,195,85,0.5)"); g.fillStyle = gr; g.fillRect(-R, -R, R * 2, R * 2); }
  if (ed.blush) { g.fillStyle = "rgba(240,120,110,0.28)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * R * 0.58, R * 0.3, R * 0.15, R * 0.09, 0, 0, 6.3); g.fill(); } }
  g.restore();
  disc(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
  g.save(); g.strokeStyle = RIM; g.lineWidth = 3.4; g.lineCap = "round"; g.beginPath(); g.arc(0, 0, R - 7, Math.PI * 0.82, Math.PI * 1.42); g.stroke(); g.restore();
  // eyes
  const ex = R * 0.36, ey = -R * 0.04, rx = R * 0.095 * ed.es, ry = R * 0.14 * ed.es;
  for (const s of [-1, 1]) {
    if (ed.shut) { g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(s * ex - rx * 1.5, ey + 4); g.quadraticCurveTo(s * ex, ey - 12, s * ex + rx * 1.5, ey + 4); g.stroke(); continue; }
    g.save(); g.fillStyle = INK; g.beginPath(); g.ellipse(s * ex + look[0] * 4, ey + look[1] * 4, rx, ry, 0, 0, 6.3); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(s * ex + look[0] * 4 - rx * 0.32, ey + look[1] * 4 - ry * 0.4, rx * 0.36, 0, 6.3); g.fill(); g.beginPath(); g.arc(s * ex + look[0] * 4 + rx * 0.35, ey + look[1] * 4 + ry * 0.35, rx * 0.16, 0, 6.3); g.fill();
    if (ed.lid) { g.fillStyle = d.skin; g.beginPath(); g.rect(s * ex - rx * 1.5, ey - ry * 1.4, rx * 3, ry * (1.4 + (ed.lid * 2 - 1))); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(s * ex - rx * 1.2, ey - ry + ry * 2 * ed.lid); g.lineTo(s * ex + rx * 1.2, ey - ry + ry * 2 * ed.lid); g.stroke(); }
    g.restore();
  }
  // brows
  for (const s of [-1, 1]) {
    const by = ey - ry - R * 0.12 - ed.bl * 0.55, tin = ed.bt * 0.55, tout = ed.bt * -0.15;
    const pts: P2[] = [[s * R * 0.13, by - tin], [s * R * 0.34, by - (tin + tout) / 2 - 5 - Math.abs(ed.bl) * 0.1], [s * R * 0.58, by - tout]];
    taper(g, cr(pts, 8), (t) => lerp(10, 6.5, t), INK, false);
  }
  // sweat / tear
  if (ed.sweat) { g.fillStyle = "#9fd8f2"; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(R * 0.78, -R * 0.62); g.quadraticCurveTo(R * 0.95, -R * 0.4, R * 0.78, -R * 0.3); g.quadraticCurveTo(R * 0.6, -R * 0.4, R * 0.78, -R * 0.62); g.fill(); g.stroke(); }
  if (ed.tear) { g.fillStyle = "#9fd8f2"; g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-ex, ey + ry); g.quadraticCurveTo(-ex - 10, ey + ry + 28, -ex, ey + ry + 36); g.quadraticCurveTo(-ex + 10, ey + ry + 28, -ex, ey + ry); g.fill(); g.stroke(); }
  // mouth
  const my = R * 0.5, mw = R * 0.3; g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = "round"; g.lineJoin = "round";
  const talk = p.talk ?? 0;
  const open = (w: number, h: number, tongue = true) => {
    g.beginPath(); g.moveTo(-w, my - h * 0.2); g.quadraticCurveTo(0, my - h * 0.5, w, my - h * 0.2); g.quadraticCurveTo(w * 0.9, my + h, 0, my + h); g.quadraticCurveTo(-w * 0.9, my + h, -w, my - h * 0.2); g.closePath();
    g.fillStyle = "#6a2332"; g.fill(); if (tongue) { g.save(); g.clip(); g.fillStyle = "#ee7a86"; g.beginPath(); g.ellipse(0, my + h * 0.95, w * 0.62, h * 0.5, 0, 0, 6.3); g.fill(); g.restore(); } g.stroke();
  };
  if (talk > 0.05 && ed.m !== "O" && ed.m !== "scream") open(mw * 0.8, R * (0.08 + 0.2 * talk));
  else switch (ed.m) {
    case "flat": g.beginPath(); g.moveTo(-mw * 0.8, my); g.quadraticCurveTo(0, my + 3, mw * 0.8, my - 1); g.stroke(); break;
    case "smile": g.beginPath(); g.moveTo(-mw, my - 4); g.quadraticCurveTo(0, my + R * 0.24, mw, my - 4); g.stroke(); break;
    case "grin": open(mw * 1.15, R * 0.2); break;
    case "O": g.beginPath(); g.ellipse(0, my + 6, R * 0.1, R * 0.15, 0, 0, 6.3); g.fillStyle = "#6a2332"; g.fill(); g.stroke(); break;
    case "scream": open(mw * 1.05, R * 0.34); break;
    case "frown": g.beginPath(); g.moveTo(-mw * 0.9, my + 12); g.quadraticCurveTo(0, my - 14, mw * 0.9, my + 12); g.stroke(); break;
    case "frown2": g.beginPath(); g.moveTo(-mw * 0.8, my + 8); g.quadraticCurveTo(0, my - 6, mw * 0.8, my + 8); g.stroke(); break;
    case "smirk": g.beginPath(); g.moveTo(-mw * 0.7, my + 2); g.quadraticCurveTo(mw * 0.2, my + 8, mw * 0.95, my - 12); g.stroke(); g.beginPath(); g.moveTo(mw * 0.95, my - 12); g.lineTo(mw * 1.05, my - 20); g.lineWidth = 4; g.stroke(); break;
    case "wobble": g.beginPath(); g.moveTo(-mw * 0.9, my + 6); for (let i = 0; i <= 6; i++) g.lineTo(-mw * 0.9 + (i / 6) * mw * 1.8, my + 6 + (i % 2 ? -7 : 5)); g.stroke(); break;
    case "gag": g.beginPath(); g.moveTo(-mw * 0.9, my); for (let i = 0; i <= 6; i++) g.lineTo(-mw * 0.9 + (i / 6) * mw * 1.8, my + (i % 2 ? -6 : 6)); g.stroke(); g.fillStyle = "#ee7a86"; g.beginPath(); g.ellipse(mw * 0.3, my + 18, 12, 18, 0, 0, 6.3); g.fill(); g.stroke(); break;
  }
};

// ---------------------------------------------------------------- hats & signature head items (head-local frame, origin = head centre)
const headItems = (g: CanvasRenderingContext2D, d: DS, R: number, expr: ExprS, front: boolean, hatUp = false) => {
  const id = d.id;
  if (hatUp && id === "veteran" && front) { g.save(); g.translate(R * 0.1, -R * 0.3); g.rotate(-0.14); }
  if (front && id === "reporter") { // curly tuft behind/above
      const cs: P2[] = [[-0.66, -0.52], [-0.45, -0.82], [-0.14, -0.96], [0.2, -0.94], [0.5, -0.8], [0.68, -0.5], [-0.3, -0.68], [0.05, -0.74], [0.38, -0.66]];
      for (const c of cs) ellp(g, c[0] * R, c[1] * R, R * 0.27, R * 0.25, "#6b3f22", 5.5);
      for (const c of cs) { g.fillStyle = "#6b3f22"; g.beginPath(); g.arc(c[0] * R, c[1] * R, R * 0.245, 0, 6.3); g.fill(); }
      g.fillStyle = "#4e2c16"; for (const c of cs.slice(4)) { g.beginPath(); g.arc(c[0] * R + 5, c[1] * R + 6, R * 0.17, 0, 6.3); g.fill(); }
      g.strokeStyle = "rgba(255,210,150,0.6)"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.arc(-0.1 * R, -0.5 * R, R * 0.62, Math.PI * 1.08, Math.PI * 1.4); g.stroke();
  }
  if (!front) return;
  if (id === "thornton") {
    // hard hat: dome, brim, ridge
    const dome = () => { g.beginPath(); g.moveTo(-R * 0.98, -R * 0.36); g.bezierCurveTo(-R * 1.0, -R * 1.18, R * 1.0, -R * 1.18, R * 0.98, -R * 0.36); g.closePath(); };
    g.save(); dome(); g.clip(); g.fillStyle = "#d9dee8"; g.fillRect(-R * 1.2, -R * 1.3, R * 2.4, R); g.fillStyle = "#fbfbf6"; g.beginPath(); g.ellipse(-R * 0.2, -R * 0.78, R * 0.85, R * 0.6, 0, 0, 6.3); g.fill();
    g.fillStyle = "#e9edf4"; g.fillRect(-R * 0.12, -R * 1.3, R * 0.24, R); g.restore();
    g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = "round"; dome(); g.stroke();
    g.beginPath(); g.moveTo(-R * 0.12, -R * 1.02); g.lineTo(-R * 0.12, -R * 0.4); g.moveTo(R * 0.12, -R * 1.02); g.lineTo(R * 0.12, -R * 0.4); g.lineWidth = 4.5; g.stroke();
    g.save(); g.fillStyle = "#fbfbf6"; g.beginPath(); g.ellipse(0, -R * 0.34, R * 1.22, R * 0.15, 0, 0, 6.3); g.fill(); g.clip(); g.fillStyle = "#d9dee8"; g.fillRect(-R * 1.4, -R * 0.34, R * 2.8, R * 0.3); g.restore();
    ellp(g, 0, -R * 0.34, R * 1.22, R * 0.15, "", 6);
    g.strokeStyle = RIM; g.lineWidth = 3; g.beginPath(); g.arc(0, -R * 0.4, R * 0.86, Math.PI * 1.1, Math.PI * 1.34); g.stroke();
    // round glasses
    for (const s of [-1, 1]) { ellp(g, s * R * 0.36, -R * 0.04, R * 0.25, R * 0.25, "rgba(255,255,255,0.16)", 5); }
    g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(-R * 0.11, -R * 0.06); g.quadraticCurveTo(0, -R * 0.14, R * 0.11, -R * 0.06); g.moveTo(-R * 0.61, -R * 0.06); g.lineTo(-R * 0.97, -R * 0.12); g.moveTo(R * 0.61, -R * 0.06); g.lineTo(R * 0.97, -R * 0.12); g.stroke();
  } else if (id === "veteran") {
    const crown = () => { g.beginPath(); g.moveTo(-R * 0.82, -R * 0.4); g.quadraticCurveTo(-R * 0.84, -R * 1.12, -R * 0.4, -R * 1.14); g.lineTo(R * 0.4, -R * 1.14); g.quadraticCurveTo(R * 0.84, -R * 1.12, R * 0.82, -R * 0.4); g.closePath(); };
    const brim = () => { g.beginPath(); g.moveTo(-R * 1.3, -R * 0.26); g.quadraticCurveTo(-R * 1.0, -R * 0.62, -R * 0.78, -R * 0.44); g.lineTo(R * 0.78, -R * 0.44); g.quadraticCurveTo(R * 1.0, -R * 0.62, R * 1.3, -R * 0.26); g.quadraticCurveTo(0, -R * 0.1, -R * 1.3, -R * 0.26); g.closePath(); };
    g.save(); crown(); g.clip(); g.fillStyle = "#566130"; g.fillRect(-R, -R * 1.3, R * 2, R); g.fillStyle = "#6f7c3c"; g.beginPath(); g.ellipse(-R * 0.18, -R * 0.8, R * 0.75, R * 0.5, 0, 0, 6.3); g.fill(); g.fillStyle = "#4a5429"; g.fillRect(-R, -R * 0.58, R * 2, R * 0.14); g.restore();
    g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = "round"; crown(); g.stroke();
    g.save(); brim(); g.fillStyle = "#6f7c3c"; g.fill(); g.clip(); g.fillStyle = "#566130"; g.fillRect(-R * 1.4, -R * 0.36, R * 2.8, R * 0.3); g.restore(); brim(); g.stroke();
    g.strokeStyle = RIM; g.lineWidth = 3; g.beginPath(); g.moveTo(-R * 0.76, -R * 0.62); g.quadraticCurveTo(-R * 0.7, -R * 1.04, -R * 0.42, -R * 1.06); g.stroke();
    if (hatUp) g.restore();
    // grey moustache
    const mo = (s: number) => { g.beginPath(); g.moveTo(0, R * 0.3); g.quadraticCurveTo(s * R * 0.18, R * 0.2, s * R * 0.42, R * 0.34); g.quadraticCurveTo(s * R * 0.34, R * 0.46, s * R * 0.1, R * 0.4); g.closePath(); };
    for (const s of [-1, 1]) { mo(s); g.fillStyle = "#d3d3d8"; g.fill(); g.strokeStyle = INK; g.lineWidth = 4.5; g.stroke(); }
  } else if (id === "salesman") {
    const crown = () => { g.beginPath(); g.moveTo(-R * 0.62, -R * 0.45); g.lineTo(-R * 0.6, -R * 0.98); g.quadraticCurveTo(0, -R * 1.06, R * 0.6, -R * 0.98); g.lineTo(R * 0.62, -R * 0.45); g.closePath(); };
    g.save(); crown(); g.clip(); g.fillStyle = "#c9ad5c"; g.fillRect(-R, -R * 1.2, R * 2, R); g.fillStyle = "#ecd48c"; g.beginPath(); g.ellipse(-R * 0.15, -R * 0.78, R * 0.55, R * 0.4, 0, 0, 6.3); g.fill();
    g.fillStyle = "#cf3a2f"; g.fillRect(-R, -R * 0.66, R * 2, R * 0.2); g.fillStyle = "#a82a22"; g.fillRect(R * 0.1, -R * 0.66, R, R * 0.2); g.restore();
    g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = "round"; crown(); g.stroke();
    g.beginPath(); g.moveTo(-R * 0.61, -R * 0.66); g.lineTo(R * 0.61, -R * 0.66); g.moveTo(-R * 0.62, -R * 0.46); g.lineTo(R * 0.62, -R * 0.46); g.lineWidth = 4; g.stroke();
    g.save(); g.beginPath(); g.ellipse(0, -R * 0.4, R * 1.1, R * 0.2, 0, 0, 6.3); g.fillStyle = "#ecd48c"; g.fill(); g.clip(); g.fillStyle = "#c9ad5c"; g.fillRect(-R * 1.3, -R * 0.4, R * 2.6, R * 0.3); g.restore(); ellp(g, 0, -R * 0.4, R * 1.1, R * 0.2, "", 6);
    g.strokeStyle = "rgba(120,90,30,0.5)"; g.lineWidth = 2; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(i * R * 0.19, -R * 0.4 + R * 0.04); g.lineTo(i * R * 0.19 + 3, -R * 0.4 + R * 0.17); g.stroke(); }
  } else if (id === "lady") {
    // paisley headscarf cap
    const cap = () => { g.beginPath(); g.moveTo(-R * 1.0, -R * 0.1); g.bezierCurveTo(-R * 1.05, -R * 1.2, R * 1.05, -R * 1.2, R * 1.0, -R * 0.1); g.quadraticCurveTo(R * 0.5, -R * 0.58, 0, -R * 0.52); g.quadraticCurveTo(-R * 0.5, -R * 0.58, -R * 1.0, -R * 0.1); g.closePath(); };
    g.save(); cap(); g.clip(); g.fillStyle = "#176f70"; g.fillRect(-R * 1.2, -R * 1.3, R * 2.4, R * 1.4); g.fillStyle = "#1f8a8a"; g.beginPath(); g.ellipse(-R * 0.2, -R * 0.8, R * 0.9, R * 0.55, 0, 0, 6.3); g.fill();
    for (let j = 0; j < 4; j++) for (let i = -3; i <= 3; i++) { const px = i * R * 0.3 + (j % 2) * R * 0.15, py = -R * 0.45 - j * R * 0.2; g.save(); g.translate(px, py); g.rotate((i + j) % 2 ? 0.7 : -0.7); g.fillStyle = "#e8b030"; g.beginPath(); g.moveTo(0, -7); g.bezierCurveTo(7, -6, 7, 6, 0, 9); g.bezierCurveTo(-4, 5, -3, -3, 0, -7); g.fill(); g.restore(); }
    g.restore(); g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = "round"; cap(); g.stroke();
    // knot and tails
    for (const s of [1]) { poly(g, [[R * 0.95, -R * 0.4], [R * 1.4, -R * 0.62], [R * 1.28, -R * 0.2]], "#1f8a8a", 5); poly(g, [[R * 0.95, -R * 0.4], [R * 1.42, -R * 0.1], [R * 1.12, -R * 0.0]], "#176f70", 5); ellp(g, R * 0.96, -R * 0.4, R * 0.12, R * 0.12, "#e8b030", 4.5); void s; }
  }
  void expr;
};

// ---------------------------------------------------------------- main draw
export const drawStick = (pen: Pen, d: DS, p: PoseS = {}) => {
  const g = pen.g, L = layoutS(d, p), { cx, sole, FH, R, Hp, Np, spine, S0, Hc, A } = L;
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  // soft drop shadow
  const fl = p.fL ?? [-52, 0], fr = p.fR ?? [52, 0], sx = cx + (p.hipX ?? 0) * 0.5 + (fl[0] + fr[0]) / 2, spread = Math.abs(fr[0] - fl[0]);
  g.save(); g.translate(sx, sole + 2); g.scale(1, 0.13); const sg = g.createRadialGradient(0, 0, 10, 0, 0, 150 + spread * 0.5); sg.addColorStop(0, "rgba(30,20,40,0.45)"); sg.addColorStop(0.6, "rgba(30,20,40,0.22)"); sg.addColorStop(1, "rgba(30,20,40,0)"); g.fillStyle = sg; g.beginPath(); g.arc(0, 0, 150 + spread * 0.5, 0, 6.3); g.fill(); g.restore();
  // legs
  const lw = d.lw;
  const leg = (side: number, f: P2, k: P2 | undefined) => {
    const root: P2 = [Hp[0] + side * d.tw * 0.25, Hp[1] - 2], ank: P2 = [cx + f[0] + (p.hipX ?? 0) * 0.3, sole - FH - f[1]];
    const knee = ik(root, ank, d.Ll / 2 + 4, d.Ll / 2 + 4, k ?? [side * 0.8, 0.1], d.Ll * 0.085);
    taper(g, cr([root, knee, ank], 14), (t) => lerp(lw * 1.1, lw * 0.68, t));
    // foot: small rounded shoe in the character's accent colour
    const fs = ank[0] >= root[0] ? 1 : -1, fc = SHOE[d.id] ?? "#5a3a28";
    g.save(); g.translate(ank[0], ank[1]); const shoe = () => { g.beginPath(); g.moveTo(-fs * 18, -14); g.bezierCurveTo(-fs * 2, -20, fs * 26, -16, fs * 38, 0); g.bezierCurveTo(fs * 46, 10, fs * 40, 17, fs * 28, 17); g.lineTo(-fs * 20, 17); g.bezierCurveTo(-fs * 28, 12, -fs * 26, -8, -fs * 18, -14); g.closePath(); };
    shoe(); g.fillStyle = fc; g.fill(); g.save(); shoe(); g.clip(); g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(-60, 7, 140, 20); g.restore();
    g.strokeStyle = INK; g.lineWidth = 5.5; g.lineJoin = "round"; shoe(); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(-fs * 6, -9); g.quadraticCurveTo(fs * 14, -11, fs * 28, -3); g.stroke(); g.restore();
  };
  leg(-1, fl, p.kL); leg(1, fr, p.kR);
  // torso (single tapered curved stroke; round characters bulge)
  const tw = d.tw;
  const torsoW: WF = d.round ? (t) => tw * (0.8 + 0.85 * Math.sin(Math.PI * clamp(t * 0.95, 0, 1))) : (t) => lerp(tw * 1.0, tw * 0.9, t);
  const sp = spine.slice(0, Math.round(0.97 * (spine.length - 1)));
  // item behind torso (tails)
  taper(g, sp, torsoW);
  if (d.round) { // big round filled belly the width of his head
    const bc = L.at(0.4); g.save(); g.translate(bc[0], bc[1]); g.rotate(((p.lean ?? 0) / 400)); g.beginPath(); g.ellipse(0, 0, R * 0.92, d.Lt * 0.47, 0, 0, 6.3); g.fillStyle = INK; g.fill();
    g.strokeStyle = RIM; g.lineWidth = 3.4; g.lineCap = "round"; g.beginPath(); g.ellipse(0, 0, R * 0.92 - 8, d.Lt * 0.47 - 8, 0, Math.PI * 0.95, Math.PI * 1.45); g.stroke();
    g.fillStyle = "#fbe9b0"; g.strokeStyle = "#1a141c"; g.lineWidth = 3; for (const yy of [-34, 0, 34]) { g.beginPath(); g.arc(4, yy, 6, 0, 6.3); g.fill(); g.stroke(); } g.restore(); }
  // chest items
  const spAt = L.at;
  if (d.id === "thornton") { // red tie line
    const t0 = spAt(0.9), t1 = spAt(0.42), mid = spAt(0.66); const tp = cr([t0, mid, t1], 10);
    taper(g, tp, (t) => lerp(14, 24, t) + 6, INK, false); taper(g, tp.slice(1, -1), (t) => lerp(11, 20, t), "#d63a35", false);
    taper(g, [[t0[0], t0[1] + 8], [t0[0] - 1, t0[1] + 22]].map((x) => x as P2), () => 9, "#a82a26", false);
  }
  if (d.id === "veteran") { // navy neckerchief
    const n0 = spAt(0.86); poly(g, [[n0[0] - 38, n0[1] - 6], [n0[0] + 38, n0[1] - 6], [n0[0] + 4, n0[1] + 62]], "#2a4272", 5.5);
    g.save(); g.beginPath(); g.moveTo(n0[0] - 38, n0[1] - 6); g.lineTo(n0[0] + 38, n0[1] - 6); g.lineTo(n0[0] + 4, n0[1] + 62); g.closePath(); g.clip(); g.fillStyle = "#1c2f56"; g.beginPath(); g.moveTo(n0[0] + 6, n0[1] - 6); g.lineTo(n0[0] + 38, n0[1] - 6); g.lineTo(n0[0] + 4, n0[1] + 62); g.closePath(); g.fill(); g.restore();
    g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 3; for (const o of [[-14, 6], [0, 18], [12, 6]]) { g.beginPath(); g.arc(n0[0] + o[0], n0[1] + o[1], 2.4, 0, 6.3); g.stroke(); }
  }
  if (d.id === "reporter") { // tan scarf band + tail
    const n0 = spAt(0.86); const band = cr([[n0[0] - 36, n0[1] + 4], [n0[0], n0[1] + 14], [n0[0] + 36, n0[1] + 4]], 8);
    taper(g, band, () => 34, INK, false); taper(g, band, () => 24, "#d6b27a", false);
    poly(g, [[n0[0] + 10, n0[1] + 14], [n0[0] + 34, n0[1] + 10], [n0[0] + 44, n0[1] + 72], [n0[0] + 22, n0[1] + 78]], "#d6b27a", 5);
    g.strokeStyle = "#a98650"; g.lineWidth = 3; g.beginPath(); g.moveTo(n0[0] + 28, n0[1] + 24); g.lineTo(n0[0] + 36, n0[1] + 66); g.stroke();
  }
  if (d.id === "salesman") { // red bow tie
    const n0 = spAt(0.95); poly(g, [[n0[0], n0[1] + 4], [n0[0] - 40, n0[1] - 12], [n0[0] - 38, n0[1] + 22]], "#d63a35", 5); poly(g, [[n0[0], n0[1] + 4], [n0[0] + 40, n0[1] - 12], [n0[0] + 38, n0[1] + 22]], "#b82e2a", 5); ellp(g, n0[0], n0[1] + 4, 9, 11, "#d63a35", 4.5);
  }
  if (d.id === "lady") { const n0 = spAt(0.55); void n0; }
  // arms
  const sw = d.tw * 0.28, lwA = d.lw * 0.98;
  const arm = (side: number, spec: ArmS | undefined) => {
    const sp0: P2 = [S0[0] + side * sw, S0[1] + 6];
    const s = spec ?? { a: [side * 0.2, 0.98], hint: [side, 0.3] };
    let W: P2; if (s.h) W = [Hc[0] + s.h[0] * R, Hc[1] + s.h[1] * R]; else { const a = s.a ?? [side * 0.2, 0.98]; W = [sp0[0] + a[0] * A, sp0[1] + a[1] * A]; }
    const hint = s.hint ?? [side * 0.8, 0.5], E = ik(sp0, W, A * 0.52, A * 0.52, hint, A * 0.07);
    // prop behind hand
    if (s.prop === "clip") { g.save(); g.translate(W[0], W[1] - 6); g.rotate(-0.14 * side); poly(g, [[-38, -10], [38, -10], [38, 96], [-38, 96]], "#b4803f", 5.5); poly(g, [[-30, 4], [30, 4], [30, 88], [-30, 88]], "#fbf8ee", 3.5); g.strokeStyle = "#5a6a80"; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-20, 22 + i * 17); g.lineTo(i % 2 ? 6 : 20, 22 + i * 17); g.stroke(); } poly(g, [[-14, -18], [14, -18], [14, 2], [-14, 2]], "#aeb4bd", 4); g.restore(); }
    if (s.prop === "umbClosed") { const tip: P2 = [W[0] + side * 26, W[1] + A * 0.62]; taper(g, [[W[0] - side * 8, W[1] - A * 0.22], tip], (t) => lerp(14, 6, t), INK, false); taper(g, [[W[0] - side * 8, W[1] - A * 0.22], [W[0] + side * 3, W[1] + A * 0.2]], (t) => lerp(22, 20, t), "#d63a35", false); poly(g, [[W[0] - side * 8, W[1] - A * 0.28], [W[0] - side * 4, W[1] - A * 0.22], [W[0] - side * 14, W[1] - A * 0.2]], "#a82a26", 4); }
    if (s.prop === "umbOpen") {
      const top = [W[0], W[1] - A * 1.05]; taper(g, [[W[0], W[1] + 20], [W[0], top[1]]], () => 9, INK, false);
      const dome = () => { g.beginPath(); g.moveTo(top[0] - 190, top[1] + 40); g.bezierCurveTo(top[0] - 190, top[1] - 120, top[0] + 190, top[1] - 120, top[0] + 190, top[1] + 40); for (let i = 0; i < 4; i++) g.quadraticCurveTo(top[0] + 190 - (i + 0.5) * 95, top[1] + 8, top[0] + 190 - (i + 1) * 95, top[1] + 40); g.closePath(); };
      g.save(); dome(); g.fillStyle = "#d63a35"; g.fill(); g.clip(); g.fillStyle = "#a82a26"; g.fillRect(top[0] + 20, top[1] - 120, 200, 200); g.restore();
      g.save(); g.strokeStyle = "#a82a26"; g.lineWidth = 3.5; for (const o of [-95, 0, 95]) { g.beginPath(); g.moveTo(top[0], top[1] - 70); g.quadraticCurveTo(top[0] + o * 0.8, top[1] - 40, top[0] + o * 1.6 - (o === 0 ? 0 : 0), top[1] + 38); g.stroke(); } g.restore();
      g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = "round"; dome(); g.stroke(); g.strokeStyle = RIM; g.lineWidth = 3; g.beginPath(); g.arc(top[0] - 20, top[1] + 20, 150, Math.PI * 1.1, Math.PI * 1.42); g.stroke();
      ellp(g, top[0], top[1] - 82, 7, 9, INK, 0);
    }
    if (s.prop === "mic") { g.save(); g.translate(W[0], W[1]); g.rotate(-side * 0.35); poly(g, [[-8, -62], [8, -62], [8, 30], [-8, 30]], "#2b2b34", 5); ellp(g, 0, -80, 26, 28, "#c4c8d2", 5.5); poly(g, [[-26, -70], [26, -70], [26, -58], [-26, -58]], "#d63a35", 4); g.strokeStyle = "#6a6e7a"; g.lineWidth = 2.4; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 9, -102); g.lineTo(i * 9, -86); g.stroke(); } g.restore(); }
    if (s.prop === "keys") { g.save(); g.translate(W[0], W[1]); g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.arc(0, 26, 20, 0, 6.3); g.stroke(); g.strokeStyle = "#f2c230"; g.lineWidth = 6; g.beginPath(); g.arc(0, 26, 20, 0, 6.3); g.stroke(); for (const o of [-1, 1]) { poly(g, [[o * 10 - 4, 44], [o * 10 + 4, 44], [o * 14 + 4, 84], [o * 14 - 4, 84]], "#f2c230", 4); poly(g, [[o * 14 - 4, 70], [o * 14 + 12, 70], [o * 14 + 12, 80], [o * 14 - 4, 80]], "#f2c230", 3.5); } g.restore(); }
    taper(g, cr([sp0, E, W], 14), (t) => lerp(lwA * 1.06, lwA * 0.68, t));
    // hand: small round mitten
    const hd = lwA * 0.72 * 1.3, hr = s.hold === "thumbs" ? hd * 1.6 : s.hold === "palm" ? hd * 1.25 : hd; ellp(g, W[0], W[1], hr, hr, INK, 0);
    g.strokeStyle = RIM; g.lineWidth = 3; g.beginPath(); g.arc(W[0], W[1], hr - 4.5, Math.PI * 1.05, Math.PI * 1.5); g.stroke();
    if (s.hold === "thumbs") { taper(g, [[W[0] - side * hr * 0.12, W[1] - hr * 0.7], [W[0] - side * hr * 0.12, W[1] - hr * 1.42]], () => hr * 0.66); g.strokeStyle = INK; g.lineWidth = 3.5; for (const yy of [0.05, 0.4]) { g.beginPath(); g.moveTo(W[0] + side * hr * 0.15, W[1] + hr * yy); g.lineTo(W[0] + side * hr * 0.78, W[1] + hr * yy); g.stroke(); } g.strokeStyle = "rgba(0,0,0,0)"; g.strokeStyle = RIM; g.lineWidth = 3; g.beginPath(); g.moveTo(W[0] - side * hr * 0.1 - hr * 0.3, W[1] - hr * 1.5); g.lineTo(W[0] - side * hr * 0.1 - hr * 0.3, W[1] - hr * 0.8); g.stroke(); }
    if (s.hold === "palm") for (const o of [-1, 0, 1]) taper(g, [[W[0] + o * hr * 0.55, W[1] - hr * 0.6], [W[0] + o * hr * 0.75, W[1] - hr * 1.45]], () => hr * 0.38);
    if (s.prop === "micDrop") { g.save(); g.translate(W[0] - side * 20, W[1] + 150); g.rotate(1.15 * side); poly(g, [[-8, -40], [8, -40], [8, 30], [-8, 30]], "#2b2b34", 5); ellp(g, 0, -58, 24, 26, "#c4c8d2", 5.5); poly(g, [[-24, -50], [24, -50], [24, -38], [-24, -38]], "#d63a35", 4); g.restore(); g.strokeStyle = "rgba(42,35,48,0.45)"; g.lineWidth = 4; for (const o of [-14, 0, 14]) { g.beginPath(); g.moveTo(W[0] - side * 20 + o, W[1] + 60); g.lineTo(W[0] - side * 20 + o, W[1] + 96); g.stroke(); } }
  };
  // draw arms: far arm first
  arm(-1, p.L); arm(1, p.R);
  // head
  g.save(); g.translate(Np[0], Np[1]); g.rotate(((p.tilt ?? 0) * Math.PI) / 180); g.translate(0, -R * 0.88);
  drawHeadFace(g, d, p, R); headItems(g, d, R, p.expr ?? "neutral", true, !!p.hatUp); g.restore();
  g.restore();
  void Hc;
};

// ---------------------------------------------------------------- pose library
const dn = (s: number, hint: P2 = [s, 0.3]): ArmS => ({ a: [s * 0.2, 0.98], hint });
const stand: Pick<PoseS, "fL" | "fR"> = { fL: [-52, 0], fR: [52, 0] };
const SHOCKA: Pick<PoseS, "L" | "R"> = { L: { a: [-0.4, -0.42], hint: [-1, 0.7] }, R: { a: [0.4, -0.42], hint: [1, 0.7] } };
export const POSES_S: Record<string, Record<string, PoseS>> = {
  thornton: {
    idle: { expr: "happy", lean: -8, bow: 14, hipX: 8, tilt: 3, L: { a: [-0.34, 0.72], hint: [-1, 0.2], prop: "clip" }, R: dn(1), ...stand },
    story: { expr: "grin", lean: 14, bow: -20, hipX: 4, tilt: 6, L: { a: [-0.34, 0.72], hint: [-1, 0.2], prop: "clip" }, R: { a: [0.62, -0.3], hint: [0.6, 1], hold: "thumbs" }, fL: [-48, 0], fR: [60, 0] },
    shock: { expr: "shocked", lean: -30, bow: -24, hipX: -10, tilt: -8, L: { h: [-1.05, 0.55], hint: [-1, 0.5] }, R: { h: [1.05, 0.55], hint: [1, 0.5] }, fL: [-86, 0], fR: [70, 6], kL: [-1, 0.2], kR: [0.4, 0] },
    run: { expr: "scream", lean: 78, bow: 30, hipX: -22, hipLift: 44, tilt: 12, L: { a: [-0.62, 0.28], hint: [-0.2, 1] }, R: { a: [0.72, -0.4], hint: [0.3, 1] }, fL: [-140, 70], fR: [126, 150], kL: [0.2, 0.9], kR: [1, 0.1] },
  },
  veteran: {
    idle: { expr: "neutral", lean: 0, bow: 6, hipX: 0, L: dn(-1), R: dn(1), fL: [-62, 0], fR: [62, 0] },
    story: { expr: "angry", lean: 4, bow: -8, tilt: -5, L: { a: [0.3, 0.4], hint: [-1, 0.9] }, R: { a: [-0.3, 0.5], hint: [1, 0.9] }, fL: [-66, 0], fR: [66, 0] },
    shock: { expr: "shocked", lean: -20, bow: -16, tilt: -6, hatUp: true, L: { a: [-0.62, 0.3], hint: [-1, 0.3] }, R: { h: [0.85, -0.7], hint: [1, 0.8] }, fL: [-70, 0], fR: [66, 0] },
    run: { expr: "scream", lean: 60, bow: 24, hipX: -14, hipLift: 34, tilt: 10, L: { a: [-0.6, 0.3], hint: [-0.2, 1] }, R: { a: [0.7, -0.35], hint: [0.3, 1] }, fL: [-110, 56], fR: [100, 112], kL: [0.2, 0.9], kR: [1, 0.1] },
  },
  reporter: {
    idle: { expr: "neutral", lean: -6, bow: 12, hipX: 6, tilt: 3, L: dn(-1), R: { a: [0.34, 0.56], hint: [1, 0.5], prop: "mic" }, ...stand },
    story: { expr: "happy", talk: 1, lean: 8, bow: -12, tilt: -4, L: { a: [-0.5, 0.5], hint: [-1, 0.1] }, R: { h: [0.78, 0.95], hint: [1, 0.9], prop: "mic" }, fL: [-50, 0], fR: [54, 0] },
    shock: { expr: "shocked", lean: -24, bow: -18, tilt: -6, L: { a: [-0.75, 0.1], hint: [-0.3, 1] }, R: { a: [0.75, 0.1], hint: [0.3, 1], prop: "micDrop" }, fL: [-76, 0], fR: [64, 4], kL: [-1, 0.2], kR: [0.4, 0] },
    run: { expr: "scream", lean: 70, bow: 28, hipX: -18, hipLift: 40, tilt: 12, L: { a: [-0.62, 0.28], hint: [-0.2, 1] }, R: { a: [0.7, -0.3], hint: [0.3, 1], prop: "mic" }, fL: [-130, 62], fR: [116, 140], kL: [0.2, 0.9], kR: [1, 0.1] },
  },
  salesman: {
    idle: { expr: "happy", lean: -4, bow: 8, hipX: 4, tilt: 4, L: { a: [-0.5, 0.52], hint: [-1, 0.1] }, R: dn(1), fL: [-50, 0], fR: [50, 0] },
    story: { expr: "grin", lean: 12, bow: -14, tilt: 6, L: { a: [-0.5, 0.52], hint: [-1, 0.1] }, R: { a: [0.8, -0.05], hint: [0.3, 1], prop: "keys" }, hipX: -30, fL: [-50, 0], fR: [56, 0] },
    shock: { expr: "shocked", lean: -22, bow: -16, tilt: -6, L: { a: [-0.62, -0.1], hint: [-0.4, 1], hold: "palm" }, R: { a: [0.62, -0.1], hint: [0.4, 1], hold: "palm" }, fL: [-70, 0], fR: [64, 4] },
    run: { expr: "scream", lean: 64, bow: 24, hipX: -14, hipLift: 38, tilt: 10, L: { a: [-0.6, 0.3], hint: [-0.2, 1] }, R: { a: [0.7, -0.35], hint: [0.3, 1] }, fL: [-120, 60], fR: [108, 120], kL: [0.2, 0.9], kR: [1, 0.1] },
  },
  lady: {
    idle: { expr: "neutral", lean: -4, bow: 10, hipX: 4, tilt: 4, L: dn(-1), R: { a: [0.3, 0.92], hint: [1, 0.3], prop: "umbClosed" }, ...stand },
    story: { expr: "worried", lean: 0, bow: 6, tilt: 3, L: { a: [-0.3, 0.52], hint: [-1, 0.2] }, R: { a: [0.2, -0.22], hint: [1, 0.9], prop: "umbOpen" }, fL: [-48, 0], fR: [48, 0] },
    shock: { expr: "shocked", lean: -12, bow: -10, tilt: -4, L: { a: [-0.42, -0.2], hint: [-1, 0.8] }, R: { a: [0.2, -0.22], hint: [1, 0.9], prop: "umbOpen" }, fL: [-70, 0], fR: [64, 0] },
    run: { expr: "scream", lean: 60, bow: 24, hipX: -14, hipLift: 38, tilt: 10, L: { a: [-0.6, 0.3], hint: [-0.2, 1] }, R: { a: [0.62, 0.2], hint: [0.3, 1], prop: "umbClosed" }, fL: [-110, 60], fR: [100, 120], kL: [0.2, 0.9], kR: [1, 0.1] },
  },
};
