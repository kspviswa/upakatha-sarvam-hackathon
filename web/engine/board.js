// board.js: what appears in the cloud while somebody explains. The model says which things, what
// they are called and what points at what. This works out where everything goes and when, so that
// each thing pops up on the word that names it. Pure: at(t) is always the same picture.
import { THINGS } from './things.js';

const ALSO = { k8s: 'kubernetes', whale: 'docker', user: 'person', users: 'people', attacker: 'thief', hacker: 'thief', villain: 'thief', model: 'brain', llm: 'brain', ai: 'brain', agent: 'robot', message: 'letter', request: 'letter', response: 'letter', encrypted_message: 'locked_letter', password: 'key', secret: 'key', padlock: 'lock', website: 'app', program: 'app', computer: 'laptop', cluster: 'machines', servers: 'machines', node: 'server', nodes: 'machines', data: 'database', search: 'magnifier', tokens: 'words', token: 'ticket', error: 'crash', check: 'tick', book: 'library', books: 'library', file: 'document', endpoint: 'door', gate: 'door', network: 'internet', web: 'internet' };
const MOST = 4; // things in the cloud at once
const POP = 0.45, GLIDE = 0.55, FADE = 0.3;
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (k) => { const v = clamp(k); return v * v * (3 - 2 * v); };
const back = (k) => { const v = clamp(k) - 1; return 1 + 2.4 * v ** 3 + 1.4 * v ** 2; }; // a little too big, then right

// "a server 2" -> "server#2". Null when there is no such drawing.
export function kindOf(name) {
  const raw = String(name ?? '').toLowerCase().trim().replace(/^(a|an|the)\s+/, '').replace(/[\s-]+/g, '_');
  const [, base, no] = ALSO[raw] ? [0, raw, ''] : raw.match(/^(.*?)[_#]?(\d?)$/);
  const kind = [base, ALSO[base], base.replace(/s$/, ''), `${base}s`].find((k) => k && Object.hasOwn(THINGS, k));
  return kind ? kind + (no > 1 ? `#${no}` : '') : null;
}
const short = (s, most = 4) => String(s ?? '').replace(/["“”.]/g, '').trim().split(/\s+/).slice(0, most).join(' ');

const SIGNS = ['tick', 'cross', 'lock', 'open_lock', 'crash', 'question', 'clock', 'fast'];
// only these look right with something inside them
const ROOMY = ['container', 'containers', 'docker', 'image', 'pod', 'kubernetes', 'server', 'machines', 'laptop', 'phone', 'cloud', 'database', 'app', 'big_model', 'small_model', 'robot', 'chat', 'document', 'certificate', 'letter', 'locked_letter', 'part', 'library', 'map_of_meaning', 'shield'];
const roomy = (id) => ROOMY.includes(id.split('#')[0]);
const THINKS = /^(is|are|asks?|says?|means?|mis\w*|thinks?|wonders?|believes?|guesses|with|and|of|from|by|as|like)\b/;
const HOLDS = /^(holds?|contains?|has|packs?|packages?|wraps?|carries|includes?|stores?|keeps?|bundles?|isolates?|encloses?)\b/;
const INSIDE = /^((is|are|sits?|lives?|runs?|goes|stored|kept|packed)\s+)?(in|inside|within|on|into)\b/;

// What the model says, "who does what to what", becomes things to draw, each on the word that names it.
// show: [[id, "does what", id], [id, "is", sign], [id]]. names: what each thing is called.
export function sketch(show, given, text) {
  // names as people write them. "Plain part" is no name at all
  const names = Object.fromEntries(Object.entries(given || {}).map(([k, v]) => [k, String(v).replace(/_/g, ' ').trim()]).filter(([, v]) => !/^(a )?(plain )?(part|box)$/i.test(v)));
  const low = ` ${text.toLowerCase()} `, draw = [], put = new Set();
  // a part that has a name but no drawing of its own is a plain box
  // and a plain box without a name says nothing, so it stays out
  const blank = (id) => /^part(#|$)/.test(id || '') && !Object.keys(names || {}).some((n) => kindOf(n) === id);
  const known = (k) => (blank(kindOf(k)) ? null : kindOf(k)) || (names?.[k] ? `part#${String(k).toLowerCase().replace(/\W+/g, '_')}` : null);
  const called = (id) => short(Object.entries(names || {}).find(([k]) => known(k) === id)?.[1] || (id.includes('#') ? '' : id.replace(/_/g, ' ')), 3);
  const find = (list) => list.map((w) => w.toLowerCase()).filter((w) => w.length > 2).sort((x, y) => y.length - x.length).find((w) => low.includes(w));
  const see = (id, inside) => { if (put.has(id) && !inside) return; put.add(id); const label = called(id); draw.push({ op: 'put', id, label, inside, on: find([label, ...label.split(' '), ...id.split(/[_#]/)]) }); };
  for (const row of [show].flat(1)) {
    const [a, does, b] = Array.isArray(row) ? row : [row], one = known(a), two = known(b), verb = String(does || '').toLowerCase().replace(/_/g, ' ').trim();
    if (!one) continue;
    if (!two) { see(one); continue; }
    if (SIGNS.includes(two) && !(two in (names || {}))) { see(one); draw.push({ op: 'mark', id: one, as: two, on: find(verb.split(' ')) }); continue; }
    if (one === two || THINKS.test(verb)) { see(one); if (!/^(is|are|asks?|says?|mis)/.test(verb)) see(two); continue; }
    if (HOLDS.test(verb) && roomy(one)) { see(one); see(two, one); continue; }
    if (INSIDE.test(verb) && roomy(two)) { see(two); see(one, two); continue; }
    see(one); see(two);
    draw.push({ op: 'arrow', from: one, to: two, label: short(verb, 3), on: find(verb.split(' ').map((w) => w.replace(/(es|s|ed|ing)$/, ''))) });
  }
  return draw.slice(0, 8);
}

export class Board {
  constructor() { this.things = []; this.arrows = []; }

  live() { return this.things.filter((i) => i.died === undefined); }
  find(id) { return this.live().find((i) => i.id === id && !i.markOf); }

  // One spoken line. draw: what mend() returned.
  push({ draw = [], text = '', en = '' }, start, seconds) {
    // a new picture, when nothing in it is there already
    const ids = draw.flatMap((d) => [d.id, d.from, d.to]).filter(Boolean);
    if (ids.length && !ids.some((id) => this.find(id))) this.clear(start - 0.15);
    this.since = start - 0.1; // whatever this line brings in stays for the whole line
    // in a translated line, technical words are still in English. If one isn't, the English line says when.
    const place = (word) => [text, en].map((s) => s.toLowerCase().indexOf(word) / Math.max(1, s.length)).find((k) => k >= 0) ?? -1, n = draw.length;
    let last = 0;
    draw.forEach((d, i) => {
      const at = d.on ? place(String(d.on).toLowerCase().trim()) : -1, even = ((i + 0.15) / (n + 0.4)) * 0.85;
      // on its word; otherwise soon after the one before
      last = at < 0 ? Math.min(0.88, Math.max(even, last + 0.06)) : at;
      this.act(d, start + Math.max(0.05, last * seconds * 0.96 - 0.12));
    });
  }

  act(d, t) {
    if (d.op === 'put') return this.put(d.id, d.label, t, d.inside);
    if (d.op === 'take') { const i = this.find(d.id); return i && this.drop(i, t); }
    if (d.op === 'mark') {
      const of = this.find(d.id) || this.put(d.id, '', t);
      for (const m of this.live()) if (m.markOf === of) m.died = t;
      return this.things.push({ id: `mark${this.things.length}`, kind: d.as, markOf: of, born: Math.max(t, of.born + 0.3), path: [] });
    }
    // an arrow goes to the outermost thing, and there is one at a time in each direction
    const outer = (i) => (i.inside ? outer(i.inside) : i), from = outer(this.find(d.from) || this.put(d.from, '', t)), to = outer(this.find(d.to) || this.put(d.to, '', t));
    if (from === to) return null;
    const same = this.arrows.find((a) => a.died === undefined && a.from === from && a.to === to);
    if (same) { if (!d.label || same.label === d.label) return null; same.died = Math.max(t, same.born); }
    return this.arrows.push({ from, to, label: d.label, born: Math.max(t, from.born + 0.3, to.born + 0.3) });
  }

  put(id, label, t, inside) {
    let i = this.find(id);
    if (i) { i.label ||= label; return i; } // a thing keeps its first name, and its place
    const holder = inside && inside !== id ? this.find(inside) || this.put(inside, '', t) : undefined;
    const free = this.live().filter((o) => !o.inside && !o.markOf);
    // too many: the oldest one that nothing points at makes room
    if (!holder && free.length >= MOST) this.drop(free.find((o) => o.born < this.since && !this.arrows.some((a) => a.died === undefined && (a.from === o || a.to === o))) || free[0], t);
    // the others step aside first
    i = { id, kind: id.split('#')[0], label, inside: holder, born: holder ? Math.max(t, holder.born + 0.35) : t + (free.length ? 0.28 : 0), path: [] };
    this.things.push(i);
    this.lay(t);
    return i;
  }

  drop(i, t) {
    for (const o of this.live()) if (o === i || o.inside === i || o.markOf === i) o.died = t;
    for (const a of this.arrows) if (a.died === undefined && (a.from === i || a.to === i)) a.died = t;
    this.lay(t);
  }

  clear(t) { for (const o of [...this.things, ...this.arrows]) if (o.died === undefined) o.died = Math.max(t, o.born); }

  // Up to four in a row, then two rows, left to right in the order they were named.
  lay(t) {
    const top = this.live().filter((i) => !i.inside && !i.markOf), n = top.length, rows = n > 4 ? 2 : 1, cols = Math.ceil(n / rows);
    const cell = [0, 0, 330, 280, 208][cols], s = rows === 2 ? 0.84 : [0, 1.75, 1.4, 1.2, 0.98][n];
    top.forEach((i, k) => {
      const row = Math.floor(k / cols), inRow = row ? n - cols : cols;
      this.glide(i, t, 500 + ((k % cols) - (inRow - 1) / 2) * cell, rows === 2 ? 142 + row * 168 : 212, s);
    });
  }

  glide(i, t, x, y, s) {
    const last = i.path.at(-1);
    if (last && last.x === x && last.y === y && last.s === s) return;
    i.path.push({ t, x, y, s, from: last ? this.spot(i, t) : null });
  }

  spot(i, t) {
    let p = i.path[0];
    for (const q of i.path) if (q.t <= t) p = q;
    if (!p.from) return p;
    const k = ease((t - p.t) / GLIDE);
    return { x: p.from.x + (p.x - p.from.x) * k, y: p.from.y + (p.y - p.from.y) * k, s: p.from.s + (p.s - p.from.s) * k };
  }

  where(i, t) {
    if (i.markOf) { const h = this.where(i.markOf, t); return { x: h.x + 46 * h.s, y: h.y - 44 * h.s, s: h.s * 0.42 }; }
    if (!i.inside) { const p = this.spot(i, t); return { ...p, s: p.s * (1 + 0.16 * ease((t - Math.min(...this.things.filter((c) => c.inside === i).map((c) => c.born), Infinity)) / GLIDE)) }; }
    const h = this.where(i.inside, t), all = this.things.filter((c) => c.inside === i.inside && c.born <= t && !(c.died <= t)), k = all.indexOf(i);
    return { x: h.x + (k < 0 ? 0 : k - (all.length - 1) / 2) * 44 * h.s, y: h.y + 2, s: h.s * (all.length > 1 ? 0.38 : 0.5) };
  }

  at(t) {
    const seen = (o) => t >= o.born && t < (o.died ?? Infinity) + FADE, fade = (o) => 1 - clamp((t - (o.died ?? Infinity)) / FADE);
    const order = (i) => (i.markOf ? 2 : i.inside ? 1 : 0);
    const things = this.things.filter(seen).sort((a, b) => order(a) - order(b)).map((i) => {
      const p = this.where(i, t);
      return { key: `${i.id}@${i.born.toFixed(2)}`, kind: i.kind, label: i.inside || i.markOf ? '' : i.label, x: p.x, y: p.y + Math.sin(t * 1.3 + i.born * 5) * 2.2, s: p.s * back((t - i.born) / POP), size: p.s, o: fade(i) };
    });
    const arrows = this.arrows.filter(seen).map((a) => {
      const p = this.where(a.from, t), q = this.where(a.to, t), dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      const flat = Math.abs(dy) < 40, far = flat && this.things.some((i) => i !== a.from && i !== a.to && !i.inside && !i.markOf && seen(i) && Math.abs(this.where(i, t).y - p.y) < 40 && (this.where(i, t).x - p.x) * (this.where(i, t).x - q.x) < 0);
      const returns = this.arrows.some((b) => b !== a && b.from === a.to && b.to === a.from && b.born <= a.born);
      const bend = far ? -112 * p.s : returns ? 50 : 0, r = far ? 0 : 1, gap = 62;
      const x0 = p.x + ux * (gap * p.s + 6) * r, y0 = p.y + uy * (gap * p.s + 6) * r + (far ? -58 * p.s : returns ? 24 : 0);
      const x1 = q.x - ux * (gap * q.s + 12) * r, y1 = q.y - uy * (gap * q.s + 12) * r + (far ? -62 * q.s : returns ? 24 : 0);
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + bend;
      return { key: `${a.from.id}>${a.to.id}@${a.born.toFixed(2)}`, x0, y0, mx, my, x1, y1, k: ease((t - a.born) / 0.5), o: fade(a), label: a.label, lx: mx, ly: far ? (y0 + y1) / 2 + bend * 0.62 - 12 : returns ? my + 6 : my - 18, up: !returns };
    });
    return { things, arrows };
  }
}
