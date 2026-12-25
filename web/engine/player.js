// player.js: brings fixed poses to life. A pose never tweens; it snaps, with a small
// squash, while blinking, breathing and mouth shapes run on top.
import { draw } from './rig.js';
import { rng, hash } from './ink.js';

const cache = new Map();
const picture = (look, pose, turn) => {
  const k = `${look.id}/${pose}/${turn}`;
  if (!cache.has(k)) cache.set(k, draw(look, pose, { turn }));
  return cache.get(k);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let ctx; // one AudioContext, created on the first user gesture
export const audio = () => (ctx ??= new (window.AudioContext || window.webkitAudioContext)());
// A new one for every film, opened by the tap that starts it. An old one can go silent for good
// after the computer sleeps or the speakers change.
export function freshAudio() { ctx?.close().catch(() => {}); ctx = null; audio().resume().catch(() => {}); }

export class Actor {
  constructor(el, look, pose = 'neutral', turn = 0) {
    this.el = el;
    this.turn = turn;
    el.classList.add('actor');
    this.cast(look, pose);
    this.blink();
  }

  cast(look, pose = 'neutral') {
    this.look = look;
    this.rand = rng(hash(look.id));
    this.pose(pose, true);
  }

  pose(name, force = false) {
    if (name === this.current && !force) return;
    this.current = name;
    this.el.innerHTML = picture(this.look, name, this.turn);
    this.mouths = [...this.el.querySelectorAll('.m')];
    this.open = this.el.querySelector('.eyes-open');
    this.shut = this.el.querySelector('.eyes-shut');
    this.shape = 0;
    this.el.classList.remove('snap');
    void this.el.offsetWidth; // restart the squash
    this.el.classList.add('snap');
  }

  // -1 faces screen left, 0 faces the viewer, 1 faces screen right
  face(turn) {
    if (turn === this.turn) return;
    this.turn = turn;
    this.pose(this.current, true);
  }

  // 0 = resting mouth, 3 = wide open
  mouth(i) {
    if (i === this.shape) return;
    this.shape = i;
    this.mouths.forEach((m, k) => { m.style.display = k === i ? '' : 'none'; });
  }

  async blink() {
    for (;;) {
      await wait(1800 + this.rand() * 3600);
      if (!this.open) continue; // happy eyes are already shut
      const [o, s] = [this.open, this.shut];
      o.style.display = 'none'; s.style.display = '';
      await wait(120);
      o.style.display = ''; s.style.display = 'none';
    }
  }

  // Lip-sync to real audio. Resolves when the clip ends.
  async speak(buffer, { signal } = {}) {
    const c = audio(), src = c.createBufferSource(), an = c.createAnalyser();
    an.fftSize = 512;
    src.buffer = buffer;
    src.connect(an).connect(c.destination);
    const data = new Uint8Array(an.fftSize);
    let live = true, last = 0;
    const done = new Promise((r) => { src.onended = r; });
    signal?.addEventListener('abort', () => { try { src.stop(); } catch { /* already stopped */ } });
    const tick = (t) => {
      if (!live) return;
      if (t - last > 70) {
        last = t;
        an.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += (v - 128) ** 2;
        const rms = Math.sqrt(sum / data.length) / 128;
        this.mouth(rms < 0.02 ? 0 : rms < 0.07 ? 1 : rms < 0.15 ? 2 : 3);
      }
      requestAnimationFrame(tick);
    };
    if (!signal?.aborted) { src.start(); requestAnimationFrame(tick); await done; }
    live = false;
    this.mouth(0);
  }

  // No audio yet? Mime the line at a natural reading speed.
  async mime(text, { signal } = {}) {
    for (const word of text.split(/\s+/)) {
      for (let i = 0; i < Math.max(1, Math.round(word.length / 3)); i++) {
        if (signal?.aborted) return this.mouth(0);
        this.mouth(1 + Math.floor(this.rand() * 3));
        await wait(95);
      }
      this.mouth(0);
      await wait(/[.,?!…]$/.test(word) ? 260 : 45);
    }
  }
}

export const CSS = `
.actor{display:block}
.actor svg{display:block;width:100%;height:100%;overflow:visible}
.actor .breath{transform-box:fill-box;transform-origin:50% 100%;animation:breathe 3.4s ease-in-out infinite}
.actor.snap{animation:snap .26s cubic-bezier(.3,1.6,.5,1)}
@keyframes breathe{50%{transform:scale(1.006,.988)}}
@keyframes snap{0%{transform:scale(1.07,.92)}100%{transform:none}}
.actor{transform-origin:50% 100%}
@media (prefers-reduced-motion:reduce){.actor .breath,.actor.snap{animation:none}}
`;
