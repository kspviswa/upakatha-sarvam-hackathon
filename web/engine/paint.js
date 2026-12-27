// paint.js: draws any moment of a film, and its opening titles, on a canvas. The page itself never
// needs this: it is how a film becomes a video file (video.js). All sizes are in film units, 1000 by 620.
import { draw } from './rig.js';
import { WORLD, parallax } from './camera.js';
import { thing } from './things.js';
import { sky, glow, GLOW } from './sky.js';
import { art, artOf, bench, AROUND as PROP } from './props.js';
import { PLACES, above, halo, arrowHead, stand, wrap } from './film.js';

const [W, H] = WORLD, INK = '#2B1A10', GOLD = '#F6A800', RICE = '#FFF1D2';
const FACE = '"Baloo 2", "Baloo Thambi 2", "Baloo Tammudu 2", system-ui, sans-serif', SHOW = 'Shrikhand, "Baloo 2", serif';
const clamp = (v) => Math.max(0, Math.min(1, v));

// A drawing made of text becomes pixels. box: the part of it we want. k: pixels per unit.
async function pixels(art, [x, y, w, h], k) {
  const img = new Image(), c = document.createElement('canvas');
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${Math.ceil(w * k)}" height="${Math.ceil(h * k)}" style="--wall:#3F8F5B">${art}</svg>`)}`;
  await img.decode();
  c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}
const inside = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const markup = (el) => new XMLSerializer().serializeToString(el);

// One character in one pose, with one mouth. The box is wider than the drawing, for hands and feathers.
const AROUND = [-50, -70, 520, 660];
function figure(look, pose, turn, mouth = 0, lids = false) {
  const el = inside(draw(look, pose, { turn }));
  el.querySelectorAll('.m').forEach((m, i) => { m.style.display = i === mouth ? '' : 'none'; });
  const open = el.querySelector('.eyes-open'), shut = el.querySelector('.eyes-shut');
  if (open) { open.style.display = lids ? 'none' : ''; shut.style.display = lids ? '' : 'none'; }
  return [...el.childNodes].map(markup).join('');
}

// text: everything that will be said, so that the letters of its language are loaded too
export const fonts = (text = '') => Promise.all([500, 600, 800].map((w) => document.fonts.load(`${w} 20px ${FACE}`, `Aa ${text}`)).concat(document.fonts.load('400 20px Shrikhand')));

// Breaks text into lines that are about equally long.
function rows(c, text, most) {
  const words = String(text || '').split(/\s+/), fill = (max) => {
    const out = [''];
    for (const w of words) { const next = `${out.at(-1)} ${w}`.trim(); if (out.at(-1) && c.measureText(next).width > max) out.push(w); else out[out.length - 1] = next; }
    return out;
  };
  const n = fill(most).length;
  let lo = most / n / 1.2, hi = most;
  for (let i = 0; i < 8; i++) { const mid = (lo + hi) / 2; if (fill(mid).length > n) lo = mid; else hi = mid; }
  return fill(hi);
}

export class Painter {
  // film: a loaded Film. titles: { cast, at, crew } or nothing
  constructor(canvas, film, titles) {
    Object.assign(this, { canvas, film, titles, k: canvas.width / W });
    this.c = canvas.getContext('2d', { alpha: false });
    this.kept = new Map();
  }

  // Pixels are kept, and the ones not used for longest are dropped.
  async get(key, make) {
    let v = this.kept.get(key);
    if (v) this.kept.delete(key); else v = make();
    this.kept.set(key, v);
    if (this.kept.size > 90) this.kept.delete(this.kept.keys().next().value);
    return v;
  }

  async open() {
    await fonts([...new Set(this.film.beats.map((b) => b.text || '').join(''))].join(''));
    this.layers = await Promise.all((PLACES[this.film.head.place] || PLACES.hall).layers().map(async (l) => { const el = inside(l.svg); return { depth: l.depth, pic: await pixels(el.innerHTML, [-60, -60, 1120, 740], this.k * 1.8) }; }));
    const { back, front } = sky();
    [this.back, this.front] = await Promise.all([back, front].map((s) => pixels(inside(s).innerHTML, [0, 0, W, 700], this.k)));
  }

  person(look, pose, turn, mouth, lids) { return this.get(`${look.id}/${pose}/${turn}/${mouth}/${lids}`, () => pixels(figure(look, pose, turn, mouth, lids), AROUND, this.k * 1.7)); }

  async actor(a, t, cue) {
    const { c, film } = this, look = film.looks[a.id], o = stand(a, t, cue, look, film.still), u = o.w / 420;
    const pic = await this.person(look, a.pose, a.turn, o.mouth, o.lids);
    return () => {
      c.save();
      c.translate(o.x + o.w / 2, o.y + o.h * 0.985);
      c.rotate((o.tilt * Math.PI) / 180);
      c.scale(o.sx * (1 + o.breath * 0.003), o.sy * (1 - o.breath * 0.006));
      // the drawing's own top left is at 0,-20
      c.drawImage(pic, -o.w / 2 + AROUND[0] * u, -o.h * 0.985 + (AROUND[1] + 20) * u, AROUND[2] * u, AROUND[3] * u);
      c.restore();
    };
  }

  // t: seconds into the film
  async scene(t) {
    const { c, film, k } = this, { people, props, cue, view, lift } = film.reel.at(t, film.still);
    const table = film.table && await this.get('bench', () => pixels(bench(), [300, 480, 400, 130], k * 1.7)), objects = await Promise.all(props.map((i) => this.get(`prop/${artOf(i)}`, () => pixels(art(i), PROP, k * 1.8))));
    const cast = await Promise.all(people.map((a) => this.actor(a, t, cue)));
    const seats = lift > 0 ? above(film.reel, t) : [], speakers = await Promise.all(seats.map((a) => this.actor(a, t, cue)));
    const lit = seats.find((s) => s.glows), light = lit && await this.get('halo', () => pixels(glow(), [-GLOW, -GLOW, GLOW * 2, GLOW * 2], k * 1.2));
    const board = lift > 0 ? film.reel.board.at(t) : null;
    const things = board && await Promise.all(board.things.map((i) => this.get(`thing/${i.kind}`, () => pixels(thing(i.kind), [-80, -80, 160, 160], k * 1.8))));
    c.setTransform(k, 0, 0, k, 0, 0);
    c.fillStyle = INK; c.fillRect(0, 0, W, H);
    if (lift < 1) {
      const z = W / view.w;
      c.save();
      c.translate(-(view.cx - view.w / 2) * z, (lift - 1) * (view.cy - view.h / 2) * z + lift * H * 1.04);
      c.scale(z, z);
      for (const l of this.layers) { c.save(); if (l.depth) this.move(parallax(l.depth, view)); c.drawImage(l.pic, -60, -60, 1120, 740); c.restore(); }
      if (table) c.drawImage(table, 300, 480, 400, 130);
      props.forEach((i, n) => { c.save(); c.globalAlpha = i.o; c.translate(i.x, i.y); c.rotate((i.turn * Math.PI) / 180); c.scale(i.s * i.wide, i.s / i.wide); c.drawImage(objects[n], ...PROP); c.restore(); });
      cast.forEach((f) => f());
      c.restore();
    }
    if (lift > 0) {
      c.save();
      c.translate(0, (lift - 1) * H * 1.08);
      c.drawImage(this.back, 0, 0, W, 700);
      board.arrows.forEach((a) => this.arrow(a));
      board.things.forEach((i, n) => this.thing(i, things[n]));
      c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
        if (lit) { const h = halo(lit, t, film.still); c.save(); c.translate(h.x, h.y); c.rotate((h.turn * Math.PI) / 180); c.scale(h.size, h.size); c.drawImage(light, -GLOW, -GLOW, GLOW * 2, GLOW * 2); c.restore(); }
        speakers.forEach((f) => f()); c.restore();
      c.drawImage(this.front, 0, 0, W, 700);
      c.restore();
    }
    if (cue) this.bubble(cue, view, people);
    if (t < 2.5) this.card(clamp((2.5 - t) / 0.6), film.head.title, film.head.topic);
    const out = film.reel.end ? clamp((t - film.reel.end) / 0.9) : 0;
    if (out) this.card(out, 'The end');
  }

  // Whose film it is, in the top left corner
  mark(text) {
    const { c, k } = this;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.globalAlpha = 0.8;
    this.words(text, 20, 32, { font: `800 17px ${FACE}`, fill: '#FFF', align: 'left', edge: INK, width: 4 });
    c.globalAlpha = 1;
  }

  // parallax() speaks CSS: "translate(1px, 2px) scale(3)", in any order
  move(css) {
    for (const [, what, args] of css.matchAll(/(\w+)\(([^)]*)\)/g)) {
      const [a, b] = args.split(',').map(parseFloat);
      if (what === 'scale') this.c.scale(a, b ?? a); else this.c.translate(what === 'translateY' ? 0 : a, what === 'translateY' ? a : b || 0);
    }
  }

  words(text, x, y, { font, fill, align = 'center', edge, width = 0 }) {
    const { c } = this;
    c.font = font; c.textAlign = align; c.textBaseline = 'alphabetic';
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.lineJoin = 'round'; c.strokeText(text, x, y); }
    c.fillStyle = fill; c.fillText(text, x, y);
  }

  thing(i, pic) {
    const { c } = this, s = Math.max(0.001, i.s) * 160;
    c.globalAlpha = i.o;
    c.drawImage(pic, i.x - s / 2, i.y - s / 2, s, s);
    wrap(i.label).forEach((row, n) => row && this.words(row, i.x, i.y + 58 * i.size + 25 + n * 25, { font: `800 24px ${FACE}`, fill: INK, edge: '#FFFAEE', width: 7 }));
    c.globalAlpha = 1;
  }

  arrow(a) {
    const { c } = this, q = a.k, mix = (m, n) => m + (n - m) * q; // the first part of the curve
    const x1 = mix(a.x0, a.mx), y1 = mix(a.y0, a.my), x2 = mix(x1, mix(a.mx, a.x1)), y2 = mix(y1, mix(a.my, a.y1));
    c.globalAlpha = a.o; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(a.x0, a.y0); c.quadraticCurveTo(x1, y1, x2, y2);
    for (const [stroke, w] of [[INK, 13], ['#C8303A', 6]]) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); }
    if (q > 0.85) { c.beginPath(); arrowHead(a).forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.strokeStyle = INK; c.lineWidth = 4; c.fillStyle = '#C8303A'; c.fill(); c.stroke(); }
    c.globalAlpha = a.o * q;
    const list = wrap(a.label, 10);
    list.forEach((row, n) => row && this.words(row, a.lx, a.ly + (a.up ? n - list.length + 1 : n + 0.9) * 20, { font: `800 19px ${FACE}`, fill: '#A31621', edge: '#FFFAEE', width: 7 }));
    c.globalAlpha = 1;
  }

  bubble(cue, view, people) {
    const { c } = this, e = 23, said = !!cue.who, up = cue.sky && said, seats = up ? above(this.film.reel, cue.t0) : [], both = seats.length > 1, name = said ? this.film.looks[cue.who].name : '';
    c.font = `${said ? 600 : 'italic 500'} ${e}px ${FACE}`;
    const list = rows(c, cue.text, (both ? 600 : up ? 720 : 800) - e * 2.4), w = Math.max(...list.map((r) => c.measureText(r).width), 60) + e * 2.44, h = e * (1.36 + 1.28 * list.length + (said ? 0.97 : 0));
    const x = (up && !both ? 590 : 500) - w / 2, y = H - 22 - h;
    c.beginPath(); c.roundRect(x + e * 0.11, y + e * 0.11, w - e * 0.22, h - e * 0.22, [e, e * 1.15, e * 0.95, e * 1.1]);
    c.fillStyle = said ? '#FFFDF6' : INK; c.strokeStyle = said ? INK : '#F2B01E'; c.lineWidth = e * 0.22; c.lineJoin = 'miter';
    c.fill(); c.stroke();
    if (said) { // the tail points at whoever is speaking
      const who = people.find((a) => a.id === cue.who), at = up ? (seats[1]?.id === cue.who ? x + w - e * 2.2 : x + e * 2.2) : !who ? x + e * 2.2 : Math.max(x + 34, Math.min(x + w - 34, ((who.x - view.cx + view.w / 2) * W) / view.w));
      c.beginPath(); c.moveTo(at - e * 0.62, y + e * 0.2); c.lineTo(at, y - e * 0.42); c.lineTo(at + e * 0.62, y + e * 0.2); c.fill();
      c.beginPath(); c.moveTo(at - e * 0.6, y + e * 0.13); c.lineTo(at, y - e * 0.46); c.lineTo(at + e * 0.6, y + e * 0.13); c.stroke();
      this.words(name, x + w / 2, y + e * 1.3, { font: `800 ${e * 0.76}px ${FACE}`, fill: '#B5382A' });
    }
    list.forEach((r, n) => this.words(r, x + w / 2, y + e * ((said ? 2.45 : 1.55) + n * 1.28), { font: `${said ? 600 : 'italic 500'} ${e}px ${FACE}`, fill: said ? INK : '#FFF3D6' }));
  }

  card(o, title, under) {
    const { c } = this;
    c.globalAlpha = o;
    c.fillStyle = INK; c.fillRect(0, 0, W, H); c.fillStyle = '#F2B01E'; c.fillRect(0, 0, W, H); c.fillStyle = INK; c.fillRect(9, 9, W - 18, H - 18); c.fillStyle = '#8E1F17'; c.fillRect(13, 13, W - 26, H - 26);
    c.font = `400 84px ${SHOW}`;
    const list = rows(c, title, 860);
    c.font = `500 26px ${FACE}`;
    const more = under ? rows(c, under, 800) : [], tall = (under ? 32 : 0) + list.length * 86 + more.length * 33;
    let y = (H - tall) / 2;
    if (under) this.words('A new story', 500, (y += 23), { font: `600 23px ${FACE}`, fill: RICE });
    y += 10;
    for (const r of list) this.words(r, 500, (y += 82), { font: `400 84px ${SHOW}`, fill: GOLD });
    y += 14;
    for (const r of more) this.words(r, 500, (y += 33), { font: `500 26px ${FACE}`, fill: RICE });
    c.globalAlpha = 1;
  }

  rays(t, a, b) {
    const { c } = this;
    c.save(); c.translate(500, 341); c.rotate((t / 60) * Math.PI * 2);
    c.fillStyle = a; c.fillRect(-900, -900, 1800, 1800); c.fillStyle = b;
    for (let i = 0; i < 20; i++) { const s = ((i * 18 + 9) * Math.PI) / 180, e = s + Math.PI / 20; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(s) * 1100, -Math.cos(s) * 1100); c.lineTo(Math.sin(e) * 1100, -Math.cos(e) * 1100); c.fill(); }
    c.restore();
  }

  // The opening titles, the same as titles.js shows them. t: the clock that `at` was made with
  async opening(t) {
    const { c, k, titles: { cast, at, crew, pairs, last, beat: BEAT } } = this, big = (s, x, y, size, align) => this.words(s, x, y, { font: `400 ${size}px ${SHOW}`, fill: GOLD, align, edge: INK, width: 9 });
    const i = at.cast.findLastIndex((x) => t >= x);
    if (t >= at.crew[0]) {
      const n = at.crew.findLastIndex((x) => t >= x), [job, who] = crew[n], flip = n % 2;
      c.setTransform(k, 0, 0, k, 0, 0);
      this.layers.forEach((l, j) => { c.save(); c.translate(-(t - at.crew[0]) * (4 + j * 5) + 500, 310); c.scale(1.12, 1.12); c.drawImage(l.pic, -560, -370, 1120, 740); c.restore(); });
      c.fillStyle = 'rgba(22,10,42,.62)'; c.fillRect(0, 0, W, H);
      this.words(job, flip ? 920 : 80, 272, { font: `600 31px ${FACE}`, fill: RICE, align: flip ? 'right' : 'left' });
      c.font = `400 80px ${SHOW}`;
      return rows(c, who, 840).forEach((r, j) => big(r, flip ? 920 : 80, 362 + j * 80, 80, flip ? 'right' : 'left'));
    }
    if (i < 0) {
      c.setTransform(k, 0, 0, k, 0, 0);
      this.rays(t, '#7C0F1B', '#A31621');
      big('Upakatha', 500, 350, 170);
      return this.words('presents', 500, 412, { font: `600 40px ${FACE}`, fill: RICE });
    }
    const { id, credit, voice } = cast[i], look = this.film.looks[id], b = (t - at.cast[i]) / BEAT, take = b < 0.75 ? 0 : b < 1.5 ? 1 : 2, flip = i % 2, named = b > 2.3, hit = b - [0, 0.75, 1.5][take];
    const [turn, pose] = [[-1, 'think'], [1, 'neutral'], [0, last[id] || 'explain']][take], pic = await this.person(look, pose, turn, 0, false);
    const zoom = (named ? 1.02 : [1.1, 1.45, 1.85][take]) + Math.min(0.2, hit * 0.035), slide = named ? 1 - (1 - clamp(((b - 2.3) * BEAT) / 0.22)) ** 3 : 0, u = 480 / 420;
    c.setTransform(k, 0, 0, k, 0, 0);
    this.rays(t, ...pairs[i % 4]);
    c.save();
    c.translate(500 + slide * (flip ? 230 : -230), 332 - (named ? 0 : [0.02, 0.07, 0.11][take] * 640));
    c.scale(zoom, zoom);
    c.drawImage(pic, -240 + AROUND[0] * u, -192 + (AROUND[1] + 20) * u, AROUND[2] * u, AROUND[3] * u);
    c.restore();
    const flash = Math.max(0, 0.75 - hit * 3.2);
    if (flash) { c.globalAlpha = flash; c.fillStyle = RICE; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (!named) return;
    c.globalAlpha = clamp(((b - 2.3) * BEAT) / 0.15);
    c.font = `600 31px ${FACE}`;
    const size = Math.min(100, 690 / look.name.length), list = rows(c, credit, 440), x = flip ? 490 : 510, side = flip ? 'right' : 'left';
    let y = 310 - (size + list.length * 37 + 50) / 2;
    big(look.name, x, (y += size * 0.85), size, side);
    y += 16;
    for (const r of list) this.words(r, x, (y += 37), { font: `600 31px ${FACE}`, fill: RICE, align: side });
    this.words(`Voiced by ${voice}`, x, y + 38, { font: `600 19px ${FACE}`, fill: RICE, align: side });
    c.globalAlpha = 1;
  }
}
