// main.js: the way in. Pick a topic, watch the film being made, take a seat, watch the film.
import { Actor, CSS, audio, freshAudio } from './engine/player.js';
import { draw } from './engine/rig.js';
import { Film, FILM_CSS } from './engine/film.js';
import { cast, people, voiceOf } from './casts/mahabharata/cast.js';
import { Theatre, THEATRE_CSS } from './theatre.js';
import { Making } from './making.js';
import { Titles, TITLES_CSS } from './titles.js';
import { credits, MARK, MODELS } from './models.js';
import { tell } from './story.js';
import { speak as say, voiceKind, LANGUAGES as CODES } from './sarvam.js';
import { Band } from './score.js';
import { TOPICS } from './topics.js';
import { keep, discard, mine, house, saved, poster, saving, starsOf } from './library.js';
import { video, download } from './video.js';

document.head.append(Object.assign(document.createElement('style'), { textContent: CSS + FILM_CSS + THEATRE_CSS + TITLES_CSS }));
const $ = (s, from = document) => from.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const { looks } = cast, making = $('#making'), show = $('#show');
// the little picture in the browser's tab: Krishna, drawn like everybody else
const badge = Object.assign(document.createElement('template'), { innerHTML: draw(looks.krishna, 'explain') }).content.firstElementChild;
for (const [k, v] of [['viewBox', '50 14 320 320'], ['width', 128], ['height', 128]]) badge.setAttribute(k, v);
badge.insertAdjacentHTML('afterbegin', '<rect x="50" y="14" width="320" height="320" rx="72" fill="#F6A800"/><style>.m:not(.m0),.eyes-shut{display:none}</style>');
document.head.append(Object.assign(document.createElement('link'), { rel: 'icon', type: 'image/svg+xml', href: `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(badge))}` }));
const boxes = (busy = []) => { const free = ['bhishma', 'draupadi', 'shakuni', 'drona', 'yudhishthira', 'arjuna', 'balarama'].filter((id) => !busy.includes(id)).map((id) => looks[id]); return [free.slice(0, 2), free.slice(2, 4)]; };
const scene = (name) => { document.body.dataset.scene = name; $('#home').hidden = name !== 'home'; making.hidden = name !== 'making'; show.hidden = name !== 'show'; };

// ---------- front of house ----------
// The house lights are down, so that only the curtain and the stage are bright.
const playhouse = new Theatre($('#playhouse'), boxes(['krishna', 'subhadra', 'abhimanyu']));
playhouse.lights(false);
const players = [['krishna', -94, 1, 'explain'], ['subhadra', 1096, -1, 'delight']].map(([id, x, turn, pose]) => {
  const div = document.createElement('div');
  $('.players').append(div);
  return { actor: new Actor(div, looks[id], pose, turn), div, x, size: looks[id].size || 1 };
});
function layHero() {
  const hero = $('.hero'), W = hero.clientWidth, small = W <= 640, unit = small ? W / 1010 : Math.min(1.2, W / 1300, (innerHeight * 0.94) / 900);
  const x = W / 2, top = (small ? 170 : 150) * unit;
  hero.style.setProperty('--hero', `${top + 750 * unit}px`);
  hero.style.setProperty('--opening', `${(small ? 960 : 900) * unit}px`);
  hero.style.setProperty('--bill', `${top + 250 * unit}px`);
  playhouse.fit({ unit, x, y: top + 310 * unit });
  for (const p of players) {
    const w = 300 * p.size * unit, h = (w * 560) / 420;
    Object.assign(p.div.style, { width: `${w}px`, height: `${h}px`, left: `${x + (p.x - 500) * unit - w / 2}px`, top: `${top + 642 * unit - h * 0.985}px` });
    p.div.hidden = small;
  }
}
layHero();
addEventListener('resize', layHero);

for (const { name, hook } of TOPICS) {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: name, title: hook });
  b.onclick = () => { $('#topic').value = name; mark(); };
  $('.topics').append(b);
}
const mark = () => { for (const b of $('.topics').children) b.setAttribute('aria-pressed', b.textContent === $('#topic').value); };
$('#topic').oninput = mark;
mark();
const own = $('#own-key'), tongueNow = () => $('[name=language]:checked').value;
$('#ask').onsubmit = (e) => { e.preventDefault(); const topic = $('#topic').value.trim(), known = TOPICS.find((t) => t.name === topic); if (topic) begin(known?.ask || topic, topic); };

// How it works: the few steps from a topic to a film, and who does each. Two of them happen side by side.
const step = ([title, does, by]) => `<li class="step"><h3>${title}</h3><p>${does}</p>${by ? `<small>${by}</small>` : ''}</li>`, NEXT = '<li class="next" aria-hidden="true"></li>';
$('#works .flow').innerHTML = [
  step(['Your question', 'Anything in tech, in one of four languages']),
  step(['Understand', 'What do they really want to know?', MODELS.prism]),
  step(['Story', 'Plans the answer, then writes every line', MODELS.glm]),
  step(['Direction', 'Moods and shots. Then every strong feeling is checked', `${MODELS.chat}, then ${MODELS.prism}`]),
  `<li class="both"><ol>${step(['Translation', 'For Hindi, Tamil and Telugu', MODELS.translate])}${NEXT}${step(['Voices', 'Every character has their own', MODELS.flash])}</ol><ol>${step(['Cloud drawings', 'What Krishna draws as he teaches', MODELS.chat])}</ol></li>`,
  step(['Film', 'Characters, objects, camera and music, all in code', 'Your browser']),
].join(NEXT);
const works = $('#works');
$('.how-link').onclick = () => works.showModal();
works.onclick = (e) => { if (e.target === works) works.close(); }; // a tap outside closes it

// The family portrait. Whoever you pick walks out of it to their own story, and whoever was there walks back.
const PORTRAIT = [['bhishma', 11, 0], ['drona', 30.5, 0], ['yudhishthira', 48.5, 0], ['arjuna', 68, 0], ['shakuni', 89, 0], ['balarama', 20, 1], ['subhadra', 39, 1], ['krishna', 57.5, 1], ['abhimanyu', 75, 1], ['draupadi', 91, 1]];
const portrait = PORTRAIT.map(([id, x, front]) => {
  const b = document.createElement('button'), w = (front ? 24 : 22.5) * (looks[id].size || 1);
  b.setAttribute('aria-label', looks[id].name);
  Object.assign(b.style, { width: `${w}%`, left: `${x - w / 2}%`, bottom: front ? '1%' : '23%', zIndex: front ? 2 : 1 });
  const div = document.createElement('div');
  b.append(div, Object.assign(document.createElement('span'), { className: 'tag', textContent: looks[id].name }));
  $('.portrait').append(b);
  const one = { id, x, b, actor: new Actor(div, looks[id], 'neutral', x < 50 ? 1 : -1) };
  b.onclick = () => meet(one);
  return one;
});
const star = new Actor($('.spot div'), looks.krishna, 'explain', 0), calm = matchMedia('(prefers-reduced-motion: reduce)');
// Walks a drawing from one place on the page to where it now stands, step by step.
function stroll(el, from, seconds) {
  el.getAnimations().forEach((a) => a.id === 'stroll' && a.cancel());
  const to = el.getBoundingClientRect(), dx = from.x - to.x, dy = from.y - to.y, size = from.width / to.width, steps = 8;
  const walk = el.animate(Array.from({ length: steps + 1 }, (_, i) => {
    const k = i / steps, left = 1 - k * k * (3 - 2 * k), hop = i % 2 ? 1 : 0;
    return { transformOrigin: '0 0', transform: `translate(${dx * left}px, ${dy * left - hop * 14}px) scale(${1 + (size - 1) * left}) rotate(${hop ? (i % 4 === 1 ? 3 : -3) : 0}deg)` };
  }), { duration: seconds * 1000, easing: 'linear' });
  walk.id = 'stroll';
  return walk.finished.then(() => true, () => false); // false: somebody else was picked meanwhile
}
// Room for the longest story, so that the page never moves when somebody else is picked.
function roomy() {
  const box = $('.tells'), [name, ...rows] = box.children, now = [name, ...rows].map((e) => e.textContent);
  box.style.minHeight = '';
  const most = Math.max(...portrait.map(({ id }) => { name.textContent = looks[id].name; rows[0].textContent = people[id].is; rows[1].textContent = people[id].known; return box.offsetHeight; }));
  [name, ...rows].forEach((e, i) => { e.textContent = now[i]; });
  box.style.minHeight = `${most}px`;
}
let out; // who is out of the group now
async function meet(one) {
  if (one === out) return;
  const back = out, spot = $('.spot div'), here = spot.getBoundingClientRect(), there = one.b.firstChild.getBoundingClientRect(), walks = back && !calm.matches;
  out = one;
  for (const p of portrait) {
    p.b.setAttribute('aria-pressed', p === one);
    p.b.tabIndex = p === one ? -1 : 0;
    p.actor.turn = Math.sign(one.x - p.x) || 1;
    p.actor.pose('neutral', true);
  }
  $('.who h3').textContent = looks[one.id].name;
  document.querySelectorAll('.who p').forEach((e, i) => { e.textContent = i ? people[one.id].known : people[one.id].is; });
  star.turn = walks ? Math.sign(here.x - there.x) || 1 : 0;
  star.cast(looks[one.id], walks ? 'neutral' : 'explain');
  if (!walks) return;
  stroll(back.b.firstChild, here, 0.9);
  if (await stroll(spot, there, 0.9)) { star.turn = 0; star.pose('explain', true); }
}
meet(portrait.find((p) => p.id === 'krishna'));
roomy();
document.fonts.ready.then(roomy);
addEventListener('resize', roomy);

// ---------- the key ----------
// Always the visitor's own. It lives in this tab, and nowhere else.
const setKey = (key) => { own.value = key; if (key) sessionStorage.setItem('sarvam-key', key); else sessionStorage.removeItem('sarvam-key'); };
own.value = sessionStorage.getItem('sarvam-key') || '';
own.oninput = () => setKey(own.value.trim());
async function needKey() {
  if (own.value.trim()) { setKey(own.value.trim()); return true; }
  const box = $('#key'), field = $('input', box);
  field.value = '';
  box.returnValue = 'cancel';
  box.showModal();
  await new Promise((r) => { box.onclose = r; });
  if (box.returnValue !== 'save' || !field.value.trim()) return false;
  setKey(field.value.trim());
  return true;
}

// ---------- making a film ----------
const TROUBLE = { 402: 'Your Sarvam account has run out of credits.', 401: 'Sarvam did not accept the key. Check it and try again.', 403: 'Sarvam did not accept the key. Check it and try again.', 429: 'Sarvam is very busy right now. Wait a few seconds and try again.' };

async function begin(topic, name) {
  freshAudio(); // this tap is what lets us play sound later
  if (!(await needKey())) return;
  const tongue = tongueNow();
  const stop = new AbortController(), { signal } = stop;
  scene('making');
  const desk = new Making(making, { looks, people, topic: name, language: tongue, voices: [voiceKind()], onCancel: () => { stop.abort(); desk.close(); scene('home'); } });
  try { await make(desk, topic, tongue, signal); }
  catch (e) {
    if (signal.aborted) return;
    if (e.status === 401 || e.status === 403) setKey('');
    console.error(e);
    desk.trouble(TROUBLE[e.status] || 'The connection to Sarvam dropped halfway. Nothing is wrong with your topic.', () => { desk.close(); begin(topic, name); });
  }
}

async function make(desk, topic, tongue, signal) {
  const clips = {}, voices = new Set(), waiting = [], recording = [];
  let script, open, billing, sketches, count = 0, busy = 0;
  // record three lines at a time, starting while the rest are still being written
  const record = () => {
    while (busy < 3 && waiting.length) {
      const { n, beat } = waiting.shift();
      busy++;
      recording.push(speak(beat, tongue, signal, (by) => { voices.add(by); desk.voicedBy([...voices]); }).then((data) => { if (data) { clips[beat.text] = data; desk.voice(n, beat, data, ++count, recording.total ?? '…'); } }).finally(() => { busy--; record(); }));
    }
  };
  const on = (e) => {
    if (signal.aborted) return;
    if (e.event === 'question' || e.event === 'writing' || e.event === 'story') desk[e.event](e);
    if (e.event === 'screenplay') { ({ open, billing } = e); recording.total = e.beats.filter((b) => ['say', 'tell', 'narrate'].includes(b.do)).length; desk.screenplay(e); desk.job('voices', 'Warming up'); }
    if (e.event === 'line') { desk.line(e); waiting.push(e); record(); }
    if (e.event === 'pictures') sketches = e;
  };
  ({ script } = await tell({ topic, language: tongue }, own.value.trim(), { on, signal }));
  const voiced = (async () => { while (busy || waiting.length) await wait(100); })();
  if (sketches) await desk.pictures(sketches);
  await desk.build(open);
  await desk.record(voiced);
  if (signal.aborted) return;
  const film = ready(script, (beat) => clips[beat.text]);
  await film.ready;
  await desk.rehearse(film, film.el);
  if (signal.aborted) return;
  await desk.ready(script[0].title);
  desk.close();
  script[0].billing ??= billing;
  script[0].voices = [...voices];
  // kept in this browser, so that it can be watched and downloaded again
  await keep({ topic, script, clips }).then(shelve, console.error);
  await screening(film, script);
}

async function speak(beat, tongue, signal, spoke) {
  for (let i = 0; i < 3 && !signal.aborted; i++) {
    try { const { audio: data, by } = await say({ text: beat.text.slice(0, 500), mood: beat.mood, voice: voiceOf(beat.who || 'narrator'), language: CODES[tongue] }, own.value.trim(), { signal }); spoke(by); return data.buffer; } catch { /* try once more */ }
    await wait(600 * (i + 1));
  }
  return null; // the film mimes this line
}

function ready(script, sound) {
  const el = document.createElement('div');
  return new Film(el, { script, looks, sound: async (beat) => (await sound(beat))?.slice(0), band: () => new Band(0.85) });
}

// ---------- the show ----------
async function save(film, script, options) { download(await video(film, { stars: starsOf(script[0]), ...options }), script[0].title); }

// The curtain is down while the film's sound is still loading.
async function screening(film, script, file) {
  const [head] = script, stars = starsOf(head);
  let loaded = false;
  scene('show');
  show.className = 'titles';
  show.innerHTML = '<div class="house-holder" style="position:absolute;inset:0"></div><div class="controls"><button class="go main" hidden>Skip titles</button><button class="go leave">Leave</button></div>';
  const theatre = new Theatre($('.house-holder', show), boxes(head.cast)), [main, leave] = show.querySelectorAll('.controls button');
  theatre.screen.append(film.el, Object.assign(document.createElement('div'), { className: 'mark', textContent: MARK }));
  const lay = () => {
    const W = innerWidth, H = innerHeight, end = Math.min(W / 1000, H / 620), unit = Math.min(end * 0.58, H / 1200);
    theatre.fit({ unit, x: W / 2, y: H * 0.5 - 10 * unit, end, endX: W / 2, endY: H / 2 });
    if (loaded) film.render(film.time);
  };
  lay();
  addEventListener('resize', lay);
  let gone = false;
  const out = () => { gone = true; film.pause(); removeEventListener('resize', lay); removeEventListener('keydown', keys); band?.stop(0.2); titles?.skip(); show.innerHTML = ''; scene('home'); };
  const keys = (e) => { if (e.code === 'Space' && !e.target.closest('button') && ['playing', 'paused'].includes(film.state)) { e.preventDefault(); film.toggle(); } if (e.code === 'Escape') out(); };
  addEventListener('keydown', keys);
  leave.onclick = out;
  film.el.onclick = () => film.state === 'playing' && film.pause();
  film.el.addEventListener('state', ({ detail }) => {
    show.classList.toggle('paused', detail === 'paused');
    if (detail === 'playing' || detail === 'paused') main.textContent = detail === 'playing' ? 'Pause' : 'Resume';
  });

  let titles, band;
  await Promise.race([audio().resume(), wait(1200)]);
  if (audio().state !== 'running') { // the browser wants a tap first
    const hold = Object.assign(document.createElement('button'), { className: 'go hold', textContent: 'Turn on the sound' });
    show.append(hold);
    await new Promise((r) => { hold.onclick = () => { freshAudio(); r(); }; });
    hold.remove();
    await Promise.race([audio().resume(), wait(1200)]);
  }
  await film.ready;
  loaded = true;
  if (gone) return;
  const c = audio();
  const run = async () => {
    show.className = 'titles';
    film.time = 0; film.render(0);
    const holder = document.createElement('div');
    theatre.screen.append(holder);
    titles = new Titles(holder, { looks, cast: stars, head });
    main.textContent = 'Skip titles';
    main.hidden = false;
    band = new Band(0.8);
    let skipped = false;
    main.onclick = () => { skipped = true; band.stop(0.3); titles.skip(); theatre.curtains(true); };
    // three bells, the lights go down, the curtain opens and we go in
    const t0 = c.currentTime + 0.25;
    band.bells(t0);
    await wait(900); theatre.lights(false);
    await wait(1500);
    if (gone) return;
    if (!skipped) {
      band.curtain(c.currentTime + 0.05, 3);
      theatre.curtains(true);
      const start = c.currentTime + 3.05, at = band.titles(start, stars, credits(head));
      await wait(1100);
      theatre.dolly(1, skipped ? 1.2 : 4.4);
      if (!skipped) await titles.play(at, () => c.currentTime);
    } else theatre.dolly(1, 1.6);
    if (gone) return;
    theatre.curtains(true);
    if (theatre.z < 1 && skipped) await theatre.dolly(1, 1);
    show.className = '';
    main.onclick = () => film.toggle();
    const over = new Promise((r) => { const f = ({ detail }) => { if (detail === 'ended') { film.el.removeEventListener('state', f); r(); } }; film.el.addEventListener('state', f); });
    film.play();
    await over;
    if (gone) return;
    // back out to our seat, and the curtain falls
    main.hidden = true;
    theatre.curtains(false);
    await theatre.dolly(0, 3.4);
    theatre.lights(true);
    if (gone) return;
    const after = document.createElement('div');
    after.className = 'after';
    after.innerHTML = '<button class="go">Watch it again</button><button class="go get">Download the video</button><button class="go">Pick another topic</button>';
    const [again, get, other] = after.children;
    again.onclick = () => { get.stop?.abort(); after.remove(); run(); };
    if (file) get.replaceWith(Object.assign(document.createElement('a'), { className: 'go get', href: file, textContent: 'Download the video' }));
    else get.onclick = () => saving(get, (o) => save(film, script, o));
    other.onclick = () => { get.stop?.abort(); out(); };
    show.append(after);
  };
  run();
}

// ---------- the library ----------
// Phones run out of memory drawing a whole film live. They play the ready-made ones as an ordinary video.
const onPhone = () => matchMedia('(pointer: coarse)').matches;
function playVideo(film) {
  const box = document.createElement('dialog'), v = Object.assign(document.createElement('video'), { src: film.playable, controls: true, playsInline: true, preload: 'auto' }), sorry = document.createElement('p'), close = Object.assign(document.createElement('button'), { className: 'go', textContent: 'Close' });
  box.className = 'cinema';
  box.setAttribute('aria-label', film.head.title);
  sorry.hidden = true;
  sorry.append(Object.assign(document.createElement('a'), { className: 'go', href: film.video, textContent: 'Play the video' })); // the phone then offers to view it
  v.onerror = () => { v.hidden = true; sorry.hidden = false; };
  close.onclick = () => box.close();
  box.onclose = () => { v.onerror = null; v.pause(); v.removeAttribute('src'); v.load(); box.remove(); }; // gives the memory back
  box.append(v, sorry, close);
  document.body.append(box);
  box.showModal();
  v.play().catch(() => {}); // if the phone wants another tap, the play button is there
}

async function watch(film) {
  if (film.playable && onPhone()) return playVideo(film);
  freshAudio();
  const { script, sound } = await film.load();
  await screening(ready(script, sound), script, film.video);
}
async function fetchVideo(film, options) {
  const { script, sound } = await film.load();
  await save(ready(script, sound), script, options);
}
async function shelve() {
  const [own, ours] = await Promise.all([mine(), house()]), any = own.length + ours.length > 0;
  for (const [cls, films, remove] of [['own', own, (f) => discard(f.id)], ['house', ours, null]]) {
    const box = $(`.library .${cls}`);
    box.hidden = !films.length;
    $('.posters', box).replaceChildren(...films.map((f) => poster(f, { play: watch, save: fetchVideo, remove })));
  }
  $('.library').hidden = !any;
}
scene('home');
await shelve();

// ?play=name opens a film saved in samples/
const wanted = new URLSearchParams(location.search).get('play')?.replace(/[^\w-]/g, '');
if (wanted) await watch((await house()).find((f) => f.id === wanted) || { load: () => saved(wanted) });
