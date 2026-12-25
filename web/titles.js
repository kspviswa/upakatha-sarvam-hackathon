// titles.js: the opening titles, the way an evening serial does them. Dhoom, dhoom, DHOOM: every
// member of the cast looks away, looks the other way, and then straight at you.
import { draw } from './engine/rig.js';
import { hall } from './engine/hall.js';
import { PLACES } from './engine/film.js';
import { BEAT } from './score.js';

const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const safe = (s) => { const d = document.createElement('i'); d.textContent = s ?? ''; return d.innerHTML; };
export const PAIRS = [['#A31621', '#C9303A'], ['#12807C', '#17918C'], ['#5B2A6E', '#7A3B90'], ['#C4761A', '#E9A21B']];
export const LAST = { krishna: 'delight', shakuni: 'lean', drona: 'stern', bhishma: 'stern', balarama: 'angry' };

export const CREW = [['Story, screenplay and dialogue', 'Sarvam 105B'], ['Voices', 'Bulbul by Sarvam'], ['Sets, camera and music', 'Your browser'], ['Created by', 'Viswa Kumar']];

export class Titles {
  // cast: [{ id, credit, voice }]
  constructor(root, { looks, cast, place }) {
    this.root = root;
    this.cast = cast;
    root.classList.add('titles');
    root.innerHTML = `<div class="tc opening on"><i class="rays"></i><div><h2>Upakatha</h2><p>presents</p></div></div>
      ${cast.map(({ id, credit, voice }, i) => { const [a, b] = PAIRS[i % 4]; return `<div class="tc star ${i % 2 ? 'flip' : ''}" style="--a:${a};--b:${b};--len:${looks[id].name.length}"><i class="rays"></i>
        ${[[-1, 'think'], [1, 'neutral'], [0, LAST[id] || 'explain']].map(([turn, pose]) => `<div class="take">${draw(looks[id], pose, { turn })}</div>`).join('')}
        <i class="flash"></i><div class="name"><h2>${safe(looks[id].name)}</h2><p>${safe(credit)}</p><small>Voiced by ${safe(voice)}</small></div></div>`; }).join('')}
      ${CREW.map(([job, who], i) => `<div class="tc credit ${i % 2 ? 'flip' : ''}"><p>${job}</p><h2>${who}</h2></div>`).join('')}`;
    const set = el('<div class="tc backdrop"></div>');
    set.innerHTML = (PLACES[place] || hall).layers().map((l) => l.svg).join('');
    root.prepend(set);
    this.set = set;
    this.opening = root.querySelector('.opening');
    this.stars = [...root.querySelectorAll('.star')];
    this.credits = [...root.querySelectorAll('.credit')];
  }

  // at: when each card appears, from the band. now(): the same clock. Resolves at the film's own title.
  play(at, now) {
    return new Promise((done) => {
      this.finish = done;
      const step = () => {
        if (!this.finish) return;
        const t = now();
        this.show(at, t);
        if (t >= at.film) this.skip(); else requestAnimationFrame(step);
      };
      step();
    });
  }

  show(at, t) {
    const on = (e, yes) => { if (e.on !== yes) { e.on = yes; e.classList.toggle('on', yes); } };
    on(this.opening, t < (at.cast[0] ?? at.crew[0]));
    this.stars.forEach((e, i) => {
      const from = at.cast[i], live = t >= from && t < (at.cast[i + 1] ?? at.crew[0]);
      on(e, live);
      if (!live) return;
      const beat = (t - from) / BEAT, take = beat < 0.75 ? 0 : beat < 1.5 ? 1 : 2;
      if (e.take !== take) { e.take = take; [...e.querySelectorAll('.take')].forEach((d, j) => { d.style.visibility = j === take ? 'visible' : 'hidden'; }); }
      e.classList.toggle('named', beat > 2.3);
      const hit = beat - [0, 0.75, 1.5][take]; // each hit lands closer, then drifts
      e.querySelector('.flash').style.opacity = Math.max(0, 0.75 - hit * 3.2);
      e.querySelectorAll('.take')[take].firstChild.style.transform = `translateY(${beat > 2.3 ? 0 : -[2, 7, 11][take]}%) scale(${(beat > 2.3 ? 1.02 : [1.1, 1.45, 1.85][take]) + Math.min(0.2, hit * 0.035)})`;
    });
    const crew = t >= at.crew[0];
    on(this.set, crew);
    if (crew) [...this.set.children].forEach((s, i) => { s.style.transform = `translateX(${(-(t - at.crew[0]) * (4 + i * 5)).toFixed(1)}px) scale(1.12)`; });
    this.credits.forEach((e, i) => on(e, t >= at.crew[i] && t < (at.crew[i + 1] ?? at.film)));
  }

  skip() { const f = this.finish; this.finish = null; this.root.remove(); f?.(); }
}

export const TITLES_CSS = `
.titles{position:absolute;inset:0;overflow:hidden;background:#7C0F1B;color:#FFF1D2;container-type:inline-size;z-index:2}
.titles .tc{position:absolute;inset:0;visibility:hidden;overflow:hidden}
.titles .tc.on{visibility:visible}
.titles h2{font:400 10cqw/1 Shrikhand,serif;color:#F6A800;margin:0;-webkit-text-stroke:.9cqw #2B1A10;paint-order:stroke fill}
.titles p{margin:.35em 0 0;font-size:3.1cqw;line-height:1.2;font-weight:600;text-wrap:balance}
.titles small{display:block;margin-top:.7em;font-size:1.9cqw;font-weight:600}
.titles .rays{position:absolute;left:50%;top:55%;width:150cqw;height:150cqw;margin:-75cqw;background:repeating-conic-gradient(var(--a,#7C0F1B) 0 9deg,var(--b,#A31621) 9deg 18deg);animation:rays 60s linear infinite}
@keyframes rays{to{transform:rotate(1turn)}}
.titles .opening{display:grid;place-items:center;text-align:center}
.titles .opening>div{position:relative}.titles .opening h2{font-size:17cqw}
.titles .opening p{font-size:4cqw}
.titles .take{position:absolute;left:50%;bottom:-16cqw;width:48cqw;height:64cqw;margin-left:-24cqw;visibility:hidden;transition:left .22s cubic-bezier(.3,1.3,.5,1)}
.titles .star:not(.on) .take{visibility:hidden!important}
.titles .take svg{width:100%;height:100%;overflow:visible;transform-origin:50% 30%}
.titles .named .take{left:27%}.titles .flip.named .take{left:73%}
.titles .flash{position:absolute;inset:0;background:#FFF1D2;opacity:0}
.titles .name{position:absolute;left:51%;right:4%;top:50%;transform:translateY(-50%);opacity:0}
.titles .name h2{font-size:min(10cqw,calc(74cqw / var(--len)))}
.titles .flip .name{left:4%;right:51%;text-align:right}
.titles .named .name{opacity:1;transition:opacity .15s}
.titles .backdrop svg{position:absolute;inset:0;width:100%;height:100%}
.titles .backdrop{--wall:#3F8F5B}
.titles .backdrop::after{content:'';position:absolute;inset:0;background:rgba(22,10,42,.62)}
.titles .credit{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:0 8cqw}
.titles .credit.flip{align-items:flex-end;text-align:right}
.titles .credit h2{font-size:8cqw}
@media (prefers-reduced-motion:reduce){.titles .rays{animation:none}.titles .take{transition:none}}
`;
