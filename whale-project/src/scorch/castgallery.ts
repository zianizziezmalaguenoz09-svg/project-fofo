// Cast gallery: draws character cards on a plain 2D canvas (no three.js scene) so outfits / poses / expressions can be reviewed.
// Used by the gallery script (esbuild -> headless Chrome screenshot). Not imported by the film.
import * as THREE from "three";
import { Pen } from "./toon";
import { beginStage, placeCharacter, CharSpec, CamInfo, Place, CHAR_IDS, stage } from "./cast";

const cam: CamInfo = { pos: new THREE.Vector3(0, 1.2, 4), right: new THREE.Vector3(1, 0, 0), sun: new THREE.Vector3(0.5, 0.75, -0.4) };
export type Cell = { spec: Omit<CharSpec, "x" | "z"> & { x?: number; z?: number }; label?: string; f?: number };
const cellPlace = (c: Cell): Place | null => {
  const st = beginStage(c.f ?? 100, "day", cam);
  const p = placeCharacter(cam, st, { x: 0, z: 0, y: 0, shadow: false, ...c.spec });
  return p;
};
/** draw cells in a grid; cw x ch px per cell */
export const drawGrid = (cv: HTMLCanvasElement, cells: Cell[], cols: number, cw: number, ch: number, bg = "#bfe3f5") => {
  const rows = Math.ceil(cells.length / cols);
  cv.width = cols * cw; cv.height = rows * ch;
  const g = cv.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  const k = Math.min(cw / 600, ch / 1040);
  cells.forEach((c, i) => {
    const ox = (i % cols) * cw, oy = Math.floor(i / cols) * ch;
    g.fillStyle = i % 2 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.04)"; g.fillRect(ox, oy, cw, ch);
    g.fillStyle = "#e8d9a8"; g.fillRect(ox, oy + ch - 24 * k * 1.0 - 4, cw, 30);
    const pl = cellPlace(c);
    if (pl) {
      g.save();
      const sx = (pl.sx ?? 1) * (pl.scale ?? 1), sy = (pl.sy ?? 1) * (pl.scale ?? 1);
      g.translate(ox + cw / 2, oy + ch - 40 * k);
      if (pl.mirror) g.scale(-1, 1);
      g.rotate(pl.roll ?? 0);
      g.scale(k * sx, k * sy);
      g.translate(-300, -975);
      pl.draw(new Pen(g));
      g.restore();
    }
    g.fillStyle = "#222"; g.font = `${Math.max(11, Math.round(cw / 14))}px Arial`; g.textAlign = "center";
    g.fillText(c.label ?? c.spec.id, ox + cw / 2, oy + ch - 6);
  });
};
export const sheets: Record<string, () => { cells: Cell[]; cols: number; cw: number; ch: number }> = {
  roster: () => ({ cols: 7, cw: 300, ch: 520, cells: ["thornton", "thornton_blubber", "boss", "veteran", "reporter", "cameraman", "worker0", "worker1", "worker2", "worker3", "owner", "salesman", "lady"].map((id) => ({ spec: { id, pose: id === "boss" ? "idle" : "idle" } })) }),
  crowd: () => ({ cols: 12, cw: 170, ch: 300, cells: CHAR_IDS.filter((i) => i.startsWith("crowd")).slice(0, 48).map((id) => ({ spec: { id }, label: id.slice(5) })) }),
  visitors: () => ({ cols: 8, cw: 220, ch: 380, cells: CHAR_IDS.filter((i) => i.startsWith("visitor")).map((id) => ({ spec: { id }, label: id.slice(7) })) }),
  poses: () => ({ cols: 8, cw: 250, ch: 430, cells: [
    { spec: { id: "thornton", pose: "idle" } },
    { spec: { id: "thornton", pose: "grin", t: 6 } },
    { spec: { id: "thornton", pose: "confident", t: 12 } },
    { spec: { id: "veteran", pose: "skeptical", t: 12 } },
    { spec: { id: "veteran", pose: "headshake", t: 7 }, label: "headshake t7" },
    { spec: { id: "veteran", pose: "headshake", t: 10 }, label: "headshake t10" },
    { spec: { id: "veteran", pose: "facepalm", t: 14 } },
    { spec: { id: "crowd1", pose: "pinch", t: 22 }, label: "pinch/gag" },
    { spec: { id: "crowd0", pose: "shock", t: 5 } },
    { spec: { id: "crowd3", pose: "scream", t: 9 } },
    { spec: { id: "crowd2", pose: "run", t: 4 }, label: "run front" },
    { spec: { id: "crowd5", pose: "run", t: 11 }, label: "run front 2" },
    { spec: { id: "crowd9", pose: "run", t: 7, dir: [1, 0] }, label: "run side" },
    { spec: { id: "thornton_blubber", pose: "thumbsup", t: 14 } },
    { spec: { id: "thornton_blubber", pose: "thumbsup", t: 5 }, label: "thumbs t5 overshoot" },
    { spec: { id: "owner", pose: "proud", t: 14, props: { R: { k: "keys", t: 0.2, r: 1 } } } },
    { spec: { id: "owner", pose: "devastated", t: 22 } },
    { spec: { id: "crowd4", pose: "lookup", t: 14 } },
    { spec: { id: "lady", pose: "umbrella", t: -1 }, label: "umbrella closed" },
    { spec: { id: "lady", pose: "umbrella", t: 4 }, label: "umbrella popping" },
    { spec: { id: "lady", pose: "umbrella", t: 12 }, label: "umbrella open" },
    { spec: { id: "visitor0", pose: "selfie", t: 14 } },
    { spec: { id: "visitor2", pose: "wave", t: 4 } },
    { spec: { id: "veteran", pose: "point", t: 12, props: { R: { k: "dynamite", r: 1 } } }, label: "20 sticks" },
    { spec: { id: "worker0", pose: "idle" }, label: "shovel" },
    { spec: { id: "worker2", pose: "walk", t: 5, props: { R: { k: "crate" }, L: { k: "crate2" } } }, label: "crate" },
    { spec: { id: "reporter", pose: "talk", t: 2 } },
    { spec: { id: "boss", pose: "binoculars", t: 14 } },
    { spec: { id: "boss", pose: "idle", props: { R: { k: "duckcall" } } }, label: "boss duck call" },
    { spec: { id: "thornton", pose: "turnaway" }, label: "back view" },
    { spec: { id: "cameraman", pose: "flinch", t: 8 } },
    { spec: { id: "thornton", pose: "plunge", t: 12 } },
  ] }),
};
sheets.extras = () => ({ cols: 8, cw: 250, ch: 430, cells: [
  { spec: { id: "reporter", pose: "talk", t: 2 }, label: "reporter mic" },
  { spec: { id: "reporter", pose: "idle", dir: [1, 0] }, label: "reporter" },
  { spec: { id: "worker1", pose: "walk", t: 8, dir: [1, 0] }, label: "walk side" },
  { spec: { id: "worker1", pose: "walk", t: 8, dir: [0, -1] }, label: "walk front" },
  { spec: { id: "crowd6", pose: "run", t: 3, dir: [1, 0] }, label: "run side oldie" },
  { spec: { id: "crowd0", pose: "run", t: 9, dir: [0.3, -1] }, label: "run front" },
  { spec: { id: "boss", pose: "idle", fo: { mode: "sit" }, props: { R: { k: "duckcall" } }, y: 0.44 }, label: "boss sit" },
  { spec: { id: "worker2", pose: "gawk", t: 9, props: { R: { k: "shovel", t: 0.6 } } }, label: "shovel falling" },
  { spec: { id: "salesman", pose: "grin", t: 8, props: { R: { k: "keys", t: 0.3, r: 1 } } }, label: "salesman keys" },
  { spec: { id: "thornton", pose: "skeptical", t: 12 }, label: "arms crossed" },
  { spec: { id: "crowd1", pose: "flinch", t: 8 } },
  { spec: { id: "visitor4", pose: "selfie", t: 14 } },
  { spec: { id: "visitor6", pose: "selfie", t: 14 } },
  { spec: { id: "visitor8", pose: "wave", t: 3 } },
  { spec: { id: "crowd3", pose: "pinch", t: 22 } },
  { spec: { id: "cameraman", pose: "idle" }, label: "cameraman" },
] });
(globalThis as any).__gallery = (name: string) => {
  const cv = document.getElementById("c") as HTMLCanvasElement, s = sheets[name]();
  drawGrid(cv, s.cells, s.cols, s.cw, s.ch);
};

/** runs stage() over every frame; returns a summary (max cards, errors) for the smoke test */
(globalThis as any).__stageTest = () => {
  let maxP = 0, maxF = 0, errs: string[] = [], first: Record<string, number> = {};
  const camB: CamInfo = { pos: new THREE.Vector3(0, 3, -20), right: new THREE.Vector3(1, 0, 0), sun: new THREE.Vector3(0.5, 0.75, -0.4) };
  for (let f = 0; f < 1900; f++) {
    try {
      const st = stage(1, f, {}, camB);
      maxP = Math.max(maxP, st.places.length); maxF = Math.max(maxF, st.fx.length);
      for (const p of st.places) { const k = p.key.split("|")[1]; if (!(k in first)) first[k] = f; }
      if (f === 1899 || f === 0) errs.push(`f${f}: places=${st.places.length} fx=${st.fx.length}`);
    } catch (e: any) { errs.push(`f${f}: ${e.message}`); if (errs.length > 6) break; }
  }
  return JSON.stringify({ maxP, maxF, errs, nChars: Object.keys(first).length });
};
