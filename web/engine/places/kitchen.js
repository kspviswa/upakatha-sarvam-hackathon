// kitchen.js: the palace kitchen, all brass and firelight. Same floor line as the hall.
import { Pen, spline, ellipse, tube, INK } from '../ink.js';

const box = (x0, y0, x1, y1) => spline([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap((q) => [q, q]), true, 14);
const pot = (p, x, y, s, c = '#E0A028') => {
  p.blob(spline([[x - 20 * s, y - 34 * s], [x + 20 * s, y - 34 * s], [x + 17 * s, y - 27 * s], [x + 32 * s, y - 10 * s], [x + 20 * s, y + 5 * s], [x - 20 * s, y + 5 * s], [x - 32 * s, y - 10 * s], [x - 17 * s, y - 27 * s]], true, 5), c, 3.4);
  p.stroke([[x - 19 * s, y - 14 * s], [x - 14 * s, y - 4 * s], [x - 5 * s, y]], 3.4, '#FFF1D2', 0.2);
};

function paint(seed) {
  const p = new Pen(seed, { wobble: 1.3, line: 5 });
  p.layer(0.3);
  p.raw('<rect x="-10" y="-10" width="1020" height="640" fill="#D9925B"/>');
  for (let r = 0; r < 9; r++) for (let c = 0; c < 15; c++) if ((r * 7 + c * 5) % 4) p.stroke([[c * 74 + (r % 2) * 37 - 20, 60 + r * 52], [c * 74 + (r % 2) * 37 + 26, 60 + r * 52]], 4, '#C47B45', 0.5);
  // a window on the evening
  p.blob(spline([[420, 300], [420, 300], [420, 170], [440, 122], [500, 88], [560, 122], [580, 170], [580, 300], [580, 300]], true, 8), '#8E4A2B', 5);
  p.blob(spline([[436, 288], [436, 288], [436, 176], [454, 136], [500, 108], [546, 136], [564, 176], [564, 288], [564, 288]], true, 8), '#8FD0CF', 3);
  p.flat(ellipse(528, 170, 17, 17), '#FFE08A'); p.flat(spline([[438, 288], [438, 262], [480, 240], [520, 258], [562, 236], [562, 288]], true, 8), '#5BA35F');
  for (const x of [468, 500, 532]) p.stroke([[x, 112], [x, 288]], 5, INK, 0.9);
  p.layer(0.16);
  // shelves of brass
  for (const [x0, x1, y] of [[128, 372, 196], [628, 872, 196], [128, 372, 322], [628, 872, 322]]) {
    for (let x = x0 + 40, i = 0; x < x1 - 20; x += 56, i++) pot(p, x, y - 7, 0.8 + (((x * 7) % 5) / 14), ['#E0A028', '#C9682F', '#E0A028', '#B9C2CC'][(i + (y > 200)) % 4]);
    p.blob(box(x0, y, x1, y + 13), '#8E4A2B', 4);
  }
  p.layer(0.06);
  // ladles and garlands of chillies from the beam
  for (const [x, len, k] of [[196, 60, 0], [252, 84, 1], [306, 54, 2], [694, 54, 2], [748, 84, 1], [804, 60, 0]]) {
    p.stroke([[x, 34], [x, 40 + len * 0.5]], 4, INK, 0.9);
    if (k === 1) for (let i = 0; i < 7; i++) p.blob(spline([[x, 40 + i * 12], [x + (i % 2 ? 15 : -15), 47 + i * 12], [x + (i % 2 ? 11 : -11), 56 + i * 12]], true, 5), i % 3 ? '#C8202F' : '#3F8F5B', 2.6);
    else { p.blob(tube([[x, 36], [x, 40 + len]], 4), '#8E4A2B', 3); p.blob(ellipse(x, 48 + len, 17, 13), k ? '#E0A028' : '#B9C2CC', 3.4); }
  }
  p.blob(box(-20, -20, 1020, 36), '#8E4A2B', 5);
  for (let x = 12; x < 1000; x += 58) p.dot(x, 14, 6, '#E0A028');
  // floor
  p.layer(0);
  p.blob(box(-20, 516, 1020, 650), '#B9683F', 5);
  for (let i = -6; i < 7; i++) p.stroke([[500 + i * 92, 520], [500 + i * 118, 570], [500 + i * 146, 630]], 3.4, '#98502C', 0.9);
  p.stroke([[-10, 566], [500, 564], [1010, 566]], 3.4, '#98502C', 0.95);
  // a clay hearth on one side, sacks and a big jar on the other
  p.blob(spline([[-30, 540], [-30, 540], [-30, 404], [-30, 404], [70, 398], [112, 412], [120, 540], [120, 540]], true, 10), '#A8502E', 5);
  p.blob(spline([[8, 536], [8, 536], [10, 478], [44, 452], [80, 478], [84, 536], [84, 536]], true, 7), '#3A1810', 4);
  p.blob(spline([[22, 536], [18, 508], [32, 486], [40, 500], [50, 466], [60, 498], [70, 490], [72, 512], [68, 536]], true, 5), '#F2664F', 2.6); p.flat(spline([[34, 536], [34, 516], [48, 492], [58, 516], [58, 536]], true, 5), '#F8B823');
  p.blob(spline([[-14, 398], [4, 336], [-2, 322], [92, 322], [88, 336], [106, 398]], true, 8), '#B9C2CC', 5); p.stroke([[8, 380], [14, 350], [22, 338]], 5, '#FFF1D2', 0.2);
  for (const [x, y, k] of [[36, 300, 9], [58, 282, 12], [40, 258, 10]]) p.raw(`<circle cx="${x}" cy="${y}" r="${k}" fill="#FFF1D2" opacity=".5"/>`);
  for (const [x, s, c] of [[962, 1.1, '#E8D3A2'], [906, 0.8, '#F1DFBD']]) {
    p.blob(spline([[x - 38 * s, 546], [x - 46 * s, 500], [x - 30 * s, 452], [x - 14 * s, 436], [x + 14 * s, 436], [x + 30 * s, 452], [x + 46 * s, 500], [x + 38 * s, 546]], true, 8), c, 5);
    p.stroke([[x - 20 * s, 446], [x, 452], [x + 20 * s, 446]], 6, '#A8623A', 0.7);
  }
  return p;
}
export const kitchen = { layers: () => paint(13).sheets('place') };
