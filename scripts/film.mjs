// npm run film -- docker pki : puts films in the library, so that anybody can play them without a key.
// Takes the script from tmp/stories/ (npm run stories writes them), saves it in web/samples/, and records
// the voices. Lines already recorded are kept. Clips no longer in the script are listed.
// --again takes the film as it is in the library, has Prism check its feelings, and records every line afresh,
// for example with a newer voice model.
// --in=ta makes a second film from one already in the library, translated line by line: npm run film -- pki --in=ta
// Without a name: every topic on the front page that has a script.
import fs from 'node:fs';
import './studio.mjs';
import { speak, LANGUAGES as CODES } from '../web/sarvam.js';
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
  script.forEach((b, i) => { if (b.reacts) b.reacts = script[i + 1].mood; });
  script[0].made = [...new Set([...(script[0].made || []), 'feelings'])];
}

if (again && !tongue) await Promise.all(films.filter((t) => fs.existsSync(`${dir}/${t.id}.json`)).map(async (t) => { const script = read(t.id); await calm(script); write(t.id, script); }));
if (tongue) {
  films = films.map((t) => ({ ...t, first: t.id, id: `${t.id}-${tongue}` }));
  await Promise.all(films.filter((t) => again || !fs.existsSync(`${dir}/${t.id}.json`)).map(async (t) => {
    const script = read(t.first);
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
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let l; (l = todo.shift());) {
    try { const { audio, by } = await speak({ ...l, language: CODES[tongue || 'en'] }, key); fs.writeFileSync(l.file, audio); (spoke[l.film] ??= new Set()).add(by); }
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
