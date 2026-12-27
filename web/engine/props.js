// props.js: the objects of a story, on a low stone bench between the people. They are drawn with the same pen as
// everything else, and do only a few things: appear, disappear (or go into something), open, close, break and glow.
// The model picks an object and what it does; where it stands and how it moves is decided here. Pure.
import { Pen, spline, ellipse, hash, INK } from './ink.js';

const CLAY = '#C4643A', DARK = '#3A1810', WOOD = '#A9602B', GOLD = '#F6B21A', RICE = '#FFF6E2', RED = '#C8303A', STONE = '#D9B98C';
const sharp = (pts, k = 8) => spline(pts.flatMap((q) => [q, q]), true, k);
const box = (x0, y0, x1, y1) => sharp([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const shift = (f, n) => ((f + n) % 3) - 1; // three drawings, one after the other: things that flicker

// Each stands on 0,0 and goes up from there. top: how high something else can stand on it. wide: half its width.
export const PROPS = {
  pot: { about: 'a cooking pot with food in it', can: ['break', 'glow'], wide: 50, draw(p, { broken }, f) {
    if (broken) for (const [x, y, r, n] of [[-20, -92, 11, 0], [4, -108, 14, 1], [24, -88, 10, 2]]) p.blob(ellipse(x + shift(f, n) * 5, y - shift(f, n) * 6, r, r * 0.9), '#8D8580', 3);
    p.blob(spline([[-26, 0], [-46, -20], [-46, -44], [-28, -60], [28, -60], [46, -44], [46, -20], [26, 0]], true, 9), CLAY, 5);
    p.blob(ellipse(0, -62, 35, 10), '#E08A55', 4.4);
    p.blob(ellipse(0, -63, 26, 6), broken ? DARK : RICE, 2.6);
    if (broken) { p.stroke([[-6, -52], [4, -38], [-6, -26], [6, -10]], 5, INK, 0.5); p.stroke([[4, -38], [18, -32]], 4, INK, 0.4); p.blob(spline([[18, -62], [32, -58], [33, -30], [27, -22], [22, -32]], true, 7), DARK, 0); }
    else { p.stroke([[-33, -34], [0, -28], [33, -34]], 5, GOLD, 0.7); p.stroke([[-36, -44], [-34, -22]], 4.4, '#F0A878', 0.4); }
  } },
  fire: { about: 'a small cooking fire', can: ['glow'], top: 40, wide: 50, draw(p, _, f) {
    p.blob(spline([[-24, -8], [-30, -34], [-16 + shift(f, 0) * 4, -58], [-8, -44], [2 + shift(f, 1) * 5, -76], [12, -46], [20 + shift(f, 2) * 4, -60], [30, -32], [24, -8]], true, 6), '#F2664F', 4);
    p.blob(spline([[-12, -8], [-14, -28], [shift(f, 2) * 4, -50], [14, -28], [12, -8]], true, 6), '#F8B823', 0);
    for (const s of [-1, 1]) p.blob(sharp([[s * 50, 0], [s * 46, -40], [s * 28, -40], [s * 22, 0]], 6), '#9A4A2C', 4.4);
    p.blob(box(-34, -10, 34, 0), '#6E3520', 3.6);
  } },
  scroll: { about: 'a scroll with something written on it', can: ['break', 'glow'], wide: 42, draw(p, { broken }) {
    p.blob(box(-32, -92, 32, -10), RICE, 4.6);
    for (const [i, y] of [-76, -62, -48, -34].entries()) p.stroke([[-21, y], [i % 2 ? 12 : 21, y]], 4.4, '#8E6A4A', 0.8);
    if (broken) p.blob(sharp([[-8, -94], [8, -94], [2, -66], [8, -40], [0, -8], [-6, -38], [-3, -64]], 5), DARK, 2);
    for (const y of [-94, -8]) { p.blob(box(-40, y - 7, 40, y + 7), WOOD, 4.4); for (const s of [-1, 1]) p.dot(s * 41, y, 6, GOLD); }
  } },
  grain: { about: 'a sack of grain, or any raw food that goes into a dish', can: ['break', 'glow'], wide: 42, draw(p, { broken }) {
    p.blob(spline([[-34, 0], [-42, -36], [-28, -72], [-14, -84], [14, -84], [28, -72], [42, -36], [34, 0]], true, 8), '#E8D3A2', 5);
    p.blob(spline([[-14, -84], [-24, -102], [0, -96], [24, -102], [14, -84]], true, 7), '#F1DFBD', 4.4);
    p.stroke([[-18, -82], [0, -78], [18, -82]], 7, '#A8623A', 0.8);
    for (const [x, y] of [[-10, -42], [6, -48], [0, -30], [15, -34], [-18, -28]]) p.blob(ellipse(x, y, 5, 3.4), GOLD, 2);
    if (broken) p.stroke([[-4, -66], [6, -44], [-4, -20]], 6, INK, 0.5);
  } },
  chest: { about: 'a wooden chest with a lid, closed when it appears', can: ['open', 'close', 'break', 'glow'], wide: 66, draw(p, { open, broken, lit }) {
    if (open) { p.blob(spline([[-60, -54], [-60, -54], [-56, -104], [-40, -118], [40, -118], [56, -104], [60, -54], [60, -54]], true, 8), '#7D4420', 5); p.blob(box(-62, -64, 62, -48), DARK, 4); }
    p.blob(box(-62, -56, 62, 0), WOOD, 5);
    if (!open) { p.blob(spline([[-64, -54], [-64, -54], [-60, -82], [-42, -94], [42, -94], [60, -82], [64, -54], [64, -54]], true, 8), '#BF7234', 5); }
    for (const x of [-40, 40]) p.blob(box(x - 6, open ? -54 : -90, x + 6, -2), GOLD, 3);
    p.stroke([[-24, -26], [24, -26]], 4, '#7D4420', 0.8);
    if (!open) { p.blob(ellipse(0, -52, 15), lit ? '#FFE27A' : RED, 4); p.blob(ellipse(0, -52, 7), lit ? '#FFFFFF' : '#8E1F28', 0); }
    if (broken) p.stroke([[-14, -88], [-2, -62], [-14, -40], [2, -8]], 6, INK, 0.5);
  } },
};
export const ACTS = ['appear', 'disappear', 'open', 'close', 'break', 'glow'];
export const AROUND = [-110, -170, 220, 190]; // the box every drawing fits in

const kept = new Map();
export const FLICKERS = (i) => i.kind === 'fire' || (i.kind === 'pot' && i.state.broken);
export const artOf = (i) => `${i.kind}/${+!!i.state.open}${+!!i.state.broken}${+!!i.state.lit}/${i.frame}`;
export function art(i) {
  const key = artOf(i);
  if (!kept.has(key)) {
    const p = new Pen(hash(i.kind), { wobble: 0.9 });
    if (i.state.lit) p.raw('<defs><radialGradient id="lit"><stop offset="0" stop-color="#FFE98A"/><stop offset=".55" stop-color="#FFD24A" stop-opacity=".6"/><stop offset="1" stop-color="#FFC020" stop-opacity="0"/></radialGradient></defs><circle cx="0" cy="-50" r="108" fill="url(#lit)"/>');
    PROPS[i.kind].draw(p, i.state, i.frame);
    kept.set(key, p.toString());
  }
  return kept.get(key);
}

export const SHELF = 498; // how high the top of the bench is
export function bench() {
  const p = new Pen(41);
  for (const x of [376, 624]) p.blob(box(x - 24, SHELF + 12, x + 24, 592), '#B58E62', 5);
  p.blob(box(330, SHELF - 2, 670, SHELF + 24), STONE, 5);
  p.stroke([[346, SHELF + 7], [500, SHELF + 5], [640, SHELF + 7]], 4, '#F0DAB4', 0.6);
  return p.toString();
}

const SPOTS = [402, 598, 500], POP = 0.38, HOP = 0.6;
export class Props {
  constructor() { this.items = []; }
  here(id) { return this.items.findLast((i) => i.id === id && i.t1 === Infinity); }

  // One object does one thing at time t. Returns where, so that the camera can look.
  act({ id, kind, act, on, into }, t) {
    let i = this.here(id);
    if (act === 'appear') {
      if (i || !PROPS[kind]) return null;
      const under = PROPS[this.here(on)?.kind]?.top ? this.here(on) : null, standing = this.items.filter((o) => o.t1 === Infinity && !o.under);
      let x = under ? under.x : SPOTS.find((s) => !standing.some((o) => o.x === s));
      if (x === undefined) { // no room: what is broken goes first, then what has been there longest
        const old = standing.find((o) => o.states.at(-1).broken) || standing[0];
        for (const o of this.items) if (o === old || (o.under === old && o.t1 === Infinity)) o.t1 = t;
        x = old.x;
      }
      i = { id, kind, key: `${id}:${this.items.length}`, x, y: SHELF - (under ? PROPS[under.kind].top : 0), under, t0: t, t1: Infinity, states: [{ t }], moved: [] };
      this.items.push(i);
      return i;
    }
    if (!i) return null;
    if (act === 'disappear') {
      const box = this.here(into);
      for (const o of this.items) if (o === i || (o.under === i && o.t1 === Infinity)) { o.t1 = t; if (box && box !== o) o.into = box; }
      return box || i;
    }
    if (!PROPS[i.kind].can.includes(act)) return null;
    const was = i.states.at(-1);
    i.states.push({ ...was, t, ...{ open: { open: true, lit: false }, close: { open: false }, break: { broken: true }, glow: { lit: true } }[act] });
    i.moved.push({ t, act });
    return i;
  }

  // Everything to draw at time t, from back to front.
  at(t, still) {
    return this.items.flatMap((i) => {
      const gone = t - i.t1, age = t - i.t0;
      if (age < 0 || gone > (i.into ? HOP : 0.25)) return [];
      let { x, y } = i, s = 1, o = 1, turn = 0, wide = 1;
      if (age < POP && !still) { const k = age / POP - 1; s = 1 + 2.7 * k ** 3 + 1.7 * k * k; o = Math.min(1, age / 0.1); }
      if (gone > 0) {
        if (i.into && !still) { const k = gone / HOP; x += (i.into.x - x) * k; y += (i.into.y - 40 - y) * k - Math.sin(k * Math.PI) * 95; s = 1 - 0.55 * k ** 2; o = Math.min(1, (1 - k) * 6); } else o = Math.max(0, 1 - gone / 0.25);
      }
      const m = i.moved.findLast((n) => n.t <= t), since = m ? t - m.t : 9;
      if (since < 0.5 && !still) { const q = (1 - since / 0.5) ** 2; if (m.act === 'break') turn = Math.sin(since * 46) * 7 * q; else wide = 1 + 0.12 * q * Math.cos(since * 16); }
      const state = i.states.findLast((n) => n.t <= t) || i.states[0], seen = { key: i.key, kind: i.kind, state, x, y, s: Math.max(0.001, s), wide, o, turn, frame: 0 };
      if (FLICKERS(seen) && !still) seen.frame = Math.floor(t * 6) % 3;
      return [seen];
    });
  }
}

// Puts right what the model asked for: only known objects, doing what they can do, and nothing that isn't there.
// A chest opens before things go in. When the bench is full, what the story has finished with makes room.
// Returns the objects there from the start, and changes the acts of each beat in place.
export function tidy(start, beats) {
  const name = (v) => (typeof v === 'string' ? v.toLowerCase().trim() : undefined), kindOf = (o) => name(o.kind) || name(o.id)?.replace(/\W*\d+$/, '');
  const rows = beats.filter((b) => b.do === 'prop'), here = new Map(); // id -> { kind, on, open }
  for (const b of rows) b.acts = [b.acts].flat().filter(Boolean).map((o) => ({ ...o, id: name(o.id) || kindOf(o), act: name(o.act), into: name(o.into), on: name(o.on) }));
  const later = (id, n, k) => rows.some((b, i) => b.acts.some((o, j) => (i > n || (i === n && j > k)) && (o.id === id || o.into === id)));
  const add = (o) => {
    const kind = kindOf(o);
    if (!PROPS[kind] || here.has(o.id)) return null;
    const on = PROPS[here.get(o.on)?.kind]?.top && o.on;
    here.set(o.id, { kind, on });
    return { id: o.id, kind, act: 'appear', ...(on && { on }) };
  };
  const first = [start].flat().filter(Boolean).map((o) => ({ ...o, id: name(o.id) || kindOf(o), on: name(o.on) })), fire = first.find((o) => kindOf(o) === 'fire');
  const set = first.sort((a, b) => (kindOf(b) === 'fire') - (kindOf(a) === 'fire')).map((o) => add(kindOf(o) === 'pot' && fire ? { ...o, on: fire.id } : o)).filter(Boolean).slice(0, 4);
  rows.forEach((b, n) => {
    b.acts = b.acts.flatMap((o, k) => {
      const { id, act, into } = o, it = here.get(id);
      if (act === 'appear') {
        const standing = [...here].filter(([, v]) => !v.on).map(([i]) => i), full = !here.has(id) && PROPS[kindOf(o)] && !here.has(o.on) && standing.length >= SPOTS.length;
        const old = full && standing.find((i) => !later(i, n, k) && ![...here].some(([j, v]) => v.on === i && later(j, n, k)));
        if (old) for (const [j, v] of here) if (j === old || v.on === old) here.delete(j);
        const come = add(o);
        return come ? [...(old ? [{ id: old, act: 'disappear' }] : []), come] : [];
      }
      if (!ACTS.includes(act) || !it) return [];
      if (act === 'disappear') {
        const box = into !== id && here.get(into), opens = box && PROPS[box.kind].can.includes('open');
        for (const [j, v] of here) if (j === id) here.delete(j); else if (v.on === id && !opens) here.delete(j); else if (v.on === id) v.on = undefined;
        if (!opens) return [{ id, act }];
        const shut = !box.open; box.open = true;
        return [...(shut ? [{ id: into, act: 'open' }] : []), { id, act, into }];
      }
      if (!PROPS[it.kind].can.includes(act)) return [];
      if (act === 'open') it.open = true;
      if (act === 'close') { if (!it.open) return []; it.open = false; }
      return [{ id, act }];
    }).slice(0, 9);
  });
  return set;
}
