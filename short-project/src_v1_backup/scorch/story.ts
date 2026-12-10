// "The Building That Cooked Breakfast": 60.5 s timeline. Everything is a PURE function of (shot id, frame).
// Frames are tied to the voice (voice/words.json); see PLAN.md. Camera grammar from the bridge template:
// cuts on big jumps, smootherstep glides 18-40 f, every hold creeps, 0.6 %/f punches on key words, 4-5 deg rolls,
// 7-frame flip kicks on impacts.
export const FPS = 30;
export const TOTAL = 1815;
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
  { id: 15, a: 1660, b: TOTAL, light: "golden", place: "vegas" },
];
/** crossfades (frames) at place changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 15: 8 };
export const FLASH_AT = 110;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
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
/** Martin strolling back along the pavement (shot 3), heading -x */
export const martin3X = (f: number) => (f < 312 ? 14.5 - (1.6 * (f - 280)) / 32 : 12.9);
export const envAt = (id: number, f: number): Env => {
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
    case 15: e.beam = 1; break;
  }
  return e;
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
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
const S6c = (f: number) => dolly([PAN[0] + 0.6, 1.25, PAN[2] + 1.9], [PAN[0] + 0.05, 0.3, PAN[2] - 0.1], pushK(f, 704, 0.0025), { fov: 44, roll: 0.03 });
const S6d = (f: number) => dolly([PAN[0] + 0.9, 1.5, PAN[2] + 2.3], [PAN[0] + 0.1, 0.75, PAN[2] - 0.2], pushK(f, 740, 0.002), { fov: 46, roll: 0.03 });
// ---- shot 7 ----
const S7a = (f: number) => dolly([9.7, 1.6, -0.8], [9.7, 1.45, -5.3], pushK(f, 766, 0.0025), { fov: 48 });
const S7b = (f: number) => dolly([9.6, 2.8, 0.6], [1, 58, -13], pushK(f, 787, 0.0018, 0.005, 30), { fov: 54, roll: -0.07 });
// ---- shot 8: concave plan, spoon, glass ----
const S8a = (f: number) => dolly([-2, 150, 62], [0, 36, -18], pushK(f, 835, 0.0015), { fov: 42 });
const S8b = (f: number) => dolly([-62, 128, 36], [0, 40, -14], pushK(f, 880, 0.0015), { fov: 42, roll: 0 });
const S8c = (f: number) => dolly([-23, 2.0, 6.8], [-33.5, 7.0, -6.2], pushK(f, 905, 0.0025), { fov: 48, roll: 0.02 });
const S8d = (f: number) => dolly([9, 18, 6.6], [-1, 26, -12], pushK(f, 963, 0.002), { fov: 36, roll: -0.02 });
// ---- shot 9: kid and the wall ----
const S9a = (f: number) => dolly([KID_X + 0.9, 1.5, KID_WALL_Z + 8.9], [KID_X + 0.3, 2.3, KID_WALL_Z + 2.0], pushK(f, 1006, 0.002), { fov: 45, roll: -0.02 });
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
const S12a = (f: number) => dolly([14.3, 0.7, 1.2], [14.1, 4.0, -6], pushK(f, 1360, 0.0022, 0.006, 35), { fov: 70, roll: 0.07 });
// ---- shot 13: money, sunshades ----
const S13a = (f: number) => dolly([-0.8, 1.5, -0.6], [-0.8, 1.35, -5.3], pushK(f, 1426, 0.002), { fov: 54, roll: 0 });
const S13b = (f: number) => zoom([24, 30, 6.6], [0, 54, -14], 50, pushK(f, 1490, 0.0016));
// ---- shot 14: architect ----
export const ARCH: V3 = [-3.6, 0, -5.9];
const S14a = (f: number) => dolly([ARCH[0] + 0.4, 1.55, 0.0], [ARCH[0], 1.4, ARCH[2]], pushK(f, 1559, 0.003, 0.0, 35), { fov: 42 });
const S14b = (f: number) => dolly([ARCH[0] + 0.3, 1.5, -0.6], [ARCH[0], 1.45, ARCH[2]], pushK(f, 1608, 0.002, 0.006, 30), { fov: 36, roll: -0.04 });
// ---- shot 15: Las Vegas ----
const S15a = (f: number) => dolly([VG.x + 6, 2.6, 30], [VG.x, 16, -30], pushK(f, 1660, 0.0016), { fov: 62, roll: 0 });
const S15b = (f: number): Shot => { const u = glide((f - 1690) / 52); return { pos: [VG.x + 6, 2.6 + 38 * u, 30 + 10 * u], look: [VG.x, 16 + 14 * u, -30], fov: 62 - 4 * u, roll: 0.02 * u }; };
const S15c = (f: number) => dolly([VG.x + 5.4, 1.35, 9.8], [VG.x + 4.1, 1.15, 5.4], pushK(f, 1745, 0.0022), { fov: 40, roll: -0.02 });
const S15d = (f: number) => dolly([VG.x + 4.7, 1.3, 8.0], [VG.x + 4.1, 1.3, 5.4], pushK(f, 1766, 0.003, 0.006, 20), { fov: 32, roll: 0.05 });
const S15f = (f: number) => dolly([VG.x + 21, 2.2, 8.4], [VG.x + 3, 1.6, 8.4], pushK(f, 1783, 0.0015), { fov: 50, roll: -0.02 });
const S15e = (f: number) => dolly([VG.x + 3.6, 2.4, 27], [VG.x + 3.6, 6, 8], pushK(f, 1796, 0.0012), { fov: 62, roll: -0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 34, cut: true, s: S1b }, { f: 60, cut: true, s: S1c }, { f: 79, cut: true, s: S1d }],
  2: [{ f: 110, s: S2a }, { f: 128, dur: 26, s: S2a2 }, { f: 178, dur: 30, s: S2b }, { f: 240, cut: true, s: S2c }],
  3: [{ f: 280, s: S3a }, { f: 330, dur: 20, s: S3b }],
  4: [{ f: 362, s: S4a }, { f: 425, cut: true, s: S4b }, { f: 474, cut: true, s: S4c }, { f: 497, dur: 20, s: rolled(S4c, 0.07) }],
  5: [{ f: 535, s: S5a }, { f: 562, cut: true, s: S5b }],
  6: [{ f: 630, s: S6a }, { f: 650, cut: true, s: S6b }, { f: 704, cut: true, s: S6c }, { f: 738, dur: 22, s: S6d }],
  7: [{ f: 766, s: S7a }, { f: 775, dur: 24, s: S7b }],
  8: [{ f: 835, s: S8a }, { f: 865, dur: 30, s: S8b }, { f: 905, cut: true, s: S8c }, { f: 963, cut: true, s: S8d }],
  9: [{ f: 1006, s: S9a }, { f: 1045, cut: true, s: S9b }, { f: 1060, cut: true, s: S9c }],
  10: [{ f: 1084, s: S10a }, { f: 1101, dur: 40, s: S10b }, { f: 1141, cut: true, s: S10c }],
  11: [{ f: 1190, s: S11a }, { f: 1320, cut: true, s: S11b }],
  12: [{ f: 1360, s: S12a }],
  13: [{ f: 1426, s: S13a }, { f: 1490, cut: true, s: S13b }],
  14: [{ f: 1558, s: S14a }, { f: 1608, cut: true, s: S14b }],
  15: [{ f: 1660, s: S15a }, { f: 1690, s: S15b }, { f: 1745, cut: true, s: S15c }, { f: 1766, cut: true, s: S15d }, { f: 1783, cut: true, s: S15f }, { f: 1796, cut: true, s: S15e }],
};

// impact kicks: image offset flips sign every frame, decays in 7 f
export const KICKS: [number, number][] = [[60, 1.0], [145, 0.6], [456, 0.9], [650, 0.7], [1171, 1.0], [1494, 1.3], [1517, 1.4], [1539, 1.6], [1796, 1.7]];
export const kickAt = (f: number) => {
  let a = 0;
  for (const [f0, g] of KICKS) {
    const n = f - f0;
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f);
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
  { f: 110, cInf: 0 },
  { f: 148, dur: 8, cInf: 10, focus: at(CAR_X - 0.9, 1.5, -1.0) }, // Martin steps out
  { f: 178, dur: 30, cInf: 0 },
  { f: 280, cInf: 10, focus: (f) => [martin3X(f), 1.5, -5.6] },
  { f: 362, cInf: 14 },
  { f: 425, cInf: 14 },
  { f: 474, cInf: 10 },
  { f: 535, cInf: 10 },
  { f: 562, cInf: 12 },
  { f: 630, cInf: 10 },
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
  { f: 1360, cInf: 0 },
  { f: 1426, cInf: 10 },
  { f: 1490, cInf: 0 },
  { f: 1558, cInf: 12 },
  { f: 1660, cInf: 0 },
  { f: 1745, cInf: 10 },
  { f: 1766, cInf: 14 },
  { f: 1783, cInf: 0 },
  { f: 1796, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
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
