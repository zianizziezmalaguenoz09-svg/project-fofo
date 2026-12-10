// usage: node scripts/events.mjs  -> out/events.json  (sound-worthy visual events, derived from story.ts + the ambient props)
import fs from "node:fs";
const S = await import("../src/scorch/story.ts");
const { SHOTS, camAt, shotAt, storyEvents, screenX } = S;
const ev = storyEvents();
const r2 = (v) => Math.round(v * 100) / 100;
// ---- sight lines (same construction as world.ts sightLines) for pigeon culling ----
const sight = [];
for (const s of SHOTS) if (s.place === "london" && s.id !== 18) for (let f = s.a - 4; f < s.b + 4; f += 3) {
  const c = camAt(s.id, Math.max(0, f)), o = c.pos;
  let fw = c.look.map((v, i) => v - o[i]); const len = Math.hypot(...fw); fw = fw.map((v) => v / len);
  const h = Math.hypot(fw[0], fw[2]) || 1, rt = [-fw[2] / h, 0, fw[0] / h];
  const up = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]];
  const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
  for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6]]) sight.push({ o, d: fw.map((v, i) => v + rt[i] * sx * tx + up[i] * sy * ty), len });
}
const inTheWay = (x0, x1, y0, y1, z0, z1) => {
  for (const { o, d, len } of sight) {
    let t0 = 0, t1 = len;
    for (const [oo, dd, a, b] of [[o[0], d[0], x0, x1], [o[1], d[1], y0, y1], [o[2], d[2], z0, z1]]) {
      if (Math.abs(dd) < 1e-9) { if (oo < a || oo > b) t0 = Infinity; continue; }
      const ta = (a - oo) / dd, tb = (b - oo) / dd;
      t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
    }
    if (t0 <= t1) return true;
  }
  return false;
};
// ---- pigeons (props/ambient.ts spots: x, z, takeoff frame) ----
for (const [x, z, fly] of [[-30, 5.4, 900], [-33, 5.7, 900], [-28.5, 5.2, 905], [25, 5.5, 1230], [27, 5.2, 1230], [-12, -6, 290], [41, -6.2, 1200], [43, -5.8, 1200], [-56, 5.2, 120]]) {
  if (inTheWay(x - 0.4, x + 0.4, 0, 0.5, z - 0.4, z + 0.4)) continue;
  ev.push({ f: fly, kind: "pigeon_takeoff", note: "pigeon flaps off (wing flaps for 70 f)", p: [x, 0.2, z] });
}
// ---- traffic (props/ambient.ts Traffic): vehicles run only inside their windows ----
const WIDE = [[79, 110], [835, 905], [1190, 1320]];
const VEH = [["gold car", -60, 0.36, 0.7, 1], ["red bus", 90, -0.30, 0.9, -1], ["maroon car", 40, -0.4, 0.8, -1], ["white car", -20, 0.33, 0.9, 1]];
const vx = (x0, v, f) => (((x0 + v * f + 90) % 180) + 180) % 180 - 90;
for (const [name, x0, v, z, dir] of VEH) for (const [a, b] of WIDE) {
  let best = null;
  for (let f = a; f < b; f++) {
    const c = camAt(shotAt(f).id, f), x = vx(x0, v, f), sx = screenX(f, [x, 0.8, z]);
    if (sx === undefined || Math.abs(sx) > 1.05) continue;
    const prev = vx(x0, v, f - 1), psx = screenX(f - 1, [prev, 0.8, z]);
    if (!best) best = { f, sx, first: f };
    best.last = f; best.lsx = sx;
    void c; void psx;
  }
  if (!best) continue;
  const mid = Math.round((best.first + best.last) / 2), mx = screenX(mid, [vx(x0, v, mid), 0.8, z]);
  const c = camAt(shotAt(mid).id, mid), d = c.look.map((q, i) => q - c.pos[i]), h = Math.hypot(d[0], d[2]) || 1, rt = [-d[2] / h, 0, d[0] / h];
  const side = dir * (rt[0]) > 0 ? "left-to-right" : "right-to-left";
  ev.push({ f: best.first, kind: "traffic_enter", note: `${name} enters frame, ${side}`, x: r2(best.sx), dir: side });
  ev.push({ f: mid, kind: "traffic_pass", note: `${name} passes (${side}, ${v > 0 ? "+x" : "-x"} lane z ${z})`, x: r2(mx ?? 0), dir: side });
  ev.push({ f: best.last, kind: "traffic_exit", note: `${name} leaves frame, ${side}`, x: r2(best.lsx), dir: side });
}
// ---- screen x for everything that has a world position ----
for (const e of ev) {
  if (e.x === undefined && e.p) { const sx = screenX(Math.max(0, e.f), e.p); if (sx !== undefined) e.x = r2(sx); }
  if (e.p) e.p = e.p.map(r2);
}
ev.sort((a, b) => a.f - b.f || a.kind.localeCompare(b.kind));
fs.mkdirSync("out", { recursive: true });
fs.writeFileSync("out/events.json", JSON.stringify(ev, null, 1));
const by = {}; for (const e of ev) by[e.kind] = (by[e.kind] ?? 0) + 1;
console.log(ev.length, "events", JSON.stringify(by));
