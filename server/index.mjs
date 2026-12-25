// Serves web/ and a few small endpoints. Visitors bring their own key in the x-sarvam-key
// header; it is used for that one request and never stored or logged. The server has no key of its own.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { route, answer, speak, voiceKind, LANGUAGES } from './sarvam.mjs';
import { buildPrompt } from './prompt.mjs';
import { tell } from './story.mjs';
import { cast, ANGLES, teacherFor, voiceOf } from '../web/casts/mahabharata/cast.js';

const WEB = fileURLToPath(new URL('../web/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.json': 'application/json' };

const body = async (req) => {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 20_000) throw Object.assign(new Error('Too long'), { status: 413 }); }
  return JSON.parse(s || '{}');
};
const json = (res, code, o) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(o));
const pickKey = (req) => req.headers['x-sarvam-key'] || '';

const api = {
  // Which voice model will be asked first?
  async ready(req, res) { json(res, 200, { voice: voiceKind() }); },
  // Writes a film. Streams one JSON object per line, for every piece of work as it is finished.
  async film(req, res, b, opt) {
    const key = pickKey(req), topic = String(b.topic || '').trim().slice(0, 200);
    if (!topic) return json(res, 400, { error: 'No topic was given' });
    if (!key) return json(res, 401, { error: 'A Sarvam API key is needed' });
    res.writeHead(200, { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' });
    const on = (event) => res.write(JSON.stringify(event) + '\n');
    on({ event: 'start', topic });
    try { await tell({ topic, about: String(b.about || '').slice(0, 200), language: LANGUAGES[b.language] ? b.language : 'en' }, key, { on, ...opt }); }
    catch (e) { if (!opt.signal.aborted) { console.error(e.message); on({ event: 'error', status: e.status || 500, message: e.message }); } }
    res.end();
  },
  // Which guru should answer first?
  async route(req, res, b, opt) {
    const r = await route(b.question, ANGLES, pickKey(req), opt);
    json(res, 200, { ...r, teacher: teacherFor(r.angle) });
  },
  // Streams one JSON object per line: { mood, text }
  async ask(req, res, b, opt) {
    if (!cast.teachers[b.teacher]) return json(res, 400, { error: 'Unknown teacher' });
    const messages = buildPrompt({
      cast, teacher: b.teacher, seeker: cast.seekers[b.seeker] ? b.seeker : 'abhimanyu',
      question: String(b.question || '').slice(0, 500), about: String(b.about || '').slice(0, 200),
      history: Array.isArray(b.history) ? b.history : [], language: LANGUAGES[b.language] || 'en-IN',
    });
    for await (const line of answer(messages, pickKey(req), opt)) {
      if (!res.headersSent) res.writeHead(200, { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' });
      res.write(JSON.stringify(line) + '\n');
    }
    if (!res.headersSent) return json(res, 502, { error: 'The model returned nothing usable' });
    res.end();
  },
  async speak(req, res, b, opt) {
    const voice = voiceOf(String(b.who));
    if (!voice) return json(res, 400, { error: 'Unknown speaker' });
    const { audio, by } = await speak({ text: String(b.text || '').slice(0, 500), mood: b.mood, voice, language: LANGUAGES[b.language] || 'en-IN' }, pickKey(req), opt);
    res.writeHead(200, { 'content-type': 'audio/mpeg', 'cache-control': 'no-store', 'x-voice': by }).end(audio);
  },
};

export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const gone = new AbortController();
  res.on('close', () => { if (!res.writableEnded) gone.abort(); }); // a new guru cut in
  try {
    const name = url.pathname.match(/^\/api\/(\w+)$/)?.[1];
    if (name) {
      if (req.method !== 'POST' || !Object.hasOwn(api, name)) return json(res, 404, { error: 'Not found' });
      return await api[name](req, res, await body(req), { signal: gone.signal });
    }
    const file = path.join(WEB, path.normalize(url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
    if (!file.startsWith(WEB)) return json(res, 403, { error: 'Forbidden' });
    const data = await fs.readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(data);
  } catch (e) {
    if (gone.signal.aborted) return;
    const code = ['ENOENT', 'EISDIR'].includes(e.code) ? 404 : e.status || (e instanceof SyntaxError ? 400 : 500);
    if (code >= 500) console.error(e.message);
    if (res.headersSent) res.end(); else json(res, code, { error: code === 404 ? 'Not found' : e.message });
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 5173;
  server.listen(port, process.env.HOST, () => console.log(`Upakatha on http://localhost:${port}`));
}
