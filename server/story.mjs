// Any topic becomes a film script in three passes, all written by Sarvam 105B:
//   1. story       what happens, and why it is the same thing the technology does
//   2. screenplay  the story as a film: who walks in, who looks at whom, what each line must do
//   3. dialogue    each character says their own lines, hearing only what has been said so far
import { people } from '../web/casts/mahabharata/cast.js';
import { MOODS } from '../web/engine/moods.js';
import { repair } from '../web/engine/script.js';
import { setTimeout as sleep } from 'node:timers/promises';
import { write } from './sarvam.mjs';

const PLACES = { hall: 'the palace hall', garden: 'the palace garden' }; // only places that are drawn
const Name = (id) => id[0].toUpperCase() + id.slice(1);
const WHO = Object.keys(people).map((id) => `- ${Name(id)}: ${people[id].is} ${people[id].talks}`).join('\n');

// ---------- 1. story ----------
const storyPrompt = (topic, about, lead) => [
  { role: 'system', content: `You invent very short family comedies that secretly explain a technology. The family is the one from the Mahabharata, at home, on an ordinary day.

THE FAMILY
${WHO}

THE TRICK
One person, without knowing it, behaves exactly the way the technology behaves, because of their own nature or a silly rule of the house. They do it in conversation, in front of us, three times, each time worse, and somebody they love loses something small that mattered today. Then somebody sees why.
For autocorrect: an aunt finishes everybody's sentences with whatever people usually say. First she is nearly right, then embarrassing, and then she has accepted a wedding proposal for the wrong niece.

RULES
- Two or three people in the whole story, never a fourth, not even a voice from another room. One place, one unbroken conversation of about a minute. Nobody goes away and comes back later. Everything happens in the talk, so that someone with their eyes shut could follow it. What goes wrong is noticed right there, not reported from somewhere else.
- Home life only: food, chores, lost things, guests, lessons, secrets, sleep, borrowing, sweets. No weapons, battles, vows, scribes, magic, codes, machines or messengers with scrolls.
- The three times must follow the technology's real steps, and go wrong for its real reason. Keep to this one technology, and do not mix in another.
- A ten-year-old should laugh, and should then be able to explain the technology.
- People are cross for a moment, never cruel. They love each other.
- Krishna may be funny, but is never the fool. Never mention the dice game, or anyone being shamed. This is a new, made-up story: never present it as part of the epic.

Answer in this form, with one or two plain sentences for each:
TITLE: short and inviting
PLACE: ${Object.keys(PLACES).join(', ')}: one of these
HOW IT WORKS: the technology itself, not the story: correctly, in three short steps
THE SURPRISE: what catches beginners out about the technology, and why it happens
WHAT TO DO: what people who use the technology really do about it
PEOPLE: two or three names, including whoever sees why. Nobody else speaks
WHO IS LIKE IT: who, and why it is just like them
THE WISH: who wants what today, and why it matters to them
ONCE: exactly what is said and done, and by whom
TWICE: the same, a little worse
THREE TIMES: the same again, and what it costs
THE LIGHT: who sees why, and how they put it in one plain sentence that names the technology
THE SMILE: the last thing said. It brings back something from THE WISH` },
  { role: 'user', content: `The technology: ${topic}${about ? `\nThe viewer: ${about}. Choose a situation they would recognise.` : ''}\nStart by looking at ${lead.map(Name).join(' and ')}, and see what trouble they could make together. Use others if they suit it better.` },
];

// Without a nudge the writer always reaches for the same two people.
const shuffled = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

const choicePrompt = (topic, stories) => [
  { role: 'system', content: `You are the story editor of very short family comedies that secretly explain a technology. Choose the best draft.
1. The technology is described correctly, and the person does exactly what it does, for the same reason.
2. Someone with their eyes shut could follow it from the talk alone.
3. It is funny, warm and ordinary, and the end pays off the beginning.
Write one short sentence about each draft. Then, on the last line, only: BEST: letter` },
  { role: 'user', content: `The technology: ${topic}\n\n${stories.map((s, i) => `DRAFT ${'ABC'[i]}\n${s}`).join('\n\n')}` },
];

// Inventing takes real thinking, and some attempts take twice as long as others. So three
// writers start together, and the editor chooses among whatever is ready soon after the first.
export async function story(topic, about, key, { signal } = {}) {
  const others = new AbortController(), ready = [], failed = [];
  const stop = signal ? AbortSignal.any([signal, others.signal]) : others.signal;
  const leads = shuffled(Object.keys(people));
  const writers = [0, 2, 4].map((i) => write(storyPrompt(topic, about, leads.slice(i, i + 2)), key, { think: true, signal: stop })
    .then((s) => (/THE SMILE/.test(s) ? ready : failed).push(s), (e) => { failed.push(e); if (failed.length === 3) throw e; }));
  await Promise.any(writers.map((w) => w.then(() => { if (!ready.length) throw failed.at(-1); })));
  await Promise.race([Promise.allSettled(writers), sleep(5000)]);
  others.abort();
  if (ready.length === 1) return ready[0];
  const choice = await write(choicePrompt(topic, ready), key, { max: 400, temperature: 0.2, signal }).catch(() => '');
  return ready['ABC'.indexOf(choice.match(/BEST\W*([ABC])/)?.[1])] || ready[0];
}

// ---------- 2. screenplay ----------
const screenplayPrompt = (topic, plot) => [
  { role: 'system', content: `You are a screenwriter and director with a gift for warm family comedy. Turn a story outline into the screenplay of an animated film of about a minute. You do not write the dialogue. You decide what happens, in what order, what every line has to do, and what each person feels as they say it.

Read the outline as a real scene between people who know each other too well. Give everyone a reason for each thing they say: hurry, pride, worry, mischief, guilt, hunger. Find the small human turns: someone thinks they are being helpful, someone tries to stay patient and fails, someone notices before the others and enjoys it, someone is sorry. The feeling of the scene should build, break and end warm.

Write one JSON object per line and nothing else. The first line is:
{"title":"...","place":"${Object.keys(PLACES).join('|')}","cast":["ids"],"open":["ids already there when the film starts"],"parts":{"id":"what this person wants, how they feel about the others, and what they do not realise"}}
After that, these are the only things that can happen:
{"do":"narrate","does":"where we are, who is there, and what they want"}
{"do":"enter","who":"id","mood":"MOOD","how":"why they come in, and in what state"}
{"do":"say","step":"STEP","who":"id","to":"id","feels":"what is going on inside them at this moment, and how it leaks out","mood":"MOOD","shot":"SHOT","does":"exactly what they tell, ask, refuse or admit, with the names, numbers and things in it"}
{"do":"react","who":"id","to":"id","mood":"MOOD","how":"the silent look on their face, and why"}
{"do":"exit","who":"id","mood":"MOOD","how":"why they leave"}

STEP: one "narrate", then 13 to 16 "say" that go through these steps in this order. Every step must be there.
- wish (2 or 3 lines): who wants what, and why it matters today.
- once (2 or 3), twice (2 or 3), thrice (2 or 3): follow the outline exactly, and leave nothing out. Each time somebody asks or tells, and somebody answers.
- cost (1): the person who loses something says so.
- light (1): someone else sees why. They name the technology and say how it does the very same thing.
- ask (1): someone else asks what people do about it.
- fix (1): the useful answer.
- smile (1 or 2): the end of the outline. Stop there.

THE STAGE
- The audience knows nothing but what is said aloud. If they need a fact, somebody must say it in a "does".
- One or two people are there at the start. A third must "enter" before they speak or react, and the first line after that is about it: they are greeted, or say why they came. Nobody is ever heard from outside. Two or three people in the whole film, never a fourth: if the outline has more, give their part to one of the three.
- Nobody leaves before the end, unless the story truly needs it.
- A "say" is only talk. If someone would run off, look or fetch, they stay here and talk about it instead.
- "does" is a plain report, not a quotation: "asks him to take the garland to Draupadi before sunset, because the flowers will wilt". No sayings, no comparisons, no poetry.
- People don't report what they haven't noticed. If he has forgotten the garland, he simply talks about something else, and "does" says only what he talks about.
- Every "say" answers the one before it. The same person never has two "say" in a row: somebody else always speaks in between. Nobody makes a speech.
- One or two "react", straight after a line that lands hard on them.
- Ids are lowercase first names.

MOOD: one of ${Object.keys(MOODS).join(', ')}. It must follow from the line before and move gently: curious, then confused, then sad; not happy, then angry. Use angry or fear only when this story has given a real reason, and never for a small thing.

SHOT, which always shows the person speaking:
- two: the two people talking. Most lines.
- close: the speaker alone, when what they feel matters more than what they say. Two or three in a film.
- idea: a slow move in on the speaker. Only on the "light" line.
- wide: everyone, for a line meant for the whole group.` },
  { role: 'user', content: `The technology: ${topic}\n\n${plot}` },
];

export function parseBeats(text) {
  return text.split('\n').flatMap((raw) => {
    const s = raw.trim().replace(/,$/, '');
    if (!s.startsWith('{')) return [];
    try {
      const b = JSON.parse(s);
      for (const k of ['who', 'to', 'mood', 'shot', 'place']) if (typeof b[k] === 'string') b[k] = b[k].toLowerCase().trim();
      for (const k of ['open', 'cast']) if (b[k]) b[k] = [b[k]].flat().map((id) => String(id).toLowerCase());
      if (b.do === 'narrate' || b.do === 'say') b.does ||= b.how || 'answers';
      return [b];
    } catch { return []; }
  });
}

// Three attempts side by side, and the one that breaks the fewest rules is filmed.
const STEPS = ['wish', 'once', 'twice', 'thrice', 'cost', 'light', 'ask', 'fix', 'smile'];
const faults = (play) => STEPS.filter((s) => !play.some((b) => b.step === s)).length + (play.at(-1)?.step === 'smile' ? 0 : 1) + (play[1]?.do === 'narrate' ? 0 : 1)
  + Math.max(0, play[0].cast.length - 3) * 3 + play.filter((b, i) => b.do === 'say' && play[i - 1]?.do === 'say' && play[i - 1].who === b.who).length;

export async function screenplay(topic, plot, key, { signal } = {}) {
  const attempt = async () => repair(parseBeats(await write(screenplayPrompt(topic, plot), key, { max: 4500, temperature: 0.5, signal })), Object.keys(people));
  const plays = (await Promise.allSettled([attempt(), attempt(), attempt()])).filter((r) => r.value).map((r) => r.value).sort((a, b) => faults(a) - faults(b));
  if (!plays.length) throw new Error('no screenplay could be read');
  return plays[0];
}

// ---------- 3. dialogue ----------
// What one character is told before saying one line. They never see the story, so nobody can
// answer a question that hasn't been asked, or give away the end.
function linePrompt(id, { topic, truth, fix, head, beat, said, next, last, first }) {
  const p = people[id], to = people[beat.to] && Name(beat.to), calls = p?.calls[beat.to];
  if (!p) {
    return [
      { role: 'system', content: 'You are the narrator of a short, warm, funny animated film about a family. Say the one opening line, like someone starting a good story among friends: where we are, who is there, and what they want. One sentence, 8 to 18 words, plain and a little amused. Do not give away what goes wrong. Answer with the spoken words only.' },
      { role: 'user', content: `Place: ${PLACES[head.place] || PLACES.hall}. There: ${head.open.map(Name).join(' and ')}.\n${beat.does}` },
    ];
  }
  return [
    { role: 'system', content: `You are an actor. You play ${Name(id)} in a short, warm, funny animated film about a family. ${p.is}
How ${Name(id)} talks: ${p.talks}
${head.parts?.[id] ? `In this film: ${head.parts[id]}` : ''}

You get what has been said so far, and what your next line has to do. Say it the way ${Name(id)} would.
- It must follow naturally from the very last thing that was said, and make sense to someone who has heard only what was said so far.
- Say everything "your line" asks for, with its names, numbers and things. Add nothing new to the story.
- Talk like a real person at home: contractions, teasing, short plain words. Never old-fashioned, poetic or wise. No sayings, no comparisons.
- Your nature shows in what you notice and care about, not in a catchphrase. Never repeat a phrase you have used before.
- Never open with "Oh", "Wait", "Ah", "Hm", "So" or a name. Don't open the way an earlier line did.
- One thought, 4 to 16 words. Never more than 22.
- ${calls ? `${Name(id)} calls ${to} "${calls}", but only once or twice in the whole film.` : 'Hardly ever use names.'}
Answer with the spoken words only: no name, no quotation marks, no stage directions.` },
    { role: 'user', content: `SAID SO FAR
${said.length ? said.join('\n') : '(nothing yet)'}

YOUR LINE${to ? `, to ${to}` : ''}
${beat.does}
How you feel: ${beat.feels || beat.mood || 'relaxed'}. Let it show in the words you choose, without naming the feeling.
${beat.shot === 'idea' ? `This is the line that makes everything clear. Name the technology (${topic}) and say in everyday words that it does just what happened here. It must be true. How it works: ${truth}\nUp to 30 words.\n` : ''}${beat.step === 'fix' ? `This must be true and useful to someone who uses the technology: ${fix}\nUp to 24 words.\n` : ''}${first ? 'This is the first thing anyone says, so make it plain what you want.\n' : ''}${last ? 'This is the last line of the film. Make us smile.\n' : ''}${next?.do === 'say' ? `\nRight after you, ${Name(next.who)}: ${next.does}. Leave that for ${Name(next.who)} to say.` : ''}` },
  ];
}

const part = (plot, name) => plot.match(new RegExp(`^\\W*${name}\\W*:\\W*([\\s\\S]+?)(?=\\n\\W*[A-Z][A-Z ]+\\W*:|$)`, 'm'))?.[1].trim() || '';
const clean = (s) => s.split('\n').filter((l) => l.trim())[0].replace(/^\**\w+\**:\s*/, '').replace(/\*[^*]+\*|\([^)]*\)/g, '').replace(/^["“'\s]+|["”'\s]+$/g, '').trim();

// Yields each beat as soon as its words are ready.
export async function* dialogue(topic, plot, [head, ...beats], key, { signal } = {}) {
  const said = [], truth = `${part(plot, 'HOW IT WORKS')} ${part(plot, 'THE SURPRISE')}`, fix = part(plot, 'WHAT TO DO');
  yield { ...head, topic };
  for (const [i, beat] of beats.entries()) {
    if (!beat.does) { yield beat; continue; }
    const rest = beats.slice(i + 1), id = beat.do === 'narrate' ? 'narrator' : beat.who;
    const about = { topic, truth, fix, head, beat, said, next: rest[0], first: said.length === 1, last: !rest.some((b) => b.does) };
    const text = clean(await write(linePrompt(id, about), key, { signal, temperature: 0.7 }));
    said.push(`${Name(id)}: ${text}`);
    yield { ...beat, text };
  }
}

// The whole thing. on(pass, result, ms) reports each finished pass.
export async function* tell({ topic, about }, key, { on = () => {}, signal } = {}) {
  const start = Date.now();
  const plot = await story(topic, about, key, { signal });
  on('story', plot, Date.now() - start);
  const play = await screenplay(topic, plot, key, { signal });
  on('screenplay', play.map((b) => JSON.stringify(b)).join('\n'), Date.now() - start);
  yield* dialogue(topic, plot, play, key, { signal });
  on('dialogue', '', Date.now() - start);
}
