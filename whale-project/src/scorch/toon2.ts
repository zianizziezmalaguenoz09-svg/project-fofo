// toon2: v2 character rig ("real characters, not stickmen"). PARALLEL to toon.ts: nothing in the film imports this yet.
// Design space 600 x 1000 (soles at y = 975), same Pen + ink style as v1. A character is a DESIGN (build, head, face, hair, clothes)
// drawn by drawChar2(pen, design, pose). Bodies have necks, shoulders, tapered limbs, 4-finger hands, real shoes.
import { Pen, INK, mix, shade, blub } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const L2 = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const SK_SH = "#d9a98a";

// ---------------- geometry helpers ----------------
/** Catmull-Rom through pts (closed or open) as a dense polyline */
export const catmull = (pts: P2[], closed: boolean, n = 7): P2[] => {
  const out: P2[] = [], N = pts.length;
  const g = (i: number) => (closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))]);
  const segs = closed ? N : N - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  if (!closed) out.push(pts[N - 1]);
  return out;
};
/** width-varying tube along a centreline (widths interpolated by index along `ws`), round caps, ink outline, optional shade stripe */
export const tube = (p: Pen, pts: P2[], ws: number[], fill: string, ow = 6, shadeCol?: string, from = 0, to = 1) => {
  let c = catmull(pts, false, 8);
  if (from > 0 || to < 1) { const a = Math.floor(from * (c.length - 1)), b = Math.max(a + 2, Math.ceil(to * (c.length - 1)) + 1); c = c.slice(a, b); }
  const w = (i: number) => { const t = (i / (c.length - 1)) * (ws.length - 1), k = Math.min(ws.length - 2, Math.floor(t)); return (lerp(ws[k], ws[k + 1], t - k) / 2) * (ws.length === 1 ? 1 : 1); };
  const A: P2[] = [], B: P2[] = [];
  c.forEach((q, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const h = ws.length === 1 ? ws[0] / 2 : w(i);
    A.push([q[0] + nx * h, q[1] + ny * h]); B.push([q[0] - nx * h, q[1] - ny * h]);
  });
  const capAt = (q: P2, nb: P2, h: number, end: boolean): P2[] => {
    const a = end ? Math.atan2(q[1] - nb[1], q[0] - nb[0]) : Math.atan2(q[1] - nb[1], q[0] - nb[0]), r: P2[] = [];
    for (let i = 1; i < 7; i++) { const t = a + Math.PI / 2 - (Math.PI * i) / 7; void end; r.push([q[0] + Math.cos(t) * h, q[1] + Math.sin(t) * h]); }
    return r;
  };
  const hEnd = ws.length === 1 ? ws[0] / 2 : ws[ws.length - 1] / 2, hSt = ws[0] / 2;
  const poly = [...A, ...capAt(c[c.length - 1], c[c.length - 2], hEnd, true), ...B.reverse(), ...capAt(c[0], c[1], hSt, false)];
  p.poly(poly, fill, ow);
  if (shadeCol) p.clip(poly, () => { const off: P2[] = c.map((q, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; return [q[0] - (nx / l) * w(i) * 0.75, q[1] - (ny / l) * w(i) * 0.75] as P2; }); p.stroke(off, ws[0] * 0.5, shadeCol); });
};
/** superellipse head outline. shape params: nTop / nBot exponents, chin taper, top taper (pear), jaw bulge */
export type HeadShape = "egg" | "square" | "round" | "pear" | "long" | "wide";
const HS: Record<HeadShape, { nt: number; nb: number; chin: number; top: number }> = {
  egg: { nt: 2.0, nb: 2.2, chin: 0.30, top: 0 }, square: { nt: 3.0, nb: 4.2, chin: 0.04, top: 0 }, round: { nt: 2.0, nb: 2.0, chin: 0.08, top: 0 },
  pear: { nt: 2.2, nb: 2.4, chin: 0.0, top: 0.22 }, long: { nt: 2.4, nb: 2.6, chin: 0.2, top: 0.06 }, wide: { nt: 2.4, nb: 2.8, chin: 0.1, top: 0 },
};
const headPts = (cx: number, cy: number, w: number, h: number, shape: HeadShape, n = 56): P2[] => {
  const s = HS[shape], pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), e = 2 / (sn < 0 ? s.nt : s.nb);
    let x = Math.sign(c) * Math.abs(c) ** e, y = Math.sign(sn) * Math.abs(sn) ** e;
    if (y > 0) x *= 1 - s.chin * y * y; else x *= 1 - s.top * y * y;
    pts.push([cx + (x * w) / 2, cy + (y * h) / 2]);
  }
  return pts;
};

// ---------------- design types ----------------
export type Gesture = "relax" | "open" | "fist" | "point" | "thumbs" | "palm" | "grip" | "wave";
export type NoseKind = "button" | "big" | "hook" | "long" | "pig" | "bulb";
export type Expr2 = "neutral" | "happy" | "shocked" | "angry" | "worried" | "sad" | "scream" | "gag" | "smug" | "grin";
export type Design = {
  id: string; name: string;
  /** body height in metres (for scaling in the world) */
  hm: number;
  skin: string;
  // body (design px)
  legL: number; legW: [number, number, number]; torsoH: number; shW: number; chestW: number; waistW: number; hipW: number; neckL: number; neckW: number;
  armW: [number, number]; ua: number; fa: number; lean?: number;
  head: { w: number; h: number; shape: HeadShape };
  face: { nose: NoseKind; noseS?: number; ear: number; brow: "bushy" | "thin" | "arched" | "heavy"; browCol: string; eye: number; mouthW: number; cheek?: string; lashes?: boolean; lips?: string; mDy?: number; grinDefault?: boolean };
  /** posture: sx/hx = shoulder / head x shift (px, + = screen right), hip = hip x shift, shT = shoulder tilt (px, right shoulder down), chest = chest scale, ht = head tilt deg */
  post?: { sx?: number; hx?: number; hip?: number; shT?: number; chest?: number; ht?: number };
  hair?: { kind: "hardhat" | "flatcap" | "huntcap" | "swoop" | "pomp" | "hippie" | "beehive" | "bowl" | "scarf" | "fringe" | "afro" | "ball" | "ponytail" | "bun" | "short" | "perm"; col: string; col2?: string };
  facial?: { kind: "walrus" | "beard" | "pencil" | "chops" | "stache"; col: string };
  glasses?: { kind: "square" | "aviator" | "catEye" | "round" | "shades"; col: string };
  headphones?: boolean;
  // clothes
  top: { col: string; col2?: string; kind: "shirt" | "jacket" | "dress" | "vest" | "tee"; lapel?: number; lapelCol?: string; under?: string; turtle?: string; collar?: string; tie?: string; tieW?: number; tieLen?: number;
    plaid?: string; plaidStep?: number; pockets?: number; protector?: boolean; patches?: boolean; stripes?: string; belt?: string; buttons?: string; hem?: number; dots?: string; hemBand?: string; sleeve?: number; rolled?: boolean; cuff?: string; watch?: boolean; strap?: boolean };
  pants: { col: string; flare?: number; crease?: boolean };
  shoes: { kind: "boot" | "sneaker" | "loafer" | "work" | "platform" | "pump"; col: string };
};

export type ArmName = "down" | "hip" | "cross" | "point" | "pointUp" | "thumbs" | "wave" | "facepalm" | "mic" | "binos" | "binos2" | "sticks" | "keys" | "clip" | "umbrella" | "shield" | "cheeks" | "cane" | "bag" | "fan" | "pinch" | "selfie" | "shovel" | "lapel";
export type Pose2 = {
  expr?: Expr2; look?: [number, number]; headTilt?: number; headDx?: number; L?: ArmName; R?: ArmName;
  /** 0 stand .. run cycle phase; set run=true for panic stride */
  run?: number; sink?: number; blubber?: number; sick?: number; umbrella?: number; talk?: number; lean?: number; sil?: boolean;
};

// ---------------- hands ----------------
const finger = (p: Pen, a: P2, b: P2, w: number, col: string) => tube(p, [a, L2(a, b, 0.5), b], [w, w * 0.88], col, 4);
/** cartoon hand with a wrist at `w`, forearm direction `ang` (radians). side = +1 right of screen */
const hand = (p: Pen, w: P2, ang: number, g: Gesture, skin: string, s: number, side: number, thumbAng?: number) => {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const T = (x: number, y: number): P2 => [w[0] + (x * ca - y * sa) * s, w[1] + (x * sa + y * ca) * s];
  const fw = 12 * s;
  const palm = (len: number, wd: number) => p.ell(T(len / 2, 0)[0], T(len / 2, 0)[1], len / 2 * s, wd / 2 * s, skin, 5, 0, 360, (ang * 180) / Math.PI);
  const thumb = (x: number, y: number, tx: number, ty: number) => finger(p, T(x, y), T(tx, ty), 13 * s, skin);
  switch (g) {
    case "open": case "palm": case "wave": {
      const spread = g === "palm" ? 0.2 : 0.3;
      for (let i = 0; i < 4; i++) { const y = (i - 1.5) * 9.5, a2 = (i - 1.5) * spread, len = [24, 31, 33, 27][i]; finger(p, T(34, y), T(34 + len * Math.cos(a2), y + len * Math.sin(a2) + (g === "wave" ? (i % 2 ? 2 : -2) : 0)), fw, skin); }
      thumb(22, side * 17, 38, side * 30);
      palm(44, 40);
      for (let i = 0; i < 4; i++) { /* knuckle shading */ }
      break;
    }
    case "point": {
      for (let i = 1; i < 4; i++) p.ell(T(40, (i - 1.5) * 9)[0], T(40, (i - 1.5) * 9)[1], 9 * s, 9 * s, skin, 4);
      finger(p, T(34, -14 * side), T(78, -14 * side), 13 * s, skin);
      thumb(20, side * 18, 40, side * 20);
      palm(42, 38);
      break;
    }
    case "thumbs": {
      for (let i = 0; i < 4; i++) p.ell(T(36, (i - 1.5) * 9.5)[0], T(36, (i - 1.5) * 9.5)[1], 10 * s, 10 * s, skin, 4);
      const tc = thumbAng ?? -Math.PI / 2, base = T(18, -side * 6);
      finger(p, base, [base[0] + Math.cos(tc) * 40 * s, base[1] + Math.sin(tc) * 40 * s], 15 * s, skin);
      palm(40, 38);
      break;
    }
    case "grip": case "fist": {
      palm(38, 40);
      for (let i = 0; i < 4; i++) p.ell(T(40, (i - 1.5) * 9.5)[0], T(40, (i - 1.5) * 9.5)[1], 9.5 * s, 9.5 * s, skin, 4);
      p.stroke([T(34, -14), T(46, -14)], 2.2, INK); p.stroke([T(34, 0), T(48, 0)], 2.2, INK);
      thumb(18, side * 16, 42, side * 12);
      break;
    }
    default: { // relax: soft, slightly curled
      palm(34, 34);
      for (let i = 0; i < 4; i++) { const y = (i - 1.5) * 8, len = [20, 26, 27, 22][i]; finger(p, T(28, y), T(28 + len, y + 4 + i), 11.5 * s, skin); }
      thumb(14, side * 14, 30, side * 24);
    }
  }
};

// ---------------- face ----------------
export type ExprDef = { open: number; brow: [number, number]; browSkew?: number; mouth: "flat" | "smile" | "grin" | "O" | "frown" | "wobble" | "scream" | "smirk"; look?: [number, number]; sweat?: boolean; lower?: number; pup?: number; tilt?: number };
export const EX: Record<Expr2, ExprDef> = {
  neutral: { open: 0.82, brow: [0, 0], mouth: "flat", pup: 1 },
  happy: { open: 0.62, brow: [-8, -6], mouth: "smile", lower: 0.5, pup: 1 },
  grin: { open: 0.56, brow: [-10, -8], mouth: "grin", lower: 0.6, pup: 1 },
  shocked: { open: 1.25, brow: [-22, -18], mouth: "O", pup: 0.55 },
  angry: { open: 0.55, brow: [10, -4], browSkew: 12, mouth: "frown", pup: 1 },
  worried: { open: 1.0, brow: [-14, 6], mouth: "wobble", look: [0.6, 0.2], sweat: true, pup: 0.8 },
  sad: { open: 0.7, brow: [-14, 8], mouth: "frown", look: [0, 0.5], sweat: false, pup: 0.9 },
  scream: { open: 1.3, brow: [-24, -20], mouth: "scream", pup: 0.5 },
  gag: { open: 0.3, brow: [-6, 10], mouth: "wobble", pup: 1, lower: 0.3 },
  smug: { open: 0.4, brow: [-2, -10], mouth: "smirk", pup: 1, lower: 0.2 },
};
const SIL_ON = { v: false };
export const mixA = (hex: string, a: number) => { const h = hex.replace("#", ""), n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

// ---------------- the rig ----------------
export const drawChar2 = (p: Pen, d: Design, pose: Pose2 = {}) => {
  const cx = 300, sole = 975, B = d;
  const shoeH = B.shoes.kind === "platform" ? 46 : B.shoes.kind === "sneaker" ? 30 : 36;
  const ankleY = sole - shoeH + 8, hipY = sole - shoeH - B.legL, shY = hipY - B.torsoH, neckTop = shY - B.neckL;
  const hw = B.head.w, hh = B.head.h, hy = neckTop - hh * 0.42, crown = hy - hh / 2;
  const sk = pose.sick ? mix(B.skin, "#a8cf7c", pose.sick * 0.7) : B.skin, skS = shade(sk, 0.86);
  const ex = EX[pose.expr ?? "neutral"], T = B.top;
  const run = pose.run, sink = pose.sink ?? 0;
  const pants = B.pants.col, pantsS = shade(pants, 0.82);
  const PO = B.post ?? {};

  // ---- legs + shoes ----
  const hipHalf = B.hipW * 0.5;
  const legs: { hip: P2; knee: P2; ank: P2; dir: number }[] = [];
  for (const sd of [-1, 1]) {
    let ank: P2 = [cx + sd * (hipHalf + 12), ankleY], knee: P2 = [cx + sd * (hipHalf + 8), (hipY + ankleY) / 2 + 6];
    if (run !== undefined) {
      const ph = run + (sd > 0 ? 0.5 : 0), lift = Math.max(0, Math.sin(2 * Math.PI * ph));
      ank = [cx + sd * (hipHalf + 22 + 18 * Math.cos(2 * Math.PI * ph)), ankleY - 100 * lift];
      knee = [cx + sd * (hipHalf + 40) + 20 * lift * sd, lerp(hipY, ankleY, 0.5) - 40 * lift];
    }
    legs.push({ hip: [cx + sd * hipHalf * 0.85, hipY - 8], knee, ank, dir: sd });
  }
  const shoe = (l: { ank: P2; dir: number }) => {
    const [ax, ay] = l.ank, sd = l.dir, S = B.shoes, col = S.col, top = ay - 14;
    const M = (pts: P2[]): P2[] => pts.map(([x, y]) => [ax + sd * x, y] as P2); // right-foot shapes, mirrored for the left
    const sole = (x0: number, x1: number, y0: number, y1: number, c: string) => p.poly(M([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), c, 4.5);
    if (S.kind === "boot" || S.kind === "work") {
      p.poly(catmull(M([[-22, top - 30], [22, top - 30], [26, top + 6], [58, ay + 12], [62, ay + 26], [-24, ay + 26], [-26, top + 4]]), true, 4), col, 5.5);
      sole(-26, 64, ay + 22, ay + 34, shade(col, 0.5)); p.stroke(M([[-20, top - 16], [22, top - 16]]), 3.5, shade(col, 0.6));
    } else if (S.kind === "platform") {
      p.poly(catmull(M([[-20, top - 6], [22, top - 6], [26, top + 8], [60, ay + 6], [62, ay + 18], [-22, ay + 18]]), true, 4), col, 5.5);
      sole(-24, 64, ay + 16, ay + 40, shade(col, 0.7));
    } else if (S.kind === "pump") {
      p.poly(catmull(M([[-16, top - 6], [18, top - 6], [48, ay + 14], [50, ay + 24], [-18, ay + 24]]), true, 4), col, 5);
    } else {
      p.poly(catmull(M([[-18, top - 6], [20, top - 6], [26, top + 8], [52, ay + 12], [54, ay + 26], [-22, ay + 26]]), true, 4), col, 5.5);
      if (S.kind === "sneaker") { sole(-24, 56, ay + 22, ay + 32, "#f4f4ef"); p.stroke(M([[-2, top + 2], [14, top + 8]]), 3.5, "#f4f4ef"); } else sole(-24, 56, ay + 22, ay + 30, shade(col, 0.5));
    }
  };
  const flare = B.pants.flare ?? 0;
  const dressy = B.top.kind === "dress";
  for (const l of legs) {
    const w0 = B.legW[0], w1 = B.legW[1], w2 = B.legW[2];
    if (dressy) { // bare shins under a dress / skirt
      tube(p, [[l.hip[0], hipY + 40], l.knee, l.ank], [w1 * 0.8, w1 * 0.7, w2 * 0.75], sk, 6, skS);
    } else {
      tube(p, [l.hip, l.knee, l.ank], [w0, w1, w2 + flare * 0.0], pants, 6, pantsS);
      if (flare) { const a = l.ank, k = l.knee; p.poly(catmull([[lerp(k[0], a[0], 0.35) - w1 / 2, lerp(k[1], a[1], 0.45)], [lerp(k[0], a[0], 0.35) + w1 / 2, lerp(k[1], a[1], 0.45)], [a[0] + w2 / 2 + flare, a[1] + 14], [a[0] - w2 / 2 - flare, a[1] + 14]], true, 4).filter((_, i) => i % 1 === 0), pants, 6); p.stroke([[a[0] - w2 / 2 - flare + 6, a[1] + 6], [a[0] + w2 / 2 + flare - 6, a[1] + 6]], 3, pantsS); }
      if (B.pants.crease) p.stroke([l.hip.map((v, i) => v + (i ? 20 : 0)) as P2, l.ank], 2.2, pantsS);
    }
    shoe(l);
  }
  // pants block + belt
  if (!dressy) {
    const hs = PO.hip ?? 0; p.poly(catmull([[cx + hs - B.waistW / 2, hipY - 40], [cx + hs + B.waistW / 2, hipY - 40], [cx + hs + hipHalf * 1.7, hipY + 10], [cx + hs, hipY + 24], [cx + hs - hipHalf * 1.7, hipY + 10]], true, 5), pants, 6);
  }

  // ---- arms (back layer: arms whose hand is not over the face are drawn after the torso; computed here) ----
  const armLen = B.ua + B.fa;
  type Arm = { S: P2; E: P2; W: P2; g: Gesture; name: ArmName; side: number; over: boolean; ang: number };
  const mkArm = (side: number, name: ArmName): Arm => {
    const S: P2 = [cx + side * (B.shW - 6) + (B.post?.sx ?? 0), shY + 22 + (B.post?.shT ?? 0) * side * 0.5];
    const A = armLen * 0.97, face = [cx, hy + hh * 0.1] as P2;
    const rel = (dx: number, dy: number): P2 => [S[0] + dx, S[1] + dy];
    let H: P2 = rel(side * 10, A * 0.97), g: Gesture = "relax", over = false, bend: "out" | "down" = "out";
    switch (name) {
      case "down": case "cane": case "bag": H = rel(side * 14, A * 0.97); break;
      case "hip": H = rel(-side * (B.shW - B.hipW * 0.55) , B.torsoH * 0.8); g = "fist"; break;
      case "cross": H = rel(-side * (B.shW * 0.8), B.torsoH * 0.38); g = "fist"; bend = "down"; break;
      case "point": H = rel(side * A * 0.9, -A * 0.28); g = "point"; break;
      case "pointUp": H = rel(side * A * 0.35, -A * 0.95); g = "point"; break;
      case "thumbs": H = rel(side * A * 0.62, -A * 0.5); g = "thumbs"; break;
      case "wave": case "fan": H = rel(side * A * 0.55, -A * 0.78); g = "wave"; break;
      case "facepalm": H = [face[0] - side * 2, face[1] - hh * 0.05]; g = "palm"; over = true; break;
      case "shield": H = [face[0] + side * hw * 0.5, face[1] - hh * 0.2]; g = "palm"; over = true; break;
      case "cheeks": H = [face[0] + side * (hw * 0.5 + 24), face[1] + hh * 0.12]; g = "palm"; over = true; break;
      case "pinch": H = [face[0] + side * 4, face[1] + hh * 0.2]; g = "fist"; over = true; break;
      case "mic": H = rel(side * B.shW * 0.4, B.torsoH * 0.25); g = "grip"; break;
      case "binos": H = [face[0] + side * 30, face[1] - 4]; g = "grip"; over = true; break;
      case "binos2": H = [face[0] + side * 36, face[1] + 14]; g = "grip"; over = true; break;
      case "sticks": H = rel(side * A * 0.55, -A * 0.7); g = "grip"; break;
      case "keys": H = rel(side * A * 0.62, -A * 0.35); g = "grip"; break;
      case "clip": H = rel(side * B.shW * 0.55, B.torsoH * 0.36); g = "grip"; break;
      case "umbrella": H = rel(side * A * 0.4, -A * 0.2); g = "grip"; break;
      case "shovel": H = rel(side * A * 0.3, A * 0.5); g = "grip"; break;
      case "selfie": H = rel(side * A * 0.72, -A * 0.98); g = "grip"; break;
      case "lapel": H = rel(-side * B.shW * 0.3, B.torsoH * 0.18); g = "grip"; break;
    }
    // 2-bone IK
    const dx = H[0] - S[0], dy = H[1] - S[1], dist = Math.min(Math.hypot(dx, dy), A * 0.999), a = B.ua, b = B.fa;
    const ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1), ca = (a * a + dist * dist - b * b) / (2 * a * dist), hh2 = a * Math.sqrt(Math.max(0, 1 - ca * ca)), px = S[0] + ux * a * ca, py = S[1] + uy * a * ca;
    let nx = -uy, ny = ux;
    if (bend === "out" ? nx * side < 0 : ny < 0) { nx = -nx; ny = -ny; }
    if (bend === "out" && nx * side < 0.05 && ny < 0) { nx = -nx; ny = -ny; }
    const E: P2 = [px + nx * hh2, py + ny * hh2], Wr: P2 = [S[0] + ux * dist, S[1] + uy * dist];
    return { S, E, W: Wr, g, name, side, over, ang: Math.atan2(Wr[1] - E[1], Wr[0] - E[0]) };
  };
  const armL = mkArm(-1, pose.L ?? "down"), armR = mkArm(1, pose.R ?? "down");
  const sleeveFrac = T.sleeve ?? 1;
  const drawArm = (a: Arm) => {
    const aw = B.armW, sl = T.kind === "dress" ? 0.55 : sleeveFrac;
    const cuffCol = T.cuff;
    tube(p, [a.S, a.E, a.W], [aw[0], (aw[0] + aw[1]) / 2, aw[1] * 0.78], sk, 6, skS);
    const sc = T.kind === "vest" ? (T.under ?? T.col) : T.col;
    if (sl > 0.02) tube(p, [a.S, a.E, a.W], [aw[0] + 4, (aw[0] + aw[1]) / 2 + 4, aw[1] * 0.78 + 4], sc, 6, shade(sc, 0.78), 0, Math.min(1, sl));
    if (T.rolled) { const q = L2(a.E, a.W, 0.0); p.ell(q[0], q[1], aw[0] * 0.62, aw[0] * 0.3, shade(sc, 0.9), 4, 0, 360, (a.ang * 180) / Math.PI + 90); }
    if (cuffCol && sl >= 0.98) { const q = L2(a.E, a.W, 0.92); p.ell(q[0], q[1], aw[1] * 0.5, aw[1] * 0.2, cuffCol, 3, 0, 360, (a.ang * 180) / Math.PI + 90); }
    if (T.watch && a.side < 0) p.ell(...(L2(a.E, a.W, 0.86)), aw[1] * 0.45, aw[1] * 0.25, "#e8c24a", 3, 0, 360, (a.ang * 180) / Math.PI + 90);
  };
  const drawHand = (a: Arm) => hand(p, a.W, a.ang, a.g, sk, 1.45 * (B.head.w / 140), a.side, a.name === "thumbs" ? -Math.PI / 2 + a.side * 0.2 : undefined);

  // props that sit BEHIND the hand (drawn before it)
  const propBack = (a: Arm) => {
    const [x, y] = a.W, s = a.side;
    switch (a.name) {
      case "clip": {
        p.poly([[x - 44, y - 90], [x + 44, y - 90], [x + 44, y + 40], [x - 44, y + 40]], "#b07a3e", 5);
        p.poly([[x - 36, y - 78], [x + 36, y - 78], [x + 36, y + 32], [x - 36, y + 32]], "#fbfaf4", 3);
        for (let i = 0; i < 6; i++) p.stroke([[x - 28, y - 62 + i * 15], [x + (i % 2 ? 10 : 26), y - 62 + i * 15]], 3, "#5a6a80");
        p.poly([[x - 16, y - 100], [x + 16, y - 100], [x + 16, y - 82], [x - 16, y - 82]], "#9aa1aa", 4);
        break;
      }
      case "sticks": {
        for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) { if ((r && i === 0) || (!r && i === 9)) continue; const sx = x - 45 + i * 10 + r * 5, o = r * 6;
          p.poly([[sx - 5, y - 108 - o], [sx + 5, y - 108 - o], [sx + 5, y - 28 - o], [sx - 5, y - 28 - o]], r ? "#b8281f" : "#df3b2f", 2.6); }
        for (const yy of [-84, -50]) p.poly([[x - 52, y + yy], [x + 52, y + yy], [x + 52, y + yy + 11], [x - 52, y + yy + 11]], "#d7b98a", 3);
        p.stroke([[x - 8, y - 112], [x - 12, y - 128], [x + 6, y - 136]], 3, "#2a2326"); p.stroke([[x + 12, y - 112], [x + 22, y - 128], [x + 12, y - 144]], 3, "#2a2326");
        break;
      }
      case "keys": {
        p.ell(x, y - 18, 14, 14, null, 5);
        for (const [dx, col] of [[-16, "#d9b13a"], [0, "#c8ccd2"], [16, "#d9b13a"]] as const) { p.stroke([[x, y - 8], [x + dx, y + 34]], 5, INK); p.ell(x + dx, y + 40, 10, 12, col, 3); p.stroke([[x + dx, y + 50], [x + dx, y + 66]], 5, col); }
        break;
      }
      case "mic": {
        p.stroke([[x, y + 4], [x + s * 40, y + 90], [x + s * 90, 962]], 4);
        p.band([[x, y + 6], [x, y - 36]], "#2a2a30", 15, 3, "round");
        p.ell(x, y - 62, 24, 27, "#3d3d44", 4);
        for (let i = -1; i <= 1; i++) p.stroke([[x - 17, y - 62 + i * 11], [x + 17, y - 62 + i * 11]], 2.4, "#5a5a63");
        p.stroke([[x - 14, y - 38], [x + 14, y - 38]], 5, "#c8ccd2");
        break;
      }
      case "binos": {
        for (const sd of [-1, 1]) { const bx = x + sd * -26; p.poly([[bx - 24, y - 34], [bx + 24, y - 34], [bx + 24, y + 38], [bx - 24, y + 38]], "#2b2f36", 5); p.ell(bx, y + 2, 17, 17, "#6fa6cf", 4); p.ell(bx - 5, y - 4, 5, 5, "#fff", 0); }
        p.poly([[x - 36, y - 12], [x - 16, y - 12], [x - 16, y + 12], [x - 36, y + 12]], "#3b4048", 4);
        break;
      }
      case "umbrella": {
        const u = pose.umbrella ?? 0, top: P2 = [x + s * 20 * (1 - u), y - 150 - 40 * u];
        if (u < 0.12) { p.band([[x, y + 24], [x + s * 70, y - 250]], "#2a2a30", 8, 3, "round"); p.poly([[x - 6, y - 40], [x + 22, y - 54], [x + s * 70, y - 250], [x + 4, y - 130]], "#e0463c", 5); }
        else { const R = 190 * Math.min(1.12, u), by = crown - 24, xc = cx + s * 20; p.band([[x, y + 20], [xc, by]], "#2a2a30", 8, 3, "round");
          const pts: P2[] = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + (Math.PI * i) / 24; pts.push([xc + Math.cos(a) * R, by + Math.sin(a) * R * 0.55]); }
          for (let i = 0; i <= 8; i++) pts.push([xc + R - (2 * R * i) / 8, by + (i % 2 ? 14 : 0)]);
          p.poly(pts, "#e0463c", 6); for (let i = 1; i < 4; i++) { const a = Math.PI + (Math.PI * i) / 4; p.stroke([[xc, by - R * 0.55], [xc + Math.cos(a) * R * 0.95, by + 6]], 3, "#a82b24"); } void top; }
        break;
      }
      case "cane": { p.band([[x, y], [x + s * 6, sole - 4]], "#8a5a30", 12, 4, "round"); p.stroke([[x, y], [x - s * 24, y - 6], [x - s * 26, y - 28]], 12, "#8a5a30"); break; }
      case "bag": { p.stroke([[x - 10, y], [x - 28, y + 26], [x + 28, y + 26], [x + 10, y]], 5); p.poly([[x - 44, y + 22], [x + 44, y + 22], [x + 38, y + 92], [x - 38, y + 92]], "#7a3b2a", 5); p.stroke([[x - 40, y + 44], [x + 40, y + 44]], 3, "#4a2318"); p.dot(x, y + 44, 6, "#e8c24a"); break; }
      case "shovel": { p.band([[x, y - 160], [x - s * 4, sole - 70]], "#a8743c", 11, 4, "round"); p.poly([[x - s * 4 - 30, sole - 78], [x - s * 4 + 30, sole - 78], [x - s * 4 + 24, sole - 8], [x - s * 4, sole + 6], [x - s * 4 - 24, sole - 8]], "#8d949c", 5); break; }
      case "selfie": { p.poly([[x - 26, y - 100], [x + 26, y - 100], [x + 26, y + 6], [x - 26, y + 6]], "#2d3342", 5); p.ell(x - 10, y - 78, 10, 10, "#0f1218", 4); p.ell(x + 10, y - 78, 10, 10, "#0f1218", 4); break; }
    }
  };

  // ---- torso ----
  const hemY = hipY + (T.hem ?? (T.kind === "jacket" ? 32 : T.kind === "dress" ? 150 : -4));
  const chestY = shY + B.torsoH * 0.3, waistY = shY + B.torsoH * 0.66;
  const dressW = B.hipW * 1.15;
  const chK = PO.chest ?? 1;
  const nW = B.neckW * 0.6, sl = lerp(nW, B.shW * 0.9, 0.5);
  const shiftX = (y: number) => { const f = Math.max(0, Math.min(1, (hemY - y) / (hemY - shY))); return lerp(PO.hip ?? 0, PO.sx ?? 0, f); };
  const shiftY = (x: number, y: number) => { const f = Math.max(0, Math.min(1, (hemY - y) / (hemY - shY))); return (PO.shT ?? 0) * Math.sign(x - cx) * f * f; };
  const fix = (q: P2): P2 => [q[0] + shiftX(q[1]), q[1] + shiftY(q[0], q[1])];
  const sideL = (sd: number): P2[] => {
    const W = T.kind === "dress" ? dressW : B.hipW, wh = T.kind === "dress" ? W * 1.18 : W;
    const pts: P2[] = [[cx + sd * nW, shY - 8], [cx + sd * sl, shY - 4], [cx + sd * B.shW * 0.97, shY + 12], [cx + sd * B.shW, shY + 34], [cx + sd * B.chestW * chK, chestY], [cx + sd * B.waistW * 0.94, waistY], [cx + sd * (T.kind === "dress" ? W * 1.05 : W * 0.98), hemY - 14]];
    return catmull(pts.map(fix), false, 6).concat([fix([cx + sd * wh, hemY])]);
  };
  const left = sideL(-1), right = sideL(1);
  const tp: P2[] = [...left, ...right.reverse()];
  // neck behind the torso top
  tube(p, [[cx + (PO.sx ?? 0), shY + 6], [cx + (PO.hx ?? 0), neckTop + 10]], [B.neckW, B.neckW * 0.92], sk, 6, skS);
  p.ell(cx + (PO.hx ?? 0), neckTop + 22, B.neckW * 0.4, 16, skS, 0);
  // back arms (not over face, and not crossing/in front) are drawn behind the torso
  const front = (a: Arm) => a.over || a.name === "cross" || a.name === "mic" || a.name === "clip" || a.name === "lapel" || a.name === "hip" || a.name === "pinch";
  for (const a of [armL, armR]) if (!front(a)) { propBack(a); drawArm(a); drawHand(a); }
  p.gradFill(tp, T.col, T.col2 ?? shade(T.col, 0.78), rad(-120));
  p.clip(tp, () => {
    if (T.plaid) { const st = T.plaidStep ?? 36; for (let x = cx - 200; x < cx + 200; x += st) p.band([[x, shY], [x, hemY + 10]], T.plaid!, 11, 0); for (let y = shY; y < hemY + 10; y += st * 0.9) p.band([[cx - 200, y], [cx + 200, y]], T.plaid!, 11, 0); }
    if (T.stripes) { for (const yy of [0.35, 0.72]) p.band([[cx - 200, shY + B.torsoH * yy], [cx + 200, shY + B.torsoH * yy]], T.stripes, 22, 2); for (const sd of [-1, 1]) p.band([[cx + sd * B.chestW * 0.55, shY - 4], [cx + sd * B.waistW * 0.5, hemY + 4]], T.stripes, 20, 2); }
    if (T.dots) for (let i = 0; i < 24; i++) p.dot(cx + ((i * 53) % 200 - 100) * 1.1, shY + ((i * 97) % 300), 8, T.dots);
    if (T.hemBand) p.band([[cx - 200, hemY - 30], [cx + 200, hemY - 30]], T.hemBand, 22, 0);
    if (T.under || T.kind === "jacket") {
      const un = T.under ?? "#efe8d6", lw = (T.lapel ?? 1) * 52;
      p.poly([[cx - lw * 0.9, shY - 8], [cx + lw * 0.9, shY - 8], [cx + lw * 0.3, hemY - 40], [cx - lw * 0.3, hemY - 40]], un, 5);
    }
    if (T.turtle) p.ell(cx, shY + 4, B.neckW * 0.95, 20, T.turtle, 5);
    if (T.tie) { const tw = (T.tieW ?? 1) * 22, tl = T.tieLen ?? 0.62; p.poly([[cx - tw * 0.55, shY + 6], [cx + tw * 0.55, shY + 6], [cx + tw * 0.4, shY + 24], [cx - tw * 0.4, shY + 24]], shade(T.tie, 0.8), 4);
      p.poly([[cx - tw * 0.4, shY + 22], [cx + tw * 0.4, shY + 22], [cx + tw, shY + B.torsoH * tl * 0.85], [cx, shY + B.torsoH * tl + 14], [cx - tw, shY + B.torsoH * tl * 0.85]], T.tie, 5); }
    if (T.pockets) for (const sd of [-1, 1]) { if (T.pockets === 1 && sd > 0) continue; const px = cx + sd * B.chestW * 0.5, py = chestY + 8; p.poly([[px - 22, py], [px + 22, py], [px + 22, py + 40], [px, py + 48], [px - 22, py + 40]], shade(T.col, 0.88), 4); p.stroke([[px - 22, py + 10], [px + 22, py + 10]], 3); }
    if (T.protector) { const px = cx - B.chestW * 0.5, py = chestY + 8; p.poly([[px - 18, py], [px + 18, py], [px + 18, py + 44], [px - 18, py + 44]], "#f1f1ec", 4); for (const [dx, col] of [[-9, "#c8372d"], [0, "#2a4fb0"], [9, "#1f1f24"]] as const) p.stroke([[px + dx, py - 16], [px + dx, py + 18]], 6, col); }
    if (T.patches) { p.poly([[cx - B.chestW * 0.9, chestY - 20], [cx - B.chestW * 0.9 + 34, chestY - 20], [cx - B.chestW * 0.9 + 34, chestY + 14], [cx - B.chestW * 0.9, chestY + 14]], "#c9b24a", 4); p.ell(cx + B.chestW * 0.7, chestY, 15, 15, "#b8281f", 4); p.stroke([[cx + B.chestW * 0.7 - 8, chestY], [cx + B.chestW * 0.7 + 8, chestY]], 4, "#f1f1ec"); }
    if (T.belt) { p.band([[cx - 200, hipY - 22], [cx + 200, hipY - 22]], T.belt, 20, 3); p.poly([[cx - 12, hipY - 32], [cx + 12, hipY - 32], [cx + 12, hipY - 12], [cx - 12, hipY - 12]], "#d9c25a", 3); }
    if (T.strap) { p.stroke([[cx - B.chestW * 0.9, shY + 4], [cx - 14, chestY + 120]], 5, "#2b2724"); p.stroke([[cx + B.chestW * 0.9, shY + 4], [cx + 14, chestY + 120]], 5, "#2b2724"); }
    // folds: soft ink creases
    p.stroke([[cx - B.waistW * 0.7, waistY - 4], [cx - B.waistW * 0.2, waistY + 14]], 2.8, shade(T.col, 0.55));
    p.stroke([[cx + B.waistW * 0.6, waistY], [cx + B.waistW * 0.15, waistY + 18]], 2.8, shade(T.col, 0.55));
    p.stroke([[cx - B.chestW * 0.8, chestY + 6], [cx - B.chestW * 0.5, chestY + 36]], 2.6, shade(T.col, 0.6));
    if (T.buttons) for (let i = 0; i < 4; i++) { const by = shY + B.torsoH * (0.3 + i * 0.17); if (T.tie && by < shY + B.torsoH * 0.55) continue; p.dot(cx + (T.kind === "jacket" ? 10 : 0), by, 7, INK); p.dot(cx + (T.kind === "jacket" ? 10 : 0), by, 5, T.buttons); }
  });
  p.inkRing(tp, 7, rad(60), 0.4);
  // lapels / collar over the clip (drawn outside the clip so they overlap the shoulder line)
  if (T.kind === "jacket" || T.collar) {
    const lc = T.lapelCol ?? T.col, lw = (T.lapel ?? 1);
    if (T.kind === "jacket") for (const sd of [-1, 1]) p.poly([[cx + sd * 6, shY - 6], [cx + sd * 34 * lw + sd * 14, shY - 10], [cx + sd * (50 * lw + 22), shY + 40 * lw], [cx + sd * 30, chestY + 50 * lw], [cx + sd * 14, shY + 90 * lw]], shade(lc, 0.94), 5);
    if (T.collar && T.kind !== "jacket") for (const sd of [-1, 1]) p.poly([[cx + sd * 6, shY - 10], [cx + sd * (B.neckW * 0.75), shY - 18], [cx + sd * (B.neckW * 0.95 + 20), shY + 22], [cx + sd * 10, shY + 38]], T.collar!, 5);
  }
  for (const a of [armL, armR]) if (front(a) && !a.over) { propBack(a); drawArm(a); drawHand(a); }

  // ---- head ----
  const tilt = rad(pose.headTilt ?? 0), dx = pose.headDx ?? 0;
  const tilt2 = tilt + rad(PO.ht ?? 0), dx2 = dx + (PO.hx ?? 0);
  p.rot = tilt2 || dx2 ? [tilt2, cx, neckTop + 16, dx2, 0] : null;
  const H = B.hair, hcol = H?.col ?? "#3a2616", brimY0 = hy - hh * 0.26;
  // behind-head hair
  if (H) {
    if (H.kind === "hippie") p.poly(catmull([[cx - hw * 0.55, hy - hh * 0.25], [cx - hw * 0.62, hy + hh * 0.7], [cx - hw * 0.5, hy + hh * 1.15], [cx + hw * 0.5, hy + hh * 1.15], [cx + hw * 0.62, hy + hh * 0.7], [cx + hw * 0.55, hy - hh * 0.25]], true, 5), hcol, 6);
    if (H.kind === "afro") p.poly(headPts(cx, hy - hh * 0.1, hw * 1.55, hh * 1.4, "round"), hcol, 6);
    if (H.kind === "perm") p.poly(headPts(cx, hy - hh * 0.06, hw * 1.35, hh * 1.2, "round"), hcol, 6);
    if (H.kind === "ponytail") p.poly(catmull([[cx + hw * 0.4, hy - hh * 0.1], [cx + hw * 0.9, hy + hh * 0.2], [cx + hw * 0.78, hy + hh * 0.9], [cx + hw * 0.55, hy + hh * 0.2]], true, 5), hcol, 6);
    if (H.kind === "scarf") { /* knot drawn after */ }
  }
  // ears
  for (const sd of [-1, 1]) { const e = B.face.ear; p.ell(cx + sd * (hw / 2 - 2), hy + hh * 0.04, e * 0.55, e, sk, 5); p.ell(cx + sd * (hw / 2 + 1), hy + hh * 0.05, e * 0.25, e * 0.55, skS, 0); }
  const hp = headPts(cx, hy, hw, hh, B.head.shape);
  // layered form shading: shadow side (screen right / lower), mid tone, then the lit face; soft brim shadow under hats
  p.poly(hp, shade(sk, 0.8), 0);
  p.clip(hp, () => {
    const sh = (dx: number, dy: number, sc: number, col: string) => p.poly(hp.map(([x, y]) => [cx + (x - cx) * sc + dx, hy + (y - hy) * sc + dy] as P2), col, 0);
    sh(-hw * 0.06, -hh * 0.03, 1.0, shade(sk, 0.9)); sh(-hw * 0.13, -hh * 0.055, 0.99, sk);
  });
  const brimK = H && ["hardhat", "flatcap", "huntcap", "ball"].includes(H.kind) ? 1 : 0;
  if (brimK) p.clip(hp, () => { for (let i = 0; i < 4; i++) p.stroke([[cx - hw, brimY0 + 14 + i * 6], [cx + hw, brimY0 + 14 + i * 6]], 30 - i * 6, mixA(shade(sk, 0.6), 0.14)); });
  p.inkRing(hp, 7, rad(60), 0.4);

  // ---- face ----
  const F = B.face, eyeY = hy - hh * 0.02 + (pose.sink ? 0 : 0), eyeX = hw * 0.22, er = F.eye;
  const look = pose.look ?? ex.look ?? [0, 0];
  const tcol = shade(sk, 0.78);
  // cheeks
  if (F.cheek) for (const sd of [-1, 1]) p.ell(cx + sd * hw * 0.31, hy + hh * 0.2, hw * 0.1, hw * 0.075, F.cheek, 0);
  // nose
  const nY = hy + hh * 0.14, ns = F.noseS ?? 1;
  switch (F.nose) {
    case "button": p.ell(cx, nY + 4, 13 * ns, 11 * ns, shade(sk, 0.96), 4); break;
    case "bulb": p.ell(cx, nY + 2, 21 * ns, 17 * ns, mix(sk, "#e9806a", 0.28), 4.5); p.ell(cx - 7, nY - 3, 6, 4, "rgba(255,255,255,0.55)", 0); p.stroke([[cx - 8, nY + 14], [cx - 5, nY + 17]], 3); p.stroke([[cx + 8, nY + 14], [cx + 5, nY + 17]], 3); break;
    case "big": p.poly(catmull([[cx - 8 * ns, nY - 22], [cx + 8 * ns, nY - 22], [cx + 26 * ns, nY + 14], [cx + 12 * ns, nY + 30], [cx - 12 * ns, nY + 30], [cx - 26 * ns, nY + 14]], true, 5), shade(sk, 0.97), 4); p.stroke([[cx - 8, nY + 24], [cx - 4, nY + 28]], 3); p.stroke([[cx + 8, nY + 24], [cx + 4, nY + 28]], 3); break;
    case "hook": p.poly(catmull([[cx - 6, nY - 24], [cx + 8, nY - 24], [cx + 20 * ns, nY + 12], [cx + 4, nY + 36 * ns], [cx - 16, nY + 20]], true, 5), shade(sk, 0.97), 4); break;
    case "long": p.poly(catmull([[cx - 7, nY - 30], [cx + 9, nY - 30], [cx + 17 * ns, nY + 24], [cx + 8, nY + 40 * ns], [cx - 12, nY + 36 * ns], [cx - 15, nY + 20]], true, 5), shade(sk, 0.97), 4); break;
    default: p.ell(cx, nY + 6, 17 * ns, 20 * ns, shade(sk, 0.96), 4); p.dot(cx - 6, nY + 12, 3.4); p.dot(cx + 6, nY + 12, 3.4);
  }
  // eyes
  const eyeR = (sd: number) => {
    const sc = hw / 140 + 0.15, ox = cx + sd * eyeX, rx = 16 * er * sc, ryOld = 20 * er * Math.min(1.25, ex.open + 0.15) * sc;
    const ryB = 19 * er * sc, op = Math.min(1.3, ex.open), ry = ryB * Math.max(0.62, op * 0.85 + 0.2), cy = eyeY + 1;
    const pts = catmull([[ox - rx, cy + ry * 0.08], [ox - rx * 0.45, cy - ry * 0.92], [ox + rx * 0.45, cy - ry * 0.92], [ox + rx, cy + ry * 0.08], [ox + rx * 0.5, cy + ry * 0.9], [ox - rx * 0.5, cy + ry * 0.9]], true, 5);
    p.poly(pts, "#ffffff", 3.6);
    const pr = Math.min(rx * 0.52, ry * 0.6) * (ex.pup ?? 1), px = ox + look[0] * 6, py = cy + look[1] * 6 + 1;
    const cover = Math.max(0, 0.95 - op) * 1.7 * ry, slant = (ex.brow[0] - ex.brow[1]) * 0.28;
    p.clip(pts, () => {
      p.dot(px, py, pr, INK); p.dot(px - pr * 0.32, py - pr * 0.34, Math.max(2.2, pr * 0.3), "#ffffff");
      if (cover > 1) { const yi = cy - ry + cover + slant, yo = cy - ry + cover - slant, xi = ox - sd * (rx + 4), xo = ox + sd * (rx + 4); p.poly([[xi, cy - ry - 10], [xo, cy - ry - 10], [xo, yo], [xi, yi]], sk, 0); p.stroke([[xi, yi], [xo, yo]], 5); }
      if (ex.lower) p.ell(ox, cy + ry * 1.05, rx * 1.3, ry * (0.45 + 0.4 * ex.lower), sk, 0);
    });
    p.poly(pts, null, 3.6);
    p.stroke(pts.slice(Math.floor(pts.length * 0.12), Math.floor(pts.length * 0.62)), 4.6);
    if (F.lashes) for (const k of [-1, 0, 1]) p.stroke([[ox + k * 9 + sd * 4, cy - ry - 1], [ox + k * 13 + sd * 8, cy - ry - 10]], 3);
    const ry2 = ryOld;
    // brows
    const bY = eyeY - ry2 - 22, inn = ex.brow[0], out = ex.brow[1] + (sd > 0 && ex.browSkew ? -ex.browSkew : 0);
    const bw = F.brow === "bushy" ? 24 : F.brow === "heavy" ? 20 : F.brow === "thin" ? 7 : 12;
    const bi: P2 = [ox - sd * rx * 0.9, bY + inn], bo: P2 = [ox + sd * rx * 1.15, bY + out], bm: P2 = [ox, bY + (inn + out) / 2 - (F.brow === "arched" ? 12 : 3)];
    if (F.brow === "bushy") { tube(p, [bi, bm, bo], [bw * 0.9, bw * 1.05, bw * 0.55], F.browCol, 4); for (let k = 0; k < 5; k++) { const t = k / 4, q = L2(bi, bo, t); p.stroke([[q[0], q[1] - bw * 0.3], [q[0] + sd * 5, q[1] - bw * 0.75]], 3, F.browCol); } }
    else tube(p, [bi, bm, bo], [bw * 0.8, bw, bw * 0.5], F.browCol, 3.5);
    return ox;
  };
  eyeR(-1); eyeR(1);
  if (ex.sweat) p.ell(cx + hw * 0.42, hy - hh * 0.16, 7, 12, "#9fd4ff", 3);
  // mouth
  const mY = hy + hh * 0.31 + (F.mDy ?? 0), mw = F.mouthW * (hw / 140) * 1.0, lip = F.lips;
  const talk = pose.talk ?? 0;
  const mouth = F.grinDefault && (ex.mouth === "flat" || ex.mouth === "smile") ? "grin" : ex.mouth;
  const dm = (w: number, hOpen: number, teeth = true, tongue = false) => {
    const mp = catmull([[cx - w, mY - 4], [cx - w * 0.5, mY + hOpen * 0.8], [cx, mY + hOpen], [cx + w * 0.5, mY + hOpen * 0.8], [cx + w, mY - 4], [cx, mY - 8]], true, 6);
    p.poly(mp, "#5a1e28", 5);
    p.clip(mp, () => { if (teeth) p.poly([[cx - w, mY - 10], [cx + w, mY - 10], [cx + w, mY + hOpen * 0.38], [cx - w, mY + hOpen * 0.38]], "#ffffff", 0); if (tongue) p.ell(cx + 4, mY + hOpen * 0.85, w * 0.5, hOpen * 0.32, "#e86e78", 0); });
    p.poly(mp, null, 5);
    if (teeth) p.stroke([[cx, mY - 8], [cx, mY + hOpen * 0.38]], 2.2);
  };
  switch (mouth) {
    case "flat": if (talk) dm(mw * 0.55, 14 + talk * 14, false, false); else p.stroke([[cx - mw * 0.7, mY + 1], [cx, mY + 3], [cx + mw * 0.7, mY]], 5); break;
    case "smile": p.stroke(catmull([[cx - mw * 0.9, mY - 4], [cx - mw * 0.4, mY + 12], [cx + mw * 0.4, mY + 12], [cx + mw * 0.9, mY - 4]], false, 6), 5.5); break;
    case "grin": dm(mw * 1.05, 44 + talk * 8, true, true); break;
    case "O": p.ell(cx, mY + 12, 15 + talk * 4, 22, "#5a1e28", 5); break;
    case "frown": p.stroke(catmull([[cx - mw * 0.8, mY + 12], [cx - mw * 0.3, mY], [cx + mw * 0.3, mY], [cx + mw * 0.8, mY + 12]], false, 6), 5.5); break;
    case "wobble": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([cx - mw * 0.8 + (i * mw * 1.6) / 12, mY + 5 * Math.sin(i * 1.6)]); p.stroke(s, 4.5); break; }
    case "smirk": p.stroke(catmull([[cx - mw * 0.7, mY + 6], [cx, mY + 6], [cx + mw * 0.6, mY + 3], [cx + mw * 0.95, mY - 8]], false, 6), 5.5); break;
    case "scream": { const mp = headPts(cx, mY + 18, mw * 1.4, 64, "round", 28); p.poly(mp, "#5a1e28", 5); p.clip(mp, () => { p.poly([[cx - mw, mY - 20], [cx + mw, mY - 20], [cx + mw, mY + 2], [cx - mw, mY + 2]], "#fff", 0); p.ell(cx, mY + 44, mw * 0.8, 20, "#e86e78", 0); }); p.poly(mp, null, 5); break; }
  }
  if (lip && mouth !== "grin") p.stroke([[cx - mw * 0.6, mY + 5], [cx + mw * 0.6, mY + 5]], 7, lip);
  // facial hair
  const FH = B.facial;
  if (FH) {
    const fc = FH.col;
    if (FH.kind === "walrus") { for (const sd of [-1, 1]) p.poly(catmull([[cx + sd * 3, mY - 24], [cx + sd * mw * 1.3, mY - 26], [cx + sd * mw * 1.6, mY + 14], [cx + sd * mw * 1.1, mY + 8], [cx + sd * 4, mY - 6]], true, 5), fc, 4.5); }
    if (FH.kind === "pencil") { p.stroke(catmull([[cx - mw * 0.95, mY - 14], [cx - mw * 0.4, mY - 24], [cx, mY - 20], [cx + mw * 0.4, mY - 24], [cx + mw * 0.95, mY - 14]], false, 6), 6.5, INK); p.stroke(catmull([[cx - mw * 0.95, mY - 14], [cx - mw * 0.4, mY - 24], [cx, mY - 20], [cx + mw * 0.4, mY - 24], [cx + mw * 0.95, mY - 14]], false, 6), 3.5, fc); }
    if (FH.kind === "stache") for (const sd of [-1, 1]) p.poly(catmull([[cx + sd * 2, mY - 24], [cx + sd * mw * 1.0, mY - 24], [cx + sd * mw * 1.15, mY - 6], [cx + sd * 4, mY - 10]], true, 5), fc, 4);
    if (FH.kind === "chops") for (const sd of [-1, 1]) p.poly(catmull([[cx + sd * (hw / 2 - 4), hy - hh * 0.2], [cx + sd * (hw / 2 - 30), hy - hh * 0.05], [cx + sd * (hw / 2 - 34), hy + hh * 0.38], [cx + sd * (hw / 2 - 20), hy + hh * 0.46], [cx + sd * (hw / 2 + 2), hy + hh * 0.3]], true, 5), fc, 4);
    if (FH.kind === "beard") { p.poly(catmull([[cx - hw / 2 + 4, hy + hh * 0.05], [cx - hw * 0.5, hy + hh * 0.5], [cx, hy + hh * 0.7], [cx + hw * 0.5, hy + hh * 0.5], [cx + hw / 2 - 4, hy + hh * 0.05], [cx + hw * 0.3, hy + hh * 0.3], [cx + mw * 1.1, mY - 12], [cx, mY - 22], [cx - mw * 1.1, mY - 12], [cx - hw * 0.3, hy + hh * 0.3]], true, 5), fc, 5);
      mouth === "flat" || mouth === "frown" || mouth === "smile" ? p.stroke([[cx - mw * 0.5, mY + 4], [cx + mw * 0.5, mY + 4]], 5, "#5a1e28") : undefined; }
  }
  // glasses
  const G = B.glasses;
  if (G) {
    const gy = eyeY, gw = hw * (G.kind === "square" ? 0.37 : 0.34), gh = G.kind === "square" ? 50 : 40;
    for (const sd of [-1, 1]) {
      const gx = cx + sd * eyeX;
      if (G.kind === "shades") { p.poly(catmull([[gx - gw / 2 - 4, gy - 22], [gx + gw / 2 + 4, gy - 22], [gx + gw / 2, gy + 24], [gx - gw / 2, gy + 24]], true, 4), "#17171d", 5); p.stroke([[gx - gw * 0.3, gy - 10], [gx - gw * 0.05, gy - 16]], 4, "rgba(255,255,255,0.5)"); }
      else {
        const pts = G.kind === "square" ? catmull([[gx - gw / 2, gy - gh / 2], [gx + gw / 2, gy - gh / 2], [gx + gw / 2, gy + gh / 2], [gx - gw / 2, gy + gh / 2]], true, 3).map(([x, y]) => [x, y] as P2)
          : G.kind === "catEye" ? catmull([[gx - gw / 2, gy - 4], [gx - gw / 2 * sd, gy - gh / 2 - 8], [gx + gw / 2 * sd + sd * 6, gy - gh / 2 - 8], [gx + gw / 2, gy + gh / 2 - 4], [gx - gw / 2, gy + gh / 2]], true, 4)
          : G.kind === "aviator" ? catmull([[gx - gw / 2, gy - gh / 2 + 4], [gx + gw / 2, gy - gh / 2 + 4], [gx + gw / 2 - 4, gy + gh / 2 + 8], [gx, gy + gh / 2 + 12], [gx - gw / 2 + 4, gy + gh / 2 + 8]], true, 5)
          : headPts(gx, gy, gw, gw, "round", 24);
        p.poly(pts, G.kind === "aviator" ? "rgba(190,140,70,0.16)" : "rgba(210,236,255,0.22)", 0);
        p.poly(pts, null, G.kind === "square" ? 8 : G.kind === "aviator" ? 4.5 : 6);
        p.stroke([[gx - gw * 0.34 * 1, gy - gh * 0.26], [gx - gw * 0.12, gy - gh * 0.4]], 4.5, "rgba(255,255,255,0.8)"); p.stroke([[gx - gw * 0.4, gy - gh * 0.05], [gx - gw * 0.34, gy - gh * 0.12]], 3.5, "rgba(255,255,255,0.7)");
        if (G.kind !== "aviator") p.poly(pts, null, 0);
      }
    }
    p.stroke([[cx - eyeX + hw * 0.17, eyeY - 6], [cx + eyeX - hw * 0.17, eyeY - 6]], 5);
  }
  // hair / hats (front layer)
  const brimY = hy - hh * 0.26;
  if (H) {
    const dome = (rx: number, top: number, base: number, col: string) => { const pts: P2[] = []; for (let i = 0; i <= 20; i++) { const a = Math.PI + (Math.PI * i) / 20; pts.push([cx + Math.cos(a) * rx, base + Math.sin(a) * (base - top)]); } return pts; };
    switch (H.kind) {
      case "hardhat": { const rx = hw * 0.64, top = crown - 40, dm2 = dome(rx, top, brimY, hcol); p.poly(dm2, hcol, 6); p.clip(dm2, () => { p.poly([[cx - 16, top - 4], [cx + 16, top - 4], [cx + 16, brimY + 2], [cx - 16, brimY + 2]], shade(hcol, 0.9), 3); p.ell(cx - rx * 0.45, top + 40, 22, 14, "#ffffff", 0, 0, 360, -30); });
        p.ell(cx, brimY + 2, hw * 0.86, 15, shade(hcol, 0.94), 6); break; }
      case "flatcap": { p.poly(catmull([[cx - hw * 0.56, brimY + 8], [cx - hw * 0.5, crown - 6], [cx + hw * 0.1, crown - 26], [cx + hw * 0.6, crown - 8], [cx + hw * 0.58, brimY + 10]], true, 5), hcol, 6); p.ell(cx - hw * 0.1, brimY + 10, hw * 0.55, 10, shade(hcol, 0.78), 5, 0, 180); p.poly(catmull([[cx - hw * 0.1, brimY + 6], [cx + hw * 0.7, brimY + 2], [cx + hw * 0.7, brimY + 16], [cx - hw * 0.1, brimY + 18]], true, 4), shade(hcol, 0.72), 5); p.dot(cx + 2, crown - 20, 5, shade(hcol, 0.6)); break; }
      case "huntcap": { const rx = hw * 0.58, dm2 = dome(rx, crown - 24, brimY + 4, hcol); p.poly(dm2, hcol, 6);
        for (const sd of [-1, 1]) p.poly(catmull([[cx + sd * rx * 0.9, brimY - 6], [cx + sd * (rx + 26), brimY + 10], [cx + sd * (rx + 18), brimY + hh * 0.52], [cx + sd * (rx - 14), brimY + hh * 0.48], [cx + sd * (rx - 14), brimY + 8]], true, 5), shade(hcol, 0.88), 6);
        p.poly(catmull([[cx - hw * 0.3, brimY + 2], [cx + hw * 0.3, brimY + 2], [cx + hw * 0.4, brimY + 18], [cx - hw * 0.4, brimY + 18]], true, 4), shade(hcol, 0.8), 5); p.dot(cx, crown - 22, 7, shade(hcol, 0.7)); break; }
      case "swoop": { p.poly(catmull([[cx - hw * 0.52, hy + hh * 0.1], [cx - hw * 0.64, hy - hh * 0.25], [cx - hw * 0.42, crown - 38], [cx + hw * 0.1, crown - 56], [cx + hw * 0.68, crown - 14], [cx + hw * 0.58, hy - hh * 0.2], [cx + hw * 0.5, hy + hh * 0.08], [cx + hw * 0.36, hy - hh * 0.3], [cx - hw * 0.05, hy - hh * 0.36], [cx - hw * 0.38, hy - hh * 0.2]], true, 6), hcol, 6);
        for (let i = 0; i < 3; i++) p.stroke(catmull([[cx - hw * 0.32 + i * 22, crown - 20 + i * 4], [cx + hw * 0.1 + i * 18, crown - 40 + i * 2], [cx + hw * 0.5 + i * 8, crown - 10]], false, 5), 3, shade(hcol, 1.5)); break; }
      case "pomp": { p.poly(catmull([[cx - hw * 0.5, hy - hh * 0.05], [cx - hw * 0.5, crown + 10], [cx, crown - 20], [cx + hw * 0.5, crown + 10], [cx + hw * 0.5, hy - hh * 0.05], [cx + hw * 0.3, hy - hh * 0.3], [cx - hw * 0.3, hy - hh * 0.34]], true, 6), hcol, 6); p.stroke(catmull([[cx - hw * 0.3, crown - 2], [cx, crown - 10], [cx + hw * 0.3, crown]], false, 5), 4, shade(hcol, 1.8)); p.stroke([[cx - hw * 0.1, crown - 14], [cx - hw * 0.18, hy - hh * 0.3]], 2.5); break; }
      case "hippie": { p.poly(catmull([[cx - hw * 0.5, hy + hh * 0.2], [cx - hw * 0.52, crown + 10], [cx, crown - 14], [cx + hw * 0.52, crown + 10], [cx + hw * 0.5, hy + hh * 0.2], [cx + hw * 0.25, hy - hh * 0.28], [cx, hy - hh * 0.32], [cx - hw * 0.25, hy - hh * 0.28]], true, 6), hcol, 6);
        p.band([[cx - hw * 0.52, hy - hh * 0.24], [cx + hw * 0.52, hy - hh * 0.24]], H.col2 ?? "#d94a3a", 18, 4); break; }
      case "beehive": { const top = crown - 150, bw = hw * 0.52;
        p.poly(catmull([[cx - bw, hy - hh * 0.12], [cx - bw - 4, crown - 10], [cx - bw + 2, crown - 62], [cx - bw * 0.78, crown - 108], [cx - bw * 0.4, top + 8], [cx, top], [cx + bw * 0.4, top + 8], [cx + bw * 0.78, crown - 108], [cx + bw - 2, crown - 62], [cx + bw + 4, crown - 10], [cx + bw, hy - hh * 0.12], [cx + hw * 0.3, hy - hh * 0.27], [cx, hy - hh * 0.3], [cx - hw * 0.3, hy - hh * 0.27]], true, 6), hcol, 6);
        for (let i = 0; i < 5; i++) { const yy = crown - 8 - i * 30, k = 1 - i * 0.12; p.stroke(catmull([[cx - bw * k, yy + 8], [cx, yy - 10], [cx + bw * k, yy + 8]], false, 6), 3.2, shade(hcol, 0.62)); }
        for (const sd of [-1, 1]) p.stroke(catmull([[cx + sd * bw * 0.9, crown - 70], [cx + sd * bw * 0.5, crown - 100], [cx + sd * bw * 0.2, top + 22]], false, 6), 3, shade(hcol, 1.3));
        p.stroke(catmull([[cx - hw * 0.34, hy - hh * 0.26], [cx - hw * 0.1, hy - hh * 0.33], [cx + hw * 0.18, hy - hh * 0.3], [cx + hw * 0.38, hy - hh * 0.2]], false, 6), 3, shade(hcol, 0.6)); break; }
      case "bowl": { p.poly(catmull([[cx - hw * 0.5, hy + hh * 0.12], [cx - hw * 0.54, crown + 20], [cx, crown - 14], [cx + hw * 0.54, crown + 20], [cx + hw * 0.5, hy + hh * 0.12], [cx + hw * 0.4, hy - hh * 0.22], [cx - hw * 0.4, hy - hh * 0.22]], true, 6), hcol, 6); break; }
      case "fringe": { for (const sd of [-1, 1]) p.poly(catmull([[cx + sd * (hw / 2 - 2), hy - hh * 0.3], [cx + sd * (hw / 2 + 16), hy - hh * 0.1], [cx + sd * (hw / 2 + 12), hy + hh * 0.18], [cx + sd * (hw / 2 - 6), hy + hh * 0.1]], true, 5), hcol, 5); p.stroke(catmull([[cx - hw * 0.3, crown + 14], [cx, crown + 4], [cx + hw * 0.3, crown + 14]], false, 5), 5, hcol); break; }
      case "ball": { const dm2 = dome(hw * 0.54, crown - 16, brimY + 10, hcol); p.poly(dm2, hcol, 6); p.poly(catmull([[cx - hw * 0.2, brimY + 8], [cx + hw * 0.62, brimY + 6], [cx + hw * 0.62, brimY + 22], [cx - hw * 0.2, brimY + 22]], true, 4), shade(hcol, 0.78), 5); break; }
      case "short": case "perm": { p.poly(catmull([[cx - hw * 0.52, hy + hh * 0.0], [cx - hw * 0.52, crown + 14], [cx, crown - 14], [cx + hw * 0.52, crown + 14], [cx + hw * 0.52, hy + hh * 0.0], [cx + hw * 0.3, hy - hh * 0.28], [cx - hw * 0.3, hy - hh * 0.28]], true, 6), hcol, 6); break; }
      case "bun": { p.ell(cx, crown - 38, 34, 30, hcol, 6); p.poly(catmull([[cx - hw * 0.5, hy - hh * 0.02], [cx - hw * 0.5, crown + 14], [cx, crown - 14], [cx + hw * 0.5, crown + 14], [cx + hw * 0.5, hy - hh * 0.02], [cx + hw * 0.3, hy - hh * 0.28], [cx - hw * 0.3, hy - hh * 0.28]], true, 6), hcol, 6); break; }
      case "scarf": { p.poly(catmull([[cx - hw * 0.56, hy + hh * 0.3], [cx - hw * 0.58, crown + 10], [cx, crown - 24], [cx + hw * 0.58, crown + 10], [cx + hw * 0.56, hy + hh * 0.3], [cx + hw * 0.4, hy - hh * 0.06], [cx, hy - hh * 0.22], [cx - hw * 0.4, hy - hh * 0.06]], true, 6), hcol, 6);
        p.clip(catmull([[cx - hw * 0.56, hy + hh * 0.3], [cx - hw * 0.58, crown + 10], [cx, crown - 24], [cx + hw * 0.58, crown + 10], [cx + hw * 0.56, hy + hh * 0.3]], true, 5), () => { for (let i = 0; i < 12; i++) p.dot(cx + ((i * 47) % 100 - 50) * hw / 100, crown + ((i * 31) % 100), 6, H.col2 ?? "#fff"); });
        p.ell(cx + hw * 0.34, hy + hh * 0.52, 18, 14, hcol, 5); p.poly([[cx + hw * 0.34, hy + hh * 0.58], [cx + hw * 0.22, hy + hh * 0.86], [cx + hw * 0.4, hy + hh * 0.74]], hcol, 4); break; }
      case "afro": { p.poly(catmull([[cx - hw * 0.5, hy - hh * 0.05], [cx - hw * 0.6, crown - 30], [cx, crown - 60], [cx + hw * 0.6, crown - 30], [cx + hw * 0.5, hy - hh * 0.05], [cx + hw * 0.3, hy - hh * 0.3], [cx - hw * 0.3, hy - hh * 0.3]], true, 6), hcol, 6); break; }
      case "ponytail": { p.poly(catmull([[cx - hw * 0.5, hy - hh * 0.02], [cx - hw * 0.5, crown + 14], [cx, crown - 14], [cx + hw * 0.5, crown + 14], [cx + hw * 0.5, hy - hh * 0.02], [cx + hw * 0.3, hy - hh * 0.28], [cx - hw * 0.3, hy - hh * 0.28]], true, 6), hcol, 6); break; }
    }
  }
  if (B.headphones) { p.stroke(catmull([[cx - hw * 0.55, hy + hh * 0.02], [cx - hw * 0.5, crown - 14], [cx + hw * 0.5, crown - 14], [cx + hw * 0.55, hy + hh * 0.02]], false, 6), 12, "#2a2a30"); for (const sd of [-1, 1]) { p.ell(cx + sd * (hw / 2 + 2), hy + hh * 0.06, 20, 32, "#2a2a30", 6); p.ell(cx + sd * (hw / 2 + 2), hy + hh * 0.06, 10, 20, "#5a5f6a", 0); } }
  // blubber on the head
  if (pose.blubber) { const k = pose.blubber, seeds = [[-40, crown + 8, 24], [26, crown - 6, 28], [-4, crown - 22, 20], [48, hy - 10, 16], [-52, hy + 24, 15]];
    seeds.slice(0, Math.round(2 + 3 * k)).forEach(([x, y, r], i) => blub(p, cx + x, y, r, 11 + i, 2.4)); }
  p.rot = null;

  // over-face hands (face-palm, cheeks, binoculars ...), drawn last
  for (const a of [armL, armR]) if (a.over) { propBack(a); drawArm(a); drawHand(a); }
  // blubber on the body
  if (pose.blubber) { const k = pose.blubber, n = Math.round(4 + 8 * k); p.clip(tp, () => { for (let i = 0; i < n; i++) blub(p, cx + (((i * 71) % 100) - 50) * B.chestW / 60, shY + 20 + ((i * 53) % 100) * B.torsoH / 130, 16 + (i * 7) % 16, 40 + i, 2.4); }); }
  p.rot = null;
};

// =====================================================================================================================
// DESIGNS: main cast (distinct silhouettes) + crowd archetypes
// =====================================================================================================================
const SKN = ["#ffe0bd", "#f5c9a0", "#ecd0b6", "#c99067", "#a8714a"];
const base = (): Pick<Design, "armW" | "ua" | "fa"> => ({ armW: [38, 30], ua: 150, fa: 140 });
export const D2: Record<string, Design> = {
  // tall, lanky, long neck, egg head, big square glasses, pocket protector, hard hat too big, short sleeves
  thornton: { id: "thornton", name: "THORNTON", hm: 1.88, skin: SKN[0], legL: 360, legW: [38, 30, 24], torsoH: 250, shW: 74, chestW: 66, waistW: 56, hipW: 62, neckL: 74, neckW: 34, armW: [28, 22], ua: 140, fa: 136,
    head: { w: 122, h: 176, shape: "egg" }, face: { nose: "long", noseS: 1, ear: 20, brow: "thin", browCol: "#3a2a1c", eye: 1.0, mouthW: 30 },
    hair: { kind: "hardhat", col: "#f4f4ee" }, glasses: { kind: "square", col: "#1f1f24" }, post: { sx: 8, hx: 16, hip: -6, ht: 5 },
    top: { col: "#f6f5ef", kind: "shirt", collar: "#ffffff", tie: "#23232b", tieW: 0.55, tieLen: 0.7, protector: true, belt: "#2a2420", sleeve: 0.42, buttons: "#cdd2d8", hem: -6 }, pants: { col: "#8f9198", crease: true }, shoes: { kind: "loafer", col: "#2d221c" } },
  // short, stocky barrel chest, square jaw, bushy brows, walrus moustache, patched field jacket, flat cap
  veteran: { id: "veteran", name: "VETERAN", hm: 1.62, skin: SKN[1], legL: 220, legW: [58, 50, 42], torsoH: 250, shW: 120, chestW: 124, waistW: 112, hipW: 96, neckL: 12, neckW: 84, armW: [50, 42], ua: 118, fa: 110,
    head: { w: 160, h: 150, shape: "square" }, face: { nose: "big", noseS: 1.1, ear: 24, brow: "bushy", browCol: "#c8c8cc", eye: 0.85, mouthW: 34 },
    hair: { kind: "flatcap", col: "#8a7a62" }, facial: { kind: "walrus", col: "#cfcfd3" }, post: { chest: 1.1, hx: -4, ht: -2, sx: -4 },
    top: { col: "#5d6e3b", kind: "jacket", lapel: 0.7, under: "#8a9060", pockets: 2, patches: true, buttons: "#b8a35a", sleeve: 1, hem: 40 }, pants: { col: "#474d37" }, shoes: { kind: "boot", col: "#2a2420" } },
  // slick 70s anchor: swoopy hair, sideburns, huge lapels + tie, toothy grin, flares
  reporter: { id: "reporter", name: "REPORTER", hm: 1.80, skin: SKN[0], legL: 330, legW: [42, 34, 28], torsoH: 238, shW: 92, chestW: 82, waistW: 68, hipW: 66, neckL: 42, neckW: 44, armW: [36, 28], ua: 140, fa: 132,
    head: { w: 138, h: 164, shape: "egg" }, face: { nose: "button", noseS: 1.1, ear: 20, brow: "arched", browCol: "#2a1c14", eye: 1.0, mouthW: 38 },
    hair: { kind: "swoop", col: "#2a1c14" }, facial: { kind: "chops", col: "#2a1c14" },
    top: { col: "#7b5232", kind: "jacket", lapel: 1.2, under: "#efe8d6", tie: "#ff7a1a", tieW: 2.6, tieLen: 0.72, buttons: "#3a2a1c", sleeve: 1, hem: 34, cuff: "#efe8d6" }, pants: { col: "#5e4630", flare: 22 }, shoes: { kind: "platform", col: "#2a1f1a" } },
  // burly, bearded, headphones, rolled denim sleeves, big belly
  cameraman: { id: "cameraman", name: "CAMERAMAN", hm: 1.82, skin: SKN[2], legL: 300, legW: [58, 50, 42], torsoH: 280, shW: 138, chestW: 132, waistW: 128, hipW: 104, neckL: 18, neckW: 92, armW: [54, 46], ua: 130, fa: 120,
    head: { w: 158, h: 150, shape: "round" }, face: { nose: "big", noseS: 1.1, ear: 22, brow: "heavy", browCol: "#3a2616", eye: 0.85, mouthW: 38 },
    hair: { kind: "short", col: "#3a2616" }, facial: { kind: "beard", col: "#3a2616" }, headphones: true,
    top: { col: "#4b709f", kind: "shirt", collar: "#3f6190", pockets: 2, sleeve: 0.55, rolled: true, buttons: "#d9dde0", hem: 0, strap: false }, pants: { col: "#34384a" }, shoes: { kind: "work", col: "#5a3b2a" } },
  // round and jolly: huge belly, red plaid, orange hunting cap with ear flaps, binoculars strap
  boss: { id: "boss", name: "BOSS", hm: 1.74, skin: SKN[1], legL: 215, legW: [66, 54, 44], torsoH: 300, shW: 112, chestW: 140, waistW: 168, hipW: 128, neckL: 8, neckW: 90, armW: [52, 44], ua: 122, fa: 112,
    head: { w: 172, h: 156, shape: "round" }, face: { nose: "button", noseS: 1.3, ear: 24, brow: "bushy", browCol: "#6a4a2c", eye: 0.9, mouthW: 40, cheek: "#f0907f" },
    hair: { kind: "huntcap", col: "#ff7a1a" }, facial: { kind: "stache", col: "#7a5a38" },
    top: { col: "#b8262d", kind: "jacket", lapel: 0.5, plaid: "#17171b", plaidStep: 38, buttons: "#2a2a2a", sleeve: 1, hem: 50, strap: true, under: "#d8d0c0" }, pants: { col: "#5a4a35" }, shoes: { kind: "boot", col: "#46301f" } },
  // skinny, mutton chops, aviators, mustard turtleneck + brown blazer, flares, platform shoes
  owner: { id: "owner", name: "CAR OWNER", hm: 1.84, skin: SKN[0], legL: 350, legW: [30, 24, 20], torsoH: 250, shW: 64, chestW: 54, waistW: 46, hipW: 50, neckL: 62, neckW: 34, armW: [26, 20], ua: 142, fa: 134,
    head: { w: 118, h: 168, shape: "long" }, face: { nose: "hook", noseS: 1.0, ear: 20, brow: "arched", browCol: "#2a1810", eye: 0.9, mouthW: 30 },
    hair: { kind: "pomp", col: "#2a1810" }, facial: { kind: "chops", col: "#2a1810" }, glasses: { kind: "aviator", col: "#c9b24a" }, post: { hip: 14, sx: -8, shT: 10, hx: -6, ht: -4 },
    top: { col: "#6c4627", kind: "jacket", lapel: 1.0, under: "#d9a21f", turtle: "#d9a21f", buttons: "#c9a14a", sleeve: 1, hem: 26, pockets: 2 }, pants: { col: "#3b3f52", flare: 26 }, shoes: { kind: "platform", col: "#3a2a22" } },
  // short and wide, slicked hair, pencil moustache, loud checks, gold watch, white flares
  salesman: { id: "salesman", name: "SALESMAN", hm: 1.64, skin: SKN[0], legL: 190, legW: [58, 46, 38], torsoH: 262, shW: 112, chestW: 116, waistW: 120, hipW: 100, neckL: 12, neckW: 74, armW: [46, 38], ua: 120, fa: 112,
    head: { w: 152, h: 138, shape: "wide" }, face: { nose: "bulb", noseS: 1.0, ear: 21, brow: "arched", browCol: "#1c1612", eye: 1.0, mouthW: 42, mDy: 10, grinDefault: true, cheek: "#f0907f" },
    hair: { kind: "pomp", col: "#1c1612" }, facial: { kind: "pencil", col: "#1c1612" }, post: { sx: 10, hx: 14, hip: -8, ht: -3, chest: 1.05 },
    top: { col: "#f6c630", kind: "jacket", lapel: 1.4, plaid: "#1b5fd6", plaidStep: 40, under: "#ffffff", tie: "#d6282a", tieW: 2.2, buttons: "#ffffff", watch: true, sleeve: 1, hem: 40, lapelCol: "#e8b820" }, pants: { col: "#f1f1ea", flare: 22 }, shoes: { kind: "loafer", col: "#f1f1ea" } },
  // tiny elderly lady, headscarf, cat-eye glasses, handbag
  lady: { id: "lady", name: "UMBRELLA LADY", hm: 1.45, skin: SKN[2], legL: 150, legW: [34, 28, 24], torsoH: 210, shW: 68, chestW: 76, waistW: 78, hipW: 92, neckL: 8, neckW: 44, armW: [30, 26], ua: 100, fa: 92, lean: 6,
    head: { w: 118, h: 124, shape: "round" }, face: { nose: "button", noseS: 1.1, ear: 18, brow: "thin", browCol: "#b8b8bd", eye: 0.9, mouthW: 26, cheek: "#f0a090", lips: "#c4506a" },
    hair: { kind: "scarf", col: "#e9d79a", col2: "#c4506a" }, glasses: { kind: "catEye", col: "#7a3b6f" },
    top: { col: "#e06aa0", kind: "dress", dots: "#f6e6ef", buttons: "#f6e6ef", sleeve: 0.9, hem: 150, collar: "#f6e6ef" }, pants: { col: "#e06aa0" }, shoes: { kind: "pump", col: "#6a3a2a" } },
};
const workerD = (i: number): Design => {
  const v = [
    { n: "tall", hm: 1.9, legL: 360, torso: 250, sh: 78, w: 62, hh: 150, hw: 120, sk: 3, shape: "long" as HeadShape, nk: 50, fa: undefined },
    { n: "round", hm: 1.68, legL: 200, torso: 280, sh: 108, w: 150, hh: 150, hw: 160, sk: 1, shape: "round" as HeadShape, nk: 12 },
    { n: "young", hm: 1.76, legL: 300, torso: 240, sh: 86, w: 66, hh: 150, hw: 128, sk: 0, shape: "egg" as HeadShape, nk: 40 },
    { n: "old", hm: 1.66, legL: 240, torso: 250, sh: 96, w: 86, hh: 140, hw: 134, sk: 4, shape: "square" as HeadShape, nk: 24 },
  ][i % 4];
  return { id: `worker${i}`, name: `WORKER ${v.n.toUpperCase()}`, hm: v.hm, skin: SKN[v.sk], legL: v.legL, legW: [v.w * 0.55, v.w * 0.45, v.w * 0.38], torsoH: v.torso, shW: v.sh, chestW: v.sh, waistW: v.w * 0.8 + 10, hipW: v.w * 0.85, neckL: v.nk, neckW: v.hw * 0.4, armW: [v.sh * 0.42, v.sh * 0.34], ua: 124, fa: 116,
    head: { w: v.hw, h: v.hh, shape: v.shape }, face: { nose: i % 2 ? "big" : "button", noseS: 1, ear: 20, brow: i === 3 ? "bushy" : "thin", browCol: i === 3 ? "#c8c8cc" : "#3a2a1c", eye: 0.95, mouthW: 32 },
    hair: { kind: "hardhat", col: "#f4f4ee" }, facial: i === 1 ? { kind: "stache", col: "#3a2a1c" } : i === 3 ? { kind: "walrus", col: "#c8c8cc" } : undefined,
    top: { col: "#ff7a14", kind: "vest", under: ["#cfc9b8", "#8da0b8", "#bda37c", "#a2ad82"][i % 4], stripes: "#eceab8", sleeve: 1, hem: 0, belt: "#3a3a3a" }, pants: { col: ["#4a5160", "#5a4e3a", "#3f4a58", "#55503f"][i % 4] }, shoes: { kind: "work", col: "#4a3426" } };
};
for (let i = 0; i < 4; i++) D2[`worker${i}`] = workerD(i);
// -------- crowd archetypes (1970s civilians) --------
const C = (id: string, name: string, o: Partial<Design> & { kind?: "m" | "f" | "kid" }): Design => {
  const kid = o.kind === "kid", f = o.kind === "f";
  const d: Design = { id, name, hm: kid ? 1.2 : f ? 1.66 : 1.76, skin: SKN[0], legL: kid ? 170 : 320, legW: kid ? [34, 28, 24] : [44, 36, 30], torsoH: kid ? 190 : 240, shW: kid ? 60 : 86, chestW: kid ? 58 : 80, waistW: kid ? 52 : 68, hipW: kid ? 56 : 70, neckL: kid ? 12 : 36, neckW: kid ? 34 : 42,
    armW: kid ? [28, 22] : [34, 28], ua: kid ? 90 : 132, fa: kid ? 84 : 124, head: { w: kid ? 130 : 130, h: kid ? 128 : 150, shape: "egg" }, face: { nose: "button", ear: 19, brow: "thin", browCol: "#3a2a1c", eye: kid ? 1.15 : 1, mouthW: 30 },
    top: { col: "#c8651b", kind: "shirt", sleeve: 1, hem: 0 }, pants: { col: "#3b3f52" }, shoes: { kind: "loafer", col: "#4a3426" } };
  return { ...d, ...o, face: { ...d.face, ...(o.face ?? {}) }, top: { ...d.top, ...(o.top ?? {}) }, pants: { ...d.pants, ...(o.pants ?? {}) } } as Design;
};
export const CROWD2: Design[] = [
  C("hippie", "HIPPIE", { kind: "m", skin: SKN[1], hair: { kind: "hippie", col: "#7a4a22", col2: "#d94a3a" }, facial: { kind: "beard", col: "#7a4a22" }, top: { col: "#e7dcc0", kind: "vest", under: "#c8651b", sleeve: 1, dots: "#d94a3a", hem: -10 }, pants: { col: "#2a4a6a", flare: 26 }, shoes: { kind: "sneaker", col: "#7a5a3a" }, face: { eye: 1, nose: "button", ear: 19, brow: "thin", browCol: "#7a4a22", mouthW: 32 }, glasses: { kind: "round", col: "#d9b13a" } }),
  C("mum", "MUM, BEEHIVE", { kind: "f", skin: SKN[0], hair: { kind: "beehive", col: "#a06a32" }, top: { col: "#2e8097", kind: "dress", hem: 140, hemBand: "#f2e6bf", sleeve: 0.5, dots: undefined }, shoes: { kind: "pump", col: "#3a2a22" }, face: { eye: 1.05, lashes: true, lips: "#c4506a", cheek: "#f0a090", nose: "button", ear: 18, brow: "arched", browCol: "#6a4a2c", mouthW: 28 }, shW: 66, chestW: 62, waistW: 52, hipW: 66 }),
  C("bowlkid", "KID, BOWL CUT", { kind: "kid", skin: SKN[2], hair: { kind: "bowl", col: "#3a2616" }, top: { col: "#d9a21f", kind: "tee", stripes: "#ffffff", sleeve: 0.35 }, pants: { col: "#2a4a6a" }, shoes: { kind: "sneaker", col: "#c0342f" }, head: { w: 136, h: 126, shape: "round" } }),
  C("teen", "TEEN, BELL-BOTTOMS", { kind: "m", skin: SKN[3], hair: { kind: "afro", col: "#17171b" }, top: { col: "#b0305a", kind: "shirt", collar: "#efe6cf", sleeve: 1 }, pants: { col: "#6b5a8a", flare: 34 }, shoes: { kind: "platform", col: "#c0342f" }, legL: 300, torsoH: 224, shW: 76 }),
  C("caneman", "OLD MAN, CANE", { kind: "m", skin: SKN[1], hair: { kind: "fringe", col: "#cfcfd3" }, facial: { kind: "stache", col: "#cfcfd3" }, top: { col: "#6b4a30", kind: "jacket", lapel: 0.6, under: "#e7dcc0", buttons: "#d9d2c0", sleeve: 1, hem: 20 }, pants: { col: "#7a7a6a" }, shoes: { kind: "loafer", col: "#2a2420" }, legL: 270, torsoH: 230, glasses: { kind: "round", col: "#3a2a22" }, face: { brow: "bushy", browCol: "#cfcfd3", nose: "big", ear: 26, eye: 0.9, mouthW: 30 } }),
  C("dad", "DAD, PLAID + SHADES", { kind: "m", skin: SKN[0], hair: { kind: "short", col: "#5a3b25" }, glasses: { kind: "shades", col: "#17171d" }, facial: { kind: "stache", col: "#5a3b25" }, top: { col: "#3d6b3a", kind: "shirt", plaid: "#d9d2a8", plaidStep: 34, sleeve: 1 }, shoes: { kind: "boot", col: "#5a3b2a" }, pants: { col: "#6b5a48", flare: 16 }, shW: 96, chestW: 92, waistW: 90, hipW: 80 }),
  C("scarfgal", "SCARF WOMAN", { kind: "f", skin: SKN[2], hair: { kind: "scarf", col: "#c0342f", col2: "#f6efe0" }, top: { col: "#d9a21f", kind: "dress", hem: 150, sleeve: 0.9 }, shoes: { kind: "pump", col: "#6a3a2a" }, face: { eye: 1, lashes: true, lips: "#c4506a", nose: "button", ear: 18, brow: "arched", browCol: "#3a2a1c", mouthW: 28 }, shW: 64, chestW: 62 }),
  C("capkid", "KID, BALL CAP", { kind: "kid", skin: SKN[3], hair: { kind: "ball", col: "#e2453c" }, top: { col: "#3b82f6", kind: "tee", sleeve: 0.35 }, pants: { col: "#6b5a48" }, shoes: { kind: "sneaker", col: "#f4f4f6" } }),
  C("bigguy", "BIG GUY, MUTTONS", { kind: "m", skin: SKN[1], hair: { kind: "short", col: "#7a4a22" }, facial: { kind: "chops", col: "#7a4a22" }, top: { col: "#6b7a2a", kind: "shirt", collar: "#e7dcc0", sleeve: 1, hem: 0 }, pants: { col: "#7a6a4a", flare: 20 }, shoes: { kind: "boot", col: "#4a3426" }, legL: 280, torsoH: 270, shW: 120, chestW: 118, waistW: 126, hipW: 100, neckW: 70, head: { w: 150, h: 146, shape: "square" } }),
  C("longhair", "LONG-HAIR GAL", { kind: "f", skin: SKN[4], hair: { kind: "hippie", col: "#17171b", col2: "#2e8097" }, top: { col: "#e7dcc0", kind: "dress", hem: 140, dots: "#c8651b", sleeve: 0.7 }, shoes: { kind: "sneaker", col: "#b0884a" }, face: { eye: 1.05, lashes: true, lips: "#c4506a", nose: "button", ear: 18, brow: "arched", browCol: "#17171b", mouthW: 28 }, shW: 62, chestW: 60 }),
  C("flatcap", "FLAT-CAP UNCLE", { kind: "m", skin: SKN[0], hair: { kind: "flatcap", col: "#5a5a52" }, facial: { kind: "walrus", col: "#b9b9bd" }, top: { col: "#7a7a6a", kind: "jacket", lapel: 0.6, under: "#e7dcc0", pockets: 2, sleeve: 1, hem: 30 }, shoes: { kind: "boot", col: "#2a2420" }, legL: 250, shW: 92, chestW: 92, waistW: 94, head: { w: 140, h: 140, shape: "square" } }),
  C("bunmum", "MUM, BUN + PRAM-SCARF", { kind: "f", skin: SKN[1], hair: { kind: "bun", col: "#5a3b25" }, top: { col: "#8f3b6f", kind: "dress", hem: 140, hemBand: "#f2e6bf", sleeve: 0.6 }, shoes: { kind: "sneaker", col: "#f4f4f6" }, face: { eye: 1.05, lashes: true, lips: "#c4506a", nose: "button", ear: 18, brow: "thin", browCol: "#5a3b25", mouthW: 28 }, glasses: { kind: "catEye", col: "#2a2a30" }, shW: 64 }),
];
for (const c of CROWD2) D2[c.id] = c;
/** head centre (design px) of a design, for crops */
export const headCenter = (d: Design): [number, number] => {
  const shoeH = d.shoes.kind === "platform" ? 46 : d.shoes.kind === "sneaker" ? 30 : 36;
  return [300, 975 - shoeH - d.legL - d.torsoH - d.neckL - d.head.h * 0.42];
};
