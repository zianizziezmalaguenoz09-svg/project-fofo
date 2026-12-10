// Subject table: what the narration is talking about, frame by frame (PLAN.md "Hero"). heroAt(f) returns the world position of the
// subject, a radius (metres, scene-space) and a boost (0..1.5 strength of the spotlight/vignette). Inside a shot the point glides between
// subjects over EASE frames (smootherstep); at a camera cut (c: true) it jumps. Frames >= 1857 equal frame 0 (loop).
import { V3, smooth, lerp, PARK_X, WOODS_X, DEAL_X } from "./story";
import { chunkPos } from "./props/blast";
import { sandY, featherAt, gullAt, whaleAt } from "./props/state";

export type Hero = { pos: V3; radius: number; boost: number };
type Seg = { f: number; c?: boolean; r: number; b?: number; p: (f: number) => V3 };
const K = (x: number, y: number, z: number) => () => [x, y + (Math.abs(x) < 1500 && z > 4 && z < 120 ? sandY(x, z) : 0), z] as V3;
const EASE = 14;
const flock = (f: number): V3 => {
  let x = 0, y = 0, z = 0, n = 0;
  for (let i = 0; i < 16; i++) { const g = gullAt(i, f); if (g.vis) { x += g.pos[0]; y += g.pos[1]; z += g.pos[2]; n++; } }
  return n ? [x / n, y / n, z / n] : [0, 60, -250];
};
const whaleNow = (f: number): V3 => { const w = whaleAt(f); return [0, w.y + 1.5, w.z]; };
const feather = (f: number): V3 => featherAt(f)?.pos ?? [-2, 14, 10];
const TABLE: Seg[] = [
  { f: 0, c: true, r: 4.2, b: 1.1, p: K(0.5, 1.7, 1.2) },                           // whale + crates + fuse (loop frame 0)
  { f: 77, c: true, r: 1.7, b: 1.2, p: K(-2.4, 1.4, 3.1) },                         // dynamite crates
  { f: 100, c: true, r: 6, p: whaleNow },                                           // whale arriving in the surf
  { f: 154, c: true, r: 2.8, p: K(5.6, 2.4, 0.2) },                                 // sperm whale head
  { f: 178, c: true, r: 5.5, p: K(0, 1.6, 2) },                                     // forty-five feet: the length
  { f: 213, c: true, r: 4.5, b: 1.15, p: K(0.5, 1.2, 0.5) },                        // eight tons: the thump
  { f: 245, c: true, r: 6, p: K(2, 1.6, -1) },                                      // washes up on the beach
  { f: 266, r: 14, p: K(-6, 3, 40) },                                               // ... Florence
  { f: 300, c: true, r: 2.3, b: 1.1, p: K(5.2, 2.4, 0.2) },                         // it stinks: head
  { f: 326, c: true, r: 2.3, p: K(8.7, 1.5, 5.6) },                                 // pinched noses
  { f: 362, c: true, r: 9, p: K(-24, 1.6, 18) },                                    // trucks roll in
  { f: 395, c: true, r: 3.6, p: K(-12, 1.2, 27) },                                  // pickup
  { f: 415, c: true, r: 1.7, b: 1.15, p: K(-9.6, 1.3, 23.8) },                      // Thornton hero intro
  { f: 460, c: true, r: 0.75, b: 1.2, p: K(-9.6, 1.6, 23.8) },                      // why him: face
  { f: 480, c: true, r: 1.7, b: 1.1, p: K(WOODS_X + 0.4, 1.3, 1.2) },               // boss in the woods
  { f: 520, c: true, r: 2.8, p: K(-14, 1.7, 39.5) },                                // chalkboard + Thornton
  { f: 550, c: true, r: 1.7, b: 1.1, p: K(-15, 1.9, 40) },                          // doodles
  { f: 606, c: true, r: 2.1, p: K(-8.8, 1.3, 7.6) },                                // gulls on the driftwood
  { f: 660, c: true, r: 1.4, p: K(-2, 1.7, 61.5) },                                 // veteran
  { f: 740, c: true, r: 2.8, b: 1.1, p: K(-2.4, 1.4, 3.1) },                        // twenty cases
  { f: 770, c: true, r: 1.1, b: 1.1, p: K(-2, 1.7, 61.5) },                         // twenty sticks
  { f: 808, c: true, r: 2.8, p: K(-2.8, 1.5, 11) },                                 // nobody listens: veteran face-palm + Thornton + workers
  { f: 830, c: true, r: 4.5, p: K(20.5, 2, 55) },                                   // TV crew
  { f: 847, c: true, r: 1.2, b: 1.1, p: K(20, 2.3, 55) },                           // 16 mm camera
  { f: 866, c: true, r: 1.3, p: K(22.6, 1.8, 54.3) },                               // reporter
  { f: 897, c: true, r: 16, p: K(2, 3, 68) },                                       // the crowd steps back
  { f: 941, c: true, r: 0.9, b: 1.15, p: K(-10, 1.0, 70.2) },                       // Three: plunger
  { f: 963, c: true, r: 1.9, b: 1.15, p: K(5.5, 3.4, 0.2) },                        // Two: whale + gull
  { f: 982, c: true, r: 0.55, b: 1.3, p: K(-10, 1.15, 70.3) },                      // One: the hand
  { f: 1000, c: true, r: 16, b: 1.4, p: K(0.5, 4, 1.5) },                           // BOOM: blast core
  { f: 1021, r: 30, b: 1.3, p: K(0, 40, 0) },                                       // sand, smoke and whale go straight up
  { f: 1100, c: true, r: 18, p: K(-2, 18, 66) },                                    // raining blubber: falling chunks
  { f: 1112, c: true, r: 2.2, b: 1.1, p: K(-15.5, 2.4, 68.4) },                     // umbrella lady
  { f: 1126, c: true, r: 12, p: K(-1, 4, 70) },                                     // splats on the crowd zone
  { f: 1147, c: true, r: 7, b: 1.15, p: (f) => chunkPos(0, f) },                    // big chunk flies inland
  { f: 1209, c: true, r: 5.5, b: 1.2, p: (f) => { const c = chunkPos(0, f); return [lerp(c[0], -9, 0.4), Math.max(c[1], 2.2), c[2]]; } }, // the lot chunk
  { f: 1245, c: true, r: 12, p: K(-1, 1.5, 62) },                                   // everybody runs
  { f: 1280, c: true, r: 30, p: K(0, 22, -30) },                                    // empty sky
  { f: 1308, c: true, r: 3.5, b: 1.1, p: feather },                                 // the feather
  { f: 1336, c: true, r: 40, p: flock },                                            // flock far out to sea
  { f: 1375, c: true, r: 9, p: K(1.2, 2, 6) },                                      // crater whale
  { f: 1440, c: true, r: 1.5, b: 1.15, p: K(-9, 1.55, 64) },                        // Thornton, blubber
  { f: 1495, c: true, r: 22, b: 1.0, p: K(PARK_X + 1, 2.6, 14) },                   // the park
  { f: 1527, r: 22, p: K(PARK_X + 1, 3, 10) },
  { f: 1568, c: true, r: 3.4, b: 1.15, p: K(PARK_X, 1.6, 8) },                      // plaque
  { f: 1625, c: true, r: 2.6, b: 1.1, p: K(0, 1.3, 245) },                          // new car
  { f: 1659, c: true, r: 3.2, b: 1.15, p: K(0, 1.4, 245) },                         // chunk lands on the roof
  { f: 1683, c: true, r: 2.2, b: 1.2, p: K(0, 1.3, 245) },                          // smashed roof
  { f: 1708, c: true, r: 3, p: K(-4, 1.5, 243) },                                   // owner runs in
  { f: 1726, c: true, r: 1.3, p: K(-3.4, 1.5, 242.4) },                             // owner devastated
  { f: 1735, c: true, r: 2.6, p: K(DEAL_X + 0.1, 1.4, 0.2) },                       // dealership
  { f: 1764, c: true, r: 1.2, b: 1.1, p: K(DEAL_X + 0.1, 1.35, 0.3) },              // the keys
  { f: 1796, c: true, r: 12, p: K(DEAL_X + 2, 8, 46) },                             // balloons / mascot reveal
  { f: 1818, c: true, r: 6.5, b: 1.2, p: K(DEAL_X + 2, 8, 46) },                    // mascot
  { f: 1857, c: true, r: 4.2, b: 1.1, p: K(0.5, 1.7, 1.2) },                        // whale again: frame 0 (loop)
];
export const heroAt = (f: number): Hero => {
  let i = 0; while (i + 1 < TABLE.length && f >= TABLE[i + 1].f) i++;
  const s = TABLE[i], p = s.p(f), b = s.b ?? 1;
  if (!s.c && i > 0) { // eased move from the previous subject (same shot)
    const q = TABLE[i - 1], u = smooth((f - s.f) / EASE), pq = q.p(f), bq = q.b ?? 1;
    return { pos: [pq[0] + (p[0] - pq[0]) * u, pq[1] + (p[1] - pq[1]) * u, pq[2] + (p[2] - pq[2]) * u], radius: q.r + (s.r - q.r) * u, boost: bq + (b - bq) * u };
  }
  return { pos: p, radius: s.r, boost: b };
};
