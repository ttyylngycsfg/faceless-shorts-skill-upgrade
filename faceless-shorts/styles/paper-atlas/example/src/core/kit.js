// Paper Atlas: the COMPONENT ZOO. History told with paper cut-outs on aged parchment: every shape is cut paper
// (light edge + soft drop shadow), maps are stylized, routes are crimson, dates ride on gold ribbons.
import { ctx, W, H, X, Y, U, TAU, lerp, clamp, rnd, rr, circle, ell, line } from './lib.js';

export const P = {
  parch: '#E9DCBC', parchDark: '#D6C39B', ink: '#3E2C1E', sepia: '#8A6A48', crimson: '#A8322D', gold: '#C8952F',
  sea: '#9DB4B0', seaDark: '#86A09B', land: '#DCC9A0', forest: '#7E8B5A', skin: '#E3B98F', edge: '#F7EFDC',
  royal: '#3D5A80', green: '#4F6D4A', wine: '#7A2E3A', stone: '#B9A98C', stoneDark: '#9C8C70', sky: '#E7D7AE',
};
const SERIF = 'Caladea';

// ═════════════════════════ CUT PAPER ═════════════════════════
/** draw a path as a piece of cut paper: soft shadow, light paper edge, then the fill. path() builds the path. */
export function cut(path, fill, { shadow = 1, edge = 6 } = {}) {
  ctx.save();
  if (shadow) { const u = U(); ctx.shadowColor = 'rgba(70,45,20,0.35)'; ctx.shadowBlur = 14 * shadow * u; ctx.shadowOffsetX = 6 * shadow * u; ctx.shadowOffsetY = 9 * shadow * u; path(); ctx.fillStyle = fill; ctx.fill(); }
  ctx.restore();
  if (edge) { path(); ctx.strokeStyle = P.edge; ctx.lineWidth = Math.max(1, edge * U()); ctx.lineJoin = 'round'; ctx.stroke(); }
  path(); ctx.fillStyle = fill; ctx.fill();
}
export const P_rr = (x, y, w, h, r) => () => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
export const P_circ = (x, y, r) => () => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); };
export const P_poly = (pts) => () => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); };

/** aged parchment page: base, blotches, fibres, darker edges */
export function parchment(seed = 0) {
  const u = U(), ex = 300 * (W / 1080);
  ctx.fillStyle = P.parch; ctx.fillRect(-ex, -300 * (H / 1920), W + 2 * ex, H + 600 * (H / 1920));
  for (let i = 0; i < 14; i++) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); ctx.save(); ctx.translate(rnd(i + seed) * W, rnd(i + 30 + seed) * H); ctx.scale((160 + rnd(i + 5) * 260) * u, (120 + rnd(i + 9) * 200) * u); g.addColorStop(0, 'rgba(160,120,70,0.13)'); g.addColorStop(1, 'rgba(160,120,70,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.strokeStyle = 'rgba(120,90,50,0.08)'; ctx.lineWidth = Math.max(1, 2 * u); for (let i = 0; i < 160; i++) { const x = rnd(i * 2 + seed) * W, y = rnd(i * 3 + seed) * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (30 + rnd(i) * 60) * u, y + (rnd(i + 1) - 0.5) * 10 * u); ctx.stroke(); }
  const g = ctx.createRadialGradient(W / 2, H / 2, 500 * u, W / 2, H / 2, Math.max(W, H) * 0.65); g.addColorStop(0, 'rgba(90,60,30,0)'); g.addColorStop(1, 'rgba(90,60,30,0.38)'); ctx.fillStyle = g; ctx.fillRect(-ex, -300 * (H / 1920), W + 2 * ex, H + 600 * (H / 1920));
}

// ═════════════════════════ MAPS ═════════════════════════
/** an invented coastline polygon around (cx, cy) */
export function landPts(cx, cy, rx, ry, seed, n = 90) { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + 0.18 * Math.sin(3 * a + seed) + 0.1 * Math.sin(7 * a + seed * 2) + 0.05 * Math.sin(13 * a + seed * 3); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } return pts; }
/** a sea-and-land map page. o = { highlight: index of land to fill crimson-edged gold (0..2), route: 0..1, labels } */
export function map(o = {}) {
  parchment(o.seed || 3);
  const mx = X(60 / 1080), my = Y(160 / 1920), mw = W * 960 / 1080, mh = H * 1300 / 1920, u = U();
  ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = P.sea; ctx.fillRect(mx, my, mw, mh); ctx.restore();
  ctx.strokeStyle = 'rgba(62,44,30,0.18)'; ctx.lineWidth = Math.max(1, 2 * u); for (let fx = 0; fx <= 960; fx += 120) { const x = mx + fx * (W / 1080); ctx.beginPath(); ctx.moveTo(x, my); ctx.lineTo(x, my + mh); ctx.stroke(); } for (let fy = 0; fy <= 1300; fy += 130) { const y = my + fy * (H / 1920); ctx.beginPath(); ctx.moveTo(mx, y); ctx.lineTo(mx + mw, y); ctx.stroke(); }
  const lands = [landPts(X(330 / 1080), Y(520 / 1920), 260 * u, 300 * u, 1.3), landPts(X(770 / 1080), Y(1090 / 1920), 230 * u, 260 * u, 4.1), landPts(X(820 / 1080), Y(400 / 1920), 120 * u, 110 * u, 2.2)];
  lands.forEach((pts, i) => cut(P_poly(pts), i === o.highlight ? P.gold : P.land, { shadow: 0.8, edge: 5 }));
  if (o.highlight != null) { P_poly(lands[o.highlight])(); ctx.strokeStyle = P.crimson; ctx.lineWidth = Math.max(1, 8 * u); ctx.stroke(); }
  ctx.strokeStyle = P.ink; ctx.lineWidth = Math.max(1, 4 * u); ctx.strokeRect(mx, my, mw, mh);
  compass(X(900 / 1080), Y(1340 / 1920), 0.55 * u);
  const route = [[X(420 / 1080), Y(640 / 1920)], [X(560 / 1080), Y(820 / 1920)], [X(640 / 1080), Y(960 / 1920)], [X(720 / 1080), Y(1040 / 1920)]];
  if (o.route) dashedRoute(route, o.route);
  const L = o.labels || [['OLD PORT', X(420 / 1080), Y(640 / 1920)], ['NEW HARBOR', X(720 / 1080), Y(1040 / 1920)]];
  L.forEach(([t, x, y]) => { circle(x, y, 12 * u, P.ink); label(t, x, y - 40 * u, 34); });
  return { route };
}
/** crimson dashed route through pts; p 0..1 draws it on; returns the head point [x, y, angle] */
export function dashedRoute(pts, p = 1) {
  const seglen = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seglen.push(l); tot += l; }
  let left = tot * clamp(p); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); let head = [...pts[0], 0];
  for (let i = 1; i < pts.length && left > 0; i++) { const k = Math.min(1, left / seglen[i - 1]); const x = lerp(pts[i - 1][0], pts[i][0], k), y = lerp(pts[i - 1][1], pts[i][1], k); ctx.lineTo(x, y); head = [x, y, Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])]; left -= seglen[i - 1]; }
  ctx.setLineDash([22 * U(), 16 * U()]); ctx.strokeStyle = P.crimson; ctx.lineWidth = Math.max(1, 9 * U()); ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]);
  return head;
}
export function compass(x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); circle(0, 0, 110, 'rgba(233,220,188,0.9)'); ctx.strokeStyle = P.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 110, 0, TAU); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -100); ctx.lineTo(18, 0); ctx.lineTo(-18, 0); ctx.closePath(); ctx.fillStyle = i ? P.ink : P.crimson; ctx.fill(); ctx.restore(); } ctx.font = `700 40px ${SERIF}`; ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.fillText('N', 0, -120); ctx.restore(); }
/** ink map label (small caps serif) */
export function label(text, x, y, size = 36, color = P.ink) { const u = U(); ctx.font = `700 ${size * u}px ${SERIF}`; ctx.letterSpacing = `${4 * u}px`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.letterSpacing = '0px'; }

// ═════════════════════════ PEOPLE: paper cut-outs ═════════════════════════
/** a paper figure standing on (x, y). o = { h (default 640), dir, role: 'king'|'queen'|'sailor'|'scholar'|'guard'|'merchant'|'worker', walk, arm (deg raise of front arm) } */
export function figure(o) {
  const h = (o.h || 640) * U(), d = o.dir || 1, s = h / 640, wk = o.walk != null ? Math.sin(o.walk) : 0;
  const R = { king: [P.wine, P.gold], queen: [P.royal, P.gold], sailor: [P.royal, P.ink], scholar: [P.green, P.ink], guard: [P.sepia, P.stoneDark], merchant: [P.wine, P.ink], worker: [P.sepia, P.ink] }[o.role || 'merchant'];
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(s * d, s);
  const robe = o.role === 'king' || o.role === 'queen' || o.role === 'scholar';
  // legs
  if (!robe) for (const k of [-1, 1]) cut(P_poly([[k * 22 - 18, -250], [k * 22 + 18, -250], [k * 22 + 16 + k * wk * 30, 0], [k * 22 - 16 + k * wk * 30, 0]]), P.ink, { shadow: 0.6, edge: 4 });
  // back arm
  cut(() => { ctx.beginPath(); ctx.save(); ctx.translate(-30, -440); ctx.rotate(rad(10 - wk * 18)); ctx.roundRect(-20, 0, 40, 220, 20); ctx.restore(); }, R[0], { shadow: 0.5, edge: 4 });
  // body
  if (robe) cut(P_poly([[-70, -470], [70, -470], [120, 0], [-120, 0]]), R[0]);
  else cut(P_rr(-75, -470, 150, 240, 40), R[0]);
  rr(-75, -260, 150, 22, 6); ctx.fillStyle = R[1]; ctx.fill();                               // belt / trim
  // head
  cut(P_circ(0, -540, 66), P.skin);
  hat(o.role || 'merchant');
  // front arm (raise with o.arm)
  cut(() => { ctx.beginPath(); ctx.save(); ctx.translate(30, -440); ctx.rotate(rad(-(o.arm || 0) - 10 + wk * 18)); ctx.roundRect(-20, 0, 40, 220, 20); ctx.restore(); }, R[0], { shadow: 0.5, edge: 4 });
  ctx.restore();
}
const rad = (dd) => dd * Math.PI / 180;
function hat(role) {
  if (role === 'king' || role === 'queen') cut(P_poly([[-60, -585], [-70, -665], [-35, -620], [0, -680], [35, -620], [70, -665], [60, -585]]), P.gold, { shadow: 0.5, edge: 4 });
  if (role === 'sailor') cut(P_poly([[-95, -590], [0, -660], [95, -590], [0, -605]]), P.ink, { shadow: 0.5, edge: 4 });
  if (role === 'guard') cut(() => { ctx.beginPath(); ctx.arc(0, -560, 76, Math.PI, TAU); ctx.lineTo(90, -555); ctx.lineTo(-90, -555); ctx.closePath(); }, P.stoneDark, { shadow: 0.5, edge: 4 });
  if (role === 'merchant') { cut(P_rr(-48, -680, 96, 90, 8), P.ink, { shadow: 0.5, edge: 4 }); cut(P_rr(-82, -598, 164, 18, 9), P.ink, { shadow: 0, edge: 4 }); }
  if (role === 'scholar') cut(P_rr(-70, -625, 140, 40, 12), P.ink, { shadow: 0.5, edge: 4 });
  if (role === 'worker') cut(() => { ctx.beginPath(); ctx.arc(0, -575, 70, Math.PI, TAU); ctx.closePath(); }, P.sepia, { shadow: 0.5, edge: 4 });
}

// ═════════════════════════ PLACES ═════════════════════════
/** stone hall with arches, crimson banners and a throne */
export function hall() {
  parchment(7); const fl = Y(1380 / 1920), u = U(), ex = 40 * (W / 1080);
  cut(P_rr(-ex, Y(200 / 1920), W + 2 * ex, fl - Y(160 / 1920), 0), P.stone, { shadow: 0, edge: 0 });
  for (const fx of [120 / 1080, 0.5, 960 / 1080]) { const x = X(fx); cut(() => { ctx.beginPath(); ctx.moveTo(x - 150 * u, fl); ctx.lineTo(x - 150 * u, Y(620 / 1920)); ctx.arc(x, Y(620 / 1920), 150 * u, Math.PI, TAU); ctx.lineTo(x + 150 * u, fl); ctx.closePath(); }, P.stoneDark, { shadow: 0, edge: 0 }); }
  for (const fx of [330 / 1080, 750 / 1080]) { const x = X(fx); cut(P_poly([[x - 70 * u, Y(260 / 1920)], [x + 70 * u, Y(260 / 1920)], [x + 70 * u, Y(820 / 1920)], [x, Y(760 / 1920)], [x - 70 * u, Y(820 / 1920)]]), P.crimson); }
  cut(P_rr(-ex, fl, W + 2 * ex, 600 * u, 0), P.sepia, { shadow: 0, edge: 0 }); cut(P_rr(X(330 / 1080), fl, 420 * (W / 1080), 600 * u, 0), P.wine, { shadow: 0, edge: 0 });
  cut(P_rr(X(440 / 1080), Y(900 / 1920), 200 * u, 420 * u, 20 * u), P.wine); cut(P_rr(X(420 / 1080), Y(1180 / 1920), 240 * u, 60 * u, 14 * u), P.gold); cut(P_poly([[X(470 / 1080), Y(900 / 1920)], [X(0.5), Y(820 / 1920)], [X(610 / 1080), Y(900 / 1920)]]), P.gold);
}
/** harbor: layered paper waves, a ship, a pier */
export function harbor(t = 0, shipX = X(0.556)) {
  parchment(11); const u = U(), ex = 300 * (W / 1080);
  ctx.fillStyle = P.sky; ctx.fillRect(-ex, -300 * (H / 1920), W + 2 * ex, Y(1300 / 1920) + 300 * (H / 1920));
  cut(P_circ(X(820 / 1080), Y(420 / 1920), 90 * u), '#EFC66A', { shadow: 0.4, edge: 5 });
  for (let i = 0; i < 4; i++) { const y = Y((1000 + i * 150) / 1920); cut(() => { ctx.beginPath(); ctx.moveTo(-ex, H + 300); ctx.lineTo(-ex, y); for (let x = -ex; x <= W + ex; x += 40 * (W / 1080)) ctx.lineTo(x, y + Math.sin(x * 0.012 + t * 1.5 + i) * 24 * u); ctx.lineTo(W + ex, H + 300); ctx.closePath(); }, i % 2 ? P.seaDark : P.sea, { shadow: 0.7, edge: 5 }); if (i === 1) ship(shipX, Y(1080 / 1920) + Math.sin(t * 2) * 10 * u, u, Math.sin(t * 1.6) * 0.04); }
  cut(P_rr(X(-40 / 1080), Y(1250 / 1920), 300 * u, 40 * u, 6 * u), P.sepia); for (const fx of [0, 120 / 1080, 230 / 1080]) cut(P_rr(X(fx), Y(1250 / 1920), 26 * u, 300 * u, 4 * u), P.sepia);
}
export function ship(x, y, s = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  cut(P_poly([[-260, -60], [260, -60], [200, 50], [-200, 50]]), P.sepia);
  cut(P_rr(-10, -480, 20, 430, 6), P.ink, { shadow: 0.5, edge: 3 });
  cut(P_poly([[-200, -420], [180, -420], [150, -110], [-170, -110]]), P.edge);
  cut(P_poly([[10, -500], [110, -470], [10, -440]]), P.crimson, { shadow: 0.3, edge: 3 });
  ctx.restore();
}

// ═════════════════════════ GRAPHICS ═════════════════════════
/** gold date ribbon. sc = pop scale */
export function ribbon(text, x, y, sc = 1, size = 110) {
  if (sc <= 0) return; const sz = size * U();
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.font = `700 ${sz}px ${SERIF}`;
  const w = ctx.measureText(text).width + sz * 1.2, h = sz * 1.35;
  for (const s of [-1, 1]) cut(P_poly([[s * w / 2, -h / 2 + 30 * U()], [s * (w / 2 + 110 * U()), -h / 2 + 30 * U()], [s * (w / 2 + 70 * U()), 30 * U()], [s * (w / 2 + 110 * U()), h / 2 + 30 * U()], [s * w / 2, h / 2 + 30 * U()]]), '#A87A22', { shadow: 0.6, edge: 4 });
  cut(P_rr(-w / 2, -h / 2, w, h, 6), P.gold); ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 6);
  ctx.restore();
}
/** red wax seal with an initial */
export function seal(x, y, s = 1, letter = 'R') { ctx.save(); ctx.translate(x, y); ctx.scale(s * U(), s * U()); cut(() => { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 90 + Math.sin(a * 9) * 7; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }, P.crimson, { shadow: 0.7, edge: 0 }); ctx.beginPath(); ctx.arc(0, 0, 62, 0, TAU); ctx.strokeStyle = '#7E2420'; ctx.lineWidth = 6; ctx.stroke(); ctx.font = `700 80px ${SERIF}`; ctx.fillStyle = '#7E2420'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(letter, 0, 6); ctx.restore(); }
/** horizontal timeline with years; p 0..1 moves the marker; active = index of the highlighted year */
export function timeline(years, x, y, w, p = 0, active = -1) {
  const u = U();
  line([[x, y], [x + w, y]], P.ink, Math.max(1, 8 * u));
  years.forEach((yr, i) => { const tx = x + w * i / (years.length - 1); circle(tx, y, (i === active ? 22 : 14) * u, i === active ? P.crimson : P.ink); label(String(yr), tx, y + 60 * u, 40, i === active ? P.crimson : P.ink); });
  const mx = x + w * clamp(p); cut(P_poly([[mx, y - 26 * u], [mx - 26 * u, y - 70 * u], [mx + 26 * u, y - 70 * u]]), P.crimson, { shadow: 0.5, edge: 4 });
}
/** a pinned paper slip with a few words (for names, places, numbers) */
export function slip(text, x, y, sc = 1, rot = -0.03, size = 54) { if (sc <= 0) return; const sz = size * U(); ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.font = `700 ${sz}px ${SERIF}`; const w = ctx.measureText(text).width + 70 * U(); cut(P_rr(-w / 2, -sz * 0.8, w, sz * 1.6, 4 * U()), P.edge); ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 4 * U()); circle(0, -sz * 0.8 + 6 * U(), 10 * U(), P.crimson); ctx.restore(); }

// ═════════════════════════ CAPTION LOOK ═════════════════════════
export const CAPLOOK = { size: 88, y: 1640, maxW: 940, fg: P.ink, hi: P.crimson };
/** caption on a torn paper strip; words [{txt, active, dim, pop}] — the active spoken word is crimson + popped */
export function captionStrip(words, x, y, sc = 1, look = CAPLOOK) {
  const u = U(), size = (look.size || 88) * u, maxW = (look.maxW || 940) * (W / 1080);
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.font = `700 ${size}px ${SERIF}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const sp = size * 0.27, ws = words.map((w) => ctx.measureText(w.txt).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1), hw = tw / 2 + 50 * u;
  const fit = Math.min(1, maxW / (tw + 100 * u)); ctx.scale(fit, fit);
  cut(() => { ctx.beginPath(); ctx.moveTo(-hw, -70 * u); for (let x = -hw; x <= hw; x += 24 * u) ctx.lineTo(x, -70 * u + (rnd(x) - 0.5) * 12 * u); for (let x = hw; x >= -hw; x -= 24 * u) ctx.lineTo(x, 70 * u + (rnd(x + 7) - 0.5) * 12 * u); ctx.closePath(); }, '#F3E9D2', { shadow: 0.8, edge: 0 });
  let cx = -tw / 2; words.forEach((w, i) => {
    ctx.save(); ctx.translate(cx + ws[i] / 2, 6 * u); ctx.scale(w.pop || 1, w.pop || 1); ctx.translate(-ws[i] / 2, 0);
    ctx.globalAlpha = w.dim ? 0.45 : 1;
    ctx.fillStyle = w.active || w.hi ? look.hi : look.fg; ctx.fillText(w.txt, 0, 0);
    ctx.restore(); cx += ws[i] + sp;
  });
  ctx.restore();
}
