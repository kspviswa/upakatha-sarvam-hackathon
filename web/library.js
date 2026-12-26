// library.js: films that are ready to watch. The house's own films are files in samples/, and play
// without a key. Films a visitor makes are kept in their own browser, and nowhere else.
import { draw } from './engine/rig.js';
import { clipName } from './engine/stage.js';
import { voiceOf } from './casts/mahabharata/cast.js';
import { LANGUAGES, TONGUES } from './models.js';
import { looks } from './casts/mahabharata/looks.js';

const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const fileOf = (beat) => clipName(voiceOf(beat.who || 'narrator'), beat);

// ---------- the visitor's own films ----------
const shelf = () => new Promise((ok, no) => {
  const r = indexedDB.open('upakatha', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('films', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const ask = async (mode, what) => {
  const db = await shelf();
  try { return await new Promise((ok, no) => { const t = db.transaction('films', mode), r = what(t.objectStore('films')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); }
};
// clips: the recorded lines, by their text
export async function keep({ topic, script, clips }) {
  const film = { id: `${Date.now()}`, topic, script, clips };
  await ask('readwrite', (s) => s.put(film));
  return film.id;
}
export const discard = (id) => ask('readwrite', (s) => s.delete(id));

// Every film can hand over its script, and the sound of any line in it.
export async function mine() {
  const films = await ask('readonly', (s) => s.getAll()).catch(() => []);
  return films.reverse().map((f) => ({ id: f.id, own: true, topic: f.topic, head: f.script[0], load: async () => ({ script: f.script, sound: async (beat) => f.clips[beat.text] }) }));
}
// Their videos are files in a GitHub release, so that neither this site nor the repo has to carry them.
const VIDEOS = 'https://github.com/kspviswa/upakatha-sarvam-hackathon/releases/download/films';
// The same files on GitHub Pages (.github/workflows/videos.yml). A release calls every file a download, and an iPhone won't play those in a page.
const PLAYABLE = 'https://kspviswa.github.io/upakatha-sarvam-hackathon';
export async function house() {
  const r = await fetch('./samples/index.json').catch(() => null);
  const films = r?.ok ? await r.json() : [];
  return films.map((f) => ({ ...f, video: `${VIDEOS}/upakatha-${f.id}.mp4`, playable: `${PLAYABLE}/upakatha-${f.id}.mp4`, load: () => saved(f.id) }));
}
export async function saved(id) {
  const r = await fetch(`./samples/${id}.json`);
  if (!r.ok) throw new Error('There is no such film');
  return { script: await r.json(), sound: async (beat) => { const clip = await fetch(`./samples/${id}/${fileOf(beat)}`); return clip.ok ? clip.arrayBuffer() : null; } };
}

// the cast, as the titles and the video want them
export const starsOf = ({ cast: ids, billing }) => ids.map((id) => ({ id, credit: billing?.[id], voice: `${voiceOf(id).split('_')[0].replace(/^./, (c) => c.toUpperCase())}, an AI voice` }));

// ---------- posters ----------
const INKS = [['#A31621', '#C9303A'], ['#12807C', '#1A9A94'], ['#5B2A6E', '#7A3B90'], ['#C4761A', '#E9A21B'], ['#B23A6B', '#EC5A8D']];
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const person = (id, pose, turn, x, y, w) => draw(looks[id], pose, { turn }).replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${(w * 560) / 420}" overflow="visible" `);

// Painted like a cinema hoarding: the stars big, the title bigger.
function art({ cast, title }, n) {
  const [a, b] = INKS[n % INKS.length], rays = Array.from({ length: 12 }, (_, i) => { const s = (i * 30 * Math.PI) / 180, e = s + Math.PI / 12; return `M150 170L${150 + Math.sin(s) * 420} ${170 - Math.cos(s) * 420}L${150 + Math.sin(e) * 420} ${170 - Math.cos(e) * 420}Z`; }).join('');
  const [one, two, three] = cast, lead = (id) => ({ krishna: 'delight', shakuni: 'lean', drona: 'stern', bhishma: 'stern', balarama: 'angry' })[id] || 'explain';
  const words = title.split(' '), rows = [''];
  for (const w of words) if (rows.at(-1) && `${rows.at(-1)} ${w}`.length > 11) rows.push(w); else rows[rows.length - 1] = `${rows.at(-1)} ${w}`.trim();
  const size = Math.min(54, 425 / Math.max(...rows.map((r) => r.length))), y = 386 - (rows.length - 1) * size * 0.95;
  const up = Math.max(0, 330 - (y - size * 1.4)) * 0.62; // a tall title pushes everybody up
  return `<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="300" height="400" fill="${a}"/><path d="${rays}" fill="${b}"/>
    ${three ? person(three, 'neutral', 0, 72, 40 - up, 156) : ''}${two ? person(two, lead(two), -1, 122, 106 - up, 206) : ''}${person(one, lead(one), two ? 1 : 0, two ? -28 : 40, (two ? 126 : 92) - up, 216)}
    <path d="M0 400V${y - size * 1.15}Q150 ${y - size * 1.65} 300 ${y - size * 1.15}V400Z" fill="#22113B"/>
    ${rows.map((r, i) => `<text x="150" y="${y + i * size * 0.95 - 8}" text-anchor="middle" font-family="Shrikhand" font-size="${size}" fill="#F6A800">${r.replace(/[<&]/g, '')}</text>`).join('')}</svg>`;
}

// film: from house() or mine(). play(film), save(film, onProgress) and remove(film) do the work.
export function poster(film, { play, save, remove }) {
  const { head } = film, tongue = TONGUES[head.language] ? head.language : 'en', li = el(`<li class="poster"><button class="see">${art(head, hash(film.topic))}<span class="tongue" lang="${tongue}">${TONGUES[tongue]}</span></button><div class="under"><strong></strong><span class="does"><button class="get">Download</button></span></div></li>`);
  li.querySelector('strong').textContent = `${film.name || film.topic}`;
  li.querySelector('.see').setAttribute('aria-label', `Play ${head.title}, a film about ${film.name || film.topic}, in ${LANGUAGES[tongue]}`);
  li.querySelector('.see').onclick = () => play(film);
  const get = li.querySelector('.get');
  // the house's own films have their video ready, and a visitor's is made here, in the browser
  if (film.video) get.replaceWith(Object.assign(document.createElement('a'), { className: 'get', href: film.video, textContent: 'Download' }));
  else get.onclick = () => saving(get, (o) => save(film, o));
  if (remove) {
    const b = el('<button class="bin">Remove</button>');
    // the first tap asks, the second one does it
    b.onclick = async () => { if (b.dataset.sure) { await remove(film); li.remove(); } else { b.dataset.sure = 1; b.textContent = 'Really remove?'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Remove'; }, 4000); } };
    li.querySelector('.does').append(b);
  }
  return li;
}

// A button that makes a video, and shows how far it is. A tap while it works stops it.
export async function saving(button, work) {
  if (button.stop) return button.stop.abort();
  const label = button.textContent, stop = (button.stop = new AbortController());
  const say = (s) => { button.textContent = s; };
  say('Making the video…');
  try { await work({ signal: stop.signal, onProgress: (k) => { say(`${Math.floor(k * 100)}%, tap to stop`); button.style.setProperty('--done', k); } }); say('Downloaded'); }
  catch (e) { if (stop.signal.aborted) say('Stopped'); else { console.error(e); say(e.name === 'CantSave' ? e.message : 'That did not work'); } }
  button.stop = null;
  button.style.removeProperty('--done');
  setTimeout(() => { if (!button.stop) say(label); }, 5000);
}
