// usage: node scripts/events.mjs  -> out/events.json  (sound-worthy visual events: cuts, whips, kicks, whale, trucks, chalk, countdown, boom, chunk impacts ...)
import fs from "node:fs";
import * as esbuild from "esbuild";
fs.mkdirSync(".remotion-tmp", { recursive: true });
await esbuild.build({ entryPoints: ["src/scorch/story.ts"], bundle: true, format: "esm", platform: "node", outfile: ".remotion-tmp/story_b.mjs", logLevel: "error" });
const S = await import("../.remotion-tmp/story_b.mjs");
const { storyEvents, screenX } = S;
const r2 = (v) => Math.round(v * 100) / 100;
const ev = storyEvents();
for (const e of ev) {
  if (e.x === undefined && e.p) { const sx = screenX(Math.max(0, e.f), e.p); if (sx !== undefined) e.x = r2(sx); }
  if (e.x !== undefined) e.x = r2(e.x);
  if (e.p) e.p = e.p.map(r2);
}
ev.sort((a, b) => a.f - b.f || a.kind.localeCompare(b.kind));
fs.mkdirSync("out", { recursive: true });
fs.writeFileSync("out/events.json", JSON.stringify(ev, null, 1));
const by = {}; for (const e of ev) by[e.kind] = (by[e.kind] ?? 0) + 1;
console.log(ev.length, "events", JSON.stringify(by));
