// making.js: backstage. Shows the film being made, piece by piece. Everything on this screen is
// the real thing as it arrives: the writers' ideas, the shots, the lines, the recorded voices.
import { draw } from './engine/rig.js';
import { poseFor } from './engine/moods.js';
import { hall } from './engine/hall.js';
import { PLACES } from './engine/film.js';
import { audio, freshAudio } from './engine/player.js';
import { thing } from './engine/things.js';
import { MODELS, LANGUAGES, voiceBy } from './models.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const safe = (s) => { const d = document.createElement('i'); d.textContent = s ?? ''; return d.innerHTML; };
const crop = (svg, box) => svg.replace(/viewBox="[^"]+"/, `viewBox="${box}" preserveAspectRatio="xMidYMin slice"`);
const bust = (look, pose = 'neutral', turn = 0) => crop(draw(look, pose, { turn }), '62 -10 296 350');
const face = (look) => crop(draw(look), '110 20 200 200');

// who does what, and which model it is
const crew = (language, voices) => [
  ['story', 'Story', `${MODELS.prism}, ${MODELS.think}`], ['screenplay', 'Screenplay', `${MODELS.chat}, ${MODELS.prism}`], ['dialogue', 'Dialogue', MODELS.think],
  ...(language === 'en' ? [] : [['language', `In ${LANGUAGES[language]}`, MODELS.translate]]),
  ['pictures', 'Illustrations', MODELS.chat], ['scenes', 'Scenes', 'Your browser'], ['voices', 'Voices', voiceBy(voices)], ['camera', 'Camera', 'Your browser']];

export class Making {
  constructor(root, { looks, people, topic, language = 'en', voices, onCancel }) {
    const CREW = crew(language, voices);
    Object.assign(this, { root, looks, people, language, jobs: CREW });
    root.innerHTML = `<header class="job"><h2></h2><p></p><button class="plain">Cancel</button></header>
      <div class="shop"><ol class="crew" style="--jobs:${CREW.length}">${CREW.map(([id, name, model]) => `<li data-id="${id}"><strong>${name}</strong><em>${model}</em><span></span></li>`).join('')}</ol><div class="table" aria-live="polite"></div></div>
      <div class="roller l"></div><div class="roller r"></div><ol class="scroll" aria-hidden="true">${'<li class="frame blank"></li>'.repeat(18)}</ol>`;
    root.querySelector('h2').textContent = /\?\s*$/.test(topic) ? topic : `Making a film about ${topic}`;
    root.querySelector('.plain').onclick = onCancel;
    this.table = root.querySelector('.table');
    this.scroll = root.querySelector('.scroll');
    this.waves = {};
    const start = Date.now(), clock = root.querySelector('.job p');
    const tick = () => { const s = Math.round((Date.now() - start) / 1000); clock.textContent = s < 75 ? `About a minute. ${s} seconds so far` : `Taking longer than usual. ${s} seconds so far`; };
    tick(); this.timer = setInterval(tick, 1000);
    this.job('story', 'Looking for the right trouble');
    this.lay('<h3>Who in the family has this very problem?</h3>');
  }

  // Which member of the crew is busy, and with what
  job(id, note, done) {
    const li = this.root.querySelector(`.crew [data-id=${id}]`);
    li.className = done ? 'done' : 'now';
    if (note !== undefined) li.lastChild.textContent = note;
  }

  // Which voice models have spoken so far
  voicedBy(voices) { this.root.querySelector('.crew [data-id=voices] em').textContent = voiceBy(voices); }

  lay(html) { this.table.innerHTML = ''; const d = el(`<div>${html}</div>`); this.table.append(d); return d; }

  ideas({ ideas, lead }) {
    this.job('story', lead ? `Prism says: ${lead === 'tale' ? 'tell it as a tale' : 'tell it straight'}` : 'Three writers, three ideas');
    this.lay(`<h3>Three writers are each trying a different idea</h3><ol class="writers">${ideas.map(({ who, idea }) => `<li><span class="niche">${bust(this.looks[who], 'think', 1)}</span><b>${safe(this.looks[who].name)}</b><p>${safe(idea)}</p><i><svg class="pen" viewBox="0 0 120 24"><path d="M2 14c8-14 14-14 16-2s8 10 12-2 10-10 12 2 8 10 12-2 10-10 12 2 8 10 12-2 10-10 12 2 8 8 14 0 8-6 12-2"/></svg></i></li>`).join('')}</ol><p class="meanwhile"></p>`);
    // the writers need half a minute: a good time to meet the family
    const known = Object.entries(this.people).sort(() => Math.random() - 0.5), note = this.table.querySelector('.meanwhile');
    const meet = (i) => { if (!note.isConnected) return; const [id, p] = known[i % known.length]; note.innerHTML = `<b>${safe(this.looks[id].name)}</b> <span></span>`; note.lastChild.textContent = p.known; setTimeout(meet, 6500, i + 1); };
    meet(0);
    this.writers = [...this.table.querySelectorAll('.writers li')];
    this.heroes = ideas.map((i) => i.who);
  }

  draft({ i, title }) {
    const li = this.writers?.[i];
    if (!li) return;
    li.classList.add('ready');
    li.querySelector('.niche').innerHTML = bust(this.looks[this.heroes[i]], 'delight', 0);
    li.querySelector('i').textContent = title;
    this.job('story', 'An editor reads the drafts');
  }

  story({ i, title }) {
    if (this.writers?.[i]) { this.draft({ i, title }); this.writers[i].classList.add('best'); this.table.querySelector('.writers').classList.add('chosen'); this.table.querySelector('h3').textContent = `The editor picks “${title}”`; this.table.querySelector('.meanwhile').remove(); }
    this.job('story', title, true);
    this.job('screenplay', 'Casting, moods and shots');
  }

  screenplay({ place, cast, billing = {}, beats }) {
    this.place = PLACES[place] || hall;
    this.cast = cast;
    this.job('screenplay', `${beats.length} shots planned`, true);
    this.job('dialogue', 'Everyone learns their lines');
    if (this.language !== 'en') this.job('language', 'Line by line');
    this.lay(`<h3>Tonight’s cast</h3><ul class="casting">${cast.map((id) => `<li><div class="actor">${draw(this.looks[id], 'explain')}</div><b>${safe(this.looks[id].name)}</b><p>${safe(billing[id])}</p></li>`).join('')}</ul>`);
    // one picture on the scroll for every moment of the film
    this.scroll.innerHTML = '';
    this.frames = beats.map((b, i) => {
      const li = el('<li class="frame"></li>'), look = this.looks[b.who], side = cast.indexOf(b.who) % 2 ? -1 : 1;
      li.style.setProperty('--wash', ['#12807C', '#EC5A8D', '#F6A800', '#5B2A6E', '#3F8F5B'][Math.max(0, cast.indexOf(b.who)) % 5]);
      li.style.animationDelay = `${i * 60}ms`;
      li.innerHTML = !look ? hall() : b.do === 'enter' || b.do === 'exit' ? draw(look, poseFor(b.mood), { turn: side }) : crop(draw(look, poseFor(b.mood), { turn: side }), b.shot === 'close' || b.shot === 'idea' || b.do === 'react' ? '90 66 240 278' : '40 -10 340 394');
      this.scroll.append(li);
      return li;
    });
    this.shown = Date.now();
  }

  async line({ n, beat }) {
    if (!this.pageAt) this.pageAt = wait(Math.max(0, 2200 - (Date.now() - this.shown))).then(() => { this.lay('<div class="page"></div>'); this.page = this.table.querySelector('.page'); });
    await this.pageAt;
    if (!this.page?.isConnected) return;
    const p = el('<p><b></b><span></span></p>');
    p.firstChild.textContent = beat.who ? this.looks[beat.who].name : 'Narrator';
    p.lastChild.textContent = beat.text;
    this.page.append(p);
    this.seek(n);
  }

  seek(n) { const f = this.frames?.[n]; if (f) this.scroll.scrollLeft = f.offsetLeft - this.scroll.clientWidth / 2; }

  // A clip has been recorded: draw its sound on the scroll. data: the mp3
  async voice(n, beat, data, count, total) {
    this.job('voices', count < total ? `${count} of ${total} recorded` : `${total} lines recorded`, count === total);
    try {
      const b = await new Promise((ok, no) => { audio().decodeAudioData(data.slice(0), ok, no); }), d = b.getChannelData(0), bars = 26, step = Math.floor(d.length / bars);
      const loud = Array.from({ length: bars }, (_, i) => { let s = 0; for (let j = 0; j < step; j += 8) s += d[i * step + j] ** 2; return Math.sqrt((s * 8) / step); }), top = Math.max(...loud, 0.01);
      const colour = beat.who ? '#F6A800' : '#FFF1D2';
      const svg = `<svg class="wave" viewBox="0 0 ${bars * 10} 60" preserveAspectRatio="none"><path stroke="${colour}" d="${loud.map((v, i) => { const h = 3 + (v / top) * 25; return `M${i * 10 + 5} ${30 - h}V${30 + h}`; }).join('')}"/></svg>`;
      this.waves[n] = { who: beat.who, svg };
      this.frames?.[n]?.append(el(svg));
      this.wall?.append(this.waveRow(this.waves[n]));
    } catch { /* no picture for this one */ }
  }

  waveRow({ who, svg }) { return el(`<li><span class="face" style="background:var(--pink)">${who ? face(this.looks[who]) : ''}</span>${svg}</li>`); }

  // Everything that will appear in the sky while somebody explains, as it was chosen
  async pictures({ lines }) {
    await this.pageAt;
    this.job('dialogue', 'Everyone knows their lines', true);
    if (this.language !== 'en') this.job('language', `All of it, in ${LANGUAGES[this.language]}`, true);
    const seen = new Map(lines.flatMap((l) => l.draw).filter((d) => d.op === 'put').reverse().map((d) => [d.id, d.label])), list = [...seen].reverse().slice(0, 10);
    if (!list.length) return this.job('pictures', 'None needed', true);
    this.job('pictures', 'Sketching what gets explained');
    this.lay(`<h3>Illustrating the explanations</h3><ul class="sketches">${list.map(([id, label], i) => `<li style="animation-delay:${i * 190}ms"><svg viewBox="-66 -66 132 132">${thing(id.split('#')[0])}</svg><b>${safe(label)}</b></li>`).join('')}</ul>`);
    await wait(list.length * 190 + 1500);
    return this.job('pictures', `${seen.size} drawings, ${lines.length} scenes in the clouds`, true);
  }

  // Hang the scenery, layer by layer, and put the cast in it
  async build(open) {
    await this.pageAt;
    this.job('dialogue', 'Everyone knows their lines', true);
    this.job('scenes', 'Painting and hanging the scenery');
    const set = this.lay('<h3>Building the set</h3><div class="set"></div>').querySelector('.set'), layers = this.place.layers();
    for (const [i, l] of layers.entries()) { const s = el(l.svg); s.style.animationDelay = `${i * 420}ms`; set.append(s); }
    await wait(layers.length * 420 + 250);
    open.forEach((id, i) => {
      const d = el(`<div class="stands">${draw(this.looks[id], 'neutral', { turn: i ? -1 : 1 })}</div>`), w = 27 * (this.looks[id].size || 1);
      Object.assign(d.style, { width: `${w}%`, aspectRatio: '420 / 560', left: `${(open.length > 1 ? 30 + i * 40 : 50) - w / 2}%`, animationDelay: `${i * 180}ms` });
      d.firstChild.style.position = 'static';
      set.append(d);
    });
    await wait(1100);
    this.job('scenes', 'The set is ready', true);
  }

  // Show the recordings that are in, until all of them are
  async record(all) {
    let ready = false;
    all.then(() => { ready = true; }, () => { ready = true; });
    await wait(0);
    if (ready) return;
    this.wall = this.lay('<h3>Recording the voices</h3><ul class="waves"></ul>').querySelector('.waves');
    for (const w of Object.values(this.waves)) this.wall.append(this.waveRow(w));
    await all;
    await wait(500);
  }

  // Run the whole film past the camera, fast and silent
  async rehearse(film, holder) {
    this.job('camera', 'Rehearsing every move');
    const finder = this.lay('<h3>Rehearsing the camera</h3><div class="finder"></div>').querySelector('.finder'), seconds = 5, start = performance.now(), from = 2.6, to = film.reel.end;
    finder.append(holder);
    await new Promise((done) => {
      const step = (now) => { const k = Math.min(1, Math.max(0, (now - start) / 1000 / seconds)); film.render(from + (to - from) * k); this.seek(Math.floor(k * this.frames.length)); if (k < 1 && this.root.isConnected) requestAnimationFrame(step); else done(); };
      requestAnimationFrame(step);
    });
    this.job('camera', 'Every move is set', true);
  }

  // Resolves when the viewer is ready to go in
  ready(title) {
    clearInterval(this.timer);
    this.root.querySelector('.job p').textContent = '';
    this.jobs.forEach(([id]) => this.job(id, undefined, true));
    this.lay('<div class="done-note"><h3></h3><p>Your film is ready, and the doors are open.</p><button class="go">Take your seat</button></div>').querySelector('h3').textContent = title;
    const go = this.table.querySelector('.go');
    go.focus({ preventScroll: true });
    return new Promise((r) => { go.onclick = () => { freshAudio(); r(); }; });
  }

  trouble(message, again) {
    clearInterval(this.timer);
    this.root.querySelector('.crew .now')?.classList.remove('now');
    const d = this.lay('<div class="trouble"><h3>The film could not be finished</h3><p></p><button class="go">Try again</button></div>');
    d.querySelector('p').textContent = message;
    d.querySelector('.go').onclick = again;
  }

  close() { clearInterval(this.timer); this.root.innerHTML = ''; }
}
