// Captions v2 — LIVE karaoke, Night File typewriter look preserved: FreeMono, sentence case,
// cream words typed on letter by letter, and the ACTIVE spoken word turns red exactly while it
// is spoken (past words cream, upcoming words in the chunk dimmed). Chunks come from the SPOKEN
// words in data/words.json (exact timings from scripts/voice_kokoro_exact.py), so the text on
// screen can never drift from the audio. Portrait: 2-5 words/chunk. Landscape: up to 4/chunk.
import { ctx, C, W, H, clamp } from './lib.js';
import { T, lineWords } from './timing.js';
import { captionMono, CAPLOOK } from './kit.js';

export const CAP = { y: 1560, size: 86, maxW: 940, perChunk: 3 };
let caps = [];

export function capLayout() {
  const landscape = W > H;
  CAP.y = landscape ? Math.round(H * 0.86) : Math.round(H * 0.8125);   // 1560/1920 in portrait, as before
  CAP.perChunk = landscape ? 4 : 3;
  return CAP;
}

export function buildCaptions(script) {
  capLayout();
  caps = [];
  script.lines.forEach((ln, i) => {
    const ws = lineWords(i); if (!ws.length) return;
    for (let k = 0; k < ws.length; k += CAP.perChunk) {
      const chunk = ws.slice(k, k + CAP.perChunk);
      caps.push({
        line: i,
        s: chunk[0].s - 0.03,
        e: chunk[chunk.length - 1].e,
        words: chunk.map((w) => ({ txt: String(w.w), s: w.s, e: w.e })),
      });
    }
  });
  caps.forEach((c, k) => {
    const next = caps[k + 1], lineEnd = T.lines[c.line].end;
    c.e = next ? (next.s - lineEnd > 0.7 && next.line !== c.line ? lineEnd + 0.35 : Math.max(next.s, c.words[c.words.length - 1].e)) : T.dur;
  });
  return caps;
}
export const captionList = () => caps;

export function drawCaption(t) {
  const c = caps.find((c) => t >= c.s && t < c.e); if (!c) return;
  // typewriter: the caption types on, letter by letter (the Night File look), over the karaoke words
  const lt = t - c.s, total = c.words.reduce((a, w) => a + w.txt.length + 1, 0), n = Math.floor(clamp(lt / 0.35) * total);
  let left = n; const shown = c.words.map((w) => {
    const k = Math.max(0, Math.min(w.txt.length, left)); left -= w.txt.length + 1;
    return { txt: w.txt.slice(0, k), active: t >= w.s && t < w.e, dim: t < w.s };
  }).filter((w) => w.txt.length);
  if (shown.length) captionMono(shown, W / 2, CAP.y, 1, CAPLOOK);
}
