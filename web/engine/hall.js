// hall.js: the sabha, the assembly hall behind the characters. The wall uses the CSS
// variable --wall, so the whole room changes colour with the teacher.
import { Pen, spline, ellipse } from './ink.js';

function paint(seed) {
  const p = new Pen(seed, { wobble: 1.2, line: 5 });
  p.layer(0.3);
  p.raw('<rect x="-10" y="-10" width="1020" height="640" fill="var(--wall)"/>');
  // painted flowers on the wall
  for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
    const x = 128 + c * 93 + (r % 2 ? 46 : 0), y = 150 + r * 92;
    if (x > 880) continue;
    p.raw('<g opacity=".17">');
    for (let k = 0; k < 6; k++) p.flat(ellipse(x + Math.cos(k * 1.047) * 9, y + Math.sin(k * 1.047) * 9, 6, 6), '#FFF8E9');
    p.raw('</g>');
  }
  // floor
  p.layer(0);
  const tile = ['#B5382A', '#9C2C20'];
  p.blob(spline([[-20, 520], [-20, 520], [1020, 520], [1020, 520], [1020, 640], [1020, 640], [-20, 640], [-20, 640]], true, 30), tile[0], 5);
  for (let i = -6; i < 7; i++) p.stroke([[500 + i * 88, 524], [500 + i * 112, 570], [500 + i * 140, 630]], 3.4, tile[1], 0.9);
  p.stroke([[-10, 566], [500, 564], [1010, 566]], 3.4, tile[1], 0.95);
  p.blob(spline([[-20, 512], [-20, 512], [1020, 512], [1020, 512], [1020, 528], [1020, 528], [-20, 528], [-20, 528]], true, 30), '#F2B01E', 4);
  for (let x = 14; x < 1000; x += 27) p.flat([[x - 8, 526], [x, 515], [x + 8, 526]], '#B5382A');
  // pillars
  p.layer(0.1);
  for (const x of [46, 954]) {
    p.blob(spline([[x - 25, 90], [x - 25, 90], [x + 25, 90], [x + 25, 90], [x + 21, 300], [x + 25, 512], [x + 25, 512], [x - 25, 512], [x - 25, 512], [x - 21, 300]], true, 16), '#D9583B', 5);
    for (const y of [190, 280, 370]) {
      p.blob(spline([[x - 25, y - 9], [x - 25, y - 9], [x + 25, y - 9], [x + 25, y - 9], [x + 25, y + 9], [x + 25, y + 9], [x - 25, y + 9], [x - 25, y + 9]], true, 8), '#F2B01E', 3.4);
      p.dot(x, y, 4, '#B5382A');
    }
    for (const [y, w] of [[104, 38], [498, 38]]) p.blob(spline([[x - w, y - 14], [x - w, y - 14], [x + w, y - 14], [x + w, y - 14], [x + w - 7, y + 14], [x + w - 7, y + 14], [x - w + 7, y + 14], [x - w + 7, y + 14]], true, 8), '#F2B01E', 4.4);
  }
  // canopy
  const n = 11, w = 1000 / n;
  for (let i = 0; i < n; i++) {
    const x = i * w;
    p.blob(spline([[x, 20], [x, 20], [x + w, 20], [x + w, 20], [x + w - 3, 66], [x + w / 2, 98], [x + 3, 66]], true, 8), i % 2 ? '#FFF3D6' : '#B5382A', 4.4);
    p.blob(ellipse(x + w / 2, 104, 7, 8), '#F2B01E', 3);
    p.dot(x + w / 2, 54, 7, i % 2 ? '#B5382A' : '#F2B01E');
  }
  p.blob(spline([[-20, -20], [-20, -20], [1020, -20], [1020, -20], [1020, 26], [1020, 26], [-20, 26], [-20, 26]], true, 30), '#F2B01E', 5);
  for (let x = 10; x < 1000; x += 24) p.flat([[x, 22], [x + 9, 7], [x + 18, 22]], '#B5382A');
  return p;
}

export const hall = (seed = 7) => `<svg class="hall" viewBox="0 0 1000 620" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${paint(seed)}</svg>`;
hall.layers = () => paint(7).sheets('hall');
