// Sample sheet for the premium stickman cast (2D canvas). Not used by the film.
import { Pen } from "./toon";
import { DSs, POSES_S, drawStick, headCenterS, PoseS, ExprS } from "./stickS";

const bg = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, i: number) => {
  g.fillStyle = i % 2 ? "#cfe6f4" : "#d9ecf7"; g.fillRect(x, y, w, h); g.fillStyle = "#e8d9a8"; g.fillRect(x, y + h - 34, w, 34);
};
export const sheetS = (cv: HTMLCanvasElement, which: string) => {
  const K = 0.5, CW = 300, CH = 520, ids = ["thornton", "veteran", "reporter", "salesman", "lady"], names = ["idle", "story", "shock", "run"];
  const labels: Record<string, string[]> = { thornton: ["idle", "thumbs-up", "shock", "panic run"], veteran: ["idle", "arms crossed, skeptical", "shock", "panic run"], reporter: ["idle", "mic talk", "shock", "panic run"], salesman: ["idle", "handing over keys", "shock", "panic run"], lady: ["idle", "umbrella up", "shock", "panic run"] };
  const EXPR: ExprS[] = ["neutral", "happy", "shocked", "gag", "sad", "proud"];
  const ECW = 200, ECH = 215;
  cv.width = CW * 4; cv.height = CH * ids.length + ECH + 24;
  const g = cv.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
  const card = (id: string, pose: PoseS) => { const t = document.createElement("canvas"); t.width = 600; t.height = 1000; drawStick(new Pen(t.getContext("2d")!), DSs[id], pose); return t; };
  ids.forEach((id, r) => names.forEach((n, c) => {
    const ox = c * CW, oy = r * CH; bg(g, ox, oy, CW, CH, r + c);
    g.drawImage(card(id, POSES_S[id][n]), 0, 0, 600, 1000, ox + (CW - 600 * K) / 2, oy + CH - 1000 * K - 30, 600 * K, 1000 * K);
    g.fillStyle = "#222"; g.font = "bold 14px Arial"; g.textAlign = "center"; g.fillText(`${DSs[id].name} - ${labels[id][c]}`, ox + CW / 2, oy + CH - 10);
  }));
  const ey = CH * ids.length + 20;
  EXPR.forEach((e, i) => {
    const pose: PoseS = { ...POSES_S.thornton.idle, expr: e, tilt: 0 }, [hx, hy, R] = headCenterS(DSs.thornton, pose), z = 0.95;
    const ox = i * ECW * 1.0; const sc = Math.min(1.2, 190 / (R * 2.7));
    g.fillStyle = i % 2 ? "#cfe6f4" : "#d9ecf7"; g.fillRect(ox, ey, ECW, ECH);
    g.drawImage(card("thornton", pose), hx - R * 1.35, hy - R * 1.45, R * 2.7, R * 2.7, ox + (ECW - R * 2.7 * sc) / 2, ey + 4, R * 2.7 * sc, R * 2.7 * sc);
    g.fillStyle = "#222"; g.font = "bold 14px Arial"; g.textAlign = "center"; g.fillText(e, ox + ECW / 2, ey + ECH - 6); void z;
  });
  void which;
};
(globalThis as any).__galleryS = (name: string) => { const cv = document.getElementById("c") as HTMLCanvasElement; sheetS(cv, name); (globalThis as any).__ready = true; };

// in-world comparison: style C film still (left) vs real film background (nocast) with the stick card pasted at the same feet position (right)
(globalThis as any).__composeS = () => {
  const D = "file:///C:/Users/zian_/Downloads/claude-animated-shorts-e3b817b6afc6cd413466d43f11ba31209e034bbf/whale-project/out/sw/";
  const items = [
    { c: "cc_430", n: "nc_430", id: "thornton", pose: "story", fx: 266, fy: 790, k: 0.657 },
    { c: "m_870", n: "nc_870", id: "reporter", pose: "story", fx: 266, fy: 806, k: 0.547 },
    { c: "cc_1760", n: "nc_1760", id: "salesman", pose: "story", fx: 381, fy: 710, k: 0.456 },
  ];
  const cv = document.getElementById("c") as HTMLCanvasElement, W = 540, H = 960, s = 0.8;
  cv.width = W * s * 6; cv.height = H * s; const g = cv.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
  const load = (u: string) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.src = D + u + ".jpg"; });
  Promise.all(items.flatMap((it) => [load(it.c), load(it.n)])).then((imgs) => {
    items.forEach((it, i) => {
      g.drawImage(imgs[i * 2], i * 2 * W * s, 0, W * s, H * s);
      const ox = (i * 2 + 1) * W * s; g.drawImage(imgs[i * 2 + 1], ox, 0, W * s, H * s);
      const t = document.createElement("canvas"); t.width = 600; t.height = 1000; drawStick(new Pen(t.getContext("2d")!), DSs[it.id], POSES_S[it.id][it.pose]);
      const k = it.k * s; g.drawImage(t, ox + (it.fx - 300 * it.k) * s, (it.fy - 975 * it.k) * s, 600 * k, 1000 * k);
    });
    (globalThis as any).__ready = true;
  });
};
