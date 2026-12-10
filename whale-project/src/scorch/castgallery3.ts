// v3 cast review sheets (2D canvas, no three.js). Not used by the film.
import { Pen } from "./toon";
import { D3s, CROWD3, drawChar3, headCenter3, Pose3 } from "./toon3";

type Cell = { id: string; pose?: Pose3; label?: string; crop?: boolean; sil?: boolean };
const draw = (g: CanvasRenderingContext2D, c: Cell, ox: number, oy: number, cw: number, ch: number, k: number) => {
  const d = D3s[c.id];
  const tmp = document.createElement("canvas"); tmp.width = 600; tmp.height = 1000;
  const tg = tmp.getContext("2d")!;
  drawChar3(new Pen(tg), d, c.pose ?? {});
  let src: HTMLCanvasElement = tmp;
  if (c.sil) { const t2 = document.createElement("canvas"); t2.width = 600; t2.height = 1000; const g2 = t2.getContext("2d")!; g2.drawImage(tmp, 0, 0); g2.globalCompositeOperation = "source-in"; g2.fillStyle = "#000"; g2.fillRect(0, 0, 600, 1000); src = t2; }
  if (c.crop) { const [hx, hy] = headCenter3(d), z = k; g.drawImage(src, hx - cw / 2 / z, hy - ch * 0.46 / z, cw / z, ch / z, ox, oy, cw, ch); }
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
    if (label) { g.fillStyle = "#222"; g.font = "bold 15px Arial"; g.textAlign = "center"; g.fillText(c.label ?? D3s[c.id].name, ox + cw / 2, oy + ch - 10); }
  });
};
const MAIN = ["thornton", "veteran", "reporter", "cameraman", "boss", "owner", "salesman", "lady", "worker0", "worker1", "worker2", "worker3"];
const EXPR = ["neutral", "happy", "shocked", "angry", "worried"] as const;
export const sheets: Record<string, { cols: number; cw: number; ch: number; k: number; cells: () => Cell[]; bg?: string; label?: boolean }> = {
  lineup: { cols: 12, cw: 250, ch: 520, k: 0.46, cells: () => MAIN.map((id) => ({ id })) },
  silhouettes: { cols: 12, cw: 250, ch: 520, k: 0.46, bg: "#f1ead0", cells: () => MAIN.map((id) => ({ id, sil: true })) },
  expressions: { cols: 5, cw: 300, ch: 340, k: 0.9, label: false, cells: () => ["thornton", "veteran", "reporter", "owner", "salesman"].flatMap((id) => EXPR.map((e) => ({ id, pose: { expr: e, L: "down", R: "down" } as Pose3, crop: true, label: `${id} ${e}` }))) },
  poses: { cols: 6, cw: 380, ch: 560, k: 0.55, cells: () => [
    { id: "thornton", pose: { expr: "grin", R: "thumbs", L: "clip", blubber: 1, headTilt: 10, lean: 30, hipX: -24, squash: -0.4 }, label: "thornton thumbs-up blubber" },
    { id: "veteran", pose: { expr: "angry", L: "cross", R: "cross", lean: -16, headTilt: -6 }, label: "veteran arms crossed" },
    { id: "veteran", pose: { expr: "worried", R: "facepalm", L: "down", headTilt: 8, lean: 14, squash: 0.4 }, label: "veteran face-palm" },
    { id: "veteran", pose: { expr: "angry", R: "sticks", L: "hip", lean: -10, hipX: 20 }, label: "veteran: 20 sticks" },
    { id: "hippie", pose: { expr: "scream", run: 0.2, L: "wave", R: "wave", lean: 40, headTilt: 10 }, label: "crowd panic run" },
    { id: "mum", pose: { expr: "scream", run: 0.7, L: "wave", R: "cheeks", lean: -36, headTilt: -8 }, label: "panic run" },
    { id: "lady", pose: { expr: "worried", R: "umbrella", L: "bag", umbrella: 0, lean: 20 }, label: "umbrella closed" },
    { id: "lady", pose: { expr: "shocked", R: "umbrella", L: "bag", umbrella: 1, squash: -0.6, lean: 0 }, label: "umbrella POP" },
    { id: "owner", pose: { expr: "sad", L: "down", R: "keys", headTilt: 14, sink: 1, lean: 34, hipX: 20, squash: 0.5 }, label: "owner devastated" },
    { id: "salesman", pose: { expr: "grin", R: "keys", L: "hip", lean: -40, hipX: 26 }, label: "salesman: keys" },
    { id: "boss", pose: { expr: "happy", R: "binos", L: "binos2", lean: -10 }, label: "boss binoculars" },
    { id: "reporter", pose: { expr: "grin", R: "mic", L: "hip", talk: 1, lean: -20, hipX: 26 }, label: "reporter mic" },
    { id: "cameraman", pose: { expr: "shocked", L: "shield", R: "down", lean: 30, squash: 0.4 }, label: "cameraman flinch" },
    { id: "thornton", pose: { expr: "worried", L: "clip", R: "pointUp", lean: 26, hipX: -22 }, label: "thornton at the board" },
    { id: "worker1", pose: { expr: "shocked", R: "shovel", L: "down", lean: -14 }, label: "worker shovel" },
    { id: "teen", pose: { expr: "scream", run: 0.45, L: "wave", R: "wave", lean: -30 }, label: "teen panic" },
    { id: "caneman", pose: { expr: "worried", R: "cane", L: "pointUp", lean: 24 }, label: "old man cane" },
    { id: "dad", pose: { expr: "gag", R: "pinch", L: "fan", lean: 20, squash: 0.3 }, label: "dad: gag" },
  ] },
  crowd: { cols: 6, cw: 290, ch: 480, k: 0.46, cells: () => CROWD3.map((c) => ({ id: c.id, pose: {} as Pose3 })) },
};
(globalThis as any).__gallery3 = (name: string) => {
  const s = sheets[name], cv = document.getElementById("c") as HTMLCanvasElement;
  const cells = s.cells().map((c) => ({ ...c, id: c.id.replace("crowd:", "") }));
  grid(cv, cells, s.cols, s.cw, s.ch, s.k, s.bg, s.label);
};

// ---- close-up joint crops (2x): shoulder/arm, hip/leg, neck/collar, wrist/hand
const joints = (cv: HTMLCanvasElement) => {
  const ids = ["thornton", "veteran", "boss", "salesman", "owner"], S = 260, Z = 1.6;
  cv.width = 4 * S; cv.height = ids.length * S + 0;
  const g = cv.getContext("2d")!; g.fillStyle = "#bfe3f5"; g.fillRect(0, 0, cv.width, cv.height);
  ids.forEach((id, r) => {
    const d = D3s[id], tmp = document.createElement("canvas"); tmp.width = 600; tmp.height = 1000;
    drawChar3(new Pen(tmp.getContext("2d")!), d, { L: "down", R: "down" });
    const I = d.idle ?? {}, lean = I.lean ?? 0, hipX = I.hipX ?? 0, T = d.torso;
    const ank = 941, hipY = ank - d.legL, shY = hipY - T.h, AL = d.arm.len;
    const spots: [number, number][] = [
      [300 + lean + T.wTop * 0.42 + 10, shY + 40],
      [300 + hipX + T.wBot * 0.19, hipY + 10],
      [300 + lean * 0.9, shY - d.neckL * 0.4 + 6],
      [300 + lean + T.wTop * 0.4 + 0.2 * AL + T.wMid * 0.18, shY + 0.12 * T.h + 12 + 0.94 * AL - 10],
    ];
    spots.forEach(([x, y], c) => { const ox = c * S, oy = r * S; g.save(); g.beginPath(); g.rect(ox, oy, S, S); g.clip(); g.fillStyle = (r + c) % 2 ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.04)"; g.fillRect(ox, oy, S, S); g.drawImage(tmp, 0, 0, 600, 1000, ox + S / 2 - x * Z, oy + S / 2 - y * Z, 600 * Z, 1000 * Z); g.restore(); });
    g.fillStyle = "#222"; g.font = "bold 14px Arial"; g.fillText(d.name, 8, r * S + 18);
  });
};
const prev = (globalThis as any).__gallery3;
(globalThis as any).__gallery3 = (name: string) => { if (name === "joints") joints(document.getElementById("c") as HTMLCanvasElement); else prev(name); };
