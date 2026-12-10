// Word-by-word captions (captions ON): one word (short words join the next) per voice word, hard swap at the word's start
// frame, 3-frame pop-in, uppercase heavy sans with thick black outline, key words yellow.
// Multi-word tokens in words.json ("November 1970", "Exploding Whale Memorial Park") are one caption; when the single line
// would be wider than 90 % of the frame it wraps to two balanced lines. No captions during the 4-frame flash (1000-1003).
import React from "react";
import words from "./words.json";

type W = { w: string; s: number; e: number };
const SHORT = new Set(["a", "an", "the", "it", "his", "in", "on", "of", "to", "and", "at", "by", "so", "like", "into", "for", "from", "does", "that", "has", "have", "right", "next"]);
/** yellow key words (PLAN.md) */
const KEY = new Set(["whale", "dynamite", "sperm", "stinks", "thornton", "hunting", "chunks", "seagulls", "twenty", "sticks", "nobody", "boom", "blubber", "parking", "runs", "gone",
  "exactly", "memorial", "park", "brand-new", "car", "deal"]);
export const FLASH_FRAMES: [number, number] = [1000, 1003];
const WIDTH = 1080, MAX_W = 0.9 * WIDTH, MAX_FONT = 96;
type Cap = { lines: string[]; f0: number; yellow: boolean; font: number };
const isKey = (w: string) => KEY.has(w.toLowerCase().replace(/[^a-z-]/g, ""));
/** average advance of the heavy sans in em (matches the old sizing rule: width ~ fs * (0.76 * chars + 0.4)) */
const em = (chars: number) => chars * 0.76 + 0.4;
/** font size + lines for a caption text; multi = a single token that holds several words */
export const layout = (text: string, multi: boolean): { lines: string[]; font: number } => {
  const one = Math.min(MAX_FONT, Math.floor(930 / em(text.length)));
  const parts = text.split(" ");
  if (!multi || parts.length < 2 || em(text.length) * 70 <= MAX_W) return { lines: [text], font: one }; // one line unless it would need a font under 70 px (= wider than 90 % at that size)
  // two lines: split where the longest line is shortest
  let best = [text], bestMax = Infinity;
  for (let k = 1; k < parts.length; k++) {
    const a = parts.slice(0, k).join(" "), b = parts.slice(k).join(" "), m = Math.max(a.length, b.length);
    if (m < bestMax) { bestMax = m; best = [a, b]; }
  }
  return { lines: best, font: Math.min(MAX_FONT, Math.floor(930 / em(bestMax))) };
};
export const buildCaps = (ws: W[] = words as W[]): Cap[] => {
  const out: Cap[] = [];
  for (let i = 0; i < ws.length; i++) {
    let text = ws[i].w, j = i, yellow = text.split(" ").some(isKey);
    const multi = text.includes(" ");
    while (!multi && SHORT.has(ws[j].w.toLowerCase()) && j + 1 < ws.length && !ws[j + 1].w.includes(" ") && ws[j + 1].s - ws[j].e < 0.2 && j - i < 2 && text.length + ws[j + 1].w.length < 15) {
      j++; text += " " + ws[j].w; yellow = yellow || isKey(ws[j].w);
    }
    const { lines, font } = layout(text, multi);
    out.push({ lines, f0: Math.round(ws[i].s * 30), yellow, font });
    i = j;
  }
  return out;
};
const CAPS = buildCaps();

export const Captions: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame >= FLASH_FRAMES[0] && frame < FLASH_FRAMES[1] + 1) return null; // the white flash owns frames 1000-1003
  let idx = -1;
  for (let i = 0; i < CAPS.length; i++) if (CAPS[i].f0 <= frame) idx = i; else break;
  if (idx < 0) return null;
  const c = CAPS[idx], age = frame - c.f0, scale = age < 3 ? 1.18 - 0.06 * age : 1;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: "68%", display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{
        transform: `translateY(-50%) scale(${scale})`, fontFamily: '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif', fontWeight: 900, fontSize: c.font,
        textTransform: "uppercase", color: c.yellow ? "#ffd23f" : "#ffffff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill", letterSpacing: 1,
        textShadow: "0 6px 14px rgba(0,0,0,0.55)", whiteSpace: "nowrap", textAlign: "center", lineHeight: 1.05,
      } as React.CSSProperties}>{c.lines.map((l, k) => <div key={k}>{l}</div>)}</div>
    </div>
  );
};
