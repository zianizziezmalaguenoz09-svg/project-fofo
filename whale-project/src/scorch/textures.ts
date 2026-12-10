// Painted canvas textures for the Scorch world (text-free). LOOK agent v2 additions (all cached, all deterministic):
//   envMapFor(light: "day"|"golden"): THREE.CubeTexture   painted sky/ground/skyline cube (256px faces) for scene.environment-style
//        reflections: set mat.envMap = envMapFor(light); mat.envMapIntensity ~0.6-1.2 (sRGB, mapping = cube reflection)
//   asphaltHD()  1024x512 road (same layout as tAsphalt: yellow double lines top/bottom, dashed centre line) + cracks/patches/oil
//   pavingHD(key?, a?, j?)  1024x1024 slabs with grout, wear, gum spots  (tPaving() now returns this too)
//   asphaltBump(), pavingBump()  grey height maps for mat.bumpMap (bumpScale ~0.5-1.5)
//   glassFacade(light, key?)  1024x1024 tower glass: per-pane tint, sky gradient, reflected clouds + neighbour buildings, mullion bevels
//   concrete()  stained exposed concrete (512), brick()  mortar-varied brick (512, ~16 courses), stoneDeck()  sand/limestone slabs for Vegas
//   existing exports keep their names and signatures: tAsphalt, tPaving (now the HD versions), tShop, tPole, tCarpet, tSpoon, tPool, ...
import * as THREE from "three";
import { ctex } from "./paint";

type G = CanvasRenderingContext2D;
type R = () => number;
const hex3 = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
/** soft blotches (stains / wear) tiled seamlessly by drawing wrapped copies */
const blotches = (g: G, r: R, w: number, h: number, n: number, rMin: number, rMax: number, col: string, a0: number, a1: number) => {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = rMin + r() * (rMax - rMin), a = a0 + r() * (a1 - a0);
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      const cx = x + dx, cy = y + dy; if (cx < -rad || cx > w + rad || cy < -rad || cy > h + rad) continue;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, col.replace("A", String(a))); gr.addColorStop(1, col.replace("A", "0"));
      g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
  }
};
const speckle = (g: G, r: R, w: number, h: number, n: number, sz: number, cols: string[]) => {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const s = 0.6 + r() * sz; g.fillRect(r() * w, r() * h, s, s); }
};
/** jagged crack polyline */
const crack = (g: G, r: R, x: number, y: number, ang: number, len: number, wid: number, col: string) => {
  g.strokeStyle = col; g.lineWidth = wid; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y);
  const step = 7 + r() * 6;
  for (let d = 0; d < len; d += step) { ang += (r() - 0.5) * 0.9; x += Math.cos(ang) * step; y += Math.sin(ang) * step; g.lineTo(x, y);
    if (r() < 0.12) crack(g, r, x, y, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * 0.35, wid * 0.7, col); }
  g.stroke();
};

const drawAsphalt = (g: G, r: R, bump: boolean) => {
  const W = 1024, H = 512;
  g.fillStyle = bump ? "#808080" : "#58534e"; g.fillRect(0, 0, W, H);
  if (!bump) {
    blotches(g, r, W, H, 60, 40, 140, "rgba(35,32,30,A)", 0.1, 0.22);       // wear bands
    blotches(g, r, W, H, 40, 30, 110, "rgba(120,114,106,A)", 0.07, 0.16);
    speckle(g, r, W, H, 14000, 2.6, ["rgba(28,26,24,0.30)", "rgba(165,156,144,0.26)", "rgba(210,200,185,0.18)", "rgba(80,74,68,0.3)"]);
    for (let i = 0; i < 5; i++) { // repair patches (slightly darker, sharp edge)
      const x = 40 + r() * 900, y = 60 + r() * 380, w = 80 + r() * 160, h = 40 + r() * 70;
      g.fillStyle = "rgba(38,36,35,0.35)"; g.fillRect(x, y, w, h); g.strokeStyle = "rgba(20,18,16,0.6)"; g.lineWidth = 2.5; g.strokeRect(x, y, w, h);
    }
    for (let k = 0; k < 4; k++) { const x = 90 + k * 250 + r() * 60; g.strokeStyle = "rgba(15,14,13,0.75)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 34); for (let y = 40; y < 480; y += 30) g.lineTo(x + (r() - 0.5) * 6, y); g.stroke(); } // tar seams
    for (let i = 0; i < 12; i++) crack(g, r, r() * W, 40 + r() * 430, r() * 6.28, 70 + r() * 130, 1.4 + r() * 1.6, "rgba(14,12,11,0.8)");
    for (let i = 0; i < 9; i++) blotches(g, r, W, H, 1, 14, 38, "rgba(20,24,34,A)", 0.5, 0.65); // oil stains
    for (let i = 0; i < 6; i++) { const x = r() * W, y = 50 + r() * 400; const gr = g.createRadialGradient(x, y, 0, x, y, 30); gr.addColorStop(0, "rgba(90,80,110,0.25)"); gr.addColorStop(1, "rgba(90,80,110,0)"); g.fillStyle = gr; g.fillRect(x - 30, y - 30, 60, 60); }
    g.fillStyle = "rgba(235,229,214,0.92)"; for (let x = 0; x < W; x += 512) g.fillRect(x, 248, 256, 16);   // dashed centre line
    g.fillStyle = "rgba(0,0,0,0.12)"; for (let x = 0; x < W; x += 512) for (let i = 0; i < 90; i++) g.fillRect(x + r() * 256, 248 + r() * 16, 3 + r() * 9, 2 + r() * 4); // worn paint
    g.fillStyle = "#dcb944"; for (const y of [20, 34, 470, 484]) g.fillRect(0, y, W, 8);
    g.fillStyle = "rgba(0,0,0,0.1)"; for (const y of [20, 34, 470, 484]) for (let i = 0; i < 60; i++) g.fillRect(r() * W, y, 4 + r() * 12, 8);
  } else {
    speckle(g, r, W, H, 14000, 2.8, ["#a0a0a0", "#606060", "#b8b8b8", "#484848"]);
    for (let i = 0; i < 12; i++) crack(g, r, r() * W, 40 + r() * 430, r() * 6.28, 70 + r() * 130, 3, "#101010");
  }
};
export const asphaltHD = () => ctex("asphaltT", 1024, 512, (g, r) => drawAsphalt(g, r, false));
export const asphaltBump = () => ctex("asphaltBumpT", 1024, 512, (g, r) => drawAsphalt(g, r, true));
export const tAsphalt = asphaltHD;

const drawPaving = (g: G, r: R, a: string, j: string, bump: boolean) => {
  const S = 1024, N = 6, c = hex3(a), jc = hex3(j), cell = S / N;
  g.fillStyle = bump ? "#303030" : j; g.fillRect(0, 0, S, S);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const L = 0.92 + r() * 0.14, tint = (r() - 0.5) * 8;
    const px = x * cell + 3, py = y * cell + 3, w = cell - 6, h = cell - 6;
    if (bump) { g.fillStyle = `rgb(${150 + Math.round(r() * 40)},${150},${150})`; g.fillRect(px, py, w, h); continue; }
    g.fillStyle = `rgb(${Math.round(c[0] * L + tint)},${Math.round(c[1] * L)},${Math.round(c[2] * L - tint)})`; g.fillRect(px, py, w, h);
    const gr = g.createLinearGradient(px, py, px + w, py + h); gr.addColorStop(0, "rgba(255,255,255,0.10)"); gr.addColorStop(1, "rgba(0,0,0,0.10)"); g.fillStyle = gr; g.fillRect(px, py, w, h);
    g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(px, py, w, 2); g.fillRect(px, py, 2, h);       // lit bevel
    g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(px, py + h - 2, w, 2); g.fillRect(px + w - 2, py, 2, h);
    if (r() < 0.22) crack(g, r, px + r() * w, py + r() * h, r() * 6.28, 30 + r() * 60, 1.2, "rgba(60,52,44,0.55)");
  }
  if (!bump) {
    blotches(g, r, S, S, 70, 20, 90, "rgba(95,82,66,A)", 0.05, 0.13);
    blotches(g, r, S, S, 28, 10, 40, "rgba(255,250,235,A)", 0.05, 0.1);
    speckle(g, r, S, S, 9000, 2, ["rgba(60,52,44,0.22)", "rgba(240,235,222,0.2)"]);
    for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(70,60,56,0.55)"; g.beginPath(); g.arc(r() * S, r() * S, 2.5 + r() * 2.2, 0, 7); g.fill(); } // gum
    for (let i = 0; i < 6; i++) blotches(g, r, S, S, 1, 20, 50, "rgba(40,44,52,A)", 0.14, 0.22); // damp / oil
    g.fillStyle = `rgba(${jc[0]},${jc[1]},${jc[2]},0.5)`; for (let i = 0; i <= N; i++) { g.fillRect(i * cell - 2, 0, 4, S); g.fillRect(0, i * cell - 2, S, 4); }
  }
};
export const pavingHD = (key = "pavingT", a = "#cfc8bb", j = "#a39d92") => ctex(key, 1024, 1024, (g, r) => drawPaving(g, r, a, j, false));
export const pavingBump = () => ctex("pavingBumpT", 1024, 1024, (g, r) => drawPaving(g, r, "#cfc8bb", "#a39d92", true));
export const tPaving = pavingHD;

export const concrete = () => ctex("concreteT", 512, 512, (g, r) => {
  g.fillStyle = "#a9a7a1"; g.fillRect(0, 0, 512, 512);
  blotches(g, r, 512, 512, 90, 20, 120, "rgba(70,68,64,A)", 0.06, 0.16);
  blotches(g, r, 512, 512, 60, 20, 100, "rgba(225,222,214,A)", 0.06, 0.14);
  speckle(g, r, 512, 512, 6000, 2, ["rgba(50,48,45,0.25)", "rgba(235,232,224,0.25)"]);
  for (let i = 0; i < 26; i++) { const x = r() * 512, h = 60 + r() * 220; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(60,52,42,0.28)"); gr.addColorStop(1, "rgba(60,52,42,0)"); g.fillStyle = gr; g.fillRect(x, r() * 200, 2 + r() * 5, h); } // rain streaks
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(40,38,36,0.5)"; g.beginPath(); g.arc(r() * 512, r() * 512, 1 + r() * 2.2, 0, 7); g.fill(); } // pinholes
  g.strokeStyle = "rgba(55,52,48,0.35)"; g.lineWidth = 2; for (const y of [128, 384]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } // shuttering joints
  g.strokeStyle = "rgba(55,52,48,0.25)"; g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
});
export const brick = (key = "brickT", base = "#a8553b") => ctex(key, 512, 512, (g, r) => {
  const c = hex3(base), rows = 16, bw = 64, bh = 512 / rows;
  g.fillStyle = "#c9c0ae"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < rows; y++) for (let x = -1; x < 8; x++) {
    const L = 0.8 + r() * 0.4, ox = (y % 2) * bw / 2;
    g.fillStyle = `rgb(${Math.round(c[0] * L)},${Math.round(c[1] * L * (0.95 + r() * 0.1))},${Math.round(c[2] * L)})`; g.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, bh - 4);
    g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, 2);
    g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x * bw + ox + 2, y * bh + bh - 4, bw - 4, 2);
    if (r() < 0.2) { g.fillStyle = "rgba(30,15,10,0.25)"; g.fillRect(x * bw + ox + 2 + r() * 40, y * bh + 3, 10 + r() * 20, bh - 6); }
  }
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let i = 0; i < 400; i++) g.fillRect(r() * 512, r() * 512, 1.5, 1.5);
  blotches(g, r, 512, 512, 20, 30, 90, "rgba(40,36,30,A)", 0.06, 0.14);
});
export const stoneDeck = () => ctex("stoneDeckT", 1024, 1024, (g, r) => drawPaving(g, r, "#ecdcb8", "#bba983", false));

export const glassFacade = (light: "day" | "golden" = "day", key = "glassFacadeT") => ctex(`${key}_${light}`, 1024, 1024, (g, r) => {
  const gold = light === "golden", S = 1024;
  const sky = g.createLinearGradient(0, 0, 0, S);
  if (gold) { sky.addColorStop(0, "#6f5f9a"); sky.addColorStop(0.5, "#e59a7c"); sky.addColorStop(1, "#ffd08a"); } else { sky.addColorStop(0, "#3f86d8"); sky.addColorStop(0.55, "#8ec0ee"); sky.addColorStop(1, "#d8e8f4"); }
  g.fillStyle = sky; g.fillRect(0, 0, S, S);
  // reflected clouds
  for (let i = 0; i < 14; i++) { const x = r() * S, y = r() * S * 0.6, w = 120 + r() * 220;
    for (let k = 0; k < 6; k++) { g.fillStyle = gold ? "rgba(255,200,160,0.28)" : "rgba(255,255,255,0.3)"; g.beginPath(); g.ellipse(x + (k - 3) * w * 0.18, y + Math.sin(k) * 8, w * 0.25, w * 0.1, 0, 0, 7); g.fill(); } }
  // reflected neighbour buildings (dark, bottom third)
  for (let i = 0; i < 9; i++) { const x = i * 120 + r() * 40, w = 80 + r() * 70, h = 160 + r() * 330;
    g.fillStyle = gold ? "rgba(60,40,70,0.55)" : "rgba(30,60,90,0.5)"; g.fillRect(x, S - h, w, h);
    g.fillStyle = gold ? "rgba(255,190,130,0.35)" : "rgba(200,225,250,0.3)"; for (let yy = S - h + 14; yy < S - 14; yy += 26) for (let xx = x + 8; xx < x + w - 8; xx += 18) g.fillRect(xx, yy, 8, 12); }
  // panes: 16 x 16, per-pane tint + vertical gradient, mullion bevels
  const N = 16, P = S / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const t = r(), tint = t < 0.35 ? (gold ? "rgba(255,170,90,A)" : "rgba(20,120,140,A)") : t < 0.65 ? (gold ? "rgba(120,70,120,A)" : "rgba(10,60,120,A)") : (gold ? "rgba(255,230,180,A)" : "rgba(210,235,250,A)");
    g.fillStyle = tint.replace("A", String(0.1 + r() * 0.2)); g.fillRect(x * P, y * P, P, P);
    const gr = g.createLinearGradient(x * P, y * P, x * P + P, y * P + P); gr.addColorStop(0, "rgba(255,255,255,0.16)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,20,40,0.18)"); g.fillStyle = gr; g.fillRect(x * P, y * P, P, P);
  }
  // diagonal sun streaks
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.16})`; const x = r() * S; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 40 + r() * 60, 0); g.lineTo(x - 260, S); g.lineTo(x - 320 - r() * 40, S); g.fill(); }
  for (let i = 0; i <= N; i++) {
    g.fillStyle = gold ? "#8a6a4a" : "#c9d2da"; g.fillRect(i * P - 2.5, 0, 5, S); g.fillRect(0, i * P - 2.5, S, 5);
    g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect(i * P - 2.5, 0, 1.5, S); g.fillRect(0, i * P - 2.5, S, 1.5);
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(i * P + 1.5, 0, 1.5, S); g.fillRect(0, i * P + 1.5, S, 1.5);
  }
});

// ---- painted environment cube (sky above, ground below, skyline + sun glow on the horizon) ----
const envCache: Partial<Record<"day" | "golden", THREE.CubeTexture>> = {};
export function envMapFor(light: "day" | "golden"): THREE.CubeTexture {
  const hit = envCache[light]; if (hit) return hit;
  const gold = light === "golden", S = 256, r = ((seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })(gold ? 77 : 33);
  const zen = gold ? "#6a4f8c" : "#3e7fd2", hor = gold ? "#ffc47c" : "#c8dcf0", gnd = gold ? "#6a4a48" : "#8a8070", gndFar = gold ? "#c98a70" : "#a8a090";
  const face = (kind: "side" | "up" | "down", sunX: number | null) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = S; const g = cv.getContext("2d")!;
    if (kind === "up") {
      const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.75); gr.addColorStop(0, zen); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 22; i++) { g.fillStyle = gold ? "rgba(255,200,170,0.25)" : "rgba(255,255,255,0.35)"; g.beginPath(); g.ellipse(r() * S, r() * S, 20 + r() * 40, 6 + r() * 10, 0, 0, 7); g.fill(); }
    } else if (kind === "down") {
      g.fillStyle = gnd; g.fillRect(0, 0, S, S); for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.1)"; g.fillRect(r() * S, r() * S, 4, 4); }
    } else {
      const gr = g.createLinearGradient(0, 0, 0, S);
      gr.addColorStop(0, zen); gr.addColorStop(0.42, hor); gr.addColorStop(0.5, hor); gr.addColorStop(0.5001, gndFar); gr.addColorStop(1, gnd); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 6; i++) { g.fillStyle = gold ? "rgba(255,190,150,0.3)" : "rgba(255,255,255,0.4)"; g.beginPath(); g.ellipse(r() * S, S * (0.15 + r() * 0.22), 25 + r() * 40, 7 + r() * 8, 0, 0, 7); g.fill(); }
      for (let i = 0; i < 8; i++) { const w = 20 + r() * 34, h = 14 + r() * 50; g.fillStyle = gold ? "#5a3f58" : "#7d92a8"; g.fillRect(i * 34 + r() * 10, S / 2 - h, w, h); }
      if (sunX !== null) { const gr2 = g.createRadialGradient(sunX, S * 0.46, 0, sunX, S * 0.46, S * 0.5); gr2.addColorStop(0, "rgba(255,244,214,1)"); gr2.addColorStop(0.12, "rgba(255,226,170,0.9)"); gr2.addColorStop(1, "rgba(255,200,130,0)"); g.fillStyle = gr2; g.fillRect(0, 0, S, S); }
    }
    return cv;
  };
  const sun = (x: number) => (gold ? x : null);
  const sx = gold ? S * 0.5 : S * 0.2;
  // order: +x, -x, +y, -y, +z, -z  (day sun glow sits high on +z/-x side via the sky face; golden sun low at -z)
  const imgs = [face("side", null), face("side", null), face("up", null), face("down", null), face("side", gold ? null : sx), face("side", sun(S * 0.5))];
  const t = new THREE.CubeTexture(imgs as unknown as HTMLImageElement[]); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  envCache[light] = t; return t;
}

export const tShop = () => ctex("shopFront", 1024, 960, (g, r) => {
  g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, 1024, 960);
  for (let i = 0; i < 90; i++) { g.fillStyle = "rgba(120,95,60,0.06)"; g.beginPath(); g.arc(r() * 1024, r() * 960, 20 + r() * 50, 0, 7); g.fill(); }
  g.fillStyle = "#1f4a3c"; g.fillRect(0, 600, 1024, 360);
  g.fillStyle = "#c9a24e"; g.fillRect(0, 590, 1024, 16); g.fillRect(0, 940, 1024, 20);
  const glass = (x: number, y: number, w: number, h: number) => {
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "#cfe6f2"); gr.addColorStop(1, "#7fa6bd");
    g.fillStyle = "#c9a24e"; g.fillRect(x - 10, y - 10, w + 20, h + 20); g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,255,255,0.45)"; g.beginPath(); g.moveTo(x + w * 0.2, y + h); g.lineTo(x + w * 0.4, y + h); g.lineTo(x + w * 0.8, y); g.lineTo(x + w * 0.6, y); g.fill();
  };
  glass(70, 650, 330, 270); glass(624, 650, 330, 270);
  g.fillStyle = "#c9a24e"; g.fillRect(430, 640, 164, 320); g.fillStyle = "#17382d"; g.fillRect(442, 652, 140, 308);
  g.fillStyle = "#9cc3d6"; g.fillRect(458, 668, 108, 150);
  g.fillStyle = "#c9a24e"; g.fillRect(560, 820, 14, 40);
  for (const x of [120, 700]) {
    g.save(); g.beginPath(); g.rect(x - 50, 700, 260, 60); g.clip();
    for (let k = -4; k < 12; k++) { g.fillStyle = k % 2 ? "#d43b3b" : "#f4f0e6"; g.beginPath(); g.moveTo(x - 50 + k * 40, 760); g.lineTo(x - 10 + k * 40, 760); g.lineTo(x + 30 + k * 40, 700); g.lineTo(x - 10 + k * 40, 700); g.fill(); }
    g.restore();
  }
  for (const x of [200, 700]) {
    g.fillStyle = "#f4efe3"; g.fillRect(x - 14, 160, 148, 230); g.fillStyle = "#6f8cc0"; g.fillRect(x, 174, 120, 202);
    g.fillStyle = "rgba(255,255,255,0.4)"; g.fillRect(x + 20, 174, 20, 202); g.fillStyle = "#f4efe3"; g.fillRect(x + 56, 174, 8, 202);
  }
  g.fillStyle = "#cfc4aa"; g.fillRect(0, 0, 1024, 70); g.fillStyle = "#b3a78c"; g.fillRect(0, 70, 1024, 10);
});
export const tPole = () => ctex("poleT", 64, 128, (g) => {
  g.fillStyle = "#f4f0e6"; g.fillRect(0, 0, 64, 128);
  for (let k = -2; k < 6; k++) { g.fillStyle = k % 2 ? "#d43b3b" : "#2f5fb0"; g.beginPath(); g.moveTo(0, k * 32); g.lineTo(64, k * 32 - 24); g.lineTo(64, k * 32 - 8); g.lineTo(0, k * 32 + 16); g.fill(); }
});
export const tCarpet = () => ctex("carpetT", 128, 128, (g) => { g.fillStyle = "#a02a35"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#d8b25a"; g.lineWidth = 6; g.strokeRect(10, 10, 108, 108); g.strokeStyle = "#6f1a24"; g.strokeRect(24, 24, 80, 80); });
export const tSpoon = () => ctex("spoonT", 256, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#f4fbff"); gr.addColorStop(0.45, "#a9d0ee"); gr.addColorStop(0.52, "#3a4a60"); gr.addColorStop(1, "#c9d2dc");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.ellipse(70, 60, 40, 14, -0.5, 0, 7); g.fill();
});
export const tPool = () => ctex("poolT", 256, 256, (g, r) => {
  g.fillStyle = "#19c4d0"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(220,255,255,0.35)"; g.lineWidth = 3; g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.quadraticCurveTo(x + 30, y - 12, x + 60, y); g.stroke(); }
});
export const tGlow = () => ctex("glowRectT", 256, 64, (g) => {
  const im = g.createImageData(256, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) {
    const nx = Math.abs(x - 127.5) / 128, ny = Math.abs(y - 31.5) / 32, d = (nx ** 3 + ny ** 3) ** (1 / 3), a = Math.max(0, 1 - d) ** 1.4;
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * a);
  }
  g.putImageData(im, 0, 0);
});
export const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
export const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
export const tKidWall = () => ctex("kidWallT", 2048, 640, (g, r) => {
  g.fillStyle = "#e3c9a0"; g.fillRect(0, 0, 2048, 640);
  for (let i = 0; i < 160; i++) { g.fillStyle = "rgba(150,110,70,0.07)"; g.beginPath(); g.arc(r() * 2048, r() * 640, 30 + r() * 90, 0, 7); g.fill(); }
  for (let wx = 120; wx < 2048; wx += 300) for (const wy of [90, 380]) { g.fillStyle = "#f6f0e2"; g.fillRect(wx - 10, wy - 10, 140, 190); g.fillStyle = "#7d97c7"; g.fillRect(wx, wy, 120, 170); g.fillStyle = "#f6f0e2"; g.fillRect(wx + 56, wy, 8, 170); }
  g.fillStyle = "rgba(90,60,40,0.3)"; g.fillRect(0, 600, 2048, 40);
});
export const tAwning = () => ctex("awningT", 128, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4f0e6" : "#c9373a"; g.fillRect(i * 16, 0, 16, 64); } });
export const tSpot = () => ctex("spotT", 128, 128, (g) => { g.fillStyle = "#4a4743"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#f2efe6"; g.lineWidth = 6; g.strokeRect(4, 4, 120, 120); });
