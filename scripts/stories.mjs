// npm run stories : writes a script for each topic to tmp/stories/, to read before filming anything.
// npm run stories -- "Why do AI chats forget things?" "Encryption"
import fs from 'node:fs';
import { tell, stranger } from '../server/story.mjs';

const TOPICS = ['Why do AI chats forget things?', 'One-time passwords', 'What is an API?', 'The cloud', 'Encryption', 'Caching',
  'Why does AI make things up?', 'AI agents', 'How search finds things', 'Why do apps need updates?'];
const topics = process.argv.slice(2).length ? process.argv.slice(2) : TOPICS;
const dir = process.env.OUT || 'tmp/stories';
fs.mkdirSync(dir, { recursive: true });

await Promise.all(topics.map(async (topic) => {
  const file = `${dir}/${process.env.TAKE || ''}${topic.toLowerCase().replace(/\W+/g, '-').replace(/^-|-$/g, '')}`;
  const notes = [], script = [], times = [];
  try {
    for await (const beat of tell({ topic }, process.env.SARVAM_API_KEY, {
      on: (pass, text, ms) => { times.push(`${pass} ${(ms / 1000).toFixed(1)}s`); notes.push(`##### ${pass}\n${text}`); },
    })) script.push(beat);
  } catch (e) { notes.push(`FAILED: ${e.message}`); times.push('FAILED'); }
  const view = script.length > 1 ? await stranger(script, process.env.SARVAM_API_KEY).catch((e) => e.message) : '';
  const [head = {}, ...beats] = script;
  const read = [`${head.title} (${head.place}), open: ${head.open}`, ...beats.map((b) => (b.text
    ? `${(b.who || 'narrator').toUpperCase()}${b.to ? ` > ${b.to}` : ''} [${b.mood || ''} ${b.shot || ''}]  ${b.text}`
    : `    -- ${b.who} ${b.do}s [${b.mood}] ${b.how || ''}`))].join('\n');
  fs.writeFileSync(`${file}.txt`, `${topic}\n${times.join(', ')}\n\n${read}\n\n##### a stranger says\n${view}\n\n${notes.join('\n\n')}\n`);
  fs.writeFileSync(`${file}.json`, `[\n${script.map((b) => JSON.stringify(b)).join(',\n')}\n]\n`);
  console.log(`\n===== ${topic} | ${times.join(', ')}\n${read}\n--- a stranger says\n${view}`);
}));
