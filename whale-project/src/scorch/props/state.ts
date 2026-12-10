// WORLD STATE for "The Day It Rained Whale". Everything here is a PURE function of the frame number f (no THREE needed).
// world.ts reads these every frame; the story agent may call them to aim cameras or edit the defaults (timelines below).
// Units: metres, +y up. Beach origin = whale; sea is -z, dunes/town +z. See WORLD_API.md.
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const easeIn = (u: number) => clamp01(u) ** 3;
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const sm = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
export const hsh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- places
export const BLAST_F = 1002;                       // the word "Boom"
export const WOODS_X = 3000, DEAL_X = 4000, PARK_X = 5000;
export const WHALE = { len: 14, head: 1, x: 0, z: 0 };               // whale lies along x, head toward +x
export const PLUNGER_P: V3 = [-10, 0, 70];          // y = terrain (see plungerY)
export const TV_P: V3 = [20, 0, 55];                // film camera tripod base (y = terrain)
export const CHALK_P: V3 = [-15, 0, 40];            // A-frame chalkboard (faces -z / the sea side? no: faces +z so it can be seen from the dunes)
export const LOT = { x0: -75, x1: 75, z0: 212, z1: 282, zc: 245 };   // asphalt rectangle
export const NEWCAR_P: V3 = [0, 0, 245];            // the brand-new car (nose toward -z, i.e. facing the sea/whale)
export const CRATE_BASE: V3 = [-2.4, 0, 3.1];       // centre of the crate stack (landward side of the whale)
export const BLAST_P: V3 = [0.5, 1.4, 1.5];         // fireball core
export const ROOF_Y = 1.43;                         // new-car roof height

// ---------------------------------------------------------------- terrain (shared by the mesh, gulls and chunks)
const n2 = (x: number, z: number) => 0.5 * Math.sin(x * 0.041 + 1.7) * Math.cos(z * 0.037 + 0.4) + 0.3 * Math.sin(x * 0.093 + z * 0.071 + 2.2) + 0.2 * Math.sin(x * 0.17 - z * 0.13);
/** height of the beach / dunes / town ground. Crater is applied separately (craterDrop). */
export const sandY = (x: number, z: number): number => {
  if (z < -4) return Math.max(-0.12 * (-4 - z) - 0.05 * Math.sin(x * 0.2), -14) + (z < -60 ? -0.1 * (-60 - z) : 0);
  let y = 0.035 * Math.sin(x * 0.7 + z * 0.4) + 0.02 * Math.sin(x * 1.9 - z * 1.3);
  const ridge = sm(30, 58, z) - sm(88, 124, z);
  y += ridge * (3.1 + 1.2 * n2(x, z * 0.5));
  y += (sm(128, 152, z) - sm(176, 206, z)) * (1.1 + 0.9 * n2(x * 1.3, z));
  y += 0.25 * (sm(100, 180, z) - sm(196, 215, z)) * Math.sin(x * 0.33 + z * 0.21);
  y *= 1 - 0.0 * z;
  const flat = 1 - sm(196, 220, z);
  y = y * flat + 0.0;
  y += sm(300, 440, z) * (6 + 5 * n2(x * 0.5, z * 0.3));
  return y;
};
export const CRATER = { x: 1.2, z: 5.6, r: 6.2, depth: 1.9 };
export const craterDrop = (x: number, z: number) => {
  const d = Math.hypot((x - CRATER.x) / 1.15, z - CRATER.z) / CRATER.r;
  if (d >= 1.45) return 0;
  const bowl = d < 1 ? -CRATER.depth * (1 - d * d) ** 1.2 : 0;
  const rim = 0.45 * Math.exp(-(((d - 1.08) / 0.2) ** 2));
  return bowl + rim;
};
export const groundY = (x: number, z: number) => (Math.abs(x) < 1500 ? sandY(x, z) : x > 4500 ? 0 : 0);
export const plungerY = () => sandY(PLUNGER_P[0], PLUNGER_P[2]);
export const tvY = () => sandY(TV_P[0], TV_P[2]);

// ---------------------------------------------------------------- whale
export type WhaleState = { mode: "intact" | "crater"; x: number; y: number; z: number; yaw: number; squash: number; roll: number };
/** pose of the whale. f<100: lying on the beach (hook). 105-170 the surf pushes it up the sand; 216-229 settles with a thump. */
export const whaleAt = (f: number): WhaleState => {
  let z = 0, sq = 1, yb = 0, yaw = 0, roll = 0.05;
  if (f >= 100 && f < 232) {
    const u = (f - 105) / 65;
    z = f < 105 ? -9.5 : lerp(-9.5, 0, easeOut(u) * 0.9 + smooth(u) * 0.1);
    yaw = 0.05 * (1 - smooth((f - 105) / 65));
    const s = f - 216; // thump
    if (s > 0 && s < 30) { sq = 1 - 0.07 * Math.sin(Math.PI * Math.min(1, s / 7)) * Math.exp(-s / 12) - 0.02 * Math.sin(s * 0.7) * Math.exp(-s / 10); yb = 0.18 * Math.max(0, Math.sin(Math.min(1, s / 6) * Math.PI)) * Math.exp(-s / 7); }
  }
  const y = sandY(0, z) + yb;
  return { mode: f >= BLAST_F && f < 1860 ? "crater" : "intact", x: 0, y, z, yaw, squash: sq, roll };
};
/** sand puff / splash kicks at the whale landing: [frame, strength] */
export const WHALE_KICKS: [number, number][] = [[170, 0.6], [219, 1.0]];

// ---------------------------------------------------------------- crates, fuse, plunger, chalk, film
/** number of red crates visible (0..20) */
export const cratesAt = (f: number) => (f >= BLAST_F && f < 1860 ? 0 : 20);
/** fuse spark: position along the wire 0 (at the crates) .. 1 (at the plunger), or -1 = no spark. Default: a short crackle at the crates 76-100. */
export const fuseSpark = (f: number) => (f >= 76 && f < 104 ? 0.002 + 0.01 * (f - 76) / 28 : -1);
/** plunger T-handle: 0 = up, 1 = pushed all the way down */
export const plungerAt = (f: number) => (f < 960 ? 0 : smooth((f - 988) / 14));
/** chalkboard doodle progress 0..1 (whale outline 0-.3, dashed cuts .3-.55, chunks .55-.75, gulls+arrows .75-1) and visibility */
const CHALK_K: [number, number][] = [[527, 0], [550, 0.3], [575, 0.55], [592, 0.74], [609, 0.76], [643, 1]];
export const chalkAt = (f: number) => {
  if (f <= CHALK_K[0][0]) return 0;
  for (let i = 1; i < CHALK_K.length; i++) if (f <= CHALK_K[i][0]) { const [a, b] = [CHALK_K[i - 1], CHALK_K[i]]; return lerp(a[1], b[1], smooth((f - a[0]) / (b[0] - a[0]))); }
  return 1;
};
export const chalkVisible = (f: number) => f >= 500 && f < 1860;
/** film camera magazines: spin angle (rad). Runs 847-1110. */
export const filmSpin = (f: number) => (f < 847 ? 0 : (Math.min(f, 1110) - 847) * 0.42);
export const filmVisible = (f: number) => f >= 800 && f < 1860;

// ---------------------------------------------------------------- Highway Dept vehicles
export type TruckPose = { vis: boolean; x: number; y: number; z: number; yaw: number; spin: number; shake: number; dump: number };
/** trucks i=0,1 (orange dump trucks) and i=2 (pickup). They roll in from -x onto the sand at 362-405 (decel), idle shake afterwards. */
export const TRUCK_REST: V3[] = [[-24, 0, 16], [-34, 0, 24], [-12, 0, 27]];
export const truckAt = (i: number, f: number): TruckPose => {
  const t0 = 350 + i * 6, u = clamp01((f - t0) / 40), dist = 40 * (1 - easeOut(u));
  const [rx, , rz] = TRUCK_REST[i];
  const x = rx - dist, z = rz + (i === 2 ? 0 : 3.5 * (1 - smooth(u)));
  const vis = f >= t0 - 8 && f < 1860;
  const moving = u < 1 ? 1 - u : 0;
  const shake = f >= t0 + 40 ? 0.012 : 0.02 * moving;
  const y = sandY(x, z);
  // front wheels roll: distance / wheel radius
  const travelled = 40 - dist;
  return { vis, x, y, z, yaw: Math.PI / 2 + (i === 2 ? 0.12 : 0.08 * (i ? -1 : 1)) * (1 - smooth(u)), spin: travelled / 0.55, shake: shake * (0.6 + 0.4 * Math.sin(f * 1.9 + i)), dump: 0 };
};

// ---------------------------------------------------------------- brand-new car
/** roof crush 0..1 (1 = full dent) with a bounce. Impact at 1682. */
export const carCrushAt = (f: number) => {
  const u = f - 1682;
  if (u < 0) return 0;
  if (u < 3) return 1.05 * smooth(u / 3);
  return clamp01(0.9 + 0.15 * Math.exp(-(u - 3) / 9) * Math.cos(0.5 * (u - 3)) * 1 + 0.0);
};
/** body bounce on the suspension (metres, +up) and nose pitch (rad) */
export const carBounceAt = (f: number) => {
  const u = f - 1682;
  if (u < 0) return { y: 0, pitch: 0, bow: 0 };
  const e = Math.exp(-u / 11);
  return { y: -0.09 * Math.sin(Math.min(u, 4) / 4 * Math.PI / 2) * (u < 4 ? 1 : 0) + (u >= 4 ? -0.09 * e * Math.cos(0.7 * (u - 4)) : 0), pitch: 0.012 * e * Math.sin(0.5 * u), bow: Math.min(1, u / 14) };
};
export const GLASS_BURST_F = 1682;

// ---------------------------------------------------------------- dealership mascot + misc ambient params
/** inflatable whale wink 0..1 (eyelid closed). Winks at 1824 and 1832; call winkAt(f) in the dealership. */
export const winkAt = (f: number) => {
  const w = (c: number) => Math.max(0, 1 - Math.abs(f - c) / 4);
  return Math.min(1, smooth(w(1824) * 1.6) + smooth(w(1834) * 1.6));
};
export const mascotBob = (f: number) => ({ y: 0.22 * Math.sin(f * 0.085), roll: 0.035 * Math.sin(f * 0.06 + 1), tail: 0.2 * Math.sin(f * 0.11) });

// ---------------------------------------------------------------- gulls (see props/gulls.ts for the rig)
export type GullMode = "circle" | "perch" | "takeoff" | "land" | "flee" | "park";
export type GullPose = { pos: V3; yaw: number; bank: number; flap: number; mode: GullMode; head: number; scale: number; vis: boolean; folded: number };
export const GULL_N = 30;
const PERCH: V3[] = [[-9.2, 0, 7.5], [-8.1, 0, 7.8], [-10.4, 0, 7.6], [-7.2, 0, 7.4]]; // on the driftwood (y added from the log in gulls.ts)
export const DRIFT_LOG = { x: -8.8, z: 7.6, len: 6.5, r: 0.38, yaw: 0.25, y: 0.5 };
// heading of a circular path: tangent of (cos a * 1.15, sin a * .85) * sign(w)
const yaw0 = (a: number, w: number) => { const s = Math.sign(w); return Math.atan2(-Math.sin(a) * 1.15 * s, Math.cos(a) * 0.85 * s); };
const circle = (i: number, f: number): { p: V3; yaw: number; bank: number } => {
  const k = hsh(i, 1), rad = 20 + 26 * k + 4 * Math.sin(f * 0.01 + i), w = (0.0105 + 0.004 * hsh(i, 2)) * (i % 2 ? 1 : -1);
  const a = hsh(i, 3) * 6.283 + f * w;
  const cx = -2 + 12 * Math.sin(f * 0.0021 + i * 0.3), cz = 4 + 8 * Math.cos(f * 0.0017 + i * 0.5);
  const p: V3 = [cx + Math.cos(a) * rad * 1.15, 24 + 16 * hsh(i, 4) + 2.2 * Math.sin(f * 0.037 + i * 1.7), cz + Math.sin(a) * rad * 0.85];
  return { p, yaw: yaw0(a, w), bank: -0.5 * Math.sign(w) * (0.7 + 0.3 * Math.sin(f * 0.05 + i)) };
};
const FLEE_DIR = (i: number): V3 => { const a = (hsh(i, 6) - 0.5) * 1.1; return [Math.sin(a), 0.16, -Math.cos(a)]; };
export const gullAt = (i: number, f: number): GullPose => {
  const flapC = Math.sin(f * (0.34 + 0.05 * hsh(i, 7)) + i * 1.3);
  const c = circle(i, f);
  let pose: GullPose = { pos: c.p, yaw: c.yaw, bank: c.bank, flap: 0.55 * flapC + 0.15, mode: "circle", head: 0, scale: 1, vis: true, folded: 0 };
  // gliding: flap only in bursts
  const burst = 0.5 + 0.5 * Math.sin(f * 0.021 + i * 2.1); pose.flap = (burst > 0.62 ? 0.7 * flapC : 0.1 * Math.sin(f * 0.07 + i)) + 0.1;
  if (f >= 1860) return pose;
  if (i < 4 && f >= 534 && f < 660) { // perched on the driftwood (S6), take off at ~636
    const pp = PERCH[i], py = DRIFT_LOG.y + DRIFT_LOG.r + 0.18, t = f - (636 + i * 4);
    const head = Math.sin(f * 0.07 + i * 2) * 0.5 + (i === 1 && f >= 596 && f < 612 ? 0.0 : 0);
    if (t < 0) return { pos: [pp[0], py, pp[2]], yaw: -0.4 + 0.9 * i * 0.1 + Math.PI * 0.5 * 0 + Math.PI, bank: 0, flap: 0, mode: "perch", head, scale: 1, vis: true, folded: 1 };
    if (t < 26) { const u = smooth(t / 26), cp = circle(i, f).p; // flaps up and away
      return { pos: [lerp(pp[0], cp[0], u) + 0, lerp(py, cp[1], easeOut(t / 26)), lerp(pp[2], cp[2], u)], yaw: c.yaw, bank: c.bank * u, flap: 0.9 * Math.sin(f * 0.6), mode: "takeoff", head: 0, scale: 1, vis: true, folded: 0 };
    }
  }
  if (i === 4 && f >= 938 && f < 1002) { // lands on the whale's head (Two[963])
    const hx = WHALE.len / 2 - 1.6, land: V3 = [hx, 3.42, 0.15], t = (f - 938) / 28;
    if (f < 966) { const u = smooth(t), cp = circle(4, 938).p; const ex = 1 - u;
      return { pos: [lerp(cp[0], land[0] + 3.5 * ex, u), lerp(cp[1], land[1] + 4 * ex * ex, u), lerp(cp[2], land[2] - 5 * ex, u)], yaw: lerp(c.yaw, Math.PI * 0.5, u), bank: 0.2 * ex, flap: 0.8 * Math.sin(f * 0.5) * (0.3 + ex), mode: "land", head: 0, scale: 1, vis: true, folded: 0 };
    }
    return { pos: land, yaw: Math.PI * 0.5 - 0.5, bank: 0, flap: 0, mode: "perch", head: Math.sin(f * 0.09) * 0.4, scale: 1, vis: true, folded: 1 };
  }
  if (f >= BLAST_F) { // scared off: burst away over the sea, farther and farther
    const t = f - BLAST_F, d = FLEE_DIR(i);
    // burst away, then regroup into a tight readable flock ~120-180 m out over the sea (-z) at ~1350
    const s0 = circle(i, BLAST_F).p, F = 55 * (1 - Math.exp(-t / 16)) + 0.27 * t;
    const early: V3 = [s0[0] + d[0] * F * 1.6, 14 + s0[1] * 0.6 + d[1] * F, s0[2] + d[2] * F];
    const side = i % 2 ? 1 : -1, rank = Math.floor(i / 2) + 1, ox = side * rank * 7.5 + (hsh(i, 11) - 0.5) * 6, oy = (hsh(i, 12) - 0.5) * 18 + 4 * Math.sin(rank * 0.9), oz = rank * 7 + (hsh(i, 13) - 0.5) * 8; // loose V skein, trailing behind the lead
    const form: V3 = [ox + 8 * Math.sin(t * 0.006 + 1), 26 + oy + 3 * Math.sin(t * 0.03 + i), -F * 1.0 + oz - 20];
    const u = smooth(t / 90), p: V3 = [lerp(early[0], form[0], u), lerp(early[1], form[1], u), lerp(early[2], form[2], u)];
    return { pos: p, yaw: Math.PI + (1 - u) * (Math.atan2(d[0], d[2]) - Math.PI) + 0.08 * Math.sin(t * 0.04 + i), bank: 0.1 * Math.sin(t * 0.08 + i), flap: 0.55 * Math.sin(f * (0.3 + 0.08 * hsh(i, 7)) + i * 1.9) - 0.1, mode: "flee", head: 0, scale: 1 + F / 38, vis: f < 1400, folded: 0 };
  }
  return pose;
};
export const fleeing = (f: number) => f >= BLAST_F && f < 1860;
/** 2020 park: peaceful gulls (fixed perches, idle head turns) */
export const PARK_GULLS: V3[] = [[PARK_X + 1.3, 2.3, 8.3], [PARK_X - 1.6, 2.0, 7.8], [PARK_X + 9, 5.6, 14], [PARK_X - 6, 0.05, 3], [PARK_X - 5, 0.05, 2.2], [PARK_X + 4.5, 1.1, 4.5]];
/** a single feather drifting down over the beach (S12, 1314): returns null outside its life */
export const featherAt = (f: number): { pos: V3; rot: V3 } | null => {
  const t = f - 1296;
  if (t < 0 || t > 150) return null;
  const u = t / 150, y = lerp(26, 0.12, u ** 0.9 * 0.85 + 0.15 * u);
  return { pos: [-4 + 5 * Math.sin(t * 0.045) + t * 0.01, Math.max(0.12, y), -31 + 3 * Math.cos(t * 0.037)], rot: [0.5 * Math.sin(t * 0.11), t * 0.04, 0.9 * Math.sin(t * 0.07 + 1)] };
};

// ---------------------------------------------------------------- place / light helpers
export type Place = "beach" | "woods" | "dealer" | "park";
export const placeAt = (camX: number): Place => (camX > 4500 ? "park" : camX > 3500 ? "dealer" : camX > 2000 ? "woods" : "beach");
export const lightFor = (p: Place): "day" | "golden" => (p === "park" ? "golden" : "day");
