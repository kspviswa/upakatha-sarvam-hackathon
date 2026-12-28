// npm run demo -- "How does an LLM work?" : records the website as a visitor sees it, with its sound. A question is typed, the
// film is made for real with the key in .env, and then watched to the end. Nothing is staged: whatever comes is recorded.
// Saves in tmp/demo/: screen.webm, marks.json (when each part began), and the film itself (script.json and clips/).
// It uses a hidden Chrome with an empty profile, deleted afterwards. The key is only ever on screen as dots.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { server } from '../server/index.mjs';

const question = process.argv.slice(2).filter((a) => !a.startsWith('--')).join(' ') || 'How does an LLM work?', key = process.env.SARVAM_API_KEY, dir = process.env.DEMO_DIR || 'tmp/demo';
if (!key) throw new Error('This needs SARVAM_API_KEY in .env');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(`${dir}/clips`, { recursive: true });
const out = fs.createWriteStream(`${dir}/screen.webm`);
// the page hands over what it recorded, piece by piece
const taker = http.createServer(async (req, res) => {
  res.setHeader('access-control-allow-origin', '*'); res.setHeader('access-control-allow-headers', '*'); res.setHeader('access-control-allow-private-network', 'true');
  if (req.method === 'OPTIONS') return res.end();
  const parts = []; for await (const c of req) parts.push(c);
  const data = Buffer.concat(parts), name = decodeURIComponent(req.url.slice(1));
  if (name === 'screen') await new Promise((r) => out.write(data, r)); else if (/^(script\.json|clips\/\w+\.mp3)$/.test(name)) fs.writeFileSync(`${dir}/${name}`, data);
  return res.end('ok');
});
await Promise.all([server, taker].map((s) => new Promise((r) => s.listen(0, '127.0.0.1', r))));
const site = `http://127.0.0.1:${server.address().port}/`, take = `http://127.0.0.1:${taker.address().port}/`;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'upakatha-'));
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio', '--window-size=1600,900', '--force-device-scale-factor=1.2', '--hide-scrollbars', '--auto-accept-this-tab-capture', '--autoplay-policy=no-user-gesture-required', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
if (process.platform === 'darwin') spawn('caffeinate', ['-dimsu', '-w', String(process.pid)], { stdio: 'ignore' }).unref(); // a sleeping screen stops the drawing
const gone = new Promise((r) => { chrome.on('exit', r); }), marks = {};
process.once('SIGINT', () => { chrome.kill(); process.exit(130); });
let failed;
try {
  let port;
  for (let i = 0; i < 100 && !port; i++) { await wait(100); try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* still starting */ } }
  const page = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(page.webSocketDebuggerUrl), asked = new Map();
  let count = 0;
  await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); asked.get(m.id)?.(m); asked.delete(m.id); };
  const send = (method, params = {}) => new Promise((ok, no) => { asked.set(++count, (m) => (m.error ? no(new Error(m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: count, method, params })); });
  const run = async (expression) => { const { result, exceptionDetails: e } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (e) throw new Error(e.exception?.description || e.text); return result.value; };
  let drawn = -1, since = Date.now(); // if the browser stops drawing, the recording is of no use
  const until = async (what, seconds) => { for (let i = 0; i < seconds * 10; i++) { if (await run(what)) return; await wait(100); if (i % 20) continue; const n = await run('window.frames_ || 0'); if (n !== drawn) { drawn = n; since = Date.now(); } else if (n && Date.now() - since > 8000) throw new Error('The picture froze'); } throw new Error(`Waited too long for ${what}`); };
  // the hidden browser is muted, so the page's sound is taken where the page makes it
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const Real = window.AudioContext, join = AudioNode.prototype.connect, taps = new Map();
    window.tap = () => { const c = new Real(), out = c.createMediaStreamDestination(); window.mixer = { c, out }; const hush = c.createConstantSource(), none = c.createGain(); none.gain.value = 0; join.call(hush, none); join.call(none, out); hush.start(); /* without any sound at all, the recorder waits */ for (const t of taps.values()) join.call(c.createMediaStreamSource(t.stream), out); return out.stream.getAudioTracks()[0]; };
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to === this.context.destination && this.context instanceof Real) {
        if (!taps.has(this.context)) { const t = this.context.createMediaStreamDestination(); taps.set(this.context, t); if (window.mixer) join.call(mixer.c.createMediaStreamSource(t.stream), mixer.out); }
        join.call(this, taps.get(this.context));
      }
      return join.call(this, to, ...rest);
    };
  })()` });
  await send('Page.navigate', { url: site });
  await until('document.readyState === "complete" && !!document.querySelector(".library") && !document.querySelector(".library").hidden', 20);
  await run('document.fonts.ready.then(() => { window.frames_ = 1; const f = () => { frames_++; requestAnimationFrame(f); }; f(); return 1; })');
  // a pointer to follow, because the real one is not in the recording
  await run(`(() => { const p = document.createElement('div'); p.id = 'pointer'; p.innerHTML = '<svg width="34" height="40" viewBox="0 0 24 28"><path d="M3 2v20l5.4-5 3.6 8.4 4-1.8-3.6-8.2 7.6-.6z" fill="#fff" stroke="#2B1A10" stroke-width="2" stroke-linejoin="round"/></svg>'; p.popover = 'manual'; Object.assign(p.style, { position: 'fixed', inset: 'auto', left: '1100px', top: '640px', margin: 0, padding: 0, border: 0, background: 'none', overflow: 'visible', pointerEvents: 'none', transition: 'left .7s cubic-bezier(.4,0,.2,1), top .7s cubic-bezier(.4,0,.2,1), opacity .4s' }); document.body.append(p); p.showPopover(); })()`);
  // exactly 16 to 9, whatever the hidden window keeps for itself
  const { windowId, bounds } = await send('Browser.getWindowForTarget'), short = 900 - await run('innerHeight'), thin = 1600 - await run('innerWidth');
  await send('Browser.setWindowBounds', { windowId, bounds: { width: bounds.width + thin, height: bounds.height + short } });
  await wait(500);
  console.log('page', await run('innerWidth + " x " + innerHeight'));
  let at = Date.now();
  const mark = (name) => { marks[name] = +((Date.now() - at) / 1000).toFixed(2); console.log(name, marks[name]); };
  await run(`(async () => {
    const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30, width: 1920, height: 1080 }, audio: false, preferCurrentTab: true });
    s.addTrack(tap()); await mixer.c.resume();
    window.tape = new MediaRecorder(s, { mimeType: 'video/webm;codecs=vp9,opus', videoBitsPerSecond: 9e6, audioBitsPerSecond: 192e3 });
    window.saved = Promise.resolve(); window.sound = s.getAudioTracks().length;
    tape.ondataavailable = (e) => { saved = saved.then(() => fetch('${take}screen', { method: 'POST', body: e.data })); };
    tape.start(1000);
  })()`);
  at = Date.now(); mark('start');
  if (!(await run('sound'))) throw new Error('There is no sound in the recording');
  const click = async (css, then = 350) => {
    const [x, y] = await run(`(() => { const e = ${css.startsWith('(') ? css : `document.querySelector(${JSON.stringify(css)})`}, r = e.getBoundingClientRect(); return [r.x + Math.min(r.width * .5, 220), r.y + r.height * .55]; })()`);
    await run(`Object.assign(document.querySelector('#pointer').style, { left: '${x}px', top: '${y}px', opacity: 1 })`);
    await wait(850);
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    await wait(then);
  };
  const hide = () => run('document.querySelector("#pointer").style.opacity = 0');
  await wait(2200);
  await click('.doors .go', 1500);
  await click('#topic');
  for (const c of question) { await send('Input.insertText', { text: c }); await wait(45 + Math.random() * 60); }
  await wait(500);
  await click('#own-key');
  await send('Input.insertText', { text: key });
  await wait(700);
  mark('making');
  await click('#ask .go');
  await hide();
  for (const [name, css] of [['story', '.crew [data-id=question].done'], ['direction', '.crew [data-id=story].done'], ['drawings', '.crew [data-id=screenplay].done'], ['voices', '.crew [data-id=voices].done'], ['ready', '.done-note']]) { await until(`(() => { if (document.querySelector('.trouble')) throw new Error(document.querySelector('.trouble p').textContent); return !!document.querySelector('${css}'); })()`, 240); mark(name); }
  await wait(1200);
  await click('.done-note .go');
  await hide();
  mark('theatre');
  await until('document.querySelector("#show").className === "" && !document.querySelector("#making").innerHTML', 120);
  mark('film');
  await until('!!document.querySelector(".after")', 300);
  mark('end');
  await wait(3500);
  await run('new Promise((r) => { tape.onstop = () => setTimeout(() => saved.then(r), 50); tape.stop(); }).then(() => 1)');
  // the film itself, so that it can go into the library
  await run(`(async () => {
    const [{ mine }, { clipName }, { voiceOf }] = await Promise.all(['library.js', 'engine/stage.js', 'casts/mahabharata/cast.js'].map((m) => import('/' + m))), { script, sound } = await (await mine())[0].load();
    for (const b of script) if (b.text) { const d = await sound(b); if (d) await fetch('${take}clips/' + clipName(voiceOf(b.who || 'narrator'), b), { method: 'POST', body: d }); }
    await fetch('${take}script.json', { method: 'POST', body: '[\\n' + script.map((b) => JSON.stringify(b)).join(',\\n') + '\\n]\\n' });
  })()`);
  fs.writeFileSync(`${dir}/marks.json`, JSON.stringify(marks, null, 1));
} catch (e) { failed = e; } finally {
  chrome.kill(); await gone;
  await new Promise((r) => { out.end(r); });
  for (const s of [server, taker]) { s.close(); s.closeAllConnections(); }
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
if (failed) { console.error('FAILED', failed.message); process.exit(1); }
console.log(`Saved in ${dir}/`);
process.exit(0);
