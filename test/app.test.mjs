import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import { draw, POSES } from '../web/engine/rig.js';
import { Reel } from '../web/engine/stage.js';
import { above } from '../web/engine/film.js';
import { repair } from '../web/engine/script.js';
import { PROPS, ACTS, actsIn } from '../web/engine/props.js';
import { MOODS, poseFor } from '../web/engine/moods.js';
import { cast, ANGLES, teacherFor } from '../web/casts/mahabharata/cast.js';

const seen = [];
const fake = http.createServer(async (req, res) => {
  let b = ''; for await (const c of req) b += c;
  b = JSON.parse(b); seen.push({ url: req.url, key: req.headers['api-subscription-key'], b });
  if (req.headers['api-subscription-key'] === 'bad') return res.writeHead(403).end('nope');
  if (req.url === '/v2/systemone') return res.end(JSON.stringify({ answers: { angle: { type: 'choice', choice: 'breaks', probabilities: { breaks: 0.8 } } } }));
  if (req.url === '/text-to-speech' && b.model === 'newest' && req.headers['api-subscription-key'] !== 'invited') return res.writeHead(422).end('no access');
  if (req.url === '/text-to-speech') return res.end(JSON.stringify({ audios: [Buffer.from('mp3!').toString('base64')] }));
  const out = '{"mood":"sly","text":"I will ring you."}\nplain line\n{"mood":"HAPPY","text":"See?"}';
  for (let i = 0; i < out.length; i += 7) res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: out.slice(i, i + 7) } }] })}\n\n`);
  res.end('data: [DONE]\n\n');
});
await new Promise((r) => fake.listen(0, r));
const { setup, MODELS, route, answer, speak } = await import('../web/sarvam.js');
const { buildPrompt } = await import('../web/prompt.js');
const { server } = await import('../server/index.mjs');
setup.base = `http://localhost:${fake.address().port}`;
await new Promise((r) => server.listen(0, r));
test.after(() => { fake.close(); server.close(); });

// the same picture, whatever its clip shapes are called on the page
const same = (svg) => svg.replace(/u\w+_\d+/g, 'u');

test('every character draws every pose, the same way each time', () => {
  for (const look of Object.values(cast.looks)) for (const pose of Object.keys(POSES)) {
    const svg = draw(look, pose);
    assert.ok(!/NaN|undefined/.test(svg), `${look.id}/${pose}`);
    for (const c of ['m m0', 'm m3', 'eyes-shut']) assert.ok(svg.includes(c), `${look.id}/${pose} lacks ${c}`);
    assert.equal(same(svg), same(draw(look, pose)));
  }
});
test('every character can turn both ways, and front is the default', () => {
  for (const look of Object.values(cast.looks)) for (const pose of Object.keys(POSES)) {
    const [left, front, right] = [-1, 0, 1].map((turn) => draw(look, pose, { turn }));
    assert.equal(same(front), same(draw(look, pose)));
    assert.equal(new Set([left, front, right]).size, 3, `${look.id}/${pose}`);
    for (const svg of [left, right]) {
      assert.ok(!/NaN|undefined/.test(svg), `${look.id}/${pose}`);
      for (const c of ['m m0', 'm m3', 'eyes-shut']) assert.ok(svg.includes(c));
      // clip ids must not clash with the front view on the same page
      for (const [, id] of svg.matchAll(/<clipPath id="([^"]+)"/g)) assert.ok(!front.includes(`"${id}"`));
    }
  }
});
test('strong feelings each have their own face', () => {
  const faces = ['neutral', 'curious', 'happy', 'angry', 'warning', 'sad', 'fear'].map(poseFor);
  assert.equal(new Set(faces).size, faces.length);
});
const NAMES = Object.keys(cast.looks);
const reelOf = ([head, ...beats], seconds = 3) => {
  const reel = new Reel({ open: head.open });
  const lastLine = beats.findLast((b) => b.text);
  beats.forEach((b) => reel.push({ ...b, last: b === lastLine }, b.text ? seconds : 0));
  reel.finish();
  return reel;
};
const say = (who, to, more = {}) => ({ do: 'say', who, to, mood: 'neutral', shot: 'two', text: `${who} speaks to ${to}.`, ...more });
// Every kind of beat and shot, with people coming and going.
const SCRIPT = repair([{ title: 'T', place: 'garden', open: ['subhadra'] },
  { do: 'narrate', text: 'Once.' }, { do: 'enter', who: 'drona', mood: 'happy' },
  say('subhadra', 'drona'), say('drona', 'subhadra', { shot: 'close', mood: 'sad' }), { do: 'react', who: 'subhadra', mood: 'angry' },
  say('subhadra', 'drona', { mood: 'angry' }), { do: 'enter', who: 'abhimanyu', mood: 'fear' },
  say('abhimanyu', 'subhadra', { shot: 'wide' }), say('subhadra', 'abhimanyu', { shot: 'close' }), say('drona', 'abhimanyu', { step: 'name' }),
  { do: 'exit', who: 'subhadra', mood: 'sad' }, say('abhimanyu', 'drona', { shot: 'close' }), say('drona', 'abhimanyu')], NAMES);

test('in the film, people face each other and never the viewer', () => {
  const reel = reelOf(SCRIPT);
  for (const c of reel.cues.filter((q) => q.who)) {
    const { people } = reel.at((c.t0 + c.t1) / 2), me = people.find((a) => a.id === c.who);
    assert.ok(me, `${c.who} speaks while off stage`);
    for (const a of people) {
      assert.notEqual(a.turn, 0);
      if (a !== me) assert.equal(a.turn, Math.sign(me.x - a.x), `${a.id} should look at ${c.who}`);
    }
  }
});
test('whoever speaks is in the picture for the whole line, standing still', () => {
  for (const seconds of [0.8, 3, 9]) for (const still of [false, true]) {
    const reel = reelOf(SCRIPT, seconds);
    for (const c of reel.cues.filter((q) => q.who)) for (let t = c.t0; t < c.t1; t += 0.1) {
      const { people, view } = reel.at(t, still), me = people.find((a) => a.id === c.who);
      assert.ok(!me.walking, `${c.who} speaks while still walking in`);
      assert.ok(Math.abs(me.x - view.cx) < view.w / 2 - 50, `${c.who} is out of the picture at ${t.toFixed(1)}`);
    }
  }
});
test('we watch people walk in and out, and nobody talks over it', () => {
  const reel = reelOf(SCRIPT);
  for (const [id, { moves }] of Object.entries(reel.actors)) for (const m of moves) {
    if (m.a > 0 && m.a < 1000 && m.b > 0 && m.b < 1000) continue;
    assert.ok(!reel.cues.some((c) => c.t0 < m.t1 && c.t1 > m.t0), `${id} comes or goes during a line`);
    const t = m.a < 0 || m.a > 1000 ? m.t1 - 0.1 : m.t0 + 0.2, { view, people } = reel.at(t), me = people.find((a) => a.id === id);
    assert.ok(Math.abs(me.x - view.cx) < view.w / 2, `the camera misses ${id}`);
  }
});
test('lines never overlap, and the camera never cuts in the middle of one', () => {
  for (const seconds of [0.8, 3, 9]) {
    const reel = reelOf(SCRIPT, seconds), cuts = reel.camera.shots.filter((s) => s.cut);
    reel.cues.forEach((c, i) => i && assert.ok(c.t0 >= reel.cues[i - 1].t1));
    for (const s of cuts) assert.ok(!reel.cues.some((c) => s.t > c.t0 && s.t < c.t1));
    cuts.forEach((s, i) => i && assert.ok(s.t - cuts[i - 1].t > 1, 'two cuts too close together'));
    for (let t = 0; t < reel.length; t += 0.21) {
      const { cx, cy, w, h } = reel.at(t).view;
      assert.ok(cx - w / 2 > -0.01 && cx + w / 2 < 1000.01 && cy - h / 2 > -0.01 && cy + h / 2 < 620.01);
    }
  }
});
test('the camera moves like a hand: no jumps between cuts, and the same way every time', () => {
  const [a, b] = [reelOf(SCRIPT), reelOf(SCRIPT)], cuts = a.camera.shots.filter((s) => s.cut).map((s) => s.t);
  b.at(b.length); // looking ahead must not change anything
  let was = a.at(0).view, speed = 0;
  for (let t = 1 / 30; t < a.length; t += 1 / 30) {
    const now = a.at(t).view, step = Math.hypot(now.cx - was.cx, now.cy - was.cy, now.w - was.w);
    assert.deepEqual(now, b.at(t).view);
    if (!cuts.some((c) => Math.abs(c - t) < 0.08)) assert.ok(step < 40 && Math.abs(step - speed) < 14, `a jolt at ${t.toFixed(2)}: ${step.toFixed(1)} after ${speed.toFixed(1)}`);
    was = now; speed = step;
  }
});
test('a badly written screenplay is put right before it is filmed', () => {
  const [head, ...beats] = repair([{ open: ['Krishna', 'Nobody', 'drona'] },
    { do: 'say', who: 'Subhadra', to: 'abhimanyu', mood: 'hurry', shot: 'odd', text: 'a' }, // neither is here yet
    { do: 'enter', who: 'abhimanyu', mood: 'happy' }, { do: 'narrate', text: 'late' }, { do: 'say', who: 'guard', text: 'b' },
    { do: 'enter', who: 'subhadra' }, { do: 'exit', who: 'drona' }, say('drona', 'krishna', { shot: 'idea' }), say('krishna', 'drona', { step: 'name' })], NAMES);
  assert.deepEqual(head.open, ['krishna', 'drona']);
  assert.deepEqual(beats.map((b) => `${b.do} ${b.who}`), ['enter subhadra', 'enter abhimanyu', 'say subhadra', 'say drona', 'say krishna']);
  assert.deepEqual(beats.filter((b) => b.do === 'say').map((b) => `${b.mood} ${b.shot}`), ['neutral two', 'neutral two', 'neutral idea']);
  assert.deepEqual(repair([{}], NAMES), [{ open: [], cast: [] }]);
  const reel = reelOf([{ open: ['drona'] }, ...['krishna', 'arjuna', 'bhishma', 'shakuni'].map((w) => say(w, 'drona'))]);
  assert.equal(reel.order.length, 4);
});
test('every mood has a pose and every angle has a teacher', () => {
  for (const m of Object.keys(MOODS)) assert.ok(POSES[poseFor(m)]);
  assert.ok(POSES[poseFor('made up')]);
  for (const a of Object.keys(ANGLES)) assert.ok(cast.looks[teacherFor(a)]);
});
test('route picks the teacher for the chosen angle', async () => {
  assert.equal(teacherFor((await route('x', ANGLES, 'visitor')).angle), 'shakuni');
});
test('answers arrive line by line, and survive a badly formatted one', async () => {
  const lines = await Array.fromAsync(answer(buildPrompt({ cast, teacher: 'shakuni', seeker: 'abhimanyu', question: 'What is an OTP?', language: 'ta-IN' }), 'visitor'));
  assert.deepEqual(lines, [{ mood: 'sly', text: 'I will ring you.' }, { mood: 'explain', text: 'plain line' }, { mood: 'happy', text: 'See?' }]);
  assert.match(seen.at(-1).b.messages[0].content, /Shakuni[\s\S]*Tamil/);
});
test('speak returns audio, and falls back to Flash without access to a newer model', async () => {
  const say = (o, key = 'visitor') => speak({ text: 'Hi', voice: cast.teachers.drona.voice, language: 'te-IN', ...o }, key);
  const loud = await say({ mood: 'angry' });
  assert.equal(new TextDecoder().decode(loud.audio), 'mp3!');
  assert.equal(loud.by, 'flash');
  assert.deepEqual([seen.at(-1).b.speaker, seen.at(-1).b.language_code], [cast.teachers.drona.voice, 'te-IN']);
  assert.ok(seen.at(-1).b.loudness > 1 && seen.at(-1).b.pace > 1);
  const usual = MODELS.voice;
  MODELS.voice = 'newest';
  assert.equal((await say({})).by, 'flash');
  assert.equal((await say({}, 'invited')).by, 'latest');
  MODELS.voice = usual;
});
test('only the key that was given is used, and errors pass through', async () => {
  await assert.rejects(route('x', ANGLES, ''), { status: 401 });
  await assert.rejects(route('x', ANGLES, 'bad'), { status: 403 });
});
test('what the browser loads needs no server', () => {
  for (const f of ['main', 'story', 'sarvam', 'prompt', 'library', 'making', 'video']) assert.doesNotMatch(fs.readFileSync(new URL(`../web/${f}.js`, import.meta.url), 'utf8'), /\bprocess\.|\bBuffer\.|node:|['"`]\/api\//, f);
});
test('files outside web/ are not served', async () => {
  const base = `http://localhost:${server.address().port}`;
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.notEqual((await fetch(`${base}/..%2f.env`)).status, 200);
  assert.notEqual((await fetch(`${base}/%2e%2e/server/index.mjs`)).status, 200);
});

test('the sky belongs to the storyteller, and the story stays on the ground', () => {
  const beats = repair([{ title: 'T', place: 'hall', open: ['arjuna', 'drona'] }, say('arjuna', 'drona', { draw: [1] }), { do: 'tell', who: 'krishna', text: 'One.' }, say('drona', 'arjuna'), { do: 'tell', who: 'krishna', text: 'Two.' }], NAMES);
  for (const b of beats.slice(1)) assert.equal(!!b.sky, b.do === 'tell');
});
test('two people in the clouds look out on either side, facing each other, with their chins level', () => {
  const reel = reelOf([{ open: ['abhimanyu', 'bhishma'] }, say('abhimanyu', 'bhishma', { sky: true }), say('bhishma', 'abhimanyu', { sky: true }), say('abhimanyu', 'bhishma', { sky: true })]);
  for (const c of reel.cues) {
    const seats = above(reel, (c.t0 + c.t1) / 2);
    assert.deepEqual(seats.map((s) => [s.id, s.turn]), [['abhimanyu', 1], ['bhishma', -1]]);
    assert.ok(seats[0].x < 500 && seats[1].x > 500 && seats[0].chin === seats[1].chin);
  }
});

test('objects do only what they can, a chest opens first, and what is finished with makes room', () => {
  const beats = repair([{ title: 'T', place: 'kitchen', open: ['arjuna', 'drona'], set: [{ id: 'pot', kind: 'pot' }, { id: 'fire', kind: 'fire' }, { id: 'grain', kind: 'grain' }] },
    say('arjuna', 'drona'), { do: 'prop', acts: [{ id: 'scroll', kind: 'scroll', act: 'appear' }, { id: 'car', kind: 'car', act: 'appear' }] },
    { do: 'prop', acts: [{ id: 'fire2', kind: 'fire', act: 'appear' }, { id: 'pot2', kind: 'pot', act: 'appear', on: 'fire2' }, { id: 'pot2', act: 'break' }] },
    { do: 'prop', acts: [{ id: 'chest', kind: 'chest', act: 'appear' }, ...['pot', 'fire', 'grain'].map((id) => ({ id, act: 'disappear', into: 'chest' })), { id: 'chest', act: 'close' }, { id: 'chest', act: 'glow' }] }, { do: 'prop', acts: [{ id: 'nothing', act: 'break' }] }, say('drona', 'arjuna')], NAMES);
  const rows = beats.filter((b) => b.do === 'prop').map((b) => b.acts.map((a) => `${a.act} ${a.id}`).join(', '));
  assert.deepEqual(rows, ['appear scroll', 'disappear scroll, appear fire2, appear pot2, break pot2', 'disappear fire2, appear chest, open chest, disappear pot, disappear fire, disappear grain, close chest, glow chest']);
  const reel = new Reel({ open: beats[0].open, set: beats[0].set });
  for (const b of beats.slice(1)) reel.push(b, 1);
  reel.finish();
  assert.deepEqual(reel.props.at(0).map((i) => i.kind).sort(), ['fire', 'grain', 'pot']);
  assert.deepEqual(reel.props.at(reel.end).map((i) => i.kind), ['chest']);
  for (let t = 0; t < reel.end; t += 0.1) for (const i of reel.props.at(t)) assert.ok(Number.isFinite(i.x + i.y + i.s) && i.y > 250);
});

test('every file of the site can be read', async () => {
  for (const f of ['story.js', 'score.js', 'models.js', 'engine/props.js', 'engine/film.js', 'engine/paint.js']) await import(`../web/${f}`);
});

test('any script with objects plays: 300 random ones, in every place, with one to four people', () => {
  let n = 7;
  const r = (k) => (n = (n * 48271) % 2147483647) % k, kinds = [...Object.keys(PROPS), 'car'];
  for (let i = 0; i < 300; i++) {
    const who = [...NAMES].sort(() => r(3) - 1).slice(0, 1 + r(4)), thing = () => { const kind = kinds[r(kinds.length)]; return { id: kind + (r(2) ? '2' : ''), kind, act: ACTS[r(ACTS.length)], on: r(3) ? undefined : 'fire', into: r(2) ? 'chest' : undefined }; };
    const beats = Array.from({ length: 14 }, () => (r(2) ? { do: 'prop', acts: Array.from({ length: r(5) }, thing) } : r(5) ? say(who[r(who.length)], who[r(who.length)]) : { do: 'tell', who: 'krishna', text: 'One.' }));
    const [head, ...rest] = repair([{ title: 'T', place: ['hall', 'garden', 'kitchen', 'camp', 'river'][i % 5], open: who.slice(0, 2), set: [thing(), thing()] }, say(who[0]), ...beats], NAMES);
    const reel = new Reel({ open: head.open, set: head.set, bench: true });
    for (const b of rest) reel.push(b, 1);
    reel.finish();
    for (let t = 0; t < reel.length; t += 0.25) {
      const { props, view } = reel.at(t);
      assert.ok(Number.isFinite(view.cx + view.cy + view.w));
      for (const p of props) assert.ok(PROPS[p.kind] && Number.isFinite(p.x + p.y + p.s + p.turn));
      const still = reel.props.items.filter((o) => o.t0 <= t && o.t1 > t && !o.under);
      assert.equal(new Set(still.map((o) => o.x)).size, still.length, 'two objects in one spot');
    }
  }
});

test('what the writer says an object does is understood, or left to the director', () => {
  assert.deepEqual(actsIn('scroll2 goes into chest2'), [{ id: 'scroll2', kind: 'scroll', act: 'disappear', into: 'chest2' }]);
  assert.deepEqual(actsIn('the pot and the grain appear').map((a) => a.id), ['pot', 'grain']);
  assert.equal(actsIn('everybody looks at the pot'), null);
});

test('no line and no object of a story is lost, and the storyteller waits for the scene', async () => {
  const { direct } = await import('../web/story.js');
  const plot = `TITLE: The Small Chest\nANSWER: x\nPLACE: the palace hall\nOPENING: A boy packs.\n\nLINES:\nStoryteller: Too early.\n[scroll appears]\nAbhimanyu to Drona: It will not fit.\n[scroll2 appears]\n[chest2 appears]\n[scroll2 goes into chest2]\nDrona to Abhimanyu: "Now it does."\nStoryteller: The chest is the phone.`;
  const play = direct(plot, []), acts = play.filter((b) => b.do === 'prop').flatMap((b) => b.acts.map((a) => `${a.id} ${a.act}`));
  assert.deepEqual(play.filter((b) => b.draft && b.do !== 'narrate').map((b) => b.draft), ['It will not fit.', 'Now it does.', 'The chest is the phone.']);
  assert.deepEqual(play[0].set.map((o) => o.id), ['scroll']);
  for (const a of ['scroll2 appear', 'chest2 appear', 'scroll2 disappear']) assert.ok(acts.includes(a), `${a} is missing from: ${acts}`);
});

test('every film in the library has its script, all its voices, and nothing left over', async () => {
  const { clipName } = await import('../web/engine/stage.js'), { voiceOf } = await import('../web/casts/mahabharata/cast.js'), dir = new URL('../web/samples/', import.meta.url);
  const films = JSON.parse(fs.readFileSync(new URL('index.json', dir), 'utf8'));
  assert.equal(films.length, 10);
  for (const { id } of films) {
    const clips = JSON.parse(fs.readFileSync(new URL(`${id}.json`, dir), 'utf8')).filter((b) => b.text).map((b) => clipName(voiceOf(b.who || 'narrator'), b));
    assert.deepEqual(fs.readdirSync(new URL(`${id}/`, dir)).sort(), [...new Set(clips)].sort(), id);
  }
});
