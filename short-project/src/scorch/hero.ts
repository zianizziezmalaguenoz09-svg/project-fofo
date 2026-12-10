// Subject table: what the narration is talking about, frame by frame (PLAN.md shot list). heroAt(f) returns the world
// position of the subject, a radius (metres, scene-space) and a boost (0..1.5 strength of the spotlight/vignette).
// Inside a shot the point glides between subjects over EASE frames (smootherstep); at a camera cut (c: true) it jumps.
import { CAR_X, CAR_Z, KID_X, KID_WALL_Z, SPOT, ARCH, PAN, SHOP, VG, SHOTS, MODEL, martin3X, envAt, shotAt, clamp01, smooth, easeOut, V3 } from "./story";

export type Hero = { pos: V3; radius: number; boost: number };
type Seg = { f: number; c?: boolean; r: number; b?: number; p: (f: number) => V3 };
const K = (x: number, y: number, z: number) => () => [x, y, z] as V3;
const EASE = 14;
const carNow = (f: number): V3 => [CAR_X - 28 * (1 - easeOut(clamp01((f - 110) / 35))), 0.8, CAR_Z];
const TABLE: Seg[] = [
  { f: 0, c: true, r: 0.55, b: 1.2, p: K(CAR_X + 0.95, 0.98, CAR_Z + 0.98) },     // wing mirror in the beam
  { f: 34, c: true, r: 16, p: K(-2, 42, -12) },                                    // tower looming
  { f: 60, c: true, r: 2.6, p: K(CAR_X, 0.7, CAR_Z) },                             // car side
  { f: 79, c: true, r: 7, p: K(CAR_X + 2, 0.3, -3) },                              // beam strip between car and tower
  { f: 110, c: true, r: 2.6, p: carNow },                                          // car glides in
  { f: 148, r: 1.3, p: K(CAR_X - 0.9, 1.3, -1.0) },                                // Martin steps out
  { f: 193, c: true, r: 22, p: K(0, 56, -12) },                                    // tilt up the facade
  { f: 240, c: true, r: 10, p: K(-1, 103, -14) },                                  // crane + exposed top
  { f: 280, c: true, r: 1.2, p: (f) => [martin3X(f), 1.3, -5.6] },                 // Martin strolls
  { f: 362, c: true, r: 0.5, b: 1.2, p: K(CAR_X + 0.95, 0.98, CAR_Z + 0.98) },     // mirror drooping
  { f: 425, c: true, r: 0.8, p: K(CAR_X + 2.45, 0.5, CAR_Z) },                     // badge
  { f: 474, c: true, r: 2.6, p: K(CAR_X + 1, 0.9, CAR_Z - 0.3) },                  // panels
  { f: 535, c: true, r: 1.6, p: K(SHOP.x, 1.3, SHOP.z - 0.6) },                    // barber + customer
  { f: 562, c: true, r: 1.1, b: 1.1, p: K(SHOP.x, 0.1, 8.5) },                     // carpet scorching
  { f: 630, c: true, r: 1.4, p: K(12.2, 1.2, -5.3) },                              // reporter
  { f: 650, c: true, r: 0.9, p: K(10.3, 1.0, -5.4) },                              // cracking the egg
  { f: 704, c: true, r: 1.0, b: 1.2, p: K(PAN[0], 0.1, PAN[2]) },                  // pan on the pavement
  { f: 766, c: true, r: 2.4, p: K(9.7, 1.45, -5.3) },                              // Martin + reporter look up
  { f: 787, r: 20, p: K(1, 58, -13) },                                             // up the beam to the tower
  { f: 835, c: true, r: 30, p: K(0, 45, -14) },                                    // concave plan
  { f: 905, c: true, r: 4.5, b: 1.1, p: K(-33.5, 6, -6) },                         // giant spoon
  { f: 963, c: true, r: 10, p: K(-1, 26, -12) },                                   // glass panes
  { f: 1006, c: true, r: 1.7, p: K(KID_X + 0.3, 1.9, KID_WALL_Z + 3) },            // kid with mirror
  { f: 1045, c: true, r: 1.6, b: 1.1, p: K(KID_X + 0.8, 3.2, KID_WALL_Z) },        // spot on the wall
  { f: 1060, c: true, r: 0.6, b: 1.1, p: K(KID_X + 0.2, 1.55, KID_WALL_Z + 4.4) }, // mirror glint
  { f: 1084, c: true, r: 3, p: K(SPOT[0], 2.4, 35.5) },                            // mirror crowd
  { f: 1101, r: 11, p: K(SPOT[0] - 1, 2.4, 32) },                                  // reveal the grandstand
  { f: 1141, c: true, r: 4, b: 1.2, p: K(SPOT[0], 0.5, SPOT[2]) },                 // the parking spot
  { f: 1190, c: true, r: 30, p: K(0, 40, -14) },                                   // curved face
  { f: 1278, r: 8, b: 1.2, p: (f) => [envAt(11, f).stripX, 0.2, -3] },             // squeezed strip
  { f: 1320, c: true, r: 3.2, b: 1.2, p: K(CAR_X + 1.6, 0.3, CAR_Z - 0.5) },       // burning strip CU
  { f: 1360, c: true, r: 6, p: K(14.1, 3, -6) },                                   // Londoners
  { f: 1426, c: true, r: 2.2, p: K(-0.8, 1.35, -5.3) },                            // developers + Martin
  { f: 1490, c: true, r: 24, p: K(0, 54, -14) },                                   // sunshade fins
  { f: 1558, c: true, r: 1.3, p: K(ARCH[0], 1.45, ARCH[2]) },                      // architect
  { f: 1660, c: true, r: 30, p: K(VG.x, 16, -30) },                                // Vegas hotel
  { f: 1745, c: true, r: 1.4, b: 1.1, p: K(VG.x + 4.1, 1.15, 5.4) },               // sunbather
  { f: 1783, c: true, r: 2.2, p: K(VG.x + 3, 1.6, 8.4) },                          // leaps up
  { f: 1796, c: true, r: 5.5, b: 1.2, p: K(VG.x + 3.6, 1, 8) },                    // splash
  { f: 1815, c: true, r: 2.4, b: 1.1, p: K(VG.x + 3.6, 1.1, 11) },                  // sunbather bursts out of the pool
  { f: 1838, c: true, r: 1.2, p: K(VG.x + 3.6, 1.45, 11) },                         // puzzled face
  { f: 1853, r: 2.6, p: K(VG.x + 4.0, 1.3, 11.5) },                                   // the worker and the cord
  { f: 1871, r: 3.2, b: 1.15, p: K(VG.x + 3.8, 2.2, 11.5) },                          // the giant parasol
  { f: 1884, r: 5, b: 1.2, p: K(VG.x + 4, 10.5, 2) },                                // the smoking parasol top
  { f: 1900, c: true, r: 1.3, p: K(ARCH[0] + 0.2, 1.5, ARCH[2]) },                  // architect, model in hand
  { f: 1926, r: 0.32, b: 1.25, p: K(MODEL.p[0], MODEL.p[1] + 0.27, MODEL.p[2] - 0.05) }, // the model's curved face
  { f: 1946, c: true, r: 0.32 / MODEL.s, b: 1.25, p: K(0, 0.27 / MODEL.s, -14) },   // match cut: the real tower face
  { f: 1952, r: 0.55, b: 1.2, p: K(CAR_X + 0.95, 0.98, CAR_Z + 0.98) },             // glide down to the wing mirror = frame 0 (loop)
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
void SHOTS; void shotAt;
