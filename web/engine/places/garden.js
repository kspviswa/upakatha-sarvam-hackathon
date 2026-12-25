// garden.js: the palace garden in the late afternoon. Same floor line as the hall.
import { Pen, spline, ellipse, tube, INK } from '../ink.js';

const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap((q) => [q, q]);

function paint(seed) {
  const p = new Pen(seed, { wobble: 1.3, line: 5 });
  p.layer(0.5);
  p.raw('<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD0CF"/><stop offset=".6" stop-color="#FBE3B0"/><stop offset="1" stop-color="#FBD08A"/></linearGradient></defs><rect x="-10" y="-10" width="1020" height="640" fill="url(#dusk)"/>');
  p.raw('<circle cx="640" cy="150" r="74" fill="#FFF3C9" opacity=".55"/>');
  p.flat(ellipse(640, 150, 46, 46), '#FFE08A');
  for (const [x, y, s] of [[215, 92, 1], [820, 70, 0.8], [470, 56, 0.6]]) p.raw('<g opacity=".8">').flat(ellipse(x, y, 62 * s, 15 * s), '#FFFDF6').flat(ellipse(x - 20 * s, y - 13 * s, 30 * s, 17 * s), '#FFFDF6').flat(ellipse(x + 18 * s, y - 11 * s, 24 * s, 14 * s), '#FFFDF6').raw('</g>');
  // far hills
  p.flat(spline([[-40, 420], [60, 300], [220, 330], [380, 280], [560, 335], [740, 285], [900, 325], [1060, 290], [1060, 480], [-40, 480]], true), '#A9CFA0');
  // the palace
  p.layer(0.34);
  p.raw('<g opacity=".92">');
  const wall = '#F3C9A2', roof = '#E08A5B';
  p.blob(spline(box(300, 300, 700, 440), true, 12), wall, 3);
  for (const [x, w, top] of [[330, 58, 246], [500, 96, 214], [670, 58, 246]]) {
    p.blob(spline(box(x - w / 2, top + 34, x + w / 2, 440), true, 12), wall, 3);
    p.blob(spline([[x - w / 2 - 6, top + 36], [x - w / 2 - 6, top + 36], [x - w * 0.52, top + 8], [x - w * 0.2, top - 16], [x, top - 34], [x + w * 0.2, top - 16], [x + w * 0.52, top + 8], [x + w / 2 + 6, top + 36], [x + w / 2 + 6, top + 36]], true), roof, 3);
    p.stroke([[x, top - 32], [x, top - 56]], 3.4, INK, 0.7);
    p.flat([[x, top - 56], [x + 20, top - 50], [x, top - 43]], '#D13A2C');
  }
  for (const x of [330, 412, 500, 588, 670]) p.blob(spline([[x - 15, 440], [x - 15, 440], [x - 15, 372], [x, 350], [x + 15, 372], [x + 15, 440], [x + 15, 440]], true, 6), '#A8623A', 2.6);
  p.raw('</g>');
  // hedge, with flowers
  p.layer(0.12);
  const hedge = [[-40, 540], [-40, 540]];
  for (let x = -40, i = 0; x <= 1040; x += 45, i++) hedge.push([x, i % 2 ? 402 : 420]);
  p.blob(spline([...hedge, [1040, 540], [1040, 540]], true), '#5BA35F', 4);
  for (let i = 0; i < 46; i++) {
    const x = p.r() * 1000, y = 425 + p.r() * 45, c = ['#F2664F', '#FFFDF6', '#F8B823', '#E87FA0'][i % 4];
    for (let k = 0; k < 5; k++) p.flat(ellipse(x + Math.cos(k * 1.257) * 4.4, y + Math.sin(k * 1.257) * 4.4, 3.6, 3.6), c);
    p.dot(x, y, 2.4, '#FFF3C9');
  }
  // stone railing
  for (let x = 16; x < 1010; x += 44) p.blob(spline([[x - 6, 474], [x + 6, 474], [x + 10, 490], [x + 5, 508], [x - 5, 508], [x - 10, 490]], true, 5), '#FFF6E2', 2.8);
  p.blob(spline(box(-20, 458, 1020, 474), true, 30), '#FFF6E2', 3.6);
  p.blob(spline(box(-20, 506, 1020, 520), true, 30), '#F1DFBD', 3.6);
  // grass and path
  p.layer(0);
  p.raw('<rect x="-10" y="520" width="1020" height="110" fill="#86BC58"/>');
  p.flat(spline([[-20, 562], [240, 546], [500, 542], [760, 546], [1020, 560], [1020, 612], [760, 602], [500, 600], [240, 604], [-20, 614]], true), '#F0D8A0');
  p.stroke([[-10, 521], [500, 520], [1010, 521]], 4, INK, 0.9);
  for (let i = 0; i < 60; i++) {
    const x = p.r() * 1000, y = i % 3 ? 530 + p.r() * 8 : 610 + p.r() * 8;
    p.stroke([[x - 4, y], [x - 6, y - 9]], 2.4, '#5C9440', 0.4);
    p.stroke([[x + 2, y], [x + 4, y - 11]], 2.4, '#5C9440', 0.4);
  }
  // a tree at each side, framing the picture
  for (const [x, s, lean] of [[28, 1, 1], [972, -1, -1]]) {
    p.blob(tube([[x - 6 * s, 548], [x + 4 * lean, 420], [x - 4 * s, 300], [x + 14 * s, 190]], 25, 16), '#A8623A', 5);
    p.stroke([[x - 4 * s, 520], [x + 6 * s, 430], [x + 2 * s, 330]], 3, '#7A4326', 0.3);
    const leaves = [[-30, 190, 78], [36, 150, 82], [104, 120, 66], [92, 190, 52], [-10, 96, 86], [70, 60, 74], [150, 72, 46]].map(([a, b, r]) => ellipse(x + a * s, b, r, r * 0.82));
    p.blob(leaves, '#3F8F5B', 5);
    p.raw('<g opacity=".5">');
    for (const [a, b] of [[-20, 150], [40, 110], [96, 90], [20, 60], [80, 160], [120, 60]]) p.stroke([[x + (a - 16) * s, b + 6], [x + a * s, b - 8], [x + (a + 18) * s, b + 2]], 4, '#8CC98A', 0.2);
    p.raw('</g>');
    for (const [a, b] of [[10, 222], [70, 214], [118, 158], [-6, 160], [56, 128]]) p.blob(spline([[x + a * s, b - 10], [x + a * s + 9, b], [x + a * s + 3, b + 13], [x + a * s - 8, b + 4]], true, 4), '#F8B823', 2.8);
  }
  return p;
}

export const garden = { layers: () => paint(11).sheets('place') };
