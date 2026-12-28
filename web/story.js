// Any question about tech becomes a film script:
//   0. question    Prism decides what kind of question it is, and so what the viewer has to see
//   1. story       GLM 5.3 Flash plans the answer and writes every line, in one call
//   2. direction   Sarvam 105B Conversations: how each line is said and filmed. Prism checks the strong feelings
//   3. drawings    Sarvam 105B Conversations: what appears in the storyteller's cloud, and on which word
// Then Mayura puts each line into the viewer's language.
import { people } from './casts/mahabharata/cast.js';
import { MOODS } from './engine/moods.js';
import { repair, skies } from './engine/script.js';
import { THINGS } from './engine/things.js';
import { PROPS, actsIn } from './engine/props.js';
import { sketch } from './engine/board.js';
import { compose, write, decide, translate, LANGUAGES } from './sarvam.js';

// Only places that are drawn, and only what is painted in them.
const PLACES = {
  hall: 'the palace hall. Red and gold pillars, a cloth canopy, a green wall, a bare floor. Nothing else.',
  kitchen: 'the palace kitchen. A clay hearth with a fire burning and a big pot steaming on it, shelves full of brass and clay pots, hanging ladles, strings of chillies, two sacks of grain, a barred window.',
  garden: 'the palace garden by day. Two mango trees with fruit, a flowering hedge, a stone railing, a path, the palace behind.',
  camp: 'an army camp at sunset. Striped tents with flags, racks of spears, shields. Only for an event about the army.',
  river: 'stone steps by a river in the morning. Two sailing boats, lotuses, lamps on posts, a banyan branch, a temple on the far bank.',
};
const STORYTELLER = 'krishna';
const mixed = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v); // a new order each time, so that films differ
const Name = (id) => id[0].toUpperCase() + id.slice(1);

// ---------- 0. question ----------
// What kind of question it is decides what the film has to show. when: how Prism tells.
export const KINDS = {
  works: { name: 'how it works', when: 'They want to know how it works inside', show: 'the process itself, one step causing the next, from start to result' },
  use: { name: 'what it is for', when: 'They want to know what it is good for and what changes when you have it. Also when only a name is typed', show: 'the same job done without it and then with it, and what changes' },
  why: { name: 'why it exists', when: 'They want to know why it had to be invented or why we need it', show: 'the trouble people had, and what finally ended it' },
  differ: { name: 'how two things differ', when: 'They name two things and want the difference', show: 'one job done both ways, and where the results part' },
  wrong: { name: 'what goes wrong', when: 'They want to know how it fails, breaks or is attacked', show: 'it working, then the exact moment it fails, and why' },
  should: { name: 'should I use it', when: 'They are deciding whether to use it', show: 'one case where it helps, and one where it does not' },
};
const kindOf = (topic, key, signal) => decide(`Somebody typed: "${topic}"`, 'What does this beginner most want to know?', Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.when])), key, { signal })
  .then((r) => (KINDS[r.choice] ? { kind: r.choice, chances: r.probabilities || {} } : null));

// ---------- 1. story ----------
const CAST = Object.entries(people).map(([id, p]) => `${Name(id)}. ${p.is} ${p.known} Speaks: ${p.talks} Calls: ${Object.entries(p.calls).map(([who, name]) => `${Name(who)} "${name}"`).join(', ')}. USE WHEN THE STORY NEEDS: ${p.use}.`).join('\n');

export const storyPrompt = (topic, kind) => [
  { role: 'system', content: `A viewer typed something they want to understand. Write a 90-second animated film that answers it, played by the family of the Mahabharata.

BEFORE WRITING, fill these in, one plain sentence each:
ASKED: what they really want to know, as one question. If they typed a question, keep its meaning exactly: never widen it or swap it for an easier one. If they typed only a name, use the question a beginner would ask first about it.
ANSWER: the direct answer, in under 25 words, as you would say it to a friend.
MUST SEE: the two or three things the viewer has to see happen to believe that answer, in order. This viewer wants to know ${KINDS[kind].name}, so show ${KINDS[kind].show}.
PLACE AND OBJECTS: which place, which one or two objects, and what each does.
SITUATION: an event in this family's world where those same things happen, for the same reasons. Name what stands for each part.
CAST: who is in it, and why it has to be them.

Test 1: read only ASKED and the story. If the story does not answer it, start again.
Test 2: put a different technology in. If the story still works, start again.

THE WORLD
The Mahabharata. Viewers know these people already: use that, and it saves you the introduction. The event itself is new and small. Never present it as scripture.

WHAT CAN BE SHOWN. This is a cartoon with five painted places. Choose the place first, then build the event out of what is painted there:
${mixed(Object.entries(PLACES)).map(([id, what]) => `- ${id}: ${what}`).join('\n')}
None of them is the usual one. The kitchen is only for a story that is truly about cooking.
Objects: one or two of these may stand on the floor between the people, and no others exist: ${mixed(Object.entries(PROPS)).map(([k, p]) => `${k} (${p.about}; can ${['appear', 'disappear', ...p.can].join(', ')})`).join('; ')}.
What is said about an object is what we see: a broken one stays broken, and another in its place needs its own row and its own ID. An object does only what is written beside it, and things can be packed into an open chest. A second one of the same kind may appear.
People can walk in, walk out, stand and talk. They never hold, carry, eat, write or hand over anything on screen.
So the story turns on one or two of these objects and what happens to them, or on the people themselves. Nobody mentions an object that is not on the list or painted in the place. The important event happens in front of us. The place must make sense for it.

CASTING: choose people after MUST SEE, never before.
1. Who would really want this, or really cause this trouble? That person leads.
2. Who has the nature that makes it worse, or the skill that solves it? That is the second.
3. Add a third only if the event cannot happen without them.
If you could swap a person for another and keep their lines, you chose wrongly.
Only these ten exist. Nobody else speaks or is needed.
${CAST}
The Storyteller is always Krishna, speaking to the viewer from the clouds. He may also be a character on the ground: then he is simply himself there, does not teach, and somebody else solves the problem.
Let the relationship shape how they speak: a student does not speak to his teacher as a mother speaks to her son.

THE FILM: 200 to 230 spoken words in total, 14 to 16 lines, no line over 18 words, except the Storyteller. Two or three people, one place, one continuous event.
0-10 seconds: somebody wants something, and the viewer's question is now a real problem in the scene.
10-60 seconds: the MUST SEE events happen, in order, each causing the next.
60-80 seconds: the Storyteller leaves the story and answers the viewer's question directly, about real computers, using the real names: what each thing we just saw is in the real technology. At most 45 words, in two or three rows.
80-90 seconds: the one honest limit, shown by something that happens, which also gives the last line.

THE STORY HOLDS TOGETHER
- Nobody complains about, or is surprised by, something they were already told. Read every line against all the lines before it.
- Never claim a result. The thing is done first, then somebody finds out how it went.
- Numbers that are spoken add up. If a letter, an answer or an object arrives, we see it arrive before anybody speaks of it.
- What saves them works for the same reason as the real technology. No magic, no miracle, no gift from a god.
- The key move is thought of by a person in the scene, because of how the first try failed. Nothing that solves the problem simply arrives or is sent.

FEELING: whatever the event would really make these people feel, and no more. Do not try to be funny and do not try to be moving. Most lines are said plainly.

EVERY LINE
- does one of three things: changes the situation, asks what the viewer is wondering, or answers it.
- replies to the line before it.
- uses words a twelve-year-old knows. At most three technical terms in the film, all spoken by the Storyteller, each explained in the same sentence.
- can be understood by hearing it once.

NEVER
- a character explaining the technology or naming it: only the Storyteller does, from the clouds
- a character reciting a definition, or saying what they have learnt
- a character saying "so it is like..."
- a second comparison
- a fact that is true but not needed for the ANSWER
- anything false about the technology. Check what it shares with the machine it runs on, and what it brings along. Where the likeness would say something false, change the story, not the truth
- the dice game, Draupadi's humiliation, anybody's death, Krishna as the fool

Answer with ASKED, ANSWER, MUST SEE, PLACE AND OBJECTS, SITUATION, CAST, each on its own line, and then:
TITLE: two to four words from the story
PLACE: hall, kitchen, garden, camp or river
OPENING: how you would begin telling this to a friend. One short sentence, under 15 words, that somebody who has never heard of these people can follow. Only what the viewer needs before the first line. Do not describe what they are about to see or hear.
LINES:
one row each, "Speaker to Listener: words" or "Storyteller: words". Spoken words only, no stage directions inside a row. When an object does something, put it on its own row in square brackets, one thing to a row, in exactly these words: "[ID appears]", "[ID appears on ID]", "[ID disappears]", "[ID goes into chest]", "[ID opens]", "[ID closes]", "[ID breaks]", "[ID glows]". ID is a name from the list of objects. A second one of the same kind gets a 2, such as "[pot2 appears]". Every object has a row that brings it before anybody speaks about it. What is there from the beginning comes before the first spoken line. At most two people are there at the start. If a third comes, put "(Name comes in, reason)" on its own row before they speak.` },
  { role: 'user', content: `The viewer typed: ${topic}` },
];

export const part = (plot, name) => plot.match(new RegExp(`^\\W*${name}\\W*:\\W*([\\s\\S]+?)(?=\\n\\W*[A-Z][A-Z ]+\\W*:|$)`, 'm'))?.[1].replace(/\*\*/g, '').trim() || '';

// A very long line becomes two, at the pause nearest its middle.
function halves(text) {
  if (!text || text.split(' ').length <= 32) return [text];
  const cuts = [...text.matchAll(/[;.?!:]\s+(?=\w)|,\s+(?=and |but |so |then |while )/g)].map((m) => [m.index, m[0].length]).sort((a, b) => Math.abs(a[0] - text.length / 2) - Math.abs(b[0] - text.length / 2));
  if (!cuts.length || cuts[0][0] < text.length * 0.2 || cuts[0][0] > text.length * 0.8) return [text];
  const [at, n] = cuts[0], end = /[.?!]/.test(text[at]) ? text[at] : '.';
  return [text.slice(0, at) + end, text.slice(at + n).replace(/^./, (c) => c.toUpperCase())];
}

// The spoken lines, the entrances and what the objects do, in order.
function lines(plot) {
  const out = [];
  const object = new RegExp(`\\b(${Object.keys(PROPS).join('|')})s?\\s?\\d?\\b`, 'i');
  for (const raw of (plot.split(/^\W*LINES\W*:/m)[1] || '').replace(/^(\s*[([][^)\]\n]*[)\]])[ \t]*(?=\w)/gm, '$1\n').split('\n')) {
    const s = raw.replace(/\*/g, '').trim(), walk = s.match(/^[([]\s*(\w+)\b(.*?)[)\]]?$/);
    if (walk) { if (people[walk[1].toLowerCase()]) out.push({ do: /leaves|walks out|exits|goes/.test(walk[2]) ? 'exit' : 'enter', who: walk[1].toLowerCase(), how: walk[2].trim() }); else if (object.test(s)) { const how = s.replace(/^[([]\s*|\s*[)\]]$/g, ''); out.push({ do: 'prop', how, acts: actsIn(how) }); } continue; }
    const m = s.match(/^\W*(?:\d+\W+)?(\w+)(?:\s+to\s+(\w+))?[^:]{0,30}:\s*(.+)$/), who = m?.[1].toLowerCase(), before = out.at(-1);
    if (!people[who] && who !== 'storyteller') continue;
    const text = m[3].replace(/\([^)]*\)/g, '').trim().replace(/^["“]([^"“”]*)["”]$/, '$1');
    if (before?.who === who && before.do === 'say' && `${before.draft} ${text}`.split(' ').length <= 22) before.draft += ` ${text}`; else if (who === 'storyteller') out.push({ do: 'tell', who: STORYTELLER, draft: text }); else out.push({ do: 'say', who, to: m[2]?.toLowerCase(), draft: text });
  }
  const starts = out.findIndex((l) => l.do === 'say'); // the scene comes first, and the storyteller after it
  return out.filter((l, i) => l.do !== 'tell' || i > starts).flatMap((l) => halves(l.draft).map((draft) => ({ ...l, ...(draft && { draft }) })));
}

// One question, one call, one story. GLM writes it. If this key can't use GLM, or it brings nothing, Sarvam 105B does.
export async function story(topic, key, { signal, made, on = () => {} } = {}) {
  const sure = await kindOf(topic, key, signal).catch((e) => { if (e.status === 401 || e.status === 403 || signal?.aborted) throw e; return null; }), kind = sure?.kind || 'use';
  if (sure) made?.add('prism');
  on({ event: 'question', kind, name: KINDS[kind].name, chances: sure?.chances });
  const prompt = storyPrompt(topic, kind), good = (s) => lines(s).filter((l) => l.draft).length >= 8;
  const glm = (effort) => compose(prompt, key, { signal, effort, on: (e) => on({ event: 'writing', by: 'glm', ...e }) }).then((s) => { if (!good(s)) throw new Error('the story was not finished'); return s; });
  let by = 'glm';
  const stuck = (e) => signal?.aborted || [401, 402, 429].includes(e.status);
  // now and then it spends all its room thinking, and writes nothing: then it is told to think less
  const plot = await glm('high').catch((e) => { if (stuck(e)) throw e; return glm('low'); }).catch((e) => { if (stuck(e)) throw e; return glm('low'); }).catch((e) => { if (stuck(e)) throw e; by = 'think'; on({ event: 'writing', by, thought: 0, text: '' }); return write(prompt, key, { think: true, signal }); });
  if (!good(plot)) throw new Error('the story was not finished');
  if (by === 'glm') made?.add('glm');
  on({ event: 'story', by, title: part(plot, 'TITLE').split('\n')[0], text: plot });
  return plot;
}

// ---------- 2. direction ----------
const STEPS = ['trouble', 'try', 'idea', 'name', 'match', 'doubt', 'catch', 'smile'];

const screenplayPrompt = (topic, plot, numbered, rows = []) => [
  { role: 'system', content: `You are the director of a very short animated film that explains something in technology. The lines are written. For each one, say how it is spoken and filmed. Add nothing.

Write one JSON object per line and nothing else. The first one:
{"open":["ids of the one or two people who are there when the film starts"],"billing":{"subhadra":"who she is in this story, for the opening titles, 3 to 8 words"}}
with a "billing" for every person in the film, in words only: never write how many words it has. It gives nothing away about how the story ends.

Then one for every numbered line, in order, leaving none out:
{"n":1,"step":"STEP","mood":"MOOD","shot":"SHOT"}
For a numbered entrance: {"n":4,"mood":"MOOD"}
For a row that you are asked to make clear, where objects do something: {"n":5,"objects":[{"id":"pot2","kind":"pot","act":"appear","on":"fire2"}]}
Never write one for anything that is not a numbered line. Listeners listen.

OBJECTS stand on a bench between the people. These exist, and no others:
${Object.entries(PROPS).map(([id, p]) => `- ${id}: ${p.about}. Besides appear and disappear, it can ${p.can.join(', ')}.`).join('\n')}
"id" names one object, and stays the same through the film. A second one of the same kind gets a 2.
Each thing an object does is one entry, in the order it happens, and a row often needs several. How to write them:
- It comes in: {"id":"ID","kind":"KIND","act":"appear"}. A pot over a fire also has "on":"the id of that fire", and the fire comes first.
- It is ruined, burnt or spoilt: {"id":"ID","act":"break"}.
- Things are inside a chest, or are packed: the chest appears, then {"id":"chest","act":"open"}, then for each thing that goes in {"id":"ID","act":"disappear","into":"chest"}. Only then can the chest close.
- It is not needed any more, or it failed and they move on: {"id":"ID","act":"disappear"}, at the start of the next row.
Before you begin, read all the lines and ask what is on the bench when the film starts. An object that people talk about, or pack, before any row brings it was there all along. Put it in the very first object: "set":[{"id":"ID","kind":"KIND"}].

STEP: what the line does. In this order: trouble (what went wrong), try (the obvious fix, and why not), idea (the clever way), name (the one line that names the technology), match (what stands for what), doubt (the sharp question), catch (the honest answer), smile (the last line).

MOOD: one of ${Object.keys(MOODS).join(', ')}. Start from neutral. Use explain when they explain, and curious when they ask. Use any other mood only if the words themselves show it, and a stranger reading this line alone would name the same feeling. If in doubt, neutral. A film with no strong mood is fine.

SHOT, which always shows the person speaking:
- two: the two people talking. Most lines.
- close: the speaker alone, for a line that matters more than the others. At most two in a film.
- idea: a slow move in on the speaker. Only on the "name" line.
- wide: everyone, for a line meant for the whole group.

Ids are lowercase first names.` },
  { role: 'user', content: `The topic: ${topic}\nTitle: ${part(plot, 'TITLE')}\nOpening: ${part(plot, 'OPENING')}\n\n${numbered}${rows.length ? `\n\nThe rows ${rows.join(', ')} are not clear yet. Each of them gets {"n":NUMBER,"objects":[...]} with its own number and at least one entry. No other line has "objects".` : ''}` },
];

const objects = (text) => text.split('\n').flatMap((raw) => { try { const o = JSON.parse(raw.trim().replace(/,$/, '')); return o && typeof o === 'object' ? [o] : []; } catch { return []; } });

// Puts the director's notes on the writer's lines. Nothing the writer wrote is lost.
export function direct(plot, notes) {
  const all = lines(plot), [head = {}] = notes.filter((o) => o.open || o.billing), beats = [{ do: 'narrate', [part(plot, 'ANSWER') ? 'draft' : 'does']: part(plot, 'OPENING') }];
  all.forEach((line, i) => {
    line.line = i; // so that pictures find their line again
    const note = (n) => notes.find((o) => Number(o.n) === n + 1) || {}, { step, mood, shot } = note(i);
    if (line.do === 'prop') { const acts = line.acts || note(i).objects || (all[i + 1]?.do !== 'prop' && note(i + 1).objects); beats.push({ do: 'prop', acts }); return; } // the notes sometimes slip to the line after
    beats.push({ mood, ...(line.draft && { step: String(step || '').toLowerCase(), shot }), ...line });
  });
  // what stands there before anybody speaks was there all along, and so was anything that acts without ever having come
  const told = beats.findIndex((b) => b.draft && b.do !== 'narrate'), early = beats.slice(0, Math.max(0, told)).flatMap((b) => (b.acts || []).filter((o) => o.act === 'appear')), rows = all.flatMap((l) => l.acts || []), came = new Set(rows.filter((o) => o.act === 'appear').map((o) => o.id));
  const set = [...early, ...[head.set].flat().filter((o) => o?.id && !came.has(o.id)), ...rows.filter((o) => !came.has(o.id))];
  beats.slice(0, Math.max(0, told)).forEach((b) => { if (b.acts) b.acts = b.acts.filter((o) => o.act !== 'appear'); });
  const walkers = new Set(all.filter((l) => l.do === 'enter').map((l) => l.who));
  const open = [...new Set([...all.filter((l) => l.do === 'say').map((l) => l.who), ...[head.open].flat()])].filter((id) => people[id] && !walkers.has(id));
  const place = Object.keys(PLACES).find((id) => part(plot, 'PLACE').toLowerCase().includes(id)) || 'hall';
  const play = repair([{ title: part(plot, 'TITLE').split('\n')[0].replace(/["“”*]/g, ''), place, open, set }, ...beats], Object.keys(people));
  // everybody gets a credit, even if the director forgot someone
  play[0].billing = Object.fromEntries(play[0].cast.map((id) => [id, String(head.billing?.[id] || (play.some((b) => b.do !== 'tell' && b.who === id) ? people[id].is.split(/[,.]/)[0] : 'who tells the story')).replace(/^./, (c) => c.toUpperCase())]));
  return play;
}

// Strong feelings are used sparingly. The director often hears one that is not in the words, so Prism
// reads each such line again, and only the few it is sure about keep one. The rest are said plainly.
const FEELINGS = {
  plain: 'Calmly, the way people say most things: explaining, asking, answering, teasing',
  happy: 'Openly delighted or laughing', angry: 'Truly angry', sad: 'Truly sad or sorry', fear: 'Truly frightened',
};
const STRONG = ['happy', 'angry', 'sad', 'fear', 'warning', 'whisper'], FEW = 3;
const plainly = ({ text, step }) => (/\?\s*$/.test(text) ? 'curious' : ['name', 'match', 'catch', 'idea'].includes(step) ? 'explain' : 'neutral');
export const heated = (lines) => lines.some((l) => STRONG.includes(l.mood)); // is there anything for Prism to check?
// lines: [{ text, mood, step }]. Returns a mood for each.
export async function temper(lines, key, opt) {
  const sure = await Promise.all(lines.map(async ({ text, mood }, i) => {
    if (!STRONG.includes(mood)) return null;
    const r = await decide(`${i ? `Said just before: "${lines[i - 1].text}"\n` : ''}The line: "${text}"`, 'How would this person most naturally say the line? Judge only by its words.', FEELINGS, key, opt).catch(() => null);
    return r && r.choice !== 'plain' && FEELINGS[r.choice] ? { mood: r.choice, k: r.probabilities?.[r.choice] ?? 0 } : null;
  }));
  const kept = sure.map((s, i) => ({ ...s, i })).filter((s) => s.k >= 0.6).sort((a, b) => b.k - a.k).slice(0, FEW);
  return lines.map((l, i) => (STRONG.includes(l.mood) ? kept.find((s) => s.i === i)?.mood || plainly(l) : l.mood));
}

export async function screenplay(topic, plot, key, { signal, made } = {}) {
  const all = lines(plot), numbered = all.map((l, i) => `${i + 1}. ${l.do === 'tell' ? `Storyteller (${Name(l.who)}, from the sky, over drawings): ${l.draft}` : l.do === 'prop' ? `[${l.how}]` : l.do === 'say' ? `${Name(l.who)}${people[l.to] ? ` to ${Name(l.to)}` : ''}: ${l.draft}` : `(${Name(l.who)} ${l.how})`}`).join('\n');
  const attempt = async () => objects(await write(screenplayPrompt(topic, plot, numbered, rows), key, { max: 3500, temperature: 0.5, signal }));
  const rows = all.flatMap((l, i) => (l.do === 'prop' && !l.acts ? [i + 1] : [])), shown = (list) => rows.filter((n) => list.find((o) => Number(o.n) === n)?.objects?.length).length;
  // one call, and a second only if the first brings nothing or forgets an object. A line without notes is said plainly
  let notes = await attempt().catch(() => []);
  if ((!notes.length || shown(notes) < rows.length) && !signal?.aborted) { const more = await attempt().catch(() => []); if (!notes.length || shown(more) > shown(notes)) notes = more; }
  const spoken = notes.filter((o) => all[Number(o.n) - 1]?.draft);
  const said = spoken.map((o) => ({ text: all[Number(o.n) - 1].draft, mood: o.mood, step: o.step }));
  if (heated(said)) made?.add('feelings');
  const moods = await temper(said, key, { signal });
  spoken.forEach((o, i) => { o.mood = moods[i]; });
  return direct(plot, notes);
}

// ---------- the lines ----------
const narratorPrompt = ({ head, beat, next }) => [
  { role: 'system', content: 'You are the narrator of a short animated film about the people of the Mahabharata. Say the one opening line, like someone starting a good story among friends: where we are, who is there, and what is bothering one of them. One sentence, 8 to 20 words, in plain everyday words. Keep every fact you are given and add none. No poetry. Answer with the spoken words only.' },
  { role: 'user', content: `Place: the ${head.place || 'hall'}. There: ${head.open.map(Name).join(' and ')}.\nWhat to tell: ${beat.does}\nThe first line after yours: ${next?.draft || ''}` },
];

const clean = (s) => s.split('\n').filter((l) => l.trim())[0].replace(/^\**\w+\**:\s*/, '').replace(/\*[^*]+\*|\([^)]*\)/g, '').replace(/^["“'\s]+|["”'\s]+$/g, '').trim();

// Yields each beat as soon as its words are ready.
const words = (s) => s.toLowerCase().match(/[a-z]{4,}/g) || [];
const COMMON = new Set('that this with from into they them their then than when what where which while your yours have been will would could every each only same because before after first second third over under does doing make makes made keep keeps need needs just also more most other another without inside still even there here some such very like'.split(' '));
const stem = (w) => w.replace(/(ing|ed|es|s)$/, '');
// the words of a line that belong to the technology
const termsIn = (line, ...facts) => { const real = new Set(words(facts.join(' ')).filter((w) => !COMMON.has(w)).map(stem)); return [...new Set(words(line).map(stem))].filter((w) => real.has(w)); };

// Lines are said as written. Rewriting them one by one, without seeing the whole scene, changed what good lines meant.
export async function* dialogue(topic, [head, ...beats], key, { signal } = {}) {
  yield { ...head, topic };
  for (const [i, beat] of beats.entries()) {
    if (beat.draft) yield { ...beat, text: beat.draft };
    else if (!beat.does) yield beat;
    else {
      const text = clean(await write(narratorPrompt({ head, beat, next: beats[i + 1] }), key, { signal, temperature: 0.6 }));
      yield { ...beat, text: text.match(/^.+?[.!?](?=\s|$)/)?.[0] || text }; // one sentence, however much was written
    }
  }
}

// ---------- the viewer's language ----------
// The way people in tech really talk: English words in English letters, inside the grammar of their own language.
export const inTongue = (beat, language, key, opt) => translate({ text: beat.text, language: LANGUAGES[language], gender: people[beat.who]?.gender }, key, opt);

// ---------- 3. drawings ----------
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
  { role: 'user', content: `The topic: ${topic}\nHow it works: ${part(plot, 'HOW IT WORKS') || part(plot, 'ANSWER')}${part(plot, 'CATCH') && `\nWhat it does not do: ${part(plot, 'CATCH')}`}\n\nTHE LINES\n${all.map((l, i) => (l.draft ? `${chosen.has(i) ? '*' : ' '} ${i + 1}. ${l.do === 'tell' ? 'Storyteller' : Name(l.who)}: ${l.draft}` : '')).filter(Boolean).join('\n')}` },
];

// Which lines get pictures: the storyteller's. In a film without one, those that say what the thing is and does.
// One call, and a second only if the first brings nothing.
export async function pictures(topic, plot, play, key, { signal } = {}) {
  const all = lines(plot), told = all.some((l) => l.do === 'tell'), facts = `${part(plot, 'HOW IT WORKS')} ${part(plot, 'CATCH')}`, steps = Object.fromEntries(play.filter((b) => b.line >= 0).map((b) => [b.line, b.step]));
  const chosen = new Set(all.flatMap((l, i) => (l.draft && (told ? l.do === 'tell' : i > 1 && i < all.length - 1 && !/\?$/.test(l.draft) && (['name', 'match', 'catch'].includes(steps[i]) || termsIn(l.draft, facts).length > 1)) ? [i] : [])));
  if (!chosen.size) return [];
  const attempt = async () => {
    const [{ parts: names = {} } = {}, ...rest] = objects(await write(picturesPrompt(topic, plot, all, chosen), key, { max: 3000, temperature: 0.4, signal })).sort((a, b) => !!b.parts - !!a.parts);
    return rest.map((o) => ({ line: Number(o.n) - 1, draw: sketch(o.show || [], names, all[Number(o.n) - 1]?.draft || '') })).filter((o) => chosen.has(o.line) && o.draw.length);
  };
  const first = await attempt().catch(() => []);
  return first.length || signal?.aborted ? first : attempt().catch(() => []);
}

// The whole thing. plot: a story that is already written. on(event) hears about every piece of work as it is finished:
//   question, writing (often), story, screenplay, then a line for every spoken line, then pictures, then script.
// language: en, hi, ta or te. The story is thought out in English, and spoken in that language.
export async function tell({ topic, language = 'en', plot: written }, key, { on = () => {}, signal } = {}) {
  const made = new Set();
  const plot = written || await story(topic, key, { signal, made, on });
  const play = await screenplay(topic, plot, key, { signal, made });
  const drawing = pictures(topic, plot, play, key, { signal }).catch(() => []);
  const [head, ...beats] = play;
  on({ event: 'screenplay', title: head.title, place: head.place, cast: head.cast, open: head.open, billing: head.billing, set: head.set, beats: beats.map((b) => ({ do: b.do, acts: b.acts, who: b.who, mood: b.mood, shot: b.shot })) });
  const script = [];
  let told = Promise.resolve(); // lines are translated side by side, and handed on in order
  for await (const beat of dialogue(topic, play, key, { signal })) {
    const { does, draft, how, ...keep } = beat; // notes for the actors, not for the film
    const n = script.length - 1;
    script.push(keep);
    if (!keep.text) continue;
    const other = language !== 'en' && inTongue(keep, language, key, { signal }).catch(() => ''); // a line that fails stays in English
    told = told.then(async () => {
      const text = other && await other;
      if (text) { made.add('translate'); keep.en = keep.text; keep.text = text; }
      if (!signal?.aborted) on({ event: 'line', n, beat: keep });
    });
  }
  await told;
  // without pictures the film still plays, so a failure here is no reason to stop
  for (const { line, draw } of await drawing) { const b = script.find((x) => x.line === line && x.text); if (b) b.draw = draw; }
  for (const b of script) delete b.line;
  skies(script);
  Object.assign(script[0], { language, made: [...made] });
  on({ event: 'pictures', lines: script.flatMap((b, n) => (b.draw?.length ? [{ n: n - 1, draw: b.draw }] : [])) });
  on({ event: 'script', script });
  return { script, plot, play };
}
