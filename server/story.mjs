// Any topic becomes a film script in three passes, all written by Sarvam 105B:
//   1. story       somebody's trouble, and why the technology has the very same one
//   2. screenplay  the story as a film: who walks in, who looks at whom, what each line must do
//   3. dialogue    each character says their own lines, hearing only what has been said so far
import { people } from '../web/casts/mahabharata/cast.js';
import { MOODS } from '../web/engine/moods.js';
import { repair } from '../web/engine/script.js';
import { setTimeout as sleep } from 'node:timers/promises';
import { write } from './sarvam.mjs';

const PLACES = { hall: 'the palace hall', garden: 'the palace garden' }; // only places that are drawn
const Name = (id) => id[0].toUpperCase() + id.slice(1);
const WHO = Object.keys(people).map((id) => `- ${Name(id)}: ${people[id].is} ${people[id].talks} KNOWN FOR: ${people[id].known}`).join('\n');

// ---------- 1. story ----------
const storyPrompt = (topic, about, lead) => [
  { role: 'system', content: `You write an "upakatha": a very short side story, in which people from the Mahabharata talk about something in their own lives, and the listener ends up understanding a piece of modern technology. It should feel like a scene from a good family film: warm, quick and funny, with real feelings.

THE PEOPLE
${WHO}

HOW THE STORY GOES
1. It starts with a feeling. One person is bothered by something that grows out of what they are KNOWN FOR. They say plainly what happened and why it bothers them, so that somebody who has never heard of them understands.
2. Somebody they love gets drawn in. They tease, they admit something.
3. Before the middle, one of them says that a piece of modern technology has the very same trouble, and names it. Everybody in these stories simply knows about today's world, and nobody finds that strange.
4. The other one doesn't quite believe it, and asks what a curious beginner would ask. They guess wrong, in a funny way, and are put right. In three or four short exchanges we learn what happens, why it happens, and what people do about it.
5. What they have just learned changes something between them, or helps with the trouble they started with.
6. The last line is funny or tender, and only that person could say it.

RULES
- Two or three people, in one place, in one conversation without a break. If someone arrives, they arrive for a reason.
- Anyone must be able to follow it at first hearing. One idea only. No lists to remember, no riddles, no repeated routine, nothing that needs explaining afterwards.
- The likeness must be true both ways: what happened to the person and what happens in the technology have the same cause. If they don't, choose another part of the person's life.
- Explain the technology directly, in everyday words. Never explain it with a second comparison: no scribes, scrolls, mirrors, boxes or chariots.
- From the epic, use only what is written above. The conversation is new. Never invent scripture. Krishna may be playful, but is never the fool. Never mention the dice game or anyone being shamed.
- Ordinary spoken English. No sayings, no poetry, no wise old voices.

Answer in this form:
HOW IT WORKS: what happens in the technology and why, correctly, in two plain sentences
WHAT TO DO: what people who use it really do about it, in one sentence
THE LIKENESS: "In the story ... because ... In the technology ... because ..."
TITLE: short and inviting
PLACE: ${Object.keys(PLACES).join(' or ')}
PEOPLE: two or three names. Nobody else speaks
STORY: 250 to 350 words, told simply, mostly as conversation` },
  { role: 'user', content: `The technology: ${topic}\nThe person who is bothered: ${lead}${about ? `\nThe viewer: ${about}. Pick questions they would ask.` : ''}` },
];

// Whose life has the same trouble as this technology?
const leadPrompt = (topic) => [
  { role: 'system', content: `Short stories will explain a technology through people from the Mahabharata. Choose the three people whose own life has the trouble most like it, for the same reason.

THE PEOPLE
${WHO}

First write one plain sentence saying what goes wrong or surprises people in this technology, and why. Then three lines, best first, each: NAME: what in their life is the same, and why. Use only what is written above.` },
  { role: 'user', content: `The technology: ${topic}` },
];

const choicePrompt = (topic, stories) => [
  { role: 'system', content: `You are the story editor of very short films that explain a technology through a conversation in a family. Read each draft as a stranger who has never heard of these people. For each one, write one line: who wants what, what you learned about the technology, and the first thing that confused you, if anything did.
Then choose. Clear beats clever. In this order:
1. A stranger follows every line at first hearing.
2. What is said about the technology is correct, and the person's trouble has the same cause.
3. It has real feeling, it is funny, and the last line lands.
On the last line, only: BEST: letter` },
  { role: 'user', content: `The technology: ${topic}\n\n${stories.map((s, i) => `DRAFT ${'ABC'[i]}\n${s}`).join('\n\n')}` },
];

// Inventing takes real thinking, and some attempts take twice as long as others. So three
// writers start together, and the editor chooses among whatever is ready soon after the first.
export async function story(topic, about, key, { signal } = {}) {
  const others = new AbortController(), ready = [], failed = [];
  const stop = signal ? AbortSignal.any([signal, others.signal]) : others.signal;
  const advice = await write(leadPrompt(topic), key, { max: 500, temperature: 0.7, signal }).catch(() => '');
  const named = [...advice.matchAll(/^\W*(?:\d\W*)?(\w+)\W*:/gm)].map((m) => m[1].toLowerCase()).filter((id) => people[id]);
  const leads = [...new Set([...named, 'abhimanyu', 'arjuna', 'draupadi'])].slice(0, 3).map(Name);
  const writers = leads.map((lead) => write(storyPrompt(topic, about, lead), key, { think: true, signal: stop })
    .then((s) => (/STORY\W*:/.test(s) ? ready : failed).push(s), (e) => { failed.push(e); if (failed.length === 3) throw e; }));
  await Promise.any(writers.map((w) => w.then(() => { if (!ready.length) throw failed.at(-1); })));
  await Promise.race([Promise.allSettled(writers), sleep(5000)]);
  others.abort();
  if (ready.length === 1) return ready[0];
  const choice = await write(choicePrompt(topic, ready), key, { max: 700, temperature: 0.2, signal }).catch(() => '');
  return ready['ABC'.indexOf(choice.match(/BEST\W*([ABC])/)?.[1])] || ready[0];
}

// ---------- 2. screenplay ----------
const screenplayPrompt = (topic, plot) => [
  { role: 'system', content: `You are a screenwriter and director with a gift for warm family comedy. Turn a short story into the screenplay of an animated film of about a minute. You do not write the dialogue. You decide what happens, in what order, what every line has to do, and what each person feels as they say it.

Play it as a real scene between people who know each other too well. Give everyone a reason for each thing they say: hurt, pride, worry, mischief, guilt, curiosity. The feeling of the scene should build, turn, and end warm.

Write one JSON object per line and nothing else. The first line is:
{"title":"...","place":"${Object.keys(PLACES).join('|')}","cast":["ids"],"open":["ids already there when the film starts"],"parts":{"id":"what this person wants, how they feel about the others, and what they do not realise"}}
After that, these are the only things that can happen:
{"do":"narrate","does":"where we are, who is there, and what they want"}
{"do":"enter","who":"id","mood":"MOOD","how":"why they come in, and in what state"}
{"do":"say","step":"STEP","who":"id","to":"id","feels":"what is going on inside them at this moment, and how it leaks out","mood":"MOOD","shot":"SHOT","does":"exactly what they tell, ask, refuse or admit, with the names and things in it","draft":"the words they say aloud in the story, copied, without \"he laughed\" or anything else that is not spoken. If the story has none for this line, plain words of your own"}
{"do":"react","who":"id","to":"id","mood":"MOOD","how":"the silent look on their face, and why"}
{"do":"exit","who":"id","mood":"MOOD","how":"why they leave"}

STEP: one "narrate", then 12 to 15 "say" that go through these steps in this order. Every step must be there.
- trouble (2 or 3 lines): what bothers someone, what happened, and why it matters to them. Said so plainly that a stranger understands.
- drawn (2): the other one is drawn in, teases, or admits something.
- same (1): someone says that this technology has the very same trouble, and names it.
- wonder (1): the other one doesn't believe it, or guesses wrong in a funny way.
- why (2 or 3): what really happens in the technology, and why, one small piece at a time, with a question in between.
- fix (2): someone asks what people do about it, and gets the useful answer.
- change (1 or 2): it changes something between them, or helps with the trouble they started with.
- smile (1): the last words spoken in the story. Stop there.

THE STAGE
- The audience knows nothing but what is said aloud. If they need a fact, somebody must say it in a "does", the way people remind each other of things they both know.
- One or two people are there at the start. A third must "enter" before they speak or react, and the first line after that is about it: they are greeted, or say why they came. Nobody is ever heard from outside. Two or three people in the whole film, never a fourth.
- Nobody leaves before the end, unless the story truly needs it.
- A "say" is only talk. Nobody fetches, shows or hands over anything.
- "does" is a plain report, not a quotation: "admits that she fell asleep while his father was explaining the way out". No sayings, no comparisons, no poetry.
- Follow the story: its order, its reasons and its best lines. Don't add events, and don't lose the jokes.
- Every "say" answers the one before it. The same person never has two "say" in a row: somebody else always speaks in between. Nobody makes a speech.
- One or two "react", straight after a line that lands hard on them.
- Ids are lowercase first names.

MOOD: one of ${Object.keys(MOODS).join(', ')}. It must follow from the line before and move gently: curious, then confused, then sad; not happy, then angry. Use angry or fear only when this story has given a real reason, and never for a small thing.

SHOT, which always shows the person speaking:
- two: the two people talking. Most lines.
- close: the speaker alone, when what they feel matters more than what they say. Two or three in a film.
- idea: a slow move in on the speaker. Only on the first "why" line.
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
const STEPS = ['trouble', 'drawn', 'same', 'wonder', 'why', 'fix', 'change', 'smile'];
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
      { role: 'system', content: 'You are the narrator of a short, warm, funny animated film about the people of the Mahabharata. Say the one opening line, like someone starting a good story among friends: where we are, who is there, and what is bothering one of them. One sentence, 8 to 18 words, in plain everyday words, a little amused. No poetry. Do not explain anything. Answer with the spoken words only.' },
      { role: 'user', content: `Place: ${PLACES[head.place] || PLACES.hall}. There: ${head.open.map(Name).join(' and ')}.\n${beat.does}` },
    ];
  }
  return [
    { role: 'system', content: `You are an actor. You play ${Name(id)} in a short, warm, funny animated film about the people of the Mahabharata. ${p.is}
How ${Name(id)} talks: ${p.talks}
${head.parts?.[id] ? `In this film: ${head.parts[id]}` : ''}

You get what has been said so far, and what your next line has to do. Say it the way ${Name(id)} would.
- It must follow naturally from the very last thing that was said, and make sense to someone who has heard only what was said so far.
- Start from the words in the story. Keep what they mean, every fact, and the joke if there is one. Make them shorter, easier to say aloud, and more like you. If they are already good, keep them.
- Add nothing new to the story.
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
${beat.draft ? `In the story: "${beat.draft}"\n` : ''}How you feel: ${beat.feels || beat.mood || 'relaxed'}. Let it show in the words you choose, without naming the feeling.
${beat.step === 'same' ? `Name the technology in words anybody knows. The question is: ${topic}\n` : ''}${beat.step === 'why' ? `If you explain, it must be true, in everyday words, with no comparison. How it works: ${truth}\nUp to 24 words.\n` : ''}${beat.step === 'fix' ? `If you answer, it must be true and useful: ${fix}\nUp to 24 words.\n` : ''}${first ? 'This is the first thing anyone says, so make it plain what you want.\n' : ''}${last ? 'This is the last line of the film. Make us smile.\n' : ''}${next?.do === 'say' ? `\nRight after you, ${Name(next.who)}: ${next.does}. Leave that for ${Name(next.who)} to say.` : ''}` },
  ];
}

const part = (plot, name) => plot.match(new RegExp(`^\\W*${name}\\W*:\\W*([\\s\\S]+?)(?=\\n\\W*[A-Z][A-Z ]+\\W*:|$)`, 'm'))?.[1].trim() || '';
const clean = (s) => s.split('\n').filter((l) => l.trim())[0].replace(/^\**\w+\**:\s*/, '').replace(/\*[^*]+\*|\([^)]*\)/g, '').replace(/^["“'\s]+|["”'\s]+$/g, '').trim();

// Yields each beat as soon as its words are ready.
export async function* dialogue(topic, plot, [head, ...beats], key, { signal } = {}) {
  const said = [], truth = part(plot, 'HOW IT WORKS'), fix = part(plot, 'WHAT TO DO');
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

// Somebody who hears only the film, and knows nothing else. If they are lost, so is the viewer.
export const stranger = (script, key, opt) => write([
  { role: 'system', content: `You have just overheard a conversation, once. You know nothing else about it, or about these people. Answer in four short lines, and be honest rather than kind:
WHO WANTS WHAT, AND WHY:
WHAT I LEARNED ABOUT THE TECHNOLOGY:
LINES THAT CONFUSED ME: (quote them, or "none")
WHAT MADE ME SMILE: (quote it, or "nothing")` },
  { role: 'user', content: script.filter((b) => b.text).map((b) => `${b.who ? Name(b.who) : 'Narrator'}: ${b.text}`).join('\n') },
], key, { max: 350, temperature: 0.2, ...opt });
