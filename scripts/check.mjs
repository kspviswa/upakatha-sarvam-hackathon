// npm run check: one small call to each Sarvam product, with timings. Costs under a rupee on Flash.
import fs from 'node:fs';
import './studio.mjs';
import { route, answer, translate, speak, MODELS } from '../web/sarvam.js';
import { buildPrompt } from '../web/prompt.js';
import { cast, ANGLES, teacherFor } from '../web/casts/mahabharata/cast.js';

const key = process.env.SARVAM_API_KEY;
const question = process.argv[2] || 'What is a one-time password?';
let failed = false;
const step = async (name, fn) => {
  const t = performance.now();
  try { console.log(`ok    ${name}: ${await fn(() => Math.round(performance.now() - t))} [${Math.round(performance.now() - t)} ms]`); }
  catch (e) { failed = true; console.log(`FAIL  ${name}: ${e.message}`); }
};
let teacher = 'drona', first = { mood: 'explain', text: 'Karna carried a weapon he could use only once.' };

await step(MODELS.route, async () => {
  const r = await route(question, ANGLES, key);
  teacher = teacherFor(r.angle) || teacher;
  return `${r.angle} -> ${teacher}`;
});
await step(MODELS.chat, async (ms) => {
  let n = 0, t1 = 0;
  for await (const l of answer(buildPrompt({ cast, teacher, seeker: 'abhimanyu', question }), key)) {
    if (!n++) { first = l; t1 = ms(); }
    console.log(`        (${l.mood}) ${l.text}`);
  }
  if (!n) throw new Error('no lines came back');
  return `${n} lines, first after ${t1} ms`;
});
await step(MODELS.translate, () => translate({ text: 'A server waits, and answers only when it is asked.', language: 'hi-IN' }, key));
await step('text to speech', async () => {
  const { audio: mp3, by } = await speak({ ...first, voice: cast.teachers[teacher].voice }, key);
  fs.mkdirSync('tmp', { recursive: true });
  fs.writeFileSync('tmp/check.mp3', mp3);
  return `${by}, tmp/check.mp3, ${Math.round(mp3.length / 1024)} KB`;
});
process.exit(failed ? 1 : 0);
