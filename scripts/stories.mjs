// npm run stories : writes a script for each of the ten topics to tmp/stories/, as readable text.
// npm run stories -- "Encryption" "How does GPS work?"
import fs from 'node:fs';
import './studio.mjs';
import { tell } from '../web/story.js';
import { TOPICS } from '../web/topics.js';

const topics = process.argv.length > 2 ? process.argv.slice(2) : TOPICS.map((t) => t.ask);
const dir = 'tmp/stories';
fs.mkdirSync(dir, { recursive: true });

const one = async (topic) => {
  const file = `${dir}/${topic.toLowerCase().replace(/\W+/g, '-').replace(/^-|-$/g, '')}`, start = Date.now(), times = [];
  try {
    const { script, plot } = await tell({ topic, shape: process.env.SHAPE, language: process.env.LANGUAGE_CODE }, process.env.SARVAM_API_KEY, { on: (e) => { if (e.event !== 'line') times.push(`${e.event} ${((Date.now() - start) / 1000).toFixed(0)}s`); } });
    const [head, ...beats] = script;
    const read = [`${head.title} (${head.place}) ${JSON.stringify(head.billing)}`, ...beats.map((b) => (b.text
      ? `${b.sky ? '^ ' : ''}${b.do === 'tell' ? 'STORYTELLER' : (b.who || 'narrator').toUpperCase()} [${b.step || ''}, ${b.mood || ''}, ${b.shot || ''}]  ${b.text}${(b.draw || []).map((d) => `\n        ${b.fresh ? '(new) ' : ''}${d.op} ${d.op === 'arrow' ? `${d.from} -> ${d.to}` : d.id}${d.inside ? ` in ${d.inside}` : ''}${d.as ? ` ${d.as}` : ''} "${d.label || ''}" on "${d.on || ''}"`).join('')}` : `    -- ${b.who} ${b.do}s [${b.mood}]`))].join('\n');
    fs.writeFileSync(`${file}.txt`, `${topic}\n${times.join(', ')}\n\n${read}\n\n##### the story\n${plot}\n`);
    fs.writeFileSync(`${file}.json`, `[\n${script.map((b) => JSON.stringify(b)).join(',\n')}\n]\n`);
    console.log(`\n===== ${topic} | ${times.join(', ')}\n${read}`);
  } catch (e) { console.log(`\n===== ${topic} | FAILED ${e.message}`); }
};
// two at a time, to stay inside the rate limit
const queue = [...topics];
await Promise.all([0, 1].map(async () => { while (queue.length) await one(queue.shift()); }));
