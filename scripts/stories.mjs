// npm run stories : writes a script for each of the ten topics to tmp/stories/, as readable text.
// npm run stories -- "What is encryption?" "How does GPS work?"
// Give a topic more than once for more takes: the second is saved as NAME-2. --keep: the story in tmp/stories/ stays, and only the
// director's notes and drawings are made again.
import fs from 'node:fs';
import './studio.mjs';
import { tell } from '../web/story.js';
import { TOPICS } from '../web/topics.js';

const asked = process.argv.slice(2).filter((a) => !a.startsWith('--')), keep = process.argv.includes('--keep'), topics = asked.length ? asked : TOPICS.map((t) => t.ask);
const dir = 'tmp/stories';
fs.mkdirSync(dir, { recursive: true });

const one = async (topic, take) => {
  const file = `${dir}/${topic.toLowerCase().replace(/\W+/g, '-').replace(/^-|-$/g, '')}${take ? `-${take + 1}` : ''}`, plot = keep ? fs.readFileSync(`${file}.txt`, 'utf8').split('##### the story\n')[1] : undefined, wrote = keep ? JSON.parse(fs.readFileSync(`${file}.json`, 'utf8'))[0].made || [] : [], start = Date.now(), times = [];
  try {
    const { script, plot: story } = await tell({ topic, plot, language: process.env.LANGUAGE_CODE }, process.env.SARVAM_API_KEY, { on: (e) => { if (e.event !== 'line' && e.event !== 'writing') times.push(`${e.event} ${((Date.now() - start) / 1000).toFixed(0)}s`); } });
    const [head, ...beats] = script;
    head.made = [...new Set([...wrote, ...(head.made || [])])]; // whoever wrote the story keeps the credit
    const read = [`${head.title} (${head.place}) ${JSON.stringify(head.billing)}${head.set ? ` [there: ${head.set.map((o) => o.id).join(', ')}]` : ''} ${head.made}`, ...beats.map((b) => (b.text
      ? `${b.sky ? '^ ' : ''}${b.do === 'tell' ? 'STORYTELLER' : (b.who || 'narrator').toUpperCase()} [${b.step || ''}, ${b.mood || ''}, ${b.shot || ''}]  ${b.text}${(b.draw || []).map((d) => `\n        ${b.fresh ? '(new) ' : ''}${d.op} ${d.op === 'arrow' ? `${d.from} -> ${d.to}` : d.id}${d.inside ? ` in ${d.inside}` : ''}${d.as ? ` ${d.as}` : ''} "${d.label || ''}" on "${d.on || ''}"`).join('')}` : b.do === 'prop' ? `    [${b.acts.map((o) => `${o.id} ${o.act}${o.into ? ` into ${o.into}` : ''}${o.on ? ` on ${o.on}` : ''}`).join(', ')}]` : `    -- ${b.who} ${b.do}s [${b.mood}]`))].join('\n');
    fs.writeFileSync(`${file}.txt`, `${topic}\n${times.join(', ')}\n\n${read}\n\n##### the story\n${story}\n`);
    fs.writeFileSync(`${file}.json`, `[\n${script.map((b) => JSON.stringify(b)).join(',\n')}\n]\n`);
    console.log(`\n===== ${topic} | ${times.join(', ')}\n${read}`);
  } catch (e) { console.log(`\n===== ${topic} | FAILED ${e.message}`); }
};
// four at a time, to stay inside the rate limit
const queue = topics.map((t, i) => [t, topics.slice(0, i).filter((o) => o === t).length]);
await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length) await one(...queue.shift()); }));
