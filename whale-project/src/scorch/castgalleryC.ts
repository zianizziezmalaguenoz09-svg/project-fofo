// Style C cast review sheets (2D canvas). Not used by the film.
import { Pen } from "./toon";
import { DCs, CROWDC, VISITORS, drawCharC, headCenterC, PoseC, EXPRS_C } from "./toonC";

type Cell = { id: string; pose?: PoseC; label?: string; crop?: boolean; sil?: boolean };
const draw = (g: CanvasRenderingContext2D, c: Cell, ox: number, oy: number, cw: number, ch: number, k: number) => {
  const d = DCs[c.id];
  const tmp = document.createElement("canvas"); tmp.width = 600; tmp.height = 1000;
  drawCharC(new Pen(tmp.getContext("2d")!), d, c.pose ?? {});
  let src: HTMLCanvasElement = tmp;
  if (c.sil) { const t2 = document.createElement("canvas"); t2.width = 600; t2.height = 1000; const g2 = t2.getContext("2d")!; g2.drawImage(tmp, 0, 0); g2.globalCompositeOperation = "source-in"; g2.fillStyle = "#1c1824"; g2.fillRect(0, 0, 600, 1000); src = t2; }
  if (c.crop) { const [hx, hy, hh] = headCenterC(d, c.pose), z = k; g.drawImage(src, hx - cw / 2 / z, hy - ch * 0.56 / z, cw / z, ch / z, ox, oy, cw, ch); }
  else g.drawImage(src, 0, 0, 600, 1000, ox + (cw - 600 * k) / 2, oy + ch - 1000 * k - 30, 600 * k, 1000 * k);
};
const grid = (cv: HTMLCanvasElement, cells: Cell[], cols: number, cw: number, ch: number, k: number, bg = "#d9ecf7", label = true) => {
  const rows = Math.ceil(cells.length / cols);
  cv.width = cols * cw; cv.height = rows * ch;
  const g = cv.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  cells.forEach((c, i) => {
    const ox = (i % cols) * cw, oy = Math.floor(i / cols) * ch;
    g.fillStyle = i % 2 ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.04)"; g.fillRect(ox, oy, cw, ch);
    if (!c.crop) { g.fillStyle = "#e8d9a8"; g.fillRect(ox, oy + ch - 32, cw, 32); }
    draw(g, c, ox, oy, cw, ch, k);
    if (label) { g.fillStyle = "#222"; g.font = "bold 15px Arial"; g.textAlign = "center"; g.fillText(c.label ?? DCs[c.id].name, ox + cw / 2, oy + ch - 10); }
  });
};
const MAIN = ["thornton", "veteran", "reporter", "cameraman", "boss", "owner", "salesman", "lady", "worker0", "worker1", "worker2", "worker3"];
const P = (id: string, label: string, pose: PoseC): Cell => ({ id, label, pose });
export const sheetsC: Record<string, { cols: number; cw: number; ch: number; k: number; cells: () => Cell[]; bg?: string; label?: boolean }> = {
  lineup: { cols: 6, cw: 330, ch: 600, k: 0.55, cells: () => MAIN.map((id) => ({ id })) },
  silhouettes: { cols: 12, cw: 250, ch: 520, k: 0.46, bg: "#f1ead0", cells: () => MAIN.map((id) => ({ id, sil: true })) },
  expressions: { cols: 8, cw: 250, ch: 270, k: 0.9, label: false, cells: () => ["thornton", "veteran", "reporter", "owner", "salesman"].flatMap((id) => EXPRS_C.map((e) => ({ id, crop: true, pose: { expr: e, L: "down", R: "down", noIdle: true } as PoseC }))) },
  poses: { cols: 8, cw: 300, ch: 520, k: 0.5, cells: () => [
    P("thornton", "idle", {}),
    P("thornton", "talk", { expr: "happy", talk: 1, R: "open" as any, L: "clip" }),
    P("thornton", "point", { expr: "shocked", R: "point", L: "clip", bend: -6, lean: -14, headTilt: -4 }),
    P("thornton", "thumbs-up", { expr: "grin", R: "thumbs", L: "clip", bend: -4, headTilt: 6 }),
    P("thornton", "thumbs blubber", { expr: "grin", R: "thumbs", L: "clip", bend: -4, headTilt: 6, blubber: 1 }),
    P("veteran", "arms crossed", { expr: "angry", L: "cross", R: "cross", bend: 3, headTilt: -5 }),
    P("veteran", "head shake", { expr: "angry", L: "down", R: "down", headTilt: 10, look: [-1, 0] }),
    P("veteran", "face-palm", { expr: "worried", R: "facepalm", L: "down", bend: 6, headTilt: 8, slump: 1 }),
    P("veteran", "hold up 20 sticks", { expr: "angry", R: "sticks", L: "hip", bend: -4, lean: -10 }),
    P("owner", "pinch nose / gag", { expr: "gag", R: "pinch", L: "down", bend: 8, headTilt: 8 }),
    P("reporter", "shock", { expr: "shocked", L: "notepad", R: "mic", squash: 0.5, bend: 6 }),
    P("hippie", "scream", { expr: "scream", L: "cheeks", R: "cheeks", squash: 0.2 }),
    P("worker2", "look up", { expr: "worried", L: "down", R: "pointUp", look: [0, -1], headTilt: -8, bend: -6 }),
    P("teen", "panic run", { expr: "scream", L: "wave", R: "wave", run: 0.9, bend: 12, lean: 10 }),
    P("lady", "umbrella closed", { expr: "worried", R: "umbrella", L: "bag", umbrella: 0 }),
    P("lady", "umbrella POP", { expr: "shocked", R: "umbrella", L: "bag", umbrella: 1, squash: -0.4 }),
    P("owner", "devastated", { expr: "sad", L: "down", R: "down", bend: 12, slump: 1.5, headTilt: 12, hipX: 14 }),
    P("salesman", "proud", { expr: "smug", L: "hip", R: "hip", bend: -8, lean: -14, headTilt: -6 }),
    P("salesman", "hand over keys", { expr: "grin", R: "keys", L: "hip", bend: 4 }),
    P("boss", "binoculars", { expr: "happy", R: "binos", L: "binos", bend: -2 }),
    P("worker1", "sit on log", { expr: "sad", sit: true, L: "down", R: "down", bend: 6, slump: 1, headTilt: 6 }),
    P("worker3", "plunger push", { expr: "angry", L: "plunger", R: "plunger", bend: 14, lean: 8 }),
    P("v_selfie", "selfie", {}),
    P("capkid", "wave", { expr: "happy", L: "wave", R: "down" }),
    P("bowlkid", "cheer", { expr: "grin", L: "fistUp", R: "fistUp", squash: -0.3 }),
    P("cameraman", "flinch", { expr: "flinch", L: "shield", R: "shield", bend: -10, headTilt: -8, squash: 0.3 }),
    P("thornton", "turn away", { back: true, L: "clip", R: "down" }),
    P("veteran", "turn away", { back: true, L: "down", R: "down" }),
    P("reporter", "mic talk", { expr: "happy", talk: 1, R: "mic", L: "notepad", bend: -3 }),
    P("cameraman", "shrug", { expr: "smug", L: "shrug", R: "shrug" }),
    P("boss", "wave", { expr: "grin", R: "wave", L: "hip" }),
    P("salesman", "thumbs", { expr: "grin", R: "thumbs", L: "hip", bend: -5 }),
  ] },
  crowd: { cols: 6, cw: 290, ch: 540, k: 0.5, cells: () => CROWDC.map((c) => ({ id: c.id })) },
  visitors: { cols: 4, cw: 390, ch: 560, k: 0.52, cells: () => VISITORS.map((c) => ({ id: c.id, pose: c.id === "v_jogger" ? ({ run: 0.8, bend: 8, L: "hip", R: "fistUp", expr: "neutral" } as PoseC) : c.id === "v_selfie" ? ({ expr: "happy" } as PoseC) : {} })) },
};
(globalThis as any).__galleryC = (name: string) => {
  const s = sheetsC[name], cv = document.getElementById("c") as HTMLCanvasElement;
  grid(cv, s.cells(), s.cols, s.cw, s.ch, s.k, s.bg, s.label);
};
