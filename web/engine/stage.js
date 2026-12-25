// stage.js: turns script beats into a reel that knows, for any moment, who is on stage, where
// they stand, which way they face, who is talking and what the camera sees. No page, no audio:
// a film is this reel plus a clock, so pausing is just stopping the clock.
import { hash } from './ink.js';
import { poseFor } from './moods.js';
import { frame, nextShot, view } from './camera.js';

const SLOTS = [[], [500], [325, 675], [205, 500, 795]];
const TITLE = 2.8, MAX = 3;
const HOLD = 2; // seconds before the camera may leave a framing
const REACT = 0.45; // how far into a line the listener's face changes

// The file name of a line's audio. Change the words, mood or voice and the name changes too.
export const clipName = (voice, { mood = 'neutral', text }) => hash([voice, mood, text].join('|')).toString(36) + '.mp3';

export class Reel {
  constructor({ open = [], sizes = {} } = {}) {
    this.t = TITLE;
    this.sizes = sizes;
    this.actors = {}; // id -> { moves: [{ t0, t1, a, b }], looks: [{ t, pose, turn }] }
    this.cues = []; // spoken lines, in order
    this.shots = [{ ...nextShot(null, frame('all'), 0) }];
    this.spoke = {};
    this.order = open.slice(0, MAX);
    this.order.forEach((id, i) => {
      this.actors[id] = { moves: [{ t0: 0, t1: 0, a: this.slot(i), b: this.slot(i) }], looks: [] };
      this.look(id, 0, 'neutral', i && i === this.order.length - 1 ? -1 : 1);
    });
  }

  slot(i, n = this.order.length) { return SLOTS[n][i]; }
  x(id) { return this.actors[id].moves.at(-1).b; }
  last(id) { return this.actors[id].looks.at(-1); }
  towards(a, b) { return Math.sign(this.x(b) - this.x(a)) || 1; }
  body(id, turn) { return { id, x: this.x(id), size: this.sizes[id], turn }; }

  look(id, t, pose, turn) {
    const was = this.last(id);
    if (!was || was.pose !== pose || was.turn !== turn) this.actors[id].looks.push({ t, pose, turn });
  }

  walk(id, to, t, seconds) { this.actors[id].moves.push({ t0: t, t1: t + seconds, a: this.x(id), b: to }); }

  shoot(framing, t, seconds) {
    const s = nextShot(this.shots.at(-1), framing, t, seconds);
    if (s) this.shots.push(s);
  }

  // Everyone else shuffles along and looks at whoever is coming or going.
  shuffle(who, seconds) {
    this.order.forEach((id, i) => {
      if (id === who) return;
      if (this.slot(i) !== this.x(id)) this.walk(id, this.slot(i), this.t, seconds);
      this.look(id, this.t + 0.25, 'neutral', this.towards(id, who));
    });
  }

  enter(who) {
    if (this.order.includes(who)) return;
    if (this.order.length === MAX) this.exit([...this.order].sort((a, b) => (this.spoke[a] || 0) - (this.spoke[b] || 0))[0]);
    const right = this.order.length % 2 === 1;
    this.order[right ? 'push' : 'unshift'](who);
    const from = right ? 1170 : -170, to = this.slot(this.order.indexOf(who));
    const seconds = 0.55 + Math.abs(to - from) / 700;
    const back = this.actors[who];
    this.actors[who] = { moves: [...(back?.moves || []), { t0: this.t, t1: this.t + seconds, a: from, b: to }], looks: back?.looks || [] };
    this.shoot(frame('all'), this.t);
    this.look(who, this.t, 'neutral', right ? -1 : 1);
    this.shuffle(who, seconds);
    this.t += seconds + 0.2;
  }

  exit(who) {
    const i = this.order.indexOf(who);
    if (i < 0) return;
    const right = this.x(who) >= 500, to = right ? 1170 : -170;
    const seconds = 0.55 + Math.abs(to - this.x(who)) / 700;
    this.shoot(frame('all'), this.t);
    this.look(who, this.t, 'neutral', right ? 1 : -1);
    this.walk(who, to, this.t, seconds);
    this.order.splice(i, 1);
    this.shuffle(who, seconds);
    this.t += seconds + 0.2;
  }

  // seconds: how long the audio is. extra is kept on the cue (audio, mouth shapes).
  push(beat, seconds = 0, extra = {}) {
    if (beat.do === 'enter') return this.enter(beat.who);
    if (beat.do === 'exit') return this.exit(beat.who);
    if (beat.do === 'narrate') { // reacts: how the people already on stage feel
      if (beat.reacts) this.order.forEach((id) => this.look(id, 0, poseFor(beat.reacts), this.last(id).turn));
      return this.cue(beat, this.t, seconds, extra, 0.45);
    }
    const { who } = beat;
    this.enter(who);
    let { to } = beat;
    if (!this.order.includes(to) || to === who) to = this.cues.findLast((c) => c.who && c.who !== who && this.order.includes(c.who))?.who || this.order.find((id) => id !== who);
    const turn = to ? this.towards(who, to) : this.last(who).turn;
    const framing = frame(beat.focus, this.body(who, turn), to && this.body(to, this.towards(to, who)));
    const now = this.shots.at(-1);
    let start = this.t + (beat.focus === 'idea' ? 0.65 : beat.last ? 0.6 : 0.12);
    if (framing.key !== now.key && now.key !== 'all') start = Math.max(start, now.t + HOLD);
    this.shoot(framing, start - 0.1, seconds + 0.4);
    this.look(who, start - 0.05, poseFor(beat.mood), turn);
    for (const id of this.order) {
      if (id === who) continue;
      this.look(id, start, id === to ? this.last(id).pose : 'neutral', this.towards(id, who));
      if (id === to && beat.reacts) this.look(id, start + seconds * REACT, poseFor(beat.reacts), this.towards(id, who));
    }
    this.cue(beat, start, seconds, extra, 0.22);
    this.spoke[who] = this.t;
  }

  cue(beat, t0, seconds, extra, gap) {
    this.cues.push({ ...extra, who: beat.who, text: beat.text, t0, t1: t0 + seconds });
    this.t = t0 + seconds + gap;
  }

  finish() {
    this.end = this.t + 1; // when the end card starts to appear
    this.length = this.end + 2.4;
  }

  // Everything needed to draw one moment.
  at(t, still) {
    const people = [];
    for (const [id, { moves, looks }] of Object.entries(this.actors)) {
      let m = moves[0];
      for (const n of moves) if (n.t0 <= t) m = n;
      if (t < m.t0) continue;
      const k = m.t1 > m.t0 ? Math.min(1, (t - m.t0) / (m.t1 - m.t0)) : 1;
      const x = m.a + (m.b - m.a) * k;
      if (x < -165 || x > 1165) continue;
      let l = looks[0];
      for (const n of looks) if (n.t <= t) l = n;
      people.push({ id, x, walked: k < 1 ? Math.abs(x - m.a) : 0, walking: k < 1, pose: l.pose, turn: l.turn, since: t - l.t });
    }
    return { people, cue: this.cues.find((c) => t >= c.t0 && t < c.t1 + 0.12), view: view(this.shots, t, still) };
  }
}
