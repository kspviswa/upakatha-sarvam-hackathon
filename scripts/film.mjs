// npm run film -- docker pki : puts films in the library, so that anybody can play them without a key.
// Takes the script from tmp/stories/ (npm run stories writes them), saves it in web/samples/, and records
// the voices. Lines already recorded are kept. Clips no longer in the script are listed.
// Without a name: every topic on the front page that has a script.
import fs from 'node:fs';
import { speak } from '../server/sarvam.mjs';
import { voiceOf } from '../web/casts/mahabharata/cast.js';
import { clipName } from '../web/engine/stage.js';
import { TOPICS } from '../web/topics.js';
import { skies } from '../web/engine/script.js';

const slug = (s) => s.toLowerCase().replace(/\W+/g, '-').replace(/^-|-$/g, '');
const from = (t) => `tmp/stories/${slug(t.ask)}.json`, dir = 'web/samples';
const wanted = process.argv.slice(2), films = TOPICS.map((t) => ({ ...t, id: slug(t.name) })).filter((t) => (wanted.length ? wanted.includes(t.id) : fs.existsSync(from(t))));
let failed = 0;
fs.mkdirSync(dir, { recursive: true });

const todo = films.flatMap((t) => {
  if (fs.existsSync(from(t))) {
    const script = JSON.parse(fs.readFileSync(from(t), 'utf8'));
    skies(script);
    fs.writeFileSync(`${dir}/${t.id}.json`, `[\n${script.map((b) => JSON.stringify(b)).join(',\n')}\n]\n`);
  }
  fs.mkdirSync(`${dir}/${t.id}`, { recursive: true });
  const lines = JSON.parse(fs.readFileSync(`${dir}/${t.id}.json`, 'utf8')).filter((b) => b.text).map((b) => { const voice = voiceOf(b.who || 'narrator'); return { ...b, voice, file: `${dir}/${t.id}/${clipName(voice, b)}` }; });
  const extra = fs.readdirSync(`${dir}/${t.id}`).filter((f) => !lines.some((l) => l.file.endsWith(`/${f}`)));
  console.log(`${t.id}: ${lines.length} lines${extra.length ? `, not used any more: ${extra.join(' ')}` : ''}`);
  return lines.filter((l) => !fs.existsSync(l.file));
});
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let l; (l = todo.shift());) {
    try { fs.writeFileSync(l.file, await speak(l, process.env.SARVAM_API_KEY)); }
    catch (e) { failed++; console.log('FAIL ', l.file, l.who, e.message); }
  }
}));

// what the front page shows
const index = TOPICS.map((t) => ({ id: slug(t.name), name: t.name, topic: t.ask })).filter((t) => fs.existsSync(`${dir}/${t.id}.json`))
  .map((t) => { const [{ title, cast }] = JSON.parse(fs.readFileSync(`${dir}/${t.id}.json`, 'utf8')); return { ...t, head: { title, cast } }; });
fs.writeFileSync(`${dir}/index.json`, `[\n${index.map((f) => JSON.stringify(f)).join(',\n')}\n]\n`);
console.log(`${index.length} films in the library, ${failed} lines failed`);
process.exit(failed ? 1 : 0);
