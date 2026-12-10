// Painted canvas textures for the Scorch world (text-free).
import { ctex } from "./paint";

export const tAsphalt = () => ctex("asphaltT", 512, 256, (g, r) => {
  g.fillStyle = "#55504b"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? "rgba(30,28,26,0.22)" : "rgba(150,142,132,0.2)"; g.fillRect(r() * 512, r() * 256, 1 + r() * 3, 1 + r() * 3); }
  g.fillStyle = "#e8e2d4"; for (let x = 0; x < 512; x += 256) g.fillRect(x, 124, 128, 8);
  g.fillStyle = "#d9b84a"; g.fillRect(0, 10, 512, 4); g.fillRect(0, 17, 512, 4); g.fillRect(0, 235, 512, 4); g.fillRect(0, 242, 512, 4);
});
export const tPaving = (key = "pavingT", a = "#cfc8bb", j = "#a39d92") => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = j; g.fillRect(0, 0, 512, 512);
  const c = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    const L = 0.94 + r() * 0.1; g.fillStyle = `rgb(${Math.round(c[0] * L)},${Math.round(c[1] * L)},${Math.round(c[2] * L)})`;
    g.fillRect(x * 85.3 + 2, y * 85.3 + 2, 81, 81);
  }
  for (let i = 0; i < 200; i++) { g.fillStyle = "rgba(90,80,65,0.08)"; g.beginPath(); g.arc(r() * 512, r() * 512, 3 + r() * 9, 0, 7); g.fill(); }
});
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
