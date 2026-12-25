import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { draw, POSES } from '../web/engine/rig.js';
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
