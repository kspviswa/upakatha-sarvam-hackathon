// river.js: the steps by the river, early in the morning. Same floor line as the hall.
import { Pen, spline, ellipse, tube, INK } from '../ink.js';

const box = (x0, y0, x1, y1) => spline([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap((q) => [q, q]), true, 14);
function boat(p, x, y, s, c) {
  p.stroke([[x, y - 6 * s], [x, y - 86 * s]], 5 * s, INK, 0.9);
  p.blob(spline([[x + 5 * s, y - 84 * s], [x + 5 * s, y - 84 * s], [x + 50 * s, y - 46 * s], [x + 40 * s, y - 14 * s], [x + 40 * s, y - 14 * s], [x + 5 * s, y - 16 * s], [x + 5 * s, y - 16 * s]], true, 7), c, 3);
  p.blob(spline([[x - 60 * s, y - 16 * s], [x - 60 * s, y - 16 * s], [x, y - 6 * s], [x + 60 * s, y - 18 * s], [x + 60 * s, y - 18 * s], [x + 40 * s, y + 9 * s], [x - 38 * s, y + 9 * s]], true, 7), '#8E4A2B', 3.4);
}

function paint(seed) {
  const p = new Pen(seed, { wobble: 1.3, line: 5 });
  p.layer(0.5);
  p.raw('<defs><linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FC4E8"/><stop offset=".7" stop-color="#FDE7CF"/></linearGradient></defs><rect x="-10" y="-10" width="1020" height="640" fill="url(#dawn)"/>');
  p.flat(ellipse(690, 196, 42, 42), '#FFD773');
  for (const [x, y, s] of [[250, 100, 1], [520, 150, 0.7]]) p.raw('<g opacity=".85">').flat(ellipse(x, y, 66 * s, 15 * s), '#FFFDF6').flat(ellipse(x - 18 * s, y - 13 * s, 30 * s, 17 * s), '#FFFDF6').flat(ellipse(x + 22 * s, y - 10 * s, 24 * s, 14 * s), '#FFFDF6').raw('</g>');
  p.flat(spline([[-40, 330], [120, 270], [300, 306], [480, 262], [700, 304], [880, 268], [1060, 306], [1060, 380], [-40, 380]], true), '#8CC0B0');
  p.layer(0.36);
  // a temple on the far bank
  for (const [x, w, h] of [[236, 70, 104], [300, 50, 72], [176, 50, 72]]) {
    p.blob(spline([[x - w / 2, 352], [x - w / 2, 352], [x - w * 0.42, 352 - h * 0.5], [x - w * 0.18, 352 - h * 0.9], [x, 352 - h * 1.12], [x + w * 0.18, 352 - h * 0.9], [x + w * 0.42, 352 - h * 0.5], [x + w / 2, 352], [x + w / 2, 352]], true, 7), '#F3C9A2', 3);
    for (const k of [0.3, 0.55, 0.78]) p.stroke([[x - w * (0.5 - k * 0.34), 352 - h * k], [x + w * (0.5 - k * 0.34), 352 - h * k]], 3, '#D98F5F', 0.8);
    p.stroke([[x, 352 - h * 1.1], [x, 352 - h * 1.1 - 20]], 3, INK, 0.7); p.flat([[x, 332 - h * 1.1], [x + 16, 337 - h * 1.1], [x, 343 - h * 1.1]], '#C8202F');
  }
  p.flat(spline([[-40, 372], [-40, 350], [200, 342], [500, 352], [800, 344], [1040, 352], [1040, 372]], true), '#5BA35F');
  p.raw('<rect x="-10" y="362" width="1020" height="170" fill="#4FA9C4"/>');
  for (let i = 0; i < 52; i++) { const x = p.r() * 1000, y = 372 + p.r() * 110, w = 10 + (y - 360) * 0.2; p.stroke([[x - w, y], [x, y - 3], [x + w, y]], 3.2, i % 3 ? '#9ADAE6' : '#2E84A4', 0.3); }
  boat(p, 700, 410, 0.8, '#F2664F');
  p.layer(0.2);
  boat(p, 400, 456, 1.15, '#F8B823');
  for (const [x, y, s] of [[150, 470, 1], [560, 484, 0.9], [830, 466, 1.1], [905, 486, 0.8]]) {
    p.blob(ellipse(x, y + 8 * s, 34 * s, 9 * s), '#3F8F5B', 3);
    for (const k of [-2, 2, -1, 1, 0]) p.blob(spline([[x + k * 4 * s, y + 5 * s], [x + (k * 9 - 6) * s, y - 8 * s], [x + k * 11 * s, y - (24 - Math.abs(k) * 5) * s], [x + (k * 9 + 6) * s, y - 8 * s]], true, 4), '#EC7FA6', 2.4);
  }
  // the ghat
  p.layer(0);
  p.blob(box(-20, 500, 1020, 524), '#E8C79A', 5);
  p.blob(box(-20, 522, 1020, 650), '#D9AE78', 5);
  p.stroke([[-10, 572], [500, 570], [1010, 572]], 4, '#B98A55', 0.95);
  for (let r = 0; r < 2; r++) for (let x = 40 + r * 60; x < 1000; x += 124) p.stroke([[x, 526 + r * 48], [x - (500 - x) * 0.03, 568 + r * 48]], 3.4, '#B98A55', 0.9);
  for (const x of [22, 978]) { // stone posts with lamps
    p.blob(box(x - 24, 430, x + 24, 540), '#E8C79A', 5); p.blob(box(x - 31, 418, x + 31, 434), '#F2B01E', 4);
    p.blob(spline([[x - 21, 404], [x + 21, 404], [x + 12, 418], [x - 12, 418]], true, 5), '#B4692C', 3.4); p.blob(spline([[x, 368], [x + 9, 390], [x + 5, 403], [x - 5, 403], [x - 9, 390]], true, 4), '#F6A800', 2.6);
  }
  // a banyan branch reaching over
  p.blob(tube([[-40, 60], [90, 44], [230, 62], [330, 46]], 20, 7), '#8E5A34', 5);
  for (const [x, l] of [[70, 170], [122, 120], [190, 90]]) p.stroke([[x, 56], [x + 5, 56 + l * 0.5], [x - 2, 56 + l]], 6, '#8E5A34', 0.4);
  p.blob([[-10, 30, 84], [80, -4, 74], [168, 14, 66], [256, 4, 60], [330, 34, 42]].map(([x, y, r]) => ellipse(x, y, r, r * 0.72)), '#3F8F5B', 5);
  p.raw('<g opacity=".5">'); for (const [x, y] of [[20, 30], [90, 10], [150, 34], [230, 8], [300, 30]]) p.stroke([[x - 16, y + 6], [x, y - 7], [x + 18, y + 3]], 4, '#8CC98A', 0.2); p.raw('</g>');
  return p;
}
export const river = { layers: () => paint(19).sheets('place') };
