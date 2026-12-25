// camp.js: the army camp at sunset. Tents, flags and cooking smoke. Same floor line as the hall.
import { Pen, spline, ellipse, INK } from '../ink.js';

const box = (x0, y0, x1, y1) => spline([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap((q) => [q, q]), true, 14);
const flag = (p, x, y, h, c, s = 1) => { p.stroke([[x, y], [x, y - h]], 5, INK, 0.9); p.blob(spline([[x, y - h], [x, y - h], [x + 30 * s, y - h + 5], [x + 56 * s, y - h + 1], [x + 40 * s, y - h + 14], [x + 54 * s, y - h + 28], [x + 26 * s, y - h + 25], [x, y - h + 29], [x, y - h + 29]], true, 5), c, 3); };
function tent(p, x, y, w, h, a, b, line = 4) {
  const top = [x, y - h];
  p.blob(spline([top, top, [x + w * 0.24, y - h * 0.55], [x + w * 0.5, y - h * 0.36], [x + w * 0.5, y - h * 0.36], [x + w * 0.46, y], [x + w * 0.46, y], [x - w * 0.46, y], [x - w * 0.46, y], [x - w * 0.5, y - h * 0.36], [x - w * 0.5, y - h * 0.36], [x - w * 0.24, y - h * 0.55]], true, 7), a, line);
  for (const s of [-1, 1]) p.flat(spline([top, top, [x + s * w * 0.13, y - h * 0.55], [x + s * w * 0.3, y - h * 0.36], [x + s * w * 0.3, y - h * 0.36], [x + s * w * 0.28, y - 3], [x + s * w * 0.28, y - 3], [x + s * w * 0.14, y - 3], [x + s * w * 0.14, y - 3], [x + s * w * 0.15, y - h * 0.36], [x + s * w * 0.06, y - h * 0.55]], true, 7), b);
  p.blob(spline([[x, y - h * 0.34], [x + w * 0.1, y], [x + w * 0.1, y], [x - w * 0.1, y], [x - w * 0.1, y]], true, 6), '#3A1C3E', line * 0.7);
  const n = 6; for (let i = 0; i < n; i++) p.flat([[x - w * 0.5 + (i * w) / n, y - h * 0.37], [x - w * 0.5 + ((i + 0.5) * w) / n, y - h * 0.27], [x - w * 0.5 + ((i + 1) * w) / n, y - h * 0.37]], '#F8B823');
}

function paint(seed) {
  const p = new Pen(seed, { wobble: 1.3, line: 5 });
  p.layer(0.5);
  p.raw('<defs><linearGradient id="sunset" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E5AA8"/><stop offset=".45" stop-color="#E88A8A"/><stop offset=".8" stop-color="#FBC98A"/></linearGradient></defs><rect x="-10" y="-10" width="1020" height="640" fill="url(#sunset)"/>');
  p.flat(ellipse(330, 330, 62, 62), '#FFE9B0');
  for (const [x, y, s] of [[180, 120, 1], [560, 80, 0.8], [830, 150, 1.1]]) p.raw('<g opacity=".55">').flat(ellipse(x, y, 90 * s, 10 * s), '#FFD9C0').flat(ellipse(x + 40 * s, y + 16 * s, 70 * s, 7 * s), '#FFD9C0').raw('</g>');
  p.flat(spline([[-40, 430], [80, 350], [240, 388], [420, 340], [600, 386], [780, 342], [940, 380], [1060, 350], [1060, 520], [-40, 520]], true), '#A5698C');
  p.layer(0.34);
  p.raw('<g opacity=".95">');
  for (const [x, w, h, a, b] of [[210, 120, 92, '#D9776B', '#F0A88A'], [340, 100, 76, '#8F7BC0', '#B7A6DA'], [640, 104, 80, '#8F7BC0', '#B7A6DA'], [770, 126, 96, '#D9776B', '#F0A88A']]) { flag(p, x, 462 - h, 28, '#FFF1D2', 0.5); tent(p, x, 468, w, h, a, b, 2.8); }
  p.raw('</g>');
  p.flat(spline([[-40, 470], [240, 460], [500, 464], [760, 460], [1040, 470], [1040, 540], [-40, 540]], true), '#D9A066');
  p.layer(0.12);
  flag(p, 132, 300, 60, '#C8202F'); tent(p, 132, 522, 290, 236, '#B5382A', '#FFF1D2', 5);
  flag(p, 868, 300, 60, '#12807C'); tent(p, 868, 522, 290, 236, '#17918C', '#FFF1D2', 5);
  p.layer(0);
  p.raw('<rect x="-10" y="520" width="1020" height="120" fill="#E3B577"/>');
  p.stroke([[-10, 521], [500, 519], [1010, 521]], 4, INK, 0.9);
  for (let i = 0; i < 44; i++) { const x = p.r() * 1000, y = 534 + p.r() * 80; if (i % 3) p.stroke([[x - 9, y], [x + 9, y + 1]], 3, '#C9945A', 0.3); else p.flat(ellipse(x, y, 5, 3), '#C9945A'); }
  // spears in a rack, and a shield, at the edges of the picture
  for (const s of [0, 1]) {
    const X = (x) => (s ? 1000 - x : x);
    for (const [x, d] of [[8, -4], [30, 0], [52, 5]]) { p.stroke([[X(x), 560], [X(x + d * 3), 300]], 7, '#8E4A2B', 0.9); p.blob(spline([[X(x + d * 3) - 8, 306], [X(x + d * 3.3), 268], [X(x + d * 3) + 8, 306]], true, 5), '#B9C2CC', 3.4); }
    p.blob(box(Math.min(X(-10), X(70)), 440, Math.max(X(-10), X(70)), 454), '#8E4A2B', 4);
    p.blob(ellipse(X(34), 520, 40, 42), s ? '#12807C' : '#B5382A', 5); p.blob(ellipse(X(34), 520, 22, 23), '#F8B823', 3.4); p.dot(X(34), 520, 8, INK);
  }
  return p;
}
export const camp = { layers: () => paint(17).sheets('place') };
