// Captions v2 — LIVE karaoke subtitles: the active spoken word is highlighted yellow the moment
// it is spoken, using the exact per-word timings in data/words.json (s/e per word, from
// scripts/voice_kokoro_exact.py's pred_dur frames — or words.py/estimate.py timings if you used those).
// Authored script "caps" breaks are honoured (displayed text as authored, timed onto the
// spoken words); lines without caps chunk uniformly from the SPOKEN words, so text cannot drift.
//   past word: white · ACTIVE word: yellow, pops slightly larger + underline · upcoming word: dimmed
// Deep Dive look preserved: sentence case, Inter Black, white with a thick ink outline, centre lower third.
// Portrait (9:16): 3 words/chunk, ~118px at 1080w (as before). Landscape (16:9): up to 4 words/chunk.
import { ctx, C, W, H, clamp, lerp, seg, eob } from './lib.js';
import { T, lineWords } from './timing.js';

export const CAP = { y: 1480, size: 118, maxW: 940, perChunk: 3 };
let caps = [];

export function capLayout() {
  const landscape = W > H;
  CAP.y = landscape ? Math.round(H * 0.833) : Math.round(H * 0.7708);        // 1480/1920 in portrait, as before
  CAP.size = landscape ? Math.round(clamp(H * 0.095, 64, 130)) : Math.round(W * 0.1093);
  CAP.maxW = W * (landscape ? 0.88 : 0.8704);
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
  const lt = t - c.s, size = CAP.size;
  ctx.font = `900 ${size}px Inter`; ctx.letterSpacing = '-1px';
  const sp = size * 0.26;
  c.words.forEach((w) => (w.w = ctx.measureText(w.txt).width));
  const width = (ws) => ws.reduce((a, w) => a + w.w, 0) + sp * (ws.length - 1);
  let lines = [c.words];
  if (width(c.words) > CAP.maxW && c.words.length > 1) {
    let best = null;
    for (let i = 1; i < c.words.length; i++) { const a = c.words.slice(0, i), b = c.words.slice(i), m = Math.max(width(a), width(b)); if (!best || m < best.m) best = { m, l: [a, b] }; }
    lines = best.l;
  }
  const fit = Math.min(1, CAP.maxW / Math.max(...lines.map(width)));
  const sc = (lt < 0.2 ? lerp(0.65, 1, eob(seg(lt, 0, 0.2))) : 1) * fit;
  ctx.save(); ctx.translate(W / 2, CAP.y); ctx.scale(sc, sc);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  const lh = size, y0 = -(lines.length - 1) * lh / 2;
  lines.forEach((ln, li) => {
    let x = -width(ln) / 2; const y = y0 + li * lh;
    for (const w of ln) {
      const active = t >= w.s && t < w.e;
      const past = t >= w.e;
      const pop = active ? 1 + 0.16 * eob(seg(t - w.s, 0, 0.14)) : 1;
      ctx.save();
      ctx.translate(x + w.w / 2, y); ctx.scale(pop, pop); ctx.translate(-w.w / 2, 0);
      ctx.globalAlpha = active || past ? 1 : 0.5;
      ctx.lineWidth = size * 0.19; ctx.strokeStyle = '#111111';
      ctx.strokeText(w.txt, 0, size * 0.05); ctx.strokeText(w.txt, 0, 0);
      ctx.fillStyle = active ? C.yellow : C.white;
      ctx.fillText(w.txt, 0, 0);
      if (active) { // underline tick under the spoken word, so the highlight reads even in B&W
        ctx.fillStyle = C.yellow;
        ctx.fillRect(0, size * 0.58, w.w, Math.max(4, size * 0.09));
      }
      ctx.restore();
      x += w.w + sp;
    }
  });
  ctx.letterSpacing = '0px'; ctx.restore();
}
