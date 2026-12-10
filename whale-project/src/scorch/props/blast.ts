// EXPLOSION MATH: deterministic seeded ballistic blubber chunks + fireball/smoke/sand/shockwave timelines. Pure functions of f.
// Query API (for the story agent): chunkInfo(id,f) / chunkPos(id,f), CHUNKS[id].landF/landPos, heroChunkLot(f), carChunk(f),
// explosionAt(f) (core radius, fire, smoke height...), crowdRain() (ids landing on the dune crowd zone), lotStream() (ids landing in the lot).
import { BLAST_F, BLAST_P, V3, hsh, lerp, smooth, clamp01, sandY, ROOF_Y, NEWCAR_P, carCrushAt } from "./state";

export const G = 9.8 / 900; // m / frame^2
export const HERO_ID = 0;
export type Chunk = { id: number; size: number; kind: "hero" | "big" | "crowd" | "dune" | "lot" | "near" | "shard"; p0: V3; t0: number; landPos: V3; landF: number; segs: Seg[]; spin: V3; tau: number; fat: number; variant: number };
type Seg = { f0: number; f1: number; p: V3; v: V3; grav: boolean }; // p at f0, v per frame; ballistic until f1

const NCH = 184;
export const CHUNKS: Chunk[] = [];

const build = () => {
  const mk = (id: number, kind: Chunk["kind"], size: number, tx: number, tz: number, T: number, delay = 0) => {
    const r = (s: number) => hsh(id, s);
    const p0: V3 = [BLAST_P[0] + (r(1) - 0.5) * 9, BLAST_P[1] + (r(2) - 0.4) * 2.2, BLAST_P[2] + (r(3) - 0.5) * 2.5];
    const gy = sandY(tx, tz) + size * 0.36;
    const t0 = BLAST_F + delay;
    const v: V3 = [(tx - p0[0]) / T, (gy - p0[1] + 0.5 * G * T * T) / T, (tz - p0[2]) / T];
    const segs: Seg[] = [{ f0: t0, f1: t0 + T, p: p0, v, grav: true }];
    // bounces on the ground height of the landing point (flat approximation)
    let pos: V3 = [tx, gy, tz], vel: V3 = [v[0], v[1] - G * T, v[2]], f = t0 + T, e = 0.34 + 0.12 * r(8);
    for (let b = 0; b < 3; b++) {
      const vy = -vel[1] * e;
      if (vy < 0.025) break;
      const dur = (2 * vy) / G, hv = 0.5 - 0.1 * b;
      const v2: V3 = [vel[0] * hv, vy, vel[2] * hv];
      segs.push({ f0: f, f1: f + dur, p: pos, v: v2, grav: true });
      pos = [pos[0] + v2[0] * dur, gy, pos[2] + v2[2] * dur]; f += dur; vel = [v2[0], v2[1] - G * dur, v2[2]]; e *= 0.6;
    }
    // final slide to a stop
    const sl = 14 + 10 * r(9);
    segs.push({ f0: f, f1: f + sl, p: pos, v: [vel[0] * 0.18, 0, vel[2] * 0.18], grav: false });
    const last = segs[segs.length - 1], end: V3 = [last.p[0] + last.v[0] * sl * 0.5, gy, last.p[2] + last.v[2] * sl * 0.5];
    segs.push({ f0: f + sl, f1: 1e9, p: end, v: [0, 0, 0], grav: false });
    CHUNKS.push({ id, size, kind, p0, t0, landPos: [tx, gy, tz], landF: t0 + T, segs, spin: [(r(4) - 0.5) * 0.5, (r(5) - 0.5) * 0.5, (r(6) - 0.5) * 0.5], tau: T * 0.45, fat: r(7), variant: Math.floor(r(10) * 3) });
  };
  let id = 0;
  mk(id++, "hero", 2.7, -9, 238, 216);                            // the big one: lands in the lot at frame 1218
  // big pieces
  mk(id++, "big", 2.1, 8, 66, 104, 1); mk(id++, "big", 1.9, -26, 74, 114, 2); mk(id++, "big", 2.3, 30, 132, 168, 1); mk(id++, "big", 1.8, -34, 188, 190, 2);
  mk(id++, "big", 2.0, 14, 58, 98, 0);
  // crowd rain (z 56..84), landing frames ~1098-1135
  for (let i = 0; i < 38; i++) mk(id++, "crowd", 0.35 + 0.9 * hsh(id, 11) ** 1.6, -46 + 92 * hsh(id, 12), 56 + 28 * hsh(id, 13), 96 + Math.round(34 * hsh(id, 14)), Math.round(3 * hsh(id, 15)));
  // dunes and scrub
  for (let i = 0; i < 42; i++) mk(id++, "dune", 0.3 + 0.85 * hsh(id, 11) ** 1.6, -70 + 140 * hsh(id, 12), 92 + 116 * hsh(id, 13), 124 + Math.round(76 * hsh(id, 14)), Math.round(3 * hsh(id, 15)));
  // the stream into the parking lot, landing frames 1140-1235
  for (let i = 0; i < 34; i++) mk(id++, "lot", 0.3 + 0.95 * hsh(id, 11) ** 1.5, -54 + 108 * hsh(id, 12), 222 + 48 * hsh(id, 13), 140 + Math.round(92 * hsh(id, 14)), Math.round(3 * hsh(id, 15)));
  // near beach pieces and shards
  for (let i = 0; i < 38; i++) mk(id++, "near", 0.25 + 0.7 * hsh(id, 11) ** 1.5, -34 + 68 * hsh(id, 12), -10 + 52 * hsh(id, 13), 40 + Math.round(60 * hsh(id, 14)), Math.round(2 * hsh(id, 15)));
  while (id < NCH) mk(id++, "shard", 0.2 + 0.3 * hsh(id, 11), -16 + 32 * hsh(id, 12), -6 + 22 * hsh(id, 13), 26 + Math.round(34 * hsh(id, 14)), 0);
};
build();
export const CHUNK_N = CHUNKS.length;

export type ChunkInfo = { id: number; vis: boolean; pos: V3; rot: V3; scale: V3; airborne: boolean; landed: boolean; speed: number };
/** full pose of a chunk: position (centre), euler rotation, non-uniform scale (size + squash/stretch), airborne flag */
export const chunkInfo = (id: number, f: number): ChunkInfo => {
  const c = CHUNKS[id];
  if (f < c.t0) return { id, vis: false, pos: c.p0, rot: [0, 0, 0], scale: [0, 0, 0], airborne: false, landed: false, speed: 0 };
  let s = c.segs[0];
  for (const q of c.segs) { if (f >= q.f0) s = q; else break; }
  const dt = f - s.f0, pos: V3 = [s.p[0] + s.v[0] * dt, s.p[1] + s.v[1] * dt - (s.grav ? 0.5 * G * dt * dt : 0), s.p[2] + s.v[2] * dt];
  const isSlide = !s.grav;
  if (isSlide) pos[1] = c.landPos[1];
  const airborne = s.grav;
  const age = f - c.t0, k = c.tau * (1 - Math.exp(-age / c.tau));
  const rot: V3 = [c.spin[0] * k * 6, c.spin[1] * k * 6, c.spin[2] * k * 6];
  // squash on every impact (decays in 6 f), flattened at rest
  let sq = 1, st = 1;
  for (const q of c.segs.slice(1)) {
    const u = f - q.f0;
    if (u >= 0 && u < 9) { const a = Math.exp(-u / 3.2) * (0.5 - 0.12 * (q.f0 - c.landF > 5 ? 1 : 0)); sq -= a * Math.cos(u * 0.4) * 0.7; st += a * 0.45; }
  }
  const rest = smooth((f - (c.segs[c.segs.length - 2].f0)) / 24);
  const flat = lerp(1, 0.62 + 0.15 * c.fat, rest);
  const sy = Math.max(0.35, sq) * flat, sxz = st * lerp(1, 1.12, rest);
  const sz = c.size * 0.5;
  const out: ChunkInfo = { id, vis: true, pos: [pos[0], pos[1] - (1 - flat) * sz * 0.35, pos[2]], rot, scale: [sz * sxz, sz * sy, sz * sxz], airborne, landed: f >= c.landF, speed: Math.hypot(s.v[0], s.v[1] - (s.grav ? G * dt : 0), s.v[2]) };
  return out;
};
export const chunkPos = (id: number, f: number): V3 => chunkInfo(id, f).pos;
/** the big chunk that lands in the parking lot (id 0): position/rotation/scale at frame f; lands at heroLandFrame */
export const heroChunkLot = (f: number): ChunkInfo => chunkInfo(HERO_ID, f);
export const heroLandFrame = () => CHUNKS[HERO_ID].landF;
export const heroLandPos = (): V3 => CHUNKS[HERO_ID].landPos;
export const crowdRain = () => CHUNKS.filter((c) => c.kind === "crowd" || c.kind === "big").map((c) => c.id);
export const lotStream = () => CHUNKS.filter((c) => c.kind === "lot" || c.kind === "hero").map((c) => c.id);

// ---------------------------------------------------------------- the hero car chunk (lands on the new car's roof at 1682)
export const CARCHUNK = { fall0: 1640, hit: 1682, from: [-2.2, 46, 233] as V3, size: 2.5 };
export type CarChunk = { vis: boolean; pos: V3; rot: V3; scale: V3; impact: boolean };
export const carChunk = (f: number): CarChunk => {
  const { fall0, hit, from, size } = CARCHUNK, t = f - fall0;
  if (f < fall0 - 2) return { vis: false, pos: from, rot: [0, 0, 0], scale: [0, 0, 0], impact: false };
  const hs = size * 0.5, rx = NEWCAR_P[0] + 0.2, rz = NEWCAR_P[2] + 0.25;
  if (f < hit) {
    const u = t / (hit - fall0), yy = lerp(ROOF_Y + hs * 0.55, from[1], 1 - u * u);
    const sy = 1 + 0.12 * u * u; // stretch as it speeds up
    return { vis: true, pos: [lerp(from[0], rx, u * (2 - u) * 0.6 + u * 0.4), yy, lerp(from[2], rz, u * (2 - u) * 0.6 + u * 0.4)], rot: [t * 0.06, t * 0.045, t * 0.03], scale: [hs / Math.sqrt(sy), hs * sy, hs / Math.sqrt(sy)], impact: false };
  }
  const u = f - hit, roof = ROOF_Y - 0.5 * carCrushAt(f);
  const sq = 0.5 + 0.5 * (1 - Math.exp(-u / 6)) * 0.4 + 0.35 * Math.exp(-u / 5) * Math.cos(u * 0.55);
  const sl = smooth((u - 6) / 70) * 0.9;
  const sh = 0.55 + 0.45 * Math.exp(-u / 20) * 0.5;
  return { vis: true, pos: [rx + sl, roof + hs * sq * 0.75, rz + 0.1 * sl], rot: [0.06 * (1 - Math.exp(-u / 20)), 0.7 + 0.002 * u, -0.08 * sl], scale: [hs * (1.2 + 0.35 * (1 - sq)) * (1 + 0.1 * sl), hs * Math.max(0.35, sq) * sh / 0.7, hs * (1.2 + 0.35 * (1 - sq)) * (1 + 0.1 * sl)], impact: true };
};

// ---------------------------------------------------------------- fire / smoke / sand / shock timeline
export type Explosion = { t: number; flash: number; fireR: number; fireK: number; shockR: number; shockA: number; smokeTop: number; sandTop: number; active: boolean };
/** t = frames since boom; fireR = fireball radius (m), fireK = fireball brightness 0..1, shockR = ground shock ring radius (m), smokeTop/sandTop = column top heights (m) */
export const explosionAt = (f: number): Explosion => {
  const t = f - BLAST_F;
  if (t < 0) return { t, flash: 0, fireR: 0, fireK: 0, shockR: 0, shockA: 0, smokeTop: 0, sandTop: 0, active: false };
  const fireR = 12 * (1 - Math.exp(-t / 6)) * (t < 28 ? 1 : Math.max(0, 1 - (t - 28) / 26));
  const fireK = t < 3 ? 1 : Math.max(0, 1 - (t - 3) / 40);
  const shockR = 150 * (1 - Math.exp(-t / 20));
  return { t, flash: t < 4 ? [1, 0.75, 0.45, 0.2][t] : 0, fireR, fireK, shockR, shockA: Math.max(0, 1 - t / 46), smokeTop: 30 + 120 * (1 - Math.exp(-t / 55)), sandTop: 82 * Math.sin(Math.min(1, t / 70) * Math.PI / 2), active: t < 520 };
};
