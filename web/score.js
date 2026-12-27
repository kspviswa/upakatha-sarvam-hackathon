// score.js: all the music, made in the browser. No recordings.
// Sa is D. The tune sits in Kirwani, the raga every television serial borrows when a door flies open.
import { audio } from './engine/player.js';
import { rng } from './engine/ink.js';

const hz = (n) => 146.83 * 2 ** (n / 12); // semitones above Sa (D3)
export const BEAT = 0.6, BAR = BEAT * 4;

const kept = {}; // one of each per sample rate
function noise(c) {
  let hiss = kept[`hiss${c.sampleRate}`];
  if (hiss) return hiss;
  const r = rng(5);
  hiss = kept[`hiss${c.sampleRate}`] = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = hiss.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  return hiss;
}
// The echo of a big hall.
function hallEcho(c) {
  let room = kept[`room${c.sampleRate}`];
  if (room) return room;
  const r = rng(9), n = Math.floor(c.sampleRate * 2.4);
  room = kept[`room${c.sampleRate}`] = c.createBuffer(2, n, c.sampleRate);
  for (const ch of [0, 1]) { const d = room.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * (1 - i / n) ** 3.2; }
  return room;
}

// One performance. Everything it plays can be faded out together.
export class Band {
  constructor(volume = 0.8, ctx = audio()) {
    const c = (this.c = ctx);
    this.out = c.createGain();
    this.out.gain.value = volume;
    const limit = c.createDynamicsCompressor();
    limit.threshold.value = -16; limit.ratio.value = 8; limit.attack.value = 0.001;
    const level = c.createGain();
    level.gain.value = 0.62; // leaves room, so that nothing distorts
    const echo = c.createConvolver(), wet = c.createGain();
    echo.buffer = hallEcho(c);
    wet.gain.value = 0.22;
    this.out.connect(limit); this.out.connect(echo); echo.connect(wet); wet.connect(limit); limit.connect(level); level.connect(c.destination);
    this.end = level;
  }

  stop(seconds = 0.4) {
    const { c, out } = this, t = c.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setValueAtTime(out.gain.value, t);
    out.gain.linearRampToValueAtTime(0, t + seconds);
    setTimeout(() => this.end.disconnect(), seconds * 1000 + 2600);
  }

  // attack, then fall away
  env(t, v, attack, fall) {
    const g = this.c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + fall);
    g.connect(this.out);
    return g;
  }

  tone(t, type, f, to, len) {
    const o = this.c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.start(t); o.stop(t + len);
    o.connect(to);
    return o;
  }

  hush(t, len, type, f, to, q = 0.8) {
    const s = this.c.createBufferSource(), b = this.c.createBiquadFilter();
    s.buffer = noise(this.c); s.loop = true;
    b.type = type; b.frequency.value = f; b.Q.value = q;
    s.connect(b); b.connect(to);
    s.start(t, (t * 7.3) % 1.5); s.stop(t + len);
    return b;
  }

  pluck(t, n, v = 0.12) { // a tanpura string: bright, then slowly dull
    const g = this.env(t, v, 0.012, 3.2), f = this.c.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 3;
    f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(420, t + 2.4);
    f.connect(g);
    this.tone(t, 'sawtooth', hz(n), f, 3.3);
    this.tone(t, 'sawtooth', hz(n) * 1.003, f, 3.3);
  }

  drone(t, len, v = 0.1) { for (let i = 0; i * BEAT < len; i++) this.pluck(t + i * BEAT, [-5, 0, 0, -12][i % 4], v); }

  drum(t, kind, v = 0.6) { // tabla, roughly
    if (kind === 'ge' || kind === 'dha') { const o = this.tone(t, 'sine', 128, this.env(t, v, 0.004, 0.34), 0.4); o.frequency.exponentialRampToValueAtTime(74, t + 0.14); }
    if (kind === 'na' || kind === 'dha') {
      this.tone(t, 'sine', 392, this.env(t, v * 0.42, 0.002, 0.16), 0.2);
      this.tone(t, 'sine', 786, this.env(t, v * 0.16, 0.002, 0.09), 0.12);
      this.hush(t, 0.03, 'highpass', 3000, this.env(t, v * 0.2, 0.001, 0.025));
    }
    if (kind === 'ti') this.hush(t, 0.06, 'bandpass', 1500, this.env(t, v * 0.5, 0.001, 0.05), 2);
  }

  roll(t, len, v = 0.4) { const n = Math.round(len / (BEAT / 4)); for (let i = 0; i < n; i++) this.drum(t + i * (BEAT / 4), i % 2 ? 'ti' : 'na', v * (0.45 + (0.55 * i) / n)); }

  groove(t, bars, v = 0.45) { // keherwa: eight little steps
    const beat = ['dha', 'ge', 'na', 'ti', 'na', 'ti', 'dha', 'na'];
    for (let i = 0; i < bars * 8; i++) this.drum(t + i * (BEAT / 2), beat[i % 8], v * (i % 8 ? 0.75 : 1));
  }

  boom(t, v = 0.9) {
    const o = this.tone(t, 'sine', 118, this.env(t, v, 0.005, 1.2), 1.3);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.34);
    this.hush(t, 0.2, 'lowpass', 420, this.env(t, v * 0.6, 0.002, 0.16));
  }

  crash(t, v = 0.16) { this.hush(t, 2, 'highpass', 5200, this.env(t, v, 0.004, 1.7)); }
  rise(t, len, v = 0.1) { // a breath in, before something big
    const g = this.c.createGain(), f = this.hush(t, len, 'bandpass', 500, g, 1.2);
    f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(6000, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + len * 0.95); g.gain.linearRampToValueAtTime(0, t + len);
    g.connect(this.out);
  }

  strings(t, notes, len, v = 0.09, attack = 0.02) {
    const g = this.c.createGain(), f = this.c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = attack < 0.05 ? 2600 : 1700;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.setValueAtTime(v, t + Math.max(attack, len * 0.55));
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    f.connect(g); g.connect(this.out);
    for (const n of notes) for (const d of [0.996, 1, 1.005]) this.tone(t, 'sawtooth', hz(n) * d, f, len + 0.05);
  }

  // A bowed, singing voice that slides from note to note. tune: [semitones or null, beats]
  sing(t, tune, v = 0.13) {
    const { c } = this, len = tune.reduce((s, [, b]) => s + b * BEAT, 0), g = c.createGain(), mix = c.createGain();
    const o = this.tone(t, 'sawtooth', hz(tune[0][0]), mix, len + 0.4), wob = c.createOscillator(), depth = c.createGain();
    wob.frequency.value = 5.6; wob.connect(depth); depth.connect(o.detune); wob.start(t); wob.stop(t + len + 0.4);
    for (const [f, q, a] of [[760, 2.2, 1], [1500, 3, 0.7], [2900, 4, 0.35]]) {
      const b = c.createBiquadFilter(), k = c.createGain();
      b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; k.gain.value = a;
      mix.connect(b); b.connect(k); k.connect(g);
    }
    g.connect(this.out);
    g.gain.setValueAtTime(0.0001, t);
    let at = t;
    for (const [n, beats] of tune) {
      const d = beats * BEAT;
      if (n === null) g.gain.setTargetAtTime(0.0001, at, 0.05);
      else {
        o.frequency.setTargetAtTime(hz(n), at, 0.022);
        g.gain.setTargetAtTime(v * 1.15, at, 0.03);
        g.gain.setTargetAtTime(v * 0.8, at + d * 0.4, 0.1);
        depth.gain.setTargetAtTime(4, at, 0.02);
        depth.gain.setTargetAtTime(26, at + Math.min(0.22, d * 0.5), 0.12);
      }
      at += d;
    }
    g.gain.setTargetAtTime(0.0001, at - 0.04, 0.12);
  }

  bell(t, v = 0.2, f = 588) { for (const [k, a, fall] of [[1, 1, 2.6], [2.01, 0.6, 1.9], [2.42, 0.42, 1.4], [3.02, 0.3, 1], [4.6, 0.16, 0.5]]) this.tone(t, 'sine', f * k, this.env(t, v * a, 0.003, fall), fall + 0.1); }

  // ---------- pieces ----------
  // Three bells, then the curtain.
  bells(t) { for (let i = 0; i < 3; i++) this.bell(t + i * 0.75, 0.2 + i * 0.03); }

  curtain(t, len) {
    this.rise(t, len * 0.9, 0.07);
    this.strings(t, [-12, -5, 0, 3], len, 0.05, len * 0.6);
    this.roll(t + len - BEAT * 2, BEAT * 2, 0.35);
  }

  // The titles. Returns when each card should appear.
  titles(t, cast, crew) {
    const at = { open: t, cast: [], crew: [], film: 0, end: 0 };
    this.boom(t); this.crash(t); this.strings(t, [-12, 0, 7, 12, 15], BAR, 0.075);
    this.sing(t + BEAT / 2, [[19, 1], [20, 0.5], [19, 0.5], [17, 0.5], [15, 1]], 0.14);
    this.roll(t + BEAT * 3, BEAT);
    let b = t + BAR;
    const chords = [[-12, 0, 3, 7], [-16, -4, 3, 8], [-17, -5, 2, 11]], answers = [
      [[19, 0.5], [20, 0.5], [23, 0.5], [24, 1]], [[24, 0.5], [23, 0.5], [20, 0.5], [19, 1]], [[15, 0.5], [17, 0.5], [19, 0.5], [20, 0.5], [19, 0.5]], [[12, 0.5], [15, 0.5], [19, 0.5], [24, 1]]];
    cast.forEach((_, i) => { // dhoom, dhoom, DHOOM
      at.cast.push(b);
      [0, 0.75, 1.5].forEach((k, j) => { this.boom(b + k * BEAT, 0.6 + j * 0.16); this.strings(b + k * BEAT, chords[j].map((n) => n + (i % 2 ? 12 : 0) * (j === 2)), j === 2 ? BEAT * 2 : 0.34, 0.075 + j * 0.012); });
      this.crash(b + 1.5 * BEAT, 0.12);
      this.sing(b + 1.6 * BEAT, answers[i % 4], 0.12);
      this.groove(b + 4 * BEAT, 0.5, 0.4);
      b += BAR * 1.5;
    });
    const bars = Math.ceil(crew.length * 0.75), card = (bars * BAR) / crew.length;
    crew.forEach((_, i) => at.crew.push(b + i * card));
    this.groove(b, bars, 0.85);
    this.drone(b, bars * BAR, 0.1);
    const tune = [[19, 0.5], [20, 0.5], [19, 0.5], [17, 0.5], [15, 0.5], [17, 0.5], [19, 1], [15, 0.5], [17, 0.5], [15, 0.5], [14, 0.5], [12, 1.5], [null, 0.5], [12, 0.5], [15, 0.5], [19, 0.5], [20, 0.5], [23, 0.5], [20, 0.5], [19, 1]];
    let left = bars * 4; const part = [];
    for (const [n, k] of tune) { if (left <= 0) break; part.push([n, Math.min(k, left)]); left -= k; }
    this.sing(b, part, 0.24);
    b += bars * BAR;
    at.film = b;
    this.boom(b, 1); this.crash(b, 0.2); this.bell(b, 0.16); this.strings(b, [-12, -5, 0, 4, 7, 12], BAR * 1.15, 0.075);
    this.sing(b, [[16, 0.5], [19, 0.5], [24, 2.4]], 0.13);
    at.end = b + BAR * 1.1;
    return at;
  }

  // Quiet music under the whole film, from bar to bar, which makes way whenever somebody speaks.
  // zero: when the film began. from: where to start in it. end: when "The end" appears. cues: what is said. skies: visits to the cloud.
  under(zero, { from = 0, end, cues, skies = [] }) {
    const { c, out } = this, bed = c.createGain(), LOUD = 1, SOFT = 0.42, start = Math.max(from, 1.8), stop = end - 1.2;
    if (start >= stop) return;
    bed.connect(out);
    const g = bed.gain;
    g.setValueAtTime(0.0001, zero + start);
    g.linearRampToValueAtTime(SOFT, zero + start + 1.2);
    cues.forEach((q, i) => {
      const next = cues[i + 1]?.t0 ?? stop;
      if (q.t0 > start + 1.2) g.setTargetAtTime(SOFT, zero + q.t0 - 0.2, 0.09);
      if (q.t1 > start + 1.2 && next - q.t1 > 0.7) g.setTargetAtTime(LOUD, zero + q.t1, 0.18);
    });
    g.setTargetAtTime(0.0001, zero + stop, 0.35); // and leaves the floor to the finale
    this.out = bed;
    const chords = [[-12, 0, 7], [-16, -4, 3], [-9, 3, 7], [-17, -5, 2]], tunes = [[[12, 1], [15, 0.5], [14, 0.5], [12, 2]], [[7, 1], [8, 0.5], [11, 0.5], [12, 2]], [[19, 1], [17, 0.5], [15, 0.5], [14, 2]]];
    for (let n = 0, b = 1.8; b < stop - 0.3; n++, b += BAR) {
      if (b < start - 0.01) continue;
      const t = zero + b, up = skies.some((s) => b >= s.t0 && b < (s.t1 ?? Infinity)), late = b > stop * 0.72;
      this.pluck(t, n % 2 ? 0 : -5, 0.05); this.pluck(t + 2 * BEAT, n % 4 === 3 ? -12 : 0, 0.04);
      if (n % 2 === 0) this.strings(t, chords[(n / 2) % 4].map((k) => k + (up ? 12 : 0)), Math.min(BAR * 2.1, stop + 1 - b), 0.016, 1.1);
      if (up) [0, 1.5, 3].forEach((k, i) => this.bell(t + k * BEAT, 0.012, hz([24, 19, 27][(i + n) % 3])));
      else if (n % 4 === 2) this.sing(t, tunes[(n >> 2) % 3], 0.045);
      // a light hand drum once things get going, a little fuller towards the end
      if (n > 3 && !up) [0, 1.5, 2, 3].forEach((k, i) => this.drum(t + k * BEAT, ['ge', 'ti', 'na', 'ti'][i], late ? 0.11 : 0.07));
    }
    this.out = out;
  }

  // Small touches inside the film.
  enter(t) { this.drum(t, 'na', 0.2); this.drum(t + 0.15, 'ti', 0.2); this.drum(t + 0.3, 'dha', 0.26); }
  knock(t) { this.drum(t, 'ti', 0.2); this.pluck(t + 0.03, 0, 0.04); } // an object is put down, opened or closed
  smash(t) { this.drum(t, 'ge', 0.32); this.crash(t, 0.03); }
  shine(t) { [12, 16, 19].forEach((n, i) => this.bell(t + i * 0.09, 0.05, hz(n))); }
  gasp(t) { this.strings(t, [3, 8, 11], 0.9, 0.022); this.drum(t, 'ge', 0.22); }
  vision(t) { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => this.bell(t + i * 0.11, 0.045, hz(n + 12))); this.strings(t + 0.2, [0, 7, 12], 3.4, 0.014, 0.9); }
  light(t, len) { this.bell(t, 0.05, 1176); this.strings(t, [0, 7, 12, 16], len + 1, 0.014, len * 0.4); }
  // The end, the way a concert ends: one phrase three times, and home on Sa. t: when it starts. len: until that last note
  finale(t, len) {
    const step = len / 12;
    for (let i = 0; i < 12; i++) if (i % 4 < 3) this.drum(t + i * step, ['dha', 'ti', 'na'][i % 4], 0.2 + i * 0.012);
    this.strings(t, [-5, 2, 7, 11], len + 0.1, 0.028, len * 0.5);
    this.sing(t, [[7, len / BEAT / 3], [11, len / BEAT / 3], [14, len / BEAT / 3], [12, 3]], 0.075);
    const home = t + len;
    this.boom(home, 0.4); this.bell(home, 0.1); this.crash(home, 0.04);
    this.strings(home, [-12, 0, 4, 7, 12], 1.9, 0.034, 0.05);
    [0, -5, 0, -12].forEach((n, i) => this.pluck(home + i * 0.3, n, 0.07));
  }
}
