// Word-by-word captions (user decision: captions ON): one word (short words join the next) per voice word, hard swap at
// the word's start frame, 3-frame pop-in, uppercase heavy sans with thick black outline, key words yellow.
import React from "react";
import words from "./words.json";

type W = { w: string; s: number; e: number };
const SHORT = new Set(["a", "an", "the", "it", "his", "in", "on", "of", "to", "and", "at", "by", "so", "like", "into", "for", "from", "does", "that", "has", "have", "right", "next"]);
const KEY = new Set(["melted", "car", "jaguar", "burning", "candle", "toffee", "scorch", "fries", "breakfast", "spoon", "mirror", "mirrors", "thousands", "walkie-scorchie", "sunshade", "twist", "before", "las", "vegas", "pool", "singeing", "umbrellas", "again"]);
type Cap = { text: string; f0: number; yellow: boolean };
const build = (): Cap[] => {
  const ws = words as W[], out: Cap[] = [];
  for (let i = 0; i < ws.length; i++) {
    let text = ws[i].w, j = i, yellow = KEY.has(ws[i].w.toLowerCase().replace(/[^a-z-]/g, ""));
    while (SHORT.has(ws[j].w.toLowerCase()) && j + 1 < ws.length && ws[j + 1].s - ws[j].e < 0.2 && j - i < 2 && text.length + ws[j + 1].w.length < 15) {
      j++; text += " " + ws[j].w; yellow = yellow || KEY.has(ws[j].w.toLowerCase().replace(/[^a-z-]/g, ""));
    }
    out.push({ text, f0: Math.round(ws[i].s * 30), yellow });
    i = j;
  }
  return out;
};
const CAPS = build();

export const Captions: React.FC<{ frame: number }> = ({ frame }) => {
  let idx = -1;
  for (let i = 0; i < CAPS.length; i++) if (CAPS[i].f0 <= frame) idx = i; else break;
  if (idx < 0 || frame >= 1966) return null; // nothing after "again" (1954-1965): the last frames are the loop back into the hook
  const c = CAPS[idx], age = frame - c.f0, scale = age < 3 ? 1.18 - 0.06 * age : 1;
  const long = c.text.length > 11;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: `${frame >= 630 && frame < 766 ? 73 : frame >= 1360 && frame < 1426 ? 62 : 68}%`, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{
        transform: `translateY(-50%) scale(${scale})`, fontFamily: '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif', fontWeight: 900, fontSize: Math.min(96, Math.floor(930 / (c.text.length * 0.76 + 0.4))),
        textTransform: "uppercase", color: c.yellow ? "#ffd23f" : "#ffffff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill", letterSpacing: 1,
        textShadow: "0 6px 14px rgba(0,0,0,0.55)", whiteSpace: "nowrap", textAlign: "center", lineHeight: 1.05,
      } as React.CSSProperties}>{c.text}</div>
    </div>
  );
};
