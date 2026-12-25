// rig.js: draws one character in one fixed pose and returns an SVG string.
// Characters are plain data (see casts/). Poses are plain data (POSES below).
// The player animates by toggling classes, so nothing here depends on time.
import { Pen, INK, hash, spline, ellipse, tube } from './ink.js';

export const VIEW = [420, 560];
export const POSES = {
  //          left hand (screen left)            right hand (screen right)
  neutral: { L: [[128, 372], [138, 424], 'rest'], R: [[292, 372], [282, 424], 'rest'], brow: 0, mouth: 'smile', gaze: [0, 0] },
  explain: { L: [[112, 368], [146, 404], 'rest'], R: [[318, 356], [352, 296], 'open'], brow: -2, mouth: 'smile', gaze: [2, 0] },
  think: { L: [[126, 382], [206, 398], 'rest'], R: [[314, 374], [262, 304], 'chin'], brow: 3, uneven: 7, mouth: 'flat', gaze: [5, -6], tilt: 4 },
  delight: { L: [[84, 344], [62, 276], 'open'], R: [[336, 344], [358, 276], 'open'], brow: -7, mouth: 'grin', gaze: [0, 0], eyes: 'happy', hop: -8 },
  stern: { L: [[98, 372], [142, 398], 'fist'], R: [[322, 356], [334, 284], 'point'], brow: 11, mouth: 'frown', gaze: [0, 2] },
  lean: { L: [[118, 374], [148, 408], 'rest'], R: [[352, 362], [324, 292], 'cup'], brow: -3, uneven: 5, mouth: 'smirk', gaze: [7, 1], tilt: 7, lean: 5 },
  sad: { L: [[126, 380], [182, 420], 'rest'], R: [[294, 380], [238, 424], 'rest'], brow: 0, worry: 11, mouth: 'sad', gaze: [0, 5], lid: 8, tilt: 5, drop: 5 },
  afraid: { L: [[108, 366], [146, 318], 'open'], R: [[312, 366], [274, 318], 'open'], brow: -7, worry: 9, mouth: 'wobble', gaze: [0, 0], wide: 1.22, lean: -4 },
  angry: { L: [[88, 362], [132, 400], 'fist'], R: [[336, 366], [326, 300], 'fist'], brow: 17, mouth: 'grit', gaze: [0, 2], lean: 3, flush: true },
};

const HX = 210, HY = 212;
const mirror = (p) => p.map(([x, y]) => [2 * HX - x, y]);

// Turning: features slide around the head as if it were a cylinder. The middle moves most and
// the edges stay put, so the far side narrows and the near side opens up by itself.
const around = (turn, shift, radius) => (turn ? ([x, y]) => {
  const d = (x - HX) / radius;
  return [x + turn * shift * Math.max(0, 1 - d * d), y];
} : null);

// Poses are written for the right-hand side. Turned left, the arms swap and the tilt, lean and
// gaze reverse, but clothes and props stay on the side they belong to.
function aim(pose, turn) {
  if (!turn) return pose;
  const flip = ([el, ha, kind]) => [...mirror([el, ha]), kind];
  const left = turn < 0;
  return {
    ...pose, lead: turn,
    L: left ? flip(pose.R) : pose.L, R: left ? flip(pose.L) : pose.R,
    gaze: [turn * (Math.abs(pose.gaze[0]) * 0.6 + 5), pose.gaze[1]],
    tilt: turn * (pose.tilt || 0), lean: turn * (pose.lean || 0),
  };
}

function hand(kind, at, from, side) {
  const a = Math.atan2(at[1] - from[1], at[0] - from[0]);
  const c = Math.cos(a), s = Math.sin(a);
  const P = (u, v) => [at[0] + u * c - v * s, at[1] + u * s + v * c];
  const finger = (u, v, u2, v2, r = 5) => tube([P(u, v), P((u + u2) / 2, (v + v2) / 2), P(u2, v2)], r, r * 0.86);
  const th = side; // which side the thumb sits on
  if (kind === 'open') return [ellipse(...P(6, 0), 13, 13), finger(10, -9 * th, 27, -15 * th), finger(13, -3 * th, 33, -5 * th), finger(13, 4 * th, 31, 6 * th), finger(3, 9 * th, 14, 20 * th, 5.4)];
  if (kind === 'point') return [ellipse(...P(6, 0), 14, 13), finger(10, -5 * th, 38, -6 * th, 5.4), finger(2, 9 * th, 12, 14 * th, 5)];
  if (kind === 'fist') return [ellipse(...P(5, 0), 14, 13)];
  if (kind === 'chin') return [ellipse(...P(5, 0), 14, 12), finger(8, -5 * th, 24, -9 * th, 5.2), finger(5, 7 * th, 16, 13 * th, 5)];
  if (kind === 'cup') return [ellipse(...P(8, 0), 12, 15), finger(12, -7 * th, 28, -7 * th, 5.4), finger(13, 0, 30, 1 * th, 5.4), finger(10, 7 * th, 25, 9 * th, 5.4)];
  return [ellipse(...P(7, 0), 13, 12), finger(9, -4 * th, 19, -5 * th, 6), finger(3, 7 * th, 11, 13 * th, 4.8)];
}

function arm(p, ch, pose, side) {
  const [el, ha, kind] = side < 0 ? pose.L : pose.R;
  const sh = [HX + side * 57, 326];
  const w = ch.build === 'slim' ? 12 : 14;
  const parts = [tube([sh, el, ha], w, w * 0.86), ...hand(kind, ha, el, side)];
  p.group(`class="arm ${side < 0 ? 'armL' : 'armR'}"`, () => {
    p.blob(parts, ch.skin, 4.6);
    if (!ch.armor && !(ch.sash && side < 0)) p.flat(ellipse(sh[0] - side * 9, sh[1] + 1, 12, 13), ch.sleeve || ch.skin); // hide the seam
    if (ch.sleeve) {
      const mid = [sh[0] * 0.45 + el[0] * 0.55, sh[1] * 0.45 + el[1] * 0.55];
      p.blob(tube([sh, [(sh[0] + mid[0]) / 2 + side * 2, (sh[1] + mid[1]) / 2], mid], w + 2.5, w + 2), ch.sleeve, 4.2);
      p.flat(ellipse(sh[0] - side * 10, sh[1] + 2, 13, 14), ch.sleeve);
    } else {
      // armlet
      const t = 0.42, x = sh[0] * (1 - t) + el[0] * t + side * 1.5, y = sh[1] * (1 - t) + el[1] * t;
      band(p, x, y, Math.atan2(el[1] - sh[1], el[0] - sh[0]), w + 2, 5, ch.metal);
    }
    if (ch.armor) {
      const X = (u) => sh[0] - side * u; // plate over the shoulder
      const plate = spline([[X(26), 312], [X(8), 300], [X(-14), 310], [X(-24), 336], [X(-20), 348], [X(-20), 348], [X(0), 344], [X(18), 340], [X(24), 332]], true);
      p.blob(plate, ch.armor, 4.4);
      p.within(plate, () => p.stroke([[X(-24), 341], [X(0), 337], [X(26), 329]], 5, ch.metal, 0.95));
      p.dot(X(0), 319, 4, ch.accent);
      if (kind === 'chin') { // the forearm crosses in front of the plate
        p.blob([tube([el, ha], w * 0.93, w * 0.86), ...hand(kind, ha, el, side)], ch.skin, 4.6);
        p.flat(ellipse(el[0] - side * 5, el[1] - 5, w * 0.9, w * 0.9), ch.skin);
      }
    } else if (ch.sash && side < 0 && !ch.sleeve) {
      const cloth = spline([[sh[0] + 30, 303], [sh[0] + 8, 300], [sh[0] - 14, 312], [sh[0] - 21, 336], [sh[0] - 14, 350], [sh[0] + 4, 348], [sh[0] + 20, 340], [sh[0] + 34, 330]], true);
      p.blob(cloth, ch.sash, 4.2);
      p.flat(ellipse(sh[0] + 28, 322, 11, 15, -0.5), ch.sash);
      p.stroke([[sh[0] - 15, 344], [sh[0] + 4, 342], [sh[0] + 18, 336]], 4, ch.sashEdge || ch.metal, 0.6);
    }
    const d = Math.hypot(ha[0] - el[0], ha[1] - el[1]);
    const u = [(ha[0] - el[0]) / d, (ha[1] - el[1]) / d], ang = Math.atan2(u[1], u[0]);
    const n = ch.bangles || 1;
    for (let i = 0; i < n; i++) band(p, ha[0] - u[0] * (9 + i * 8), ha[1] - u[1] * (9 + i * 8), ang, w * 0.86 + 2.4, n > 1 ? 2.6 : 5, i % 2 ? ch.accent : ch.metal);
    if (ch.held === 'dice' && kind === 'rest' && side < 0 && ha[1] > 415) dice(p, ha[0] + 2, ha[1] + 26);
    if (ch.held === 'dice' && kind === 'open' && side === (pose.lead || 1) && !pose.wide) dice(p, ha[0] + side * 18, ha[1] - 44);
  });
}

function band(p, x, y, ang, half, thick, color) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const P = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  p.blob(spline([P(-thick, -half), P(-thick, -half), P(thick, -half), P(thick, -half), P(thick * 1.5, 0), P(thick, half), P(thick, half), P(-thick, half), P(-thick, half), P(-thick * 0.5, 0)], true, 4), color, 2.6);
}

function dice(p, x, y) {
  const die = (cx, cy, r, rot, pips) => {
    const c = Math.cos(rot), s = Math.sin(rot), P = (u, v) => [cx + u * c - v * s, cy + u * s + v * c];
    const q = [P(-r, -r), P(r, -r), P(r, r), P(-r, r)].flatMap((k) => [k, k]);
    p.blob(spline(q, true, 5), '#FFF8E9', 3.2);
    pips.forEach(([u, v]) => p.dot(...P(u * r * 0.52, v * r * 0.52), 2.1, '#B5382A'));
  };
  die(x - 9, y - 1, 10, -0.25, [[-1, -1], [1, 1], [0, 0]]);
  die(x + 13, y + 5, 10, 0.4, [[-1, -1], [1, 1], [1, -1], [-1, 1]]);
}

function backProps(p, ch) {
  if (ch.back === 'bow') {
    const c = [[332, 262], [366, 330], [360, 400], [318, 470]];
    p.blob(tube(c, 6, 6), '#C2582E', 4);
    p.stroke([[332, 262], [326, 366], [318, 470]], 2.6, INK, 0.9);
    [[352, 296], [364, 366], [342, 440]].forEach(([x, y], i) => p.blob(ellipse(x, y, 7, 6), i === 1 ? ch.accent : ch.metal, 2.6));
  }
  if (ch.back === 'plough') { // carried upright behind the shoulder, blade at the top
    p.blob(tube([[326, 500], [338, 400], [350, 290], [352, 196]], 7.5, 7), '#A8623A', 4.4);
    p.blob(tube([[322, 262], [350, 254], [380, 250]], 6, 5), '#C2582E', 4);
    p.blob(spline([[338, 214], [338, 214], [366, 214], [366, 214], [372, 176], [398, 140], [410, 116], [410, 116], [368, 126], [342, 160]], true, 6), '#C9D2DC', 4.4);
    p.stroke([[352, 204], [360, 168], [392, 132]], 3, '#8492A3', 0.3);
    [226, 278].forEach((y) => p.blob(ellipse(351, y, 10, 5), ch.metal, 2.8));
  }
  if (ch.back === 'quiver') {
    const Q = (u, v) => [292 + u * 0.88 + v * 0.47, 330 - u * 0.47 * -1 * 0 + v * -0.88 + u * 0.47];
    for (const u of [-10, 0, 10]) {
      p.stroke([Q(u, 10), Q(u, 88)], 4, '#A8623A', 0.9);
      p.blob(spline([Q(u - 6, 74), Q(u, 70), Q(u + 6, 74), Q(u + 7, 92), Q(u, 100), Q(u - 7, 92)], true, 4), u ? '#FFF8E9' : ch.accent, 2.8);
    }
    p.blob(spline([Q(-19, 40), Q(-19, 40), Q(19, 40), Q(19, 40), Q(16, -90), Q(-16, -90)], true), '#A8623A', 4.4);
    p.blob(spline([Q(-21, 46), Q(-21, 46), Q(21, 46), Q(21, 46), Q(20, 30), Q(20, 30), Q(-20, 30), Q(-20, 30)], true, 5), ch.metal, 3);
  }
}

function backHair(p, ch) {
  if (!ch.locks) return;
  const L = ch.locks === 'flow'
    ? [[130, 170], [96, 230], [92, 310], [84, 392], [104, 436], [140, 420], [168, 330], [180, 220]]
    : ch.locks === 'curl'
      ? [[136, 190], [104, 214], [100, 262], [110, 296], [140, 300], [160, 260], [170, 210]]
      : [[136, 180], [108, 220], [106, 270], [100, 308], [126, 326], [152, 306], [164, 250], [170, 210]];
  const a = spline(L, true), b = mirror(a);
  p.blob([a, b], ch.hair, 5);
  const shine = ch.hairShine;
  if (shine) for (const m of [(q) => q, mirror]) {
    p.stroke(m([[112, 224], [108, 270], [ch.locks === 'flow' ? 100 : 116, ch.locks === 'flow' ? 372 : 300]]), 3, shine, 0.2);
  }
}

function body(p, ch) {
  const W = ch.build === 'slim' ? 52 : 60;
  // feet
  p.blob([ellipse(HX - 32, 520, 23, 12), ellipse(HX + 32, 520, 23, 12)], ch.skin, 4.6);
  // torso
  const torso = spline([[HX - 26, 292], [HX - W, 308], [HX - W - 7, 340], [HX - W + 4, 392], [HX - W + 6, 420], [HX + W - 6, 420], [HX + W - 4, 392], [HX + W + 7, 340], [HX + W, 308], [HX + 26, 292]], true);
  p.blob(torso, ch.torso || ch.skin, 5);
  p.within(torso, () => {
    if (ch.armor) {
      p.flat(spline([[HX - 70, 300], [HX - 20, 318], [HX, 324], [HX + 20, 318], [HX + 70, 300], [HX + 74, 430], [HX - 74, 430]], true), ch.armor);
      for (let y = 344; y < 420; y += 17) for (let x = -3; x <= 3; x++) {
        const cx = HX + x * 20 + (Math.round((y - 344) / 17) % 2 ? 10 : 0);
        p.stroke([[cx - 9, y], [cx, y + 9], [cx + 9, y]], 2.4, ch.armorLine, 0.6);
      }
      p.stroke([[HX - 70, 300], [HX - 20, 318], [HX, 324], [HX + 20, 318], [HX + 70, 300]], 5, ch.metal, 0.9);
    }
    if (ch.thread) p.stroke([[HX - 40, 298], [HX - 4, 352], [HX + 50, 408]], 3.4, '#FFFDF6', 0.9);
  });
  // lower garment
  const dh = spline([[HX - W + 2, 404], [HX - W + 2, 404], [HX, 412], [HX + W - 2, 404], [HX + W - 2, 404], [HX + W + 16, 452], [HX + W + 20, 500], [HX + W + 8, 514], [HX + 24, 512], [HX, 500], [HX - 24, 512], [HX - W - 8, 514], [HX - W - 20, 500], [HX - W - 16, 452]], true);
  p.blob(dh, ch.cloth, 5);
  p.within(dh, () => {
    p.stroke([[HX - W - 24, 498], [HX - 40, 503], [HX - 14, 496], [HX, 488], [HX + 14, 496], [HX + 40, 503], [HX + W + 24, 498]], 9, ch.border, 0.95);
    [[-46, 424, -58, 488], [-24, 426, -28, 490], [24, 426, 28, 490], [46, 424, 58, 488]].forEach(([a, b, c, d]) => p.stroke([[HX + a, b], [HX + (a + c) / 2 - 1, (b + d) / 2], [HX + c, d]], 2.6, ch.clothLine, 0.3));
  });
  // front pleat
  const pl = spline([[HX - 15, 414], [HX + 15, 414], [HX + 19, 468], [HX + 12, 504], [HX, 510], [HX - 12, 504], [HX - 19, 468]], true);
  p.blob(pl, ch.border, 3.6);
  p.stroke([[HX, 424], [HX + 1, 464], [HX, 500]], 2.6, INK, 0.3);
  // belt
  p.blob(spline([[HX - W, 400], [HX - W, 400], [HX, 409], [HX + W, 400], [HX + W, 400], [HX + W + 1, 414], [HX + W + 1, 414], [HX, 424], [HX - W - 1, 414], [HX - W - 1, 414]], true), ch.metal, 3.8);
  p.blob(ellipse(HX, 416, 11, 10), ch.accent, 3);
  // sash across the chest
  if (ch.sash) {
    const s = spline([[HX - W - 2, 306], [HX - W + 22, 296], [HX + 14, 356], [HX + W - 2, 396], [HX + W - 6, 414], [HX + W - 34, 408], [HX - 18, 362], [HX - W - 6, 328]], true);
    p.blob(s, ch.sash, 4);
    p.within(s, () => {
      p.stroke([[HX - W + 24, 298], [HX + 14, 358], [HX + W, 398]], 5, ch.sashEdge || ch.metal, 0.95);
    });
    const tail = spline([[HX - W - 4, 306], [HX - W + 18, 298], [HX - W + 12, 340], [HX - W + 4, 384], [HX - W - 18, 388], [HX - W - 12, 346]], true);
    if (ch.sashTail) { p.blob(tail, ch.sash, 4); }
  }
  // necklaces
  if (ch.beads) for (let i = 0; i <= 12; i++) {
    const t = (i / 12) * Math.PI, x = HX - Math.cos(t) * 34, y = 304 + Math.sin(t) * 46;
    p.blob(ellipse(x, y, 5, 5), ch.beads, 2.4);
  }
  if (ch.garland) for (let i = 0; i <= 14; i++) {
    const t = (i / 14) * Math.PI, x = HX - Math.cos(t) * 42, y = 304 + Math.sin(t) * 78;
    p.blob(ellipse(x, y, 7.4, 7), ['#FFFDF6', '#F2664F', '#F8B823'][i % 3], 2.6);
  }
  if (ch.necklace) {
    p.blob(spline([[HX - 36, 300], [HX - 36, 300], [HX - 22, 322], [HX, 332], [HX + 22, 322], [HX + 36, 300], [HX + 36, 300], [HX + 30, 296], [HX + 16, 308], [HX, 314], [HX - 16, 308], [HX - 30, 296]], true, 5), ch.metal, 3.4);
    p.blob(ellipse(HX, 335, 8, 9), ch.accent, 3);
    [[-20, 316], [20, 316]].forEach(([x, y]) => p.dot(HX + x, y, 3, ch.accent));
  }
}

const headShape = (ch) => spline(ch.face === 'sharp'
  ? [[HX, 298], [HX - 38, 286], [HX - 74, 254], [HX - 96, 214], [HX - 96, 172], [HX - 70, 136], [HX, 122], [HX + 70, 136], [HX + 96, 172], [HX + 96, 214], [HX + 74, 254], [HX + 38, 286]]
  : [[HX, 300], [HX - 46, 292], [HX - 84, 264], [HX - 101, 222], [HX - 98, 174], [HX - 70, 136], [HX, 122], [HX + 70, 136], [HX + 98, 174], [HX + 101, 222], [HX + 84, 264], [HX + 46, 292]], true);

// Turned, the far ear is hidden and the near one sits further in, with hair behind it.
function sideHair(p, ch, turn) {
  const X = (u) => HX - turn * u;
  p.blob(spline([[X(99), 176], [X(82), 178], [X(74), 204], [X(78), 236], [X(88), 262], [X(99), 250], [X(104), 214]], true), ch.hair, 3);
}

function ears(p, ch, sides = [-1, 1]) {
  for (const s of sides) {
    p.blob(ellipse(HX + s * 99, 222, 14, 18, s * 0.2), ch.skin, 4.6);
    p.stroke([[HX + s * 101, 212], [HX + s * 106, 221], [HX + s * 100, 230]], 2.6, INK, 0.3);
    if (ch.earrings === 'one' && s > 0) continue;
    p.blob(ellipse(HX + s * 103, 247, 8.5, 9), ch.metal, 3.2);
    p.dot(HX + s * 103, 247, 3.2, ch.accent);
    if (ch.earDrop) p.blob(spline([[HX + s * 103, 256], [HX + s * 103 - 8, 270], [HX + s * 103, 277], [HX + s * 103 + 8, 270]], true, 4), ch.metal, 3);
  }
}

function eyes(p, ch, pose) {
  const y = 214, e = { ...ch.eye }, big = pose.wide || 1, droop = pose.lid && !(e.lid > pose.lid);
  const w = e.w || 22, up = (e.up || 15) * big, dn = (e.dn || 10) * big, r = (e.r || 10.5) * (pose.wide ? 0.8 : 1);
  if (pose.lid) e.lid = Math.max(e.lid || 0, pose.lid);
  if (pose.wide) e.lid = 0;
  const happy = pose.eyes === 'happy';
  if (!happy) p.group('class="eyes-open"', () => {
    for (const s of [-1, 1]) {
      const cx = HX + s * 43, P = (u, v) => [cx + s * u, y + v];
      const sh = spline([P(-w, 3), P(-w, 3), P(-w * 0.4, -up * 0.86), P(w * 0.35, -up), P(w, -2), P(w, -2), P(w * 0.4, dn), P(-w * 0.4, dn * 0.96)], true, 4);
      p.blob(sh, '#FFFDF6', 1.6);
      p.within(sh, () => {
        const gx = cx + pose.gaze[0], gy = y - (up - dn) / 2 + 1 + pose.gaze[1];
        p.dot(gx, gy, r, e.iris || INK);
        if (e.iris) p.dot(gx, gy, r * 0.55, INK);
        p.dot(gx - 3.4, gy - 4, r * 0.3, '#FFFDF6');
        p.dot(gx + 3, gy + 3.4, r * 0.15, '#FFFDF6');
        if (droop) p.flat([P(-w - 6, -up - 12), P(w + 8, -up - 12), P(w + 8, -up + e.lid + 6), P(-w - 6, -up + e.lid - 4)], ch.skin);
        else if (e.lid) p.flat([P(-w - 6, -up - 12), P(w + 8, -up - 12), P(w + 8, -up + e.lid - 2), P(-w - 6, -up + e.lid + 3)], ch.skin);
      });
      const l = e.lid ? -up + e.lid + 1 : 0;
      p.stroke(droop ? [P(-w + 1, l - 5), P(0, l), P(w + 5, l + 8)] : e.lid ? [P(-w - 1, l + 3), P(0, l), P(w + 9, l - 6)] : [P(-w - 1, 3), P(-w * 0.4, -up * 0.9), P(w * 0.35, -up - 1), P(w, -4), P(w + (e.wing || 7), -9)], 6.4, INK, 0.3);
      if (e.lash) [[0.55, -0.96], [0.95, -0.5]].forEach(([a, b]) => p.stroke([P(w * a, up * b), P(w * a + 5, up * b - 5), P(w * a + 11, up * b - 8)], 3.4, INK, 0.3));
    }
  });
  p.group(`class="eyes-shut"${happy ? '' : ' style="display:none"'}`, () => {
    for (const s of [-1, 1]) {
      const cx = HX + s * 43, k = happy ? -1 : 1;
      p.stroke([[cx - 20, y + (happy ? 6 : 0)], [cx, y + (happy ? -10 : 9)], [cx + 20, y + (happy ? 6 : 0)]], 6.4, INK, 0.35);
      if (e.lash && k > 0) p.stroke([[cx + s * 19, y + 1], [cx + s * 28, y - 3]], 3.4, INK, 0.5);
    }
  });
}

function brows(p, ch, pose) {
  const k = pose.brow, sad = pose.worry || 0, w = ch.browW || 7, base = 184 + (ch.browY || 0);
  for (const s of [-1, 1]) {
    const lift = (s > 0 ? -(pose.uneven || 0) : 0) + (ch.arch && s > 0 ? -ch.arch : 0) + (k < 0 ? k : 0);
    const inn = k > 0 ? k : 0, cx = HX + s * 43;
    p.stroke([[cx - s * 25, base + 4 + inn + lift - sad], [cx - s * 4, base - 5 + inn * 0.35 + lift + sad * 0.2], [cx + s * 25, base + 3 - inn * 0.4 + lift + sad * 0.7]], w, ch.brow || ch.hair, 0.3);
  }
}

function beard(p, ch) {
  const c = ch.beardColor || ch.hair;
  const line = ch.beardLine;
  if (ch.beard === 'long' || ch.beard === 'full') {
    const L = ch.beard === 'long' ? 412 : 366;
    const b = spline([[HX - 100, 196], [HX - 100, 196], [HX - 89, 232], [HX - 70, 257], [HX - 46, 262], [HX - 24, 252], [HX, 254], [HX + 24, 252], [HX + 46, 262], [HX + 70, 257], [HX + 89, 232], [HX + 100, 196], [HX + 100, 196], [HX + 100, 250], [HX + 78, 296], [HX + 42, L - 46], [HX + 18, L - 12], [HX, L], [HX - 18, L - 12], [HX - 42, L - 46], [HX - 78, 296], [HX - 100, 250]], true);
    p.blob(b, c, 5);
    p.within(b, () => {
      [[-80, 262, -44, L - 58], [-46, 284, -20, L - 32], [46, 284, 20, L - 32], [80, 262, 44, L - 58], [0, 300, 0, L - 20]].forEach(([x1, y1, x2, y2]) => p.stroke([[HX + x1, y1], [HX + (x1 + x2) / 2 + Math.sign(x1) * 6, (y1 + y2) / 2], [HX + x2, y2]], 3, line, 0.2));
    });
  } else if (ch.beard === 'point') {
    const b = spline([[HX - 30, 280], [HX - 10, 276], [HX + 10, 276], [HX + 30, 280], [HX + 22, 304], [HX + 9, 330], [HX + 2, 346], [HX - 8, 328], [HX - 22, 304]], true, 5);
    p.blob(b, c, 4);
    p.stroke([[HX - 4, 292], [HX, 314], [HX + 1, 332]], 2.6, line, 0.2);
  }
}

function mouths(p, ch, pose) {
  const y = ch.beard === 'long' || ch.beard === 'full' ? 268 : 264;
  const rest = { smile: [[-20, -4], [0, 6], [20, -4]], flat: [[-12, 1], [0, 2], [13, 0]], frown: [[-17, 6], [0, -3], [17, 6]], smirk: [[-16, 3], [3, 6], [22, -7]], sad: [[-15, 7], [0, -2], [15, 7]], wobble: [[-19, 3], [-10, -3], [0, 3], [10, -3], [19, 3]] }[pose.mouth];
  const open = (w, h, tongue) => {
    const m = spline([[HX - w, y - h * 0.35], [HX - w * 0.4, y - h * 0.55], [HX + w * 0.4, y - h * 0.55], [HX + w, y - h * 0.35], [HX + w * 0.62, y + h * 0.6], [HX, y + h], [HX - w * 0.62, y + h * 0.6]], true, 4);
    p.blob(m, '#7A1F2B', 3.4);
    p.within(m, () => {
      if (h > 9) p.flat(ellipse(HX, y - h * 0.6, w * 0.8, h * 0.34), '#FFFDF6');
      if (tongue) p.flat(ellipse(HX, y + h, w * 0.58, h * 0.55), '#F28F8F');
    });
  };
  const grit = () => { // clenched teeth
    const m = spline([[HX - 22, y - 3], [HX - 14, y - 9], [HX, y - 7], [HX + 14, y - 9], [HX + 22, y - 3], [HX + 19, y + 8], [HX, y + 6], [HX - 19, y + 8]], true, 4);
    p.blob(m, '#FFFDF6', 3.4);
    p.within(m, () => {
      p.stroke([[HX - 24, y], [HX, y - 1], [HX + 24, y]], 2.4, INK, 0.8);
      [-11, 0, 11].forEach((x) => p.stroke([[HX + x, y - 10], [HX + x, y], [HX + x, y + 9]], 2, INK, 0.8));
    });
  };
  p.group('class="m m0"', () => (rest ? p.stroke(rest.map(([a, b]) => [HX + a, y + b]), 5, INK, 0.35) : pose.mouth === 'grit' ? grit() : open(23, 17, true)));
  p.group('class="m m1" style="display:none"', () => open(11, 6, false));
  p.group('class="m m2" style="display:none"', () => open(16, 12, true));
  p.group('class="m m3" style="display:none"', () => open(21, 18, true));
}

function moustache(p, ch) {
  const c = ch.beardColor || ch.hair, y = 248;
  if (ch.moustache === 'bushy') {
    const h = spline([[HX, y - 5], [HX - 16, y - 7], [HX - 38, y + 2], [HX - 50, y + 16], [HX - 34, y + 15], [HX - 12, y + 9], [HX, y + 5]], true, 5);
    p.blob([h, mirror(h)], c, 3.6);
    p.stroke([[HX, y - 3], [HX, y + 4]], 2.4, INK, 0.5);
  } else if (ch.moustache === 'curl') {
    for (const m of [(q) => q, mirror]) p.stroke(m([[HX - 2, y], [HX - 16, y - 2], [HX - 32, y + 6], [HX - 46, y + 1], [HX - 47, y - 10], [HX - 38, y - 9]]), 7, c, 0.28);
  } else if (ch.moustache === 'thin') {
    for (const m of [(q) => q, mirror]) p.stroke(m([[HX - 2, y - 1], [HX - 16, y - 2], [HX - 30, y + 5], [HX - 38, y + 1]]), 6.4, c, 0.25);
  }
}

function hairFront(p, ch) {
  if (ch.crown === 'topknot') {
    const cap = spline([[HX - 99, 206], [HX - 99, 206], [HX - 101, 160], [HX - 74, 124], [HX - 30, 106], [HX, 102], [HX + 30, 106], [HX + 74, 124], [HX + 101, 160], [HX + 99, 206], [HX + 99, 206], [HX + 82, 172], [HX + 44, 150], [HX, 142], [HX - 44, 150], [HX - 82, 172]], true);
    p.blob(cap, ch.hair, 5);
    p.within(cap, () => [[-80, 168, -40, 112], [-48, 154, -20, 108], [0, 146, 0, 100], [48, 154, 20, 108], [80, 168, 40, 112]].forEach(([a, b, c, d]) => p.stroke([[HX + a, b], [HX + (a + c) / 2 - Math.sign(a) * -5, (b + d) / 2 - 4], [HX + c, d]], 3, ch.hairShine, 0.2)));
    p.blob(ellipse(HX, 76, 33, 29), ch.hair, 5);
    p.stroke([[HX - 20, 84], [HX - 8, 62], [HX + 12, 58]], 3, ch.hairShine, 0.2);
    p.stroke([[HX - 10, 92], [HX + 6, 76], [HX + 22, 74]], 3, ch.hairShine, 0.2);
    for (let i = -3; i <= 3; i++) p.blob(ellipse(HX + i * 9.4, 104 - Math.abs(i) * -0.8, 5.6, 5.6), '#A8623A', 2.5);
    return;
  }
  // hairline under a crown
  const cap = spline([[HX - 99, 214], [HX - 99, 214], [HX - 102, 168], [HX - 78, 130], [HX, 112], [HX + 78, 130], [HX + 102, 168], [HX + 99, 214], [HX + 99, 214], [HX + 84, 182], [HX + 52, 164], ...(ch.parting ? [[HX + 14, 152], [HX, 142], [HX, 142], [HX - 14, 152]] : [[HX, 158]]), [HX - 52, 164], [HX - 84, 182]], true);
  p.blob(cap, ch.hair, 4.6);
}

function crown(p, ch) {
  const m = ch.crownMetal || ch.metal, a = ch.accent;
  const bandShape = (y0, h, w = 98) => spline([[HX - w, y0 + 12], [HX - w, y0 + 12], [HX - 56, y0 - 4], [HX, y0 - 10], [HX + 56, y0 - 4], [HX + w, y0 + 12], [HX + w, y0 + 12], [HX + w - 3, y0 + 12 + h], [HX + w - 3, y0 + 12 + h], [HX + 54, y0 + h - 5], [HX, y0 + h - 11], [HX - 54, y0 + h - 5], [HX - w + 3, y0 + 12 + h], [HX - w + 3, y0 + 12 + h]], true);
  const gems = (y0, h) => [[-72, 7], [-37, -1], [37, -1], [72, 7]].forEach(([x, dy], i) => p.dot(HX + x, y0 + dy + h / 2 - 3, 4.6, i % 3 ? '#FFFDF6' : a));
  if (ch.crown === 'tall') {
    const c = spline([[HX - 88, 150], [HX - 88, 150], [HX - 92, 118], [HX - 66, 112], [HX - 62, 84], [HX - 40, 76], [HX - 30, 48], [HX - 12, 34], [HX, 12], [HX + 12, 34], [HX + 30, 48], [HX + 40, 76], [HX + 62, 84], [HX + 66, 112], [HX + 92, 118], [HX + 88, 150], [HX + 88, 150], [HX, 132]], true);
    p.blob(c, m, 5);
    p.within(c, () => {
      p.stroke([[HX - 70, 112], [HX, 96], [HX + 70, 112]], 4, ch.crownLine, 0.7);
      p.stroke([[HX - 44, 76], [HX, 64], [HX + 44, 76]], 4, ch.crownLine, 0.7);
    });
    p.blob(spline([[HX, 74], [HX - 17, 98], [HX, 126], [HX + 17, 98]], true, 5), a, 3.4);
    p.dot(HX - 4, 94, 4, '#FFFDF6');
    p.blob(ellipse(HX, 50, 8, 9), '#FFFDF6', 3);
    [-52, 52].forEach((x) => p.blob(ellipse(HX + x, 112, 8, 9), a, 3));
    const b = bandShape(142, 20); p.blob(b, m, 4.6); gems(142, 20);
  } else if (ch.crown === 'round') {
    const c = spline([[HX - 86, 152], [HX - 86, 152], [HX - 84, 108], [HX - 48, 72], [HX, 60], [HX + 48, 72], [HX + 84, 108], [HX + 86, 152], [HX + 86, 152], [HX, 132]], true);
    p.blob(c, m, 5);
    p.within(c, () => [-46, -16, 16, 46].forEach((x) => p.stroke([[HX + x * 1.6, 150], [HX + x * 1.3, 104], [HX + x * 0.5, 62]], 4, ch.crownLine, 0.6)));
    p.blob(ellipse(HX, 52, 12, 12), a, 4);
    p.blob(ellipse(HX, 34, 6, 8), m, 3);
    p.blob(spline([[HX, 88], [HX - 14, 106], [HX, 126], [HX + 14, 106]], true, 5), a, 3.4);
    const b = bandShape(142, 20); p.blob(b, m, 4.6); gems(142, 20);
  } else if (ch.crown === 'feather') {
    feather(p, HX + 34, 128, 0.42);
    const c = spline([[HX - 84, 152], [HX - 84, 152], [HX - 80, 118], [HX - 54, 126], [HX - 40, 96], [HX - 18, 116], [HX, 78], [HX + 18, 116], [HX + 40, 96], [HX + 54, 126], [HX + 80, 118], [HX + 84, 152], [HX + 84, 152], [HX, 134]], true);
    p.blob(c, m, 5);
    p.blob(spline([[HX, 98], [HX - 11, 114], [HX, 130], [HX + 11, 114]], true, 5), a, 3.2);
    [-42, 42].forEach((x) => p.dot(HX + x, 120, 4.6, '#FFFDF6'));
    const b = bandShape(142, 20); p.blob(b, m, 4.6); gems(142, 20);
  } else if (ch.crown === 'turban') {
    const t = spline([[HX - 104, 164], [HX - 112, 126], [HX - 84, 84], [HX - 30, 64], [HX + 34, 66], [HX + 88, 88], [HX + 112, 128], [HX + 104, 164], [HX + 56, 148], [HX, 142], [HX - 56, 148]], true);
    p.blob(t, ch.turban, 5);
    p.within(t, () => {
      [[[-108, 150], [-40, 104], [60, 66]], [[-70, 154], [0, 116], [96, 84]], [[-20, 146], [50, 122], [116, 116]], [[-112, 118], [-60, 84], [0, 62]]].forEach((l, i) => p.stroke(l.map(([x, y]) => [HX + x, y]), 4.4, i % 2 ? ch.turbanEdge : INK, 0.35));
    });
    p.stroke([[HX, 104], [HX - 4, 66], [HX + 12, 34]], 5, INK, 0.5);
    p.blob(spline([[HX - 6, 80], [HX - 16, 48], [HX + 2, 18], [HX + 30, 10], [HX + 26, 40], [HX + 8, 76]], true, 5), ch.plume, 3.8);
    p.stroke([[HX, 76], [HX + 6, 46], [HX + 24, 20]], 2.6, INK, 0.2);
    p.blob(ellipse(HX, 112, 18, 19), m, 4);
    p.blob(ellipse(HX, 112, 9, 10), a, 3);
    p.dot(HX - 3, 108, 2.6, '#FFFDF6');
  } else if (ch.crown === 'band') {
    // a boy's curls and headband
    const curls = [[-78, 132, 26], [-50, 104, 30], [-14, 90, 32], [26, 92, 32], [60, 110, 28], [84, 138, 24]].map(([x, y, r]) => ellipse(HX + x, y, r, r * 0.94));
    p.blob(curls, ch.hair, 5);
    p.flat(spline([[HX - 84, 160], [HX - 60, 116], [HX, 100], [HX + 60, 116], [HX + 84, 160], [HX, 144]], true), ch.hair);
    [[-56, 100], [-10, 84], [36, 90], [70, 120]].forEach(([x, y]) => p.stroke([[HX + x - 9, y + 6], [HX + x, y - 5], [HX + x + 11, y + 1]], 3, ch.hairShine, 0.3));
    const b = bandShape(146, 15); p.blob(b, m, 4.2);
    p.blob(spline([[HX, 116], [HX - 15, 138], [HX, 156], [HX + 15, 138]], true, 5), a, 3.6);
    p.dot(HX - 4, 134, 3.4, '#FFFDF6');
  } else if (ch.crown === 'bun') { // hair tied up, with a string of jasmine
    p.blob(ellipse(HX, 88, 47, 38), ch.hair, 5);
    [[-26, 92, -14, 62, 14, 58], [-20, 108, 2, 82, 32, 80]].forEach(([a, b, c, d, e, g]) => p.stroke([[HX + a, b], [HX + c, d], [HX + e, g]], 3, ch.hairShine, 0.2));
    for (let i = -4; i <= 4; i++) {
      const x = HX + i * 13, y = 122 - Math.cos(i * 0.36) * 8 + Math.abs(i) * 1.2;
      p.blob([0, 1, 2, 3, 4].map((k) => ellipse(x + Math.cos(k * 1.257 + i) * 5, y + Math.sin(k * 1.257 + i) * 5, 4.6, 4.6)), '#FFFDF6', 2.2);
      p.dot(x, y, 2.4, '#F8D774');
    }
    p.stroke([[HX, 138], [HX, 158]], 4, m, 0.9);
    p.blob(ellipse(HX, 164, 8, 9), m, 3);
    p.dot(HX, 164, 3.8, a);
  } else if (ch.crown === 'tikka') {
    p.stroke([[HX - 74, 142], [HX - 34, 140], [HX, 150], [HX + 34, 140], [HX + 74, 142]], 6, m, 0.8);
    for (let i = -6; i <= 6; i++) p.dot(HX + i * 11.5, 142 - Math.cos(i * 0.5) * 0 + (Math.abs(i) < 2 ? 5 - Math.abs(i) * 3 : 0), 3, '#FFFDF6');
    p.stroke([[HX, 112], [HX, 150]], 4.4, m, 0.9);
    p.blob(ellipse(HX, 160, 10, 11), m, 3.2);
    p.dot(HX, 160, 4.6, a);
    [[-90, 158], [-80, 138], [-64, 122]].forEach(([x, y], i) => p.blob([0, 1, 2, 3, 4].map((k) => ellipse(HX + x + Math.cos(k * 1.257) * 6, y + Math.sin(k * 1.257) * 6, 5, 5)), i % 2 ? '#F8B823' : '#FFFDF6', 2.4));
    [[-90, 158], [-80, 138], [-64, 122]].forEach(([x, y]) => p.dot(HX + x, y, 3.4, '#F2664F'));
  }
}

function feather(p, x, y, rot) {
  const c = Math.cos(rot), s = Math.sin(rot), P = (u, v) => [x + u * c + v * s, y + u * s - v * c];
  p.stroke([P(0, 0), P(1, 40), P(0, 84)], 5, '#5B9A3F', 0.8);
  p.blob(spline([P(0, 24), P(-22, 54), P(-27, 84), P(-12, 112), P(0, 120), P(12, 112), P(27, 84), P(22, 54)], true, 5), '#5B9A3F', 4.4);
  for (const k of [-1, 1]) for (const v of [48, 62, 76]) p.stroke([P(k * 6, v - 6), P(k * 14, v), P(k * 23, v + 8)], 2.6, '#2F6B2B', 0.3);
  p.blob(ellipse(...P(0, 88), 15, 18, rot), '#F8B823', 2.6);
  p.blob(ellipse(...P(0, 87), 10, 13, rot), '#12908C', 2.2);
  p.blob(ellipse(...P(0, 84), 6, 7, rot), '#243B6B', 1.4);
}

function mark(p, ch) {
  if (ch.mark === 'bindi') p.blob(ellipse(HX, 184, 6.4, 7), '#D13A2C', 1.6);
  if (ch.mark === 'tilak') p.stroke([[HX, 160], [HX, 174], [HX, 188]], 7, '#D13A2C', 0.5);
  if (ch.mark === 'u') { p.stroke([[HX - 8, 164], [HX - 6, 184], [HX, 190], [HX + 6, 184], [HX + 8, 164]], 4, '#FFF3C9', 0.8); p.stroke([[HX, 168], [HX, 183]], 3.6, '#D13A2C', 0.6); }
  if (ch.mark === 'ash') [162, 171, 180].forEach((y) => p.stroke([[HX - 20, y + 1], [HX, y - 1], [HX + 20, y + 1]], 4, '#FFFDF6', 0.5));
}

// turn: -1 faces screen left, 0 faces the viewer, 1 faces screen right.
export function draw(ch, poseName = 'neutral', { bare = false, turn = 0 } = {}) {
  const pose = aim(POSES[poseName], turn);
  const p = new Pen(hash(ch.id + poseName + (turn || '')));
  const tilt = pose.tilt || 0, drop = pose.drop || 0;
  const face = around(turn, 33, 108), top = around(turn, 25, 114), chest = around(turn, 11, 76);
  const headAt = `translate(${turn * 8} ${drop}) `;
  const move = turn || drop ? headAt : '';
  // A turned beard falls over the shoulder, unless a hand is up at the face.
  const beardOver = turn && ch.beard && !['chin', 'cup'].includes((turn < 0 ? pose.L : pose.R)[2]) && !pose.wide;
  const arms = () => [-1, 1].forEach((side) => arm(p, ch, pose, side));
  p.group(`class="who" transform="translate(0 ${pose.hop || 0}) rotate(${pose.lean || 0} ${HX} 520)"`, () => {
    p.group('class="breath"', () => {
      backProps(p, ch);
      p.group(`transform="${turn ? `translate(${turn * -5} ${drop}) ` : move}rotate(${tilt} ${HX} 290)"`, () => backHair(p, ch));
      p.bend(chest, () => body(p, ch));
      if (beardOver) arms();
      p.group(`class="head" transform="${move}rotate(${tilt} ${HX} 290)"`, () => {
        if (!turn) ears(p, ch);
        p.bend(face, () => {
          p.blob(headShape(ch), ch.skin, 5.2);
          [-1, 1].forEach((s) => p.flat(ellipse(HX + s * 66, 241, 13, 8), pose.flush ? '#E0452F' : ch.blush || '#F28F6B', 'opacity=".55"'));
          beard(p, ch);
        });
        p.bend(top, () => hairFront(p, ch));
        if (turn) {
          sideHair(p, ch, turn);
          p.group(`transform="translate(${turn * 17} 0)"`, () => ears(p, ch, [-turn]));
        }
        p.bend(face, () => {
          mark(p, ch);
          eyes(p, ch, pose);
          brows(p, ch, pose);
          p.stroke(turn ? [[HX + turn * 2, 222], [HX + turn * 13, 239], [HX, 242]] : [[HX - 3, 226], [HX - 9, 238], [HX + 1, 241]], 3.8, INK, 0.35);
          if (ch.nosering) p.blob(ellipse(HX - 11, 243, 4.6, 5), ch.metal, 2);
          mouths(p, ch, pose);
          moustache(p, ch);
        });
        p.bend(top, () => crown(p, ch));
      });
      if (!beardOver) arms();
    });
  });
  const g = p.toString();
  return bare ? g : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -20 ${VIEW[0]} ${VIEW[1]}" role="img" aria-label="${ch.name}, ${poseName}">${g}</svg>`;
}
