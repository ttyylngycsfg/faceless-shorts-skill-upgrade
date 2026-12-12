// Captions v2 — LIVE karaoke subtitles: the active spoken word is highlighted yellow the moment
// it is spoken, using the exact per-word timings in data/words.json (s/e per word, from
// scripts/voice_kokoro_exact.py's pred_dur frames — or words.py/estimate.py timings if you used those).
// Chunks come from the SPOKEN words themselves, so displayed text can never drift from the audio.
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
