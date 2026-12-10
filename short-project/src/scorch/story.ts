// "The Building That Cooked Breakfast": 60.5 s timeline. Everything is a PURE function of (shot id, frame).
// Frames are tied to the voice (voice/words.json); see PLAN.md. Camera grammar from the bridge template:
// cuts on big jumps, smootherstep glides 18-40 f, every hold creeps, 0.6 %/f punches on key words, 4-5 deg rolls,
// 7-frame flip kicks on impacts.
export const FPS = 30;
export const TOTAL = 1980; // 66.0 s; the last frames flow into frame 0 (LOOP)
export const LOOP = 1980;
/** frame where shot 18 hands over to shot 1's opening move, extrapolated backward (camAt(1, f - LOOP)) */
export const LOOP_IN = 1966;
export const D0 = 0; // flat street level (build.ts imports this)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// ---------------- world constants shared by world.ts / cast.ts ----------------
export const VEGAS_X = 3000; // the Las Vegas set lives 3 km east so nothing leaks between places
export const CAR_X = 4, CAR_Z = -2.6; // parked Jaguar (nose +x)
export const PAN: V3 = [12, 0, -5.2];
export const SHOP: { x: number; z: number } = { x: 9, z: 9.2 }; // barber shop front wall (x centre, z)
export const KID_WALL_Z = -70, KID_X = 60; // kid-mirror wall set
export const SPOT: V3 = [-60, 0, 26]; // the parking spot of the mirror crowd
export const TOWER_H = 95;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: "london" | "vegas" };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 110, light: "day", place: "london" },
  { id: 2, a: 110, b: 280, light: "day", place: "london" },
  { id: 3, a: 280, b: 362, light: "day", place: "london" },
  { id: 4, a: 362, b: 535, light: "day", place: "london" },
  { id: 5, a: 535, b: 630, light: "day", place: "london" },
  { id: 6, a: 630, b: 766, light: "day", place: "london" },
  { id: 7, a: 766, b: 835, light: "day", place: "london" },
  { id: 8, a: 835, b: 1006, light: "day", place: "london" },
  { id: 9, a: 1006, b: 1084, light: "day", place: "london" },
  { id: 10, a: 1084, b: 1190, light: "day", place: "london" },
  { id: 11, a: 1190, b: 1360, light: "day", place: "london" },
  { id: 12, a: 1360, b: 1426, light: "day", place: "london" },
  { id: 13, a: 1426, b: 1558, light: "day", place: "london" },
  { id: 14, a: 1558, b: 1660, light: "day", place: "london" },
  { id: 15, a: 1660, b: 1815, light: "golden", place: "vegas" },
  { id: 16, a: 1815, b: 1900, light: "golden", place: "vegas" },
  { id: 17, a: 1900, b: 1946, light: "day", place: "london" },
  { id: 18, a: 1946, b: TOTAL, light: "day", place: "london" },
];
/** crossfades (frames) at place changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 15: 8 };
export const FLASH_AT = 110;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** the world state a shot renders from: shot 18 IS shot 1 time-shifted by -LOOP (so frame 1979 is the frame before frame 0) */
export const eff = (id: number, f: number): [number, number] => (id === 18 ? [1, f - LOOP] : [id, f]);
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state ----------------
export type Env = {
  beam: number; conv: number; hot: number; stripX: number; // the focused light: intensity, shaft convergence, strip glow, strip centre x
  melt: number; wave: number; badge: number; carX: number; door: number; // Martin's Jaguar
  spill: number; scorch: number; flame: number; // barber doorway
  panOn: boolean; fried: number; // egg on the pavement
  fins: [number, number, number]; sun: number; // sunshade bands (0 away .. 1 in place), sun swing for the time-lapse
};
/** walk position fraction 0..1: constant pace, then a smooth decel into the stop (a = fraction of the walk at pace) */
export const pace = (u: number, a = 0.6) => {
  const x = clamp01(u), v = 2 / (1 + a);
  return x <= a ? v * x : v * a + v * (x - a) - (v * (x - a) ** 2) / (2 * (1 - a));
};
/** Martin strolling back along the pavement (shot 3), heading -x: 1.6 m in 32 f, 1.5 stride cycles, decelerating into the stop at 312 */
export const MARTIN3 = { f0: 280, f1: 312, x0: 14.5, dx: -1.6, cycles: 1.5 };
export const martin3X = (f: number) => MARTIN3.x0 + MARTIN3.dx * pace((f - MARTIN3.f0) / (MARTIN3.f1 - MARTIN3.f0));
export const martin3Ph = (f: number) => MARTIN3.cycles * pace((f - MARTIN3.f0) / (MARTIN3.f1 - MARTIN3.f0));
/** the reporter walking in (shot 6, 630-650): smootherstep from x 15.5 to 10.5-ish, 2 stride cycles (matches the held pan in world.ts) */
export const repX = (f: number) => 15.5 - 5.0 * smooth((f - 630) / 20);
export const repPh = (f: number) => 2 * smooth((f - 630) / 20);
/** frames where a foot plants (phase crosses a half cycle), for the footstep events */
export const stepFrames = (ph: (f: number) => number, f0: number, f1: number) => {
  const out: number[] = [];
  for (let f = f0 + 1; f <= f1; f++) if (Math.floor(ph(f) * 2 + 1e-6) > Math.floor(ph(f - 1) * 2 + 1e-6)) out.push(f);
  return out;
};
export const envAt = (id: number, f0: number): Env => {
  const id0 = id;
  let f = f0;
  if (id === 18) { id = 1; f = f0 - LOOP; }
  if (id === 1) f = Math.max(f, -12); // loop tail: hold the pre-melt state sensibly
  const e: Env = { beam: 0, conv: 1, hot: 1, stripX: CAR_X, melt: 0, wave: 0, badge: -1, carX: CAR_X, door: 0, spill: 0, scorch: 0, flame: 0, panOn: false, fried: 0,
    fins: [0, 0, 0], sun: 0 };
  const melted = () => { e.melt = 1; e.wave = 1; e.badge = 100; };
  switch (id) {
    case 1:
      e.beam = 1; e.badge = 100; e.spill = 0.7;
      e.melt = f < 34 ? 0.3 + (0.5 * f) / 34 : 0.9; e.wave = f < 34 ? 0.15 : f < 79 ? 0.55 + 0.002 * (f - 60) : 1;
      break;
    case 2: {
      const u = clamp01((f - 110) / 35);
      e.carX = CAR_X - 28 * (1 - easeOut(u)); e.door = smooth((f - 150) / 8) * (1 - smooth((f - 182) / 5));
      break;
    }
    case 3: e.beam = smooth((f - 300) / 40); e.spill = 0.8 * e.beam; break;
    case 4:
      e.beam = 1; e.spill = 0.8; e.melt = 0.2 + 0.8 * smooth((f - 375) / 45); e.badge = f < 430 ? -1 : f - 430; e.wave = smooth((f - 477) / 38);
      break;
    case 5:
      e.beam = 1; e.spill = 1; melted(); e.scorch = smooth((f - 562) / 45); e.flame = f >= 598 && f < 612 ? (f - 598) / 14 : 0;
      break;
    case 6: case 7: case 8:
      e.beam = 1; e.spill = 0.9; melted(); e.scorch = 1; e.panOn = id > 6 || f >= 704; e.fried = id > 6 ? 1 : smooth((f - 741) / 25);
      break;
    case 11:
      melted(); e.beam = 1; e.scorch = 1; e.spill = 0.8; e.panOn = true; e.fried = 1;
      e.stripX = f < 1232 ? -18 : f < 1270 ? lerp(-18, CAR_X, smooth((f - 1232) / 38)) : CAR_X;
      e.conv = f < 1278 ? 0.12 : 0.12 + 0.88 * smooth((f - 1278) / 22);
      e.hot = f < 1278 ? 0.55 : 0.55 + 0.45 * smooth((f - 1278) / 25);
      e.sun = smooth((f - 1232) / 38);
      break;
    case 12: melted(); e.beam = 1; e.scorch = 1; e.spill = 0.8; e.panOn = true; e.fried = 1; break;
    case 13: {
      const rep = smooth((f - 1470) / 25);
      e.beam = f < 1539 ? 1 : 1 - smooth((f - 1539) / 26); e.spill = 0.8 * e.beam;
      e.melt = 1 - rep; e.wave = 1 - rep; e.badge = f < 1480 ? 100 : -1; e.scorch = 1; e.panOn = true; e.fried = 1;
      e.fins = [1494, 1517, 1539].map((t) => smooth((f - (t - 4)) / 4)) as [number, number, number];
      break;
    }
    case 14: e.fins = [1, 1, 1]; e.scorch = 1; break;
    case 15: case 16: e.beam = 1; break;
    case 17: e.fins = [1, 1, 1]; e.scorch = 1; break;
  }
  if (f0 !== f || id0 === 18) { const fade = smooth((f0 - 1946) / 16); e.beam *= fade; e.spill *= fade; } // shot 18: the beam fades up after the match cut (matches the model)
  return e;
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
/** orb = orbit degrees around the look point over the key's span (next key / shot end), cr = crane metres over the span,
 *  o0 / c0 = start offsets, cont = continue the previous key's orbit + crane (same rig, no visible reset) */
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot; orb?: number; cr?: number; o0?: number; c0?: number; cont?: boolean; pv?: V3 };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const DEG = Math.PI / 180;
const spanOf = (keys: Key[], i: number, end: number) => Math.max(1, (keys[i + 1]?.f ?? end) - keys[i].f);
const driftOf = (keys: Key[], i: number, f: number, end: number): [number, number] => {
  const k = keys[i], u = (f - k.f) / spanOf(keys, i, end);
  let o = k.o0 ?? 0, c = k.c0 ?? 0;
  if (k.cont && i > 0) { const [po, pc] = driftOf(keys, i - 1, k.f, end); o = po; c = pc; }
  return [o + (k.orb ?? 0) * u, c + (k.cr ?? 0) * u];
};
/** continuous drift: orbit around the look point (azimuth, +ve = towards +x of the view vector) + crane, never clamped */
const drifted = (s: Cam, th: number, cr: number, pv?: V3): Cam => {
  if (!th && !cr) return s;
  const a = th * DEG, ca = Math.cos(a), sa = Math.sin(a), c = pv ?? s.look; // pv: orbit the rig about the subject (default: the look point)
  const rot = (p: V3, dy: number): V3 => { const dx = p[0] - c[0], dz = p[2] - c[2]; return [c[0] + dx * ca + dz * sa, p[1] + dy, c[2] + dz * ca - dx * sa]; };
  return { ...s, pos: rot(s.pos, cr), look: pv ? rot(s.look, 0) : s.look };
};
const run = (keys: Key[], f: number, end: number) => {
  const at = (i: number) => { const [o, c] = driftOf(keys, i, f, end); return drifted(full(keys[i].s(f)), o, c, keys[i].pv); };
  let cur = at(0);
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? at(i) : mix(cur, at(i), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
void T;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// points of interest
const MIR_N: V3 = [CAR_X + 0.95, 0.98, CAR_Z + 0.98]; // street-side wing mirror
const NOSE: V3 = [CAR_X + 2.45, 0.5, CAR_Z];
export const VG = { x: VEGAS_X, hotelZ: -34, poolZ: 11 }; // vegas anchors

// ---- shot 1: flash-forward hook ----
const S1a = (f: number) => dolly([CAR_X - 1.3, 1.05, CAR_Z + 2.7], [CAR_X + 0.85, 0.9, MIR_N[2]], pushK(f, 0, 0.003), { fov: 44, roll: 0.03 });
const S1b = (f: number) => dolly([14, 1.0, 6.4], [-2, 44, -12], pushK(f, 34, 0.003, 0.006, 26), { fov: 58, roll: 0.07 });
const S1c = (f: number) => dolly([CAR_X - 0.6, 1.5, 7.2], [CAR_X, 0.85, CAR_Z], pushK(f, 60, 0.0025), { fov: 50, roll: -0.03 });
const S1d = (f: number) => dolly([-13, 2.0, 5.8], [7, 9, -4], pushK(f, 79, 0.0028), { fov: 56 });
// ---- shot 2 ----
const S2a = (f: number) => dolly([16, 1.35, 4.3], [-5.5, 1.3, -2.2], pushK(f, 110, 0.0022), { fov: 42 });
const S2a2 = (f: number) => dolly([16, 1.35, 4.3], [CAR_X - 0.6, 1.3, -2.2], pushK(f, 145, 0.0022), { fov: 42 });
const S2b = (f: number) => ({ pos: [14.4, 1.7, 4.7] as V3, look: [0, 56, -12] as V3, fov: 54, roll: 0 });
const S2c = (f: number) => zoom([12, 101, 15], [-1, 103, -14], 56, pushK(f, 240, 0.0015, 0.006, 35));
// ---- shot 3: Martin strolls back, camera tracks in front of him ----
const S3a = (f: number) => {
  const x = martin3X(f);
  return dolly([x - 5.0, 1.45, 0.2], [x, 1.2, -5.6], pushK(f, 312, 0.002), { fov: 44, roll: 0 });
};
const S3b = (f: number) => dolly([martin3X(f) - 3.4, 1.55, -2.5], [martin3X(f), 1.55, -5.6], pushK(f, 330, 0.002, 0.006, 30), { fov: 34, roll: 0.07 });
// ---- shot 4 ----
const S4a = (f: number) => dolly([CAR_X - 1.1, 1.0, CAR_Z + 2.5], [CAR_X + 0.9, 0.85, MIR_N[2]], pushK(f, 362, 0.0025), { fov: 40, roll: -0.02 });
const S4b = (f: number) => dolly([NOSE[0] + 2.3, 0.85, NOSE[2] + 0.9], [NOSE[0], 0.5, NOSE[2]], pushK(f, 425, 0.0022), { fov: 36, roll: 0.02 });
const S4c = (f: number) => dolly([CAR_X + 1.2, 3.0, 4.6], [CAR_X + 1.0, 1.0, CAR_Z - 1.0], pushK(f, 474, 0.002), { fov: 44, roll: 0 });
// ---- shot 5: barber doorway ----
const S5a = (f: number) => dolly([SHOP.x + 0.2, 1.6, 2.0], [SHOP.x, 1.25, SHOP.z - 0.6], pushK(f, 535, 0.0025), { fov: 54, roll: 0 });
const S5b = (f: number) => dolly([SHOP.x, 2.3, 2.4], [SHOP.x, 0.7, SHOP.z - 0.7], pushK(f, 562, 0.0025), { fov: 60, roll: -0.02 });
// ---- shot 6: reporter, egg, pan ----
const S6a = (f: number) => dolly([10.8, 1.5, -0.3], [12.4, 1.2, -5.3], pushK(f, 630, 0.0028), { fov: 46, roll: 0 });
const S6b = (f: number) => dolly([10.45, 1.3, -2.2], [10.3, 1.0, -5.4], pushK(f, 650, 0.002), { fov: 46, roll: 0 });
const S6c = (f: number) => dolly([PAN[0] + 0.6, 1.3, PAN[2] + 1.9], [PAN[0] + 0.05, 0.12, PAN[2] - 0.1], pushK(f, 704, 0.0025), { fov: 44, roll: 0.03 });
const S6d = (f: number) => dolly([12.6, 1.45, -1.0], [12.3, 0.95, -6.0], pushK(f, 740, 0.002), { fov: 46, roll: 0.03 });
// ---- shot 7 ----
const S7a = (f: number) => dolly([9.7, 1.6, -0.8], [9.7, 1.45, -5.3], pushK(f, 766, 0.0025), { fov: 48 });
const S7b = (f: number) => dolly([9.6, 2.8, 0.6], [1, 58, -13], pushK(f, 787, 0.0018, 0.005, 30), { fov: 54, roll: -0.07 });
// ---- shot 8: concave plan, spoon, glass ----
const S8a = (f: number) => dolly([-2, 150, 62], [0, 36, -18], pushK(f, 835, 0.0015), { fov: 42 });
const S8b = (f: number) => dolly([-62, 128, 36], [0, 40, -14], pushK(f, 880, 0.0015), { fov: 42, roll: 0 });
const S8c = (f: number) => dolly([-23, 2.0, 6.8], [-33.5, 7.0, -6.2], pushK(f, 905, 0.0025), { fov: 48, roll: 0.02 });
const S8d = (f: number) => dolly([9, 18, 6.6], [-1, 26, -12], pushK(f, 963, 0.002), { fov: 36, roll: -0.02 });
// ---- shot 9: kid and the wall ----
const S9a = (f: number) => dolly([KID_X + 1.2, 1.1, KID_WALL_Z + 9.5], [KID_X + 0.5, 1.75, KID_WALL_Z + 3.0], pushK(f, 1006, 0.002), { fov: 50, roll: -0.02 });
const S9b = (f: number) => dolly([KID_X + 2.6, 3.0, KID_WALL_Z + 5.8], [KID_X + 0.8, 3.2, KID_WALL_Z], pushK(f, 1045, 0.002), { fov: 32, roll: 0.02 });
const S9c = (f: number) => dolly([KID_X + 1.4, 1.6, KID_WALL_Z + 6.6], [KID_X + 0.2, 1.55, KID_WALL_Z + 4.4], pushK(f, 1060, 0.002), { fov: 30, roll: 0.03 });
// ---- shot 10: mirror crowd ----
const S10a = (f: number) => dolly([SPOT[0] + 0.5, 2.2, SPOT[2] + 3.0], [SPOT[0], 2.4, 35.5], pushK(f, 1084, 0.003), { fov: 46 });
const S10b = (f: number) => ({ pos: [SPOT[0] + 16, 9, 18] as V3, look: [SPOT[0] - 1, 2.4, 32] as V3, fov: 56, roll: 0.03 });
const S10c = (f: number) => dolly([SPOT[0] + 16, 9, 18], [SPOT[0] - 1, 2.4, 32], pushK(f, 1141, 0.0022, 0.005, 30), { fov: 56, roll: -0.03 });
// ---- shot 11: the curve squeezes the light ----
const S11a = (f: number) => dolly([42, 30, 38], [0, 14, -8], pushK(f, 1190, 0.0016), { fov: 56 });
const S11b = (f: number) => dolly([11.5, 0.75, 1.5], [CAR_X + 1.6, 0.3, CAR_Z - 0.5], pushK(f, 1320, 0.0022), { fov: 36, roll: 0.03 });
// ---- shot 12: Londoners ----
export const CROWD_Z = -5.6;
const S12a = (f: number) => dolly([14.3, 0.7, 1.2], [14.1, 1.6, -6], pushK(f, 1360, 0.0022, 0.006, 35), { fov: 70, roll: 0.07 });
// ---- shot 13: money, sunshades ----
const S13a = (f: number) => dolly([-0.75, 1.5, 1.4], [-0.75, 1.3, -5.3], pushK(f, 1426, 0.002), { fov: 54, roll: 0 });
const S13c = (f: number) => dolly([-1.2, 1.6, -2.7], [-1.85, 1.5, -5.4], pushK(f, 1456, 0.002), { fov: 36, roll: -0.03 });
const S13b = (f: number) => zoom([24, 30, 6.6], [0, 54, -14], 50, pushK(f, 1490, 0.0016));
// ---- shot 14: architect ----
export const ARCH: V3 = [-3.6, 0, -5.9];
const S14a = (f: number) => dolly([ARCH[0] + 0.4, 1.55, 0.0], [ARCH[0], 1.4, ARCH[2]], pushK(f, 1559, 0.003, 0.0, 35), { fov: 42 });
const S14b = (f: number) => dolly([ARCH[0] + 0.3, 1.5, -0.6], [ARCH[0], 1.45, ARCH[2]], pushK(f, 1608, 0.002, 0.006, 30), { fov: 36, roll: -0.04 });
const S14c = (f: number) => dolly([ARCH[0] + 0.15, 1.55, -2.6], [ARCH[0], 1.5, ARCH[2]], pushK(f, 1573, 0.003), { fov: 28, roll: 0.05 });
const S14d = (f: number) => dolly([ARCH[0] + 2.0, 1.4, -1.6], [ARCH[0], 1.45, ARCH[2]], pushK(f, 1590, 0.002), { fov: 38, roll: -0.03 });
const S14e = (f: number) => dolly([ARCH[0] - 0.2, 1.55, -2.7], [ARCH[0], 1.5, ARCH[2]], pushK(f, 1638, 0.003), { fov: 27, roll: 0.04 });
// ---- shot 15: Las Vegas ----
// 1660 wide establishing (pool + palms), 1698 crane/truck past a foreground palm (parallax), 1722 tilt down the beam shafts onto the loungers
const S15a = (f: number) => dolly([VG.x - 2, 1.5, 27], [VG.x + 1, 4, -8], pushK(f, 1660, 0.0016), { fov: 62, roll: 0 });
const S15b = (f: number): Shot => { const u = glide((f - 1698) / 30); return { pos: [VG.x - 9 + 6 * u, 1.8 + 6 * u, 9.5 + 2 * u], look: [VG.x + 1, 9 + 10 * u, -30], fov: 58 - 4 * u, roll: 0.02 * u }; };
const S15g = (f: number): Shot => { const u = glide((f - 1722) / 22); return { pos: [VG.x + 7 + 1.5 * u, 3.4 - 0.9 * u, 21], look: [VG.x + 3 + 1.1 * u, lerp(26, 1.4, u), lerp(-24, 5.4, u)], fov: 56 - 12 * u, roll: 0.02 - 0.04 * u }; };
const S15c = (f: number) => dolly([VG.x + 5.4, 1.35, 9.8], [VG.x + 4.1, 1.15, 5.4], pushK(f, 1745, 0.0022), { fov: 40, roll: -0.02 });
const S15d = (f: number) => dolly([VG.x + 4.7, 1.3, 8.0], [VG.x + 4.1, 1.3, 5.4], pushK(f, 1766, 0.003, 0.006, 20), { fov: 32, roll: 0.05 });
const S15f = (f: number) => dolly([VG.x + 21, 2.2, 8.4], [VG.x + 3, 1.6, 8.4], pushK(f, 1783, 0.0015), { fov: 50, roll: -0.02 });
const S15e = (f: number) => dolly([VG.x + 3.6, 2.4, 27], [VG.x + 3.6, 6, 8], pushK(f, 1796, 0.0012), { fov: 62, roll: -0.03 });

/** the hotel's answer: GIANT parasols. The hero one is a cantilever over the pool (pole on the deck); the rest open in a ripple. */
export type Para = { x: number; z: number; y: number; R: number; c: number; t0: number; dur: number; hot?: boolean };
export const HERO_PARA: Para & { pole: [number, number, number] } = { x: VG.x + 3.6, z: 12.4, y: 2.5, R: 7.4, c: 0, t0: 1861, dur: 10, pole: [VG.x + 5.4, 14.2, 3.3] };
const FIELD: [number, number, number, number][] = [ // x offset, z, y, R
  [-32, 2, 9, 8], [-16, 2, 9, 8], [4, 2, 9, 8], [20, 2, 9, 8], [36, 2, 9, 8],
  [-26, 12, 8, 7.5], [19, 12, 8, 7.5], [34, 12, 8, 7.5],
  [-26, 24, 9.5, 8.5], [-15, 26, 9.5, 5], [26, 24, 9.5, 8.5], [40, 26, 9.5, 6],
];
export const PARAS: Para[] = [HERO_PARA, ...FIELD.map(([dx, z, y, R], i): Para => ({ x: VG.x + dx, z, y, R, c: (i + 1) % 4, t0: 1872 + Math.round(0.55 * Math.hypot(VG.x + dx - HERO_PARA.x, z - HERO_PARA.z)), dur: 8, hot: dx === 4 && z === 2 }))];
export const HOT_PARA = PARAS.find((q) => q.hot)!;
/** opening amount of a parasol: accelerating pop to 1 at t0 + dur, then a damped overshoot (0 = furled, 1 = open) */
export const paraOpen = (q: Para, f: number) => {
  const t = f - q.t0;
  if (t < 0) return 0;
  if (t < q.dur) return (t / q.dur) ** 2;
  const k = t - q.dur;
  return 1 + 0.14 * Math.exp(-k / 5) * Math.sin(0.7 * k);
};
/** how hard the sun cooks the hot parasol's top (0..1), starting at ~1888 */
export const hotAt = (f: number) => smooth((f - 1886) / 16);
/** the Jaguar settling as it brakes at the kerb: pitch (rad, + = nose up) and body drop (m); eased, damped spring after the stop at 145 */
export const carRock = (f: number): { pitch: number; y: number } => {
  if (f < 124 || f > 190) return { pitch: 0, y: 0 };
  if (f < 145) { const u = smooth((f - 124) / 21); return { pitch: -0.014 * u, y: -0.012 * u }; }
  const t = f - 145, e = Math.exp(-t / 6);
  return { pitch: -0.014 * e * Math.cos(0.55 * t) + 0.004 * e * Math.sin(0.55 * t), y: -0.012 * e * Math.cos(0.55 * t) };
};
// ---- shot 16: the sunbather bursts out of the pool, the hotel answers with GIANT parasols ----
const PB: V3 = [VG.x + 3.6, 0, 11]; // where he surfaces
const S16a = (f: number) => dolly([VG.x + 2.5, 0.9, 16.6], [PB[0], 1.25, PB[2]], pushK(f, 1815, 0.003), { fov: 44, roll: 0.02 });
const S16b = (f: number) => dolly([VG.x + 2.9, 1.3, 15.0], [PB[0], 1.4, PB[2]], pushK(f, 1838, 0.003, 0.006, 25), { fov: 34, roll: -0.04 });
const S16c = (f: number) => dolly([VG.x + 4.0, 1.1, 17.3], [VG.x + 4.0, 2.1, 11], pushK(f, 1853, 0.002), { fov: 58, roll: 0 });
const S16m = (_f: number): Shot => ({ pos: [VG.x + 4, 1.8, 29], look: [VG.x + 4, 2.6, 11], fov: 50, roll: 0 });
const S16d = (_f: number): Shot => ({ pos: [VG.x + 3, 17, 40], look: [VG.x + 3, 6, 6], fov: 58, roll: 0.02 });
// ---- shot 17: the architect, model in hand (London, day) ----
/** the architect's little tower model: the SAME tower geometry scaled down, held at his raised hand */
export const MODEL = { p: [ARCH[0] + 0.36, 1.3, ARCH[2] + 0.12] as V3, s: 0.0055 };
/** model-space camera -> the equivalent camera on the real tower (identical image: this is the match cut) */
const toReal = (c: Cam): Cam => ({ pos: c.pos.map((v, i) => (v - MODEL.p[i]) / MODEL.s) as V3, look: c.look.map((v, i) => (v - MODEL.p[i]) / MODEL.s) as V3, fov: c.fov, roll: c.roll });
const S17a = (f: number) => dolly([ARCH[0] + 0.3, 1.2, ARCH[2] + 3.0], [ARCH[0] + 0.2, 1.1, ARCH[2]], pushK(f, 1900, 0.004), { fov: 46, roll: 0.02 });
const S17f = (_f: number): Shot => ({ pos: [MODEL.p[0], MODEL.p[1] + 0.28, MODEL.p[2] + 0.42], look: [MODEL.p[0], MODEL.p[1] + 0.28, MODEL.p[2] - 0.05], fov: 26, roll: 0 });
const S18x = (_f: number): Shot => ({ pos: [0, 51, 76], look: [0, 51, -14], fov: 26 }); // placeholder key (camAt(18) is composed below)

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a, orb: 16, cr: 0.1 }, { f: 34, cut: true, s: S1b, orb: 15, cr: 0.8 }, { f: 60, cut: true, s: S1c, orb: 20, cr: 0.15 }, { f: 79, cut: true, s: S1d, orb: -20, cr: 1.5 }],
  2: [{ f: 110, s: S2a, orb: 12, cr: 0.1 }, { f: 128, dur: 26, s: S2a2, cont: true, orb: 14, cr: 0.2 }, { f: 178, dur: 30, s: S2b, orb: 18, cr: 2.5 }, { f: 240, cut: true, s: S2c, orb: 25, cr: 5 }],
  3: [{ f: 280, s: S3a, orb: 20, cr: 0.2 }, { f: 330, dur: 20, s: S3b, orb: 12, cr: 0.15 }],
  4: [{ f: 362, s: S4a, orb: 18, cr: 0.15 }, { f: 425, cut: true, s: S4b, orb: -20, cr: 0.1 }, { f: 474, cut: true, s: S4c, orb: -22, cr: 0.5 },
    { f: 497, dur: 20, s: rolled(S4c, 0.07), cont: true, orb: -13.7, cr: 0.3 }],
  5: [{ f: 535, s: S5a, orb: 18, cr: 0.1 }, { f: 562, cut: true, s: S5b, orb: -18, cr: 0.4 }],
  6: [{ f: 630, s: S6a, orb: 20, cr: 0.05 }, { f: 650, cut: true, s: S6b, orb: 20, cr: 0.1 }, { f: 704, cut: true, s: S6c, orb: -20, cr: 0.2 }, { f: 738, dur: 14, s: S6d, orb: 15, cr: 0.15 }],
  7: [{ f: 766, s: S7a, orb: 10 }, { f: 775, dur: 24, s: S7b, orb: 18, cr: 1.5 }],
  8: [{ f: 835, s: S8a, orb: -20, cr: 6 }, { f: 865, dur: 30, s: S8b, orb: -15, cr: 4 }, { f: 905, cut: true, s: S8c, orb: 20, cr: 0.5 }, { f: 963, cut: true, s: S8d, orb: 16, cr: 2 }],
  9: [{ f: 1006, s: S9a, orb: 22, cr: 0.2, pv: [KID_X, 1.5, KID_WALL_Z + 4.8] }, { f: 1045, cut: true, s: S9b, orb: 12, cr: 0.15 }, { f: 1060, cut: true, s: S9c, orb: 12, cr: 0.1 }],
  10: [{ f: 1084, s: S10a, orb: 15, cr: 0.15 }, { f: 1101, dur: 40, s: S10b, orb: 20, cr: 2 }, { f: 1141, cut: true, s: S10c, cont: true, orb: 14, cr: 1 }],
  11: [{ f: 1190, s: S11a, orb: -46, cr: 16 }, { f: 1320, cut: true, s: S11b, orb: 20, cr: 0.35 }],
  12: [{ f: 1360, s: S12a, orb: 22, cr: 1.8 }],
  13: [{ f: 1426, s: S13a, orb: 22, cr: 0.2, pv: [-0.75, 1.3, -5.45] }, { f: 1456, cut: true, s: S13c, orb: 14, cr: 0.1 }, { f: 1490, cut: true, s: S13b, orb: -22, cr: 6 }],
  14: [{ f: 1558, s: S14a, orb: 20, cr: 0.1 }, { f: 1573, cut: true, s: S14c, orb: 10, cr: 0.05 }, { f: 1590, cut: true, s: S14d, orb: -12, cr: 0.1 }, { f: 1608, cut: true, s: S14b, orb: -18, cr: 0.1 }, { f: 1638, cut: true, s: S14e, orb: 10, cr: 0.05 }],
  15: [{ f: 1660, s: S15a, orb: 12, cr: 1 }, { f: 1698, dur: 14, s: S15b, orb: -6, cr: 0.5 }, { f: 1722, dur: 14, s: S15g, orb: 6 }, { f: 1745, cut: true, s: S15c, orb: 18, cr: 0.1 }, { f: 1766, cut: true, s: S15d, orb: -14, cr: 0.1 },
    { f: 1783, cut: true, s: S15f, orb: 10 }, { f: 1796, cut: true, s: S15e, orb: -12, cr: 2 }],
  16: [{ f: 1815, s: S16a, orb: 14, cr: 0.2 }, { f: 1838, cut: true, s: S16b, orb: -8, cr: 0.1 }, { f: 1853, dur: 14, s: S16c, orb: 6, cr: 0.5 }, { f: 1878, dur: 12, s: S16m }, { f: 1888, dur: 12, s: S16d }],
  17: [{ f: 1900, s: S17a, orb: -10, cr: 0.05 }, { f: 1938, dur: 8, s: S17f }],
  18: [{ f: 1946, s: S18x }],
};

// impact kicks: image offset flips sign every frame, decays in 7 f
export const KICKS: [number, number][] = [[60, 1.0], [145, 0.6], [456, 0.9], [650, 0.7], [1171, 1.0], [1494, 1.3], [1517, 1.4], [1539, 1.6], [1796, 1.7], [1871, 1.4]];
export const kickAt = (f: number) => {
  let a = 0;
  for (const [f0, g] of KICKS) {
    const n = f - f0;
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
/** speed ramp into every kick: the lens pushes in with ease-in over 6 f, snaps in on the kick, eases back out over 10 f */
export const rampAt = (f: number) => {
  let p = 0;
  for (const [k] of KICKS) {
    const n = f - k;
    if (n >= -6 && n < 0) p = Math.max(p, 0.05 * ((n + 6) / 6) ** 2);
    else if (n >= 0 && n <= 10) p = Math.max(p, 0.075 * (1 - smooth(n / 10)));
  }
  return p;
};
// whip-pan landings: at the first frame of these cuts the view starts rotated (deg) and snaps onto the subject in 4 f
export const WHIPS: { f: number; yaw: number; pitch: number }[] = [
  { f: 240, yaw: 6, pitch: -15 }, { f: 535, yaw: 16, pitch: 0 }, { f: 905, yaw: -15, pitch: 2 }, { f: 1360, yaw: 14, pitch: -4 }, { f: 1745, yaw: -17, pitch: 0 }, { f: 1900, yaw: 17, pitch: -3 },
];
/** outgoing whips: in the 4 f before the cut the view already spins away (same direction as the incoming landing) */
export const WHIPS_OUT: { f: number; yaw: number; pitch: number }[] = [{ f: 1900, yaw: -17, pitch: 3 }];
export const WHIP_DUR = 4;
// dutch-roll accents on punch words (radians, + attack 3 f / release 14 f)
export const DUTCH: [number, number][] = [[341, 0.04], [515, -0.05], [607, 0.05], [743, -0.05], [1278, 0.04], [1394, -0.06], [1573, 0.06], [1756, -0.05], [1861, 0.05], [1936, -0.04]];
const bump = (f: number, f0: number, atk = 3, rel = 14) => (f < f0 ? 0 : f < f0 + atk ? smooth((f - f0) / atk) : 1 - smooth((f - f0 - atk) / rel));
const hn = (f: number, s: number) => 0.5 * Math.sin(f * 0.131 + s * 1.7) + 0.3 * Math.sin(f * 0.2897 + s * 4.1) + 0.2 * Math.sin(f * 0.5113 + s * 2.3);
/** rotate the look point about the camera: yaw (right) / pitch (up), degrees */
const aim = (c: Cam, yaw: number, pitch: number, dpos: V3 = [0, 0, 0]): Cam => {
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L = Math.hypot(...d) || 1, h = Math.hypot(d[0], d[2]) || 1;
  const r: V3 = [-d[2] / h, 0, d[0] / h]; // right
  const u: V3 = [(r[1] * d[2] - r[2] * d[1]) / L, (r[2] * d[0] - r[0] * d[2]) / L, (r[0] * d[1] - r[1] * d[0]) / L]; // up = right x forward
  const ty = Math.tan(yaw * DEG) * L, tp = Math.tan(pitch * DEG) * L;
  return { ...c, pos: [c.pos[0] + dpos[0], c.pos[1] + dpos[1], c.pos[2] + dpos[2]], look: [c.look[0] + r[0] * ty + u[0] * tp + dpos[0], c.look[1] + r[1] * ty + u[1] * tp + dpos[1], c.look[2] + r[2] * ty + u[2] * tp + dpos[2]] };
};
/** handheld: sum of 3 incommensurate sines per axis, 0.05-0.15 deg + a few cm, strong in CUs, ~0 in aerials */
const handheld = (c: Cam, id: number, f: number): Cam => {
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L = Math.hypot(...d) || 1;
  const k = (L < 9 ? 1 : L < 30 ? 0.65 : L < 70 ? 0.3 : 0.05) * (id >= 17 ? Math.min(1, L / 2.2) : 1);
  const s = id * 7.3, h = Math.hypot(d[0], d[2]) || 1, r: V3 = [-d[2] / h, 0, d[0] / h];
  const yaw = 0.14 * k * hn(f, s), pit = 0.12 * k * hn(f, s + 11), j = 0.035 * k;
  const o = aim(c, yaw, pit, [r[0] * j * hn(f, s + 21), j * 0.8 * hn(f, s + 31), r[2] * j * hn(f, s + 21)]);
  return { ...o, roll: o.roll + 0.0022 * k * hn(f, s + 41) };
};
/** shot 18: the real tower seen exactly as the model was (match cut at 1946), then a fast eased glide down the beam into the
 *  parked car's mirror. From LOOP_IN on it IS shot 1's opening move extrapolated backward, so 1979 -> 0 is one ordinary step. */
const camLoop = (id: number, f: number): Cam => {
  const L = camAt(1, f - LOOP);
  if (f >= LOOP_IN) return L;
  const B = toReal(camAt(17, f - 1)), u = clamp01((f - 1950) / (LOOP_IN - 1950)), g = glide(u), gy = glide(clamp01((u - 0.4) / 0.6));
  void id;
  return { pos: [lerp(B.pos[0], L.pos[0], g), lerp(B.pos[1], L.pos[1], gy), lerp(B.pos[2], L.pos[2], g)], look: [lerp(B.look[0], L.look[0], g), lerp(B.look[1], L.look[1], g), lerp(B.look[2], L.look[2], g)],
    fov: lerp(B.fov, L.fov, g), roll: lerp(B.roll, L.roll, g) };
};
export const camAt = (id: number, f: number): Cam => {
  if (id === 18) return camLoop(id, f);
  let c = run(CAMS[id], f, SHOTS[id - 1].b);
  const p = rampAt(f);
  if (p) c = { ...c, pos: [c.look[0] + (c.pos[0] - c.look[0]) * (1 - p), c.look[1] + (c.pos[1] - c.look[1]) * (1 - p), c.look[2] + (c.pos[2] - c.look[2]) * (1 - p)] };
  c = handheld(c, id, f);
  for (const w of WHIPS) {
    const t = (f - w.f) / WHIP_DUR;
    if (t >= 0 && t < 1) { const k = 1 - smooth(t); c = aim(c, w.yaw * k, w.pitch * k); c = { ...c, roll: c.roll + 0.035 * Math.sign(w.yaw || 1) * k }; }
  }
  for (const w of WHIPS_OUT) {
    const t = (f - (w.f - WHIP_DUR)) / WHIP_DUR;
    if (t >= 0 && t < 1) { const k = t * t; c = aim(c, w.yaw * k, w.pitch * k); c = { ...c, roll: c.roll + 0.035 * Math.sign(w.yaw) * k }; }
  }
  for (const [d0, a] of DUTCH) { const b = bump(f, d0); if (b) c = { ...c, roll: c.roll + a * b }; }
  const a = kickAt(f);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const at = (x: number, y: number, z: number) => () => [x, y, z] as V3;
export const DOF: Dof[] = [
  { f: 0, cInf: 15 }, // CU mirror
  { f: 34, cInf: 0 },
  { f: 60, cInf: 10 }, // MS car side
  { f: 79, cInf: 0 },
  { f: 110, cInf: 9, focus: at(10.5, 1.7, 5.6) }, // RACK 1: foreground lamp ...
  { f: 126, dur: 16, cInf: 10, focus: (f) => [CAR_X - 28 * (1 - easeOut(clamp01((f - 110) / 35))), 0.8, CAR_Z] }, // ... to the arriving car
  { f: 148, dur: 8, cInf: 10, focus: at(CAR_X - 0.9, 1.5, -1.0) }, // Martin steps out
  { f: 178, dur: 30, cInf: 0 },
  { f: 280, cInf: 10, focus: (f) => [martin3X(f), 1.5, -5.6] },
  { f: 362, cInf: 14 },
  { f: 425, cInf: 14 },
  { f: 474, cInf: 10 },
  { f: 535, cInf: 10 },
  { f: 562, cInf: 12 },
  { f: 630, cInf: 10, focus: at(8.8, 1.0, -1.6) }, // RACK 2: foreground bollard ...
  { f: 644, dur: 12, cInf: 12 }, // ... to the reporter
  { f: 650, cInf: 14 },
  { f: 704, cInf: 12 },
  { f: 767, cInf: 10 },
  { f: 787, dur: 24, cInf: 0 },
  { f: 905, cInf: 6 },
  { f: 963, cInf: 8 },
  { f: 1006, cInf: 12, focus: at(KID_X, 1.7, KID_WALL_Z + 4.8) },
  { f: 1045, cInf: 12 },
  { f: 1084, cInf: 10 },
  { f: 1101, dur: 40, cInf: 0 },
  { f: 1190, cInf: 0 },
  { f: 1320, cInf: 12 },
  { f: 1360, cInf: 9, focus: at(24.6, 1.6, 5.8) }, // RACK 3: foreground lamp ...
  { f: 1376, dur: 16, cInf: 10 }, // ... to the Londoners
  { f: 1426, cInf: 10 },
  { f: 1490, cInf: 0 },
  { f: 1558, cInf: 12 },
  { f: 1660, cInf: 0 },
  { f: 1745, cInf: 10 },
  { f: 1766, cInf: 14 },
  { f: 1783, cInf: 0 },
  { f: 1796, cInf: 0 },
  { f: 1815, cInf: 8 }, // sunbather surfaces
  { f: 1838, cInf: 10 }, // puzzled close-up
  { f: 1853, dur: 14, cInf: 0 },
  { f: 1871, dur: 20, cInf: 0 }, // crane up: everything sharp
  { f: 1900, cInf: 12 }, // architect
  { f: 1934, dur: 12, cInf: 0 }, // push into the model
  { f: 1946, cInf: 0 }, // match cut: real tower
  { f: 1950, dur: 16, cInf: 15 }, // rack into the mirror = shot 1's opening focus (loop)
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? smooth((f - d.f) / d.dur) : 1;
  let focus = d.focus;
  if (k < 1 && (d.focus || p.focus) && shotAt(d.f).id === shotAt(p.f).id) { // rack focus: the focus point glides between the two targets
    const id = shotAt(f).id;
    focus = (ff: number) => {
      const lk = camAt(id, ff).look, a = p.focus ? p.focus(ff) : lk, b = d.focus ? d.focus(ff) : lk;
      return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)] as V3;
    };
  }
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

// ---------------- foreground framing props ----------------
export type Fg = { a: number; b: number; kind: "lamp" | "bollard" | "bin" | "palm"; pos: V3; s?: number };
export const FOREGROUND: Fg[] = [
  { a: 110, b: 178, kind: "lamp", pos: [10.5, 0, 5.6], s: 4.6 },
  { a: 630, b: 704, kind: "bollard", pos: [8.8, 0, -1.6], s: 0.9 },
  { a: 1360, b: 1426, kind: "lamp", pos: [24.6, 0, 5.8], s: 4.6 },
];

/** concave + flared tower face: z of the glass at (x, y) for a tower of half-width hw (m), recess rec, overhang ov, height h, base z0 */
export const towerFaceZ = (x: number, y: number, hw = 25, rec = 5, ov = 8, h = 95, z0 = -9) =>
  z0 - rec * (1 - (x / hw) ** 2) + ov * Math.max(0, y / h) ** 1.5;

// ---------------- sound-worthy visual events (read by scripts/events.mjs -> out/events.json) ----------------
export type Ev = { f: number; kind: string; note: string; dur?: number; p?: V3; x?: number };
/** screen x (-1 left .. +1 right) of a world point at frame f, or undefined when it is behind the lens */
export const screenX = (f: number, p: V3): number | undefined => {
  const c = camAt(shotAt(f).id, f), d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const fw: V3 = [d[0] / L, d[1] / L, d[2] / L], r: V3 = [-d[2] / h, 0, d[0] / h], rel: V3 = [p[0] - c.pos[0], p[1] - c.pos[1], p[2] - c.pos[2]];
  const depth = rel[0] * fw[0] + rel[1] * fw[1] + rel[2] * fw[2];
  if (depth < 0.1) return undefined;
  return Math.max(-1.5, Math.min(1.5, (rel[0] * r[0] + rel[1] * r[1] + rel[2] * r[2]) / (depth * Math.tan((c.fov * Math.PI) / 360) * (1080 / 1920))));
};
const MARTIN3_STEPS = stepFrames(martin3Ph, 280, 312);
const repStepFrames = () => stepFrames(repPh, 630, 650);
const WORKER_X0 = VEGAS_X + 7.0;
export const storyEvents = (): Ev[] => {
  const E: Ev[] = [];
  const add = (f: number, kind: string, note: string, extra: Partial<Ev> = {}) => E.push({ f, kind, note, ...extra });
  for (const s of SHOTS) if (s.id > 1) add(s.a, "cut", `shot ${s.id} begins`);
  for (const [id, keys] of Object.entries(CAMS)) keys.forEach((k, i) => {
    if (i === 0) return;
    if (k.cut) { if (!SHOTS.some((s) => s.a === k.f)) add(k.f, "cut", `shot ${id} cut ${i + 1}`); }
    else if ((k.dur ?? 24) >= 20) add(k.f, k.f === 178 || k.f === 775 ? "fast_glide" : k.f === 1888 ? "crane_pull" : "glide", k.f === 1888 ? "camera pulls back and cranes up over the parasol rows" : `camera glide shot ${id}`, { dur: k.dur ?? 24 });
  });
  for (const w of WHIPS) add(w.f, "whip", `whip-pan landing (${w.yaw} deg yaw, ${w.pitch} deg pitch)`, { dur: WHIP_DUR });
  for (const [f, g] of KICKS) add(f, "kick", `impact kick, strength ${g}`);
  for (const [f] of KICKS) add(f - 6, "speed_ramp", "speed ramp starts into kick", { dur: 6 });
  add(FLASH_AT, "flash", "white flash after the hook", { dur: 4 });
  add(1660 - XFADE[15] / 2, "crossfade", "London to Las Vegas crossfade", { dur: XFADE[15] });
  add(1896, "whip", "outgoing whip: view spins away before the hard cut to London", { dur: 4 });
  // car, door, props
  add(110, "car_enter", "Jaguar glides in from -x and brakes", { p: [CAR_X - 28, 0.5, CAR_Z] });
  add(110, "engine_rev_start", "Jaguar engine revs up as it glides in (110-145, pitch falls as it brakes)", { dur: 35, p: [CAR_X - 28, 0.5, CAR_Z] });
  add(126, "brake", "car brakes: nose dips (eased)", { dur: 19, p: [CAR_X - 6, 0.3, CAR_Z] });
  add(145, "engine_rev_stop", "engine drops to idle as the car stops", { p: [CAR_X, 0.5, CAR_Z] });
  add(145, "car_rock", "car body rocks / settles on its springs", { dur: 30, p: [CAR_X, 0.3, CAR_Z] });
  add(145, "car_stop", "car stops at the kerb (small kick)", { p: [CAR_X, 0.5, CAR_Z] });
  add(150, "door_open", "driver door opens", { p: [CAR_X, 1, CAR_Z + 1] });
  add(187, "door_close", "door slams shut", { p: [CAR_X, 1, CAR_Z + 1] });
  add(150, "step_out", "Martin steps out of the car");
  add(172, "reaction", "Martin smiles");
  add(166, "cloth", "Martin adjusts tie", { dur: 26 });
  add(240, "crane_clank", "tower crane + exposed top (clank, creak)", { p: [-1, 103, -14] });
  add(240, "worker_wave", "worker waves from the tower");
  MARTIN3_STEPS.forEach((f) => add(f, "footstep", "Martin stroll step (shot 3)", { p: [martin3X(f), 0, -5.6] }));
  add(312, "sniff", "Martin stops and sniffs (settle)"); add(318, "sniff", "sniff 2"); add(325, "sniff", "sniff 3");
  add(312, "prop_appear", "smell lines appear"); add(341, "prop_disappear", "smell lines fade");
  add(339, "reaction", "Martin shock", { dur: 8 }); add(341, "sting", "comic sting on shock");
  add(300, "beam_start", "beam starts to glow", { dur: 40 });
  add(375, "melt_start", "wing mirror starts to droop", { dur: 45 });
  add(422, "drip", "drip falls from the mirror");
  add(430, "badge_slide", "badge starts sliding down the bonnet", { dur: 26 });
  add(456, "impact", "badge drops off the bonnet (kick)", { p: [CAR_X + 2.5, 0.3, CAR_Z] });
  for (const f of [462, 474, 485]) add(f, "badge_bounce", "badge bounces on the road", { p: [CAR_X + 3.0, 0.05, CAR_Z] });
  add(477, "panel_wave", "panels start to ripple (toffee)", { dur: 38 });
  add(498, "reaction", "Martin pained, roll accent");
  add(546, "shop_bell", "barber shop door bell", { p: [SHOP.x, 2, SHOP.z] });
  add(562, "scorch_start", "carpet scorch spreads", { dur: 45, p: [SHOP.x, 0, SHOP.z - 0.6] });
  add(560, "turn", "barber and customer turn"); add(600, "reaction", "barber and customer shock", { dur: 8 });
  add(598, "prop_appear", "flame puff appears"); add(604, "flame_puff", "small fwoomp flame puff", { p: [SHOP.x, 0.5, SHOP.z - 0.7] }); add(612, "prop_disappear", "flame puff gone");
  repStepFrames().forEach((f) => add(f, "footstep", "reporter step (shot 6)", { p: [repX(f), 0, -5.4] }));
  add(630, "prop_appear", "reporter's frying pan enters in hand");
  add(650, "egg_crack", "egg cracks into the pan", { p: [10.6, 1.0, -5.2] }); add(650, "prop_appear", "egg shell burst fx"); add(664, "prop_disappear", "shell fx gone");
  add(677, "pan_clank", "pan lifted / clank");
  add(704, "pan_set_down", "pan set down on the glowing pavement", { p: [PAN[0], 0.1, PAN[2]] }); add(704, "prop_appear", "egg card pops in on the pan (6 f)");
  add(741, "egg_fry", "egg fries, sizzle bubbles start", { dur: 25, p: [PAN[0], 0.1, PAN[2]] });
  add(743, "reaction", "reporter thumbs-up hop");
  add(767, "reaction", "Martin and reporter look up, puzzled");
  add(787, "whoosh_up", "camera follows the beam up the tower", { dur: 24 });
  add(842, "reveal", "aerial reveal of the concave plan");
  add(936, "sparkle", "sun glint on the giant spoon", { dur: 14, p: [-33.5, 9.2, -4.2] });
  add(982, "glint", "glint on the glass facade", { dur: 14, p: [-3, 27, -10] });
  add(963, "streak", "travelling glint streak across the glass", { dur: 43 });
  add(1022, "reaction", "kid leans with the mirror"); add(1045, "ping", "light spot lands on the wall", { p: [KID_X + 0.8, 3.2, KID_WALL_Z] });
  add(1052, "sparkle", "mirror glint in the kid's hand", { dur: 20, p: [KID_X + 0.5, 1.9, KID_WALL_Z + 4.6] });
  add(1101, "murmur", "crowd of mirror holders revealed (pull back)", { dur: 40 });
  add(1141, "beams_snap", "all mirror beams snap onto the parking spot", { dur: 10 });
  add(1160, "spot_hot", "tiny car in the spot glows hot", { p: [SPOT[0], 0.5, SPOT[2]] });
  add(1171, "impact", "hot spot hit (kick)");
  add(1232, "timelapse", "sun swing time-lapse, strip slides", { dur: 38 });
  add(1278, "squeeze", "shafts squeeze tighter, strip brightens", { dur: 22 });
  add(1329, "sizzle_peak", "burning strip peak");
  add(1374, "reaction", "Londoners laugh and bounce");
  add(1388, "flash_click", "phone camera flash 1", { dur: 6, p: [13.5, 1.8, CROWD_Z] });
  add(1398, "flash_click", "phone camera flash 2", { dur: 6, p: [14.9, 1.8, CROWD_Z] });
  add(1447, "cash_handover", "developer hands Martin the cash stack (cha-ching)"); add(1447, "reaction", "Martin relief");
  add(1470, "melt_undo", "car repaired", { dur: 25 });
  [1494, 1517, 1539].forEach((f, i) => { add(f, "louvre_slam", `sunshade band ${i + 1} slams into place`, { p: [0, 46 + i * 12, -14] }); add(f, "dust_puff", `dust puffs from band ${i + 1}`); });
  add(1539, "beam_fade", "beam fades, street cools", { dur: 26 });
  add(1573, "twist_sting", "twist sting, roll accent");
  add(1608, "reaction", "architect grins, model raised"); add(1630, "reaction", "architect nervous gulp");
  add(1676, "reveal", "Vegas wide, palms and pool");
  add(1745, "reaction", "sunbather on lounger");
  add(1756, "hair_smoke", "hair starts to smoke and frizz", { dur: 22, p: [VEGAS_X + 4.1, 1.35, 5.4] });
  add(1766, "reaction", "sunbather shock, shivers");
  add(1778, "anticipation", "sunbather crouches", { dur: 5 });
  add(1783, "jump", "sunbather leaps (swoosh)", { dur: 13, p: [VEGAS_X + 4.1, 1, 5.4] });
  add(1794, "splash_small", "feet hit the water", { p: [VEGAS_X + 3.6, 0.2, 11] });
  add(1796, "splash", "big cannonball splash (loudest SFX, kick)", { p: [VEGAS_X + 3.6, 1, 11] });
  // ---- shot 16: he bursts out, the hotel's answer is bigger umbrellas ----
  const PBP: V3 = [VEGAS_X + 3.6, 0.8, 11];
  add(1815, "water_burst", "sunbather bursts up out of the pool: water spout", { dur: 16, p: PBP });
  add(1828, "spit", "he spits out a mouthful of water", { dur: 9, p: PBP });
  add(1841, "reaction", "puzzled shrug, question mark pops up", { dur: 20, p: PBP });
  add(1858, "cord_yank", "hotel worker yanks the parasol cord", { dur: 5, p: [WORKER_X0, 2, 15] });
  add(1861, "parasol_snap", "giant striped parasol snaps open over the pool (eased overshoot)", { dur: 10, p: [HERO_PARA.x, HERO_PARA.y + 1, HERO_PARA.z] });
  add(1871, "parasol_slam", "parasol fully open: thwump (kick on 'umbrellas')", { p: [HERO_PARA.x, HERO_PARA.y + 1, HERO_PARA.z] });
  add(1871, "dust_puff", "air puff from the snapping canopy", { p: [HERO_PARA.x, HERO_PARA.y, HERO_PARA.z] });
  for (const q of PARAS) if (q !== HERO_PARA) add(q.t0, "parasol_pop", "another giant parasol pops open in the ripple", { dur: q.dur, p: [q.x, q.y + 1, q.z] });
  add(1878, "crane_pull", "camera pulls back, then cranes up over the parasol rows", { dur: 22 });
  add(1871, "hair_smoke_stop", "his hair stops smoking in the shade");
  add(1874, "reaction", "sunbather relieved thumbs-up in the shade", { p: PBP });
  add(1887, "parasol_smoke", "the top of one giant parasol starts smoking", { dur: 30, p: [HOT_PARA.x, HOT_PARA.y + 3, HOT_PARA.z] });
  // ---- shots 17 / 18: the architect, the match cut and the loop ----
  add(1900, "reaction", "architect grins into the lens, model in hand");
  add(1926, "sparkle", "the model's curved face glints on 'later'", { dur: 10, p: [MODEL.p[0], MODEL.p[1] + 0.3, MODEL.p[2]] });
  add(1938, "push_in", "push-in onto the model", { dur: 8 });
  add(1934, "sly_look", "architect's sly look to camera");
  add(1946, "match_cut", "MATCH CUT: model's curved face -> the real tower face (same framing)");
  add(1950, "glide_down", "fast eased glide down the beam into the parked car's wing mirror", { dur: 16 });
  add(1950, "riser_whoosh", "whoosh: dive down the beam", { dur: 16 });
  add(LOOP_IN, "loop_blend", "camera now IS shot 1's opening move, extrapolated backward (velocity-continuous)");
  add(LOOP, "loop_point", "last frame flows seamlessly into frame 0 (66.0 s)");
  return E;
};
