// stage.js: turns script beats into a reel that knows, for any moment, who is on stage, where
// they stand, which way they face, who is talking and what the camera sees. No page, no audio:
// a film is this reel plus a clock, so pausing is just stopping the clock.
import { hash } from './ink.js';
import { poseFor } from './moods.js';
import { Board } from './board.js';
import { Camera, wide, around, group, two, close, follow } from './camera.js';

const SLOTS = [[], [500], [360, 640], [220, 500, 780], [140, 380, 620, 860]];
const TITLE = 2.8, MAX = 4, OFF = 175; // OFF: how far outside the picture people wait
const HOLD = 1.3; // after a cut, seconds before the next one
const INNER = ['think', 'sad', 'angry', 'afraid']; // feelings that show on somebody who is only listening
const RISE = 1, FALL = 0.85; // seconds to look up into the sky, and to come back down
const REACT = 0.65; // how far into a line it starts to show on the listener's face

// People don't answer at the same speed every time. Seconds of silence before a line, by mood.
const PAUSE = { angry: 0.08, happy: 0.16, warning: 0.18, curious: 0.28, neutral: 0.28, explain: 0.34, sly: 0.36, fear: 0.36, whisper: 0.42, confused: 0.5, sad: 0.58 };
// How fast people walk when they feel like this.
const WALK = { happy: 520, angry: 560, warning: 480, fear: 560, sad: 270, whisper: 300, sly: 330 };

// The file name of a line's audio. Change the words, mood or voice and the name changes too.
export const clipName = (voice, { mood = 'neutral', text }) => hash([voice, mood, text].join('|')).toString(36) + '.mp3';

const settle = (k) => 1 - (1 - k) ** 1.7; // arriving: slow down
const leave = (k) => k ** 1.25; // going: pick up speed

export class Reel {
  constructor({ open = [], sizes = {} } = {}) {
    this.t = TITLE;
    this.sizes = sizes;
    this.actors = {}; // id -> { moves: [{ t0, t1, a, b, gait }], looks: [{ t, pose, turn }] }
    this.cues = []; // spoken lines, in order
    this.camera = new Camera();
    this.board = new Board(); // what is drawn in the sky
    this.skies = []; // when we are up there: [{ t0, t1 }]
    this.spoke = {};
    this.heat = 0; // the camera comes a little closer while the same two keep talking
    this.order = open.slice(0, MAX);
    this.order.forEach((id, i) => {
      this.actors[id] = { moves: [{ t0: 0, t1: 0, a: this.slot(i), b: this.slot(i) }], looks: [] };
      this.look(id, 0, 'neutral', i && i === this.order.length - 1 ? -1 : 1);
    });
    this.shoot('wide', { t: 0, aim: wide });
  }

  slot(i, n = this.order.length) { return SLOTS[n][i]; }
  x(id) { return this.actors[id].moves.at(-1).b; }
  last(id) { return this.actors[id].looks.at(-1); }
  towards(a, b) { return Math.sign(this.x(b) - this.x(a)) || 1; }

  // Where somebody is at time t, walking or standing.
  step(id, t) {
    const { moves } = this.actors[id];
    let m = moves[0];
    for (const n of moves) if (n.t0 <= t) m = n;
    if (t < m.t0) return null;
    const k = m.t1 > m.t0 ? Math.min(1, (t - m.t0) / (m.t1 - m.t0)) : 1;
    const x = m.a + (m.b - m.a) * (m.gait || settle)(k);
    return { x, walked: k < 1 ? Math.abs(x - m.a) : 0, walking: k < 1, slowing: m.gait ? 1 : Math.min(1, (1 - k) * 3) };
  }

  body(id, t) { return { x: this.step(id, t)?.x ?? this.x(id), size: this.sizes[id] }; }

  everyone() { return this.order.map((id) => ({ x: this.x(id), size: this.sizes[id] })); }
  others(id) { return this.order.filter((o) => o !== id).map((o) => this.x(o)); }

  look(id, t, pose, turn) {
    const { looks } = this.actors[id], was = looks.at(-1);
    if (was && was.pose === pose && was.turn === turn) return;
    while (looks.length > 1 && looks.at(-1).t > t) looks.pop();
    looks.push({ t, pose, turn });
  }

  walk(id, to, t, seconds, gait) { this.actors[id].moves.push({ t0: t, t1: t + seconds, a: this.x(id), b: to, gait }); }

  tight() { return this.key.startsWith('close'); }

  shoot(key, shot) {
    if (shot.cut) this.lastCut = shot.t;
    this.key = key;
    this.camera.shoot({ key, ...shot });
  }

  // Everyone else notices, one after the other, and makes room.
  notice(who, seconds) {
    this.order.forEach((id, i) => {
      if (id === who) return;
      const slot = this.slot(i);
      this.look(id, this.t + 0.12 + (hash(id) % 5) * 0.06, 'neutral', this.towards(id, who));
      if (slot !== this.x(id)) this.walk(id, slot, this.t + seconds * 0.3, seconds * 0.7);
    });
  }

  // Somebody walks in. We see them come, all the way, before anyone says a word.
  enter({ who, mood = 'neutral', near }) {
    if (this.order.includes(who)) return;
    if (this.order.length === MAX) this.exit({ who: [...this.order].sort((a, b) => (this.spoke[a] || 0) - (this.spoke[b] || 0))[0] });
    // on the side of the person they have come to see
    const i = this.order.indexOf(near), right = i < 0 ? this.order.length % 2 === 1 : i >= this.order.length / 2 || this.order.length === 1;
    this.order[right ? 'push' : 'unshift'](who);
    const from = right ? 1000 + OFF : -OFF, to = this.slot(this.order.indexOf(who)), turn = right ? -1 : 1;
    const seconds = 0.35 + Math.abs(to - from) / (WALK[mood] || 400);
    const back = this.actors[who];
    this.actors[who] = { moves: [...(back?.moves || []), { t0: this.t, t1: this.t + seconds, a: from, b: to }], looks: back?.looks || [] };
    this.look(who, this.t, poseFor(mood), turn);
    this.notice(who, seconds);
    // heads turn first, and that is why the camera turns
    const start = this.t, end = start + seconds, all = this.everyone();
    this.shoot(`enter:${who}`, { t: start + 0.1, cut: this.tight(), smooth: 0.75, rest: end, aim: (t) => (t < end - 0.35 ? follow(this.body(who, t), turn) : group(all)) });
    this.heat = 0;
    this.t = end + 0.4;
  }

  // Somebody leaves. We watch them go, and so does everybody else.
  exit({ who, mood = 'neutral' }) {
    const i = this.order.indexOf(who);
    if (i < 0 || this.order.length < 2) return;
    const right = this.x(who) >= 500, to = right ? 1000 + OFF : -OFF, turn = right ? 1 : -1;
    const seconds = 0.35 + Math.abs(to - this.x(who)) / (WALK[mood] || 400), at = this.body(who, this.t);
    this.shoot(`turn:${who}`, { t: this.t, cut: this.tight(), smooth: 0.8, aim: () => around([at], 640, at.x) });
    this.t += 0.5;
    this.look(who, this.t, poseFor(mood), turn);
    this.walk(who, to, this.t, seconds, leave);
    this.order.splice(i, 1);
    this.notice(who, seconds);
    const end = this.t + seconds, rest = this.everyone();
    this.shoot(`exit:${who}`, { t: this.t, smooth: 0.8, rest: end, aim: (t) => (t < end - 0.25 ? follow(this.body(who, t), turn) : group(rest)) });
    this.heat = 0;
    this.t = end + 0.35;
  }

  // A silent moment on somebody's face.
  react({ who, mood }) {
    if (!this.order.includes(who)) return;
    const { turn } = this.last(who), at = this.body(who, this.t), others = this.others(who);
    this.look(who, this.t + 0.22, poseFor(mood), turn);
    for (const id of this.order) if (id !== who && !INNER.includes(this.last(id).pose)) this.look(id, this.t, 'neutral', this.last(id).turn);
    this.shoot(`close:${who}`, { t: this.t, cut: this.key !== `close:${who}`, smooth: 1.6, aim: () => close(at, others) });
    this.t += 1.35;
  }

  // Whoever speaks is always in the picture.
  film(beat, start, seconds, who, to) {
    const a = this.body(who, start), b = to && this.body(to, start), others = this.others(who);
    const tight = this.tight();
    if (beat.shot === 'close') return this.shoot(`close:${who}`, { t: start - 0.12, cut: this.key !== `close:${who}`, smooth: 2.4, aim: () => close(a, others) });
    if (beat.shot === 'idea') {
      if (tight) this.shoot('two', { t: start - 0.5, cut: true, aim: () => two(a, b) });
      return this.shoot(`close:${who}`, { t: start - 0.1, smooth: Math.max(2.4, seconds * 0.6), aim: () => close(a, others) });
    }
    if (beat.shot === 'wide') { const all = this.everyone(); return this.shoot('wide', { t: start - 0.3, cut: tight, smooth: 1.8, aim: () => group(all) }); }
    const pair = `two:${[who, to].sort()}`;
    this.heat = this.key === pair ? Math.min(1, this.heat + 0.25) : 0;
    const closer = this.heat;
    return this.shoot(pair, { t: start - 0.12, cut: tight, smooth: this.key === pair ? 2.2 : 1.5, aim: () => two(a, b, closer) });
  }

  // Looking up, and coming back down.
  up() { return this.skies.at(-1)?.t1 === Infinity; }
  rise() { if (this.up()) return; this.skies.push({ t0: this.t + 0.1, t1: Infinity }); this.t += RISE + 0.1; }
  fall() { if (!this.up()) return; this.skies.at(-1).t1 = this.t + 0.25; this.board.clear(this.t + 0.25 + FALL); this.t += FALL + 0.25; }
  lift(t) {
    let v = 0;
    for (const { t0, t1 } of this.skies) if (t >= t0) v = Math.min(1, (t - t0) / RISE) * (1 - Math.max(0, Math.min(1, (t - t1) / FALL)));
    return v * v * (3 - 2 * v);
  }

  // seconds: how long the audio is. extra is kept on the cue (audio, mouth shapes).
  push(beat, seconds = 0, extra = {}) {
    if (beat.sky) {
      this.rise();
      const start = this.t + (PAUSE[beat.mood] ?? 0.28) * 0.7;
      this.board.push(beat, start, seconds);
      return this.cue(beat, start, seconds, { ...extra, sky: true, pose: poseFor(beat.mood) }, 0.14);
    }
    this.fall();
    if (beat.do === 'enter' || beat.do === 'exit' || beat.do === 'react') return this[beat.do](beat);
    if (beat.do === 'narrate') { // slowly closing in on whoever the story is about
      const all = this.everyone();
      if (all.length) this.shoot('open', { t: this.t - 0.4, smooth: Math.max(4, seconds * 1.5), aim: () => group(all) });
      return this.cue(beat, this.t, seconds, extra, 0.35);
    }
    const { who } = beat;
    if (!this.order.includes(who)) this.enter({ who, near: beat.to });
    let { to } = beat;
    if (!this.order.includes(to) || to === who) to = this.cues.findLast((c) => c.who && c.who !== who && this.order.includes(c.who))?.who || this.order.find((id) => id !== who);
    const turn = to ? this.towards(who, to) : this.last(who).turn;
    let start = this.t + (PAUSE[beat.mood] ?? 0.28) + (hash(beat.text || '') % 9) / 60 + (beat.shot === 'idea' ? 0.55 : beat.last ? 0.45 : 0);
    if (beat.shot === 'close' || this.tight()) start = Math.max(start, (this.lastCut ?? -9) + HOLD);
    this.film(beat, start, seconds, who, to);
    this.look(who, start - 0.1, poseFor(beat.mood), turn);
    for (const id of this.order) {
      if (id === who) continue;
      // They turn to listen. A big gesture is let go; a feeling stays on the face a little longer.
      const turned = start + 0.08 + (hash(id) % 5) * 0.05, face = this.last(id).pose;
      this.look(id, turned, INNER.includes(face) ? face : 'neutral', this.towards(id, who));
      if (id !== to) this.look(id, turned + 1.1, 'neutral', this.towards(id, who));
      else if (INNER.includes(poseFor(beat.reacts))) this.look(id, start + Math.max(0.4, seconds * REACT), poseFor(beat.reacts), this.towards(id, who));
      else this.look(id, start + Math.min(1.2, seconds * REACT), 'neutral', this.towards(id, who));
    }
    this.cue(beat, start, seconds, extra, 0.1);
    this.spoke[who] = this.t;
  }

  cue(beat, t0, seconds, extra, gap) {
    this.cues.push({ ...extra, who: beat.who, text: beat.text, t0, t1: t0 + seconds });
    this.t = t0 + seconds + gap;
  }

  finish() { // step back, and let the last line hang in the air
    this.fall();
    const all = this.everyone();
    this.shoot('end', { t: this.t + 0.35, smooth: 4.5, cut: false, aim: () => (all.length ? group(all) : wide()) });
    this.end = this.t + 1.5; // when the end card starts to appear
    this.length = this.end + 2.4;
  }

  // Everything needed to draw one moment.
  at(t, still) {
    const people = [];
    for (const [id, { looks }] of Object.entries(this.actors)) {
      const s = this.step(id, t);
      if (!s || s.x < -OFF + 5 || s.x > 1000 + OFF - 5) continue;
      let l = looks[0];
      for (const n of looks) if (n.t <= t) l = n;
      people.push({ id, ...s, pose: l.pose, turn: l.turn, since: t - l.t });
    }
    return { people, cue: this.cues.find((c) => t >= c.t0 && t < c.t1 + 0.12), view: this.camera.view(t, still), lift: still ? Math.round(this.lift(t)) : this.lift(t) };
  }
}
