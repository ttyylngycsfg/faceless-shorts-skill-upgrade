// Captions v2 — LIVE karaoke, Tall Tale look preserved: ONE word at a time (short words ride along with
// the next: "a single", "the whole"), white heavy sans with a black outline and a soft drop shadow,
// centre of the screen — and the ACTIVE spoken word in yellow (slightly popped) exactly while it is
// spoken; the paired word stays white once spoken, dimmed before. Chunks come from the original
// chunking (script "caps" field, else automatic pairing) timed by the SPOKEN words in
// data/words.json (exact timings from scripts/voice_kokoro_exact.py).
// Portrait (9:16): y 1340 as before. Landscape (16:9): same fraction and size, wider max width.
import { ctx, W, H, clamp, lerp, seg, eob } from './lib.js';
import { T, lineWords } from './timing.js';

export const CAP = { y: 1340, size: 88, maxW: 960 };
let caps = [];
const SHORT = /^(a|an|the|to|of|in|on|at|by|and|but|or|so|is|it|he|she|we|i|his|her|my|no|up|for|was)$/i;

export function capLayout() {
  const landscape = W > H;
  CAP.y = Math.round(H * 1340 / 1920);            // same fraction at both aspects
  CAP.size = 88;
  CAP.maxW = W * (landscape ? 0.88 : 960 / 1080);
  return CAP;
}

function autoChunks(ws) {
  const out = [];
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i], n = ws[i + 1], bare = w.replace(/[^A-Za-z']/g, '');
    if (n && SHORT.test(bare) && !/[,.!?;:]$/.test(w) && (w + n).length <= 11) { out.push([i, i + 1]); i++; } else out.push([i, i]);
  }
  return out;
}

export function buildCaptions(script) {
  capLayout();
  caps = [];
  script.lines.forEach((ln, i) => {
    const ws = lineWords(i); if (!ws.length) return;
    const lineEnd = T.lines[i].end;
    if (ln.caps) {
      const nm = (w) => String(w).toLowerCase().replace(/[^a-z0-9']+/g, '');
      const chunks = ln.caps.split('|').map((c) => c.trim()).filter(Boolean);
      const starts = [];
      let from = 0;
      chunks.forEach((c, j) => {
        const first = nm(c.split(/\s+/)[0]);
        let idx = j === 0 ? 0 : ws.findIndex((w, k) => k > from && nm(w.w) === first);
        if (idx < 0) idx = Math.min(ws.length - 1, from + 1);
        from = idx; starts.push(idx);
      });
      chunks.forEach((c, j) => {
        const idx = starts[j], spanEnd = j + 1 < starts.length ? ws[starts[j + 1]].s : lineEnd;
        const disp = c.replace(/\*/g, '').split(/\s+/).filter(Boolean);
        const spoken = ws.slice(idx, idx + disp.length);
        let words;
        if (spoken.length === disp.length) {
          words = disp.map((txt, k) => ({ txt, s: spoken[k].s, e: spoken[k].e }));
        } else {   // counts disagree: spread the display words across the chunk span
          const span = [ws[idx].s, spanEnd], tot = disp.reduce((a, w) => a + w.length + 1, 0);
          let acc = 0;
          words = disp.map((txt) => { const s = span[0] + (span[1] - span[0]) * acc / tot; acc += txt.length + 1; return { txt, s, e: span[0] + (span[1] - span[0]) * acc / tot }; });
        }
        caps.push({ line: i, s: ws[idx].s - 0.03, e: spanEnd, text: disp.join(' '), words });
      });
    } else {
      const textWords = ln.text.split(/\s+/).filter(Boolean);
      const spokenTxt = ws.length === textWords.length ? textWords : ws.map((w) => w.w);
      autoChunks(spokenTxt).forEach(([a, b]) => caps.push({
        line: i, s: ws[a].s - 0.03, e: ws[b].e, text: spokenTxt.slice(a, b + 1).join(' '),
        words: spokenTxt.slice(a, b + 1).map((txt, k) => ({ txt, s: ws[a + k].s, e: ws[a + k].e })),
      }));
    }
  });
  caps.forEach((c, k) => { const next = caps[k + 1], lineEnd = T.lines[c.line].end; c.e = next ? (next.s - lineEnd > 0.6 && next.line !== c.line ? lineEnd + 0.25 : next.s) : T.dur; });
  return caps;
}
export const captionList = () => caps;

/** draw one caption text at x, y (also used by the style sheet) */
export function captionText(text, x = W / 2, y = CAP.y, sc = 1) {
  const size = CAP.size;
  ctx.save(); ctx.font = `900 ${size}px Inter`; ctx.letterSpacing = '0px';
  const fit = Math.min(1, CAP.maxW / ctx.measureText(text).width);
  ctx.translate(x, y); ctx.scale(sc * fit, sc * fit); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(text, 3, 9);
  ctx.lineWidth = 15; ctx.strokeStyle = '#0B0B10'; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#FFFFFF'; ctx.fillText(text, 0, 0);
  ctx.restore();
}

/** draw a timed chunk: words [{txt, s, e}] — the active spoken word is yellow and pops */
export function drawCaptionWords(words, x, y, sc, t) {
  const size = CAP.size;
  ctx.save(); ctx.font = `900 ${size}px Inter`; ctx.letterSpacing = '0px';
  const sp = ctx.measureText(' ').width;
  const ws = words.map((w) => ctx.measureText(w.txt).width);
  const tw = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const fit = Math.min(1, CAP.maxW / tw);
  ctx.translate(x, y); ctx.scale(sc * fit, sc * fit); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  let cx = -tw / 2;
  words.forEach((w, i) => {
    const active = t >= w.s && t < w.e, dim = t < w.s;
    const pop = active ? 1 + 0.14 * eob(seg(t - w.s, 0, 0.14)) : 1;
    ctx.save(); ctx.translate(cx + ws[i] / 2, 0); ctx.scale(pop, pop); ctx.translate(-ws[i] / 2, 0);
    ctx.globalAlpha = dim ? 0.55 : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(w.txt, 3, 9);
    ctx.lineWidth = 15; ctx.strokeStyle = '#0B0B10'; ctx.strokeText(w.txt, 0, 0);
    ctx.fillStyle = active ? '#FFD43B' : '#FFFFFF'; ctx.fillText(w.txt, 0, 0);
    ctx.restore(); cx += ws[i] + sp;
  });
  ctx.restore();
}

export function drawCaption(t) {
  const c = caps.find((c) => t >= c.s && t < c.e); if (!c) return;
  const lt = t - c.s;
  drawCaptionWords(c.words, W / 2, CAP.y, lt < 0.1 ? lerp(0.86, 1, eob(seg(lt, 0, 0.1))) : 1, t);
}
