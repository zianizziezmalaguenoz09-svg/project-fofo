// Mapper from the v1 cast state (cast.ts poses / holds / expressions) to the style-C rig (toonC.ts): design id + PoseC + canvas key.
// Pure functions of their inputs; continuous params are quantised so that cards (and their textures) are reused across frames.
import { DCs, CROWDC, VISITORS, DC, PoseC, ArmC, ExprC, mixC } from "./toonC";
import type { Hold } from "./toon";

const qn = (v: number, n: number) => Math.round(v * n) / n;
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const SKN = ["#f4c9a4", "#e9b890", "#d49f78", "#a8714a", "#7a4a2e", "#5a3520"];

// ---------------- designs ----------------
const rgb = (c: string): [number, number, number] => { const n = parseInt(c.replace("#", ""), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const hueRot = (c: string, deg: number) => {
  const [r0, g0, b0] = rgb(c).map((v) => v / 255), mx = Math.max(r0, g0, b0), mn = Math.min(r0, g0, b0), l = (mx + mn) / 2, d = mx - mn;
  if (d < 0.02) return c;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r0 ? (g0 - b0) / d + (g0 < b0 ? 6 : 0) : mx === g0 ? (b0 - r0) / d + 2 : (r0 - g0) / d + 4; h = ((h / 6) * 360 + deg + 360) % 360 / 360;
  const f = (p: number, q: number, t: number) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return hex(f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255);
};
const variant = (b: DC, n: number): DC => {
  const deg = 40 + ((n * 67) % 280);
  const d: DC = { ...b, id: `${b.id}~${n}`, top: { ...b.top, col: hueRot(b.top.col, deg), under: b.top.under ? hueRot(b.top.under, deg * 0.5) : b.top.under }, pants: { ...b.pants, col: b.pants.skirt ? b.pants.col : hueRot(b.pants.col, deg * 0.7) }, skin: SKN[(n * 3 + 1) % 6], shoe: { ...b.shoe } };
  if (b.hair && !/^#(d|c|a)/i.test(b.hair.col) && n % 2) d.hair = { ...b.hair, col: ["#2a1c14", "#8a5426", "#c89a4a", "#5a3b25"][n % 4] };
  if (b.hat && b.hat.kind !== "hardhat") d.hat = { ...b.hat, col: hueRot(b.hat.col, deg * 1.3) };
  return d;
};
const CROWD_ADULTS = ["hippie", "mum", "teen", "caneman", "dad", "scarfgal", "bigguy", "longgal", "granny", "student"].map((i) => DCs[i]);
const CROWD_KIDS = [DCs.bowlkid, DCs.capkid];
const VIS_ADULTS = VISITORS.filter((v) => v.id !== "v_kid");
const cache = new Map<string, DC>();
export const isKid = (id: string) => (id.startsWith("crowd") && parseInt(id.slice(5), 10) % 8 === 4) || (id.startsWith("visitor") && [3, 8, 13].includes(parseInt(id.slice(7), 10)));
export const designOf = (id: string): DC => {
  const hit = cache.get(id); if (hit) return hit;
  let d: DC;
  if (id === "thornton_blubber") d = DCs.thornton;
  else if (DCs[id]) d = DCs[id];
  else if (id.startsWith("crowd")) {
    const n = parseInt(id.slice(5), 10) || 0;
    if (isKid(id)) { const k = Math.floor(n / 8); d = k % 2 ? variant(CROWD_KIDS[k % 2], n) : CROWD_KIDS[Math.floor(n / 8) % 2]; if (n > 8) d = variant(CROWD_KIDS[Math.floor(n / 8) % 2], n); }
    else { const base = CROWD_ADULTS[n % 10], k = Math.floor(n / 10); d = k === 0 ? base : variant(base, n); }
  } else if (id.startsWith("visitor")) {
    const n = parseInt(id.slice(7), 10) || 0;
    if (isKid(id)) d = variant(DCs.v_kid, n);
    else { const base = VIS_ADULTS[n % VIS_ADULTS.length], k = Math.floor(n / VIS_ADULTS.length); d = k === 0 ? base : variant(base, n); }
  } else throw new Error("castC: unknown design " + id);
  cache.set(id, d); return d;
};

// ---------------- v1 -> C vocab ----------------
const EXPR: Record<string, ExprC | undefined> = {
  neutral: undefined, stern: "angry", grin: "grin", laugh: "grin", whistle: "happy", nervous: "worried", shock: "shocked", relief: "happy", relief_open: "grin", dazed: "worried", pained: "worried",
  smile: "happy", smile_closed: "happy", lick: "smug", confident: "happy", skeptical: "angry", smug: "smug", proud: "smug", sad: "sad", gag: "gag", scream: "scream", awe: "shocked", wince: "flinch",
};
const ARM: Record<string, ArmC> = {
  phone: "phone", thumbs: "thumbs", tie: "lapel", point: "point", clipboard: "clip", binos: "binos", binos2: "binos", duckcall: "duck", mic: "mic", keys: "keys", shovel: "shovelH", dynamite: "sticks",
  crate: "crate", crate2: "crate", selfie: "selfie", cross: "cross", umbrella: "umbrella", facepalm: "facepalm", pinch: "pinch", cheeks: "cheeks", fist: "fistUp", wave: "wave", hip: "hip", pointUp: "pointUp", shield: "shield",
};
export type MapIn = {
  id: string; i: number; f: number; pose: string; t: number; expr: string; R?: Hold | null; L?: Hold | null;
  fo: { headTilt?: number; headDx?: number; look?: number; lookY?: number; phase?: number; mode?: string; sick?: number; blubber?: number };
  loco?: "walk" | "run"; back: boolean; lid: number | boolean; blubber?: number;
};
export type Mapped = { dc: DC; pc: PoseC; key: string; wide: boolean };
const WIDE_ARMS = new Set<string>(["point", "selfie", "shrug", "keys"]);
export const mapChar = (m: MapIn): Mapped => {
  const dc = designOf(m.id), civ = m.id.startsWith("crowd") || m.id.startsWith("visitor"), vis = m.id.startsWith("visitor");
  const pc: PoseC = {};
  const arm = (h: Hold | null | undefined): ArmC | undefined => (h === undefined ? undefined : h === null ? "down" : ARM[h.k] ?? "down");
  pc.L = arm(m.L); pc.R = arm(m.R);
  const rOf = (h?: Hold | null) => (h && h.r !== undefined ? qn(h.r, 12) : undefined);
  pc.rL = rOf(m.L); pc.rR = rOf(m.R);
  if (m.R && m.R.k === "umbrella") pc.umbrella = qn(m.R.t ?? 0, 8);
  if (m.R && m.R.k === "shovel") pc.propT = qn(m.R.t ?? 0, 8);
  if (m.L && m.L.k === "shovel") pc.propT = qn(m.L.t ?? 0, 8);
  let expr = EXPR[m.expr];
  const fo = m.fo;
  const p = m.pose, t = m.t;
  // pose specific
  switch (p) {
    case "talk": pc.talk = [0.15, 0.7, 1, 0.45][Math.floor((t + m.i) / 3) % 4]; expr = expr ?? "happy"; break;
    case "pinch": pc.L = "wave"; pc.R = "pinch"; expr = "gag"; break;
    case "scream": pc.L = pc.R = "cheeks"; break;
    case "shock": pc.L = pc.L ?? "shrug"; pc.R = pc.R ?? "shrug"; pc.rL = pc.rR = 0.55; break;
    case "run": pc.L = "wave"; pc.R = "fistUp"; pc.run = qn(Math.sin(6.2832 * (fo.phase ?? 0)), 6); pc.bend = 16; pc.rL = pc.rR = 1; break;
    case "walk": { pc.run = qn(0.38 * Math.sin(6.2832 * (fo.phase ?? 0)), 6); break; }
    case "devastated": pc.bend = 10; pc.slump = 1.4; pc.L = pc.L ?? "down"; pc.R = pc.R ?? "down"; expr = "sad"; break;
    case "proud": pc.bend = -4; pc.lean = -10; pc.L = pc.L ?? "hip"; break;
    case "lookup": pc.look = [0, -1]; pc.bend = -3; break;
    case "gawk": pc.look = [fo.look ?? 0, -0.3]; break;
    case "flinch": pc.L = pc.R = "shield"; pc.bend = -9; pc.squash = 0.2; expr = "flinch"; break;
    case "facepalm": pc.slump = 1; pc.bend = 5; break;
    case "plunge": { pc.L = pc.R = "plunger"; const r = m.R?.r ?? 1; pc.push = qn(Math.max(0, Math.min(1, (1 - r) / 0.55)), 12); pc.rL = pc.rR = undefined; pc.bend = 8 + 6 * pc.push; break; }
    case "cheer": pc.L = pc.R = "fistUp"; break;
    case "sit": pc.sit = true; pc.noLog = true; break;
    case "turnaway": break;
    case "binoculars": pc.L = pc.R = "binos"; break;
    case "umbrella": expr = t < 8 ? "shocked" : "worried"; break;
    case "headshake": break;
    case "thumbsup": pc.bend = -3; break;
  }
  if (fo.mode === "sit") { pc.sit = true; pc.noLog = true; }
  if (m.back) pc.back = true;
  // expressions: neutral idle -> design's own idle expression for named characters, calm face for civilians
  if (!expr && civ) expr = vis ? "happy" : "neutral";
  if (expr) pc.expr = expr;
  if (fo.headTilt !== undefined && p !== "flinch") pc.headTilt = qn(fo.headTilt, 0.5);
  if (fo.headDx) pc.headDx = qn(fo.headDx * 0.9, 0.4);
  if (fo.look !== undefined && !pc.look) pc.look = [fo.look, fo.lookY ?? 0];
  if (fo.lookY !== undefined && !pc.look) pc.look = [0, fo.lookY];
  if (fo.sick) pc.sick = qn(fo.sick, 8);
  const bl = m.blubber ?? fo.blubber; if (bl) pc.blubber = qn(bl, 4);
  const lid = typeof m.lid === "number" ? m.lid : 0; if (lid && (!pc.expr || pc.expr === "neutral" || pc.expr === "happy" || pc.expr === "smug") && !["flinch", "shock", "scream", "umbrella"].includes(p)) pc.blink = lid;
  // civilians stand relaxed when idle: no showy design-sheet gestures
  if (civ && pc.L === undefined && pc.R === undefined && !m.loco) {
    const h = hh(m.i, 21);
    pc.L = vis ? (h < 0.35 ? "down" : h < 0.7 ? "hip" : "phone") : h < 0.4 ? "down" : h < 0.7 ? "hip" : h < 0.85 ? "cross" : "down";
    pc.R = vis ? "down" : h < 0.4 ? "down" : h < 0.7 ? "hip" : h < 0.85 ? "cross" : "down";
    if (pc.L === "cross" || pc.R === "cross") { pc.L = pc.R = "cross"; }
    if (pc.L === "phone") pc.R = "down";
  } else if (civ && m.loco === "walk") { pc.L = pc.L ?? "down"; pc.R = pc.R ?? "down"; }
  else if (civ && p === "idle") { pc.L = pc.L ?? "down"; pc.R = pc.R ?? "down"; }
  const wideArm = (a?: ArmC, r?: number) => !!a && WIDE_ARMS.has(a) && (r === undefined || r > 0.7);
  const wide = dc.extra === "dog" || wideArm(pc.L, pc.rL) || wideArm(pc.R, pc.rR) || (pc.L === undefined && pc.R === undefined && (wideArm(dc.idle?.L) || wideArm(dc.idle?.R)));
  const key = `${dc.id}|` + JSON.stringify(pc);
  return { dc, pc, key, wide };
};
