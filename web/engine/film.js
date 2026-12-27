// film.js: plays a script. The reel (stage.js) says what every moment looks like; this file
// draws that moment, plays the voices, and keeps the clock. Pausing stops the clock.
import { draw } from './rig.js';
import { hash, rng } from './ink.js';
import { audio } from './player.js';
import { Reel } from './stage.js';
import { FLOOR, WORLD, parallax } from './camera.js';
import { thing } from './things.js';
import { sky, glow, GLOW } from './sky.js';
import { art, artOf, bench } from './props.js';
import { hall } from './hall.js';
import { garden } from './places/garden.js';
import { kitchen } from './places/kitchen.js';
import { camp } from './places/camp.js';
import { river } from './places/river.js';

export const PLACES = { hall, garden, kitchen, camp, river };
const BOX = 290; // drawn width of a character at size 1
const STEP = 0.07; // seconds between mouth shapes

// Mouth shapes from the sound itself, measured against the loudest part of the line.
function mouthsOf(buffer) {
  const d = buffer.getChannelData(0), n = Math.floor(buffer.sampleRate * STEP), rms = [];
  for (let i = 0; i < d.length; i += n) {
    let s = 0;
    for (let j = i; j < Math.min(i + n, d.length); j++) s += d[j] * d[j];
    rms.push(Math.sqrt(s / n));
  }
  const top = Math.max(...rms, 0.01);
  return rms.map((v) => (v < top * 0.1 ? 0 : v < top * 0.32 ? 1 : v < top * 0.62 ? 2 : 3));
}

// How strongly each moment is spoken, smoothed: heads move with the weight of the words.
const weightOf = (mouths) => {
  let v = 0;
  return mouths.map((m) => { v += (m / 3 - v) * (m / 3 > v ? 0.45 : 0.16); return v; });
};
const along = (list, f) => { const i = Math.floor(f), a = list[i] || 0; return a + ((list[i + 1] || 0) - a) * (f - i); };
// Slow, uneven swaying, so that nobody stands like a post.
const sway = (id, t) => { const n = hash(id) % 100; return Math.sin(t * 0.61 + n) * 0.6 + Math.sin(t * 1.07 + n * 1.7) * 0.4; };

// No audio for this line: mime it at a natural speed.
function mimed(text) {
  const r = rng(hash(text)), mouths = [];
  for (const word of text.split(/\s+/)) {
    for (let i = 0; i < Math.max(2, Math.round(word.length / 2)); i++) mouths.push(1 + Math.floor(r() * 3));
    for (let i = 0; i < (/[.,?!…]$/.test(word) ? 4 : 1); i++) mouths.push(0);
  }
  return { mouths, seconds: mouths.length * STEP };
}

const make = (cls, parent, html = '') => {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  parent.append(el);
  return el;
};

const SVG = 'http://www.w3.org/2000/svg';
const node = (parent, tag, attrs = {}) => { const n = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); parent.append(n); return n; };
export const PEEK = { x: [118, 882], chin: 566, at: 262 }; // two places in the clouds, left and right. chin: how high every chin is there. at: where it is inside the drawing
// A label in at most two short lines.
export function wrap(label, most = 13) {
  const words = String(label || '').split(' '), rows = [''];
  for (const w of words) if (rows.at(-1) && `${rows.at(-1)} ${w}`.length > most && rows.length < 2) rows.push(w); else rows[rows.length - 1] = `${rows.at(-1)} ${w}`.trim();
  return rows;
}
export const arrowHead = ({ mx, my, x1, y1 }) => { const a = Math.atan2(y1 - my, x1 - mx), at = (d, s) => [x1 + Math.cos(a + s) * d, y1 + Math.sin(a + s) * d]; return [at(13, 0), at(17, 2.35), at(17, -2.35)]; };

// How somebody looks at this moment: where they are, how they lean, which mouth. a: from the reel.
// Used by the film on the page, and by the painter that saves it as a video (paint.js).
export function stand(a, t, cue, look, still) {
  const w = BOX * (look.size || 1), h = (w * 560) / 420, n = hash(a.id);
  const talking = cue?.who === a.id && t < cue.t1;
  const mouth = talking ? cue.mouths[Math.floor((t - cue.t0) / STEP)] || 0 : 0;
  const lids = (t + (n % 37) / 10) % (2.7 + (n % 13) / 8) < 0.12;
  let y = 0, tilt = 0, sx = 1, sy = 1, breath = 0;
  if (!still) {
    if (a.walking) { const s = (a.walked / 58) * Math.PI; y = -Math.abs(Math.sin(s)) * 12 * a.slowing; tilt = (Math.sin(s) * 2.4 + a.turn * 1.6) * a.slowing; }
    if (a.since < 0.3 && t > 0.3) { const q = 1 - a.since / 0.3, b = q * q * Math.cos(a.since * 14); sx = 1 + 0.06 * b; sy = 1 - 0.07 * b; } // snap into the pose
    else tilt = sway(a.id, t) * 0.55;
    if (talking) { const v = along(cue.weight, (t - cue.t0) / STEP); y -= v * 5; tilt += a.turn * (0.7 + v * 2.1); } // lean in on the words that matter
    breath = Math.sin(t * 1.85 + (n % 7));
  }
  const foot = (552 / 560) * h; // where the soles are inside the drawing
  return { w, h, x: a.x - w / 2, y: (a.chin ? a.chin - (PEEK.at / 560) * h : FLOOR - foot) + y, tilt, sx, sy, breath, mouth, lids };
}
// The storyteller's light: behind the head, turning slowly and breathing.
export const halo = (seat, t, still) => ({ x: seat.x, y: seat.chin - 72, turn: still ? 0 : t * 5, size: still ? 1 : 1 + Math.sin(t * 1.6) * 0.03 });
// Who looks out of the clouds during this visit: the first to speak on the left, the second on the right, facing
// each other. A third takes the place of whoever has been quiet longer. Whoever isn't speaking just listens.
export function above(reel, t) {
  const visit = reel.skies.findLast((s) => s.t0 <= t);
  if (!visit) return [];
  const said = reel.cues.filter((c) => c.sky && c.who && c.t0 >= visit.t0 && c.t0 < visit.t1), seats = [];
  let last = -1;
  for (const c of said) {
    let i = seats.findIndex((s) => s.id === c.who);
    const late = c.t0 - 0.1 > t; // hasn't spoken yet: is there already, unless the seat is taken
    if (i < 0) { i = seats.length < 2 ? seats.length : 1 - last; if (late && seats[i]) break; seats[i] = { id: c.who, pose: 'neutral', from: -9 }; }
    if (!late) { seats.forEach((s, j) => { if (j !== i && s.pose !== 'neutral') Object.assign(s, { pose: 'neutral', from: c.t0 }); }); Object.assign(seats[i], { pose: c.pose, from: c.t0 - 0.1 }); }
    last = i;
  }
  const teller = said.find((c) => c.tells)?.who;
  return seats.map((s, i) => ({ id: s.id, glows: s.id === teller, key: `sky:${s.id}`, x: PEEK.x[i], chin: PEEK.chin, pose: s.pose, turn: i ? -1 : 1, since: t - s.from }));
}

export class Film {
  // looks: how characters are drawn. sound(beat) resolves to an ArrayBuffer, or null for silence.
  // band(): optional, returns something that can play the small touches of music (score.js).
  constructor(el, { script, looks, sound, band }) {
    this.el = el;
    [this.head, ...this.beats] = script;
    this.looks = looks;
    this.sound = sound;
    this.band = band;
    this.touches = []; // music: [{ t, play, len }]
    this.state = 'loading';
    this.time = 0;
    this.playing = [];
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.classList.add('film');
    el.innerHTML = '';
    this.layers = (PLACES[this.head.place] || hall).layers();
    this.world = make('world', el, this.layers.map((l) => l.svg).join(''));
    this.layers.forEach((l, i) => { l.el = this.world.children[i]; });
    const objects = script.some((b) => b.do === 'prop') || this.head.set?.length > 0;
    if (objects) { this.table = node(this.world, 'svg', { viewBox: '0 0 1000 620' }); node(this.table, 'g').innerHTML = bench(); this.stood = new Map(); }
    const { back, front } = sky();
    this.above = make('above', el, `${back}<svg class="drawing" viewBox="0 0 1000 620"></svg><svg class="halo" viewBox="${-GLOW} ${-GLOW} ${GLOW * 2} ${GLOW * 2}">${glow()}</svg><div class="corner"></div>${front}`);
    this.halo = this.above.querySelector('.halo');
    this.drawing = this.above.querySelector('.drawing');
    this.corner = this.above.querySelector('.corner');
    this.drawn = new Map();
    this.say = make('say', el, '<b></b><span></span><i></i>');
    this.card = make('card', el, '<small>A new story</small><h2></h2><p></p>');
    this.card.querySelector('h2').textContent = this.head.title;
    this.card.querySelector('p').textContent = this.head.topic || '';
    this.over = make('card end', el, '<h2>The end</h2>');
    this.puppets = {};
    this.reel = new Reel({ open: this.head.open, set: this.head.set, bench: objects, sizes: Object.fromEntries(Object.values(looks).map((l) => [l.id, l.size || 1])) });
    this.render(0);
    this.ready = this.load();
  }

  set(state) {
    this.state = state;
    this.el.dataset.state = state;
    this.el.dispatchEvent(new CustomEvent('state', { detail: state }));
  }

  async load() {
    const clips = this.beats.map((b) => (b.text ? this.clip(b) : null)), lastLine = this.beats.findLast((b) => b.text);
    for (const [i, beat] of this.beats.entries()) {
      const c = await clips[i], from = this.reel.t, skies = this.reel.skies.length;
      const did = this.reel.push({ ...beat, last: beat === lastLine }, c?.seconds, c ? { ...c, weight: weightOf(c.mouths) } : {});
      if (this.reel.skies.length > skies) this.touches.push({ t: this.reel.skies.at(-1).t0, play: 'vision' });
      if (beat.do === 'prop') for (const { t, act } of did) this.touches.push({ t, play: { break: 'smash', glow: 'shine' }[act] || 'knock' });
      if (beat.do === 'enter') this.touches.push({ t: from, play: 'enter' });
      if (beat.shot === 'idea' && !beat.sky) this.touches.push({ t: this.reel.cues.at(-1).t0 - 0.2, play: 'light', len: c.seconds });
    }
    this.reel.finish();
    this.touches.push({ t: this.reel.end - 1.1, play: 'finale', len: 1.7 });
    this.set('ready');
  }

  async clip(beat) {
    try {
      const data = await this.sound(beat);
      if (!data) return mimed(beat.text);
      const buffer = await new Promise((ok, no) => { audio().decodeAudioData(data, ok, no); });
      return { buffer, seconds: buffer.duration, mouths: mouthsOf(buffer) };
    } catch { return mimed(beat.text); }
  }

  async play() {
    await this.ready;
    if (this.state === 'playing') return;
    if (this.state === 'ended') this.time = 0;
    // a line that was interrupted starts again from its first word
    const cut = this.reel.cues.find((c) => this.time > c.t0 && this.time < c.t1);
    if (cut) this.time = cut.t0 - 0.08;
    const c = audio();
    await c.resume();
    this.zero = c.currentTime + 0.06 - this.time;
    for (const cue of this.reel.cues) {
      if (!cue.buffer || cue.t0 < this.time) continue;
      const s = c.createBufferSource();
      s.buffer = cue.buffer;
      s.connect(c.destination);
      s.start(this.zero + cue.t0);
      this.playing.push(s);
    }
    this.music = this.band?.();
    this.music?.under(this.zero, { from: this.time, end: this.reel.end, cues: this.reel.cues, skies: this.reel.skies });
    if (this.music) for (const m of this.touches) if (m.t >= this.time) this.music[m.play](this.zero + m.t, m.len);
    this.set('playing');
    const tick = () => {
      if (this.state !== 'playing') return;
      this.time = Math.max(this.time, c.currentTime - this.zero);
      this.render(this.time);
      if (this.time >= this.reel.length) { this.playing = []; this.set('ended'); } else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  hush() { this.playing.forEach((s) => { try { s.stop(); } catch { /* already over */ } }); this.playing = []; this.music?.stop(0.12); }

  pause() {
    if (this.state !== 'playing') return;
    this.hush();
    this.set('paused');
  }

  toggle() { return this.state === 'playing' ? this.pause() : this.play(); }

  // Draws one moment. Nothing here depends on what was drawn before.
  render(t) {
    const { people, props, cue, view, lift } = this.reel.at(t, this.still);
    if (this.table) this.objects(props);
    const W = this.el.clientWidth || WORLD[0], k = W / view.w, H = (W * WORLD[1]) / WORLD[0];
    this.world.style.transform = `translate(${-(view.cx - view.w / 2) * k}px, ${(lift - 1) * (view.cy - view.h / 2) * k + lift * H * 1.04}px) scale(${k})`;
    this.look(t, lift, cue, W, H);
    for (const l of this.layers) if (l.depth) l.el.style.transform = this.still ? '' : parallax(l.depth, view);
    const here = new Set(people.map((a) => a.id));
    for (const [id, p] of Object.entries(this.puppets)) if (!id.startsWith('sky:')) p.el.style.display = here.has(id) ? '' : 'none';
    for (const a of people) this.pose(a, t, cue);
    this.caption(cue, view, k, people, lift);
    const out = this.reel.end ? (t - this.reel.end) / 0.9 : 0;
    this.card.style.opacity = Math.max(0, Math.min(1, (2.5 - t) / 0.6));
    this.card.style.visibility = t < 2.5 ? '' : 'hidden';
    this.over.style.opacity = Math.max(0, Math.min(1, out));
    this.over.style.visibility = out > 0 ? '' : 'hidden';
  }

  // The objects on the bench
  objects(props) {
    const seen = new Set(props.map((i) => i.key));
    for (const i of props) {
      if (!this.stood.has(i.key)) this.stood.set(i.key, { e: node(this.table, 'g') });
      const g = this.stood.get(i.key), now = artOf(i);
      if (g.art !== now) { g.art = now; g.e.innerHTML = art(i); }
      g.e.style.opacity = i.o;
      g.e.setAttribute('transform', `translate(${i.x.toFixed(2)} ${i.y.toFixed(2)}) rotate(${i.turn.toFixed(2)}) scale(${(i.s * i.wide).toFixed(4)} ${(i.s / i.wide).toFixed(4)})`);
    }
    for (const [key, g] of this.stood) if (!seen.has(key)) { g.e.remove(); this.stood.delete(key); }
  }

  // The cloud above: what is drawn in it, and whoever is explaining, in the corner.
  look(t, lift, cue, W, H) {
    this.above.style.visibility = lift > 0 ? 'visible' : 'hidden';
    if (!lift) return;
    this.above.style.transform = `translateY(${(lift - 1) * H * 1.08}px) scale(${W / WORLD[0]})`;
    const { things, arrows } = this.reel.board.at(t), seen = new Set();
    const keep = (key, build) => { seen.add(key); if (!this.drawn.has(key)) this.drawn.set(key, build()); return this.drawn.get(key); };
    for (const a of arrows) {
      const g = keep(a.key, () => { const e = node(this.drawing, 'g', { class: 'arrow' }); return { e, line: [['#2B1A10', 13], ['#C8303A', 6]].map(([stroke, w]) => node(e, 'path', { fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 2' })), head: node(e, 'path', { fill: '#C8303A', stroke: '#2B1A10', 'stroke-width': 4, 'stroke-linejoin': 'round' }), text: node(e, 'text') }; });
      const d = `M${a.x0} ${a.y0}Q${a.mx} ${a.my} ${a.x1} ${a.y1}`;
      g.e.style.opacity = a.o;
      for (const l of g.line) { l.setAttribute('d', d); l.setAttribute('stroke-dashoffset', 1 - a.k); }
      g.head.setAttribute('d', `M${arrowHead(a).map((q) => q.join(' ')).join('L')}Z`);
      g.head.style.opacity = a.k > 0.85 ? 1 : 0;
      const rows = wrap(a.label, 10);
      if (g.said !== a.label) { g.said = a.label; g.text.textContent = ''; rows.forEach(() => node(g.text, 'tspan')); }
      rows.forEach((row, n) => { const s = g.text.children[n]; s.textContent = row; s.setAttribute('x', a.lx); s.setAttribute('y', a.ly + (a.up ? n - rows.length + 1 : n + 0.9) * 20); });
      g.text.style.opacity = a.k;
    }
    for (const i of things) {
      const g = keep(i.key, () => { const e = node(this.drawing, 'g'), art = node(e, 'g'); art.innerHTML = thing(i.kind); return { e, art, label: node(e, 'text') }; });
      g.e.style.opacity = i.o;
      g.e.setAttribute('transform', `translate(${i.x.toFixed(2)} ${i.y.toFixed(2)})`);
      g.art.setAttribute('transform', `scale(${Math.max(0.001, i.s).toFixed(4)})`);
      if (g.said !== i.label) { g.said = i.label; g.label.textContent = ''; wrap(i.label).forEach((row, n) => { node(g.label, 'tspan', { x: 0, dy: n ? 25 : 0 }).textContent = row; }); }
      g.label.setAttribute('y', 58 * i.size + 25);
    }
    for (const [key, g] of this.drawn) if (!seen.has(key)) { g.e.remove(); this.drawn.delete(key); }
    const seats = above(this.reel, t);
    for (const [key, p] of Object.entries(this.puppets)) if (key.startsWith('sky:')) p.el.style.display = seats.some((s) => s.key === key) ? '' : 'none';
    for (const s of seats) this.pose(s, t, cue);
    const lit = seats.find((s) => s.glows), h = lit && halo(lit, t, this.still);
    this.halo.style.display = lit ? '' : 'none';
    if (lit) this.halo.style.transform = `translate(${h.x - GLOW}px, ${h.y - GLOW}px) rotate(${h.turn}deg) scale(${h.size})`;
  }

  pose(a, t, cue) {
    const look = this.looks[a.id], o = stand(a, t, cue, look, this.still);
    const p = (this.puppets[a.key || a.id] ??= { el: make('puppet', a.key ? this.corner : this.world) });
    const key = `${a.pose}/${a.turn}`;
    if (p.key !== key) {
      p.key = key;
      p.el.innerHTML = draw(look, a.pose, { turn: a.turn });
      p.el.style.width = `${o.w}px`;
      p.el.style.height = `${o.h}px`;
      p.mouths = [...p.el.querySelectorAll('.m')];
      p.open = p.el.querySelector('.eyes-open');
      p.shut = p.el.querySelector('.eyes-shut');
      p.breath = p.el.querySelector('.breath');
      p.mouth = 0;
      p.lids = false;
    }
    if (o.mouth !== p.mouth) { p.mouth = o.mouth; p.mouths.forEach((m, i) => { m.style.display = i === o.mouth ? '' : 'none'; }); }
    if (p.open && o.lids !== p.lids) { p.lids = o.lids; p.open.style.display = o.lids ? 'none' : ''; p.shut.style.display = o.lids ? '' : 'none'; } // happy eyes are already shut
    p.breath.style.transform = `scale(${1 + o.breath * 0.003}, ${1 - o.breath * 0.006})`;
    p.el.style.transform = `translate(${o.x}px, ${o.y}px) rotate(${o.tilt}deg) scale(${o.sx}, ${o.sy})`;
  }

  caption(cue, view, k, people, lift) {
    this.say.classList.toggle('on', !!cue);
    if (!cue) return;
    this.say.classList.toggle('up', !!cue.sky && !!cue.who);
    if (this.shown !== cue) {
      this.shown = cue;
      this.say.classList.toggle('narrator', !cue.who);
      this.say.children[0].textContent = cue.who ? this.looks[cue.who].name : '';
      this.say.children[1].textContent = cue.text;
    }
    if (cue.sky) {
      const seats = above(this.reel, cue.t0), right = seats.findIndex((s) => s.id === cue.who) === 1;
      this.say.classList.toggle('both', seats.length > 1);
      this.say.children[2].style.left = right ? 'calc(100% - 2.2em)' : '2.2em';
      return;
    }
    const who = people.find((a) => a.id === cue.who);
    if (!who) return;
    // the tail points at the speaker, or towards the edge they are standing beyond
    const at = (who.x - view.cx + view.w / 2) * k - (this.say.offsetLeft - this.say.offsetWidth / 2);
    this.say.children[2].style.left = `${Math.max(34, Math.min(this.say.offsetWidth - 34, at))}px`;
  }
}

export const FILM_CSS = `
.film{position:relative;aspect-ratio:${WORLD[0]}/${WORLD[1]};overflow:hidden;background:#2B1A10;--wall:#3F8F5B;user-select:none}
.film .world{position:absolute;left:0;top:0;width:${WORLD[0]}px;height:${WORLD[1]}px;transform-origin:0 0}
.film .world>svg{position:absolute;inset:0;width:100%;height:100%;transform-origin:0 0}
.film .above{position:absolute;left:0;top:0;width:${WORLD[0]}px;height:${WORLD[1]}px;transform-origin:0 0;visibility:hidden}
.film .above>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.film .above>.halo{inset:auto;left:0;top:0;width:${GLOW * 2}px;height:${GLOW * 2}px}
.film .above text{font-weight:800;font-size:24px;fill:#2B1A10;text-anchor:middle;paint-order:stroke;stroke:#FFFAEE;stroke-width:7px;stroke-linejoin:round}
.film .above .arrow text{font-size:19px;fill:#A31621}
.film .corner{position:absolute;inset:0;overflow:hidden}
.film .say.up{left:59%;max-width:72%}
.film .say.up.both{left:50%;max-width:60%}
.film .puppet{position:absolute;left:0;top:0;transform-origin:50% 98.5%}
.film .puppet svg{display:block;width:100%;height:100%;overflow:visible}
.film .breath{transform-box:fill-box;transform-origin:50% 100%}
.film .say{position:absolute;left:50%;bottom:3.6%;transform:translateX(-50%);width:max-content;max-width:80%;box-sizing:border-box;visibility:hidden;
  background:#FFFDF6;color:#2B1A10;border:.22em solid #2B1A10;border-radius:1em 1.15em .95em 1.1em;padding:.42em 1em .5em;font-weight:600;line-height:1.28;font-size:clamp(13px,2.5cqw,30px);text-wrap:balance;text-align:center}
.film .say.on{visibility:visible}
.film .say b{display:block;color:#B5382A;font-weight:800;font-size:.76em}
.film .say i{position:absolute;top:-.62em;width:.95em;height:.95em;margin-left:-.5em;background:#FFFDF6;border:solid #2B1A10;border-width:.22em 0 0 .22em;transform:rotate(45deg)}
.film .say.narrator{background:#2B1A10;color:#FFF3D6;border-color:#F2B01E;font-style:italic;font-weight:500}
.film .say.narrator b,.film .say.narrator i{display:none}
.film .card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:#8E1F17;color:#FFF3D6;
  box-shadow:inset 0 0 0 .9cqw #F2B01E,inset 0 0 0 1.3cqw #2B1A10}
.film .card h2{margin:.1em .6em;font-size:7.4cqw;line-height:1.05;font-weight:800;text-wrap:balance}
.film .card small{font-size:2.3cqw;font-weight:600;color:#F2B01E}
.film .card p{margin:.5em 1em 0;font-size:2.6cqw}
`;
