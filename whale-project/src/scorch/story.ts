// "The Day It Rained Whale": 1900-frame timeline (63.33 s). Everything is a PURE function of (shot id, frame).
// Frames are tied to the voice (voice/words.json, frame = round(s * 30)); see PLAN.md. Camera grammar from UPGRADE.md: no locked shots,
// handheld noise, arcs / orbits, speed ramps into kicks, whip pans, dutch accents, smootherstep glides, rack focus.
// LOOP: shot 17 whips from the dealership mascot to the beach and lands on shot 1's opening move (camAt(1, f - 1900)).
import { sandY } from "./props/state";
import { chunkPos, CHUNKS } from "./props/blast";
import { gullAt, featherAt, whaleAt, truckAt } from "./props/state";

export const FPS = 30;
export const TOTAL = 1900;
export const LOOP = 1900;
export const D0 = 0; // flat ground level (build.ts imports this)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smoother = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
export const glide = smoother;

// ---------------- world anchors (see WORLD_API.md) ----------------
export const WOODS_X = 3000, DEAL_X = 4000, PARK_X = 5000;
const SEA = -0.22;
/** terrain height under a point (camera y values below are metres ABOVE this) */
const gy = (x: number, z: number) => (Math.abs(x) > 1500 ? 0 : z < -4 ? SEA : sandY(x, z));
const G = (x: number, y: number, z: number): V3 => [x, y + gy(x, z), z];
const HEAD: V3 = [5.6, 2.4, 0.2], PLUNGER: V3 = G(-10, 1.0, 70.2), TVC: V3 = G(20, 2.3, 55), CRATES: V3 = [-2.4, 1.4, 3.1];

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: "beach" | "woods" | "dealer" | "park" | "lot" };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 100, light: "day", place: "beach" }, { id: 2, a: 100, b: 245, light: "day", place: "beach" }, { id: 3, a: 245, b: 300, light: "day", place: "beach" },
  { id: 4, a: 300, b: 395, light: "day", place: "beach" }, { id: 5, a: 395, b: 520, light: "day", place: "beach" }, { id: 6, a: 520, b: 660, light: "day", place: "beach" },
  { id: 7, a: 660, b: 830, light: "day", place: "beach" }, { id: 8, a: 830, b: 1000, light: "day", place: "beach" }, { id: 9, a: 1000, b: 1100, light: "day", place: "beach" },
  { id: 10, a: 1100, b: 1245, light: "day", place: "beach" }, { id: 11, a: 1245, b: 1280, light: "day", place: "beach" }, { id: 12, a: 1280, b: 1375, light: "day", place: "beach" },
  { id: 13, a: 1375, b: 1440, light: "day", place: "beach" }, { id: 14, a: 1440, b: 1495, light: "day", place: "beach" }, { id: 15, a: 1495, b: 1625, light: "golden", place: "park" },
  { id: 16, a: 1625, b: 1850, light: "day", place: "lot" }, { id: 17, a: 1850, b: 1900, light: "day", place: "beach" },
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 1000;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** frame where shot 17 jumps from the dealership to the beach (inside the whip) */
export const LOOP_CUT = 1857;
/** the world state a shot renders from. Shot 17 on the beach IS shot 1 time-shifted by -1900 (so frame 1899 is the frame before frame 0). */
export const eff = (id: number, f: number): [number, number] => (id === 17 && f >= LOOP_CUT ? [17, f - LOOP] : [id, f]);
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- story state (the whale film has no per-shot environment; Short.tsx only needs a `beam` intensity) ----------------
export type Env = { beam: number };
export const envAt = (_id: number, _f: number): Env => ({ beam: 0 });

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = { p: V3; l: V3; fov?: number; roll?: number };
type Ease = "lin" | "soft" | "s" | "out" | "in";
/** a camera key: path from a to b over [f, next key f) with an ease; orb = orbit degrees about the look point (or piv) over the span;
 *  cut = hard cut (default) or glide (dur frames) from the previous key's pose; fn = procedural camera (tracking shots) */
type Key = { f: number; a: Shot; b?: Shot; ease?: Ease; orb?: number; piv?: V3; dur?: number; glide?: boolean; fn?: (f: number) => Shot; len?: number };
const S = (p: V3, l: V3, fov = 40, roll = 0): Shot => ({ p, l, fov, roll });
const K = (f: number, a: Shot, b?: Shot, o: Partial<Key> = {}): Key => ({ f, a, b, ...o });
const DEG = Math.PI / 180;
const eased = (e: Ease, u: number) => {
  switch (e) {
    case "lin": return Math.min(1, u);
    case "soft": { const c = clamp01(u); return 0.7 * c + 0.3 * smooth(c); }
    case "s": return smoother(u);
    case "out": return easeOut(u);
    case "in": { const c = clamp01(u); return c * c * (2 - c); }
  }
};
const mixShot = (a: Shot, b: Shot, k: number): Required<Shot> => ({
  p: a.p.map((v, i) => v + (b.p[i] - v) * k) as V3, l: a.l.map((v, i) => v + (b.l[i] - v) * k) as V3,
  fov: (a.fov ?? 40) + ((b.fov ?? 40) - (a.fov ?? 40)) * k, roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * k,
});
const orbit = (c: Required<Shot>, deg: number, piv?: V3): Required<Shot> => {
  if (!deg) return c;
  const a = deg * DEG, ca = Math.cos(a), sa = Math.sin(a), p = piv ?? c.l;
  const rot = (q: V3): V3 => { const dx = q[0] - p[0], dz = q[2] - p[2]; return [p[0] + dx * ca + dz * sa, q[1], p[2] + dz * ca - dx * sa]; };
  return { ...c, p: rot(c.p), l: piv ? rot(c.l) : c.l };
};
const evalKey = (keys: Key[], i: number, f: number, end: number): Required<Shot> => {
  const k = keys[i];
  if (k.fn) return { fov: 40, roll: 0, ...k.fn(f) };
  const span = k.len ?? Math.max(1, (keys[i + 1]?.f ?? end) - k.f), u = (f - k.f) / span, e = eased(k.ease ?? "soft", u);
  const m = k.b ? mixShot(k.a, k.b, e) : mixShot(k.a, k.a, 0);
  return orbit(m, (k.orb ?? 0) * e, k.piv);
};
const runKeys = (keys: Key[], f: number, end: number): Required<Shot> => {
  let cur = evalKey(keys, 0, f, end);
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    const n = evalKey(keys, i, f, end);
    cur = k.glide ? mixShot(cur, n, smoother((f - k.f) / (k.dur ?? 24))) : n;
  }
  return cur;
};
const toCam = (s: Required<Shot>): Cam => ({ pos: s.p, look: s.l, fov: s.fov, roll: s.roll });

// ---------------- the shot list ----------------
// beach / sea helpers
const FEATHER = (f: number) => featherAt(f)?.pos ?? [-2, 12, 10];
const flockAt = (f: number): V3 => {
  let x = 0, y = 0, z = 0, n = 0;
  for (let i = 0; i < 16; i++) { const g = gullAt(i, f); if (g.vis) { x += g.pos[0]; y += g.pos[1]; z += g.pos[2]; n++; } }
  return n ? [x / n, y / n, z / n] : [0, 60, -250];
};
const WORKER_X = (f: number) => lerp(-6.5, 6.5, smooth((f - 176) / 42));
const HEROCH = (f: number) => chunkPos(0, f);
const CARCH = (f: number): V3 => {
  const t = clamp01((f - 1640) / 42), c: V3 = [lerp(-2.2, 0.2, easeOut(t) * 0.6 + t * 0.4), lerp(46, 1.6, t * t), lerp(233, 245.2, easeOut(t) * 0.6 + t * 0.4)];
  return c;
};
const NEWCAR: V3 = [0, 1.15, 245];

export const CAMS: Record<number, Key[]> = {
  // S1 hook: low 3/4 view of the whale + crates, slow push + orbit (constant velocity: shot 17 lands on its extrapolation); 77 snap on the crates
  1: [
    K(0, S(G(7.0, 0.45, 8.2), G(1.2, 1.9, 1.4), 66), S(G(5.3, 0.45, 6.8), G(0.8, 1.9, 1.2), 60), { ease: "lin", orb: 8, len: 77, piv: [0, 1.2, 1.5] }),
    K(77, S(G(4.8, 1.2, 8.4), G(-2.4, 1.5, 3.1), 47), S(G(3.0, 1.1, 6.6), G(-2.4, 1.5, 3.1), 37), { ease: "soft", orb: -10 }),
  ],
  // S2 crane-down over the coast; whale rides the surf up the sand; head orbit; lateral dolly with the worker; thump
  2: [
    K(100, S([22, 24, -32], [0, 0, -8], 54), S(G(12, 2.0, -17), G(1, 1.6, -5), 46), { ease: "s", len: 54 }),
    K(154, S(G(15.5, 1.4, -6.5), HEAD, 44), S(G(12.5, 1.5, -4.2), HEAD, 40), { ease: "soft", orb: -55, piv: [5.6, 0, 0] }),
    K(178, S(G(0, 1.3, 11), [0, 1.6, 4.1], 46), undefined, { fn: (f) => { const x = WORKER_X(f); return S(G(x - 0.8, 1.35, 10.6), [x + 0.6, 1.7, 3.2], 48); } }),
    K(213, S(G(3.4, 0.4, 8.6), G(0.5, 1.5, 0.5), 50), S(G(2.6, 0.5, 7.4), G(0.4, 1.4, 0.5), 46), { ease: "soft" }),
  ],
  // S3 reverse wide from the surf line: whale in the foreground, Florence behind
  3: [K(245, S(G(5, 1.5, -14), G(-5, 3.4, 30), 58), S(G(2, 1.7, -13), G(-6, 3.4, 32), 54), { ease: "soft", orb: -8, piv: [0, 0, -4] })],
  // S4 stink: head CU -> noses -> trucks roll in
  4: [
    K(300, S(G(16, 2.8, -6.5), [5.2, 2.2, 0.2], 42), S(G(13, 2.5, -4.8), [5.2, 2.3, 0.2], 36), { ease: "soft", orb: 12 }),
    K(326, S(G(14, 1.5, 12.5), [8.7, 1.5, 5.4], 40), S(G(12, 1.5, 10.6), [8.7, 1.5, 5.4], 33), { ease: "soft", orb: -10 }),
    K(362, S(G(-34, 1.3, 6.5), [-24, 1.6, 17], 44), undefined, { fn: (f) => { const t = truckAt(0, f), k = smooth((f - 380) / 16); return S(G(-34, 1.3, 6.5), [lerp(t.x, -23, k), 1.7, lerp(t.z, 17.5, k)], lerp(30, 40, k)); } }),
  ],
  // S5 Thornton: pickup -> hero low angle -> whip punch-in face -> whip to the woods (boss)
  5: [
    K(395, S(G(-4, 0.6, 30), G(-12, 1.1, 27), 42), S(G(-6, 0.75, 28.5), G(-12, 1.1, 27), 36), { ease: "soft" }),
    K(415, S(G(-5.6, 0.35, 20.5), G(-9.6, 1.4, 23.8), 42), S(G(-7.2, 0.9, 21.2), G(-9.6, 1.5, 23.8), 36), { ease: "soft", orb: -28, piv: [-9.6, 0, 23.8] }),
    K(460, S(G(-9.9, 1.62, 20.9), G(-9.6, 1.58, 23.8), 24, 0.12), S(G(-9.7, 1.62, 21.9), G(-9.6, 1.58, 23.8), 19, 0.07), { ease: "soft" }),
    K(480, S(G(WOODS_X - 3.2, 2.3, -5.8), G(WOODS_X + 0.4, 1.5, 1.2), 42), S(G(WOODS_X - 1.2, 2.1, -4.4), G(WOODS_X + 0.4, 1.6, 1.2), 34), { ease: "soft", orb: -26, piv: [WOODS_X + 0.4, 0, 1.2] }),
  ],
  // S6 the plan: Thornton at the chalkboard -> chalk CU (doodles draw on) -> gulls on the driftwood
  6: [
    K(520, S(G(-7.5, 1.5, 49), G(-13.8, 1.6, 39.6), 46), S(G(-9.5, 1.6, 47), G(-13.8, 1.7, 39.6), 40), { ease: "soft", orb: 10 }),
    K(550, S(G(-11.5, 1.9, 46.2), G(-15, 2.0, 40), 34), S(G(-12.6, 1.9, 44.2), G(-15, 2.0, 40), 27), { ease: "soft", orb: -9 }),
    K(606, S(G(-3.0, 2.4, 2.0), G(-8.8, 1.2, 7.6), 42), S(G(-4.4, 2.2, 3.2), G(-8.8, 1.25, 7.6), 36), { ease: "soft", orb: 14 }),
  ],
  // S7 veteran: head shake -> whip to the crate pile (crane up) -> sticks -> two-shot back-turn -> facepalm
  7: [
    K(660, S(G(-4.6, 3.3, 54.6), G(-2, 1.7, 61.5), 30), S(G(-3.6, 3.1, 53.4), G(-2, 1.7, 61.5), 25), { ease: "soft", orb: 12 }),
    K(740, S(G(5.2, 0.5, 10), CRATES, 54), S(G(2.2, 5.2, 9), [-2.4, 2.0, 3.1], 50), { ease: "s", orb: -20, len: 32 }),
    K(770, S(G(-3.6, 3.5, 54), G(-2, 1.75, 61.5), 31), S(G(-2.8, 3.3, 52.6), G(-2, 1.75, 61.5), 25), { ease: "soft", orb: -8 }),
    K(808, S(G(0.6, 1.5, 18), G(-3.6, 1.5, 9.5), 44), S(G(-0.4, 1.5, 17), G(-3.6, 1.5, 9.5), 38), { ease: "soft", orb: 8, piv: [-3.6, 0, 9.5] }),
    
  ],
  // S8 TV crew, crowd steps back, countdown 941 / 963 / 982
  8: [
    K(830, S(G(28, 1.3, 38), G(20.5, 2.0, 55), 46), S(G(25, 1.5, 42), G(20.5, 2.0, 55), 40), { ease: "soft", orb: 8 }),
    K(847, S(G(16.6, 1.8, 50.6), TVC, 34), S(G(17.6, 2.0, 51.6), TVC, 28), { ease: "soft", orb: -12, piv: [20, 0, 55] }),
    K(866, S(G(18.6, 1.55, 48.4), G(22.6, 1.8, 54.3), 33), S(G(19.6, 1.6, 49.4), G(22.6, 1.8, 54.3), 28), { ease: "soft", orb: 10 }),
    K(897, S(G(3, 2.0, 57), G(2, 2.2, 70), 58), S(G(3, 2.4, 54), G(2, 2.2, 70), 60), { ease: "s", orb: 8, piv: [2, 0, 66] }),
    K(941, S(G(-7.0, 1.0, 66.6), PLUNGER, 36, 0.03), S(G(-8.4, 1.0, 68), PLUNGER, 28, 0.04), { ease: "in" }),
    K(963, S(G(13, 3.0, -6.2), [5.6, 3.3, 0.2], 36, 0.06), S(G(10.6, 3.2, -4.4), [5.6, 3.4, 0.2], 27, 0.09), { ease: "in" }),
    K(982, S(G(-8.4, 1.4, 67.6), G(-10, 1.2, 70.3), 24, 0.1), S(G(-9.3, 1.3, 68.9), G(-10, 1.15, 70.25), 15, 0.14), { ease: "in" }),
  ],
  // S9 BOOM from the TV-crew position, then tilt/crane up the column
  9: [
    K(1000, S(G(24, 3.0, 62), [0, 1, 0], 38), S(G(24, 3.0, 62), [0, 5, 0], 40), { ease: "out", len: 22 }),
    K(1021, S(G(24, 3.0, 62), [0, 5, 0], 40), S(G(24, 2.0, 62), [0, 48, 0], 66), { ease: "s", len: 64 }),
    K(1085, S(G(24, 2.0, 62), [0, 48, 0], 66), S(G(24, 2.0, 62), [0, 56, -4], 70), { ease: "soft" }),
  ],
  // S10 raining blubber: crowd POV -> umbrella lady -> splats -> tracking the big chunk inland -> parking lot slam
  10: [
    K(1100, S(G(-11, 1.6, 50), [-8, 30, 100], 62), S(G(-11, 1.6, 50), [-10, 26, 100], 58), { ease: "soft" }),
    K(1112, S(G(-13.6, 1.6, 60.2), G(-16.4, 2.5, 67.5), 40), S(G(-14.2, 1.6, 61.0), G(-16.4, 2.5, 67.5), 36), { ease: "soft" }),
    K(1134, S(G(-12, 1.7, 84), G(-10, 2.6, 66), 48), S(G(-10, 1.7, 82), G(-9, 2.6, 66), 44), { ease: "soft", orb: -6 }),
    K(1147, S([0, 0, 0], [0, 0, 0]), undefined, { fn: (f) => { const c = HEROCH(f), u = smooth((f - 1147) / 30), o: V3 = [lerp(18, 13, u), lerp(5, 3, u), lerp(-18, -14, u)]; return S([c[0] + o[0], c[1] + o[1], c[2] + o[2]], c, lerp(44, 38, u)); } }),
    K(1209, S(G(16, 2.8, 206), [-9, 9, 238], 46), S(G(16, 2.8, 206), [-9, 2.4, 238], 42), { ease: "soft", len: 10 }),
    K(1219, S(G(16, 2.8, 206), [-9, 2.2, 238], 42), S(G(18, 3.2, 207), [-9, 2.2, 238], 38), { ease: "soft", orb: -6, piv: [-9, 0, 238] }),
  ],
  // S11 everybody runs: low wide, crowd sprints toward the lens
  11: [K(1245, S(G(-1.5, 1.6, 58.5), G(-1, 1.5, 70), 60), S(G(-1, 1.6, 54), G(-1, 1.5, 66), 62), { ease: "soft", orb: 6, piv: [-1, 0, 66] })],
  // S12 seagulls: empty sky pan -> the feather -> telephoto flock far out to sea
  12: [
    K(1280, S(G(0, 1.6, -24), [140, 12, -60], 52), S(G(0, 1.6, -24), [60, 18, -140], 52), { ease: "s", len: 30 }),
    K(1302, S(G(2, 1.5, 10), [0, 24, 9], 40), undefined, { glide: true, dur: 14, fn: (f) => { const p = FEATHER(f), q = FEATHER(f - 8); return S([q[0] - 7, Math.max(1.6, q[1] - 4.5), q[2] + 1.5 + 1.0 * Math.sin(f * 0.05)], [p[0], p[1] + 0.6, p[2]], 30 - 2 * smooth((f - 1302) / 30)); } }),
    K(1336, S(G(-70, 1.7, -6), [0, 60, -250], 58), undefined, { fn: (f) => { const p = flockAt(f); return S(G(-70, 1.7, -6), p, 58 + 4 * smooth((f - 1336) / 38)); } }),
  ],
  // S13 most of the whale is still there: wide over the shovel crew toward the crater whale
  13: [K(1375, S(G(3, 1.6, 23), [1.2, 2.4, 3], 48), S(G(1.5, 1.7, 19), [1.2, 2.4, 3], 42), { ease: "soft", orb: -10, piv: [1.2, 0, 8] })],
  // S14 Thornton covered in blubber: low push, thumbs up, plop
  14: [
    K(1440, S(G(-6.6, 2.7, 58.6), G(-9, 1.5, 64), 40), S(G(-7.0, 2.6, 60.2), G(-9, 1.55, 64), 31), { ease: "soft", orb: 10 }),
    K(1477, S(G(-7.0, 2.6, 60.4), G(-9, 1.55, 64), 31), S(G(-7.6, 2.6, 60.9), G(-9, 1.6, 64), 28), { ease: "soft", orb: -6 }),
  ],
  // S15 2020 park: whip in (golden), crane over the park, push into the plaque
  15: [
    K(1495, S(G(PARK_X - 9, 1.6, -9), [PARK_X + 1, 2.4, 14], 56), S(G(PARK_X - 7, 2.4, -8), [PARK_X + 1, 2.6, 14], 52), { ease: "soft", orb: -10, piv: [PARK_X, 0, 12] }),
    K(1527, S(G(PARK_X - 10, 2.0, -12), [PARK_X + 1, 3, 12], 54), S(G(PARK_X - 22, 17, -26), [PARK_X + 1, 1.6, 12], 56), { ease: "s", orb: 16, piv: [PARK_X + 1, 0, 12], len: 42 }),
    K(1568, S(G(PARK_X + 2.6, 1.8, -3.4), [PARK_X - 0.3, 1.6, 6.6], 42), S(G(PARK_X + 0.6, 1.7, -0.5), [PARK_X - 0.3, 1.6, 6.6], 34), { ease: "soft", orb: -5, piv: [PARK_X, 0, 8] }),
  ],
  // S16 the new car: slow push, chunk smash (slow-mo feel), owner, dealership flashback, mascot punch-in
  16: [
    K(1625, S(G(4.6, 1.15, 231.5), G(0, 1.2, 245.5), 42), S(G(3.2, 1.1, 232.5), G(0, 1.25, 245.5), 38), { ease: "soft", orb: -12, piv: [0, 0, 245] }),
    K(1659, S(G(5.8, 2.0, 233.5), NEWCAR, 42), undefined, { fn: (f) => { const c = CARCH(f), u = smooth((f - 1659) / 23); return S(G(lerp(5.8, 4.8, u), lerp(2.0, 1.8, u), lerp(233.5, 235.5, u)), [lerp(0, c[0], 0.5 * (1 - u) + 0.65 * u) , lerp(NEWCAR[1], c[1], 0.75), 245], lerp(42, 40, u) - 6 * smooth((f - 1673) / 9)); } }),
    K(1683, S(G(4.3, 2.1, 237.5), G(0, 1.3, 245), 34), S(G(3.6, 2.1, 238.4), G(0, 1.25, 245), 31), { ease: "soft", orb: 14, piv: [0, 0, 245] }),
    K(1708, S(G(5.5, 1.6, 236), G(-5.2, 1.5, 243.2), 42), S(G(4.2, 1.6, 237.5), G(-3.8, 1.6, 242.6), 36), { ease: "soft" }),
    K(1722, S(G(3.2, 1.55, 236), G(-3.4, 1.5, 242.4), 30), S(G(1.8, 1.55, 237.6), G(-3.4, 1.5, 242.4), 25), { ease: "soft" }),
    K(1735, S(G(DEAL_X + 2.6, 1.6, -7.2), G(DEAL_X, 1.7, 0.25), 40), S(G(DEAL_X + 1.8, 1.6, -6.4), G(DEAL_X, 1.7, 0.25), 38), { ease: "soft", orb: -8, piv: [DEAL_X, 0, 0] }),
    K(1764, S(G(DEAL_X + 1.4, 1.5, -6.6), [DEAL_X, 1.65, 0.25], 38), S(G(DEAL_X + 0.9, 1.5, -6.0), [DEAL_X, 1.65, 0.25], 35), { ease: "soft", orb: 5 }),
    K(1796, S(G(DEAL_X - 12, 3.0, -13), [DEAL_X + 2, 8.5, 46], 54), S(G(DEAL_X - 6, 9.5, -2), [DEAL_X + 2, 7.6, 46], 30), { ease: "s", len: 22 }),
    K(1818, S(G(DEAL_X - 6, 9.5, -2), [DEAL_X + 2, 7.6, 46], 30), S(G(DEAL_X - 3, 9.3, 8), [DEAL_X + 2.2, 7.8, 46], 22), { ease: "soft", orb: -14, piv: [DEAL_X + 2, 8, 46], len: 39 }),
  ],
  17: [],
};

// ---------------- global camera layers ----------------
/** how far the picture sits above the centre (fraction of fov): subject in the upper-middle, captions below at ~68 % */
const LIFT = (f: number) => (f >= 1281 && f < 1375 ? 0.0 : 0.10);
/** whip pans: at the cut frame f the view starts rotated (yaw, pitch deg) and snaps onto the subject (in dur frames); the 4 frames before already spin away */
export const WHIPS: { f: number; yaw: number; pitch: number; roll?: number; din?: number; dout?: number }[] = [
  { f: 460, yaw: 16, pitch: 0 }, { f: 480, yaw: -22, pitch: 0, din: 6, dout: 5 }, { f: 740, yaw: 17, pitch: -3 }, { f: 1100, yaw: -12, pitch: -14 },
  { f: 1245, yaw: 14, pitch: -2 }, { f: 1495, yaw: -24, pitch: 0, din: 6, dout: 5 }, { f: 1735, yaw: 18, pitch: 0, din: 5, dout: 4 },
];
export const WHIP_DUR = 4;
/** dutch-roll accents on punch words (radians; attack 3 f / release 14 f) */
export const DUTCH: [number, number][] = [[307, 0.04], [440, -0.05], [503, 0.05], [550, -0.05], [616, 0.05], [782, -0.06], [810, 0.05], [1126, 0.05], [1314, -0.05], [1463, 0.05], [1575, -0.04], [1687, 0.06], [1825, -0.05]];
/** word punches: the lens pushes in (fov *= 1 - a) with a 3 f attack and 12 f release */
export const PUNCH: [number, number][] = [[39, 0.08], [160, 0.07], [229, 0.08], [307, 0.09], [440, 0.1], [503, 0.08], [588, 0.08], [616, 0.08], [782, 0.1], [810, 0.07], [1126, 0.07], [1314, 0.09], [1463, 0.1], [1575, 0.08], [1699, 0.07], [1835, 0.09]];
export const KICKS: [number, number][] = [[77, 0.7], [170, 0.6], [219, 1.0], [460, 0.6], [941, 0.6], [963, 0.8], [982, 1.0], [1002, 2.2], [1114, 0.4], [1218, 1.5], [1459, 0.6], [1477, 1.1], [1682, 1.8]];
export const kickAt = (f: number) => {
  let a = 0;
  for (const [f0, g] of KICKS) { const n = f - f0; if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; }
  return a;
};
/** speed ramp into every kick: the lens eases in over 6 f, snaps on the kick, eases back out over 10 f */
export const rampAt = (f: number) => {
  let p = 0;
  for (const [k, g] of KICKS) {
    const n = f - k, m = Math.min(1.4, 0.7 + 0.3 * g);
    if (n >= -6 && n < 0) p = Math.max(p, 0.05 * m * ((n + 6) / 6) ** 2);
    else if (n >= 0 && n <= 10) p = Math.max(p, 0.075 * m * (1 - smooth(n / 10)));
  }
  return p;
};
const bump = (f: number, f0: number, atk = 3, rel = 14) => (f < f0 ? 0 : f < f0 + atk ? smooth((f - f0) / atk) : 1 - smooth((f - f0 - atk) / rel));
const hn = (f: number, s: number) => 0.5 * Math.sin(f * 0.131 + s * 1.7) + 0.3 * Math.sin(f * 0.2897 + s * 4.1) + 0.2 * Math.sin(f * 0.5113 + s * 2.3);

/** rotate the look point about the camera: yaw (right) / pitch (up), degrees */
const aim = (c: Cam, yaw: number, pitch: number, dpos: V3 = [0, 0, 0]): Cam => {
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L = Math.hypot(...d) || 1, h = Math.hypot(d[0], d[2]) || 1;
  const r: V3 = [-d[2] / h, 0, d[0] / h];
  const u: V3 = [(r[1] * d[2] - r[2] * d[1]) / L, (r[2] * d[0] - r[0] * d[2]) / L, (r[0] * d[1] - r[1] * d[0]) / L];
  const ty = Math.tan(yaw * DEG) * L, tp = Math.tan(pitch * DEG) * L;
  return { ...c, pos: [c.pos[0] + dpos[0], c.pos[1] + dpos[1], c.pos[2] + dpos[2]], look: [c.look[0] + r[0] * ty + u[0] * tp + dpos[0], c.look[1] + r[1] * ty + u[1] * tp + dpos[1], c.look[2] + r[2] * ty + u[2] * tp + dpos[2]] };
};
/** handheld: sum of 3 incommensurate sines per axis, 0.05-0.15 deg + a few cm, strong in CUs, ~0 in aerials */
const handheld = (c: Cam, id: number, f: number): Cam => {
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L = Math.hypot(...d) || 1;
  const k = (L < 9 ? 1 : L < 30 ? 0.65 : L < 70 ? 0.3 : 0.05) * (c.fov < 24 ? 1.3 : 1);
  const s = id * 7.3, h = Math.hypot(d[0], d[2]) || 1, r: V3 = [-d[2] / h, 0, d[0] / h];
  const yaw = 0.14 * k * hn(f, s), pit = 0.12 * k * hn(f, s + 11), j = 0.035 * k;
  const o = aim(c, yaw, pit, [r[0] * j * hn(f, s + 21), j * 0.8 * hn(f, s + 31), r[2] * j * hn(f, s + 21)]);
  return { ...o, roll: o.roll + 0.0022 * k * hn(f, s + 41) };
};
/** BOOM shake: decaying angular jitter (30 f) + a low rumble through the column */
const shakeAt = (f: number): [number, number, number] => {
  const t = f - 1002;
  if (t < 0 || t > 110) return [0, 0, 0];
  const a = 2.1 * Math.exp(-t / 9) + 0.18 * Math.exp(-t / 60), b = Math.sin(t * 2.9 + 1) * 0.6 + Math.sin(t * 4.7) * 0.4;
  return [a * b, a * (Math.sin(t * 3.3 + 2) * 0.5 + Math.sin(t * 5.3) * 0.5) * 0.8, 0.012 * a * b];
};

/** the dealership mascot rig (shot 16's last key) extends to the whip in shot 17 */
const finishCam = (id: number, f: number, c: Cam): Cam => {
  const p = rampAt(f);
  if (p) c = { ...c, pos: [c.look[0] + (c.pos[0] - c.look[0]) * (1 - p), c.look[1] + (c.pos[1] - c.look[1]) * (1 - p), c.look[2] + (c.pos[2] - c.look[2]) * (1 - p)] };
  c = handheld(c, id, f);
  for (const w of WHIPS) {
    const din = w.din ?? 5, dout = w.dout ?? 4, ti = (f - w.f) / din, to = (f - (w.f - dout)) / dout;
    if (ti >= 0 && ti < 1) { const k = (1 - ti) ** 2 * (1 + 2 * ti); c = aim(c, w.yaw * k, w.pitch * k); c = { ...c, roll: c.roll + 0.04 * Math.sign(w.yaw || 1) * k }; }
    if (to >= 0 && to < 1) { const k = to * to; c = aim(c, -w.yaw * k, -w.pitch * k); c = { ...c, roll: c.roll - 0.04 * Math.sign(w.yaw || 1) * k }; }
  }
  for (const [d0, a] of DUTCH) { const b = bump(f, d0); if (b) c = { ...c, roll: c.roll + a * b }; }
  for (const [d0, a] of PUNCH) { const b = bump(f, d0, 3, 12); if (b) c = { ...c, fov: c.fov * (1 - a * b) }; }
  const sh = shakeAt(f);
  if (sh[0] || sh[1]) { c = aim(c, sh[0], sh[1]); c = { ...c, roll: c.roll + sh[2] }; }
  return c;
};
const lifted = (c: Cam, f: number): Cam => aim(c, 0, -LIFT(f) * c.fov);
const kicked = (c: Cam, f: number): Cam => {
  const a = kickAt(f);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
/** whip from the dealership mascot (frames 1850-1856) and the deceleration onto shot 1's pose (1857-1880); from 1880 the camera IS shot 1's move, extrapolated backward */
const LOOP_WHIP = { yawOut: 34, pitchOut: 4, rollOut: 0.1, yawIn: 52, pitchIn: -3, rollIn: -0.12, dIn: 23 };
const camAtRaw = (id: number, f: number): Cam => {
  if (id === 17) {
    if (f < LOOP_CUT) {
      let c = finishCam(16, f, toCam(runKeys(CAMS[16], f, LOOP_CUT)));
      const t = clamp01((f - 1850 + 0.5) / (LOOP_CUT - 1850));
      c = aim(c, LOOP_WHIP.yawOut * t * t, LOOP_WHIP.pitchOut * t * t); c = { ...c, roll: c.roll + LOOP_WHIP.rollOut * t * t };
      return kicked(lifted(c, f), f);
    }
    let c = camAtRaw(1, f - LOOP);
    const t = clamp01((f - LOOP_CUT) / LOOP_WHIP.dIn), k = (1 - t) ** 3;
    if (k > 0) { c = aim(c, -LOOP_WHIP.yawIn * k, LOOP_WHIP.pitchIn * k); c = { ...c, roll: c.roll + LOOP_WHIP.rollIn * k }; }
    return c;
  }
  const c = finishCam(id, f, toCam(runKeys(CAMS[id], f, SHOTS[id - 1].b)));
  return kicked(lifted(c, f), f);
};
export const camAt = (id: number, f: number): Cam => camAtRaw(id, f);
export const keyEnd = (id: number, f: number) => Math.max(f, SHOTS[id - 1].b);

// ---------------- lens (rack focus) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const at = (x: number, y: number, z: number) => () => [x, y, z] as V3;
export const DOF: Dof[] = [
  { f: 0, cInf: 10 }, // loop: frame 0 value
  { f: 77, cInf: 12 },
  { f: 100, cInf: 0 }, { f: 154, cInf: 9 }, { f: 178, cInf: 8 }, { f: 213, cInf: 10 },
  { f: 245, cInf: 12, focus: at(2, 1.6, -3) }, // RACK: whale in the foreground ...
  { f: 266, dur: 24, cInf: 8, focus: at(-6, 3, 40) }, // ... to the town
  { f: 300, cInf: 14 }, { f: 326, cInf: 12 }, { f: 362, cInf: 6 },
  { f: 395, cInf: 10 }, { f: 415, cInf: 12 }, { f: 460, cInf: 15 }, { f: 480, cInf: 12 },
  { f: 520, cInf: 8 }, { f: 550, cInf: 12 }, { f: 606, cInf: 12 },
  { f: 660, cInf: 12 }, { f: 740, cInf: 6 }, { f: 770, cInf: 12 }, { f: 808, cInf: 8 }, { f: 818, cInf: 12 },
  { f: 830, cInf: 8 }, { f: 847, cInf: 12 }, { f: 866, cInf: 12 }, { f: 897, cInf: 3 }, { f: 941, cInf: 14 }, { f: 963, cInf: 14 }, { f: 982, cInf: 16 },
  { f: 1000, cInf: 2 }, { f: 1021, cInf: 0 },
  { f: 1100, cInf: 3 }, { f: 1112, cInf: 10 }, { f: 1134, cInf: 5 }, { f: 1147, cInf: 2 }, { f: 1209, cInf: 6 },
  { f: 1245, cInf: 6 }, { f: 1280, cInf: 0, focus: at(0, 25, -200) }, { f: 1302, dur: 14, cInf: 10, focus: (f) => FEATHER(f) }, { f: 1336, cInf: 0 },
  { f: 1375, cInf: 5 }, { f: 1440, cInf: 12 }, { f: 1495, cInf: 4 }, { f: 1527, cInf: 2 }, { f: 1568, cInf: 12 },
  { f: 1625, cInf: 10 }, { f: 1659, cInf: 8 }, { f: 1683, cInf: 12 }, { f: 1708, cInf: 8 }, { f: 1722, cInf: 12 },
  { f: 1735, cInf: 8 }, { f: 1764, cInf: 12 }, { f: 1796, cInf: 3 }, { f: 1818, cInf: 6 }, { f: 1850, cInf: 2 },
  { f: 1857, cInf: 10 }, // = frame 0 (loop)
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? smooth((f - d.f) / d.dur) : 1;
  let focus = d.focus;
  if (k < 1 && (d.focus || p.focus)) {
    const id = shotAt(f).id;
    focus = (ff: number) => {
      const lk = camAt(id, ff).look, a = p.focus ? p.focus(ff) : lk, b = d.focus ? d.focus(ff) : lk;
      return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)] as V3;
    };
  }
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus };
};
export const focusAt = (id: number, f: number): V3 => { const d = dofAt(f); return d.focus ? d.focus(f) : camAt(id, f).look; };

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
export const storyEvents = (): Ev[] => {
  const E: Ev[] = [];
  const add = (f: number, kind: string, note: string, extra: Partial<Ev> = {}) => E.push({ f, kind, note, ...extra });
  for (const sh of SHOTS) if (sh.id > 1) add(sh.a, "cut", `shot ${sh.id} begins`);
  for (const [id, keys] of Object.entries(CAMS)) keys.forEach((k, i) => { if (i > 0 && !SHOTS.some((sh) => sh.a === k.f)) add(k.f, "cut", `shot ${id} cut ${i + 1}`); });
  for (const w of WHIPS) { add(w.f - (w.dout ?? 4), "whip", `whip pan out (${w.yaw} deg)`, { dur: w.dout ?? 4 }); add(w.f, "whip", "whip pan lands", { dur: w.din ?? 5 }); }
  add(1850, "whip", "loop whip: dealership mascot spins away", { dur: 7 }); add(LOOP_CUT, "whip", "loop whip lands on the beach, decelerates onto frame 0", { dur: LOOP_WHIP.dIn });
  for (const [f, g] of KICKS) { add(f, "kick", `impact kick, strength ${g}`); add(f - 6, "speed_ramp", "speed ramp into kick", { dur: 6 }); }
  add(FLASH_AT, "flash", "white flash", { dur: 4 });
  add(1002, "boom", "EXPLOSION (sub thump, crack, debris rumble, sand hiss)", { p: [0.5, 1.4, 1.5] });
  add(1002, "shake", "camera shake decays", { dur: 30 });
  // 1-17 beats
  add(40, "gull", "gulls cry overhead"); add(76, "fuse_spark", "fuse sparks along the wire", { dur: 28, p: [-2.4, 1.3, 3.1] }); add(77, "punch", "snap punch-in on the crates", { p: [-2.4, 1.3, 3.1] });
  add(105, "wave", "wave pushes the whale up the sand", { dur: 65, p: [0, 0.3, -6] }); add(170, "sand_splash", "whale hits the sand: splash + thump", { p: [0, 0.3, -1] });
  [188, 196, 204, 212].forEach((f) => add(f, "footstep", "worker walks beside the whale", { p: [WORKER_X(f), 0, 4.1] }));
  add(219, "whale_thump", "whale settles: squash, sand puff (eight tons)", { p: [0, 0.5, 0] });
  add(300, "stink", "stink lines + flies appear", { p: [4.6, 2.8, 0.2] });
  [318, 323, 328].forEach((f) => add(f, "gag", "onlooker gags / pinches nose"));
  [362, 371, 380].forEach((f, i) => { add(f, "truck_engine", `highway truck ${i + 1} rolls onto the sand`, { dur: 46, p: [-24 - 10 * i, 1, 18 + 3 * i] }); add(f + 46, "truck_brake", `truck ${i + 1} brakes and settles`, { p: [-24 - 10 * i, 1, 18 + 3 * i] }); });
  [384, 391, 398, 404].forEach((f) => add(f, "door_slam", "workers hop off the trucks", { p: [-18, 1, 16] }));
  add(415, "pop_in", "Thornton steps out of the pickup", { p: [-9.6, 1, 23.8] }); add(440, "grin", "Thornton grins, hard-hat tilt"); add(460, "whoosh_zoom", "whip punch-in to Thornton's face");
  add(494, "binoculars", "boss raises binoculars", { dur: 20 }); add(470, "duck_call", "duck call + decoys bob", { dur: 50, p: [WOODS_X, 1, 1] });
  for (let f = 530; f < 600; f += 6) add(f, "chalk", "chalk scrape", { p: [-15, 2, 40] });
  add(550, "chalk", "chalk: whale outline"); add(575, "chalk", "chalk: dashed cut lines"); add(592, "chalk", "chalk: chunks"); add(612, "chalk", "chalk: gulls + arrows");
  add(626, "beak_lick", "gull licks its beak"); [636, 640, 644, 648].forEach((f) => add(f, "gull_takeoff", "gull takes off from the driftwood", { p: [-8.8, 1, 7.6] }));
  add(710, "headshake", "veteran shakes his head (28 f)", { dur: 28, p: [-2, 1.7, 61.5] });
  [748, 764, 780, 796, 812, 826].forEach((f) => add(f, "crate_stack", "workers stack crates", { p: [-3, 1, 5] })); add(740, "whoosh_up", "whip + crane up the crate pile", { dur: 32 });
  add(776, "dynamite_bundle", "veteran holds up the sticks", { p: [-2, 2, 61.5] }); add(811, "facepalm", "veteran face-palms (slap)", { p: [-2, 1.7, 61.5] }); add(808, "turn", "Thornton turns his back");
  add(847, "film_spin", "16 mm camera magazines spin up", { dur: 260, p: [20, 2.3, 55] }); add(849, "reporter_talk", "reporter talks into the mic", { dur: 56, p: [22.6, 1.8, 54.3] });
  for (let i = 0; i < 6; i++) add(897 + i * 5, "crowd_shuffle", "crowd steps back (shuffle)", { p: [0, 0, 64] });
  [941, 963, 982].forEach((f, i) => { add(f, "tick", `countdown tick ${3 - i}`); add(f + 3, "tick_hi", "tension tick"); });
  add(941, "riser", "tension riser under the countdown", { dur: 61 }); add(966, "gull_land", "gull lands on the whale's head", { p: [5.4, 3.4, 0.2] });
  add(984, "plunger_up", "plunger handle squeak up"); add(996, "plunger_push", "plunger T-handle pushed down", { dur: 6, p: [-10, 1, 70] });
  [1021, 1044, 1067].forEach((f) => add(f, "debris_rumble", "sand/smoke/whale column rolls up", { dur: 20 }));
  for (let f = 1004; f < 1100; f += 8) add(f, "chunk_whoosh", "chunk tumbles past the lens", { x: (((f * 37) % 17) / 8.5 - 1) * 0.9 });
  add(1114, "umbrella_pop", "lady pops her umbrella", { p: [-15.5, 2.4, 68.4] }); add(1100, "whip", "cut: crowd POV");
  [1245, 1250, 1255, 1259, 1264, 1270].forEach((f) => add(f, "run_pitter", "crowd sprints", { p: [0, 0, 62] })); add(1245, "scream", "crowd panic");
  add(1218, "lot_slam", "big chunk slams the parking lot (asphalt crack, debris)", { p: [-9, 0.5, 238] }); add(1209, "whistle", "chunk whistles down", { dur: 9 });
  add(1314, "feather", "feather swish drifts down", { dur: 60 }); add(1336, "gull_far", "flock far out over the sea", { dur: 40 });
  add(1412, "shovel_drop", "worker drops his shovel", { p: [-1.3, 0, 16.6] }); add(1459, "thumbs_up", "Thornton thumbs up"); add(1477, "plop", "blubber chunk plops on his hard hat", { p: [-9, 1.9, 64] });
  add(1496, "time_skip", "time-skip whip to 2020 (warm swell)", { dur: 14 }); add(1527, "park_birds", "park ambience: birds + kids", { dur: 100 });
  [1580, 1590, 1600, 1610].forEach((f) => add(f, "phone_click", "selfie shutter", { p: [PARK_X, 1.5, 4] }));
  add(1659, "chunk_fall", "chunk falls toward the car (whistle, slow)", { dur: 23 });
  add(1682, "car_crush", "chunk smashes the new car roof", { p: [0, 1.4, 245] }); add(1682, "glass", "glass sparkle burst", { p: [0, 1.5, 245] }); add(1684, "car_bounce", "car bounces on its springs", { dur: 20 }); add(1690, "ribbon_flop", "dealer ribbon bow flops");
  [1712, 1716, 1720, 1724].forEach((f) => add(f, "footstep", "owner runs in", { p: [-5, 0, 242.4] })); add(1728, "scream", "owner screams / freezes", { p: [-3.4, 1.5, 242.4] }); add(1731, "sad", "owner devastated slump");
  add(1735, "whip", "flashback whip to the dealership"); add(1735, "jingle", "cheesy dealership jingle starts", { dur: 115 }); [1745, 1770, 1800, 1812].forEach((f) => add(f, "balloon_squeak", "balloons squeak / bob", { p: [DEAL_X + 8, 5, 6] }));
  add(1764, "keys", "keys jingle: salesman hands over the keys", { dur: 30, p: [DEAL_X, 1.4, 0.2] }); add(1766, "cheer", "owner proud");
  add(1824, "wink", "mascot winks", { p: [DEAL_X + 2, 8, 46] }); add(1834, "wink", "mascot winks again", { p: [DEAL_X + 2, 8, 46] });
  add(1850, "whoosh_zoom", "whip from the mascot to the beach", { dur: 30 });
  // chunk impacts with screen x (visible landings from the crowd POV, the lot tracking and the beach)
  CHUNKS.filter((c) => c.landF >= 1090 && c.landF < 1260 && c.size > 0.5).forEach((c) => {
    const sx = screenX(Math.round(c.landF), c.landPos);
    if (sx !== undefined && Math.abs(sx) < 1.2) add(Math.round(c.landF), "chunk_splat", `blubber chunk lands (${c.kind}, ${c.size.toFixed(1)} m)`, { x: sx, p: c.landPos });
    const wf = Math.round(c.landF) - 14, wx = screenX(wf, chunkPos(c.id, wf));
    if (wx !== undefined && Math.abs(wx) < 1.2 && c.size > 0.8) add(wf, "chunk_whistle", "chunk whistles in", { x: wx });
  });
  return E;
};
