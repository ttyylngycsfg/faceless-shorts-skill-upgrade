// Captions v2 — LIVE karaoke, Night File typewriter look preserved: FreeMono, sentence case,
// cream words typed on letter by letter, and the ACTIVE spoken word turns red exactly while it
// is spoken (past words cream, upcoming words in the chunk dimmed). Authored script "caps"
// breaks are honoured (displayed text as authored, timed onto the spoken words in
// data/words.json); lines without caps chunk uniformly from the spoken words. Portrait:
// authored chunks as written. Landscape: up to 4 words/chunk fallback.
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
    if (ln.caps) {
      // Authored caps chunking (the original rhythm): "|" breaks are honoured and the displayed
      // words are the authored ones ("*" stripped). Chunk starts are found in the spoken words
      // exactly as the original did (first-word match, else proportional by display-word count);
      // each displayed word then rides the spoken token at its position in the chunk span, so
      // the ACTIVE word still highlights live. Caps may be a shortened display text (e.g. "1971"
      // for "nineteen seventy-one"): extra spoken tokens in a span simply play under the held
      // chunk, and only if displayed words outnumber spoken tokens do they spread across the span.
      const nm = (w) => String(w).toLowerCase().replace(/[^a-z0-9']+/g, '');
      const dispChunks = ln.caps.split('|').map((c) => c.replace(/\*/g, '').split(/\s+/).filter(Boolean)).filter((c) => c.length);
      const N = dispChunks.reduce((a, c) => a + c.length, 0);
      const starts = [];
      let acc = 0, from = 0;
      dispChunks.forEach((disp, j) => {
        const first = nm(disp[0]);
        let idx = j === 0 ? 0 : ws.findIndex((w, k) => k > from && first && (nm(w.w) === first || (first.length > 2 && nm(w.w).startsWith(first))));
        if (idx < 0) idx = Math.max(from + (j ? 1 : 0), Math.min(ws.length - 1, Math.round(acc * ws.length / Math.max(1, N))));
        starts.push(idx); acc += disp.length; from = idx;
      });
      const lineEnd = T.lines[i].end;
      dispChunks.forEach((disp, j) => {
        const idx = starts[j];
        const nextIdx = j + 1 < starts.length ? starts[j + 1] : ws.length;
        const spanEnd = j + 1 < starts.length ? ws[starts[j + 1]].s : lineEnd;
        let words;
        if (disp.length <= nextIdx - idx) {
          words = disp.map((txt, k) => { const tok = ws[Math.min(ws.length - 1, idx + k)]; return { txt, s: tok.s, e: tok.e }; });
        } else {
          const t0 = ws[idx].s, tot = disp.reduce((a, w) => a + w.length + 1, 0);
          let a2 = 0;
          words = disp.map((txt) => { const s = t0 + (spanEnd - t0) * a2 / tot; a2 += txt.length + 1; return { txt, s, e: t0 + (spanEnd - t0) * a2 / tot }; });
        }
        caps.push({ line: i, s: ws[idx].s - 0.03, e: spanEnd, words });
      });
    } else {
      for (let k = 0; k < ws.length; k += CAP.perChunk) {
        const chunk = ws.slice(k, k + CAP.perChunk);
        caps.push({
          line: i,
          s: chunk[0].s - 0.03,
          e: chunk[chunk.length - 1].e,
          words: chunk.map((w) => ({ txt: String(w.w), s: w.s, e: w.e })),
        });
      }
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
