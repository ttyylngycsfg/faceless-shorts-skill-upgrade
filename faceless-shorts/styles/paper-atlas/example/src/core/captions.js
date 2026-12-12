// Captions v2 — LIVE karaoke, Paper Atlas look preserved: Caladea serif on a torn paper strip,
// sentence case, ink words, and the ACTIVE spoken word in crimson (slightly popped) exactly while
// it is spoken; past words ink, upcoming words dimmed. Chunks come from the SPOKEN words in
// data/words.json (exact timings from scripts/voice_kokoro_exact.py), so text never drifts.
// Portrait (9:16): 3 words/chunk at y 1640 as before. Landscape (16:9): up to 4 words/chunk.
import { ctx, C, W, H, clamp, lerp, seg, eob } from './lib.js';
import { T, lineWords } from './timing.js';
import { captionStrip, CAPLOOK } from './kit.js';

export const CAP = { y: 1640, size: 88, maxW: 940, perChunk: 3 };
let caps = [];

export function capLayout() {
  const landscape = W > H;
  CAP.y = landscape ? Math.round(H * 0.86) : Math.round(H * 0.8542);   // 1640/1920 in portrait, as before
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
  const lt = t - c.s, sc = lt < 0.18 ? lerp(0.92, 1, eob(seg(lt, 0, 0.18))) : 1;
  const words = c.words.map((w) => ({ txt: w.txt, active: t >= w.s && t < w.e, dim: t < w.s, pop: t >= w.s && t < w.e ? 1 + 0.1 * eob(seg(t - w.s, 0, 0.14)) : 1 }));
  captionStrip(words, W / 2, CAP.y, sc, CAPLOOK);
}
