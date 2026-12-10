// v2 cast review sheets (2D canvas, no three.js). Not used by the film.
import { Pen } from "./toon";
import { D2, CROWD2, drawChar2, headCenter, Pose2 } from "./toon2";

type Cell = { id: string; pose?: Pose2; label?: string; crop?: boolean; sil?: boolean };
const draw = (g: CanvasRenderingContext2D, c: Cell, ox: number, oy: number, cw: number, ch: number, k: number) => {
  const d = D2[c.id];
  const tmp = document.createElement("canvas"); tmp.width = 600; tmp.height = 1000;
  const tg = tmp.getContext("2d")!;
  drawChar2(new Pen(tg), d, c.pose ?? {});
  let src: HTMLCanvasElement = tmp;
  if (c.sil) { const t2 = document.createElement("canvas"); t2.width = 600; t2.height = 1000; const g2 = t2.getContext("2d")!; g2.drawImage(tmp, 0, 0); g2.globalCompositeOperation = "source-in"; g2.fillStyle = "#000"; g2.fillRect(0, 0, 600, 1000); src = t2; }
  if (c.crop) { const [hx, hy] = headCenter(d), z = k; g.drawImage(src, hx - cw / 2 / z, hy - ch * 0.4 / z, cw / z, ch / z, ox, oy, cw, ch); }
  else g.drawImage(src, 0, 0, 600, 1000, ox + (cw - 600 * k) / 2, oy + ch - 1000 * k - 30, 600 * k, 1000 * k);
};
const grid = (cv: HTMLCanvasElement, cells: Cell[], cols: number, cw: number, ch: number, k: number, bg = "#bfe3f5", label = true) => {
  const rows = Math.ceil(cells.length / cols);
  cv.width = cols * cw; cv.height = rows * ch;
  const g = cv.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  cells.forEach((c, i) => {
    const ox = (i % cols) * cw, oy = Math.floor(i / cols) * ch;
    g.fillStyle = i % 2 ? "rgba(255,255,255,0.13)" : "rgba(0,0,0,0.04)"; g.fillRect(ox, oy, cw, ch);
    if (!c.crop) { g.fillStyle = "#e8d9a8"; g.fillRect(ox, oy + ch - 32, cw, 32); }
    draw(g, c, ox, oy, cw, ch, k);
    if (label) { g.fillStyle = "#222"; g.font = "bold 15px Arial"; g.textAlign = "center"; g.fillText(c.label ?? D2[c.id].name, ox + cw / 2, oy + ch - 10); }
  });
};
const MAIN = ["thornton", "veteran", "reporter", "cameraman", "boss", "owner", "salesman", "lady", "worker0", "worker1", "worker2", "worker3"];
const EXPR = ["neutral", "happy", "shocked", "angry", "worried"] as const;
export const sheets: Record<string, { cols: number; cw: number; ch: number; k: number; cells: () => Cell[]; bg?: string; label?: boolean }> = {
  lineup: { cols: 12, cw: 200, ch: 520, k: 0.5, cells: () => MAIN.map((id) => ({ id })) },
  silhouettes: { cols: 12, cw: 200, ch: 520, k: 0.5, bg: "#f1ead0", cells: () => MAIN.map((id) => ({ id, sil: true })) },
  expressions: { cols: 5, cw: 260, ch: 300, k: 1.3, label: false, cells: () => ["thornton", "veteran", "reporter", "owner", "salesman"].flatMap((id) => EXPR.map((e) => ({ id, pose: { expr: e } as Pose2, crop: true, label: `${id} ${e}` }))) },
  poses: { cols: 6, cw: 300, ch: 560, k: 0.55, cells: () => [
    { id: "thornton", pose: { expr: "grin", R: "thumbs", L: "clip", blubber: 1, headTilt: 8 }, label: "thornton thumbs-up blubber" },
    { id: "veteran", pose: { expr: "angry", L: "cross", R: "cross", headDx: -14 }, label: "veteran arms crossed" },
    { id: "veteran", pose: { expr: "worried", R: "facepalm", L: "down", headTilt: 6 }, label: "veteran face-palm" },
    { id: "veteran", pose: { expr: "angry", R: "sticks", L: "hip" }, label: "veteran: 20 sticks" },
    { id: "crowd:hippie", pose: { expr: "scream", run: 0.2, L: "wave", R: "wave" }, label: "crowd panic run" },
    { id: "crowd:mum", pose: { expr: "scream", run: 0.7, L: "wave", R: "cheeks" }, label: "panic run" },
    { id: "lady", pose: { expr: "worried", R: "umbrella", L: "bag", umbrella: 0 }, label: "umbrella closed" },
    { id: "lady", pose: { expr: "shocked", R: "umbrella", L: "bag", umbrella: 1 }, label: "umbrella POP" },
    { id: "owner", pose: { expr: "sad", L: "down", R: "keys", headTilt: 10, sink: 1 }, label: "owner devastated" },
    { id: "salesman", pose: { expr: "grin", R: "keys", L: "hip" }, label: "salesman: keys" },
    { id: "boss", pose: { expr: "happy", R: "binos", L: "binos2" }, label: "boss binoculars" },
    { id: "reporter", pose: { expr: "grin", R: "mic", L: "hip", talk: 1 }, label: "reporter mic" },
    { id: "cameraman", pose: { expr: "shocked", L: "shield", R: "down" }, label: "cameraman flinch" },
    { id: "thornton", pose: { expr: "worried", L: "clip", R: "pointUp" }, label: "thornton at the board" },
    { id: "worker1", pose: { expr: "shocked", R: "shovel", L: "down" }, label: "worker shovel" },
    { id: "crowd:teen", pose: { expr: "scream", run: 0.45, L: "wave", R: "wave" }, label: "teen panic" },
    { id: "crowd:caneman", pose: { expr: "worried", R: "cane", L: "pointUp" }, label: "old man cane" },
    { id: "crowd:dad", pose: { expr: "gag", R: "pinch", L: "fan" }, label: "dad: gag" },
  ] },
  crowd: { cols: 6, cw: 250, ch: 480, k: 0.46, cells: () => CROWD2.map((c) => ({ id: c.id, pose: { expr: "neutral" } as Pose2 })) },
};
(globalThis as any).__gallery2 = (name: string) => {
  const s = sheets[name], cv = document.getElementById("c") as HTMLCanvasElement;
  const cells = s.cells().map((c) => ({ ...c, id: c.id.replace("crowd:", "") }));
  grid(cv, cells, s.cols, s.cw, s.ch, s.k, s.bg, s.label);
};
