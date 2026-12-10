// toon3: v3 "TV cartoon" character rig. PARALLEL to toon.ts / toon2.ts: nothing in the film imports this yet.
// Same 600 x 1000 design space (soles at y = 975) and the same call shape as v2: drawChar3(pen, design, pose).
// Style: big heads, bean/pear bodies, rubber-hose limbs (no elbows), chunky hands, clown shoes, big acting faces,
// bold outer ink + thinner inner lines, hard-edged cel shade per part, personality idle poses (contrapposto, S-curves).
import { Pen, INK, mix, shade, blub } from "./toon";
import { catmull, tube, mixA, EX, Expr2 } from "./toon2";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const L2 = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const cen = (pts: P2[]): P2 => { let x = 0, y = 0; for (const q of pts) { x += q[0]; y += q[1]; } return [x / pts.length, y / pts.length]; };
const OUT = 11, MID = 7, INN = 4.5;

export type Shape3 = "egg" | "round" | "square" | "jaw" | "long" | "wide" | "pear";
const HS3: Record<Shape3, { nt: number; nb: number; chin: number; top: number }> = {
  egg: { nt: 2.0, nb: 2.2, chin: 0.3, top: 0 }, round: { nt: 2.0, nb: 2.0, chin: 0.08, top: 0 }, square: { nt: 2.8, nb: 3.8, chin: 0.05, top: 0 },
  jaw: { nt: 2.3, nb: 4.6, chin: 0.0, top: 0.14 }, long: { nt: 2.3, nb: 2.5, chin: 0.2, top: 0.06 }, wide: { nt: 2.3, nb: 2.7, chin: 0.1, top: 0 }, pear: { nt: 2.1, nb: 2.3, chin: 0.0, top: 0.24 },
};
const headPts3 = (cx: number, cy: number, w: number, h: number, shape: Shape3, n = 64): P2[] => {
  const s = HS3[shape], pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), e = 2 / (sn < 0 ? s.nt : s.nb);
    let x = Math.sign(c) * Math.abs(c) ** e, y = Math.sign(sn) * Math.abs(sn) ** e;
    if (y > 0) x *= 1 - s.chin * y * y; else x *= 1 - s.top * y * y;
    x *= 1 + 0.055 * Math.exp(-(((y - 0.38) / 0.26) ** 2)) + (y < -0.12 && y > -0.45 ? 0.025 : 0); // cheek bulge + brow ridge
    x += 0.045 * Math.max(0, y) ** 1.6 + 0.02 * Math.sin(t * 1.0); // chin / skull asymmetry
    pts.push([cx + (x * w) / 2, cy + (y * h) / 2]);
  }
  return pts;
};
const ellP = (cx: number, cy: number, rx: number, ry: number, n = 36): P2[] => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((i / n) * 6.2832), cy + ry * Math.sin((i / n) * 6.2832)] as P2);
const rrect = (cx: number, cy: number, rx: number, ry: number, r = 0.3): P2[] => catmull([[cx - rx, cy - ry * (1 - r)], [cx - rx * (1 - r), cy - ry], [cx + rx * (1 - r), cy - ry], [cx + rx, cy - ry * (1 - r)], [cx + rx, cy + ry * (1 - r)], [cx + rx * (1 - r), cy + ry], [cx - rx * (1 - r), cy + ry], [cx - rx, cy + ry * (1 - r)]], true, 5);
/** hard-edged cel: dark base, then the lit shape (shifted toward the light, upper-left) on top, clipped to the part */
const cel = (p: Pen, pts: P2[], base: string, dark: string, dx: number, dy: number, sc = 1) => {
  const [mx, my] = cen(pts);
  p.poly(pts, dark, 0);
  p.clip(pts, () => p.poly(pts.map(([x, y]) => [mx + (x - mx) * sc + dx, my + (y - my) * sc + dy] as P2), base, 0));
};
const inkLoop = (p: Pen, pts: P2[], w: number, col?: string) => { const l = [...pts, pts[0]]; if (col) { p.stroke(l, w + 7, INK); p.stroke(l, w, col); } else p.stroke(l, w, INK); };

// ---------------------------------------------------------------- types
export type ArmName3 = "down" | "hip" | "cross" | "point" | "pointUp" | "thumbs" | "wave" | "facepalm" | "mic" | "binos" | "binos2" | "sticks" | "keys" | "clip" | "umbrella" | "shield" | "cheeks" | "cane" | "bag" | "fan" | "pinch" | "shovel" | "lapel" | "fistUp";
export type Gesture3 = "relax" | "open" | "fist" | "point" | "thumbs" | "palm" | "grip" | "wave";
export type Pose3 = {
  expr?: Expr2; look?: [number, number]; headTilt?: number; headDx?: number; L?: ArmName3; R?: ArmName3;
  run?: number; blubber?: number; sick?: number; umbrella?: number; talk?: number; lean?: number; hipX?: number; squash?: number; noIdle?: boolean; sink?: number;
};
export type D3 = {
  id: string; name: string; hm: number; skin: string;
  legL: number; legW: [number, number]; shoe: { col: string; kind?: "clown" | "boot" | "sneaker" | "plat" | "pump"; big?: number }; pants: { col: string; flare?: number; bare?: boolean };
  torso: { h: number; wTop: number; wMid: number; wBot: number; col: string; kind: "shirt" | "jacket" | "dress" | "vest" | "tee"; under?: string; collar?: string; tie?: string; tieW?: number; lapel?: string; lapelW?: number;
    plaid?: string; plaidStep?: number; stripes?: string; dots?: string; belt?: string; pens?: boolean; patch?: boolean; binoc?: boolean; turtle?: string; sleeve?: number; sleeveCol?: string; cuff?: string; hemBand?: string; hemExtra?: number; watch?: boolean };
  neckL: number; neckW: number;
  head: { w: number; h: number; shape: Shape3 };
  face: { nose: "bulb" | "hook" | "button" | "big" | "long"; noseS?: number; brow: "bold" | "bushy" | "thin"; browCol: string; eye?: number; cheek?: string; lashes?: boolean; lips?: string; mouthW?: number; mDy?: number; grinDefault?: boolean };
  hair?: { kind: "hardhat" | "flatcap" | "huntcap" | "swoop" | "pomp" | "hippie" | "beehive" | "bowl" | "scarf" | "fringe" | "afro" | "ball" | "bun" | "short" | "perm" | "long"; col: string; col2?: string; big?: number };
  facial?: { kind: "walrus" | "beard" | "pencil" | "chops" | "stache"; col: string };
  glasses?: { kind: "round" | "square" | "aviator" | "cat" | "shades"; col: string };
  phones?: boolean;
  arm: { w: [number, number]; len: number }; hand?: number; glove?: boolean;
  idle?: { L?: ArmName3; R?: ArmName3; lean?: number; hipX?: number; tilt?: number; expr?: Expr2; hipv?: number };
};

// ---------------------------------------------------------------- merged-outline helpers
type Limb = { poly: P2[]; A: P2[]; B: P2[]; c: P2[]; n: P2[]; hw: number[] };
/** smooth tapered noodle: centreline through pts, widths interpolated along it, round caps. Returns the polygon + both side curves */
const limb = (pts: P2[], ws: number[], from = 0, to = 1): Limb => {
  let c = catmull(pts, false, 8);
  if (from > 0 || to < 1) { const a = Math.floor(from * (c.length - 1)), b = Math.max(a + 2, Math.ceil(to * (c.length - 1)) + 1); c = c.slice(a, b); }
  const W = (i: number) => { const t = (i / (c.length - 1)) * (ws.length - 1), k = Math.min(ws.length - 2, Math.floor(t)); return lerp(ws[k], ws[k + 1], t - k) / 2; };
  const A: P2[] = [], B: P2[] = [], n: P2[] = [], hwv: number[] = [];
  c.forEach((q, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const h = W(i); A.push([q[0] + nx * h, q[1] + ny * h]); B.push([q[0] - nx * h, q[1] - ny * h]); n.push([nx, ny]); hwv.push(h); });
  const cap = (q: P2, nb: P2, h: number): P2[] => { const a = Math.atan2(q[1] - nb[1], q[0] - nb[0]), r: P2[] = []; for (let i = 1; i < 7; i++) { const t = a + Math.PI / 2 - (Math.PI * i) / 7; r.push([q[0] + Math.cos(t) * h, q[1] + Math.sin(t) * h]); } return r; };
  return { poly: [...A, ...cap(c[c.length - 1], c[c.length - 2], W(c.length - 1)), ...B.slice().reverse(), ...cap(c[0], c[1], W(0))], A, B, c, n, hw: hwv };
};
let MC: HTMLCanvasElement | null = null, MP: Pen | null = null;
/** ONE merged ink outline for a group of overlapping shapes: rasterise the union, tint it ink, stamp it around in a ring (thicker toward the shadow side).
 *  Draw this BEFORE the fills; the fills then cover the interior and only the outer contour of the union remains. */
const stampOutline = (p: Pen, shapes: (P2[] | null | undefined)[], R = 5.6) => {
  const sh = shapes.filter((s): s is P2[] => !!s && s.length > 2);
  if (!sh.length) return;
  if (!MC) { MC = document.createElement("canvas"); MC.width = 600; MC.height = 1000; MP = new Pen(MC.getContext("2d")!); }
  const mg = MC.getContext("2d")!;
  mg.setTransform(1, 0, 0, 1, 0, 0); mg.globalCompositeOperation = "source-over"; mg.clearRect(0, 0, 600, 1000);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const s of sh) { MP!.poly(s, "#000", 0); for (const [x, y] of s) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  mg.globalCompositeOperation = "source-in"; mg.fillStyle = INK; mg.fillRect(0, 0, 600, 1000); mg.globalCompositeOperation = "source-over";
  const pad = Math.ceil(R * 1.5) + 3, sx = Math.max(0, Math.floor(x0 - pad)), sy = Math.max(0, Math.floor(y0 - pad)), sw = Math.min(600, Math.ceil(x1 + pad)) - sx, sh2 = Math.min(1000, Math.ceil(y1 + pad)) - sy;
  if (sw <= 0 || sh2 <= 0) return;
  const N = 18;
  for (let i = 0; i < N; i++) { const th = (i / N) * 6.2832, r = R * (1 + 0.4 * Math.cos(th - 0.8)); p.g.drawImage(MC, sx, sy, sw, sh2, sx + r * Math.cos(th), sy + r * Math.sin(th), sw, sh2); }
};
const stripe = (p: Pen, L: Limb, col: string) => { const off = L.c.map((q, i) => [q[0] - L.n[i][0] * L.hw[i] * 0.78, q[1] - L.n[i][1] * L.hw[i] * 0.78] as P2); p.clip(L.poly, () => p.stroke(off, Math.max(...L.hw) * 1.0, col)); };

// ---------------------------------------------------------------- hands (chunky, 4 fingers, ONE outline)
const hand3 = (p: Pen, w: P2, ang: number, g: Gesture3, skin: string, s: number, side: number, glove: boolean) => {
  const ca = Math.cos(ang), sa = Math.sin(ang), col = glove ? "#fffdf4" : skin, dk = shade(col, 0.82);
  const T = (x: number, y: number): P2 => [w[0] + (x * ca - y * sa) * s, w[1] + (x * sa + y * ca) * s];
  const finger = (a: P2, b: P2, wd: number) => limb([a, L2(a, b, 0.5), b], [wd * s, wd * 0.95 * s, wd * 0.82 * s]);
  const back: Limb[] = [], front: P2[][] = [], front2: Limb[] = [], lines: P2[][] = [];
  let rx = 32, ry = 30;
  const fing = (lens: number[], spread: number, droop = 0) => { for (let i = 0; i < 4; i++) { const y = (i - 1.5) * 18, a2 = (i - 1.5) * spread + droop, ln = lens[i]; back.push(finger(T(36, y), T(36 + ln * Math.cos(a2), y + ln * Math.sin(a2)), 18)); } };
  const bumps = () => { for (let i = 0; i < 4; i++) { const cc = T(52, (i - 1.5) * 17); front.push(ellP(cc[0], cc[1], 13.5 * s, 13 * s, 16)); } };
  switch (g) {
    case "open": case "palm": case "wave": fing([36, 44, 44, 38], g === "palm" ? 0.1 : 0.26); back.push(finger(T(20, side * 24), T(44, side * 54), 21)); break;
    case "point": bumps(); front2.push(finger(T(40, -side * 14), T(100, -side * 14), 19)); back.push(finger(T(22, side * 22), T(50, side * 24), 20)); break;
    case "thumbs": bumps(); { const b = T(24, -side * 10); front2.push(finger(b, [b[0], b[1] - 64 * s], 23)); } break;
    case "fist": case "grip": bumps(); front2.push(finger(T(22, side * 22), T(54, side * 26), 21)); lines.push([T(46, -9), T(66, -9)], [T(46, 9), T(66, 9)]); rx = 30; ry = 30; break;
    default: fing([26, 32, 33, 28], 0.1, 0.22); back.push(finger(T(22, side * 24), T(42, side * 44), 20));
  }
  const pc = T(rx * 0.9, 0), palm: P2[] = Array.from({ length: 22 }, (_, i) => { const th = (i / 22) * 6.2832, x = rx * 0.9 + rx * Math.cos(th) * (1 + 0.05 * Math.sin(th * 2)), y = ry * Math.sin(th) * (1 + 0.06 * Math.cos(th)); return T(x, y); });
  void pc;
  stampOutline(p, [...back.map((l) => l.poly), palm, ...front, ...front2.map((l) => l.poly)], 5.0);
  for (const l of back) { p.poly(l.poly, col, 3.4); }
  cel(p, palm, col, dk, -3, -3, 0.94);
  for (const b of front) p.poly(b, col, 3.4);
  for (const l of front2) p.poly(l.poly, col, 3.4);
  for (const l of lines) p.stroke(l, 3.2, INK);
  if (glove) { p.stroke([T(40, -8), T(52, -8)], 3.2, INK); p.stroke([T(40, 0), T(52, 0)], 3.2, INK); }
};


// ---------------------------------------------------------------- the rig
export const drawChar3 = (p: Pen, d: D3, pose: Pose3 = {}) => {
  const sq = pose.squash ?? 0, g = p.g;
  g.save();
  if (sq) { g.translate(300, 975); g.scale(1 + 0.13 * sq, 1 - 0.13 * sq); g.translate(-300, -975); }
  body(p, d, pose);
  g.restore();
};

const body = (p: Pen, d: D3, pose: Pose3) => {
  const I = pose.noIdle ? {} : d.idle ?? {};
  const cx = 300, T = d.torso, sole = 975, ank = sole - 34;
  const hipY = ank - d.legL, shY = hipY - T.h, neckTop = shY - d.neckL, hw = d.head.w, hh = d.head.h;
  const hy = neckTop - hh * 0.38 + (pose.sink ?? 0) * 8, crown = hy - hh / 2;
  const lean = pose.lean ?? I.lean ?? 0, hipX = pose.hipX ?? I.hipX ?? 0, tilt = rad(pose.headTilt ?? I.tilt ?? 0);
  const hX = cx + lean * 0.95 + (pose.headDx ?? 0);
  const exN = pose.expr ?? I.expr ?? "neutral", ex = EX[exN];
  const sk = pose.sick ? mix(d.skin, "#a8cf7c", pose.sick * 0.7) : d.skin, skS = shade(sk, 0.82);
  const pants = d.pants.col, pantsS = shade(pants, 0.78), dress = T.kind === "dress";
  const Lh = pose.L ?? I.L ?? "down", Rh = pose.R ?? I.R ?? "down";
  const shiftX = (y: number) => lerp(hipX, lean, Math.max(0, Math.min(1, (hipY + 20 - y) / (hipY + 20 - shY))));

  // ---- legs (rubber hose) ----
  const stance = 0.2 * T.wBot + 0.5 * d.legW[0] + 16, wSide = hipX >= 0 ? 1 : -1;
  const sc3 = d.shoe.big ?? 1;
  const legs: { hip: P2; knee: P2; ank: P2; sd: number }[] = [];
  for (const sd of [-1, 1]) {
    const relaxed = sd !== wSide && Math.abs(hipX) > 3;
    let a: P2 = [cx + hipX * 0.5 + sd * (stance + (relaxed ? 16 : 0)), ank];
    let kneeB = relaxed ? 30 : 10;
    if (pose.run !== undefined) { const ph = pose.run + (sd > 0 ? 0.5 : 0), lift = Math.max(0, Math.sin(2 * Math.PI * ph)); a = [cx + sd * (stance + 30 * Math.cos(2 * Math.PI * ph)), ank - 110 * lift]; kneeB = 24 + 30 * lift; }
    const h: P2 = [cx + hipX + sd * 0.19 * T.wBot, hipY - 6];
    legs.push({ hip: h, knee: [(h[0] + a[0]) / 2 + sd * kneeB, (h[1] + a[1]) / 2 + (pose.run !== undefined ? -10 : 0)], ank: a, sd });
  }
  const bare = dress || !!d.pants.bare;
  const shoeShape = (l: { ank: P2; sd: number }): P2[] => {
    const [ax, ay] = l.ank, sd = l.sd, S = d.shoe, k = S.kind ?? "clown", b = sc3;
    const M = (pts: P2[]): P2[] => pts.map(([x, y]) => [ax + sd * x * b, ay + y] as P2);
    if (k === "boot") return catmull(M([[-34, -80], [32, -80], [36, -30], [72, -6], [88, 14], [78, 34], [-36, 34], [-42, 8]]), true, 5);
    if (k === "pump") return catmull(M([[-26, -24], [24, -28], [60, 4], [74, 24], [64, 34], [-28, 34], [-34, 8]]), true, 5);
    if (k === "plat") return catmull(M([[-30, -34], [26, -38], [50, -16], [92, -4], [104, 16], [96, 34], [-32, 34], [-40, 8]]), true, 5);
    return catmull(M([[-30, -30], [26, -36], [50, -18], [90, -2], [106, 18], [94, 34], [-30, 34], [-40, 10]]), true, 5);
  };
  const legP = legs.map((l) => {
    const w0 = d.legW[0], w1 = d.legW[1];
    const lm = bare ? limb([l.hip, l.knee, l.ank], [w0 * 0.8, w0 * 0.68, (w0 + w1) * 0.5 * 0.82, w1 * 0.8]) : limb([l.hip, l.knee, l.ank], [w0 * 1.04, w0 * 0.94, (w0 + w1) * 0.5 * 1.08, w1 * 1.0]);
    const a = l.ank, hf = d.pants.flare ?? 0, hw1 = w1 / 2 + 9;
    const hemP = bare ? null : catmull([[a[0] - hw1 + 2, a[1] - 50], [a[0] + hw1 - 2, a[1] - 50], [a[0] + hw1 + hf * 0.6 + 6, a[1] + 2], [a[0] - hw1 - hf * 0.6 - 6, a[1] + 2]], true, 4);
    return { l, lm, shoe: shoeShape(l), hemP };
  });
  const pelvis = dress ? null : ellP(cx + hipX, hipY + 2, T.wBot * 0.51, 48);
  const neckL2 = limb([[cx + lean * 0.9, shY + 22], [hX, neckTop + 0.14 * hh]], [d.neckW * 1.45, d.neckW * 0.92]);

  // ---- torso outline (chest / waist / belly / hip curves) ----
  const wy = (f: number) => shY + f * T.h, hem = hipY + (T.hemExtra ?? 16);
  const sidePts = (sd: number): P2[] => {
    const ch = lerp(T.wTop, T.wMid, 0.4) * 1.03, wst = lerp(T.wMid, T.wBot, 0.45) * (dress ? 1 : 0.95);
    const raw: P2[] = [[sd * d.neckW * 0.8, shY - 16], [sd * T.wTop * 0.38, shY - 9], [sd * T.wTop * 0.5, wy(0.1)], [sd * ch * 0.5, wy(0.3)], [sd * T.wMid * 0.5, wy(0.5)], [sd * wst * 0.5, wy(0.72)], [sd * T.wBot * 0.5, wy(0.9)]];
    const fx = (q: P2): P2 => [cx + q[0] + shiftX(q[1] < shY ? shY : q[1]), q[1]];
    return catmull(raw.map(fx), false, 6).concat([fx([sd * T.wBot * 0.5 * (dress ? 1.0 : 0.94), hem])]);
  };
  const tp: P2[] = [...sidePts(-1), ...sidePts(1).reverse()];

  type Arm = { name: ArmName3; sd: number; S: P2; H: P2; M: P2; over: boolean; g: Gesture3; ang: number };
  const AL = d.arm.len, hS = d.hand ?? 1.15;
  const mkArm = (sd: number, name: ArmName3): Arm => {
    const S: P2 = [cx + sd * T.wTop * 0.4 + lean, shY + 0.12 * T.h + 12];
    const F: P2 = [hX, hy + hh * 0.05], tcx = cx + lean * 0.7, bodyY = (f: number) => wy(f);
    let H: P2 = [S[0] + sd * 0.3 * AL, S[1] + 0.92 * AL], gs: Gesture3 = "relax", bend = "out" as "out" | "down" | "up" | "in", bl = 0.2, over = false;
    switch (name) {
      case "down": H = [S[0] + sd * (0.2 * AL + T.wMid * 0.18), S[1] + 0.94 * AL]; bl = 0.18; break;
      case "cane": case "bag": H = [S[0] + sd * (0.18 * AL + T.wMid * 0.16), S[1] + 0.94 * AL]; gs = "grip"; break;
      case "hip": H = [cx + hipX * 0.8 + sd * T.wMid * 0.43, bodyY(0.8)]; gs = "fist"; bl = 0.55; break;
      case "cross": H = [tcx - sd * T.wMid * 0.3, bodyY(0.42)]; gs = "fist"; bend = "down"; bl = 0.3; break;
      case "point": H = [S[0] + sd * 0.98 * AL, S[1] - 0.08 * AL]; gs = "point"; bl = 0.14; break;
      case "pointUp": H = [S[0] + sd * 0.35 * AL, S[1] - 0.98 * AL]; gs = "point"; bl = 0.3; break;
      case "fistUp": H = [S[0] + sd * 0.5 * AL, S[1] - 0.92 * AL]; gs = "fist"; bl = 0.3; break;
      case "thumbs": H = [S[0] + sd * 0.7 * AL, S[1] - 0.55 * AL]; gs = "thumbs"; bl = 0.34; break;
      case "wave": H = [S[0] + sd * 0.55 * AL, S[1] - 0.9 * AL]; gs = "wave"; bl = 0.34; break;
      case "fan": H = [S[0] + sd * 0.7 * AL, S[1] - 0.45 * AL]; gs = "palm"; bl = 0.3; break;
      case "facepalm": H = [F[0] - sd * 6, F[1] - hh * 0.02]; gs = "palm"; over = true; bl = 0.5; break;
      case "shield": H = [F[0] + sd * hw * 0.6, F[1] - hh * 0.2]; gs = "palm"; over = true; bl = 0.5; break;
      case "cheeks": H = [F[0] + sd * (hw * 0.55 + 22), F[1] + hh * 0.14]; gs = "palm"; over = true; bl = 0.5; break;
      case "pinch": H = [F[0] + sd * 6, F[1] + hh * 0.2]; gs = "fist"; over = true; bl = 0.5; break;
      case "binos": H = [F[0] + sd * 40, F[1] + 2]; gs = "grip"; over = true; bl = 0.55; break;
      case "binos2": H = [F[0] + sd * 52, F[1] + 20]; gs = "grip"; over = true; bl = 0.55; break;
      case "mic": H = [tcx + sd * T.wTop * 0.2, bodyY(0.2)]; gs = "grip"; bl = 0.45; over = true; break;
      case "lapel": H = [tcx - sd * T.wTop * 0.2, bodyY(0.2)]; gs = "grip"; bl = 0.4; break;
      case "clip": H = [tcx + sd * (T.wMid * 0.5 + 64), bodyY(0.95)]; gs = "grip"; bl = 0.22; break;
      case "sticks": H = [S[0] + sd * 0.55 * AL, S[1] - 0.72 * AL]; gs = "grip"; bl = 0.34; break;
      case "keys": H = [S[0] + sd * 0.65 * AL, S[1] - 0.4 * AL]; gs = "grip"; bl = 0.3; break;
      case "umbrella": H = [S[0] + sd * 0.45 * AL, S[1] - 0.15 * AL]; gs = "grip"; bl = 0.3; break;
      case "shovel": H = [S[0] + sd * 0.3 * AL, S[1] + 0.5 * AL]; gs = "grip"; bl = 0.3; break;
    }
    let dx = H[0] - S[0], dy = H[1] - S[1]; const dist = Math.hypot(dx, dy) || 1, mx = AL * 1.12;
    if (dist > mx) { H = [S[0] + (dx / dist) * mx, S[1] + (dy / dist) * mx]; dx = H[0] - S[0]; dy = H[1] - S[1]; }
    const dd = Math.hypot(dx, dy) || 1; let nx = -dy / dd, ny = dx / dd;
    const flip = bend === "out" ? nx * sd < 0 : bend === "in" ? nx * sd > 0 : bend === "down" ? ny < 0 : ny > 0;
    if (flip) { nx = -nx; ny = -ny; }
    const slack = Math.max(0.05, 1.0 - dd / AL), amt = Math.max(bl * AL * 0.5, slack * AL * 0.7 + bl * AL * 0.25);
    const M: P2 = [(S[0] + H[0]) / 2 + nx * amt, (S[1] + H[1]) / 2 + ny * amt];
    return { name, sd, S, H, M, over, g: gs, ang: Math.atan2(H[1] - M[1], H[0] - M[0]) };
  };
  const aL = mkArm(-1, Lh), aR = mkArm(1, Rh);
  type ArmP = { skin: Limb; slv: Limb | null; sc: string; sl: number };
  const prepArm = (a: Arm): ArmP => {
    const aw = d.arm.w, sl = dress ? Math.max(T.sleeve ?? 0.5, 0.45) : T.sleeve ?? 1, sc = T.sleeveCol ?? T.col, pts: P2[] = [a.S, a.M, a.H], wm = (aw[0] + aw[1]) / 2;
    const skin = limb(pts, [aw[0] * 1.22, aw[0] * 1.02, wm * 1.1, aw[1] * 0.78]);
    const slv = sl > 0.02 ? limb(pts, [aw[0] * 1.22 + 9, aw[0] * 1.06 + 9, wm * 1.12 + 10, aw[1] * 1.0 + 20], 0, Math.min(1, sl)) : null;
    return { skin, slv, sc, sl };
  };
  const fillArm = (a: Arm, A: ArmP) => {
    p.poly(A.skin.poly, sk, 0); stripe(p, A.skin, skS);
    if (A.slv) {
      p.poly(A.slv.poly, A.sc, 0); stripe(p, A.slv, shade(A.sc, 0.74));
      const k0 = Math.floor(A.slv.c.length * 0.3);
      p.stroke(A.slv.A.slice(k0), INN + 1.2); p.stroke(A.slv.B.slice(k0), INN + 1.2);
      // elbow crease: two soft folds on the inside of the bend
      if (A.sl > 0.55) { const mi = Math.floor(A.slv.c.length * 0.5), q = A.slv.c[mi], nn = A.slv.n[mi], ww = A.slv.hw[mi], dir: P2 = [(A.slv.c[mi + 1][0] - A.slv.c[mi - 1][0]), (A.slv.c[mi + 1][1] - A.slv.c[mi - 1][1])], dl = Math.hypot(dir[0], dir[1]) || 1;
        const sgn = (nn[0] * (a.M[0] - (a.S[0] + a.H[0]) / 2) + nn[1] * (a.M[1] - (a.S[1] + a.H[1]) / 2)) > 0 ? -1 : 1;
        for (const o of [-9, 9]) { const b0: P2 = [q[0] + dir[0] / dl * o + nn[0] * sgn * ww * 0.15, q[1] + dir[1] / dl * o + nn[1] * sgn * ww * 0.15], b1: P2 = [b0[0] + nn[0] * sgn * ww * 0.7, b0[1] + nn[1] * sgn * ww * 0.7]; p.stroke([b0, b1], 4.2, shade(A.sc, 0.5)); } }
    } else { const k0 = Math.floor(A.skin.c.length * 0.3); p.stroke(A.skin.A.slice(k0), INN + 1); p.stroke(A.skin.B.slice(k0), INN + 1); }
  };
  const finishArm = (a: Arm, A: ArmP) => {
    hand3(p, a.H, a.ang, a.g, sk, hS * (0.8 + hw / 800), a.sd, !!d.glove);
    if (A.slv && A.sl >= 0.98) { const c = A.slv.c, e = c[c.length - 2], f = c[c.length - 1], an = Math.atan2(f[1] - e[1], f[0] - e[0]), ww = A.slv.hw[A.slv.hw.length - 1] * 2;
      p.ell(f[0] - Math.cos(an) * 4, f[1] - Math.sin(an) * 4, ww * 0.58, ww * 0.25 + 3, T.cuff ?? shade(A.sc, 1.12), MID - 1, 0, 360, (an * 180) / Math.PI + 90); }
    else if (A.slv) { const c = A.slv.c, e = c[c.length - 2], f = c[c.length - 1], an = Math.atan2(f[1] - e[1], f[0] - e[0]), ww = A.slv.hw[A.slv.hw.length - 1] * 2;
      p.ell(f[0], f[1], ww * 0.52, ww * 0.22 + 3, shade(A.sc, 1.1), MID - 1, 0, 360, (an * 180) / Math.PI + 90);
      const k = A.skin.c, k1 = Math.floor(k.length * 0.78); p.poly(limb([k[k1], k[Math.floor(k.length * 0.9)], k[k.length - 1]], [A.skin.hw[k1] * 2 * 0.95, A.skin.hw[k.length - 1] * 2 * 0.95]).poly, sk, 0); }
    else { const k = A.skin.c, k1 = Math.floor(k.length * 0.78); p.poly(limb([k[k1], k[Math.floor(k.length * 0.9)], k[k.length - 1]], [A.skin.hw[k1] * 2 * 0.95, A.skin.hw[k.length - 1] * 2 * 0.95]).poly, sk, 0); }
    if (T.watch && a.sd < 0) { const q = A.skin.c[Math.floor(A.skin.c.length * 0.88)]; p.ell(q[0], q[1], d.arm.w[1] * 0.55, d.arm.w[1] * 0.24, "#e8c24a", INN); }
  };
  const mainArms = [aL, aR].filter((a) => !a.over).map((a) => ({ a, A: prepArm(a) }));
  const propBack = (a: Arm) => prop(p, a, pose, { crown, cx, sole });

  // ===== ONE merged silhouette for legs + shoes + pelvis + neck + torso + arms =====
  stampOutline(p, [...legP.flatMap((q) => [q.lm.poly, q.shoe, q.hemP]), pelvis, neckL2.poly, tp, ...mainArms.flatMap((m) => [m.A.skin.poly, m.A.slv?.poly])]);

  // ---- fills: legs, shoes, hems
  for (const q of legP) {
    p.poly(q.lm.poly, bare ? sk : pants, 0); stripe(p, q.lm, bare ? skS : pantsS);
    const S = d.shoe, k = S.kind ?? "clown", b = sc3, [ax, ay] = q.l.ank, sd = q.l.sd;
    p.poly(q.shoe, S.col, 0);
    p.clip(q.shoe, () => {
      p.poly(catmull([[ax - sd * 34 * b, ay + 20], [ax + sd * 106 * b, ay + 20], [ax + sd * 106 * b, ay + 40], [ax - sd * 34 * b, ay + 40]], true, 2), k === "sneaker" ? "#f6f4ec" : shade(S.col, 0.55), 0);
      p.stroke([[ax - sd * 30 * b, ay + 20], [ax + sd * 106 * b, ay + 20]], 3.2, INK);
      p.ell(ax + sd * 66 * b, ay + 4, 22 * b, 9, "rgba(255,255,255,0.3)", 0, 0, 360, -15 * sd);
      if (k === "sneaker") p.ell(ax + sd * 78 * b, ay + 8, 30 * b, 18, "#f6f4ec", 0);
      if (k === "boot") p.band([[ax - 44, ay - 54], [ax + 44, ay - 54]], shade(S.col, 1.35), 14, 0);
      p.stroke(q.shoe.slice(0, Math.floor(q.shoe.length * 0.5)).map(([x, y]) => [x + 2, y + 3] as P2), 0.001, INK);
    });
    p.poly(q.shoe, null, 0);
    if (q.hemP) { p.poly(q.hemP, pants, 0); stripe(p, { ...q.lm, poly: q.hemP }, pantsS); p.stroke(q.hemP.slice(Math.floor(q.hemP.length * 0.5), Math.floor(q.hemP.length * 0.75) + 1).concat([q.hemP[Math.floor(q.hemP.length * 0.5)]]), INN + 1.5); p.stroke([q.hemP[Math.floor(q.hemP.length * 0.5)], q.hemP[Math.floor(q.hemP.length * 0.75)]], INN + 1.5); }
    else { const a = q.l.ank; p.ell(a[0], a[1] - 22, d.legW[1] * 0.46, 11, "#fbfaf2", MID - 2); }
  }
  if (pelvis) { cel(p, pelvis, pants, pantsS, -6, -4, 0.96); p.stroke([[cx + hipX, hipY + 16], [cx + hipX, hipY + 52]], INN, shade(pants, 0.5)); }

  // ---- neck (flares into the shoulders)
  p.poly(neckL2.poly, sk, 0); stripe(p, neckL2, skS);

  // ---- torso
  cel(p, tp, T.col, shade(T.col, 0.74), -T.wMid * 0.1, -6, 0.985);
  p.clip(tp, () => {
    const tc = cx + lean * 0.7 + hipX * 0.2;
    if (T.plaid) { const st = T.plaidStep ?? 56, bw = st * 0.3; for (let x = cx - 260; x < cx + 260; x += st) p.band([[x + lean * 0.5, shY - 10], [x + hipX * 0.5, hem + 10]], mixA(T.plaid, 0.62), bw, 0); for (let y = shY; y < hem + 10; y += st) p.band([[cx - 260, y], [cx + 260, y]], mixA(T.plaid, 0.62), bw, 0); }
    if (T.stripes) { for (const sd of [-1, 1]) p.band([[tc + sd * T.wTop * 0.22, shY - 4], [tc + sd * T.wBot * 0.2, hem + 6]], T.stripes, 22, 0); p.band([[cx - 260, wy(0.62)], [cx + 260, wy(0.62)]], T.stripes, 22, 0); }
    if (T.dots) for (let i = 0; i < 22; i++) p.dot(cx + (((i * 53) % 100) - 50) * 3.2, shY + ((i * 37) % 100) * T.h / 90, 10, T.dots);
    if (T.hemBand) p.band([[cx - 260, hem - 26], [cx + 260, hem - 26]], T.hemBand, 34, 0);
    if (T.under) p.poly([[tc - T.wTop * 0.22, shY - 8], [tc + T.wTop * 0.22, shY - 8], [tc + T.wTop * 0.06, wy(0.8)], [tc - T.wTop * 0.06, wy(0.8)]], T.under, MID - 1);
    if (T.tie) { const tw = (T.tieW ?? 1) * 0.07 * T.wTop; p.poly([[tc - tw * 0.55, shY + 4], [tc + tw * 0.55, shY + 4], [tc + tw * 0.4, shY + 30], [tc - tw * 0.4, shY + 30]], shade(T.tie, 0.8), INN);
      p.poly([[tc - tw * 0.5, shY + 26], [tc + tw * 0.5, shY + 26], [tc + tw * 1.25, wy(0.66)], [tc, wy(0.76)], [tc - tw * 1.25, wy(0.66)]], T.tie, MID - 1); }
    if (T.belt) { p.band([[cx - 260, hipY - 30], [cx + 260, hipY - 30]], T.belt, 22, 0); p.poly([[tc - 16, hipY - 42], [tc + 16, hipY - 42], [tc + 16, hipY - 18], [tc - 16, hipY - 18]], "#e6c84a", INN); }
    if (T.pens) { const px = tc - T.wTop * 0.2, py = wy(0.3); p.poly([[px - 26, py], [px + 26, py], [px + 26, py + 58], [px - 26, py + 58]], "#f7f5ee", MID - 1); for (const [dx, c] of [[-14, "#d8342a"], [0, "#2a58c8"], [14, "#1a1a20"]] as const) p.stroke([[px + dx, py - 30], [px + dx, py + 24]], 11, c); }
    if (T.patch) { const px = tc - T.wTop * 0.28, py = wy(0.22); p.poly([[px - 26, py - 22], [px + 26, py - 22], [px + 26, py + 22], [px - 26, py + 22]], "#d6b840", MID - 1); const qx = tc + T.wTop * 0.3, qy = wy(0.3); p.ell(qx, qy, 24, 24, "#d6342a", MID - 1); p.stroke([[qx - 12, qy], [qx + 12, qy]], 7, "#fff"); }
    if (T.binoc) { for (const sd of [-1, 1]) p.poly(rrect(tc + sd * 34, wy(0.56), 26, 50, 0.4), "#2c3038", MID - 1); p.poly([[tc - 26, wy(0.48)], [tc + 26, wy(0.48)], [tc + 26, wy(0.56)], [tc - 26, wy(0.56)]], "#3c4048", INN); p.stroke([[tc - T.wTop * 0.3, shY], [tc - 34, wy(0.34)]], 9, "#1c1c20"); p.stroke([[tc + T.wTop * 0.3, shY], [tc + 34, wy(0.34)]], 9, "#1c1c20"); }
    // gesture folds: belly/waist bunching
    if (!dress) for (const sd of [-1, 1]) { const fx = tc + sd * T.wMid * 0.34, fy = wy(0.72); p.stroke(catmull([[fx - sd * 22, fy - 6], [fx, fy + 6], [fx + sd * 10, fy + 24]], false, 5), 4.2, shade(T.col, 0.5)); }
    p.ell(cx - T.wMid * 0.22 + lean * 0.5, wy(0.3), T.wMid * 0.09, T.h * 0.07, "rgba(255,255,255,0.32)", 0, 0, 360, -35);
  });
  { const hl = tp[Math.floor(tp.length / 2) - 1], hr = tp[Math.floor(tp.length / 2)]; p.stroke(catmull([hl, [(hl[0] + hr[0]) / 2, hl[1] + 6], hr], false, 5), INN + 1.5); }
  { const tc = cx + lean * 0.7 + hipX * 0.2;
    if (T.turtle) p.ell(tc, shY + 4, d.neckW * 0.95, 28, T.turtle, MID);
    if (T.kind === "jacket") for (const sd of [-1, 1]) { const lw = T.lapelW ?? 1; p.poly([[tc + sd * 6, shY - 4], [tc + sd * T.wTop * 0.22, shY - 8], [tc + sd * T.wTop * (0.3 + 0.14 * lw), shY + 0.14 * T.h], [tc + sd * T.wTop * 0.2, wy(0.5 + 0.1 * lw)], [tc + sd * 8, wy(0.4)]], T.lapel ?? shade(T.col, 1.12), MID - 1); }
    if (T.collar) for (const sd of [-1, 1]) p.poly([[tc + sd * 4, shY - 12], [tc + sd * d.neckW * 0.95, shY - 16], [tc + sd * (d.neckW * 0.95 + 24), shY + 22], [tc + sd * 6, shY + 36]], T.collar, MID - 1); }

  // ---- arms: skin noodle -> sleeve (shoulder bump, flare to the cuff) -> hand emerging from the cuff
  for (const m of mainArms) { fillArm(m.a, m.A); propBack(m.a); finishArm(m.a, m.A); }


  // ---- head
  p.rot = tilt ? [tilt, hX, neckTop + 0.06 * hh] : null;
  const H = d.hair, hcol = H?.col ?? "#3a2616", F = d.face, G = d.glasses;
  const brimY = hy - hh * 0.22;
  const behind = () => {
    if (!H) return;
    const k = H.kind;
    if (k === "hippie" || k === "long") p.poly(catmull([[hX - hw * 0.5, hy - hh * 0.3], [hX - hw * 0.64, hy + hh * 0.3], [hX - hw * 0.6, hy + hh * 0.78], [hX + hw * 0.6, hy + hh * 0.78], [hX + hw * 0.64, hy + hh * 0.3], [hX + hw * 0.5, hy - hh * 0.3]], true, 5), hcol, OUT - 2);
    if (k === "afro") p.poly(headPts3(hX, hy - hh * 0.12, hw * 1.6, hh * 1.35, "round"), hcol, OUT - 1);
    if (k === "perm") p.poly(headPts3(hX, hy - hh * 0.08, hw * 1.4, hh * 1.18, "round"), hcol, OUT - 1);
    if (k === "bun") p.ell(hX, crown - hh * 0.12, hw * 0.2, hw * 0.18, hcol, OUT - 3);
  };
  behind();
  for (const sd of [-1, 1]) { p.ell(hX + sd * (hw / 2 - 2), hy + hh * 0.08, hw * 0.075, hw * 0.09, sk, OUT - 4); p.ell(hX + sd * (hw / 2 + 1), hy + hh * 0.09, hw * 0.035, hw * 0.05, skS, 0); }
  const hp = headPts3(hX, hy, hw, hh, d.head.shape);
  p.poly(hp, shade(sk, 0.8), 0);
  p.clip(hp, () => {
    const sh = (dx: number, dy: number, sc: number, col: string) => p.poly(hp.map(([x, y]) => [hX + (x - hX) * sc + dx, hy + (y - hy) * sc + dy] as P2), col, 0);
    sh(-hw * 0.05, -hh * 0.02, 1.0, skS); sh(-hw * 0.12, -hh * 0.05, 0.99, sk);
  });
  p.ell(hX - hw * 0.25, hy - hh * 0.28, hw * 0.1, hh * 0.05, "rgba(255,255,255,0.4)", 0, 0, 360, -35);
  p.inkRing(hp, OUT + 1, rad(55), 0.5);

  // ---- face
  const eyeY = hy + hh * 0.0, eyeX = hw * 0.215, er = F.eye ?? 1, bk = hh / 175;
  const look = pose.look ?? ex.look ?? [0, 0];
  const lens = G && (G.kind === "round" || G.kind === "square");
  const rx0 = 0.15 * hw * er, ry0 = 0.2 * hh * er * (hh / hw > 1.05 ? 0.92 : 1);
  const op = Math.min(1.3, ex.open), ryE = ry0 * Math.max(0.6, op * 0.85 + 0.2);
  const lr = rx0 * 1.55;
  if (F.cheek) for (const sd of [-1, 1]) p.ell(hX + sd * hw * 0.33, hy + hh * 0.22, hw * 0.1, hw * 0.07, F.cheek, 0);
  // nose
  const nY = hy + hh * 0.17, ns = F.noseS ?? 1, nr = hw * 0.1 * ns;
  switch (F.nose) {
    case "bulb": { const nn = ellP(hX, nY + 4, nr * 1.25, nr * 1.1); cel(p, nn, mix(sk, "#ec8670", 0.35), mix(sk, "#c8604c", 0.5), -4, -4, 0.92); inkLoop(p, nn, MID); p.ell(hX - nr * 0.45, nY - nr * 0.2, nr * 0.3, nr * 0.2, "rgba(255,255,255,0.6)", 0, 0, 360, -30); break; }
    case "button": { const nn = ellP(hX, nY + 6, nr * 0.85, nr * 0.75); cel(p, nn, shade(sk, 1.0), skS, -3, -3, 0.9); inkLoop(p, nn, MID); break; }
    case "big": { const nn = catmull([[hX - nr * 0.5, nY - nr * 1.3], [hX + nr * 0.5, nY - nr * 1.3], [hX + nr * 1.35, nY + nr * 0.5], [hX + nr * 0.7, nY + nr * 1.4], [hX - nr * 0.7, nY + nr * 1.4], [hX - nr * 1.35, nY + nr * 0.5]], true, 5); cel(p, nn, sk, skS, -4, -3, 0.9); inkLoop(p, nn, MID); break; }
    case "hook": { const nn = catmull([[hX - nr * 0.4, nY - nr * 1.5], [hX + nr * 0.7, nY - nr * 1.3], [hX + nr * 1.1, nY + nr * 0.6], [hX + nr * 0.3, nY + nr * 1.9], [hX - nr * 0.9, nY + nr * 1.2], [hX - nr * 0.3, nY + nr * 0.3]], true, 5); cel(p, nn, sk, skS, -3, -3, 0.9); inkLoop(p, nn, MID); break; }
    case "long": { const nn = catmull([[hX - nr * 0.5, nY - nr * 1.7], [hX + nr * 0.6, nY - nr * 1.7], [hX + nr * 0.9, nY + nr * 1.6], [hX + nr * 0.1, nY + nr * 2.3], [hX - nr * 0.9, nY + nr * 1.5]], true, 5); cel(p, nn, sk, skS, -3, -3, 0.9); inkLoop(p, nn, MID); break; }
  }
  // eyes + brows
  const eyeOne = (sd: number) => {
    const ox = hX + sd * eyeX, oy = eyeY + 2;
    if (G?.kind === "shades") { return; }
    let pts: P2[], rr: number, hgt: number;
    if (lens) { hgt = lr * (G!.kind === "round" ? 1.06 : 0.98); pts = G!.kind === "round" ? ellP(ox, oy, lr, hgt, 40) : rrect(ox, oy, lr * 1.04, hgt, 0.34); rr = lr; }
    else { rr = rx0; hgt = ryE; pts = catmull([[ox - rx0, oy + ryE * 0.06], [ox - rx0 * 0.5, oy - ryE * 0.95], [ox + rx0 * 0.5, oy - ryE * 0.95], [ox + rx0, oy + ryE * 0.06], [ox + rx0 * 0.55, oy + ryE * 0.92], [ox - rx0 * 0.55, oy + ryE * 0.92]], true, 5); }
    p.poly(pts, "#ffffff", lens ? 0 : MID - 1);
    const pr = (lens ? lr * 0.46 : Math.min(rx0 * 0.78, ryE * 0.82)) * (ex.pup ?? 1), px = ox + look[0] * rr * 0.3, py = oy + look[1] * rr * 0.3 + 2;
    const cover = Math.max(0, 0.95 - op) * 1.7 * hgt, slant = (ex.brow[0] - ex.brow[1]) * 0.45 * bk * 0.4;
    p.clip(pts, () => {
      p.dot(px, py, pr, INK); p.dot(px - pr * 0.33, py - pr * 0.36, Math.max(3, pr * 0.3), "#ffffff");
      if (cover > 1) { const yi = oy - hgt + cover + slant, yo = oy - hgt + cover - slant, xi = ox - sd * (rr + 6), xo = ox + sd * (rr + 6); p.poly([[xi, oy - hgt - 12], [xo, oy - hgt - 12], [xo, yo], [xi, yi]], sk, 0); p.stroke([[xi, yi], [xo, yo]], MID, INK); }
      if (ex.lower) p.ell(ox, oy + hgt * 1.05, rr * 1.3, hgt * (0.45 + 0.4 * ex.lower), sk, 0);
    });
    if (lens) { inkLoop(p, pts, 9, G!.col); } else { p.poly(pts, null, MID - 1); p.stroke(pts.slice(Math.floor(pts.length * 0.12), Math.floor(pts.length * 0.62)), MID); }
    if (F.lashes) for (const k of [-1, 0, 1]) p.stroke([[ox + k * 10 + sd * 4, oy - hgt], [ox + k * 15 + sd * 10, oy - hgt - 14]], 4);
  };
  eyeOne(-1); eyeOne(1);
  if (lens) p.stroke([[hX - eyeX + lr * 0.95, eyeY - 4], [hX + eyeX - lr * 0.95, eyeY - 4]], 8);
  for (const sd of [-1, 1]) {
    const ox = hX + sd * eyeX, topOff = lens ? lr * 1.05 : G ? Math.max(ryE, 34) : ryE;
    const bY = eyeY - topOff - 0.085 * hh, inn = ex.brow[0] * bk, out = ex.brow[1] * bk + (sd > 0 && ex.browSkew ? -ex.browSkew * bk : 0);
    const bw = F.brow === "bushy" ? 0.15 * hh : F.brow === "bold" ? 0.085 * hh : 0.048 * hh, half = (lens ? lr : rx0) * 1.2;
    const bi: P2 = [ox - sd * half * 0.92, bY + inn], bo: P2 = [ox + sd * half * 1.05, bY + out], bm: P2 = [ox, bY + (inn + out) / 2 - 0.035 * hh];
    if (F.brow === "bushy") { tube(p, [bi, bm, bo], [bw * 0.95, bw * 1.1, bw * 0.45], F.browCol, MID); for (let k = 0; k < 5; k++) { const q = L2(bi, bo, k / 4); p.stroke([[q[0], q[1] - bw * 0.3], [q[0] + sd * 8, q[1] - bw * 0.85]], 5, F.browCol); } }
    else tube(p, [bi, bm, bo], [bw * 0.7, bw * 1.1, bw * 0.4], F.browCol, MID);
  }
  if (ex.sweat) p.ell(hX + hw * 0.43, hy - hh * 0.2, 11, 19, "#9fd4ff", MID - 2);
  // mouth
  const mY = hy + hh * 0.35 + (F.mDy ?? 0) * hh, mw = (F.mouthW ?? 0.26) * hw, talk = pose.talk ?? 0, lip = F.lips;
  const mouth = F.grinDefault && (ex.mouth === "flat" || ex.mouth === "smile") ? "grin" : ex.mouth;
  const D = (w: number, depth: number, teeth: boolean, tongue: boolean, top = 0.0) => {
    const mp = catmull([[hX - w, mY - 6], [hX - w * 0.55, mY + depth * 0.85], [hX, mY + depth], [hX + w * 0.55, mY + depth * 0.85], [hX + w, mY - 6], [hX, mY - 6 - depth * top]], true, 6);
    p.poly(mp, "#6a1f2c", MID);
    p.clip(mp, () => { if (teeth) { p.poly([[hX - w, mY - 14], [hX + w, mY - 14], [hX + w, mY + depth * 0.36], [hX - w, mY + depth * 0.36]], "#ffffff", 0); p.stroke([[hX, mY - 10], [hX, mY + depth * 0.36]], INN - 1); p.stroke([[hX - w * 0.5, mY - 10], [hX - w * 0.5, mY + depth * 0.34]], INN - 2); p.stroke([[hX + w * 0.5, mY - 10], [hX + w * 0.5, mY + depth * 0.34]], INN - 2); p.stroke([[hX - w, mY + depth * 0.36], [hX + w, mY + depth * 0.36]], INN - 1); }
      if (tongue) p.ell(hX + 6, mY + depth * 0.95, w * 0.5, depth * 0.34, "#ea6f7c", 0); });
    p.poly(mp, null, MID);
  };
  switch (mouth) {
    case "flat": if (talk) D(mw * 0.55, 16 + talk * 22, false, false); else p.stroke([[hX - mw * 0.6, mY + 1], [hX, mY + 5], [hX + mw * 0.6, mY]], 9); break;
    case "smile": p.stroke(catmull([[hX - mw * 0.85, mY - 6], [hX - mw * 0.4, mY + 16], [hX + mw * 0.4, mY + 16], [hX + mw * 0.85, mY - 6]], false, 6), 9); p.stroke([[hX - mw * 0.95, mY - 12], [hX - mw * 0.88, mY - 2]], 6); p.stroke([[hX + mw * 0.95, mY - 12], [hX + mw * 0.88, mY - 2]], 6); break;
    case "grin": D(mw * 1.05, 0.2 * hh + talk * 10, true, true); break;
    case "O": p.ell(hX, mY + 14, hw * 0.075 + talk * 4, hh * 0.11, "#6a1f2c", MID); break;
    case "frown": p.stroke(catmull([[hX - mw * 0.75, mY + 14], [hX - mw * 0.3, mY], [hX + mw * 0.3, mY], [hX + mw * 0.75, mY + 14]], false, 6), 9.5); break;
    case "wobble": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([hX - mw * 0.8 + (i * mw * 1.6) / 12, mY + 7 * Math.sin(i * 1.6)]); p.stroke(s, 8); break; }
    case "smirk": p.stroke(catmull([[hX - mw * 0.7, mY + 8], [hX, mY + 8], [hX + mw * 0.6, mY + 4], [hX + mw * 0.95, mY - 12]], false, 6), 9); break;
    case "scream": D(mw * 1.2, 0.34 * hh, true, true, 0.04); break;
  }
  if (lip && mouth !== "grin" && mouth !== "O") p.stroke([[hX - mw * 0.55, mY + 8], [hX + mw * 0.55, mY + 8]], 10, lip);
  // facial hair
  const FH = d.facial;
  if (FH) {
    const fc = FH.col, my = nY + hh * 0.11;
    const side = (sd: number, pp: [number, number][]) => pp.map(([x, y]) => [hX + sd * x * hw, my + y * hh] as P2);
    if (FH.kind === "walrus") for (const sd of [-1, 1]) { const o = catmull(side(sd, [[0.0, -0.06], [0.2, -0.08], [0.33, 0.02], [0.33, 0.2], [0.22, 0.12], [0.08, 0.07], [0.0, 0.03]]), true, 5); cel(p, o, fc, shade(fc, 0.78), -4, -4, 0.92); inkLoop(p, o, MID); }
    if (FH.kind === "stache") for (const sd of [-1, 1]) { const o = catmull(side(sd, [[0.0, -0.05], [0.18, -0.06], [0.27, 0.02], [0.2, 0.08], [0.06, 0.05]]), true, 5); cel(p, o, fc, shade(fc, 0.78), -3, -3, 0.9); inkLoop(p, o, MID); }
    if (FH.kind === "pencil") { const l = catmull([[hX - mw * 0.9, my + 4], [hX - mw * 0.4, my - 8], [hX, my - 2], [hX + mw * 0.4, my - 8], [hX + mw * 0.9, my + 4]], false, 6); p.stroke(l, 12, INK); p.stroke(l, 6.5, fc); }
    if (FH.kind === "chops") for (const sd of [-1, 1]) { const o = catmull(side(sd, [[0.5, -0.3], [0.38, -0.12], [0.34, 0.2], [0.46, 0.34], [0.52, 0.1]]).map(([x, y]) => [x, y + (my - hy)] as P2), true, 5); void o; const o2 = catmull([[hX + sd * hw * 0.5, hy - hh * 0.2], [hX + sd * hw * 0.37, hy - hh * 0.05], [hX + sd * hw * 0.34, hy + hh * 0.3], [hX + sd * hw * 0.44, hy + hh * 0.4], [hX + sd * hw * 0.52, hy + hh * 0.2]], true, 5); cel(p, o2, fc, shade(fc, 0.7), -3, -3, 0.9); inkLoop(p, o2, MID); }
    if (FH.kind === "beard") { const o = catmull([[hX - hw * 0.5, hy + hh * 0.16], [hX - hw * 0.5, hy + hh * 0.42], [hX - hw * 0.28, hy + hh * 0.64], [hX, hy + hh * 0.72], [hX + hw * 0.28, hy + hh * 0.64], [hX + hw * 0.5, hy + hh * 0.42], [hX + hw * 0.5, hy + hh * 0.16], [hX + hw * 0.34, hy + hh * 0.3], [hX + mw * 1.2, mY - 18], [hX, mY - 24], [hX - mw * 1.2, mY - 18], [hX - hw * 0.34, hy + hh * 0.3]], true, 5); cel(p, o, fc, shade(fc, 0.7), -hw * 0.05, -4, 0.97); inkLoop(p, o, MID + 1);
      if (mouth === "flat" || mouth === "frown" || mouth === "smile") p.stroke([[hX - mw * 0.5, mY + 4], [hX + mw * 0.5, mY + 4]], 9, "#5a1e28"); }
  }
  // overlay glasses
  if (G && !lens) for (const sd of [-1, 1]) {
    const gx = hX + sd * eyeX, gy = eyeY + 2, gw = hw * 0.17;
    if (G.kind === "shades") { const pts = rrect(gx, gy, gw * 1.12, gw * 0.95, 0.4); p.poly(pts, "#15151b", MID); p.stroke([[gx - gw * 0.6, gy - gw * 0.4], [gx - gw * 0.1, gy - gw * 0.6]], 7, "rgba(255,255,255,0.55)"); }
    else { const pts = G.kind === "aviator" ? catmull([[gx - gw * 1.1, gy - gw * 0.85], [gx + gw * 1.1, gy - gw * 0.85], [gx + gw * 0.9, gy + gw * 1.0], [gx, gy + gw * 1.25], [gx - gw * 0.9, gy + gw * 1.0]], true, 5) : catmull([[gx - gw * 1.1, gy - gw * 0.1], [gx - sd * gw * 1.3, gy - gw * 1.2], [gx + sd * gw * 1.6, gy - gw * 1.3], [gx + gw * 1.1, gy + gw * 0.9], [gx - gw * 0.8, gy + gw * 1.0]], true, 5);
      p.poly(pts, G.kind === "aviator" ? "rgba(190,140,70,0.2)" : "rgba(220,240,255,0.22)", 0); inkLoop(p, pts, 8, G.col); p.stroke([[gx - gw * 0.7, gy - gw * 0.5], [gx - gw * 0.2, gy - gw * 0.85]], 6, "rgba(255,255,255,0.75)"); }
  }
  if (G && G.kind !== "shades") { p.stroke([[hX - eyeX + hw * 0.16, eyeY - 4], [hX + eyeX - hw * 0.16, eyeY - 4]], 8); for (const sd of [-1, 1]) p.stroke([[hX + sd * (eyeX + (lens ? lr : hw * 0.17)), eyeY - 2], [hX + sd * (hw / 2 - 2), eyeY - 4]], 7); }

  // ---- hair / hats
  if (H) hairFront(p, d, { hX, hy, hw, hh, crown, brimY, hcol, sk });
  if (d.phones) { p.stroke(catmull([[hX - hw * 0.56, hy + hh * 0.02], [hX - hw * 0.52, crown - 18], [hX + hw * 0.52, crown - 18], [hX + hw * 0.56, hy + hh * 0.02]], false, 6), 17, INK); p.stroke(catmull([[hX - hw * 0.56, hy + hh * 0.02], [hX - hw * 0.52, crown - 18], [hX + hw * 0.52, crown - 18], [hX + hw * 0.56, hy + hh * 0.02]], false, 6), 10, "#3a3a44"); for (const sd of [-1, 1]) { p.ell(hX + sd * (hw / 2 + 4), hy + hh * 0.06, 30, 46, "#34343e", OUT - 3); p.ell(hX + sd * (hw / 2 + 4), hy + hh * 0.06, 15, 28, "#e0453b", 0); } }
  if (pose.blubber) { const k = pose.blubber, seeds = [[-0.22, crown + 14, 36], [0.15, crown - 8, 42], [-0.02, crown - 30, 30], [0.34, hy - 14, 24], [-0.36, hy + 30, 22]]; seeds.slice(0, Math.round(2 + 3 * k)).forEach(([x, y, r], i) => blub(p, hX + (x as number) * hw, y as number, r as number, 11 + i, 3)); }
  p.rot = null;
  for (const a of [aL, aR]) if (a.over) { const A = prepArm(a); stampOutline(p, [A.skin.poly, A.slv?.poly]); fillArm(a, A); propBack(a); finishArm(a, A); }
  if (pose.blubber) { const k = pose.blubber, n = Math.round(4 + 8 * k); p.clip(tp, () => { for (let i = 0; i < n; i++) blub(p, cx + (((i * 71) % 100) - 50) * T.wMid / 130, shY + 20 + ((i * 53) % 100) * T.h / 120, 22 + (i * 7) % 20, 40 + i, 3); }); }
};

// ---------------------------------------------------------------- hair + hats
const hairFront = (p: Pen, d: D3, c: { hX: number; hy: number; hw: number; hh: number; crown: number; brimY: number; hcol: string; sk: string }) => {
  const { hX, hy, hw, hh, crown, brimY, hcol } = c, H = d.hair!, big = H.big ?? 1;
  const dome = (rx: number, top: number, base: number): P2[] => { const o: P2[] = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + (Math.PI * i) / 24; o.push([hX + Math.cos(a) * rx, base + Math.sin(a) * (base - top)]); } return o; };
  const hairPoly = (pts: P2[], w = OUT - 1) => { cel(p, pts, hcol, shade(hcol, 0.68), -hw * 0.06, -6, 0.97); inkLoop(p, pts, w); p.ell(hX - hw * 0.22, (crown + hy) / 2 - hh * 0.12, hw * 0.12, hh * 0.04, "rgba(255,255,255,0.28)", 0, 0, 360, -30); };
  const X = (a: number) => hX + a * hw, Y = (b: number) => hy + b * hh;
  switch (H.kind) {
    case "hardhat": { const rx = 0.64 * hw * big, top = crown - 0.3 * hh * big, base = brimY + (big > 1 ? 0.08 * hh : 0), dm = dome(rx, top, base);
      cel(p, dm, hcol, shade(hcol, 0.78), -rx * 0.14, -6, 0.97); p.clip(dm, () => { p.poly([[hX - 20, top - 6], [hX + 20, top - 6], [hX + 20, base + 4], [hX - 20, base + 4]], shade(hcol, 0.94), INN); p.ell(hX - rx * 0.45, top + 0.26 * (base - top), rx * 0.18, 12, "rgba(255,255,255,0.7)", 0, 0, 360, -30); }); inkLoop(p, dm, OUT - 1);
      const br = ellP(hX, base + 2, hw * 0.88 * big, 20); cel(p, br, shade(hcol, 0.97), shade(hcol, 0.74), 0, -8, 0.95); inkLoop(p, br, OUT - 2); break; }
    case "flatcap": { const b = catmull([[X(-0.58), Y(-0.2)], [X(-0.52), crown - hh * 0.02], [X(0.05), crown - hh * 0.2], [X(0.62), crown - hh * 0.04], [X(0.6), Y(-0.2)]], true, 5); hairPoly(b);
      const pk = catmull([[X(-0.1), Y(-0.24)], [X(0.72), Y(-0.28)], [X(0.76), Y(-0.17)], [X(-0.1), Y(-0.15)]], true, 4); cel(p, pk, shade(hcol, 0.8), shade(hcol, 0.55), 0, -4, 0.9); inkLoop(p, pk, OUT - 3); p.dot(X(0.02), crown - hh * 0.14, 9, shade(hcol, 0.6)); break; }
    case "huntcap": { const rx = 0.6 * hw, dm = dome(rx, crown - 0.22 * hh, brimY + 6);
      for (const sd of [-1, 1]) { const f = catmull([[X(sd * 0.54), brimY - 8], [X(sd * 0.74), brimY + 14], [X(sd * 0.7), Y(0.3)], [X(sd * 0.46), Y(0.26)], [X(sd * 0.46), brimY + 12]], true, 5); cel(p, f, shade(hcol, 0.92), shade(hcol, 0.64), -4, -4, 0.92); inkLoop(p, f, OUT - 2); }
      cel(p, dm, hcol, shade(hcol, 0.72), -rx * 0.12, -6, 0.97); inkLoop(p, dm, OUT - 1);
      const pk = catmull([[X(-0.32), brimY + 4], [X(0.32), brimY + 4], [X(0.44), brimY + 28], [X(-0.44), brimY + 28]], true, 4); cel(p, pk, shade(hcol, 0.82), shade(hcol, 0.58), 0, -4, 0.9); inkLoop(p, pk, OUT - 3);
      p.dot(hX, crown - 0.2 * hh, 11, shade(hcol, 0.66)); p.ell(hX - rx * 0.4, crown - hh * 0.04, rx * 0.16, 11, "rgba(255,255,255,0.45)", 0, 0, 360, -25); break; }
    case "swoop": hairPoly(catmull([[X(-0.54), Y(0.2)], [X(-0.68), Y(-0.28)], [X(-0.52), crown - hh * 0.26], [X(-0.04), crown - hh * 0.5], [X(0.52), crown - hh * 0.38], [X(0.72), Y(-0.3)], [X(0.64), Y(0.2)], [X(0.46), Y(-0.1)], [X(0.14), Y(-0.28)], [X(-0.3), Y(-0.24)], [X(-0.46), Y(0.0)]], true, 6)); break;
    case "pomp": hairPoly(catmull([[X(-0.5), Y(-0.04)], [X(-0.56), crown + hh * 0.1], [X(-0.2), crown - hh * 0.14], [X(0.3), crown - hh * 0.26], [X(0.6), crown + hh * 0.04], [X(0.5), Y(-0.04)], [X(0.3), Y(-0.28)], [X(-0.3), Y(-0.32)]], true, 6)); p.stroke(catmull([[X(-0.3), crown + hh * 0.02], [X(0.05), crown - hh * 0.08], [X(0.4), crown - hh * 0.02]], false, 5), 6, mixA(shade(hcol, 1.9), 0.6)); break;
    case "hippie": hairPoly(catmull([[X(-0.52), Y(0.25)], [X(-0.56), crown + hh * 0.1], [X(0), crown - hh * 0.12], [X(0.56), crown + hh * 0.1], [X(0.52), Y(0.25)], [X(0.2), Y(-0.26)], [X(0), Y(-0.3)], [X(-0.2), Y(-0.26)]], true, 6)); p.band([[X(-0.55), Y(-0.24)], [X(0.55), Y(-0.24)]], H.col2 ?? "#d94a3a", 26, 5); break;
    case "long": hairPoly(catmull([[X(-0.54), Y(0.3)], [X(-0.58), crown + hh * 0.1], [X(0), crown - hh * 0.1], [X(0.58), crown + hh * 0.1], [X(0.54), Y(0.3)], [X(0.4), Y(-0.1)], [X(0.0), Y(-0.28)], [X(-0.4), Y(-0.1)]], true, 6)); if (H.col2) p.band([[X(-0.55), Y(-0.22)], [X(0.55), Y(-0.22)]], H.col2, 22, 5); break;
    case "beehive": { const top = crown - 0.78 * hh, pts = catmull([[X(-0.55), Y(-0.1)], [X(-0.62), crown - hh * 0.04], [X(-0.58), crown - hh * 0.26], [X(-0.5), crown - hh * 0.36], [X(-0.4), crown - hh * 0.56], [X(-0.2), top + 12], [X(0), top], [X(0.2), top + 12], [X(0.4), crown - hh * 0.56], [X(0.5), crown - hh * 0.36], [X(0.58), crown - hh * 0.26], [X(0.62), crown - hh * 0.04], [X(0.55), Y(-0.1)], [X(0.3), Y(-0.28)], [X(0), Y(-0.3)], [X(-0.3), Y(-0.28)]], true, 6);
      cel(p, pts, hcol, shade(hcol, 0.68), -hw * 0.08, -6, 0.97); p.clip(pts, () => { for (let i = 0; i < 4; i++) { const yy = crown - 0.02 * hh - i * 0.17 * hh, k = 1 - i * 0.2; p.stroke(catmull([[X(-0.7 * k), yy + 30], [X(0), yy - 6], [X(0.7 * k), yy - 26]], false, 6), 4.5, shade(hcol, 0.58)); } p.ell(X(-0.22), crown - 0.46 * hh, hw * 0.07, hh * 0.1, "rgba(255,255,255,0.3)", 0, 0, 360, 15); }); inkLoop(p, pts, OUT - 1); break; }
    case "bowl": hairPoly(catmull([[X(-0.54), Y(0.14)], [X(-0.6), crown + hh * 0.1], [X(0), crown - hh * 0.12], [X(0.6), crown + hh * 0.1], [X(0.54), Y(0.14)], [X(0.4), Y(-0.2)], [X(0), Y(-0.24)], [X(-0.4), Y(-0.2)]], true, 6)); break;
    case "scarf": { const pts = catmull([[X(-0.58), Y(0.32)], [X(-0.62), crown + hh * 0.1], [X(0), crown - hh * 0.16], [X(0.62), crown + hh * 0.1], [X(0.58), Y(0.32)], [X(0.4), Y(-0.06)], [X(0), Y(-0.24)], [X(-0.4), Y(-0.06)]], true, 6);
      cel(p, pts, hcol, shade(hcol, 0.72), -hw * 0.06, -6, 0.97); p.clip(pts, () => { for (let i = 0; i < 12; i++) p.dot(X((((i * 47) % 100) - 50) / 90), crown + (((i * 31) % 100) / 100) * hh * 0.5, 8, H.col2 ?? "#fff"); }); inkLoop(p, pts, OUT - 1);
      p.ell(X(0.36), Y(0.56), 22, 17, hcol, OUT - 3); p.poly([[X(0.36), Y(0.62)], [X(0.22), Y(0.92)], [X(0.44), Y(0.8)]], hcol, OUT - 4); break; }
    case "fringe": for (const sd of [-1, 1]) { const o = catmull([[X(sd * 0.5), Y(-0.3)], [X(sd * 0.68), Y(-0.1)], [X(sd * 0.64), Y(0.2)], [X(sd * 0.48), Y(0.14)]], true, 5); cel(p, o, hcol, shade(hcol, 0.7), -4, -4, 0.9); inkLoop(p, o, OUT - 3); } p.stroke(catmull([[X(-0.3), crown + hh * 0.1], [X(0), crown + hh * 0.02], [X(0.3), crown + hh * 0.1]], false, 5), 8, hcol); break;
    case "afro": hairPoly(catmull([[X(-0.5), Y(-0.04)], [X(-0.62), crown - hh * 0.1], [X(-0.3), crown - hh * 0.44], [X(0.3), crown - hh * 0.44], [X(0.62), crown - hh * 0.1], [X(0.5), Y(-0.04)], [X(0.3), Y(-0.3)], [X(-0.3), Y(-0.3)]], true, 6)); break;
    case "ball": { const dm = dome(hw * 0.56, crown - 0.16 * hh, brimY + 14); cel(p, dm, hcol, shade(hcol, 0.72), -hw * 0.06, -5, 0.97); inkLoop(p, dm, OUT - 1);
      const pk = catmull([[X(-0.18), brimY + 8], [X(0.74), brimY + 4], [X(0.78), brimY + 30], [X(-0.18), brimY + 30]], true, 4); cel(p, pk, shade(hcol, 0.84), shade(hcol, 0.58), 0, -5, 0.9); inkLoop(p, pk, OUT - 3); p.dot(hX, crown - 0.14 * hh, 9, shade(hcol, 0.6)); break; }
    case "bun": hairPoly(catmull([[X(-0.54), Y(-0.02)], [X(-0.58), crown + hh * 0.1], [X(0), crown - hh * 0.12], [X(0.58), crown + hh * 0.1], [X(0.54), Y(-0.02)], [X(0.3), Y(-0.28)], [X(-0.3), Y(-0.28)]], true, 6)); break;
    case "perm": hairPoly(catmull([[X(-0.54), Y(0.0)], [X(-0.66), crown - hh * 0.06], [X(-0.3), crown - hh * 0.34], [X(0.3), crown - hh * 0.34], [X(0.66), crown - hh * 0.06], [X(0.54), Y(0.0)], [X(0.3), Y(-0.28)], [X(-0.3), Y(-0.28)]], true, 6)); break;
    case "short": hairPoly(catmull([[X(-0.54), Y(0.02)], [X(-0.56), crown + hh * 0.1], [X(0), crown - hh * 0.12], [X(0.56), crown + hh * 0.1], [X(0.54), Y(0.02)], [X(0.32), Y(-0.28)], [X(-0.32), Y(-0.28)]], true, 6)); break;
  }
};

// ---------------------------------------------------------------- props behind the hand
const prop = (p: Pen, a: { name: ArmName3; sd: number; H: P2 }, pose: Pose3, g: { crown: number; cx: number; sole: number }) => {
  const [x, y] = a.H, s = a.sd;
  switch (a.name) {
    case "clip": { const cx0 = x + s * 14; p.poly([[cx0 - 50, y - 120], [cx0 + 50, y - 120], [cx0 + 50, y + 34], [cx0 - 50, y + 34]], "#c08840", OUT - 3); p.poly([[cx0 - 38, y - 106], [cx0 + 38, y - 106], [cx0 + 38, y + 22], [cx0 - 38, y + 22]], "#fbfaf4", MID - 2); for (let i = 0; i < 5; i++) p.stroke([[cx0 - 26, y - 84 + i * 21], [cx0 + (i % 2 ? 6 : 26), y - 84 + i * 21]], 6, "#5a6a80"); p.poly([[cx0 - 18, y - 134], [cx0 + 18, y - 134], [cx0 + 18, y - 110], [cx0 - 18, y - 110]], "#9aa1aa", MID - 2); break; }
    case "sticks": { for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const sx = x - 42 + i * 17 + r * 8, o = r * 8; p.poly([[sx - 9, y - 130 - o], [sx + 9, y - 130 - o], [sx + 9, y - 30 - o], [sx - 9, y - 30 - o]], r ? "#b8281f" : "#e23b2f", MID - 2); }
      for (const yy of [-100, -56]) p.poly([[x - 56, y + yy], [x + 56, y + yy], [x + 56, y + yy + 14], [x - 56, y + yy + 14]], "#d7b98a", MID - 2); p.stroke([[x - 6, y - 134], [x - 12, y - 156], [x + 8, y - 168]], 5, INK); break; }
    case "keys": { p.ell(x, y - 22, 20, 20, null, MID); for (const [dx, col] of [[-22, "#e0b836"], [0, "#cfd3da"], [22, "#e0b836"]] as const) { p.stroke([[x, y - 8], [x + dx, y + 40]], 7, INK); p.ell(x + dx, y + 48, 13, 15, col, MID - 2); p.stroke([[x + dx, y + 62], [x + dx, y + 82]], 7, col); } break; }
    case "mic": { p.stroke([[x, y + 4], [x + s * 50, y + 110], [x + s * 110, 962]], 5); p.band([[x, y + 8], [x, y - 44]], "#2a2a30", 22, 4, "round"); p.ell(x, y - 78, 32, 36, "#3d3d44", MID); for (let i = -1; i <= 1; i++) p.stroke([[x - 22, y - 78 + i * 14], [x + 22, y - 78 + i * 14]], 4, "#5a5a63"); p.stroke([[x - 20, y - 48], [x + 20, y - 48]], 7, "#d0d4da"); break; }
    case "binos": { for (const sd of [-1, 1]) { const bx = x + sd * -34; p.poly(rrect(bx, y + 2, 28, 54, 0.4), "#2b2f36", MID); p.ell(bx, y + 8, 22, 22, "#6fa6cf", MID - 2); p.ell(bx - 6, y + 2, 6, 6, "#fff", 0); } p.poly([[x - 50, y - 12], [x - 18, y - 12], [x - 18, y + 14], [x - 50, y + 14]], "#3b4048", INN); break; }
    case "umbrella": { const u = pose.umbrella ?? 0;
      if (u < 0.12) { p.band([[x, y + 30], [x + s * 90, y - 320]], "#2a2a30", 12, 4, "round"); p.poly([[x - 8, y - 50], [x + 28, y - 70], [x + s * 90, y - 320], [x + 6, y - 170]], "#e0463c", MID); }
      else { const R = 230 * Math.min(1.12, u), by = g.crown - 36, xc = g.cx + s * 26; p.band([[x, y + 24], [xc, by]], "#2a2a30", 12, 4, "round");
        const pts: P2[] = []; for (let i = 0; i <= 24; i++) { const an = Math.PI + (Math.PI * i) / 24; pts.push([xc + Math.cos(an) * R, by + Math.sin(an) * R * 0.55]); } for (let i = 0; i <= 8; i++) pts.push([xc + R - (2 * R * i) / 8, by + (i % 2 ? 20 : 0)]);
        cel(p, pts, "#e8483d", "#b82e26", -R * 0.12, -10, 0.95); inkLoop(p, pts, OUT - 2); for (let i = 1; i < 4; i++) { const an = Math.PI + (Math.PI * i) / 4; p.stroke([[xc, by - R * 0.55], [xc + Math.cos(an) * R * 0.95, by + 8]], 5, "#a82b24"); } }
      break; }
    case "cane": p.band([[x, y], [x + s * 8, g.sole - 4]], "#8a5a30", 18, 5, "round"); p.stroke([[x, y], [x - s * 30, y - 8], [x - s * 34, y - 36]], 18, "#8a5a30"); break;
    case "bag": p.stroke([[x - 14, y], [x - 36, y + 34], [x + 36, y + 34], [x + 14, y]], 8); p.poly(rrect(x, y + 70, 54, 44, 0.3), "#8a3b2a", MID); p.stroke([[x - 48, y + 52], [x + 48, y + 52]], 5, "#4a2318"); p.dot(x, y + 52, 8, "#e8c24a"); break;
    case "shovel": p.band([[x, y - 190], [x - s * 6, g.sole - 90]], "#a8743c", 16, 5, "round"); p.poly([[x - s * 6 - 40, g.sole - 98], [x - s * 6 + 40, g.sole - 98], [x - s * 6 + 32, g.sole - 12], [x - s * 6, g.sole + 6], [x - s * 6 - 32, g.sole - 12]], "#8d949c", MID); break;
  }
};

// ================================================================================================================
// DESIGNS
// ================================================================================================================
const SKN = ["#ffd9ae", "#f5c08e", "#e8c4a0", "#c98a5c", "#9a6340"];
const A = (w0: number, w1: number, len: number) => ({ w: [w0, w1] as [number, number], len });
export const D3s: Record<string, D3> = {
  // noodle beanpole: tiny body, giant neck, egg head, big round glasses, hard hat far too big
  thornton: { id: "thornton", name: "THORNTON", hm: 1.88, skin: SKN[0], legL: 300, legW: [40, 30], shoe: { col: "#3d2a22", kind: "clown", big: 1.0 }, pants: { col: "#8d98ad" },
    torso: { h: 160, wTop: 140, wMid: 124, wBot: 116, col: "#f7f4ea", kind: "shirt", collar: "#ffffff", tie: "#2b2f6e", tieW: 0.7, pens: true, sleeve: 0.3, sleeveCol: "#f7f4ea", belt: "#3a2a20" },
    neckL: 128, neckW: 34, head: { w: 200, h: 250, shape: "egg" }, face: { nose: "long", noseS: 0.9, brow: "thin", browCol: "#3a2a1c", eye: 1.0 }, hair: { kind: "hardhat", col: "#fbfaf2", big: 1.18 },
    glasses: { kind: "round", col: "#26282e" }, arm: A(24, 18, 270), hand: 1.05, idle: { L: "clip", R: "hip", lean: 22, hipX: -16, tilt: 6 } },
  // fireplug: almost as wide as tall, square jaw, walrus moustache, patched field jacket, flat cap
  veteran: { id: "veteran", name: "VETERAN", hm: 1.62, skin: SKN[1], legL: 70, legW: [78, 66], shoe: { col: "#2e251f", kind: "boot", big: 1.1 }, pants: { col: "#4c5a33" },
    torso: { h: 250, wTop: 320, wMid: 336, wBot: 290, col: "#5f7a34", kind: "jacket", under: "#8a9a50", lapel: "#6f8a3c", lapelW: 0.6, patch: true, sleeve: 1, cuff: "#4c5a33" },
    neckL: 0, neckW: 140, head: { w: 290, h: 250, shape: "jaw" }, face: { nose: "big", noseS: 1.15, brow: "bushy", browCol: "#d0d0d4", eye: 0.8, mDy: 0.06 }, hair: { kind: "flatcap", col: "#907c58" }, facial: { kind: "walrus", col: "#d8d8dc" },
    arm: A(64, 52, 200), hand: 1.3, idle: { L: "cross", R: "cross", lean: -10, tilt: -4, expr: "angry" } },
  // slick 70s anchor: gigantic swoopy hair, chops, wide lapels, huge tie, toothy grin, mic
  reporter: { id: "reporter", name: "REPORTER", hm: 1.80, skin: SKN[0], legL: 250, legW: [48, 38], shoe: { col: "#2a1f1a", kind: "plat", big: 1.05 }, pants: { col: "#6b4a30", flare: 40 },
    torso: { h: 200, wTop: 170, wMid: 148, wBot: 130, col: "#8a5a34", kind: "jacket", under: "#f3ead4", lapel: "#a46a3c", lapelW: 1.5, tie: "#ff7a1a", tieW: 2.6, sleeve: 1, cuff: "#f3ead4" },
    neckL: 36, neckW: 56, head: { w: 220, h: 250, shape: "egg" }, face: { nose: "button", noseS: 1.0, brow: "bold", browCol: "#2a1c14", eye: 1.0, grinDefault: true }, hair: { kind: "swoop", col: "#33201a" }, facial: { kind: "chops", col: "#33201a" },
    arm: A(44, 34, 290), hand: 1.1, idle: { L: "hip", R: "mic", lean: -14, hipX: 20, tilt: -6, expr: "grin" } },
  // burly bear: huge beard, headphones, rolled-up denim sleeves
  cameraman: { id: "cameraman", name: "CAMERAMAN", hm: 1.82, skin: SKN[2], legL: 170, legW: [74, 60], shoe: { col: "#6a4630", kind: "boot", big: 1.1 }, pants: { col: "#3a4366" },
    torso: { h: 240, wTop: 290, wMid: 310, wBot: 240, col: "#4a86d0", kind: "shirt", collar: "#3a6cb0", sleeve: 0.55, sleeveCol: "#4a86d0" },
    neckL: 0, neckW: 120, head: { w: 240, h: 220, shape: "round" }, face: { nose: "big", noseS: 1.1, brow: "bold", browCol: "#3a2616", eye: 0.9 }, hair: { kind: "short", col: "#3a2616" }, facial: { kind: "beard", col: "#4a2f1c" }, phones: true,
    arm: A(66, 54, 220), hand: 1.25, idle: { L: "down", R: "hip", lean: 12, hipX: -14, tilt: 5 } },
  // beach ball: round, jolly, red plaid, orange hunting cap with ear flaps, binoculars
  boss: { id: "boss", name: "BOSS", hm: 1.74, skin: SKN[1], legL: 90, legW: [70, 56], shoe: { col: "#4e3420", kind: "boot", big: 1.1 }, pants: { col: "#6a5538" },
    torso: { h: 300, wTop: 250, wMid: 420, wBot: 340, col: "#d02f38", kind: "jacket", plaid: "#16161c", plaidStep: 62, under: "#e6dcc8", lapel: "#d02f38", lapelW: 0.3, binoc: true, sleeve: 1, cuff: "#16161c" },
    neckL: 0, neckW: 120, head: { w: 270, h: 235, shape: "round" }, face: { nose: "bulb", noseS: 1.2, brow: "bushy", browCol: "#7a5a3a", eye: 0.9, cheek: "#f4806e", grinDefault: true }, hair: { kind: "huntcap", col: "#ff8a1c" }, facial: { kind: "stache", col: "#8a6a44" },
    arm: A(66, 54, 230), hand: 1.3, idle: { L: "hip", R: "hip", lean: -8, tilt: 4, expr: "happy" } },
  // long noodle with a lantern jaw: aviators, chops, mustard turtleneck + brown blazer, flares, hip-shot
  owner: { id: "owner", name: "CAR OWNER", hm: 1.84, skin: SKN[0], legL: 296, legW: [36, 26], shoe: { col: "#3a2a22", kind: "plat", big: 1.0 }, pants: { col: "#4a5068", flare: 46 },
    torso: { h: 190, wTop: 130, wMid: 110, wBot: 104, col: "#7a4a28", kind: "jacket", under: "#e0a820", turtle: "#e0a820", lapel: "#8e5832", lapelW: 1.0, sleeve: 1, cuff: "#e0a820" },
    neckL: 80, neckW: 40, head: { w: 190, h: 270, shape: "jaw" }, face: { nose: "hook", noseS: 1.0, brow: "bold", browCol: "#2a1810", eye: 0.9 }, hair: { kind: "pomp", col: "#2a1810" }, facial: { kind: "chops", col: "#2a1810" }, glasses: { kind: "aviator", col: "#d0b440" },
    arm: A(28, 20, 300), hand: 1.0, idle: { L: "hip", R: "down", lean: -16, hipX: 34, tilt: -7 } },
  // bowling pin leaning back: slicked hair, pencil moustache, loud check jacket, huge grin, gold watch
  salesman: { id: "salesman", name: "SALESMAN", hm: 1.64, skin: SKN[0], legL: 130, legW: [56, 44], shoe: { col: "#f6f4ee", kind: "clown", big: 1.1 }, pants: { col: "#f4f1e8", flare: 34 },
    torso: { h: 270, wTop: 200, wMid: 340, wBot: 230, col: "#f7cc2e", kind: "jacket", plaid: "#1c5fd8", plaidStep: 66, under: "#ffffff", lapel: "#e8b61c", lapelW: 1.3, tie: "#d6282a", tieW: 2.4, sleeve: 1, cuff: "#ffffff", watch: true },
    neckL: 12, neckW: 96, head: { w: 250, h: 225, shape: "wide" }, face: { nose: "bulb", noseS: 1.15, brow: "bold", browCol: "#1c1612", eye: 1.0, cheek: "#f4806e", grinDefault: true, mDy: 0.05 }, hair: { kind: "pomp", col: "#1c1612" }, facial: { kind: "pencil", col: "#1c1612" },
    arm: A(50, 40, 230), hand: 1.2, glove: false, idle: { L: "hip", R: "lapel", lean: -34, hipX: 22, tilt: -9, expr: "grin" } },
  // tiny gumdrop: headscarf, cat-eye glasses, pink polka dress, white gloves, handbag
  lady: { id: "lady", name: "UMBRELLA LADY", hm: 1.45, skin: SKN[2], legL: 56, legW: [34, 28], shoe: { col: "#7a3a2a", kind: "pump", big: 1.0 }, pants: { col: "#e0629a", bare: true },
    torso: { h: 230, wTop: 130, wMid: 210, wBot: 290, col: "#ec6aa6", kind: "dress", dots: "#fbe6f0", collar: "#fbe6f0", sleeve: 0.5, hemExtra: 24 },
    neckL: 0, neckW: 66, head: { w: 220, h: 205, shape: "round" }, face: { nose: "button", noseS: 1.0, brow: "thin", browCol: "#b8b8c0", eye: 0.95, cheek: "#f4806e", lips: "#c4506a" }, hair: { kind: "scarf", col: "#f1dd9c", col2: "#c4506a" }, glasses: { kind: "round", col: "#9a3b8a" },
    arm: A(36, 28, 190), hand: 1.0, glove: true, idle: { L: "bag", R: "lapel", lean: 8, hipX: -10, tilt: 6 } },
};
const workerD = (i: number): D3 => {
  const v = [
    { n: "tall", hm: 1.9, legL: 250, th: 190, w: [150, 150, 128], nk: 46, hw: 200, hh: 215, sh: "long" as Shape3, sk: 3, hip: 18, lean: 10, ar: 240 },
    { n: "round", hm: 1.68, legL: 80, th: 250, w: [210, 330, 270], nk: 0, hw: 260, hh: 220, sh: "round" as Shape3, sk: 1, hip: -14, lean: -8, ar: 180 },
    { n: "young", hm: 1.76, legL: 190, th: 190, w: [170, 160, 140], nk: 28, hw: 220, hh: 235, sh: "egg" as Shape3, sk: 0, hip: 24, lean: -12, ar: 215 },
    { n: "old", hm: 1.66, legL: 120, th: 230, w: [230, 250, 220], nk: 6, hw: 250, hh: 225, sh: "square" as Shape3, sk: 4, hip: -10, lean: 6, ar: 185 },
  ][i % 4];
  return { id: `worker${i}`, name: `WORKER ${v.n.toUpperCase()}`, hm: v.hm, skin: SKN[v.sk], legL: v.legL, legW: [v.legL > 200 ? 38 : 60, v.legL > 200 ? 30 : 48], shoe: { col: "#5a4030", kind: "boot", big: 1.05 }, pants: { col: ["#4a5a8a", "#6a5a3a", "#3f5f78", "#5f5a3f"][i % 4] },
    torso: { h: v.th, wTop: v.w[0], wMid: v.w[1], wBot: v.w[2], col: "#ff8a1a", kind: "vest", under: ["#d8d0b8", "#8da8c8", "#c8a87c", "#a8b888"][i % 4], stripes: "#f0efc0", sleeve: 1, sleeveCol: ["#d8d0b8", "#8da8c8", "#c8a87c", "#a8b888"][i % 4], belt: "#3a3a3a" },
    neckL: v.nk, neckW: 70, head: { w: v.hw, h: v.hh, shape: v.sh }, face: { nose: i % 2 ? "big" : "button", noseS: 1, brow: i === 3 ? "bushy" : "bold", browCol: i === 3 ? "#cfcfd4" : "#3a2a1c", eye: 0.95 },
    hair: { kind: "hardhat", col: ["#fbfaf2", "#ffd428", "#fbfaf2", "#ff6a28"][i % 4] }, facial: i === 1 ? { kind: "stache", col: "#3a2a1c" } : i === 3 ? { kind: "walrus", col: "#cfcfd4" } : undefined,
    arm: A(i % 2 ? 56 : 36, i % 2 ? 46 : 28, v.ar), hand: 1.15, idle: { L: i % 2 ? "hip" : "down", R: i === 2 ? "hip" : "down", lean: v.lean, hipX: v.hip, tilt: v.lean * 0.4 } };
};
for (let i = 0; i < 4; i++) D3s[`worker${i}`] = workerD(i);
const C = (id: string, name: string, o: Partial<D3> & { kind?: "m" | "f" | "kid"; hipv?: number }): D3 => {
  const kid = o.kind === "kid", f = o.kind === "f", hv = o.hipv ?? o.idle?.hipv ?? 14;
  const d: D3 = { id, name, hm: kid ? 1.2 : f ? 1.66 : 1.76, skin: SKN[0], legL: kid ? 110 : 210, legW: kid ? [38, 30] : [44, 34], shoe: { col: "#4a3426", kind: "clown", big: kid ? 0.95 : 1 }, pants: { col: "#3d4268" },
    torso: { h: kid ? 140 : 190, wTop: kid ? 120 : 150, wMid: kid ? 130 : 150, wBot: kid ? 120 : 130, col: "#d06820", kind: "shirt", sleeve: 1 }, neckL: kid ? 0 : 20, neckW: kid ? 50 : 50,
    head: { w: kid ? 220 : 210, h: kid ? 200 : 230, shape: "egg" }, face: { nose: "button", brow: "bold", browCol: "#3a2a1c", eye: kid ? 1.1 : 1 }, arm: A(kid ? 30 : 36, kid ? 24 : 28, kid ? 128 : 182), hand: 1.1,
    idle: { L: "down", R: "down", lean: hv * -0.5, hipX: hv, tilt: hv * 0.3 } };
  return { ...d, ...o, face: { ...d.face, ...(o.face ?? {}) }, torso: { ...d.torso, ...(o.torso ?? {}) }, pants: { ...d.pants, ...(o.pants ?? {}) }, idle: { ...d.idle, ...(o.idle ?? {}) } } as D3;
};
export const CROWD3: D3[] = [
  C("hippie", "HIPPIE", { kind: "m", skin: SKN[1], hair: { kind: "hippie", col: "#8a5426", col2: "#e04a3a" }, facial: { kind: "beard", col: "#a8702e" }, torso: { h: 200, wTop: 150, wMid: 140, wBot: 126, col: "#e8dcc0", kind: "vest", under: "#e0782a", dots: "#e04a3a", sleeve: 1, sleeveCol: "#e0782a" }, pants: { col: "#3a5a9a", flare: 44 }, shoe: { col: "#8a6a40", kind: "clown" }, idle: { L: "fistUp", R: "down", hipv: 20 } }),
  C("mum", "MUM, BEEHIVE", { kind: "f", hair: { kind: "beehive", col: "#b0743a" }, torso: { h: 220, wTop: 120, wMid: 160, wBot: 230, col: "#2e9ab8", kind: "dress", hemBand: "#f6ead0", sleeve: 0.5, hemExtra: 22 }, legL: 150, pants: { col: "#2e9ab8", bare: true }, shoe: { col: "#3a2a22", kind: "pump" }, face: { eye: 1.05, lashes: true, lips: "#d04a62", cheek: "#f4806e", nose: "button", brow: "thin", browCol: "#6a4a2c" }, idle: { L: "hip", R: "down", hipv: 20 } }),
  C("bowlkid", "KID, BOWL CUT", { kind: "kid", skin: SKN[2], hair: { kind: "bowl", col: "#3a2616" }, torso: { h: 140, wTop: 130, wMid: 140, wBot: 120, col: "#f0b428", kind: "tee", stripes: "#ffffff", sleeve: 0.35 }, pants: { col: "#2f5a8a" }, shoe: { col: "#d0342f", kind: "sneaker" }, head: { w: 230, h: 205, shape: "round" }, idle: { L: "down", R: "down", hipv: 6 } }),
  C("teen", "TEEN, BELL-BOTTOMS", { kind: "m", skin: SKN[3], hair: { kind: "afro", col: "#17171b" }, torso: { h: 190, wTop: 140, wMid: 130, wBot: 120, col: "#c4306a", kind: "shirt", collar: "#f4ead0", sleeve: 1 }, pants: { col: "#7a5ab0", flare: 60 }, shoe: { col: "#d0342f", kind: "plat" }, legL: 240, idle: { L: "hip", R: "pointUp", hipv: 26 } }),
  C("caneman", "OLD MAN, CANE", { kind: "m", skin: SKN[1], hair: { kind: "fringe", col: "#d8d8dc" }, facial: { kind: "stache", col: "#d8d8dc" }, glasses: { kind: "round", col: "#6a4a30" }, torso: { h: 190, wTop: 150, wMid: 160, wBot: 140, col: "#7a5236", kind: "jacket", under: "#f0e6c8", lapel: "#8e6244", lapelW: 0.7, sleeve: 1 }, pants: { col: "#7a806a" }, legL: 170, face: { nose: "bulb", brow: "bushy", browCol: "#d8d8dc", eye: 1 }, idle: { L: "down", R: "cane", lean: 16, hipv: 10 } }),
  C("dad", "DAD, PLAID + SHADES", { kind: "m", hair: { kind: "short", col: "#5a3b25" }, glasses: { kind: "shades", col: "#15151b" }, facial: { kind: "stache", col: "#5a3b25" }, torso: { h: 200, wTop: 170, wMid: 190, wBot: 160, col: "#3f8a3c", kind: "shirt", plaid: "#e8e0a8", plaidStep: 58, sleeve: 1 }, pants: { col: "#7a6a4a" }, idle: { L: "hip", R: "hip", hipv: 14 } }),
  C("scarfgal", "SCARF WOMAN", { kind: "f", skin: SKN[2], hair: { kind: "scarf", col: "#d0342f", col2: "#f8f0e0" }, torso: { h: 220, wTop: 130, wMid: 170, wBot: 240, col: "#f0b428", kind: "dress", sleeve: 0.9, hemExtra: 22 }, legL: 150, pants: { col: "#f0b428", bare: true }, shoe: { col: "#7a3a2a", kind: "pump" }, face: { eye: 1, lashes: true, lips: "#c4506a", cheek: "#f4806e", nose: "button", brow: "thin", browCol: "#4a3020" }, idle: { L: "lapel", R: "down", hipv: 16 } }),
  C("capkid", "KID, BALL CAP", { kind: "kid", skin: SKN[3], hair: { kind: "ball", col: "#e8453c" }, torso: { h: 140, wTop: 130, wMid: 140, wBot: 120, col: "#3b8af6", kind: "tee", sleeve: 0.35 }, pants: { col: "#7a6a52" }, shoe: { col: "#f4f4f6", kind: "sneaker" }, head: { w: 230, h: 205, shape: "round" }, idle: { L: "hip", R: "wave", hipv: 12 } }),
  C("bigguy", "BIG GUY, MUTTONS", { kind: "m", skin: SKN[1], hair: { kind: "short", col: "#8a5426" }, facial: { kind: "chops", col: "#8a5426" }, torso: { h: 220, wTop: 220, wMid: 270, wBot: 220, col: "#7a8a2a", kind: "shirt", collar: "#f0e6c8", sleeve: 1 }, pants: { col: "#8a7a52", flare: 30 }, legL: 150, legW: [58, 46], arm: A(54, 44, 178), head: { w: 240, h: 230, shape: "round" }, face: { nose: "big", brow: "bold", browCol: "#6a4020", eye: 0.95 }, idle: { L: "hip", R: "down", hipv: 10 } }),
  C("longhair", "LONG-HAIR GAL", { kind: "f", skin: SKN[4], hair: { kind: "long", col: "#18181c", col2: "#2e9ab8" }, torso: { h: 220, wTop: 130, wMid: 160, wBot: 230, col: "#f0e6c8", kind: "dress", dots: "#e0782a", sleeve: 0.7, hemExtra: 22 }, legL: 150, pants: { col: "#f0e6c8", bare: true }, shoe: { col: "#c0944a", kind: "sneaker" }, face: { eye: 1.05, lashes: true, lips: "#b04a5a", nose: "button", brow: "thin", browCol: "#18181c" }, idle: { L: "wave", R: "hip", hipv: 22 } }),
  C("flatcap", "FLAT-CAP UNCLE", { kind: "m", hair: { kind: "flatcap", col: "#6a6a5e" }, facial: { kind: "walrus", col: "#c4c4c8" }, torso: { h: 200, wTop: 180, wMid: 200, wBot: 170, col: "#8a8a76", kind: "jacket", under: "#f0e6c8", lapel: "#9a9a86", lapelW: 0.6, sleeve: 1 }, pants: { col: "#2a3050" }, legL: 160, face: { nose: "big", brow: "bushy", browCol: "#c4c4c8", eye: 0.9 }, idle: { L: "cross", R: "cross", lean: -6, hipv: 8, expr: "smug" } }),
  C("bunmum", "MUM, BUN", { kind: "f", skin: SKN[1], hair: { kind: "bun", col: "#5a3b25" }, glasses: { kind: "round", col: "#a03a6a" }, torso: { h: 220, wTop: 130, wMid: 170, wBot: 240, col: "#9a3b7a", kind: "dress", hemBand: "#f6ead0", sleeve: 0.6, hemExtra: 22 }, legL: 150, pants: { col: "#9a3b7a", bare: true }, shoe: { col: "#f4f4f6", kind: "sneaker" }, face: { eye: 1, lashes: true, lips: "#c4506a", nose: "button", brow: "thin", browCol: "#5a3b25" }, idle: { L: "down", R: "bag", hipv: 14 } }),
];
for (const c of CROWD3) D3s[c.id] = c;
/** head centre (design px) of a design, for crops */
export const headCenter3 = (d: D3): [number, number] => {
  const ank = 975 - 34, hipY = ank - d.legL, shY = hipY - d.torso.h, neckTop = shY - d.neckL;
  return [300, neckTop - d.head.h * 0.38];
};
