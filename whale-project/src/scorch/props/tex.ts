// Painted canvas textures for the whale world (all text-free, cached, deterministic).
import * as THREE from "three";
import { ctex, rng } from "../paint";

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const wrapDraw = (S: number, x: number, y: number, rad: number, fn: (x: number, y: number) => void) => {
  for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const cx = x + dx, cy = y + dy; if (cx > -rad && cx < S + rad && cy > -rad && cy < S + rad) fn(cx, cy); }
};
const blot = (g: G, x: number, y: number, rad: number, rgb: string, a: number, sy = 1) => {
  g.save(); g.translate(x, y); g.scale(1, sy);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2); g.restore();
};

/** beach sand, 1024 px = 16 m: grain, soft ripples, footprints, shells, seaweed, pebbles */
export const sandTex = () => ctex("w_sand", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#ead9ae"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S; wrapDraw(S, x, y, 160, (cx, cy) => blot(g, cx, cy, U(r, 60, 160), r() < 0.5 ? "205,170,110" : "255,244,210", U(r, 0.1, 0.22))); }
  // wind ripples: long gentle wavy lines
  g.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const y0 = r() * S, x0 = r() * S, len = U(r, 120, 330), amp = U(r, 2, 7), ph = r() * 6;
    const light = r() < 0.5;
    for (const dy of [-S, 0, S]) {
      g.strokeStyle = light ? "rgba(255,246,215,0.36)" : "rgba(170,130,80,0.22)"; g.lineWidth = U(r, 1.6, 3.4);
      g.beginPath();
      for (let t = 0; t <= len; t += 8) { const x = x0 + t, y = y0 + dy + Math.sin(t * 0.045 + ph) * amp + t * 0.04; t ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
  }
  for (let i = 0; i < 26000; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,90,50,0.34)" : "rgba(255,250,230,0.42)"; const s = 0.7 + r() * 1.7; g.fillRect(r() * S, r() * S, s, s); }
  // footprints: pairs of oval prints walking along
  g.fillStyle = "rgba(150,115,70,0.36)";
  for (let k = 0; k < 6; k++) { const bx = r() * S, by = r() * S, a = r() * TAU; for (let s = 0; s < 4; s++) { const px = bx + Math.cos(a) * s * 34 + Math.cos(a + 1.57) * (s % 2 ? 9 : -9), py = by + Math.sin(a) * s * 34 + Math.sin(a + 1.57) * (s % 2 ? 9 : -9);
    wrapDraw(S, px, py, 20, (cx, cy) => { g.save(); g.translate(cx, cy); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 11, 6, 0, 0, TAU); g.fill(); g.fillStyle = "rgba(255,245,215,0.3)"; g.beginPath(); g.ellipse(-2, -2, 8, 3, 0, 0, TAU); g.fill(); g.fillStyle = "rgba(150,115,70,0.36)"; g.restore(); }); } }
  // shells (cream spirals + fans), pebbles, seaweed squiggles
  for (let i = 0; i < 34; i++) {
    const x = r() * S, y = r() * S, k = Math.floor(r() * 3);
    wrapDraw(S, x, y, 20, (cx, cy) => {
      if (k === 0) { g.fillStyle = "#fff3de"; g.strokeStyle = "rgba(120,80,50,0.7)"; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy, 5 + r() * 3, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.arc(cx, cy, 2.2, 0, 4.5); g.stroke(); }
      else if (k === 1) { g.fillStyle = "#f6d7c2"; g.strokeStyle = "rgba(130,80,60,0.7)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx, cy + 7); g.arc(cx, cy, 8, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); for (let q = -2; q <= 2; q++) { g.beginPath(); g.moveTo(cx, cy + 7); g.lineTo(cx + q * 3.3, cy - 5); g.stroke(); } }
      else { g.fillStyle = r() < 0.5 ? "#9a8f86" : "#bda98a"; g.strokeStyle = "rgba(60,50,40,0.6)"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(cx, cy, 4 + r() * 4, 3 + r() * 2.5, r() * 3, 0, TAU); g.fill(); g.stroke(); }
    });
  }
  for (let i = 0; i < 9; i++) { const x = r() * S, y = r() * S, a = r() * TAU; wrapDraw(S, x, y, 60, (cx, cy) => { g.strokeStyle = "rgba(70,62,30,0.85)"; g.lineWidth = 3; g.beginPath(); for (let t = 0; t < 54; t += 5) { const px = cx + Math.cos(a) * t + Math.sin(t * 0.5) * 4, py = cy + Math.sin(a) * t + Math.cos(t * 0.5) * 4; t ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.strokeStyle = "rgba(105,95,45,0.7)"; g.lineWidth = 1.3; g.stroke(); }); }
});

/** sperm whale skin: wrinkled grey, 1024x512 mapped u = along the body (x1), v = around */
export const skinTex = () => ctex("w_skin", 1024, 512, (g, r) => {
  const W = 1024, H = 512;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#6e675f"); gr.addColorStop(0.45, "#5c5650"); gr.addColorStop(0.8, "#746c66"); gr.addColorStop(1, "#aaa098"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 120; i++) { const x = r() * W, y = r() * H; for (const dx of [-W, 0, W]) blot(g, x + dx, y, U(r, 30, 110), r() < 0.5 ? "40,48,60" : "150,158,170", U(r, 0.1, 0.24), 0.6); }
  // wrinkle lines: long wavy furrows with a light lip beside them
  for (let i = 0; i < 260; i++) {
    const x0 = r() * W, y0 = r() * H, len = U(r, 60, 240), amp = U(r, 2, 8), ph = r() * 6;
    for (const dx of [-W, 0, W]) {
      g.beginPath();
      for (let t = 0; t <= len; t += 6) { const x = x0 + dx + t, y = y0 + Math.sin(t * 0.06 + ph) * amp + Math.sin(t * 0.017 + ph) * 6; t ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = "rgba(20,18,24,0.72)"; g.lineWidth = U(r, 1.8, 4); g.stroke();
      g.translate(0, 3); g.strokeStyle = "rgba(215,205,205,0.34)"; g.lineWidth = 1.8; g.stroke(); g.translate(0, -3);
    }
  }
  // the tell-tale sperm-whale "prune" wrinkle patches (fine crosshatch)
  for (let k = 0; k < 14; k++) { const x = r() * W, y = r() * H; for (let q = 0; q < 24; q++) { const a = (r() - 0.5) * 0.6, l = U(r, 20, 46); g.strokeStyle = "rgba(25,30,40,0.35)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + (r() - 0.5) * 70, y + (r() - 0.5) * 50); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
  // scars: pale scratch bundles; circular sucker-scars; barnacle clusters
  for (let i = 0; i < 22; i++) { const x = r() * W, y = r() * H, a = r() * 3.1; for (let k = 0; k < 3; k++) { g.strokeStyle = "rgba(225,228,232,0.62)"; g.lineWidth = U(r, 1.5, 3); g.beginPath(); g.moveTo(x + k * 6, y + k * 3); g.quadraticCurveTo(x + Math.cos(a) * 30 + k * 6, y + Math.sin(a) * 30, x + Math.cos(a) * 70 + k * 6, y + Math.sin(a) * 70 + k * 3); g.stroke(); } }
  for (let i = 0; i < 18; i++) { const x = r() * W, y = r() * H; g.fillStyle = "rgba(215,218,222,0.45)"; g.strokeStyle = "rgba(30,36,44,0.6)"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, U(r, 8, 16), U(r, 7, 13), 0, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.ellipse(x, y, 4, 3, 0, 0, TAU); g.stroke(); }
  for (let k = 0; k < 10; k++) { const x = r() * W, y = r() * H; for (let q = 0; q < 14; q++) { const px = x + (r() - 0.5) * 50, py = y + (r() - 0.5) * 36, rad = U(r, 3, 6); g.fillStyle = "#e4e0d2"; g.strokeStyle = "rgba(60,56,48,0.9)"; g.lineWidth = 1.2; g.beginPath(); g.arc(px, py, rad, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#6a6458"; g.beginPath(); g.arc(px, py, rad * 0.4, 0, TAU); g.fill(); } }
  for (let i = 0; i < 6000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.1)"; g.fillRect(r() * W, r() * H, 2, 2); }
});

/** painted red dynamite crate: red planks, darker edge battens, nail heads, a bit of wear (NO text) */
export const crateTex = () => ctex("w_crate", 512, 512, (g, r) => {
  g.fillStyle = "#c3262b"; g.fillRect(0, 0, 512, 512);
  const pl = 5;
  for (let i = 0; i < pl; i++) {
    const y = i * (512 / pl);
    g.fillStyle = `rgb(${190 + Math.floor(r() * 24)},${34 + Math.floor(r() * 14)},${36 + Math.floor(r() * 12)})`; g.fillRect(0, y + 2, 512, 512 / pl - 4);
    g.strokeStyle = "rgba(70,10,12,0.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y + 1); g.lineTo(512, y + 1); g.stroke();
    for (let k = 0; k < 14; k++) { const gx = r() * 512, gy = y + 8 + r() * (512 / pl - 16); g.strokeStyle = "rgba(90,12,14,0.3)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(gx, gy); g.bezierCurveTo(gx + 40, gy - 3, gx + 90, gy + 3, gx + 140, gy); g.stroke(); }
    for (let k = 0; k < 5; k++) { const gx = r() * 512, gy = y + 8 + r() * (512 / pl - 16); blot(g, gx, gy, U(r, 8, 24), "250,200,150", 0.28, 0.5); }
  }
  g.fillStyle = "#8a1a1e"; g.fillRect(0, 0, 40, 512); g.fillRect(472, 0, 40, 512);
  g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(0, 0, 4, 512); g.fillRect(472, 0, 4, 512);
  for (const x of [20, 492]) for (let y = 30; y < 512; y += 100) { g.fillStyle = "#3c3a3c"; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.arc(x - 2, y - 2, 2, 0, TAU); g.fill(); }
  for (let i = 0; i < 220; i++) { g.fillStyle = "rgba(60,20,10,0.45)"; g.fillRect(r() * 512, r() * 512, U(r, 1, 5), U(r, 1, 3)); }
  for (let i = 0; i < 28; i++) { g.fillStyle = "rgba(230,190,140,0.55)"; g.fillRect(r() * 512, r() * 512, U(r, 3, 12), U(r, 1.5, 3)); } // chipped paint
});

/** sea: white-ish tile with sparkle dashes and thin crest streaks (multiplied by vertex colours) */
export const seaTex = () => ctex("w_sea", 512, 512, (g, r) => {
  const S = 512;
  g.fillStyle = "#e9f6ff"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) { const x = r() * S, y = r() * S; wrapDraw(S, x, y, 70, (cx, cy) => blot(g, cx, cy, U(r, 30, 70), "130,190,235", U(r, 0.15, 0.35), 0.5)); }
  g.lineCap = "round";
  for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S, w = U(r, 14, 42); wrapDraw(S, x, y, 50, (cx, cy) => { g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = U(r, 2, 3.4); g.beginPath(); g.moveTo(cx - w / 2, cy); g.quadraticCurveTo(cx, cy - w * 0.22, cx + w / 2, cy); g.stroke(); g.strokeStyle = "rgba(60,130,200,0.55)"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(cx - w * 0.4, cy + 4); g.quadraticCurveTo(cx, cy + 4 - w * 0.2, cx + w * 0.4, cy + 4); g.stroke(); }); }
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S; wrapDraw(S, x, y, 8, (cx, cy) => { g.fillStyle = "rgba(255,255,255,1)"; g.beginPath(); g.moveTo(cx - 7, cy); g.lineTo(cx, cy - 1.5); g.lineTo(cx + 7, cy); g.lineTo(cx, cy + 1.5); g.fill(); }); }
});
/** foam strip: alpha foam with lacy bubbly edge (256x64) */
export const foamTex = () => ctex("w_foam", 256, 64, (g, r) => {
  const im = g.createImageData(256, 64); const rr = rng(77); const nz = (x: number, y: number) => 0.5 + 0.5 * Math.sin(x * 0.19 + Math.sin(y * 0.3) * 2) * Math.cos(y * 0.23 + x * 0.05);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) {
    const v = y / 63, edge = 1 - Math.abs(v - 0.55) * 2, lace = nz(x * 1.7, y * 2.3) * 0.5 + rr() * 0.28, a = Math.max(0, Math.min(1, (edge * 1.1 + lace * 0.7 - 0.55) * 2.6)) * (v > 0.5 ? 1 : 0.65 + 0.3 * lace);
    const i = (y * 256 + x) * 4; im.data[i] = 255; im.data[i + 1] = 255; im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * a);
  }
  g.putImageData(im, 0, 0); void r;
});
/** splat decal: irregular blob + droplets, alpha */
export const splatTex = () => ctex("w_splat", 256, 256, (g, r) => {
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = "#fff"; g.beginPath();
  const n = 18; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, rad = 60 + r() * 36 + (i % 3 === 0 ? 22 : 0); const x = 128 + Math.cos(a) * rad, y = 128 + Math.sin(a) * rad; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fill();
  for (let i = 0; i < 16; i++) { const a = r() * TAU, d = U(r, 88, 118); g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, U(r, 3, 9), 0, TAU); g.fill(); }
  g.fillStyle = "rgba(0,0,0,0.18)"; g.beginPath(); g.arc(120, 124, 38, 0, TAU); g.fill();
});
export const starTex = () => ctex("w_star", 128, 128, (g) => {
  const im = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const dx = (x - 63.5) / 64, dy = (y - 63.5) / 64, d = Math.hypot(dx, dy), a = Math.max(0, 1 - d) ** 2.2 + Math.max(0, 1 - Math.abs(dx) * 7) * Math.max(0, 1 - Math.abs(dy)) ** 2 * 0.9 + Math.max(0, 1 - Math.abs(dy) * 7) * Math.max(0, 1 - Math.abs(dx)) ** 2 * 0.9;
    const i = (y * 128 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a)); }
  g.putImageData(im, 0, 0);
});
export const softTex = () => ctex("w_soft", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
/** long soft vertical-ish shaft / mist band */
export const mistTex = () => ctex("w_mist", 256, 64, (g) => {
  const im = g.createImageData(256, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) { const nx = Math.abs(x - 127.5) / 128, ny = Math.abs(y - 31.5) / 32, a = Math.max(0, 1 - nx ** 2.2) * Math.max(0, 1 - ny ** 1.6) * (0.75 + 0.25 * Math.sin(x * 0.06 + y * 0.1)); const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * a); }
  g.putImageData(im, 0, 0);
});

/** weathered wood (driftwood / table / log): grain streaks, knots */
export const woodTex = (key = "w_wood", base = "#b79a76", dark = "#6e5538") => ctex(key, 512, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) { const y = r() * 256, x = r() * 512; g.strokeStyle = r() < 0.6 ? dark : "rgba(255,240,210,0.7)"; g.globalAlpha = U(r, 0.12, 0.4); g.lineWidth = U(r, 1, 3); g.beginPath(); g.moveTo(x - 200, y); g.bezierCurveTo(x - 80, y + U(r, -8, 8), x + 80, y + U(r, -8, 8), x + 220, y + U(r, -6, 6)); g.stroke(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 5; i++) { const x = r() * 512, y = r() * 256; g.strokeStyle = "rgba(60,40,25,0.7)"; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(x, y, 5 * k, 3 * k, 0, 0, TAU); g.stroke(); } }
  for (let i = 0; i < 1200; i++) { g.fillStyle = "rgba(60,45,30,0.25)"; g.fillRect(r() * 512, r() * 256, 2, 1); }
});
export const barkTex = () => ctex("w_bark", 256, 256, (g, r) => {
  g.fillStyle = "#6b4a30"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { const x = r() * 256, w = U(r, 6, 14); g.fillStyle = r() < 0.5 ? "rgba(30,18,10,0.5)" : "rgba(160,120,80,0.35)"; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 16) g.lineTo(x + Math.sin(y * 0.05 + i) * 4 + (y % 32 ? 1 : -1) * 2, y); g.lineTo(x + w, 256); g.lineTo(x + w, 0); g.fill(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = "rgba(20,10,5,0.3)"; g.fillRect(r() * 256, r() * 256, 2, U(r, 4, 14)); }
});
export const rockTex = () => ctex("w_rock", 512, 512, (g, r) => {
  g.fillStyle = "#8d8b86"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) { const x = r() * 512, y = r() * 512; for (const dx of [-512, 0, 512]) blot(g, x + dx, y, U(r, 20, 90), r() < 0.5 ? "60,58,56" : "200,196,186", U(r, 0.15, 0.3)); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(35,32,30,0.55)"; g.lineWidth = U(r, 1, 2.6); g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += U(r, -30, 30); y += U(r, -30, 30); g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 18; i++) { const x = r() * 512, y = r() * 512; blot(g, x, y, U(r, 14, 40), r() < 0.5 ? "90,120,60" : "200,170,60", 0.38); }
  for (let i = 0; i < 8000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.18)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
});
/** asphalt for the car park (no markings) */
export const lotTex = () => ctex("w_lot", 1024, 1024, (g, r) => {
  const S = 1024; g.fillStyle = "#4d4a49"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 80; i++) { const x = r() * S, y = r() * S; wrapDraw(S, x, y, 150, (cx, cy) => blot(g, cx, cy, U(r, 50, 150), r() < 0.5 ? "30,28,28" : "120,114,108", U(r, 0.08, 0.2))); }
  for (let i = 0; i < 20000; i++) { g.fillStyle = ["rgba(25,24,24,0.4)", "rgba(170,160,150,0.34)", "rgba(90,86,82,0.4)"][Math.floor(r() * 3)]; const s = 0.8 + r() * 2.4; g.fillRect(r() * S, r() * S, s, s); }
  for (let i = 0; i < 12; i++) { g.strokeStyle = "rgba(14,12,12,0.8)"; g.lineWidth = U(r, 1.4, 3); g.beginPath(); let x = r() * S, y = r() * S, a = r() * TAU; g.moveTo(x, y); for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 14; i++) { const x = r() * S, y = r() * S; wrapDraw(S, x, y, 40, (cx, cy) => blot(g, cx, cy, U(r, 14, 34), "20,22,34", 0.55, 0.7)); }
});
/** forest floor: dark needle litter, moss patches, roots */
export const forestTex = () => ctex("w_forest", 1024, 1024, (g, r) => {
  const S = 1024; g.fillStyle = "#4a5a2e"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S; wrapDraw(S, x, y, 150, (cx, cy) => blot(g, cx, cy, U(r, 40, 150), ["70,48,28", "40,70,30", "120,100,50", "60,80,40"][Math.floor(r() * 4)], U(r, 0.2, 0.36))); }
  g.lineCap = "round";
  for (let i = 0; i < 6000; i++) { const x = r() * S, y = r() * S, a = r() * TAU, l = U(r, 4, 10); g.strokeStyle = r() < 0.5 ? "rgba(110,76,40,0.55)" : "rgba(30,44,20,0.5)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S; g.fillStyle = r() < 0.5 ? "#d8cf9c" : "#b8473a"; g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI, true); g.fill(); g.fillStyle = "#efe6cf"; g.fillRect(x - 1, y, 2, 4); }
});
/** park lawn: mown stripes + clover + daisies */
export const lawnTex = () => ctex("w_lawn", 1024, 1024, (g, r) => {
  const S = 1024; g.fillStyle = "#6cb23e"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "rgba(255,255,160,0.06)" : "rgba(20,80,10,0.06)"; g.fillRect(i * 128, 0, 128, S); }
  for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S; wrapDraw(S, x, y, 120, (cx, cy) => blot(g, cx, cy, U(r, 40, 120), r() < 0.5 ? "150,205,80" : "70,130,40", U(r, 0.18, 0.32))); }
  g.lineWidth = 1.8; g.lineCap = "round";
  for (let i = 0; i < 3500; i++) { const x = r() * S, y = r() * S, h = U(r, 6, 14); g.strokeStyle = r() < 0.4 ? "rgba(190,235,120,0.4)" : "rgba(60,120,30,0.5)"; g.beginPath(); g.moveTo(x - 2, y - h); g.lineTo(x, y); g.lineTo(x + 2, y - h * 0.8); g.stroke(); }
  for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S; g.fillStyle = "#fff"; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.05) * 3, y + Math.sin(k * 1.05) * 3, 2.2, 1.2, k * 1.05, 0, TAU); g.fill(); } g.fillStyle = "#f2c230"; g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fill(); }
});
export const pathTex = () => ctex("w_path", 256, 256, (g, r) => {
  g.fillStyle = "#cfc2a6"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 18; i++) blot(g, r() * 256, r() * 256, U(r, 30, 70), r() < 0.5 ? "150,130,100" : "240,230,205", 0.2);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,75,55,0.35)" : "rgba(255,250,235,0.4)"; g.fillRect(r() * 256, r() * 256, 2, 2); }
});
/** pond water (rippled, dark teal + sky reflection streaks) */
export const pondTex = () => ctex("w_pond", 512, 512, (g, r) => {
  const S = 512; const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, "#5c8a88"); gr.addColorStop(1, "#2f5c64"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, w = U(r, 30, 110); wrapDraw(S, x, y, 120, (cx, cy) => { g.strokeStyle = "rgba(220,240,240,0.35)"; g.lineWidth = U(r, 1.6, 3); g.beginPath(); g.ellipse(cx, cy, w, w * 0.18, 0, 0, TAU); g.stroke(); }); }
  for (let i = 0; i < 30; i++) { const x = r() * S, y = r() * S; wrapDraw(S, x, y, 80, (cx, cy) => blot(g, cx, cy, U(r, 30, 80), "230,235,210", 0.18, 0.4)); }
});
/** plaster / siding wall for the motel + diner: horizontal siding with a window/door grid. */
export const sidingTex = (key: string, base: string, trim: string) => ctex("w_siding_" + key, 512, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, y + 13, 512, 3); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, y, 512, 2); }
  for (let i = 0; i < 50; i++) blot(g, r() * 512, r() * 256, U(r, 20, 60), "90,70,50", 0.1);
  g.fillStyle = trim; g.fillRect(0, 0, 512, 8); g.fillRect(0, 248, 512, 8);
});
/** window grid strip for motel/diner facades (glass + frames), 1024x256 */
export const shopFrontTex = (key: string, wall: string, glassTop = "#c6e4f0", glassBot = "#6e9ab4", awn1 = "#d3453a", awn2 = "#f3eee0") => ctex("w_shopf_" + key, 1024, 512, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 40; i++) blot(g, r() * 1024, r() * 512, U(r, 30, 90), "110,90,70", 0.1);
  g.fillStyle = "#3a3a42"; g.fillRect(0, 0, 1024, 30);
  const win = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = "#f4efe3"; g.fillRect(x - 8, y - 8, w + 16, h + 16);
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, glassTop); gr.addColorStop(1, glassBot); g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,255,255,0.4)"; g.beginPath(); g.moveTo(x + w * 0.1, y + h); g.lineTo(x + w * 0.3, y + h); g.lineTo(x + w * 0.7, y); g.lineTo(x + w * 0.5, y); g.fill();
    g.fillStyle = "#f4efe3"; g.fillRect(x + w / 2 - 3, y, 6, h);
    g.fillStyle = "rgba(255,200,120,0.25)"; g.fillRect(x, y + h * 0.7, w, h * 0.3);
  };
  for (let k = 0; k < 4; k++) win(40 + k * 250, 140, 190, 230);
  g.fillStyle = "#2c2c34"; g.fillRect(0, 440, 1024, 72);
  for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? awn1 : awn2; g.fillRect(k * 64, 30, 64, 70); }
});
/** the tarmac bays: yellow/white stripes drawn once on a transparent canvas (one bay = 1 unit) */
export const bayTex = () => ctex("w_bay", 128, 256, (g) => { g.clearRect(0, 0, 128, 256); g.fillStyle = "rgba(240,236,220,0.9)"; g.fillRect(0, 0, 6, 256); g.fillRect(122, 0, 6, 256); g.fillStyle = "rgba(0,0,0,0.12)"; for (let i = 0; i < 40; i++) g.fillRect((i % 2) * 122, (i * 53) % 256, 6, 4 + (i % 5)); });

/** chalkboard canvas, redrawn each frame at progress p (0..1). NO letters: whale outline -> dashed cuts -> chunks -> gulls + arrows. */
export const makeChalk = () => {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 1280;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const g = cv.getContext("2d")!;
  const slate = () => {
    g.fillStyle = "#26382f"; g.fillRect(0, 0, 1024, 1280);
    const r = rng(31);
    for (let i = 0; i < 40; i++) blot(g, r() * 1024, r() * 1280, U(r, 60, 220), "170,190,175", 0.07, 0.6);
    for (let i = 0; i < 30; i++) { g.strokeStyle = "rgba(180,200,185,0.07)"; g.lineWidth = U(r, 20, 60); g.beginPath(); const x = r() * 1024, y = r() * 1280; g.moveTo(x, y); g.lineTo(x + U(r, 80, 260), y + U(r, -40, 40)); g.stroke(); }
    for (let i = 0; i < 4000; i++) { g.fillStyle = "rgba(255,255,255,0.03)"; g.fillRect(r() * 1024, r() * 1280, 2, 2); }
  };
  // strokes: polylines in board pixels
  type St = { pts: [number, number][]; w: number; dash?: boolean; col?: string };
  const whale: [number, number][] = [[150, 560], [190, 470], [270, 410], [380, 395], [470, 420], [560, 470], [650, 500], [760, 480], [840, 400], [900, 330], [940, 360], [930, 450], [905, 520], [860, 560], [800, 580], [700, 600], [560, 620], [420, 640], [300, 640], [210, 620], [150, 560]];
  const eye: [number, number][] = [[258, 500], [262, 494], [270, 494], [274, 500], [270, 506], [262, 506], [258, 500]];
  const jaw: [number, number][] = [[160, 575], [250, 580], [330, 590]];
  const cuts: St[] = [0, 1, 2, 3, 4].map((i) => ({ pts: [[230 + i * 115, 370 + (i % 2) * 10], [230 + i * 115 + 20, 690]] as [number, number][], w: 6, dash: true, col: "#ffd9a0" }));
  const cutH: St = { pts: [[170, 540], [880, 560]], w: 6, dash: true, col: "#ffd9a0" };
  const chunks: St[] = []; for (let i = 0; i < 9; i++) { const cx = 180 + (i % 5) * 150, cy = 820 + Math.floor(i / 5) * 120 + (i % 2) * 18, rr = 34 + (i * 7) % 18; const pts: [number, number][] = []; for (let k = 0; k <= 10; k++) { const a = (k / 10) * 6.283; pts.push([cx + Math.cos(a) * rr * (1 + 0.15 * Math.sin(a * 3 + i)), cy + Math.sin(a) * rr * 0.72]); } chunks.push({ pts, w: 6, col: "#f0f5ff" }); }
  const gullAt = (cx: number, cy: number, s: number): St[] => [{ pts: [[cx - 70 * s, cy + 14 * s], [cx - 36 * s, cy - 24 * s], [cx, cy], [cx + 36 * s, cy - 24 * s], [cx + 70 * s, cy + 14 * s]], w: 7, col: "#ffffff" }, { pts: [[cx, cy], [cx + 3 * s, cy + 12 * s]], w: 6, col: "#ffe08a" }];
  const arrow = (x0: number, y0: number, x1: number, y1: number): St[] => { const a = Math.atan2(y1 - y0, x1 - x0); return [{ pts: [[x0, y0], [x1, y1]], w: 6, col: "#ffe08a" }, { pts: [[x1 - Math.cos(a - 0.5) * 34, y1 - Math.sin(a - 0.5) * 34], [x1, y1], [x1 - Math.cos(a + 0.5) * 34, y1 - Math.sin(a + 0.5) * 34]], w: 6, col: "#ffe08a" }]; };
  const gulls = [...gullAt(250, 1100, 1.2), ...gullAt(520, 1050, 1.0), ...gullAt(760, 1130, 1.3), ...gullAt(420, 1190, 0.8)];
  const arrows = [...arrow(330, 960, 270, 1060), ...arrow(520, 960, 520, 1030), ...arrow(700, 960, 760, 1070)];
  const phases: { a: number; b: number; strokes: St[] }[] = [
    { a: 0, b: 0.3, strokes: [{ pts: whale, w: 8 }, { pts: eye, w: 5 }, { pts: jaw, w: 5 }] },
    { a: 0.3, b: 0.55, strokes: [...cuts, cutH] },
    { a: 0.55, b: 0.75, strokes: chunks },
    { a: 0.75, b: 1.0, strokes: [...arrows, ...gulls] },
  ];
  const len = (p: [number, number][]) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
  const stroke = (s: St, frac: number) => {
    const L = len(s.pts), target = L * frac; let acc = 0;
    g.strokeStyle = s.col ?? "#f6f6ee"; g.lineWidth = s.w; g.lineCap = "round"; g.lineJoin = "round"; g.setLineDash(s.dash ? [26, 20] : []);
    g.beginPath(); g.moveTo(s.pts[0][0], s.pts[0][1]);
    for (let i = 1; i < s.pts.length; i++) { const d = Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]); if (acc + d <= target) { g.lineTo(s.pts[i][0], s.pts[i][1]); acc += d; } else { const k = (target - acc) / d; g.lineTo(s.pts[i - 1][0] + (s.pts[i][0] - s.pts[i - 1][0]) * k, s.pts[i - 1][1] + (s.pts[i][1] - s.pts[i - 1][1]) * k); break; } }
    g.globalAlpha = 0.95; g.stroke(); g.globalAlpha = 0.25; g.lineWidth = s.w * 2.1; g.stroke(); g.globalAlpha = 1; g.setLineDash([]);
  };
  let last = -1;
  const draw = (p: number) => {
    const q = Math.round(p * 600); if (q === last) return; last = q;
    slate();
    for (const ph of phases) {
      if (p <= ph.a) continue;
      const k = Math.min(1, (p - ph.a) / (ph.b - ph.a)), n = ph.strokes.length;
      ph.strokes.forEach((s, i) => { const fr = Math.max(0, Math.min(1, k * n - i)); if (fr > 0) stroke(s, fr); });
    }
    tex.needsUpdate = true;
  };
  draw(0);
  return { tex, draw };
};

/** soft cumulus billboard puff: painted light-top / dark-underside lumps, alpha-feathered edge (white-grey; tint with instance colour) */
export const puffTex = () => ctex("w_puff", 256, 256, (g, r) => {
  g.clearRect(0, 0, 256, 256);
  const lump = (x: number, y: number, rad: number, a: number, rgb: string) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.6, `rgba(${rgb},${a * 0.7})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = U(r, 0, 46); lump(128 + Math.cos(a) * d, 138 + Math.sin(a) * d * 0.8, U(r, 44, 64), 0.85, "150,148,150"); }
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = U(r, 0, 42); lump(124 + Math.cos(a) * d, 112 + Math.sin(a) * d * 0.8, U(r, 34, 54), 0.8, "255,255,255"); }
  for (let i = 0; i < 4; i++) lump(U(r, 90, 170), U(r, 70, 110), U(r, 22, 34), 0.5, "255,255,255");
  g.globalCompositeOperation = "destination-in"; const m = g.createRadialGradient(128, 128, 20, 128, 128, 126); m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(0.7, "rgba(0,0,0,0.85)"); m.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = m; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = "source-over";
});
/** flame tongue billboard: white-yellow core -> orange -> red rim, soft edges (HDR via instance colour) */
export const flameTex = () => ctex("w_flame", 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 70, 0, 64, 70, 62); gr.addColorStop(0, "rgba(255,255,235,1)"); gr.addColorStop(0.25, "rgba(255,225,120,1)"); gr.addColorStop(0.55, "rgba(255,130,30,0.95)"); gr.addColorStop(0.85, "rgba(190,40,10,0.6)"); gr.addColorStop(1, "rgba(120,20,5,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

// ================================================================ v3: normal / roughness maps + richer procedural surfaces
const ncache = new Map<string, THREE.CanvasTexture>();
const lin = (cv: HTMLCanvasElement, key: string, srgb = false) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; ncache.set(key, t); return t; };
const sn = (x: number, y: number, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 17.3) * 43758.5453; return v - Math.floor(v); };
/** tileable value noise on a period grid */
const tnoise = (x: number, y: number, per: number, s = 0) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const c = (a: number, b: number) => sn(((xi + a) % per + per) % per, ((yi + b) % per + per) % per, s); return (c(0, 0) * (1 - u) + c(1, 0) * u) * (1 - v) + (c(0, 1) * (1 - u) + c(1, 1) * u) * v; };
/** height function (tileable, 0..1) -> tangent-space normal map (OpenGL convention) */
export const normalTex = (key: string, S: number, strength: number, hf: (x: number, y: number) => number) => {
  const hit = ncache.get(key); if (hit) return hit;
  const H = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] = hf(x, y);
  const cv = document.createElement("canvas"); cv.width = cv.height = S; const g = cv.getContext("2d")!, im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S]) * strength, dy = (H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x]) * strength, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    im.data[i] = Math.round((-dx / l * 0.5 + 0.5) * 255); im.data[i + 1] = Math.round((dy / l * 0.5 + 0.5) * 255); im.data[i + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return lin(cv, key);
};
/** grey map from a function (roughness etc.; G channel used) */
export const greyTex = (key: string, S: number, f: (x: number, y: number) => number) => {
  const hit = ncache.get(key); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = cv.height = S; const g = cv.getContext("2d")!, im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = Math.max(0, Math.min(255, Math.round(f(x, y) * 255))), i = (y * S + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return lin(cv, key);
};
/** sand relief: wind ripples (wavy ridges) + fine grain, tile = 16 m like sandTex */
export const sandNormal = () => normalTex("w_sandN", 512, 2.6, (x, y) => {
  const S = 512, w = tnoise(x / 64, y / 64, 8, 3) * 38 + tnoise(x / 24, y / 24, 22, 4) * 6, ridge = Math.sin(((y + w) / S) * TAU * 9) * 0.5 + 0.5;
  const r2 = Math.sin(((x * 0.35 + y + w * 1.4) / S) * TAU * 5) * 0.5 + 0.5;
  return ridge * 0.55 + r2 * 0.25 + tnoise(x / 2, y / 2, 256, 9) * 0.22;
});
/** wet-sand sheen strip (alpha): sky-coloured streaks stretched along the waterline, fades both ways */
export const sheenTex = () => ctex("w_sheen", 512, 128, (g, r) => {
  g.clearRect(0, 0, 512, 128);
  for (let i = 0; i < 160; i++) { const x = r() * 512, y = r() * 128, w = U(r, 30, 140), a = U(r, 0.08, 0.28); for (const dx of [-512, 0, 512]) { const gr = g.createLinearGradient(x + dx - w, 0, x + dx + w, 0); gr.addColorStop(0, "rgba(220,238,255,0)"); gr.addColorStop(0.5, `rgba(235,246,255,${a})`); gr.addColorStop(1, "rgba(220,238,255,0)"); g.fillStyle = gr; g.fillRect(x + dx - w, y, w * 2, U(r, 1.5, 4)); } }
  for (let i = 0; i < 400; i++) { g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(r() * 512, r() * 128, U(r, 1, 3), 1); }
});
/** ocean wave normal map (tileable): crossing swells + choppy ripples */
export const waveNormal = () => normalTex("w_waveN", 256, 3.2, (x, y) => {
  let h = 0; const S = 256;
  for (const [kx, ky, a, ph] of [[2, 1, 1, 0.3], [-1, 3, 0.7, 1.7], [4, -2, 0.45, 2.9], [3, 5, 0.3, 4.1], [-6, 2, 0.22, 5.3]] as const) h += a * Math.sin((x * kx + y * ky) / S * TAU + ph + tnoise(x / 40, y / 40, 6, 1) * 2);
  return h * 0.5 + 0.5 + tnoise(x / 6, y / 6, 43, 5) * 0.1;
});
/** asphalt v2: aggregate (multi-tone stones), tar patches, cracks, oil stains with sheen. 1024 px = 20 m */
export const lotTexV3 = () => ctex("w_lot3", 1024, 1024, (g, r) => {
  const S = 1024; g.fillStyle = "#4a4746"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S; wrapDraw(S, x, y, 160, (cx, cy) => blot(g, cx, cy, U(r, 50, 160), r() < 0.5 ? "28,26,28" : "130,124,116", U(r, 0.08, 0.22))); }
  // tar-patch rectangles (resurfacing) with a faint seam
  for (let i = 0; i < 5; i++) { const x = r() * S, y = r() * S, w = U(r, 120, 300), h = U(r, 80, 200); g.fillStyle = "rgba(24,22,24,0.2)"; g.fillRect(x, y, w, h); g.strokeStyle = "rgba(10,10,10,0.55)"; g.lineWidth = 2; g.strokeRect(x, y, w, h); }
  // aggregate: stones in several tones with a lit side
  const cols = ["rgba(150,142,134,0.8)", "rgba(96,90,88,0.8)", "rgba(190,176,160,0.7)", "rgba(60,58,60,0.8)", "rgba(168,120,96,0.55)"];
  for (let i = 0; i < 52000; i++) { const x = r() * S, y = r() * S, s = 0.8 + r() * 2.8; g.fillStyle = cols[Math.floor(r() * 5)]; g.beginPath(); g.ellipse(x, y, s, s * 0.75, r() * 3, 0, TAU); g.fill(); if (s > 2) { g.fillStyle = "rgba(255,250,240,0.22)"; g.fillRect(x - s * 0.5, y - s * 0.6, s * 0.7, s * 0.4); } }
  // cracks (branching) + dark infill
  const crack = (x: number, y: number, a: number, len: number, w: number) => { g.strokeStyle = "rgba(10,9,10,0.85)"; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); for (let d = 0; d < len; d += 9) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); if (r() < 0.05) crack(x, y, a + (r() < 0.5 ? -1 : 1) * 0.8, len * 0.35, w * 0.6); } g.stroke(); g.strokeStyle = "rgba(180,170,160,0.16)"; g.lineWidth = 1; g.translate(1.5, 1.5); g.stroke(); g.translate(-1.5, -1.5); };
  for (let i = 0; i < 14; i++) crack(r() * S, r() * S, r() * TAU, U(r, 140, 420), U(r, 1.6, 3.4));
  // oil stains: dark blob + iridescent rim (parking-bay drips)
  for (let i = 0; i < 22; i++) { const x = r() * S, y = r() * S, rad = U(r, 14, 40); wrapDraw(S, x, y, rad * 1.4, (cx, cy) => { blot(g, cx, cy, rad, "14,16,26", 0.6, 0.75); const gr = g.createRadialGradient(cx, cy, rad * 0.5, cx, cy, rad); gr.addColorStop(0, "rgba(90,70,150,0)"); gr.addColorStop(0.7, "rgba(70,120,140,0.16)"); gr.addColorStop(0.9, "rgba(150,90,120,0.14)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }); }
  // tyre rub lines
  for (let i = 0; i < 8; i++) { g.fillStyle = "rgba(12,12,14,0.16)"; g.fillRect(r() * S, r() * S, U(r, 120, 380), U(r, 6, 12)); }
});
export const lotNormalV3 = () => normalTex("w_lotN", 512, 2.2, (x, y) => tnoise(x / 3, y / 3, 170, 2) * 0.55 + tnoise(x / 1.2, y / 1.2, 426, 3) * 0.45 + 0.35 * (tnoise(x / 30, y / 30, 17, 8)));
/** oil stains are glossier: roughness map (G) */
export const lotRough = () => greyTex("w_lotR", 256, (x, y) => 0.8 - 0.35 * Math.max(0, tnoise(x / 20, y / 20, 13, 12) - 0.7) * 3 - 0.08 * tnoise(x / 2, y / 2, 128, 4));
/** red painted dynamite-crate planks: red lacquer over grain, edge wear, scuffs (no text) */
export const crateWood = () => ctex("w_cratew", 256, 128, (g, r) => {
  g.fillStyle = "#c8282c"; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 46; i++) { const y = r() * 128; g.strokeStyle = r() < 0.7 ? "rgba(80,10,14,0.35)" : "rgba(255,150,130,0.22)"; g.lineWidth = U(r, 0.8, 2.4); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x * 0.04 + i) * 2.2 + U(r, -1, 1)); g.stroke(); }
  for (let i = 0; i < 3; i++) { const x = r() * 256, y = r() * 128; g.strokeStyle = "rgba(70,8,12,0.5)"; g.lineWidth = 1.2; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(x, y, 6 * k, 2.4 * k, 0, 0, TAU); g.stroke(); } }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(232,196,150,0.55)"; g.fillRect(r() * 256, r() * 128, U(r, 2, 9), U(r, 1, 2.4)); }
  for (let i = 0; i < 18; i++) blot(g, r() * 256, r() * 128, U(r, 6, 20), "70,24,16", 0.2);
});
/** stencilled label: DYNAMITE in block stencil letters + bars + a flame mark (white on transparent, tinted by material colour) */
export const dynamiteLabel = () => ctex("w_dynlabel", 512, 256, (g) => {
  g.clearRect(0, 0, 512, 256);
  g.fillStyle = "rgba(244,236,214,0.92)"; g.fillRect(14, 14, 484, 228);
  g.fillStyle = "#2a1a16"; g.fillRect(24, 24, 464, 208);
  g.fillStyle = "#f4ecd6"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 104px Impact, 'Arial Black', Arial, sans-serif";
  g.fillText("DYNAMITE", 256, 112);
  g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; for (let x = 36; x < 480; x += 52) g.fillRect(x, 50, 5, 124); g.globalCompositeOperation = "source-over";   // stencil bridges
  g.fillStyle = "#f4ecd6"; g.fillRect(40, 176, 432, 7); g.fillRect(40, 192, 432, 7);
  g.fillStyle = "#e8392a"; g.beginPath(); g.moveTo(256, 206); g.quadraticCurveTo(240, 220, 256, 230); g.quadraticCurveTo(272, 220, 256, 206); g.fill();
});
/** painted metal with wear: base colour, edge-wear speckle, scratches, dirt streaks (tileable 256) */
export const paintWear = (key: string, base: string, wear = "#cfa57a", dirt = "rgba(60,40,24,0.25)") => ctex("w_paint_" + key, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 256; wrapDraw(256, x, y, 60, (cx, cy) => blot(g, cx, cy, U(r, 24, 60), r() < 0.5 ? "255,236,210" : "40,20,10", U(r, 0.05, 0.14))); }
  for (let i = 0; i < 38; i++) { const x = r() * 256; g.fillStyle = dirt; g.fillRect(x, 0, U(r, 1.5, 6), 256); }
  g.lineCap = "round"; for (let i = 0; i < 40; i++) { const x = r() * 256, y = r() * 256, a = r() * 3.1; g.strokeStyle = wear; g.globalAlpha = U(r, 0.25, 0.7); g.lineWidth = U(r, 0.6, 1.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * U(r, 6, 26), y + Math.sin(a) * U(r, 6, 26)); g.stroke(); }
  g.globalAlpha = 1; for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.7 ? wear : "rgba(20,10,5,0.4)"; g.fillRect(r() * 256, r() * 256, U(r, 1, 3), U(r, 1, 2.5)); }
});
/** wood v3: planks/grain with rings + knots. base/dark hex */
export const woodTexV3 = (key: string, base: string, dark: string) => ctex("w_wood3_" + key, 512, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 130; i++) { const y = r() * 256, x = r() * 512, amp = U(r, 1, 6); g.strokeStyle = r() < 0.62 ? dark : "rgba(255,240,205,0.8)"; g.globalAlpha = U(r, 0.08, 0.32); g.lineWidth = U(r, 0.7, 2.6); g.beginPath(); g.moveTo(x - 260, y); for (let k = -260; k <= 260; k += 52) g.lineTo(x + k, y + Math.sin(k * 0.021 + i) * amp); g.stroke(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 4; i++) { const x = r() * 512, y = r() * 256; for (let k = 6; k > 0; k--) { g.strokeStyle = `rgba(50,32,18,${0.12 + 0.07 * (6 - k)})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y, 4 * k + 10, 2.4 * k + 4, 0, 0, TAU); g.stroke(); } }
  for (let i = 0; i < 1500; i++) { g.fillStyle = "rgba(50,35,22,0.22)"; g.fillRect(r() * 512, r() * 256, U(r, 1, 3), 1); }
});
export const woodNormal = () => normalTex("w_woodN", 256, 1.6, (x, y) => 0.5 + 0.28 * Math.sin((y + tnoise(x / 40, y / 40, 6, 2) * 24) * 0.31) + 0.2 * tnoise(x / 3, y / 9, 85, 4));
/** shingle sheet (asphalt/cedar tabs) for roofs, tileable 256 */
export const shingleTexV3 = (base: string) => ctex("w_shingle_" + base, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const rows = 8, rh = 256 / rows, tw = 32;
  for (let j = 0; j < rows; j++) for (let i = -1; i < 256 / tw + 1; i++) {
    const x = i * tw + (j % 2) * tw / 2, y = j * rh, k = U(r, 0.8, 1.12);
    g.fillStyle = `rgba(${k > 1 ? 255 : 0},${k > 1 ? 240 : 0},${k > 1 ? 220 : 0},${Math.abs(k - 1) * 0.9})`; g.fillRect(x, y, tw, rh);
    g.fillStyle = "rgba(0,0,0,0.38)"; g.fillRect(x, y, 1.6, rh); g.fillRect(x, y + rh - 2.2, tw, 2.2);
    g.fillStyle = "rgba(255,245,225,0.2)"; g.fillRect(x + 1.6, y, tw - 1.6, 1.6);
  }
  for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.1)"; g.fillRect(r() * 256, r() * 256, 2, 1); }
});
/** bark v3 (tileable 256): deep vertical furrows + lighter plates, moss specks */
export const barkTexV3 = (base = "#6b4a30") => ctex("w_bark3_" + base, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { const x = r() * 256, w = U(r, 5, 16); for (const dx of [-256, 0, 256]) { g.fillStyle = r() < 0.45 ? "rgba(24,14,8,0.6)" : "rgba(190,150,105,0.32)"; g.beginPath(); g.moveTo(x + dx, 0); for (let y = 0; y <= 256; y += 16) g.lineTo(x + dx + Math.sin(y * 0.05 + i) * 4, y); g.lineTo(x + dx + w, 256); for (let y = 256; y >= 0; y -= 16) g.lineTo(x + dx + w + Math.sin(y * 0.04 + i) * 3, y); g.fill(); } }
  for (let i = 0; i < 1100; i++) { g.fillStyle = "rgba(18,10,5,0.35)"; g.fillRect(r() * 256, r() * 256, 2, U(r, 4, 16)); }
  for (let i = 0; i < 40; i++) blot(g, r() * 256, r() * 256, U(r, 6, 16), "90,120,50", 0.22);
});
export const barkNormal = () => normalTex("w_barkN", 256, 2.4, (x, y) => 0.5 + 0.4 * Math.sin((x + tnoise(x / 30, y / 60, 8, 6) * 22) * 0.35) + 0.25 * tnoise(x / 4, y / 14, 64, 7));
/** lawn blades v3: dense blade strokes in many greens, clover, mown stripes (1024 px = 12 m) */
export const grassTexV3 = (base = "#5faa3a") => ctex("w_grass3_" + base, 1024, 1024, (g, r) => {
  const S = 1024; g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 100; i++) { const x = r() * S, y = r() * S; wrapDraw(S, x, y, 130, (cx, cy) => blot(g, cx, cy, U(r, 40, 130), r() < 0.5 ? "170,215,90" : "40,110,40", U(r, 0.2, 0.34))); }
  g.lineCap = "round";
  const gc = ["rgba(30,98,32,0.55)", "rgba(80,150,50,0.55)", "rgba(150,205,80,0.5)", "rgba(46,120,40,0.6)", "rgba(200,225,110,0.4)"];
  for (let i = 0; i < 16000; i++) { const x = r() * S, y = r() * S, h = U(r, 5, 15), lean = U(r, -3.5, 3.5); g.strokeStyle = gc[Math.floor(r() * 5)]; g.lineWidth = U(r, 1, 2); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.3, y - h * 0.6, x + lean, y - h); g.stroke(); }
  for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S; g.fillStyle = "rgba(40,110,38,0.7)"; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + Math.cos(k * 2.1) * 3, y + Math.sin(k * 2.1) * 3, 2.6, 0, TAU); g.fill(); } }
  for (let i = 0; i < 18; i++) { const x = r() * S, y = r() * S; g.fillStyle = r() < 0.5 ? "#fff" : "#ffd84a"; g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill(); }
});
/** burlap / canvas weave (sandbags, rope-ish) 128 px */
export const burlapTex = (base = "#cdbb92") => ctex("w_burlap_" + base, 128, 128, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) { g.fillStyle = `rgba(90,70,40,${0.12 + r() * 0.12})`; g.fillRect(0, y, 128, 1.6); }
  for (let x = 0; x < 128; x += 4) { g.fillStyle = `rgba(255,240,200,${0.1 + r() * 0.12})`; g.fillRect(x, 0, 1.6, 128); }
  for (let i = 0; i < 60; i++) blot(g, r() * 128, r() * 128, U(r, 8, 24), "120,100,60", 0.14);
  for (let i = 0; i < 400; i++) { g.fillStyle = "rgba(70,55,35,0.25)"; g.fillRect(r() * 128, r() * 128, 2, 1); }
});
