// npm run videos : makes the MP4 of every film in the library that has none, and saves it in videos/,
// which stays out of the repo. The site links to them in a GitHub release named films:
//   gh release create films videos/*.mp4 --title "The films"      the first time
//   gh release upload films videos/*.mp4 --clobber                after that
// npm run videos -- docker pki-ta : makes these again.
// With ffmpeg installed they come out at half the size.
// It opens the site in Chrome, and uses the same code that makes a visitor's own video. CHROME=path if it isn't found.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';

const dir = 'web/samples', PORT = 5199, DEBUG = 9333, chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const index = () => JSON.parse(fs.readFileSync(`${dir}/index.json`, 'utf8')), file = (id) => `videos/upakatha-${id}.mp4`, names = process.argv.slice(2);
const todo = index().map((f) => f.id).filter((id) => (names.length ? names.includes(id) : !fs.existsSync(file(id))));
fs.mkdirSync('videos', { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'upakatha-'));
const site = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, PORT, HOST: '127.0.0.1' }, stdio: 'ignore' });
const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', 'about:blank'], { stdio: 'ignore' });

async function tab(url) {
  let target;
  for (let i = 0; i < 100 && !target; i++) {
    try { await fetch(url); target = await (await fetch(`http://127.0.0.1:${DEBUG}/json/new?${url}`, { method: 'PUT' })).json(); } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  if (!target) throw new Error('Chrome or the site did not start');
  const ws = new WebSocket(target.webSocketDebuggerUrl), asked = new Map();
  let count = 0;
  await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); asked.get(m.id)?.(m); asked.delete(m.id); };
  return (expression) => new Promise((ok, no) => {
    const n = ++count;
    asked.set(n, ({ result, error }) => (error || result.exceptionDetails ? no(new Error(error?.message || result.exceptionDetails.exception?.description)) : ok(result.result.value)));
    ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
  });
}

// One at a time: ffmpeg keeps the whole computer busy by itself.
let line = Promise.resolve();
const squeeze = (id) => (line = line.then(async () => {
  const small = path.join(profile, `${id}.mp4`);
  try {
    await promisify(execFile)('ffmpeg', ['-v', 'error', '-y', '-i', file(id), '-c:v', 'libx264', '-preset', 'medium', '-tune', 'animation', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', small]);
    fs.copyFileSync(small, file(id));
  } catch (e) { console.log(`${id}: left as it was (${e.code === 'ENOENT' ? 'no ffmpeg' : e.message.split('\n')[0]})`); }
}));

let failed = 0;
try {
  await Promise.all([0, 1, 2].map(async () => {
    if (!todo.length) return;
    const run = await tab(`http://127.0.0.1:${PORT}/`);
    await new Promise((r) => setTimeout(r, 1500));
    for (let id; (id = todo.shift());) {
      const start = Date.now();
      try {
        const size = await run(`(async () => {
          const [{ Film }, { looks }, { saved, starsOf }, { video }] = await Promise.all(['engine/film.js', 'casts/mahabharata/looks.js', 'library.js', 'video.js'].map((m) => import('/' + m)));
          const { script, sound } = await saved('${id}'), film = new Film(document.createElement('div'), { script, looks, sound });
          await film.ready;
          const silent = film.reel.cues.filter((c) => c.text && !c.buffer).length;
          if (silent) throw new Error(silent + ' lines have no voice');
          window.made = new Uint8Array(await (await video(film, { stars: starsOf(script[0]) })).arrayBuffer());
          return made.length;
        })()`);
        const parts = [], step = 3e6;
        for (let at = 0; at < size; at += step) parts.push(Buffer.from(await run(`(() => { let s = ''; const u = made.subarray(${at}, ${at + step}); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); })()`), 'base64'));
        fs.writeFileSync(file(id), Buffer.concat(parts));
        await squeeze(id);
        const mb = fs.statSync(file(id)).size / 2 ** 20;
        console.log(`${id}: ${mb.toFixed(1)} MiB, made in ${Math.round((Date.now() - start) / 1000)} s`);
      } catch (e) { failed++; console.log(`FAIL  ${id}: ${e.message}`); }
    }
  }));
} finally { site.kill(); browser.kill(); }
await new Promise((r) => { if (browser.exitCode !== null || browser.signalCode) r(); else browser.on('exit', r); });
fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
process.exit(failed ? 1 : 0);
