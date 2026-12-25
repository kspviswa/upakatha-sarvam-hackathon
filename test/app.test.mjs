import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { draw, POSES } from '../web/engine/rig.js';
import { Reel } from '../web/engine/stage.js';
import { MOODS, poseFor } from '../web/engine/moods.js';
import { cast, ANGLES, teacherFor } from '../web/casts/mahabharata/cast.js';

const seen = [];
const fake = http.createServer(async (req, res) => {
  let b = ''; for await (const c of req) b += c;
  b = JSON.parse(b); seen.push({ url: req.url, key: req.headers['api-subscription-key'], b });
  if (req.headers['api-subscription-key'] === 'bad') return res.writeHead(403).end('nope');
  if (req.url === '/v2/systemone') return res.end(JSON.stringify({ answers: { angle: { type: 'choice', choice: 'breaks', probabilities: { breaks: 0.8 } } } }));
  if (req.url === '/text-to-speech') return res.end(JSON.stringify({ audios: [Buffer.from('mp3!').toString('base64')] }));
  const out = '{"mood":"sly","text":"I will ring you."}\nplain line\n{"mood":"HAPPY","text":"See?"}';
  for (let i = 0; i < out.length; i += 7) res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: out.slice(i, i + 7) } }] })}\n\n`);
  res.end('data: [DONE]\n\n');
});
await new Promise((r) => fake.listen(0, r));
process.env.SARVAM_BASE_URL = `http://localhost:${fake.address().port}`;
process.env.SARVAM_API_KEY = 'server-secret';
delete process.env.ALLOW_SERVER_KEY; delete process.env.SARVAM_TTS_MODEL;
const { server } = await import('../server/index.mjs');
await new Promise((r) => server.listen(0, r));
const post = (p, body, key = 'visitor') => fetch(`http://localhost:${server.address().port}/api/${p}`, { method: 'POST', headers: key ? { 'x-sarvam-key': key } : {}, body: JSON.stringify(body) });
test.after(() => { fake.close(); server.close(); });

test('every character draws every pose, the same way each time', () => {
  for (const look of Object.values(cast.looks)) for (const pose of Object.keys(POSES)) {
    const svg = draw(look, pose);
    assert.ok(!/NaN|undefined/.test(svg), `${look.id}/${pose}`);
    for (const c of ['m m0', 'm m3', 'eyes-shut']) assert.ok(svg.includes(c), `${look.id}/${pose} lacks ${c}`);
    assert.equal(svg, draw(look, pose));
  }
});
test('every character can turn both ways, and front is the default', () => {
  for (const look of Object.values(cast.looks)) for (const pose of Object.keys(POSES)) {
    const [left, front, right] = [-1, 0, 1].map((turn) => draw(look, pose, { turn }));
    assert.equal(front, draw(look, pose));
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
const SCRIPT = JSON.parse(readFileSync(new URL('../web/samples/half-told.json', import.meta.url), 'utf8'));
const reelOf = ([head, ...beats], seconds = 3) => {
  const reel = new Reel({ open: head.open });
  beats.forEach((b, i) => reel.push({ ...b, last: i === beats.length - 1 }, b.text ? seconds : 0));
  reel.finish();
  return reel;
};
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
test('lines never overlap, and the camera never cuts in the middle of one', () => {
  for (const seconds of [0.8, 3, 9]) {
    const reel = reelOf(SCRIPT, seconds);
    reel.cues.forEach((c, i) => i && assert.ok(c.t0 >= reel.cues[i - 1].t1));
    for (const s of reel.shots.slice(1)) assert.ok(!reel.cues.some((c) => s.t > c.t0 && s.t < c.t1));
    for (let t = 0; t < reel.length; t += 0.21) {
      const { cx, cy, w, h } = reel.at(t).view;
      assert.ok(cx - w / 2 > -0.01 && cx + w / 2 < 1000.01 && cy - h / 2 > -0.01 && cy + h / 2 < 620.01);
    }
  }
});
test('a messy script still plays: speaking off stage, no listener, a fourth person', () => {
  const reel = reelOf([{ open: ['a'] }, { do: 'say', who: 'b', text: 'x' }, { do: 'enter', who: 'c' }, { do: 'say', who: 'd', to: 'nobody', focus: 'odd', mood: 'odd', text: 'y' }, { do: 'exit', who: 'zed' }]);
  assert.equal(reel.order.length, 3);
  assert.ok(reel.order.includes('d') && reel.order.includes('b'));
});
test('every mood has a pose and every angle has a teacher', () => {
  for (const m of Object.keys(MOODS)) assert.ok(POSES[poseFor(m)]);
  assert.ok(POSES[poseFor('made up')]);
  for (const a of Object.keys(ANGLES)) assert.ok(cast.looks[teacherFor(a)]);
});
test('route picks the guru for the chosen angle', async () => {
  assert.equal((await (await post('route', { question: 'x' })).json()).teacher, 'shakuni');
});
test('ask streams lines, and survives a badly formatted one', async () => {
  const lines = (await (await post('ask', { teacher: 'shakuni', question: 'What is an OTP?', language: 'ta' })).text()).trim().split('\n').map(JSON.parse);
  assert.deepEqual(lines, [{ mood: 'sly', text: 'I will ring you.' }, { mood: 'explain', text: 'plain line' }, { mood: 'happy', text: 'See?' }]);
  assert.match(seen.at(-1).b.messages[0].content, /Shakuni[\s\S]*Tamil/);
});
test('speak returns audio in the right voice', async () => {
  const r = await post('speak', { who: 'drona', text: 'Hi', language: 'kn' });
  assert.equal(await r.text(), 'mp3!');
  assert.equal(seen.at(-1).b.speaker, cast.teachers.drona.voice);
  assert.equal(seen.at(-1).b.language_code, 'kn-IN');
  await post('speak', { who: 'balarama', text: 'Hi', mood: 'angry' });
  assert.equal(seen.at(-1).b.speaker, cast.others.balarama.voice);
  assert.ok(seen.at(-1).b.loudness > 1 && seen.at(-1).b.pace > 1);
});
test('the server key is never used for visitors, and errors pass through', async () => {
  assert.equal((await post('route', { question: 'x' }, '')).status, 401);
  assert.ok(seen.every((s) => s.key !== 'server-secret'));
  assert.equal((await post('route', { question: 'x' }, 'bad')).status, 403);
  assert.equal((await post('ask', { teacher: 'nobody' })).status, 400);
  assert.equal((await post('constructor', {})).status, 404);
});
test('files outside web/ are not served', async () => {
  const base = `http://localhost:${server.address().port}`;
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.notEqual((await fetch(`${base}/..%2f.env`)).status, 200);
  assert.notEqual((await fetch(`${base}/%2e%2e/server/index.mjs`)).status, 200);
});
