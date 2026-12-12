// WHAT IF THE POWER WENT OUT FOR 3 DAYS? : the shot list (Stick Story example).
// One picture per clause. A shot: { id, at, cam: [cx, cy], zoom, note, draw(lt, d, t) }. cut(i) = just before line i,
// Wd('word', i) = when the word is said. Sound: cue(t, type, { gain, dur }).
import { ctx, W, H, X, Y, U, clamp, lerp, seg, eo, eio, eob, rnd, rr, circle, ell, line } from './core/lib.js';
import { L, Wd, T } from './core/timing.js';
import * as K from './core/kit.js';
const { P } = K;
const GROUND = () => Y(1560 / 1920);   // where people stand, at the current aspect

// small set pieces for this story
function tv(x, y, on) { const u = U(); rr(x - 170 * u, y - 230 * u, 340 * u, 210 * u, 16 * u); ctx.fillStyle = P.ink; ctx.fill(); rr(x - 150 * u, y - 212 * u, 300 * u, 174 * u, 8 * u); ctx.fillStyle = on ? '#7FB8E6' : '#2E3445'; ctx.fill(); rr(x - 120 * u, y - 20 * u, 240 * u, 30 * u, 8 * u); ctx.fillStyle = '#6B4A34'; ctx.fill(); ctx.fillStyle = '#6B4A34'; ctx.fillRect(x - 110 * u, y + 10 * u, 20 * u, 120 * u); ctx.fillRect(x + 90 * u, y + 10 * u, 20 * u, 120 * u); }
function plug(x, y, inWall) { const u = U(); line([[x - 300 * u, y + 40 * u], [x - 120 * u, y + 60 * u], [x - 10 * u, y + 10 * u]], P.ink, Math.max(1, 10 * u)); rr(x - 20 * u, y - 22 * u, (inWall ? 40 : 56) * u, 44 * u, 8 * u); ctx.fillStyle = '#E8E3D8'; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = Math.max(1, 5 * u); ctx.stroke(); if (!inWall) { line([[x + 36 * u, y - 10 * u], [x + 56 * u, y - 10 * u]], '#B8A36A', Math.max(1, 7 * u)); line([[x + 36 * u, y + 10 * u], [x + 56 * u, y + 10 * u]], '#B8A36A', Math.max(1, 7 * u)); } }
function socket(x, y) { const u = U(); rr(x - 50 * u, y - 70 * u, 100 * u, 140 * u, 14 * u); ctx.fillStyle = '#F7F1E6'; ctx.fill(); ctx.strokeStyle = '#C9BFA9'; ctx.lineWidth = Math.max(1, 5 * u); ctx.stroke(); for (const dy of [-28, 28]) { circle(x, dy * u + y, 20 * u, '#C9BFA9'); ctx.fillStyle = P.ink; ctx.fillRect(x - 8 * u, y + dy * u - 8 * u, 5 * u, 14 * u); ctx.fillRect(x + 3 * u, y + dy * u - 8 * u, 5 * u, 14 * u); } }
function candle(x, y, s, t) { ctx.save(); ctx.translate(x, y); ctx.scale(s * U(), s * U()); rr(-26, -140, 52, 150, 10); ctx.fillStyle = '#F4EEDC'; ctx.fill(); line([[0, -140], [0, -158]], P.ink, 5); const f = 1 + Math.sin(t * 20) * 0.08; ell(0, -190, 20 * f, 38 * f, '#F2B23E'); ell(0, -182, 10, 20, '#FFF3C4'); ctx.restore(); }
function curtain(x, y, h, wave) { ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k <= 10; k++) ctx.lineTo(x + 200 * (W / 1080) + Math.sin(k + wave) * 18 * U(), y + h * k / 10); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fillStyle = '#C96B5B'; ctx.fill(); }
function bolt(x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s * U(), s * U()); ctx.beginPath(); ctx.moveTo(10, -120); ctx.lineTo(-50, 10); ctx.lineTo(0, 10); ctx.lineTo(-20, 120); ctx.lineTo(60, -20); ctx.lineTo(10, -20); ctx.closePath(); ctx.fillStyle = '#FFD43B'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = P.ink; ctx.stroke(); ctx.restore(); }

export function buildShots() {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const blink = (t) => ((t % 3.1) < 0.12 ? 1 : 0);

  // 1 · a normal evening, phone in hand
  add({ id: 'S01', at: 0, cam: [X(0.5), Y(1100 / 1920)], note: 'evening, hero scrolls phone, looks up', draw(lt, d, t) {
    K.livingRoom({ night: true, lampOn: true });
    const up = lt > d * 0.6;
    K.person({ glow: true, x: X(520 / 1080), y: GROUND(), h: 840, mood: up ? 'worried' : 'calm', look: up ? [0.2, -1] : [0.6, 0.6], blink: blink(t), arms: { L: [-6, 14], R: [60, 60] }, hold: (x, y) => K.phone(x + 12 * U(), y - 40 * U(), 0.55, true) });
    if (up) K.thought(X(800 / 1080), Y(560 / 1920), 0.9 * eob(seg(lt, d * 0.6, d * 0.6 + 0.25)), () => bolt(X(800 / 1080), Y(545 / 1920), 0.75), X(640 / 1080), Y(760 / 1920));
  } });
  cue(0.2, 'pop', { gain: 0.5 });

  // 2 · nine at night … everything goes dark
  { const st = cut(1), dark = Wd('dark', 1) - st;
    add({ id: 'S02', at: st, cam: [X(0.5), Y(1000 / 1920)], zoom: 0.1, note: 'lamp on, then BLACKOUT on "dark"', draw(lt, d, t) {
      const off = lt > dark;
      K.livingRoom({ night: true, lampOn: !off });
      if (off) { ctx.fillStyle = 'rgba(5,8,18,0.62)'; ctx.fillRect(-300, -300, W + 600, H + 600); }
      K.person({ glow: true, x: X(520 / 1080), y: GROUND(), h: 840, mood: off ? 'scared' : 'calm', look: off ? [Math.sin(lt * 4), -0.3] : [0.5, 0], blink: off ? 0 : blink(t), arms: off ? { L: [-30, 40], R: [-30, 40] } : undefined });
      K.counterPill('9:00 P.M.', X(0.5), Y(300 / 1920), eob(seg(lt, 0, 0.25)));
      K.cinemaBars(off ? eo(seg(lt, dark, dark + 0.3)) : 0);
    } });
    cue(st, 'whoosh'); cue(st + dark, 'thud'); cue(st + dark + 0.05, 'whoosh', { gain: 0.6 }); }

  // 3 · step one: don't touch the fridge
  { const st = cut(2), fr = Wd('fridge', 2) - st;
    add({ id: 'S03', at: st, cam: [X(400 / 1080), Y(1100 / 1920)], note: 'kitchen, hand stops before the fridge', draw(lt, d, t) {
      K.kitchen({ night: true }); ctx.fillStyle = 'rgba(5,8,18,0.35)'; ctx.fillRect(-300, -300, W + 600, H + 600);
      const reach = eio(seg(lt, 0.1, fr)), stop = lt > fr;
      K.person({ glow: true, x: X(560 / 1080), y: GROUND(), h: 840, dir: -1, mood: stop ? 'determined' : 'calm', look: [-1, 0], arms: { L: [-6, 12], R: [lerp(10, stop ? 40 : 75, reach), 10] }, blink: blink(t) });
      if (stop) K.cross(X(260 / 1080), Y(760 / 1920), eob(seg(lt, fr, fr + 0.25)));
      K.stepCard(1, "DON'T OPEN IT", X(0.5), Y(300 / 1920), eob(seg(lt, 0.05, 0.3)));
    } });
    cue(st, 'whoosh'); cue(st + 0.05, 'pop'); cue(st + fr, 'boing', { gain: 0.5 }); }

  // 4 · closed fridge = 4 hours, full freezer = 2 days
  { const st = cut(3), h4 = Wd('four', 3) - st, fz = Wd('freezer', 3) - st;
    add({ id: 'S04', at: st, cam: [X(300 / 1080), Y(1050 / 1920)], zoom: 0.08, note: 'fridge with 4 HOURS and 2 DAYS timers', draw(lt, d, t) {
      K.kitchen({ night: true }); ctx.fillStyle = 'rgba(5,8,18,0.35)'; ctx.fillRect(-300, -300, W + 600, H + 600);
      K.person({ glow: true, x: X(640 / 1080), y: GROUND(), h: 840, dir: -1, mood: lt > fz ? 'happy' : 'calm', look: [-1, -0.5], blink: blink(t) });
      K.counterPill('FRIDGE: 4 HOURS', X(330 / 1080), Y(560 / 1920), lt > h4 ? eob(seg(lt, h4, h4 + 0.25)) : 0);
      K.counterPill('FREEZER: 2 DAYS', X(330 / 1080), Y(430 / 1920), lt > fz ? eob(seg(lt, fz, fz + 0.25)) : 0);
      if (lt > fz + 0.5) K.check(X(170 / 1080), Y(900 / 1920), eob(seg(lt, fz + 0.5, fz + 0.75)));
    } });
    cue(st, 'whoosh'); cue(st + h4, 'pop'); cue(st + fz, 'pop'); cue(st + fz + 0.5, 'sparkle', { dur: 0.6 }); }

  // 5 · step two: flashlight, not a candle
  { const st = cut(4), fl = Wd('flashlight', 4) - st, ca = Wd('candle', 4) - st;
    add({ id: 'S05', at: st, cam: [X(0.5), Y(1100 / 1920)], note: 'flashlight beam on; candle gets a red X', draw(lt, d, t) {
      K.livingRoom({ night: true, lampOn: false }); ctx.fillStyle = 'rgba(5,8,18,0.5)'; ctx.fillRect(-300, -300, W + 600, H + 600);
      const on = lt > fl;
      K.person({ glow: true, x: X(420 / 1080), y: GROUND(), h: 840, mood: 'determined', look: [1, 0], arms: { L: [-6, 14], R: [80, 10] }, hold: (x, y) => K.flashlight(x + 10 * U(), y, 1.2, on, -0.05) });
      K.stepCard(2, 'FLASHLIGHT', X(0.5), Y(300 / 1920), eob(seg(lt, 0.05, 0.3)));
      if (lt > ca) { candle(X(860 / 1080), Y(1250 / 1920), 1, t); K.cross(X(860 / 1080), Y(1020 / 1920), eob(seg(lt, ca, ca + 0.25)) * 0.9); }
    } });
    cue(st, 'whoosh'); cue(st + 0.05, 'pop'); cue(st + fl, 'tock'); cue(st + ca, 'boing', { gain: 0.5 }); }

  // 6 · candles are a real fire risk (close-up: candle by a curtain)
  { const st = cut(5);
    add({ id: 'S06', at: st, cam: [X(0.5), Y(1000 / 1920)], zoom: 0.14, note: 'candle flame licks toward the curtain', draw(lt, d, t) {
      ctx.fillStyle = P.nWall; ctx.fillRect(-300, -300, W + 600, H + 600); curtain(X(380 / 1080), Y(200 / 1920), 1150 * U(), t * 2);
      ctx.fillStyle = '#5C4636'; ctx.fillRect(-300, Y(1380 / 1920), W + 600, H);
      candle(X(560 / 1080), Y(1380 / 1920), 1.6, t); const glow = ctx.createRadialGradient(X(560 / 1080), Y(1070 / 1920), 10 * U(), X(560 / 1080), Y(1070 / 1920), 420 * U()); glow.addColorStop(0, 'rgba(242,178,62,0.35)'); glow.addColorStop(1, 'rgba(242,178,62,0)'); ctx.fillStyle = glow; ctx.fillRect(0, Y(600 / 1920), W, 900 * U());
      K.counterPill('FIRE RISK', X(0.5), Y(330 / 1920), eob(seg(lt, 0.2, 0.45)));
    } });
    cue(st, 'whoosh'); cue(st + 0.2, 'alarm', { dur: 1.2, gain: 0.6 }); }

  // 7 · step three: fill bottles with water
  { const st = cut(6), wt = Wd('water', 6) - st;
    add({ id: 'S07', at: st, cam: [X(0.5), Y(1100 / 1920)], note: 'bottles pop onto the counter one by one', draw(lt, d, t) {
      K.kitchen({ night: true }); ctx.fillStyle = 'rgba(5,8,18,0.3)'; ctx.fillRect(-300, -300, W + 600, H + 600);
      K.person({ glow: true, x: X(230 / 1080), y: GROUND(), h: 840, mood: 'happy', look: [1, 0], blink: blink(t) });
      for (let i = 0; i < 6; i++) { const p = seg(lt, 0.3 + i * 0.22, 0.5 + i * 0.22); if (p > 0) K.bottle(X((470 + i * 95) / 1080), Y(1060 / 1920), eob(p) * 1.05); }
      K.stepCard(3, 'STORE WATER', X(0.5), Y(300 / 1920), eob(seg(lt, 0.05, 0.3)));
    } });
    cue(st, 'whoosh'); cue(st + 0.05, 'pop'); for (let i = 0; i < 6; i++) cue(st + 0.32 + i * 0.22, 'plop', { gain: 0.45 }); }

  // 8 · a gallon per person, per day
  { const st = cut(7);
    add({ id: 'S08', at: st, cam: [X(0.5), Y(1000 / 1920)], zoom: 0.1, note: 'big rule card: 1 gallon / person / day', draw(lt, d, t) {
      ctx.fillStyle = P.wall; ctx.fillRect(-300, -300, W + 600, H + 600);
      K.counterPill('1 GALLON', X(0.5), Y(520 / 1920), eob(seg(lt, 0.1, 0.35)) * 1.5);
      K.counterPill('PER PERSON', X(0.5), Y(720 / 1920), eob(seg(lt, 0.5, 0.75)) * 1.2);
      K.counterPill('EVERY DAY', X(0.5), Y(890 / 1920), eob(seg(lt, 0.9, 1.15)) * 1.2);
      K.person({ x: X(280 / 1080), y: GROUND(), h: 660, mood: 'happy', look: [1, -0.5] }); K.person({ x: X(800 / 1080), y: GROUND(), h: 600, mood: 'happy', dir: -1, look: [-1, -0.5], cap: '#E2574C' });
      for (let i = 0; i < 2; i++) K.bottle(X((450 + i * 180) / 1080), Y(1550 / 1920), 1.3);
    } });
    cue(st + 0.1, 'pop'); cue(st + 0.5, 'pop'); cue(st + 0.9, 'pop'); }

  // 9 · step four: unplug your electronics
  { const st = cut(8), un = Wd('unplug', 8) - st;
    add({ id: 'S09', at: st, cam: [X(600 / 1080), Y(1200 / 1920)], note: 'hero pulls the TV plug from the socket', draw(lt, d, t) {
      K.livingRoom({ night: true, lampOn: false }); ctx.fillStyle = 'rgba(5,8,18,0.4)'; ctx.fillRect(-300, -300, W + 600, H + 600);
      tv(X(800 / 1080), Y(1250 / 1920), false); socket(X(560 / 1080), Y(1380 / 1920));
      const pulled = eio(seg(lt, un, un + 0.4));
      plug(X(560 / 1080) - pulled * 90 * (W / 1080), Y(1380 / 1920), pulled < 0.1);
      K.person({ glow: true, x: X(330 / 1080), y: GROUND(), h: 840, mood: 'determined', look: [1, 0.8], lean: 18, arms: { L: [-6, 14], R: [lerp(60, 50, pulled), 0] } });
      K.stepCard(4, 'UNPLUG IT', X(0.5), Y(300 / 1920), eob(seg(lt, 0.05, 0.3)));
    } });
    cue(st, 'whoosh'); cue(st + 0.05, 'pop'); cue(st + un + 0.1, 'pop', { gain: 0.7 }); }

  // 10 · a surge can fry them
  { const st = cut(9), sg = Wd('surge', 9) - st;
    add({ id: 'S10', at: st, cam: [X(0.5), Y(1100 / 1920)], zoom: 0.12, note: 'power returns: zap on the TV', draw(lt, d, t) {
      K.livingRoom({ night: true, lampOn: lt > sg }); ctx.fillStyle = 'rgba(5,8,18,0.35)'; ctx.fillRect(-300, -300, W + 600, H + 600);
      tv(X(560 / 1080), Y(1350 / 1920), false); socket(X(880 / 1080), Y(1380 / 1920)); plug(X(880 / 1080), Y(1380 / 1920), true);
      if (lt > sg) { const p = seg(lt, sg, sg + 0.6); bolt(X(560 / 1080), Y(1050 / 1920), eob(clamp(p * 2)) * 1.3); if (Math.floor(lt * 14) % 2 === 0) { ctx.fillStyle = 'rgba(255,240,180,0.25)'; ctx.fillRect(0, 0, W, H); } K.cross(X(800 / 1080), Y(860 / 1920), eob(seg(lt, sg + 0.3, sg + 0.55)) * 0.8); }
    } });
    cue(st, 'whoosh'); cue(st + sg, 'zip'); cue(st + sg + 0.05, 'slam', { gain: 0.6 }); }

  // 11 · day three: lights flicker back on
  { const st = cut(10), on = Wd('flicker', 10) - st;
    add({ id: 'S11', at: st, cam: [X(0.5), Y(1050 / 1920)], note: 'DAY 3 card, lamp flickers back on', draw(lt, d, t) {
      const flick = lt > on && (lt > on + 0.8 || Math.floor(lt * 12) % 2 === 0);
      K.livingRoom({ night: true, lampOn: flick }); if (!flick) { ctx.fillStyle = 'rgba(5,8,18,0.55)'; ctx.fillRect(-300, -300, W + 600, H + 600); }
      K.person({ glow: true, x: X(520 / 1080), y: GROUND(), h: 840, mood: flick ? 'happy' : 'sleepy', look: [-0.6, -0.8], blink: 0, arms: flick ? { L: [150, 10], R: [150, 10] } : undefined });
      K.counterPill('DAY 3', X(0.5), Y(300 / 1920), eob(seg(lt, 0, 0.25)));
    } });
    cue(st, 'whoosh'); cue(st + on, 'tock'); cue(st + on + 0.2, 'tock'); cue(st + on + 0.8, 'sparkle', { dur: 0.8 }); }

  // 12 · because you were ready, you're totally fine
  { const st = cut(11), fine = Wd('fine', 11) - st;
    add({ id: 'S12', at: st, cam: [X(0.5), Y(1000 / 1920)], zoom: 0.1, note: 'daylight, hero relaxed, big check', draw(lt, d, t) {
      K.livingRoom({}); K.person({ x: X(480 / 1080), y: GROUND(), h: 860, mood: 'happy', look: [0, 0], blink: blink(t), arms: { L: [-20, 30], R: [130, 60] } });
      K.check(X(820 / 1080), Y(700 / 1920), lt > fine - 0.3 ? eob(seg(lt, fine - 0.3, fine)) * 1.3 : 0);
    } });
    cue(st, 'whoosh'); cue(st + fine - 0.3, 'sparkle', { dur: 1 }); }

  return { shots: S, cues: CUES };
}
