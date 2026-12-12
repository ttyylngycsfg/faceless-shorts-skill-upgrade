// Stick Story: the COMPONENT ZOO. Black stick people with eyes that act, flat illustrated rooms, gold step cards.
import { ctx, W, H, X, Y, U, TAU, lerp, clamp, rnd, rr, circle, ell, line } from './lib.js';

export const P = {
  wall: '#EFE6D6', wallShade: '#E2D5BE', floor: '#C99F7A', floorDark: '#B48A66', base: '#F7F1E6',
  ink: '#1C1C22', gold: '#F2B23E', goldDark: '#C98A1C', navy: '#22304A', red: '#E2574C', green: '#6DB36A',
  sky: '#A9D3E8', white: '#FFFFFF', wood: '#9C6B48', sofa: '#5E7FA3', sofaDark: '#4C6A8C', rug: '#D9826B', plant: '#6E9E5B',
  // night versions
  nWall: '#2C3348', nWallShade: '#252B3D', nFloor: '#3B3446', nFloorDark: '#322C3C', nSky: '#16213A', lamp: '#FFD98A',
};
export const FLOOR = 1350;                         // where the wall meets the floor in every room (portrait design px)
export const GROUND = 1560;                        // where people stand (portrait design px)
const fl = () => Y(1350 / 1920);                   // live floor line at the current aspect
const grY = () => Y(1560 / 1920);                  // live ground line at the current aspect

// ═════════════════════════ STICK PERSON ═════════════════════════
const rad = (d) => d * Math.PI / 180;
function limb(x, y, len1, a1, len2, a2, dir, w) {     // angles in degrees from straight down, + = toward facing dir
  const k = [x + Math.sin(rad(a1)) * len1 * dir, y + Math.cos(rad(a1)) * len1];
  const e = [k[0] + Math.sin(rad(a1 + a2)) * len2 * dir, k[1] + Math.cos(rad(a1 + a2)) * len2];
  line([[x, y], k, e], P.ink, w); return e;
}
/**
 * A stick person standing on (x, y). o = { h (height px, default 520), dir (1 faces right, -1 left), walk (phase, rad: animates
 * legs + arms), arms: { L: [shoulder, elbow], R: [...] } (deg, 0 = down, + = forward), legs: { L: [hip, knee], R: [...] },
 * look: [x, y] pupils -1..1, mood: 'calm' | 'happy' | 'worried' | 'scared' | 'determined' | 'sleepy', lean (deg),
 * hold: (x, y) => draw a prop at the FRONT hand, blink: 0..1, cap: colour of a cap (optional) }
 */
export function person(o) {
  const h = (o.h || 520) * U(), d = o.dir || 1, w = h * 0.034, wk = o.walk;
  const hipY = o.y - h * 0.46, shY = o.y - h * 0.77, r = h * 0.105;
  ctx.save(); if (o.glow) ctx.filter = `drop-shadow(0px 0px ${Math.round(h * 0.014)}px rgba(255,226,170,0.95))`; ctx.translate(o.x, hipY); ctx.rotate(rad((o.lean || 0) * d)); ctx.translate(-o.x, -hipY);
  const sw = wk != null ? Math.sin(wk) : 0;
  const legs = o.legs || { L: [wk != null ? sw * 26 : 6, wk != null ? Math.max(0, -sw) * 30 + 6 : 4], R: [wk != null ? -sw * 26 : -6, wk != null ? Math.max(0, sw) * 30 + 6 : 4] };
  const arms = o.arms || { L: [wk != null ? -sw * 24 : -8, 12], R: [wk != null ? sw * 24 : 10, 16] };
  // back limbs first
  limb(o.x, hipY, h * 0.25, legs.L[0], h * 0.23, -legs.L[1] * 1.0, d, w);
  limb(o.x, shY + h * 0.02, h * 0.17, arms.L[0], h * 0.16, arms.L[1], d, w);
  line([[o.x, hipY], [o.x, shY]], P.ink, w * 1.15);                                       // spine
  const footR = limb(o.x, hipY, h * 0.25, legs.R[0], h * 0.23, -legs.R[1], d, w);
  const hand = limb(o.x, shY + h * 0.02, h * 0.17, arms.R[0], h * 0.16, arms.R[1], d, w);
  circle(hand[0], hand[1], w * 0.9, P.ink);
  if (o.hold) o.hold(hand[0], hand[1]);
  // head
  const hx = o.x + d * r * 0.08, hy = shY - r * 1.12;
  if (o.cap) { ctx.beginPath(); ctx.arc(hx, hy - r * 0.15, r * 1.04, Math.PI, TAU); ctx.fillStyle = o.cap; ctx.fill(); }
  circle(hx, hy, r, P.ink);
  if (o.cap) { ctx.beginPath(); ctx.arc(hx, hy - r * 0.1, r * 1.03, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = r * 0.32; ctx.strokeStyle = o.cap; ctx.stroke(); rr(hx + d * r * 0.3 - (d < 0 ? r * 0.9 : 0), hy - r * 0.62, r * 0.9, r * 0.2, r * 0.1); ctx.fillStyle = o.cap; ctx.fill(); }
  ctx.filter = 'none'; face(hx + d * r * 0.22, hy, r, d, o);
  ctx.restore();
}
function face(fx, fy, r, d, o) {
  const m = o.mood || 'calm', lk = o.look || [d * 0.3, 0], blink = o.blink || 0;
  const big = m === 'scared' ? 1.22 : 1, ex = r * 0.3, ey = -r * 0.05;
  for (const s of [-1, 1]) {
    const cx = fx + s * ex, cy = fy + ey;
    if (m === 'happy') { ctx.beginPath(); ctx.arc(cx, cy + r * 0.06, r * 0.17, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = P.white; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round'; ctx.stroke(); continue; }
    const ry = r * 0.3 * big * (1 - blink * 0.92) * (m === 'sleepy' ? 0.45 : 1);
    ell(cx, cy, r * 0.22 * big, Math.max(1, ry), P.white);
    if (blink < 0.6) circle(cx + lk[0] * r * 0.08, cy + lk[1] * r * 0.1 + (m === 'sleepy' ? r * 0.04 : 0), r * (m === 'scared' ? 0.08 : 0.12), P.ink);
  }
  ctx.strokeStyle = P.white; ctx.lineWidth = r * 0.08; ctx.lineCap = 'round';
  if (m === 'worried' || m === 'scared') for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(fx + s * ex - r * 0.2, fy - r * 0.42 + (s > 0 ? -r * 0.08 : 0)); ctx.lineTo(fx + s * ex + r * 0.2, fy - r * 0.42 + (s > 0 ? 0 : -r * 0.08)); ctx.stroke(); }
  if (m === 'determined') for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(fx + s * ex - r * 0.2 * s, fy - r * 0.5); ctx.lineTo(fx + s * ex + r * 0.2 * s, fy - r * 0.38); ctx.stroke(); }
  // mouth
  ctx.beginPath();
  if (m === 'happy') ctx.arc(fx, fy + r * 0.38, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (m === 'scared') { ell(fx, fy + r * 0.5, r * 0.1, r * 0.13, P.white); return; }
  else if (m === 'worried') { ctx.moveTo(fx - r * 0.14, fy + r * 0.52); ctx.quadraticCurveTo(fx, fy + r * 0.42, fx + r * 0.14, fy + r * 0.52); }
  else { ctx.moveTo(fx - r * 0.12, fy + r * 0.47); ctx.lineTo(fx + r * 0.12, fy + r * 0.47); }
  ctx.stroke();
}
/** a big face close-up (head fills the frame): same face, huge */
export function bigHead(x, y, r, o = {}) { const rr2 = r * U(); circle(x, y, rr2, P.ink); face(x + (o.dir || 1) * rr2 * 0.1, y, rr2, o.dir || 1, o); }

// ═════════════════════════ ROOMS (full 1080x1920 frames) ═════════════════════════
const pal = (night) => night ? { wall: P.nWall, shade: P.nWallShade, floor: P.nFloor, floorD: P.nFloorDark, sky: P.nSky } : { wall: P.wall, shade: P.wallShade, floor: P.floor, floorD: P.floorDark, sky: P.sky };
function shell(night) {
  const c = pal(night), F = fl(), u = U(), ex = 300 * (W / 1080);
  ctx.fillStyle = c.wall; ctx.fillRect(-ex, -300 * (H / 1920), W + 2 * ex, F + 300 * (H / 1920));
  ctx.fillStyle = c.shade; ctx.fillRect(-ex, F - 70 * u, W + 2 * ex, 70 * u);
  ctx.fillStyle = night ? '#4A4254' : P.base; ctx.fillRect(-ex, F - 20 * u, W + 2 * ex, 20 * u);
  ctx.fillStyle = c.floor; ctx.fillRect(-ex, F, W + 2 * ex, H - F + 300 * (H / 1920));
  ctx.strokeStyle = c.floorD; ctx.lineWidth = Math.max(1, 6 * u); for (let y = F + 90 * u; y < H + 300; y += 110 * u) { ctx.beginPath(); ctx.moveTo(-ex, y); ctx.lineTo(W + ex, y); ctx.stroke(); }
  return c;
}
export function windowPane(x, y, w, h, night) {
  const u = U();
  rr(x - 16 * u, y - 16 * u, w + 32 * u, h + 32 * u, 14 * u); ctx.fillStyle = night ? '#4A4254' : P.white; ctx.fill();
  rr(x, y, w, h, 8 * u); ctx.fillStyle = pal(night).sky; ctx.fill();
  if (night) { circle(x + w * 0.7, y + h * 0.3, 40 * u, '#F4EBC8'); for (let i = 0; i < 8; i++) circle(x + rnd(i) * w, y + rnd(i + 4) * h * 0.7, 3 * u, '#F4EBC8'); }
  else { ell(x + w * 0.3, y + h * 0.3, 60 * u, 24 * u, P.white); ell(x + w * 0.38, y + h * 0.26, 40 * u, 26 * u, P.white); }
  ctx.fillStyle = night ? '#4A4254' : P.white; ctx.fillRect(x + w / 2 - 7 * u, y, 14 * u, h); ctx.fillRect(x, y + h / 2 - 7 * u, w, 14 * u);
}
export function couch(x, y, s = 1, night) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * U(), s * U());
  rr(-300, -230, 600, 160, 40); ctx.fillStyle = night ? '#3E5070' : P.sofaDark; ctx.fill();
  rr(-330, -120, 660, 120, 30); ctx.fillStyle = night ? '#4A5E82' : P.sofa; ctx.fill();
  rr(-360, -180, 90, 180, 30); ctx.fillStyle = night ? '#3E5070' : P.sofaDark; ctx.fill(); rr(270, -180, 90, 180, 30); ctx.fill();
  ctx.fillStyle = P.ink; ctx.fillRect(-300, 0, 20, 30); ctx.fillRect(280, 0, 20, 30);
  ctx.restore();
}
export function lamp(x, y, on = true, night) {
  ctx.save(); ctx.translate(x, y); ctx.scale(U(), U()); ctx.translate(-x, -y);
  if (on && night) { ctx.save(); ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.moveTo(x - 60, y - 400); ctx.lineTo(x + 60, y - 400); ctx.lineTo(x + 260, y); ctx.lineTo(x - 260, y); ctx.closePath(); ctx.fillStyle = P.lamp; ctx.fill(); ctx.restore(); }
  line([[x, y], [x, y - 400]], P.ink, 10); ell(x, y, 60, 12, P.ink);
  ctx.beginPath(); ctx.moveTo(x - 50, y - 400); ctx.lineTo(x + 50, y - 400); ctx.lineTo(x + 80, y - 500); ctx.lineTo(x - 80, y - 500); ctx.closePath(); ctx.fillStyle = on ? P.lamp : '#C9BFA9'; ctx.fill();
  ctx.restore();
}
export function frameArt(x, y, w, h, night) { const u = U(); rr(x, y, w, h, 6 * u); ctx.fillStyle = P.ink; ctx.fill(); rr(x + 12 * u, y + 12 * u, w - 24 * u, h - 24 * u, 3 * u); ctx.fillStyle = night ? '#5A5470' : '#F3C97A'; ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 12 * u, y + h - 12 * u); ctx.lineTo(x + w * 0.4, y + h * 0.45); ctx.lineTo(x + w * 0.6, y + h * 0.65); ctx.lineTo(x + w * 0.75, y + h * 0.5); ctx.lineTo(x + w - 12 * u, y + h - 12 * u); ctx.fillStyle = night ? '#3F3A55' : P.rug; ctx.fill(); }
export function plant(x, y) { ctx.save(); ctx.translate(x, y); ctx.scale(U(), U()); ctx.translate(-x, -y); for (const [dx, dy, r] of [[-30, -90, -0.5], [0, -120, 0], [30, -90, 0.5], [-15, -150, -0.2], [20, -155, 0.25]]) ell(x + dx, y + dy, 28, 70, P.plant, r); rr(x - 60, y - 40, 120, 130, 16); ctx.fillStyle = P.wood; ctx.fill(); ctx.restore(); }
export function door(x, y, label, open = 0, night) {
  ctx.save(); ctx.translate(x, y); ctx.scale(U(), U()); ctx.translate(-x, -y);
  rr(x - 150, y - 560, 300, 560, [16, 16, 0, 0]); ctx.fillStyle = night ? '#1A1F2C' : '#7A5236'; ctx.fill();
  ctx.save(); ctx.translate(x - 130, 0); ctx.scale(1 - open * 0.75, 1); rr(0, y - 540, 260, 540, [10, 10, 0, 0]); ctx.fillStyle = night ? '#5B4A3E' : '#A8754E'; ctx.fill();
  rr(30, y - 500, 200, 200, 8); ctx.strokeStyle = night ? '#4A3C33' : '#8E6142'; ctx.lineWidth = 8; ctx.stroke(); rr(30, y - 260, 200, 200, 8); ctx.stroke();
  circle(225, y - 270, 14, P.gold); ctx.restore();
  if (label) { rr(x - 50, y - 640, 100, 56, 10); ctx.fillStyle = P.ink; ctx.fill(); ctx.font = '900 34px Inter'; ctx.fillStyle = P.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y - 611); }
  ctx.restore();
}
export function fridge(x, y) { const u = U(); rr(x - 140 * u, y - 620 * u, 280 * u, 620 * u, 24 * u); ctx.fillStyle = '#E9EEF2'; ctx.fill(); ctx.fillStyle = '#C9D2DA'; ctx.fillRect(x - 140 * u, y - 400 * u, 280 * u, 10 * u); rr(x + 90 * u, y - 560 * u, 16 * u, 120 * u, 8 * u); ctx.fillStyle = '#9AA6B2'; ctx.fill(); rr(x + 90 * u, y - 360 * u, 16 * u, 160 * u, 8 * u); ctx.fill(); }
export function counter(x, y, w) { const u = U(); ctx.fillStyle = '#7E5A41'; ctx.fillRect(x, y - 300 * u, w, 300 * u); ctx.fillStyle = '#D9CDBA'; ctx.fillRect(x - 20 * u, y - 330 * u, w + 40 * u, 34 * u); for (let i = 0; i < Math.floor(w / (160 * u)); i++) { rr(x + (20 + i * 160) * u, y - 270 * u, 130 * u, 230 * u, 10 * u); ctx.strokeStyle = '#6A4A34'; ctx.lineWidth = Math.max(1, 8 * u); ctx.stroke(); circle(x + (85 + i * 160) * u, y - 150 * u, 9 * u, P.gold); } }

/** living room. o = { night, lampOn } */
export function livingRoom(o = {}) { const n = !!o.night, F = fl(), u = U(); shell(n); windowPane(X(600 / 1080), Y(360 / 1920), 360 * u, 420 * u, n); frameArt(X(110 / 1080), Y(420 / 1920), 260 * u, 190 * u, n); lamp(X(140 / 1080), F + 40 * u, o.lampOn ?? true, n); couch(X(560 / 1080), F + 120 * u, 0.95, n); plant(X(960 / 1080), F + 40 * u); rr(X(170 / 1080), F + 230 * u, 760 * u, 70 * u, 35 * u); ctx.fillStyle = n ? '#5B3F4A' : P.rug; ctx.fill(); }
export function kitchen(o = {}) { const n = !!o.night, F = fl(), u = U(); shell(n); windowPane(X(470 / 1080), Y(380 / 1920), 300 * u, 320 * u, n); fridge(X(170 / 1080), F + 60 * u); counter(X(330 / 1080), F + 60 * u, 700 * u); }
export function hallway(o = {}) { const n = !!o.night, F = fl(), u = U(); shell(n); door(X(270 / 1080), F + 40 * u, o.a || '4A', o.openA || 0, n); door(X(810 / 1080), F + 40 * u, o.b || '4B', o.openB || 0, n); ell(X(0.5), Y(120 / 1920), 120 * u, 26 * u, n ? '#3A3550' : '#D8CDB6'); }

// ═════════════════════════ PROPS ═════════════════════════
export function phone(x, y, s = 1, msg = null) { ctx.save(); ctx.translate(x, y); ctx.scale(s * U(), s * U()); rr(-60, -110, 120, 220, 22); ctx.fillStyle = P.ink; ctx.fill(); rr(-50, -96, 100, 180, 12); ctx.fillStyle = msg ? '#DDEBF7' : '#3B4A63'; ctx.fill(); if (msg) { rr(-42, -70, 84, 40, 12); ctx.fillStyle = P.white; ctx.fill(); rr(-30, -18, 72, 40, 12); ctx.fillStyle = '#4A90E2'; ctx.fill(); } ctx.restore(); }
export function bottle(x, y, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s * U(), s * U()); rr(-26, -110, 52, 120, 16); ctx.fillStyle = '#9FD3EC'; ctx.fill(); rr(-14, -132, 28, 26, 6); ctx.fillStyle = '#3F7FB5'; ctx.fill(); ctx.fillStyle = '#3F7FB5'; ctx.fillRect(-26, -70, 52, 30); ctx.restore(); }
export function can(x, y, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s * U(), s * U()); rr(-36, -90, 72, 100, 10); ctx.fillStyle = '#B8BEC6'; ctx.fill(); ctx.fillStyle = P.red; ctx.fillRect(-36, -70, 72, 56); ctx.fillStyle = P.white; ctx.fillRect(-20, -50, 40, 14); ctx.restore(); }
export function flashlight(x, y, s = 1, on = true, ang = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s * U(), s * U());
  if (on) { ctx.save(); ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.moveTo(60, -20); ctx.lineTo(600, -160); ctx.lineTo(600, 160); ctx.lineTo(60, 20); ctx.closePath(); ctx.fillStyle = P.lamp; ctx.fill(); ctx.restore(); }
  rr(-60, -18, 110, 36, 10); ctx.fillStyle = '#3B4152'; ctx.fill(); rr(40, -26, 30, 52, 6); ctx.fillStyle = '#596075'; ctx.fill(); ctx.restore();
}
export function backpack(x, y, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s * U(), s * U()); rr(-80, -180, 160, 190, 40); ctx.fillStyle = '#D9824A'; ctx.fill(); rr(-60, -80, 120, 70, 16); ctx.fillStyle = '#B9683A'; ctx.fill(); ctx.beginPath(); ctx.arc(0, -180, 40, Math.PI, TAU); ctx.lineWidth = 12; ctx.strokeStyle = '#B9683A'; ctx.stroke(); ctx.restore(); }

// ═════════════════════════ GRAPHICS ═════════════════════════
/** gold step card: number disc + label. sc = pop scale */
export function stepCard(n, label, x, y, sc = 1) {
  if (sc <= 0) return; const u = U(), f1 = 64 * u, f2 = 80 * u;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.font = `900 ${f1}px Inter`; const tw = ctx.measureText(label).width, w = tw + 230 * u;
  rr(-w / 2 + 8 * u, -82 * u, w, 180 * u, 34 * u); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fill();
  rr(-w / 2, -90 * u, w, 180 * u, 34 * u); ctx.fillStyle = P.gold; ctx.fill();
  circle(-w / 2 + 95 * u, 0, 62 * u, P.navy); ctx.fillStyle = P.gold; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${f2}px Inter`; ctx.fillText(String(n), -w / 2 + 95 * u, 4 * u);
  ctx.fillStyle = P.navy; ctx.font = `900 ${f1}px Inter`; ctx.textAlign = 'left'; ctx.fillText(label, -w / 2 + 180 * u, 4 * u);
  ctx.restore();
}
export function check(x, y, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s * U(), s * U()); circle(0, 0, 70, P.green); ctx.beginPath(); ctx.moveTo(-32, 2); ctx.lineTo(-8, 28); ctx.lineTo(36, -24); ctx.strokeStyle = P.white; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore(); }
export function cross(x, y, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s * U(), s * U()); circle(0, 0, 70, P.red); ctx.beginPath(); ctx.moveTo(-28, -28); ctx.lineTo(28, 28); ctx.moveTo(28, -28); ctx.lineTo(-28, 28); ctx.strokeStyle = P.white; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore(); }
export function counterPill(text, x, y, sc = 1) { if (sc <= 0) return; const u = U(); ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.font = `900 ${54 * u}px Inter`; const w = ctx.measureText(text).width + 70 * u; rr(-w / 2, -45 * u, w, 90 * u, 45 * u); ctx.fillStyle = P.navy; ctx.fill(); ctx.fillStyle = P.gold; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 3 * u); ctx.restore(); }
/** thought bubble at (x, y) with an icon drawn inside by inner(x, y) */
export function thought(x, y, s, inner, tx, ty) {
  ctx.save(); circle(tx, ty, 14 * s * U(), P.white); circle(lerp(tx, x, 0.45), lerp(ty, y, 0.45) + 20 * s * U(), 22 * s * U(), P.white);
  ctx.translate(x, y); ctx.scale(s * U(), s * U()); for (const [dx, dy, r] of [[-90, 10, 80], [0, -30, 100], [95, 5, 85], [0, 45, 90]]) circle(dx, dy, r, P.white);
  ctx.restore(); if (inner) inner(x, y);
}
/** cinema bars for dramatic beats (a 0..1) */
export function cinemaBars(a) { if (a <= 0) return; const h = 170 * a * U(); ctx.fillStyle = P.ink; ctx.fillRect(-300, -300, W + 600, h + 300); ctx.fillRect(-300, H - h, W + 600, h + 300); }

// ═════════════════════════ CAPTION LOOK (used by captions.js and the sheet) ═════════════════════════
export const CAPLOOK = { size: 92, y: 1690, maxW: 920, fg: P.white, hi: P.gold, box: 'rgba(28,28,34,0.86)' };
/** draw one caption: words [{txt, active, dim, pop}] centred at (x, y) on a dark rounded bar */
export function captionBar(words, x, y, sc = 1, look = CAPLOOK) {
  const u = U(), size = (look.size || 92) * u, maxW = (look.maxW || 920) * (W / 1080);
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.font = `800 ${size}px Inter`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const sp = size * 0.28, ws = words.map((w) => ctx.measureText(w.txt).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const fit = Math.min(1, maxW / (tw + 80 * u)); ctx.scale(fit, fit);
  rr(-tw / 2 - 40 * u, -72 * u, tw + 80 * u, 144 * u, 30 * u); ctx.fillStyle = look.box; ctx.fill();
  let cx = -tw / 2; words.forEach((w, i) => {
    ctx.save(); ctx.translate(cx + ws[i] / 2, 4 * u); ctx.scale(w.pop || 1, w.pop || 1); ctx.translate(-ws[i] / 2, 0);
    ctx.globalAlpha = w.dim ? 0.45 : 1;
    ctx.fillStyle = w.active || w.hi ? look.hi : look.fg; ctx.fillText(w.txt, 0, 0);
    ctx.restore(); cx += ws[i] + sp;
  });
  ctx.restore();
}
