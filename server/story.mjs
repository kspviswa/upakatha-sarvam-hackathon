// Any topic becomes a film script in four passes, all written by Sarvam 105B:
//   1. story       somebody has the very problem this technology was invented for, and solves it the same way
//   2. screenplay  the story as a film: how each line is felt and filmed, who reacts, who gets which credit
//   3. dialogue    each character says their own lines their own way, hearing only what has been said so far
//   4. pictures    which drawings appear in the sky while somebody explains, and on which word
import { people } from '../web/casts/mahabharata/cast.js';
import { MOODS } from '../web/engine/moods.js';
import { repair, skies } from '../web/engine/script.js';
import { THINGS } from '../web/engine/things.js';
import { sketch } from '../web/engine/board.js';
import { write, sleep } from './sarvam.mjs';

const PLACES = { hall: 'the palace hall', kitchen: 'the palace kitchen', garden: 'the palace garden', camp: 'the army camp, among the tents', river: 'the steps by the river' }; // only places that are drawn
const STORYTELLER = 'krishna';
const Name = (id) => id[0].toUpperCase() + id.slice(1);
const describe = (ids) => ids.map((id) => `- ${Name(id)}: ${people[id].is} ${people[id].talks} KNOWN FOR: ${people[id].known}`).join('\n');
const WHO = describe(Object.keys(people));
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

// ---------- 1. story ----------
const HOME = 'the palace, its enormous kitchens, the gates and guards, feasts and guests, the school of arms, lessons and exams, letters and seals, the stables, the storerooms, the years in the forest, a day at the camp';

// Two ways to tell it: as a tale, or straight. Every topic is tried both ways, and the editor picks what teaches best.
const SHAPES = {
  tale: {
    name: 'A tale with a villain',
    what: 'people from the Mahabharata invent their way out of trouble, step by step',
    find: (who) => `STEP 2, FIND THE TALE. A house, a village or a workshop in the world of these people has the same job to do as this technology. They do it the simplest way. Somebody clever breaks it, or it is no longer enough. So they invent something better, that fails in a new way, and the next invention is exactly what this technology does. Every invention works for the same reason as the real one, and fails for the same reason. Take the first tale that fits and keep it simple.
WANT: what ${Name(who)} has to get done, and who or what stands in the way
ROUND 1: the simplest way, how it is beaten, and what this was in technology
ROUND 2: the better way, how it is beaten, and what this was in technology
ROUND 3: the best way, why it holds, and what this is in technology
STANDS FOR: each part of the technology, and the one thing in the tale that plays it`,
    scene: (who) => `STEP 3, WRITE THE FILM. ${Name(who)} and one or two others play the tale. In between, the Storyteller speaks to the viewer from the sky, over drawings of the real technology: always about the real thing, by its real name, never about the tale. The Storyteller is Krishna, who may also be in the tale as himself. The running order, one line each:
${Name(who)}: the job, who it is for, and the simple way they do it
the helper: how it went wrong, who did it and what it cost them
Storyteller: the real idea from the early days of this technology that works the same way, its name, and what was wrong with it
${Name(who)} or the helper: a better idea, and what exactly they will do now
whoever beats them, or somebody who saw it: how it was beaten this time
Storyteller: the real idea that came next in technology, its name, and its weak spot
the helper: the best idea, its first step
${Name(who)}: "but what about", in their own words
the helper: the next step, which answers that, and why nobody can beat it now
Storyteller: this is NAME, and what it is for
Storyteller: how it works, part by part, with the real names
somebody in the tale: the sharp question about the CATCH
Storyteller: the straight answer
${Name(who)}: the last word, funny because it is so typical of them`,
    company: (others) => ['shakuni', ...others],
  },
  straight: {
    name: 'Straight to the point',
    what: 'two people from the Mahabharata, who live today and work with computers, talk about technology',
    start: 'has just run into it, and has questions',
    find: (who) => `STEP 2, FIND THE REASON. ${Name(who)} has run into this technology today and it makes no sense to them.
WANT: what ${Name(who)} is trying to do with it, and what puzzles or annoys them
STANDS FOR: the real parts of the technology, and in a few everyday words what each one does. No comparisons`,
    scene: (who) => `STEP 3, WRITE THE SCENE, line by line:
- Line 1: ${Name(who)} names the technology straight away, and complains about it or wants to know what all the fuss is about.
- Lines 2 to 4: the other one asks what happens without it. ${Name(who)} answers from experience, and so we hear the PROBLEM: who does what, and how it goes wrong.
- Nobody compares it with anything: no chariots, no weapons, no cooking, no household things. They talk about real apps, real computers and the real people who use them, the way friends at work do.
- Lines 5 to 10: the other one explains HOW IT WORKS, one move at a time, with the real names of the parts and what each part does. ${Name(who)} interrupts: a wrong guess that sounds right, an objection, then a guess that is right.
- Lines 11 and 12: ${Name(who)} finds the weak spot and asks about the CATCH, and gets a straight answer.
- The last two or three lines: ${Name(who)} says in their own words what they will do now, and the final line is funny because it is so typical of them.`,
  },
};

const storyPrompt = (topic, about, { who, idea, others, shape }) => [
  { role: 'system', content: `You are the best teacher in the country, and you also write family comedy for television. You write very short animated films, a little over a minute long, in which ${SHAPES[shape].what}, and the viewer suddenly understands a piece of technology.

THE PEOPLE YOU CAN USE
${describe([who, ...others])}

STEP 1, TEACH IT. Forget the story. Explain the topic to a clever twelve-year-old:
NAME: the name everybody uses for it, taken from the topic, one to three words
PROBLEM: what kept going wrong for people before it existed
HOW IT WORKS: the two or three things it does, in order, and why that solves the problem
CATCH: what it does not do, or what surprises people

${SHAPES[shape].find(who)}

${SHAPES[shape].scene(who)}

HOW PEOPLE TALK
- Whole, natural sentences, the way people really speak at home, but brief: one thought to a line, and every line as short as it can be while still being a real sentence. The Storyteller too. The whole film lasts little more than a minute. Say who and what: "the camp cook", "my lentil soup", not "he" and "it", until everybody knows.
- Every line replies to the one before. Read each pair aloud: if the second is not a reply to the first, write it again.
- Each person sounds like themselves. The humour comes from what they want and how they are, never from random remarks.
- They all know today's technology, and nobody wonders why.
- At most one comparison in the whole film. No proverbs, no poetry, no moral. No war, no wounds.
- The story is new. Never invent scripture. Krishna may be playful but is never the fool. Never mention the dice game, or anybody being shamed.

Think the teaching through, then write the film down once, from beginning to end. Never count words or lines, and never write a second draft.

Answer with NAME, PROBLEM, HOW IT WORKS, CATCH, WANT,${shape === 'tale' ? ' ROUND 1, ROUND 2, ROUND 3' : ''} and STANDS FOR, each on its own line, and then:
TITLE: two to four words from the story, not from the technology
PLACE: ${Object.entries(PLACES).map(([id, what]) => `${id} (${what})`).join(', ')}
OPENING: one sentence for the narrator: where we are, who is there, and what has just gone wrong
LINES:
one spoken line per row, written as "Speaker to Listener: words"${shape === 'tale' ? ', and for the Storyteller as "Storyteller: words"' : ''}
Use ${Name(who)} and one or two of the others. At most two are there when it starts. If a third one comes, put a row in round brackets just before they first speak, with their name and why they come in: "(Name comes in, reason)".` },
  { role: 'user', content: `The topic: ${topic}\nA first idea, which you may improve or replace: ${Name(who)} ${SHAPES[shape].start || idea}${about ? `\nThe viewer: ${about}. Let the doubt be one they would have.` : ''}` },
];

// Three different places to start from, so that three writers don't write the same story.
const ideasPrompt = (topic) => [
  { role: 'system', content: `Very short comedies explain technology through the people of the Mahabharata, at home. You suggest where three writers could start.

THE PEOPLE
${WHO}

First write one plain sentence: what trouble does this technology save people from? Then suggest three very different situations in which one of these people has that same trouble in their own world: ${HOME}. Three different people, each one the person it would annoy most. At most one of the three may be about food. Three lines, at most 25 words each, and each built like this: the person's name, the word "wants", the one thing they want today, the word "but", and what keeps going wrong.` },
  { role: 'user', content: `The topic: ${topic}` },
];

const choicePrompt = (topic, stories) => [
  { role: 'system', content: `You choose which story gets filmed. The films are a minute long, and explain a topic in technology through a family comedy. Imagine a viewer who knows neither the topic nor these people, and hears each story once.
For each draft write one line: what that viewer could explain to a friend afterwards, and where they would get lost.
Then choose, in this order:
1. The viewer understands the topic: what problem it solves, how, and what the catch is. What is said about it is correct.
2. If there is a comparison, every part of it fits, and there is only one.
3. It is funny and quick, and the people sound like themselves.
On the last line, only: BEST: letter` },
  { role: 'user', content: `The topic: ${topic}\n\n${stories.map((s, i) => `DRAFT ${'ABC'[i]}\n${s}`).join('\n\n')}` },
];

const part = (plot, name) => plot.match(new RegExp(`^\\W*${name}\\W*:\\W*([\\s\\S]+?)(?=\\n\\W*[A-Z][A-Z ]+\\W*:|$)`, 'm'))?.[1].replace(/\*\*/g, '').trim() || '';

// The spoken lines and entrances of a story, in order.
// A very long line becomes two, at the pause nearest its middle.
function halves(text) {
  if (!text || text.split(' ').length <= 32) return [text];
  const cuts = [...text.matchAll(/[;.?!:]\s+(?=\w)|,\s+(?=and |but |so |then |while )/g)].map((m) => [m.index, m[0].length]).sort((a, b) => Math.abs(a[0] - text.length / 2) - Math.abs(b[0] - text.length / 2));
  if (!cuts.length || cuts[0][0] < text.length * 0.2 || cuts[0][0] > text.length * 0.8) return [text];
  const [at, n] = cuts[0], end = /[.?!]/.test(text[at]) ? text[at] : '.';
  return [text.slice(0, at) + end, text.slice(at + n).replace(/^./, (c) => c.toUpperCase())];
}

function lines(plot) {
  const out = [];
  for (const raw of (plot.split(/^\W*LINES\W*:/m)[1] || '').replace(/^(\s*[([][^)\]\n]*[)\]])[ \t]*(?=\w)/gm, '$1\n').split('\n')) {
    const s = raw.replace(/\*/g, '').trim(), walk = s.match(/^[([]\s*(\w+)\b(.*?)[)\]]?$/);
    if (walk) { if (people[walk[1].toLowerCase()]) out.push({ do: /leaves|walks out|exits|goes/.test(walk[2]) ? 'exit' : 'enter', who: walk[1].toLowerCase(), how: walk[2].trim() }); continue; }
    const m = s.match(/^\W*(?:\d+\W+)?(\w+)(?:\s+to\s+(\w+))?[^:]{0,30}:\s*(.+)$/), who = m?.[1].toLowerCase(), before = out.at(-1);
    if (!people[who] && who !== 'storyteller') continue;
    const text = m[3].replace(/\([^)]*\)/g, '').replace(/^["“\s]+|["”\s]+$/g, '');
    if (before?.who === who && before.do === 'say' && `${before.draft} ${text}`.split(' ').length <= 22) before.draft += ` ${text}`; else if (who === 'storyteller') out.push({ do: 'tell', who: STORYTELLER, draft: text }); else out.push({ do: 'say', who, to: m[2]?.toLowerCase(), draft: text });
  }
  while (out[0]?.do === 'tell') out.shift(); // the scene comes first, and the storyteller after it
  return out.flatMap((l) => halves(l.draft).map((draft) => ({ ...l, ...(draft && { draft }) })));
}

// Inventing takes real thinking, and some attempts take twice as long as others. So three
// writers start together, and the editor chooses among whatever is ready soon after the first.
export async function story(topic, about, key, { signal, on = () => {}, shape } = {}) {
  const others = new AbortController(), ready = [], failed = [];
  const stop = signal ? AbortSignal.any([signal, others.signal]) : others.signal;
  const advice = await write(ideasPrompt(topic), key, { max: 500, temperature: 0.9, signal }).catch((e) => { if (e.status) throw e; return ''; });
  const ideas = [...advice.matchAll(/^\W*(?:\d\W*)?(\w+)\W+(wants .+)$/gm)].map(([, who, idea]) => ({ who: who.toLowerCase(), idea: idea.replace(/\*/g, '').trim() })).filter((i) => people[i.who]).slice(0, 3);
  for (const who of ['abhimanyu', 'draupadi', 'balarama']) if (ideas.length < 3) ideas.push({ who, idea: 'has this very problem today' });
  // everybody gets a different company to write for, so that the films don't all have the same cast
  const shapes = shape ? [shape, shape, shape] : shuffle(['tale', 'straight', Math.random() < 0.5 ? 'tale' : 'straight']);
  ideas.forEach((i, k) => {
    i.shape = shapes[k];
    i.others = shuffle(Object.keys(people[i.who].calls).filter((id) => people[id])).slice(0, 3);
    if (SHAPES[i.shape].company) i.others = [...new Set(SHAPES[i.shape].company(i.others))].filter((id) => id !== i.who);
  });
  on({ event: 'ideas', ideas: ideas.map((i) => ({ who: i.who, idea: SHAPES[i.shape].start || i.idea, shape: SHAPES[i.shape].name })) });
  const writers = ideas.map((idea, i) => write(storyPrompt(topic, about, idea), key, { think: true, signal: stop })
    .then((s) => { if (lines(s).length < 8) return failed.push(s); on({ event: 'draft', i, title: part(s, 'TITLE') }); return ready.push({ s, i }); }, (e) => { failed.push(e); if (failed.length === 3) throw e; }));
  await Promise.any(writers.map((w) => w.then(() => { if (!ready.length) throw failed.at(-1); })))
    .catch(() => { signal?.throwIfAborted(); throw failed.find((e) => e.status) || new Error(`no writer finished a story (${failed.map((e) => e.message || `only ${lines(e).length} lines`).join('; ')})`); });
  await Promise.race([Promise.allSettled(writers), sleep(6000)]);
  others.abort();
  // a film lasts little more than a minute: drafts that run long stay out, if there is another
  const long = (r) => lines(r.s).reduce((n, l) => n + (l.draft?.split(' ').length || 0), 0) > 235;
  if (ready.some((r) => !long(r))) ready.splice(0, ready.length, ...ready.filter((r) => !long(r)));
  let best = ready[0];
  if (ready.length > 1) {
    const choice = await write(choicePrompt(topic, ready.map((r) => r.s)), key, { max: 700, temperature: 0.2, signal }).catch(() => '');
    best = ready['ABC'.indexOf(choice.match(/BEST\W*([ABC])/)?.[1])] || best;
  }
  on({ event: 'story', i: best.i, title: part(best.s, 'TITLE') });
  return best.s;
}

// ---------- 2. screenplay ----------
const STEPS = ['trouble', 'try', 'idea', 'name', 'match', 'doubt', 'catch', 'smile'];

const screenplayPrompt = (topic, plot, numbered) => [
  { role: 'system', content: `You are the director of a very short animated film, a warm family comedy that explains a topic in technology. The lines are written. You decide how every one of them is felt, acted and filmed. Play it as a real scene between people who know each other too well: hurt, pride, hurry, mischief, guilt, curiosity. The feeling builds, turns, and ends warm.

Write one JSON object per line and nothing else. The first one:
{"open":["ids of the one or two people who are there when the film starts"],"parts":{"subhadra":"what this person wants, how they feel about the others, and what they do not realise"},"billing":{"subhadra":"who she is in this story, as a funny credit for the opening titles, 3 to 8 words"}}
with "parts" and "billing" for every person in the film. A credit gives nothing away about how the story ends.

Then one for every numbered line, in order, leaving none out:
{"n":1,"step":"STEP","mood":"MOOD","shot":"SHOT","feels":"what is going on inside them at this moment, and how it leaks out"}
For a numbered entrance: {"n":4,"mood":"MOOD"}
And two or three times in the whole film, after a line that lands hard on somebody who is listening, their silent face:
{"react":"id","mood":"MOOD"}

STEP: what the line does. In this order: trouble (what went wrong), try (the obvious fix, and why not), idea (the clever way), name (the one line that names the technology), match (what stands for what), doubt (the sharp question), catch (the honest answer), smile (the last line).

MOOD: one of ${Object.keys(MOODS).join(', ')}. It follows from the line before and moves gently: curious, then confused, then sad; not happy, then angry. Use angry or fear only when the story has given a real reason. Two lines in a row rarely have the same mood.

SHOT, which always shows the person speaking:
- two: the two people talking. Most lines.
- close: the speaker alone, when what they feel matters more than what they say. Two or three in a film.
- idea: a slow move in on the speaker. Only on the "name" line.
- wide: everyone, for a line meant for the whole group.

Ids are lowercase first names.` },
  { role: 'user', content: `The topic: ${topic}\nTitle: ${part(plot, 'TITLE')}\nOpening: ${part(plot, 'OPENING')}\n\n${numbered}` },
];

const objects = (text) => text.split('\n').flatMap((raw) => { try { const o = JSON.parse(raw.trim().replace(/,$/, '')); return o && typeof o === 'object' ? [o] : []; } catch { return []; } });

// Puts the director's notes on the writer's lines. Nothing the writer wrote is lost.
export function direct(plot, notes) {
  const all = lines(plot), [head = {}] = notes.filter((o) => o.open || o.parts || o.billing), beats = [{ do: 'narrate', does: part(plot, 'OPENING') }];
  all.forEach((line, i) => {
    line.line = i; // so that pictures find their line again
    const at = notes.findIndex((o) => Number(o.n) === i + 1), { n, step, mood, shot, feels } = notes[at] || {};
    beats.push({ mood, ...(line.draft && { step: String(step || '').toLowerCase(), shot, feels }), ...line });
    for (let j = at + 1; at >= 0 && notes[j]?.react; j++) beats.push({ do: 'react', who: notes[j].react, to: line.who, mood: notes[j].mood });
  });
  const walkers = new Set(all.filter((l) => l.do === 'enter').map((l) => l.who));
  const open = [...new Set([...all.filter((l) => l.do === 'say').map((l) => l.who), ...[head.open].flat()])].filter((id) => people[id] && !walkers.has(id));
  const place = Object.keys(PLACES).find((id) => part(plot, 'PLACE').toLowerCase().includes(id)) || 'hall';
  const play = repair([{ title: part(plot, 'TITLE').split('\n')[0].replace(/["“”*]/g, ''), place, open, parts: head.parts }, ...beats], Object.keys(people));
  // everybody gets a credit, even if the director forgot someone
  play[0].billing = Object.fromEntries(play[0].cast.map((id) => [id, String(head.billing?.[id] || (play.some((b) => b.do !== 'tell' && b.who === id) ? people[id].is.split(/[,.]/)[0] : 'who tells the story')).replace(/^./, (c) => c.toUpperCase())]));
  return play;
}

// Three attempts side by side, and the one that leaves least out is filmed.
const faults = (notes, count) => Array.from({ length: count }, (_, i) => notes.some((o) => Number(o.n) === i + 1)).filter((ok) => !ok).length
  + STEPS.filter((s) => !notes.some((o) => o.step === s)).length + (notes[0]?.billing ? 0 : 3) + Math.abs(2 - notes.filter((o) => o.react).length);

export async function screenplay(topic, plot, key, { signal } = {}) {
  const all = lines(plot), numbered = all.map((l, i) => `${i + 1}. ${l.do === 'tell' ? `Storyteller (${Name(l.who)}, from the sky, over drawings): ${l.draft}` : l.do === 'say' ? `${Name(l.who)}${people[l.to] ? ` to ${Name(l.to)}` : ''}: ${l.draft}` : `(${Name(l.who)} ${l.how})`}`).join('\n');
  const attempt = async () => objects(await write(screenplayPrompt(topic, plot, numbered), key, { max: 3500, temperature: 0.5, signal }));
  const tries = (await Promise.allSettled([attempt(), attempt(), attempt()])).filter((r) => r.value?.length).map((r) => r.value).sort((a, b) => faults(a, all.length) - faults(b, all.length));
  return direct(plot, tries[0] || []);
}

// ---------- 3. dialogue ----------
// What one character is told before saying one line. They never see the story, so nobody can
// answer a question that hasn't been asked, or give away the end.
function linePrompt(id, { topic, truth, limit, head, beat, said, next, last }) {
  const p = people[id], to = people[beat.to] && Name(beat.to), calls = p?.calls[beat.to], called = calls && said.some((l) => l.startsWith(`${Name(id)}:`) && l.toLowerCase().includes(calls.toLowerCase()));
  if (!p) {
    return [
      { role: 'system', content: 'You are the narrator of a short, warm, funny animated film about the people of the Mahabharata. Say the one opening line, like someone starting a good story among friends: where we are, who is there, and what is bothering one of them. One sentence, 8 to 20 words, in plain everyday words, a little amused. Keep every fact you are given and add none. No poetry. Answer with the spoken words only.' },
      { role: 'user', content: `Place: ${PLACES[head.place] || PLACES.hall}. There: ${head.open.map(Name).join(' and ')}.\nWhat to tell: ${beat.does}\nThe first line after yours: ${next?.draft || ''}` },
    ];
  }
  if (beat.do === 'tell') {
    return [
      { role: 'system', content: `You are ${Name(id)}, telling this story to the viewer from the sky, while drawings of the real technology appear. ${p.talks}
You get your next line as the writer wrote it. Say it the way you would, straight to the viewer.
- Keep what it means, every fact, and the real name of every part. If it is already good, change nothing.
- It must be true. How it works: ${truth} What it does not do: ${limit}
- One or two short sentences, at most 26 words, easy to say aloud. No comparison, no poetry, no lesson for life.
Answer with the spoken words only.` },
      { role: 'user', content: `SAID SO FAR\n${said.join('\n') || '(nothing yet)'}\n\nYOUR LINE\n"${beat.draft}"` },
    ];
  }
  return [
    { role: 'system', content: `You are an actor. You play ${Name(id)} in a short, warm, funny animated film about the people of the Mahabharata. ${p.is}
How ${Name(id)} talks: ${p.talks}
${head.parts?.[id] ? `In this film: ${head.parts[id]}` : ''}

You get what has been said so far, and your next line as the writer wrote it. Say it the way ${Name(id)} would.
- Keep what it means, every fact, every name and number, and the joke. If it already sounds like you, change nothing.
- Make it easy to say aloud: contractions, short plain words. It must be a complete, correct sentence, and follow from the very last thing that was said.
- Add nothing new. Never old-fashioned, poetic or wise.
- Your nature shows in what you notice and care about, not in a catchphrase. Never repeat a phrase that has been used before.
- Never open with "Oh", "Wait", "Ah", "Hm", "So" or a name. Don't open the way an earlier line did.
- 4 to 18 words. Never more than 22.
- ${calls && !called ? `${Name(id)} may call ${to} "${calls}" once.` : 'Don\'t call anybody by a name or a pet name in this line.'}
Answer with the spoken words only: no name, no quotation marks, no stage directions.` },
    { role: 'user', content: `SAID SO FAR
${said.length ? said.join('\n') : '(nothing yet)'}

YOUR LINE${to ? `, to ${to}` : ''}
"${beat.draft}"
How you feel: ${beat.feels || beat.mood || 'relaxed'}. Let it show in the words you choose, without naming the feeling.
${['name', 'match'].includes(beat.step) ? `This is the moment the viewer understands ${topic}. Keep the names and the matching parts exactly. It works like this: ${truth}\nUp to 26 words.\n` : ''}${beat.step === 'catch' ? `It must be true: ${limit}\nUp to 24 words.\n` : ''}${last ? 'This is the last line of the film.\n' : ''}${next?.do === 'say' ? `\nRight after you, ${Name(next.who)} says: "${next.draft}" Your line has to lead there.` : ''}` },
  ];
}

const clean = (s) => s.split('\n').filter((l) => l.trim())[0].replace(/^\**\w+\**:\s*/, '').replace(/\*[^*]+\*|\([^)]*\)/g, '').replace(/^["“'\s]+|["”'\s]+$/g, '').trim();

// Yields each beat as soon as its words are ready.
// Lines that teach are said exactly as written, and in any other line the technical words must survive.
const TEACHES = ['name', 'match', 'catch'];
const words = (s) => s.toLowerCase().match(/[a-z]{4,}/g) || [];
const COMMON = new Set('that this with from into they them their then than when what where which while your yours have been will would could every each only same because before after first second third over under does doing make makes made keep keeps need needs just also more most other another without inside still even there here some such very like'.split(' '));
const stem = (w) => w.replace(/(ing|ed|es|s)$/, '');
// the words of a line that belong to the technology
const termsIn = (line, ...facts) => { const real = new Set(words(facts.join(' ')).filter((w) => !COMMON.has(w)).map(stem)); return [...new Set(words(line).map(stem))].filter((w) => real.has(w)); };

export async function* dialogue(topic, plot, [head, ...beats], key, { signal } = {}) {
  const said = [], truth = part(plot, 'HOW IT WORKS'), limit = part(plot, 'CATCH'), called = part(plot, 'NAME').split(/[\n(,]/)[0].trim();
  yield { ...head, topic };
  for (const [i, beat] of beats.entries()) {
    if (!beat.does && !beat.draft) { yield beat; continue; }
    const rest = beats.slice(i + 1), id = beat.do === 'narrate' ? 'narrator' : beat.who;
    const about = { topic, truth, limit, head, beat, said, next: rest[0], last: !rest.some((b) => b.draft) };
    const fixed = beat.draft && (beat.do === 'tell' || TEACHES.includes(beat.step)) && beat.draft.split(' ').length <= 32;
    let text = fixed ? beat.draft : clean(await write(linePrompt(id, about), key, { signal, temperature: 0.6 }));
    if (!fixed && beat.draft) {
      const kept = new Set(words(text).map(stem)), terms = termsIn(beat.draft, truth, limit);
      if (terms.length > 1 && terms.some((w) => !kept.has(w))) text = beat.draft;
    }
    if (id === 'narrator') text = text.match(/^.+?[.!?](?=\s|$)/)?.[0] || text; // one sentence, however much was written
    // the line that names the technology must still name it
    if (beat.draft && beat.draft.split(' ').length <= 30 && (!text || (called && beat.draft.toLowerCase().includes(called.toLowerCase()) && !text.toLowerCase().includes(called.toLowerCase())))) text = beat.draft;
    said.push(`${Name(id)}: ${text}`);
    yield { ...beat, text };
  }
}

// ---------- 4. pictures ----------
const CATALOGUE = Object.entries(THINGS).map(([id, { about }]) => `${id}: ${about}`).join('\n');

const picturesPrompt = (topic, plot, all, chosen) => [
  { role: 'system', content: `You draw for a short film that explains a topic in technology. While somebody explains, drawings appear in a cloud above them, joined by arrows, like a good teacher sketching while talking. Somebody who sees only the drawings, with the sound off, must be able to follow how the technology works. You choose from a fixed set.

THE DRAWINGS (id: what it stands for)
${CATALOGUE}

Write one JSON object per line and nothing else. The first one chooses the parts, for the whole film:
{"parts":{"ID":"NAME","ID":"NAME"}}
Five to eight drawings that stand for the real parts of this technology, and for the people and things around it. ID is from the list, exactly. NAME is what an engineer calls that part, one to three words. For a second one of the same kind write the ID with a 2. If nothing in the list fits an important part, use a new id of your own: it becomes a plain box with its NAME. Nothing from the story.

Then one for each of the lines marked with *:
{"n":NUMBER,"see":"what happens in the technology during this line, in one short sentence: who does what to what","show":[["ID","DOES","ID"]]}
"show" says the same as "see", in one to three steps, in the order they happen. A step is one of these:
["ID","DOES","ID"]  an arrow from the first to the second. DOES is one or two words: what the first one does to the second.
["ID","holds","ID"]  the second one is inside the first one.
["ID","is","tick"]  a sign on a drawing: tick (it works), cross (it does not), lock (it is protected), crash (it breaks), question (nobody knows).

- Only the parts from your first object. The same thing is always the same part.
- The one who acts comes first. What is shown must be true for the real technology.
- When a line says that something fails, show who breaks what, or a cross or a crash on it.` },
  { role: 'user', content: `The topic: ${topic}\nHow it works: ${part(plot, 'HOW IT WORKS')}\nWhat it does not do: ${part(plot, 'CATCH')}\n\nTHE LINES\n${all.map((l, i) => (l.draft ? `${chosen.has(i) ? '*' : ' '} ${i + 1}. ${l.do === 'tell' ? 'Storyteller' : Name(l.who)}: ${l.draft}` : '')).filter(Boolean).join('\n')}` },
];

// Which lines get pictures: the storyteller's. In a film without one, those that say what the thing is and does.
// Quick, and a little uneven: so three attempts are made at once, and the one that shows most wins.
export async function pictures(topic, plot, play, key, { signal } = {}) {
  const all = lines(plot), told = all.some((l) => l.do === 'tell'), facts = `${part(plot, 'HOW IT WORKS')} ${part(plot, 'CATCH')}`, steps = Object.fromEntries(play.filter((b) => b.line >= 0).map((b) => [b.line, b.step]));
  const chosen = new Set(all.flatMap((l, i) => (l.draft && (told ? l.do === 'tell' : i > 1 && i < all.length - 1 && !/\?$/.test(l.draft) && (['name', 'match', 'catch'].includes(steps[i]) || termsIn(l.draft, facts).length > 1)) ? [i] : [])));
  if (!chosen.size) return [];
  const attempt = async () => {
    const [{ parts: names = {} } = {}, ...rest] = objects(await write(picturesPrompt(topic, plot, all, chosen), key, { max: 3000, temperature: 0.4, signal })).sort((a, b) => !!b.parts - !!a.parts);
    return rest.map((o) => ({ line: Number(o.n) - 1, draw: sketch(o.show || [], names, all[Number(o.n) - 1]?.draft || '') })).filter((o) => chosen.has(o.line) && o.draw.length);
  };
  const worth = (list) => { const acts = list.flatMap((o) => o.draw); return new Set(list.map((o) => o.line)).size * 3 + new Set(acts.filter((d) => d.op === 'arrow').map((d) => `${d.from}${d.to}`)).size * 2 + acts.filter((d) => d.inside || d.op === 'mark').length + acts.filter((d) => d.on).length * 0.5; };
  const tries = (await Promise.allSettled([attempt(), attempt(), attempt()])).filter((r) => r.value?.length).map((r) => r.value);
  return tries.sort((a, b) => worth(b) - worth(a))[0] || [];
}

// The whole thing. on(event) hears about every piece of work as it is finished:
//   ideas, draft, story, screenplay, then a line for every spoken line, then pictures, then script.
export async function tell({ topic, about, shape }, key, { on = () => {}, signal } = {}) {
  const plot = await story(topic, about, key, { signal, on, shape });
  const play = await screenplay(topic, plot, key, { signal });
  const drawing = pictures(topic, plot, play, key, { signal }).catch(() => []);
  const [head, ...beats] = play;
  on({ event: 'screenplay', title: head.title, place: head.place, cast: head.cast, open: head.open, billing: head.billing, beats: beats.map((b) => ({ do: b.do, who: b.who, mood: b.mood, shot: b.shot })) });
  const script = [];
  for await (const beat of dialogue(topic, plot, play, key, { signal })) {
    const { does, draft, feels, how, parts, ...keep } = beat; // notes for the actors, not for the film
    if (keep.text) on({ event: 'line', n: script.length - 1, beat: keep });
    script.push(keep);
  }
  // without pictures the film still plays, so a failure here is no reason to stop
  for (const { line, draw } of await drawing) { const b = script.find((x) => x.line === line && x.text); if (b) b.draw = draw; }
  for (const b of script) delete b.line;
  skies(script);
  on({ event: 'pictures', lines: script.flatMap((b, n) => (b.draw?.length ? [{ n: n - 1, draw: b.draw }] : [])) });
  on({ event: 'script', script });
  return { script, plot, play };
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
