// npm run film -- three-finger-tray : records the voices for a script in web/samples/, so the film plays
// without a key. Lines already recorded are kept. Clips no longer in the script are listed.
import fs from 'node:fs';
import { speak } from '../server/sarvam.mjs';
import { voiceOf } from '../web/casts/mahabharata/cast.js';
import { clipName } from '../web/engine/stage.js';

const name = process.argv[2] || 'three-finger-tray', dir = `web/samples/${name}`;
const lines = JSON.parse(fs.readFileSync(`${dir}.json`, 'utf8')).filter((b) => b.text)
  .map((b) => { const voice = voiceOf(b.who || 'narrator'); return { ...b, voice, file: clipName(voice, b) }; });
fs.mkdirSync(dir, { recursive: true });
const todo = lines.filter((l) => !fs.existsSync(`${dir}/${l.file}`));
let failed = 0;
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let l; (l = todo.shift());) {
    try {
      fs.writeFileSync(`${dir}/${l.file}`, await speak(l, process.env.SARVAM_API_KEY));
      console.log('ok   ', l.file, l.who || 'narrator', '-', l.text);
    } catch (e) { failed++; console.log('FAIL ', l.who, e.message); }
  }
}));
const extra = fs.readdirSync(dir).filter((f) => !lines.some((l) => l.file === f));
console.log(`${lines.length} lines, ${failed} failed`, extra.length ? `, not used any more: ${extra.join(' ')}` : '');
process.exit(failed ? 1 : 0);
