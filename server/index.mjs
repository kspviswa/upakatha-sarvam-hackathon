// Serves web/ and three small endpoints. Visitors can bring their own key in the
// x-sarvam-key header; it is used for that one request and never stored or logged.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { route, answer, speak, LANGUAGES } from './sarvam.mjs';
import { buildPrompt } from './prompt.mjs';
import { cast, ANGLES, teacherFor } from '../web/casts/mahabharata/cast.js';

const WEB = fileURLToPath(new URL('../web/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.json': 'application/json' };

const body = async (req) => {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 20_000) throw Object.assign(new Error('Too long'), { status: 413 }); }
  return JSON.parse(s || '{}');
};
const json = (res, code, o) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(o));
const pickKey = (req) => req.headers['x-sarvam-key'] || (process.env.ALLOW_SERVER_KEY === '1' ? process.env.SARVAM_API_KEY : '');

const api = {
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
    const who = cast.teachers[b.who] || cast.seekers[b.who];
    if (!who) return json(res, 400, { error: 'Unknown speaker' });
    const mp3 = await speak({ text: String(b.text || '').slice(0, 500), mood: b.mood, voice: who.voice, language: LANGUAGES[b.language] || 'en-IN' }, pickKey(req), opt);
    res.writeHead(200, { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' }).end(mp3);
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
    const file = path.join(WEB, path.normalize(url.pathname === '/' ? '/preview.html' : decodeURIComponent(url.pathname)));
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
  server.listen(port, () => console.log(`Upakatha on http://localhost:${port}`));
}
