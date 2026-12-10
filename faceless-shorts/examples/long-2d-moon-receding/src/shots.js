// THE MOON IS SLOWLY LEAVING US — long-form Inside Out (130 s+, 39 lines, 9:16 and 16:9).
// Same hero, palette and kit as the gum example; new space/earth components are in core/kit.js.
// Layout is aspect-relative: X(f)/Y(f) fractions of the stage, U() scale unit, capTopFrac() keeps
// the action clear of the karaoke caption zone — the same shots.js renders 1080x1920 and 1920x1080.
// One line = one cut (picture changes just before the line); long chapters keep continuous motion
// by using film time t (moon distance, earth spin) inside every shot.
import { ctx, C, W, H, U, X, Y, capTopFrac, clamp, lerp, seg, eo, eio, eob, rnd, bigText, line, circle } from './core/lib.js';
import { L, Le, Wd, T } from './core/timing.js';
import * as K from './core/kit.js';

export function buildShots() {
  const S = [], CUES = [];
  const add = (o) => (S.push(o), o);
  const cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const u = U();
  const actBot = Y(capTopFrac());                       // action must stay above this
  const minWH = Math.min(W, H);
  const hillF = capTopFrac() + 0.05;
  // hero: feetY = ground line; s is in portrait reference units (man ~1100px tall at s=1)
  const hero = (xF, groundY, sK, pose, expr = {}, hold = null) => {
    const s = sK * u;
    K.man({ x: X(xF), y: groundY - 620 * s, s, arm: pose || K.ARM.down, ...expr, holding: hold });
    return s;
  };
  const gp = (t) => clamp(t / T.dur);                   // global film progress 0..1

  // ── CH1 · HOOK (lines 0-1): night hill, hero points at the drifting Moon ──
  for (const i of [0, 1]) {
    const st = cut(i), trig = i === 0 ? Wd('drifts', 0) - st : 999;
    add({ id: 'S' + String(i + 1).padStart(2, '0'), at: st, cam: [X(0.5), Y(0.42)], zoom: 0.05, note: 'night hill, hero points, Moon drifts on "drifts"',
      draw(lt, d, t) {
        K.nightSky(t, hillF);
        const mr = minWH * 0.16 * (1 + 0.25 * (1 - gp(t)));
        const mx = X(0.66 + 0.16 * gp(t) + (i === 0 ? seg(lt, 0, d) * 0.03 : 0.03)), my = Y(0.20);
        K.moonBall(mx, my, mr);
        K.earthBall(X(0.17), actBot - minWH * 0.10, minWH * 0.21, t * 0.12, 0.05, -0.4);
        const shocked = lt > trig;
        hero(0.46, Y(hillF) + 46 * u, 0.92, shocked ? K.ARM.point : K.armPose(K.ARM.down, K.ARM.point, eio(seg(lt, 0.3, 1.1))),
          { eyes: shocked ? 'wide' : 'n', mouth: shocked ? 'o' : 'smile', brow: shocked ? 1 : 0.2, look: 0.8 });
        if (shocked) K.shockLines(mx, my, mr * 1.15, clamp((lt - trig) * 4));
      } });
    cue(st, 'whoosh'); if (i === 0) { cue(st + trig, 'boing', { gain: 0.6 }); cue(st + 0.2, 'slide', { dur: 1.6, gain: 0.5 }); }
  }

  // ── CH2 · MEASURING THE DRIFT (lines 2-3): 4 cm/year ticks + fingernails ──
  {
    const st = cut(2), four = Wd('four', 2) - st, nails = Wd('fingernails', 3) - (cut(3) - st);
    add({ id: 'S03', at: st, cam: [X(0.5), Y(0.4)], note: 'earth-moon orbit, moon creeps right on "four centimetres"',
      draw(lt, d, t) {
        K.nightSky(t, hillF);
        const ex = X(0.20), ey = Y(0.34), er = minWH * 0.20;
        K.earthBall(ex, ey, er, t * 0.1);
        K.orbitDash(ex, ey, X(0.62), Y(0.20), -0.12, t, 0.55);
        const creep = eo(seg(lt, four, four + 1.4));
        K.moonBall(ex + X(0.52) + creep * X(0.10), ey - Y(0.10), minWH * 0.085);
        if (lt > four) {
          K.arrow(ex + X(0.30), ey - Y(0.16), X(0.16) * creep + 1, 0, clamp((lt - four) * 3));
          K.pill('4 CM / YEAR', X(0.5), Y(0.16), 54 * u, C.ink, C.white, eob(seg(lt, four, four + 0.3)));
        }
        hero(0.80, Y(hillF) + 40 * u, 0.8, K.ARM.point, { eyes: 'n', mouth: 'smile', look: 0.5 });
      } });
    cue(st, 'whoosh'); cue(st + four, 'pop');
    add({ id: 'S04', at: cut(3), cam: [X(0.5), Y(0.42)], note: 'calendar 1 YEAR + nail-growth tick marks',
      draw(lt, d, t) {
        ctx.fillStyle = C.bg; ctx.fillRect(-300, -300, W + 600, H + 600);
        const drop = eob(seg(lt, 0, 0.45));
        K.calendar(X(0.34), lerp(-Y(0.3), Y(0.40), drop), 0.62 * u, '1', 'YEAR', -0.05);
        for (let k = 0; k < 12; k++) {
          const p = seg(lt, 0.2 + k * 0.16, 0.36 + k * 0.16);
          if (p <= 0) continue;
          ctx.save(); ctx.globalAlpha = p; ctx.translate(X(0.66) + (k % 4) * 70 * u, Y(0.24) + Math.floor(k / 4) * 110 * u); ctx.rotate(-0.2);
          K.gum(0, 0, 0.5 * u, 0.2); ctx.restore();
        }
        hero(0.74, actBot, 0.8, K.armPose(K.ARM.down, K.ARM.mouth, eio(seg(lt, 0.1, 0.6))), { mouth: 'chew', chew: Math.abs(Math.sin(lt * 9)), eyes: 'n' });
      } });
    cue(cut(3), 'whoosh'); cue(cut(3) + 0.35, 'thud'); cue(cut(3) + nails * 0 + 0.9, 'tock');
  }

  // ── CH3 · APOLLO MIRRORS + LASERS (lines 4-5): moon surface, flag, mirror, beam ──
  for (const i of [4, 5]) {
    const st = cut(i), trig = i === 5 ? Wd('lasers', 5) - st : 999;
    add({ id: 'S' + String(i + 1).padStart(2, '0'), at: st, cam: [X(0.5), Y(0.45)], zoom: 0.08, note: 'moon surface, flag + mirror panel, laser on "lasers"',
      draw(lt, d, t) {
        K.nightSky(t, hillF + 0.1);
        K.greyGround(Y(0.62));
        K.earthBall(X(0.82), Y(0.20), minWH * 0.13, t * 0.08);
        K.observatory(X(0.16), Y(0.60), 0.95 * u, -0.7);
        // the moon surface the demo stands on is the ground band; mirror + flag on it
        const mirX = X(0.58), mirY = Y(0.66);
        K.mirrorPanel(mirX, mirY, 0.9 * u, -0.12, i === 5 && lt > trig ? 0.6 + 0.4 * Math.sin(t * 6) : seg(lt, 0.4, 0.8) * 0.7);
        K.flag(X(0.40), Y(0.58), u, t);
        if (i === 5 && lt > trig) {
          const beam = clamp((lt - trig) * 3);
          K.laserBeam(X(0.16), Y(0.50), mirX, mirY, t, beam);
          K.laserBeam(mirX, mirY, X(0.16), Y(0.50), t + 0.4, beam * 0.8);
        }
        hero(0.70, Y(0.70), 0.8, K.ARM.point, { eyes: lt > trig ? 'wide' : 'n', mouth: lt > trig ? 'o' : 'grin', brow: lt > trig ? 1 : 0, look: -0.4 });
        if (i === 4) K.pill('1969', X(0.40), Y(0.50), 52 * u, C.ink, C.white, eob(seg(lt, 0.2, 0.5)));
      } });
    cue(st, 'whoosh'); if (i === 5) { cue(st + trig, 'sparkle', { dur: 1.2 }); cue(st + trig + 0.3, 'zip', { gain: 0.7 }); }
    else cue(st + 0.5, 'thud', { gain: 0.7 });
  }

  // ── CH4 · TIDES STEAL THE DAY (lines 6-11): bulging Earth, slowing spin ──
  for (const i of [6, 7, 8, 9, 10, 11]) {
    const st = cut(i);
    const trig = i === 6 ? Wd('stealing', 6) - st : i === 10 ? Wd('slows', 10) - st : 999;
    add({ id: 'S' + String(i + 1).padStart(2, '0'), at: st, cam: [X(0.5), Y(0.40)], zoom: 0.06, note: 'earth + tidal bulges, spin slows on "slows"',
      draw(lt, d, t) {
        ctx.fillStyle = C.bg; ctx.fillRect(-300, -300, W + 600, H + 600);
        // flat cut-paper stars/dots so the cream bg is not empty
        for (let k = 0; k < 18; k++) circle(rnd(k + 2000) * W, rnd(k + 3000) * actBot * 0.9, (2 + rnd(k + 4000) * 3) * u, '#D8CFBB');
        const ex = X(0.44), ey = Y(0.36), er = Math.min(W * 0.27, actBot * 0.38);
        const mx2 = X(0.85), my2 = ey - Y(0.10);
        const spin = t * 1.15 - t * t * 0.0035;                        // derivative falls: the spin really is slowing
        const bulgeP = i >= 7 ? 1 : seg(lt, 0.2, 1.2);
        const ang = Math.atan2(my2 - ey, mx2 - ex);
        K.earthBall(ex, ey, er, spin, 0.16 * bulgeP, ang + Math.sin(t * 0.4) * 0.12);
        K.orbitDash(ex, ey, er * 2.1, er * 1.25, -0.15, t, 0.35);
        K.moonBall(mx2 + (i >= 10 ? seg(lt, trig, d) * X(0.04) : 0), my2, er * 0.42);
        if (i === 8) K.arrow(ex + er * 0.9, ey - er * 1.15, er * 0.8, -0.5, clamp(lt * 2));
        if (i === 9) { K.arrow(mx2 - er * 0.8, my2 - er * 0.3, er * 0.7, 0, 1); K.arrow(ex + er * 0.7, ey + er * 0.9, er * 0.7, Math.PI, 1); }
        if (i === 10) {
          K.stopwatch(X(0.17), Y(0.18), 0.62 * u, 2.2 - (t - st) * 0.25);
          K.pill('SPINNING DOWN', X(0.17), Y(0.30), 44 * u, C.ink, C.white, lt > trig ? eob(seg(lt, trig, trig + 0.3)) : 0);
        }
        const worried = i === 6 && lt > trig;
        hero(0.16, actBot, 0.78, worried ? K.ARM.point : K.ARM.down,
          { eyes: worried ? 'wide' : 'n', mouth: worried ? 'o' : 'flat', brow: worried ? 1 : 0.5, frown: i === 6, look: 1 });
      } });
    cue(st, 'whoosh');
    if (i === 6) cue(st + trig, 'alarm', { dur: 1.2, gain: 0.6 });
    if (i === 10) cue(st + trig, 'tock', { gain: 0.8 });
    if (i === 7) cue(st + 0.4, 'plop', { gain: 0.6 });
  }

  // ── CH5 · FOSSIL CORAL COUNTS THE DAYS (lines 12-17) ──
  for (const i of [12, 13, 14, 15, 16, 17]) {
    const st = cut(i);
    add({ id: 'S' + String(i + 1).padStart(2, '0'), at: st, cam: [X(0.5), Y(0.44)], note: 'underwater coral + fossil rings, calendar, giant moon',
      draw(lt, d, t) {
        ctx.fillStyle = C.sky; ctx.fillRect(-300, -300, W + 600, H * 0.42);
        K.moonBall(X(0.80), Y(0.16), minWH * (i >= 16 ? 0.24 : 0.13));
        K.oceanBands(t, Y(0.40), i >= 17 ? 0.75 : 0.3);
        ctx.fillStyle = '#E9DFC8'; ctx.fillRect(-300, actBot - 6 * u, W + 600, H - actBot + 300);
        const total = 12;
        const shown = i === 12 ? Math.floor(seg(lt, 0.3, d - 0.2) * total)
          : i === 13 ? Math.floor(seg(lt, Wd('count', 13) - st, d) * total * 1.4) : total;
        K.coralScene(X(0.30), actBot - 24 * u, 0.85 * u, Math.min(total, Math.max(0, shown)), total, t);
        if (i === 14) K.calendar(X(0.78), Y(0.30), 0.55 * u, '400', 'DAYS / YEAR', 0.06);   // (drawn over sky band, above water)
        if (i === 15) { K.stopwatch(X(0.76), Y(0.30), 0.8 * u, 1.1); K.pill('22 HOURS', X(0.76), Y(0.44), 50 * u, C.ink, C.white, eob(seg(lt, 0.3, 0.6))); }
        hero(0.18, actBot - 4 * u, 0.72, K.ARM.point, { eyes: 'wide', mouth: 'o', brow: 0.8, look: 0.7 });
        if (i === 17) K.pill('MOON 2× CLOSER', X(0.5), Y(0.10), 48 * u, C.red, C.white, clamp(lt * 2));
      } });
    cue(st, 'whoosh');
    if (i === 13) cue(st + (Wd('count', 13) - st), 'tock', { gain: 0.9 });
    if (i === 17) cue(st + 0.4, 'plop', { gain: 0.5 });
  }

  // ── CH6 · GIANT TIDES (lines 18-21): coastline houses vs rising ocean ──
  for (const i of [18, 19, 20, 21]) {
    const st = cut(i), trig = i === 18 ? Wd('stronger', 18) - st : 999;
    add({ id: 'S' + String(i + 1).padStart(2, '0'), at: st, cam: [X(0.5), Y(0.42)], zoom: 0.07, note: 'coast houses, ocean power grows, on "stronger"',
      draw(lt, d, t) {
        K.nightSky(t, hillF + 0.12);
        K.moonBall(X(0.78), Y(0.18), minWH * 0.23);
        const power = 0.35 + (i - 18) * 0.2 + seg(lt, 0, d) * 0.12;
        // headland with houses (left), ocean eating in from the right/bottom
        ctx.beginPath(); ctx.moveTo(-300, actBot + 100 * u);
        ctx.quadraticCurveTo(X(0.22), Y(hillF) - 30 * u, X(0.40), Y(hillF) + 60 * u);
        ctx.lineTo(-300, actBot + 200 * u); ctx.closePath(); ctx.fillStyle = '#22344A'; ctx.fill();
        K.house(X(0.13), Y(hillF) + 16 * u, 0.75 * u);
        K.house(X(0.27), Y(hillF) + 44 * u, 0.6 * u, '#F7D88A');
        K.oceanBands(t, Y(0.52), clamp(power, 0, 1));
        const shocked = i === 18 && lt > trig;
        hero(0.38, Y(hillF) + 60 * u, 0.75, shocked ? K.ARM.point : K.ARM.down,
          { eyes: shocked ? 'wide' : 'n', mouth: shocked ? 'o' : 'flat', brow: shocked ? 1 : 0.4, frown: true, look: 1 });
        if (i === 18 && lt > trig) K.pill('TIDES ≈ 8×', X(0.62), Y(0.14), 54 * u, C.red, C.white, eob(seg(lt, trig, trig + 0.3)));
        if (i === 21) K.shockLines(X(0.38), Y(0.40), 90 * u, clamp(lt * 2));
      } });
    cue(st, 'whoosh');
    if (i === 18) cue(st + trig, 'slam', { gain: 0.7 });
    if (i === 20) cue(st + 0.5, 'plop', { gain: 0.8 });
  }

  // ── CH7 · FUTURE ECLIPSES END (lines 22-26) ──
  for (const i of [22, 23, 24, 25, 26]) {
    const st = cut(i);
    const tE0 = cut(22), tE1 = cut(26);
    add({ id: 'S' + String(i + 1).padStart(2, '0'), at: st, cam: [X(0.5), Y(0.4)], zoom: 0.04, note: 'sun/moon alignment, moon shrinks, ring eclipse, X on "stop"',
      draw(lt, d, t) {
        K.nightSky(t, 0.94);
        const sx = X(0.52), sy = Y(0.34), sr = Math.min(W * 0.185, H * 0.155);
        const shrink = eio(seg(t, tE0 + (Wd('small', 22) - cut(22)), tE1));
        const mr = sr * lerp(1.04, 0.78, shrink);
        K.sunBall(sx, sy, sr, t, 0);
        if (shrink > 0.15) { // corona spikes while the moon still covers the disc
          ctx.save(); ctx.globalAlpha = (1 - shrink) * 0.9; ctx.strokeStyle = C.yellow; ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
          for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + t * 0.03; line([[sx + Math.cos(a) * mr * 1.12, sy + Math.sin(a) * mr * 1.12], [sx + Math.cos(a) * mr * (1.4 + 0.12 * Math.sin(t * 3 + k)), sy + Math.sin(a) * mr * (1.4 + 0.12 * Math.sin(t * 3 + k))]], C.yellow, 7 * u); }
          ctx.restore();
        }
        K.moonBall(sx, sy, mr);
        hero(0.20, actBot, 0.78, K.ARM.point, { eyes: 'wide', mouth: 'o', look: 1 });
        if (i === 25 && lt > Wd('stop', 25) - st) K.redX(sx, sy, lerp(1.5, 0.9, eo(seg(lt, Wd('stop', 25) - st, Wd('stop', 25) - st + 0.2))), 1);
        if (i === 24 && lt > Wd('ring', 24) - st) K.pill('JUST A RING', X(0.5), Y(0.12), 50 * u, C.ink, C.white, eob(seg(lt, Wd('ring', 24) - st, Wd('ring', 24) - st + 0.3)));
      } });
    cue(st, 'whoosh');
    if (i === 24) cue(st + (Wd('ring', 24) - st), 'pop');
    if (i === 25) cue(st + (Wd('stop', 25) - st), 'slam');
  }

  // ── CH8 · LOCKED FUTURE + RED GIANT (lines 27-33) ──
  for (const i of [27, 28, 29, 30]) {
    const st = cut(i);
    add({ id: 'S' + String(i + 1).padStart(2, '0'), at: st, cam: [X(0.5), Y(0.42)], note: 'earth-moon pair turns together, locked on "locked"',
      draw(lt, d, t) {
        K.nightSky(t, hillF);
        const ex = X(0.5), ey = Y(0.36), er = minWH * 0.17, orb = Math.min(W * 0.27, H * 0.30);
        const a = -0.5 + t * 0.045;                       // one slow turn together
        K.orbitDash(ex, ey, orb, orb * 0.62, -0.1, t, 0.4);
        K.earthBall(ex, ey, er, a * 2);
        K.moonBall(ex + Math.cos(a) * orb, ey + Math.sin(a) * orb * 0.62, er * 0.45);
        K.stopwatch(X(0.17), Y(0.20), 0.55 * u, t * 0.5);
        if (i === 28 && lt > Wd('locked', 28) - st) K.pill('TIDALLY LOCKED', X(0.5), Y(0.11), 54 * u, C.ink, C.white, eob(seg(lt, Wd('locked', 28) - st, Wd('locked', 28) - st + 0.3)));
        hero(0.84, Y(hillF) + 44 * u, 0.75, K.ARM.down, { eyes: 'n', mouth: 'flat', brow: 0.5, look: -0.8 });
      } });
    cue(st, 'whoosh'); if (i === 28) cue(st + (Wd('locked', 28) - st), 'pop');
  }
  for (const i of [31, 32]) {
    const st = cut(i);
    add({ id: 'S' + String(i + 1).padStart(2, '0'), at: st, cam: [X(0.5), Y(0.42)], zoom: 0.1, note: 'sun swells into a red giant, warning on "swallowed"',
      draw(lt, d, t) {
        K.nightSky(t, 0.96);
        const grow = eio(seg(t, cut(31), Le(32)));
        const sr = minWH * lerp(0.16, 0.62, grow);
        K.sunBall(X(0.70), Y(0.30), sr, t, grow);
        const er = Math.min(W * 0.09, H * 0.09) * (1 - grow * 0.55);
        K.earthBall(X(0.20), actBot - er * 0.7, er, t * 0.3);
        K.moonBall(X(0.33), actBot - er * 1.15, er * 0.42);
        if (i === 32 && lt > Wd('swallowed', 32) - st) K.warning(X(0.5), Y(0.14), eob(seg(lt, Wd('swallowed', 32) - st, Wd('swallowed', 32) - st + 0.3)) * (1 + Math.sin(lt * 7) * 0.05));
        hero(0.16, actBot, 0.7, K.ARM.point, { eyes: 'wide', mouth: 'o', brow: 1, look: 0.9 });
      } });
    cue(st, 'whoosh'); if (i === 31) cue(st + (Wd('red', 31) - st), 'alarm', { dur: Le(32) - (st + (Wd('red', 31) - st)), gain: 0.8 });
  }

  // ── CH9 · ENDING (lines 33-38): back on the hill, moon far away, loop ──
  for (const i of [33, 34, 35, 36, 37, 38]) {
    const st = cut(i);
    add({ id: 'S' + String(i + 1).padStart(2, '0'), at: st, cam: [X(0.5), Y(0.44)], zoom: 0.05, note: 'night hill finale, finger wag to camera on "going"',
      draw(lt, d, t) {
        K.nightSky(t, hillF);
        const mr = minWH * 0.10;
        K.moonBall(X(0.86 - 0.12 * gp(t)), Y(0.17), mr);
        K.earthBall(X(0.14), actBot - minWH * 0.09, minWH * 0.19, t * 0.12, 0.05, -0.4);
        const last = i === 38, trig = last ? Wd('going', 38) - st : 999;
        const wag = last && lt > trig;
        hero(0.48, Y(hillF) + 46 * u, 0.95, wag ? K.ARM.point : K.armPose(K.ARM.down, K.ARM.point, eio(seg(lt, 0.2, 0.9))),
          { eyes: 'n', mouth: wag ? 'grin' : 'smirk', smirk: !wag, brow: 0.3, look: 0.2, finger: wag ? Math.sin(lt * 11) * 0.35 : null });
        if (i === 35) K.pill('× 1 BILLION YEARS', X(0.5), Y(0.13), 52 * u, C.ink, C.white, eob(seg(lt, 0.3, 0.6)));
      } });
    cue(st, 'whoosh');
    if (i === 38) cue(st + (Wd('going', 38) - st), 'pop', { gain: 0.7 });
  }

  return { shots: S, cues: CUES };
}
