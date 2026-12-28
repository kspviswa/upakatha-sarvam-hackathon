// npm run film -- docker pki : puts films in the library, so that anybody can play them without a key.
// Takes the script from tmp/stories/ (npm run stories writes them), saves it in web/samples/, and records
// the voices. Lines already recorded are kept. Clips no longer in the script are listed.
// --again takes the film as it is in the library, has Prism check its feelings, and records every line afresh,
// for example with a newer voice model.
// --in=ta makes the film in another language, translated line by line: npm run film -- pki --in=ta
// Every line is listened to (Saaras). Where a word came out wrong, Bulbul v4 Flash says the line too, and the better one is kept.
// Without a name: every topic on the front page that has a script.
import fs from 'node:fs';
import './studio.mjs';
import { speak, setup, FLASH, LANGUAGES as CODES } from '../web/sarvam.js';
import { inTongue, temper, heated } from '../web/story.js';
import { voiceOf } from '../web/casts/mahabharata/cast.js';
import { clipName } from '../web/engine/stage.js';
import { TOPICS } from '../web/topics.js';
import { skies } from '../web/engine/script.js';

const slug = (s) => s.toLowerCase().replace(/\W+/g, '-').replace(/^-|-$/g, '');
const from = (t) => `tmp/stories/${slug(t.ask)}.json`, dir = 'web/samples';
const again = process.argv.includes('--again'), wanted = process.argv.slice(2).filter((a) => !a.startsWith('--')), tongue = process.argv.find((a) => a.startsWith('--in='))?.slice(5), key = process.env.SARVAM_API_KEY;
if (tongue && (!CODES[tongue] || tongue === 'en' || !wanted.length)) throw new Error('Say which film, and one of hi, ta, te: npm run film -- pki --in=ta');
const write = (id, script) => fs.writeFileSync(`${dir}/${id}.json`, `[\n${script.map((b) => JSON.stringify(b)).join(',\n')}\n]\n`), read = (id) => JSON.parse(fs.readFileSync(`${dir}/${id}.json`, 'utf8'));
let films = TOPICS.map((t) => ({ ...t, id: slug(t.name) })).filter((t) => (wanted.length ? wanted.includes(t.id) : fs.existsSync(from(t))));
let failed = 0;
const spoke = {}; // which voice models spoke in which film
fs.mkdirSync(dir, { recursive: true });

async function calm(script) {
  const said = script.filter((b) => b.text && b.do !== 'narrate');
  if (!heated(said)) return;
  const moods = await temper(said, key);
  said.forEach((b, i) => { b.mood = moods[i]; });
  script[0].made = [...new Set([...(script[0].made || []), 'feelings'])];
}

if (again && !tongue) await Promise.all(films.filter((t) => fs.existsSync(`${dir}/${t.id}.json`)).map(async (t) => { const script = read(t.id); await calm(script); write(t.id, script); }));
if (tongue) {
  films = films.map((t) => ({ ...t, first: t.id, id: `${t.id}-${tongue}` }));
  await Promise.all(films.filter((t) => again || !fs.existsSync(`${dir}/${t.id}.json`)).map(async (t) => {
    const script = fs.existsSync(from(t)) ? JSON.parse(fs.readFileSync(from(t), 'utf8')) : read(t.first);
    skies(script);
    await calm(script);
    await Promise.all(script.filter((b) => b.text).map(async (b) => { const text = await inTongue(b, tongue, key); b.en = b.text; b.text = text; }));
    script[0] = { ...script[0], language: tongue, made: [...new Set([...(script[0].made || []), 'translate'])], voices: [] };
    write(t.id, script);
  }));
}

const todo = films.flatMap((t) => {
  if (!tongue && !(again && fs.existsSync(`${dir}/${t.id}.json`)) && fs.existsSync(from(t))) {
    const script = JSON.parse(fs.readFileSync(from(t), 'utf8'));
    skies(script);
    write(t.id, script);
  }
  fs.mkdirSync(`${dir}/${t.id}`, { recursive: true });
  const lines = JSON.parse(fs.readFileSync(`${dir}/${t.id}.json`, 'utf8')).filter((b) => b.text).map((b) => { const voice = voiceOf(b.who || 'narrator'); return { ...b, voice, file: `${dir}/${t.id}/${clipName(voice, b)}` }; });
  const extra = fs.readdirSync(`${dir}/${t.id}`).filter((f) => !lines.some((l) => l.file.endsWith(`/${f}`)));
  console.log(`${t.id}: ${lines.length} lines${extra.length ? `, not used any more: ${extra.join(' ')}` : ''}`);
  return lines.filter((l) => again || !fs.existsSync(l.file)).map((l) => ({ ...l, film: t.id }));
});
// a video made before this is out of date
for (const id of new Set(todo.map((l) => l.film))) if (fs.existsSync(`videos/upakatha-${id}.mp4`)) { fs.rmSync(`videos/upakatha-${id}.mp4`); console.log(`${id}: its video is out of date and was removed. Make and upload it again: npm run videos`); }
// What the voice really said, and how many words of the line are missing from it
async function heard(audio, language) {
  for (let turn = 0; ; turn++) {
    const form = new FormData();
    form.append('file', new Blob([audio], { type: 'audio/mpeg' }), 'line.mp3');
    for (const [k, v] of Object.entries({ model: 'saaras:v4', mode: language === 'en-IN' ? 'transcribe' : 'codemix', language_code: language })) form.append(k, v);
    const res = await fetch(`${setup.base}/speech-to-text`, { method: 'POST', headers: { 'api-subscription-key': key }, body: form, signal: AbortSignal.timeout(60_000) });
    if (res.ok) return (await res.json()).transcript || '';
    if (turn > 4 || ![429, 500, 503].includes(res.status)) throw new Error(`Listening failed: ${res.status}`);
    await new Promise((r) => setTimeout(r, 1500 * 2 ** turn));
  }
}
const letters = (s) => s.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
const pairs = (s) => Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2));
function wrong(text, said) {
  const whole = letters(said), left = pairs(whole), mine = pairs(letters(text));
  const same = mine.filter((p) => { const i = left.indexOf(p); if (i >= 0) left.splice(i, 1); return i >= 0; }).length;
  const missing = (text.toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !whole.includes(w.replace(/(ing|ed|s)$/, '')));
  return { missing, like: (2 * same) / (mine.length + whole.length || 1) };
}
async function record(l) {
  const language = CODES[tongue || 'en'], one = async (model) => { const take = await speak({ ...l, language, model }, key); return { ...take, ...wrong(l.text, await heard(take.audio, language)) }; };
  const first = await one(undefined);
  if (first.by === 'flash' || (!first.missing.length && first.like > 0.85)) return first;
  const plain = await one(FLASH), better = plain.missing.length < first.missing.length || (plain.missing.length === first.missing.length && plain.like > first.like + 0.05);
  console.log(`  ${l.film} ${l.who || 'narrator'}: ${first.missing.join(', ') || `${Math.round(first.like * 100)}% alike`} -> ${better ? 'said again by Flash' : 'kept'}`);
  return better ? plain : first;
}
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let l; (l = todo.shift());) {
    try { const { audio, by } = await record(l); fs.writeFileSync(l.file, audio); (spoke[l.film] ??= new Set()).add(by); }
    catch (e) { failed++; console.log('FAIL ', l.file, l.who, e.message); }
  }
}));

// the credits say which voice model spoke
for (const [id, by] of Object.entries(spoke)) {
  const script = read(id);
  script[0].voices = [...new Set([...(again ? [] : script[0].voices || []), ...by])];
  write(id, script);
}

// what the front page shows: one film for each topic, in the language topics.js gives it
const has = (id) => fs.existsSync(`${dir}/${id}.json`);
const index = TOPICS.map((t) => { const id = slug(t.name), other = `${id}-${t.film}`; return { id: t.film !== 'en' && has(other) ? other : id, name: t.name, topic: t.ask }; }).filter((t) => has(t.id))
  .map((t) => { const [{ title, cast, language }] = JSON.parse(fs.readFileSync(`${dir}/${t.id}.json`, 'utf8')); return { ...t, head: { title, cast, language } }; });
fs.writeFileSync(`${dir}/index.json`, `[\n${index.map((f) => JSON.stringify(f)).join(',\n')}\n]\n`);
console.log(`${index.length} films in the library, ${failed} lines failed`);
process.exit(failed ? 1 : 0);
