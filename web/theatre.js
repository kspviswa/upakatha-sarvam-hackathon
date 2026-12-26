// theatre.js: the playhouse, seen from the audience. Everything is measured in film units: the
// opening of the stage is exactly the film's picture, 1000 by 620, with its top left at 0,0.
// Each part stands at its own distance, so moving the camera forward carries us over the
// heads of the audience, past the lamps, and through the arch into the film.
import { Pen, spline, ellipse, tube, INK, rng } from './engine/ink.js';
import { draw } from './engine/rig.js';

export const NIGHT = '#22113B', PIT = '#160A2A';
const MADDER = '#A31621', DEEP = '#7C0F1B', GOLD = '#F6A800', RICE = '#FFF1D2', TEAL = '#12807C', PINK = '#EC5A8D';
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap((q) => [q, q]);
const line = (p) => spline(p, true, 14);
const svg = (cls, [x, y, w, h], art) => `<svg class="${cls}" viewBox="${x} ${y} ${w} ${h}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" aria-hidden="true">${art}</svg>`;

function lotus(p, x, y, r, a = PINK, b = RICE) {
  for (let k = 0; k < 8; k++) { const t = k * 0.785; p.blob(ellipse(x + Math.cos(t) * r * 0.62, y + Math.sin(t) * r * 0.62, r * 0.42, r * 0.24, t), a, 2.6); }
  p.blob(ellipse(x, y, r * 0.34), b, 2.6);
}

// The chariot wheel over the stage.
function wheel(p, x, y, r) {
  p.blob(ellipse(x, y, r), GOLD, 5); p.blob(ellipse(x, y, r * 0.78), DEEP, 4);
  for (let k = 0; k < 12; k++) { const t = k * 0.5236; p.blob(tube([[x + Math.cos(t) * r * 0.2, y + Math.sin(t) * r * 0.2], [x + Math.cos(t) * r * 0.5, y + Math.sin(t) * r * 0.5], [x + Math.cos(t) * r * 0.8, y + Math.sin(t) * r * 0.8]], r * 0.045, r * 0.07), GOLD, 2.6); }
  p.blob(ellipse(x, y, r * 0.24), GOLD, 4); p.dot(x, y, r * 0.1, MADDER);
}

function arch() { // the cusped edge above the stage, from left to right
  const cusps = 7, out = [];
  for (let i = 0; i < cusps; i++) {
    const x0 = -14 + (i * 1028) / cusps, x1 = -14 + ((i + 1) * 1028) / cusps, y = (x) => -34 - 104 * (1 - ((x - 500) / 514) ** 2);
    const m = (x0 + x1) / 2;
    out.push([x0, y(x0)], [x0, y(x0)], [x0 + 26, y(m) - 22], [m, y(m) - 34], [x1 - 26, y(m) - 22]);
  }
  return [...out, [1014, -34], [1014, -34]];
}

function house(boxes) {
  const p = new Pen(21, { wobble: 1.3, line: 5 });
  const hole = 'M-1100-900H2100V1700H-1100Z M-60-230V690H1060V-230Z';
  p.raw(`<path d="${hole}" fill="${NIGHT}" fill-rule="evenodd"/>`);
  // painted flowers on the side walls
  p.raw('<g opacity=".5">');
  for (let r = 0; r < 13; r++) for (let c = 0; c < 8; c++) for (const s of [-1, 1]) {
    const x = s < 0 ? -190 - c * 92 - (r % 2) * 46 : 1190 + c * 92 + (r % 2) * 46, y = -420 + r * 92;
    for (let k = 0; k < 6; k++) p.flat(ellipse(x + Math.cos(k * 1.047) * 10, y + Math.sin(k * 1.047) * 10, 6, 6), '#4A2A74');
  }
  p.raw('</g>');
  // the painted board above the arch
  const cut = arch(), top = [[-150, -250], [-150, -250], [1150, -250], [1150, -250], [1150, -20], [1150, -20], [1014, -20], [1014, -20]];
  p.blob(spline([...top, ...[...cut].reverse(), [-14, -20], [-14, -20], [-150, -20], [-150, -20]], true, 9), TEAL, 6);
  p.stroke(cut.map(([x, y]) => [x, y - 13]), 7, GOLD, 0.95);
  for (const s of [0, 1]) for (const [x, y, r] of [[70, -176, 34], [178, -206, 24], [-20, -112, 22]]) lotus(p, s ? 1000 - x : x, y, r);
  p.blob(line(box(-172, -290, 1172, -244)), GOLD, 5);
  for (let x = -156; x < 1160; x += 28) p.flat([[x, -249], [x + 11, -282], [x + 22, -249]], MADDER);
  wheel(p, 500, -262, 74);
  // pillars
  for (const x of [-82, 1082]) {
    p.blob(line([[x - 52, -60], [x - 52, -60], [x + 52, -60], [x + 52, -60], [x + 46, 300], [x + 52, 640], [x + 52, 640], [x - 52, 640], [x - 52, 640], [x - 46, 300]]), MADDER, 6);
    for (let k = -1; k < 2; k++) p.stroke([[x + k * 25, -30], [x + k * 22, 290], [x + k * 25, 600]], 4, DEEP, 0.8);
    for (const y of [40, 220, 400]) {
      p.blob(line(box(x - 54, y - 21, x + 54, y + 21)), GOLD, 4.4);
      for (const k of [-1, 0, 1]) p.blob([[x + k * 32, y - 13], [x + k * 32 + 11, y], [x + k * 32, y + 13], [x + k * 32 - 11, y]], k ? TEAL : MADDER, 2);
    }
    for (const [y, d] of [[-62, 1], [606, -1]]) { // lotus capitals
      for (let k = -2; k <= 2; k++) p.blob(spline([[x + k * 25 - 16, y + 26 * d], [x + k * 27 - 17, y - 4 * d], [x + k * 30, y - 32 * d], [x + k * 27 + 17, y - 4 * d], [x + k * 25 + 16, y + 26 * d]], true, 6), k % 2 ? RICE : PINK, 3.4);
      p.blob(line(box(x - 66, y + 20 * d - 9, x + 66, y + 20 * d + 9)), GOLD, 4);
    }
  }
  // the royal boxes: whoever isn't in tonight's film watches from here
  boxes.forEach((pair, side) => {
    const x = side ? 1318 : -318, w = 138;
    p.blob(spline([[x - w, 330], [x - w, 330], [x - w, 96], [x - w * 0.8, 40], [x - w * 0.35, 8], [x, -34], [x + w * 0.35, 8], [x + w * 0.8, 40], [x + w, 96], [x + w, 330], [x + w, 330]], true, 8), GOLD, 6);
    const inside = spline([[x - w + 22, 330], [x - w + 22, 330], [x - w + 22, 106], [x - w * 0.62, 62], [x - w * 0.28, 40], [x, 4], [x + w * 0.28, 40], [x + w * 0.62, 62], [x + w - 22, 106], [x + w - 22, 330], [x + w - 22, 330]], true, 8);
    p.blob(inside, '#5B2A6E', 4);
    p.within(inside, () => pair.forEach((look, i) => {
      const k = 0.56 * (look.size || 1);
      p.raw(`<g transform="translate(${x - 210 * k + (i ? 56 : -56)} ${(i ? 92 : 78)}) scale(${k})">${draw(look, 'neutral', { bare: true, turn: side ? -1 : 1 })}</g>`);
    }));
    p.blob(line(box(x - w - 20, 300, x + w + 20, 326)), RICE, 5);
    for (let k = -4; k <= 4; k++) p.blob(spline([[x + k * 31 - 7, 326], [x + k * 31 + 7, 326], [x + k * 31 + 11, 344], [x + k * 31 + 5, 366], [x + k * 31 - 5, 366], [x + k * 31 - 11, 344]], true, 5), RICE, 3);
    p.blob(line(box(x - w - 14, 364, x + w + 14, 388)), GOLD, 5);
    p.blob(spline([[x - w, 388], [x - w, 388], [x + w, 388], [x + w, 388], [x + w * 0.5, 424], [x, 456], [x - w * 0.5, 424]], true, 9), MADDER, 5);
    lotus(p, x, 412, 24);
  });
  p.raw(`<path class="shade" d="M-1100-900H2100V1700H-1100Z M0-20V640H1000V-20Z" fill="${PIT}" fill-rule="evenodd"/>`);
  return svg('house', [-1100, -900, 3200, 2600], p);
}

// Half of the curtain. The title is painted across both halves, so it parts when they do.
function curtain(side) {
  const p = new Pen(40 + side, { wobble: 1.6, line: 5 }), x0 = side ? 500 : -40, w = 540, folds = 10;
  p.raw(`<rect x="${x0}" y="-170" width="${w}" height="808" fill="${MADDER}"/>`);
  for (let i = 0; i < folds; i++) {
    const x = x0 + ((i + 0.5) * w) / folds;
    p.flat(spline([[x - 4, -170], [x - 4, -170], [x + 15, -170], [x + 15, -170], [x + 20, 240], [x + 16, 640], [x + 16, 640], [x - 9, 640], [x - 9, 640], [x - 5, 240]], true, 20), DEEP);
    p.stroke([[x - 17, -170], [x - 20, 240], [x - 18, 610]], 5, '#C9303A', 0.8);
  }
  for (const [y, h, c] of [[566, 12, GOLD], [588, 34, TEAL], [622, 12, GOLD]]) p.blob(line(box(x0 - 6, y - h / 2, x0 + w + 6, y + h / 2)), c, 3);
  for (let x = x0 + 22; x < x0 + w; x += 45) lotus(p, x, 588, 13, PINK, GOLD);
  p.stroke([[side ? 502 : 498, -170], [side ? 503 : 497, 240], [side ? 502 : 498, 640]], 4, INK, 0.9);
  const letters = `<g text-anchor="middle" style="font-family:Shrikhand" font-size="186" stroke-linejoin="round">
    <text x="500" y="190" fill="${INK}" stroke="${INK}" stroke-width="26" transform="translate(7 10)">Upakatha</text><text x="500" y="190" fill="${INK}" stroke="${INK}" stroke-width="22">Upakatha</text>
    <text x="500" y="190" fill="${RICE}" stroke="${RICE}" stroke-width="9">Upakatha</text><text x="500" y="190" fill="${GOLD}">Upakatha</text></g>`;
  p.raw(`${letters}`);
  return svg(`curtain c${side}`, [x0, -170, w, 812], p);
}

function valance() { // the short curtain that never moves
  const p = new Pen(33, { wobble: 1.2, line: 5 }), n = 7, w = 1100 / n;
  for (let i = 0; i < n; i++) {
    const x = -50 + i * w;
    p.blob(spline([[x, -190], [x, -190], [x + w, -190], [x + w, -190], [x + w, -66], [x + w * 0.72, -18], [x + w / 2, -2], [x + w * 0.28, -18], [x, -66]], true, 9), i % 2 ? '#C9303A' : MADDER, 5);
    for (const k of [0.3, 0.52]) p.stroke([[x + 6, -80 - k * 130], [x + w / 2, -20 - k * 120], [x + w - 6, -80 - k * 130]], 4, DEEP, 0.3);
    p.stroke([[x + 3, -70], [x + w * 0.28, -25], [x + w / 2, -9], [x + w * 0.72, -25], [x + w - 3, -70]], 9, GOLD, 0.9);
  }
  for (let i = 1; i < n; i++) { const x = -50 + i * w; p.blob(spline([[x - 5, -70], [x + 5, -70], [x + 12, -26], [x - 12, -26]], true, 5), GOLD, 3.4); }
  return svg('valance', [-60, -200, 1120, 210], p);
}

function apron() { // the front of the stage, with its row of lamps
  const p = new Pen(52, { wobble: 1.2, line: 5 });
  p.blob(line(box(-1100, 618, 2100, 662)), '#C77B3B', 5);
  for (let x = -1080; x < 2100; x += 96) p.stroke([[500 + (x - 500) * 0.97, 622], [x, 658]], 3, '#8A4B22', 0.9);
  p.raw('<rect x="-1100" y="730" width="3200" height="1000" fill="#43246A"/>');
  p.blob(line(box(-1100, 660, 2100, 740)), MADDER, 5);
  p.blob(line(box(-1100, 660, 2100, 674)), GOLD, 4);
  for (let x = -1080, i = 0; x < 2100; x += 62, i++) p.blob(spline([[x - 25, 736], [x - 27, 712], [x, 684], [x + 27, 712], [x + 25, 736]], true, 6), [PINK, RICE, TEAL][i % 3], 3);
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 110, y = 652;
    p.raw(`<circle cx="${x}" cy="${y - 26}" r="58" fill="url(#lamp)"/>`);
    p.raw(`<g class="flame" style="animation-delay:${-i * 0.37}s;transform-origin:${x}px ${y - 8}px">`);
    p.blob(spline([[x, y - 48], [x + 11, y - 24], [x + 7, y - 9], [x - 7, y - 9], [x - 11, y - 24]], true, 4), GOLD, 2.4); p.flat(ellipse(x, y - 17, 4, 8), RICE);
    p.raw('</g>');
    p.blob(spline([[x - 27, y - 10], [x - 27, y - 10], [x + 27, y - 10], [x + 27, y - 10], [x + 16, y + 8], [x - 16, y + 8]], true, 5), '#B4692C', 4);
  }
  return svg('apron', [-1100, 540, 3200, 220], `<defs><radialGradient id="lamp"><stop offset="0" stop-color="#FFD773" stop-opacity=".75"/><stop offset="1" stop-color="#FFB020" stop-opacity="0"/></radialGradient></defs>${p}`);
}

// The backs of people's heads: turbans, buns with flowers, topknots, a child or two.
function crowd(seed, y, size, colour) {
  const p = new Pen(seed, { wobble: 1, line: 0 }), r = rng(seed), lit = '#7A4A92';
  p.raw(`<rect x="-1100" y="${y + size * 0.95}" width="3200" height="1400" fill="${colour}"/>`);
  for (let x = -1080, i = 0; x < 2080; i++) {
    const s = size * (0.86 + r() * 0.3), kind = Math.floor(r() * 6), h = y + (r() - 0.5) * size * 0.5, rx = s * 0.36, ry = s * 0.44;
    const rim = (shape) => { p.raw(`<path d="M${shape.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}Z" fill="${colour}" stroke="${lit}" stroke-width="${size * 0.035}"/>`); };
    if (kind === 0) { rim(ellipse(x, h - s * 0.3, s * 0.5, s * 0.36, -0.12)); p.stroke([[x - s * 0.42, h - s * 0.2], [x, h - s * 0.42], [x + s * 0.42, h - s * 0.36]], size * 0.05, lit, 0.4); }
    if (kind === 1) { rim(ellipse(x, h - s * 0.5, s * 0.2)); }
    if (kind === 2) rim(ellipse(x + s * 0.02, h + s * 0.02, s * 0.44, s * 0.52));
    rim(spline([[x - s * 0.95, h + s * 1.7], [x - s * 0.8, h + s * 0.72], [x - s * 0.2, h + s * 0.5], [x + s * 0.2, h + s * 0.5], [x + s * 0.8, h + s * 0.72], [x + s * 0.95, h + s * 1.7]], false, 8));
    rim(ellipse(x, h, rx, ry));
    if (kind === 3) { rim(ellipse(x, h + s * 0.22, s * 0.24, s * 0.2)); for (let k = 0; k < 7; k++) p.dot(x + Math.cos(k * 0.52) * s * 0.25, h + s * 0.2 + Math.sin(k * 0.52) * s * 0.2, size * 0.045, '#C9A9C9'); }
    x += s * (1.35 + r() * 0.35);
  }
  return svg('crowd', [-1100, y - size * 1.5, 3200, 1100], p);
}

const PARTS = [['cloth', 0.12], ['house', 0.4], ['apron', 1.1], ['back', 2.7], ['front', 4.4]]; // how far in front of the screen
const FAR = 10; // how far away we sit
// Phones and tablets have little memory, and Safari closes a page that uses too much. They get the same
// playhouse without CSS filters, which need a full-size copy of every drawing, and it fades before it is close.
const light = () => matchMedia('(pointer: coarse)').matches;

export class Theatre {
  // boxes: two pairs of looks, the people in the royal boxes
  constructor(el, boxes) {
    this.el = el;
    this.light = light();
    el.classList.add('theatre');
    el.classList.toggle('light', this.light);
    el.innerHTML = `<div class="part screen"></div><div class="part cloth">${curtain(0)}${curtain(1)}${valance()}</div><div class="part house">${house(boxes)}</div><div class="part apron">${apron()}</div><div class="part back">${crowd(61, 792, 74, '#26123F')}</div><div class="part front">${crowd(77, 872, 104, PIT)}</div>`;
    this.screen = el.querySelector('.screen');
    this.parts = PARTS.map(([cls, near]) => ({ el: el.querySelector(`.${cls}`), near }));
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.z = 0;
  }

  // unit: screen pixels per film unit from our seat. end: pixels per unit when the film fills the view.
  fit({ unit, x, y, end = unit, endX = x, endY = y }) { this.view = { unit, x, y, end, endX, endY }; this.go(this.z); }

  go(z) { // 0: in our seat. 1: inside the film
    this.z = z;
    const { unit, x, y, end, endX, endY } = this.view, d = FAR + ((FAR * unit) / end - FAR) * z, cx = x + (endX - x) * z, cy = y + (endY - y) * z;
    const dark = this.light ? Math.min(1, z * 2.5) : z ** 4; // once it is fully dark, nothing but the film is drawn
    const put = (el, near) => {
      const k = d - near > 0.35 && (near === 0 || dark < 1) ? (unit * (FAR - near)) / (d - near) : 0;
      el.style.display = k ? '' : 'none';
      if (k) el.style.transform = `translate(${cx}px, ${cy}px) scale(${k}) translate(-500px, -310px)`;
    };
    put(this.screen, 0);
    for (const p of this.parts) put(p.el, p.near);
    this.el.style.setProperty('--dark', dark);
  }

  dolly(to, seconds) {
    if (this.still) { this.go(to); return Promise.resolve(); }
    const from = this.z, start = performance.now(), ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
    return new Promise((done) => {
      const step = (now) => { const k = Math.max(0, Math.min(1, (now - start) / 1000 / seconds)); this.go(from + (to - from) * ease(k)); if (k < 1) requestAnimationFrame(step); else done(); };
      requestAnimationFrame(step);
    });
  }

  curtains(open) { this.el.classList.toggle('open', open); }
  lights(on) { this.el.classList.toggle('dim', !on); }
}

export const THEATRE_CSS = `
.theatre{position:absolute;inset:0;overflow:hidden;background:${NIGHT};--dark:0}
.theatre .part{position:absolute;left:0;top:0;width:1000px;height:620px;transform-origin:0 0}
.theatre .part svg{position:absolute;display:block;overflow:visible}
.theatre .part .curtain{overflow:hidden}
.theatre .curtain{transition:transform 3.4s cubic-bezier(.6,.02,.25,1)}
.theatre .c0{transform-origin:0 0}.theatre .c1{transform-origin:100% 0}
.theatre.open .c0,.theatre.open .c1{transform:scaleX(.1)}
.theatre .part:not(.screen){opacity:calc(1 - var(--dark))}
.theatre .apron,.theatre .back,.theatre .front,.theatre .house{pointer-events:none}
.theatre .house>svg,.theatre .apron>svg,.theatre .back>svg,.theatre .front>svg{transition:filter 1.6s}
.theatre.dim .house>svg{filter:brightness(.45)}
.theatre.dim .apron>svg{filter:brightness(.8)}
.theatre.dim .back>svg,.theatre.dim .front>svg{filter:brightness(.55)}
.theatre .shade{display:none}
.theatre.light .part>svg{filter:none!important;transition:none}
.theatre.light .part .curtain{transition:transform 3.4s cubic-bezier(.6,.02,.25,1)}
.theatre.light.dim .shade{display:inline;opacity:.55}
.theatre .flame{animation:flicker 1.7s ease-in-out infinite}
.theatre.light .flame{animation:none}
@keyframes flicker{30%{transform:scale(.94,1.08)}55%{transform:scale(1.05,.93)}80%{transform:scale(.97,1.04)}}
@media (prefers-reduced-motion:reduce){.theatre .flame{animation:none}.theatre .curtain{transition:none}}
`;
