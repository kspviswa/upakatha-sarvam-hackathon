// video.js: turns a film into an MP4 file, entirely in the browser. The pictures come from
// paint.js, the browser's own encoder squeezes them, and the file is put together here.
import { Painter } from './engine/paint.js';
import { audio } from './engine/player.js';
import { Band, BEAT } from './score.js';
import { LAST, PAIRS } from './titles.js';
import { credits, MARK } from './models.js';

const FPS = 30, SIZE = [1280, 794];

// ---------- the MP4 file ----------
const bytes = (...parts) => {
  const list = parts.flat(Infinity).map((p) => (typeof p === 'number' ? [p] : typeof p === 'string' ? [...p].map((ch) => ch.charCodeAt(0)) : p));
  const out = new Uint8Array(list.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of list) { out.set(p, at); at += p.length; }
  return out;
};
const u16 = (n) => Uint8Array.of(n >> 8, n), u32 = (n) => Uint8Array.of(n >>> 24, n >>> 16, n >>> 8, n);
const u32s = (list) => { const v = new DataView(new ArrayBuffer(list.length * 4)); list.forEach((n, i) => v.setUint32(i * 4, n)); return new Uint8Array(v.buffer); };
const box = (type, ...parts) => { const b = bytes(...parts); return bytes(u32(b.length + 8), type, b); };
const zeros = (n) => new Uint8Array(n);
const MATRIX = u32s([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000]);

function track({ id, kind, scale, samples, entry, size = [0, 0], length }, offsets) {
  const runs = []; // samples that last equally long, together
  for (const s of samples) if (runs.at(-1)?.[1] === s.lasts) runs.at(-1)[0]++; else runs.push([1, s.lasts]);
  const total = samples.reduce((n, s) => n + s.lasts, 0), groups = [];
  offsets.forEach(({ count }, i) => { if (groups.at(-1)?.[1] !== count) groups.push([i + 1, count, 1]); });
  const keys = samples.flatMap((s, i) => (s.key ? [i + 1] : [])), video = kind === 'vide';
  return box('trak',
    box('tkhd', u32(3), zeros(8), u32(id), zeros(4), u32(Math.round((total / scale) * 1000)), zeros(8), zeros(4), u16(video ? 0 : 0x100), zeros(2), MATRIX, u32(size[0] * 65536), u32(size[1] * 65536)),
    box('mdia',
      box('mdhd', zeros(12), u32(scale), u32(total), u16(0x55c4), zeros(2)),
      box('hdlr', zeros(8), kind, zeros(12), video ? 'Picture\0' : 'Sound\0'),
      box('minf',
        video ? box('vmhd', u32(1), zeros(8)) : box('smhd', zeros(8)),
        box('dinf', box('dref', zeros(4), u32(1), box('url ', u32(1)))),
        box('stbl',
          box('stsd', zeros(4), u32(1), entry),
          box('stts', zeros(4), u32(runs.length), u32s(runs.flat())),
          video ? box('stss', zeros(4), u32(keys.length), u32s(keys)) : [],
          box('stsc', zeros(4), u32(groups.length), u32s(groups.flat())),
          box('stsz', zeros(8), u32(samples.length), u32s(samples.map((s) => s.data.length))),
          box('stco', zeros(4), u32(offsets.length), u32s(offsets.map((o) => o.at)))))));
}

const picture = ([w, h], avcC) => box('avc1', zeros(6), u16(1), zeros(16), u16(w), u16(h), u32(0x480000), u32(0x480000), zeros(4), u16(1), zeros(32), u16(24), u16(0xffff), box('avcC', avcC));
const sound = (type, rate, extra) => box(type, zeros(6), u16(1), zeros(8), u16(2), u16(16), zeros(4), u32(rate * 65536), extra);
const part = (tag, ...body) => { const b = bytes(...body); return bytes(tag, 0x80, 0x80, 0x80, b.length, b); };
const esds = (config) => box('esds', zeros(4), part(3, u16(2), 0, part(4, 0x40, 0x15, zeros(3), u32(160000), u32(160000), part(5, config)), part(6, 2)));
const dOps = (rate) => box('dOps', 0, 2, u16(312), u32(rate), u16(0), 0);

// tracks: [{ kind, scale, samples: [{ data, lasts, key }], entry, size }]. Sound and picture take turns, half a second each.
function mp4(tracks) {
  const plan = [], next = tracks.map(() => ({ i: 0, t: 0 }));
  while (next.some((n, k) => n.i < tracks[k].samples.length)) {
    const k = next.reduce((a, n, j) => (n.i < tracks[j].samples.length && (a < 0 || n.t < next[a].t) ? j : a), -1), n = next[k], from = n.i, until = n.t + 0.5;
    while (n.i < tracks[k].samples.length && n.t < until) n.t += tracks[k].samples[n.i++].lasts / tracks[k].scale;
    plan.push({ k, from, count: n.i - from });
  }
  const top = box('ftyp', 'isom', u32(512), 'isomiso2avc1mp41');
  const head = (start) => {
    let at = start;
    const offsets = tracks.map(() => []);
    for (const p of plan) { offsets[p.k].push({ at, count: p.count }); for (let i = p.from; i < p.from + p.count; i++) at += tracks[p.k].samples[i].data.length; }
    const seconds = Math.max(...tracks.map((t) => t.samples.reduce((n, s) => n + s.lasts, 0) / t.scale));
    return box('moov', box('mvhd', zeros(12), u32(1000), u32(Math.round(seconds * 1000)), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(tracks.length + 1)), tracks.map((t, i) => track({ ...t, id: i + 1 }, offsets[i])));
  };
  const size = tracks.reduce((n, t) => n + t.samples.reduce((m, s) => m + s.data.length, 0), 0), start = top.length + head(0).length + 8;
  return new Blob([top, head(start), u32(size + 8), bytes('mdat'), ...plan.flatMap((p) => tracks[p.k].samples.slice(p.from, p.from + p.count).map((s) => s.data))], { type: 'video/mp4' });
}

// ---------- squeezing ----------
const breath = () => new Promise((r) => { const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0); }); // lets the page move, even in a hidden tab
const take = (chunk) => { const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); return data; };

async function firstOf(Encoder, options) {
  for (const o of options) if ((await Encoder.isConfigSupported(o).catch(() => ({}))).supported) return o;
  return null;
}

export const canSave = () => 'VideoEncoder' in window && 'AudioEncoder' in window;
export class CantSave extends Error { name = 'CantSave'; }

// Resolves to a Blob. stars: the cast, as the titles want them. onProgress(0 to 1)
export async function video(film, { stars, signal, onProgress = () => {} }) {
  const cannot = () => new CantSave('This browser can’t make video files. Chrome, Edge or a recent Safari can.');
  if (!canSave()) throw cannot();
  await film.ready;
  const rate = [44100, 48000].includes(audio().sampleRate) ? audio().sampleRate : 48000, [w, h] = SIZE;
  const look = await firstOf(VideoEncoder, ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'].map((codec) => ({ codec, width: w, height: h, bitrate: 2_000_000, framerate: FPS, latencyMode: 'quality', avc: { format: 'avc' } })));
  const hear = await firstOf(AudioEncoder, [{ codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: 2, bitrate: 160_000 }, { codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 128_000 }]);
  if (!look || !hear) throw cannot();

  // the sound first, all at once: the band plays the titles, then the voices with the band's small touches
  const START = 0.15, crew = credits(film.head), probe = new Band(0.8, new OfflineAudioContext(2, 1, hear.sampleRate)), at = probe.titles(START, stars, crew), length = at.film + film.reel.length;
  const c = new OfflineAudioContext(2, Math.ceil(length * hear.sampleRate), hear.sampleRate);
  new Band(0.8, c).titles(START, stars, crew);
  const band = new Band(0.85, c);
  band.under(at.film, { end: film.reel.end, cues: film.reel.cues, skies: film.reel.skies });
  for (const m of film.touches) band[m.play](at.film + m.t, m.len);
  for (const cue of film.reel.cues) if (cue.buffer) { const s = c.createBufferSource(); s.buffer = cue.buffer; s.connect(c.destination); s.start(at.film + cue.t0); }
  const mix = await c.startRendering();
  signal?.throwIfAborted();

  let trouble = null;
  const heard = { samples: [] }, seen = { samples: [] };
  const ears = new AudioEncoder({ error: (e) => { trouble = e; }, output: (chunk, meta) => { heard.config ??= meta?.decoderConfig?.description; heard.samples.push({ data: take(chunk), lasts: hear.codec === 'opus' ? 960 : 1024, key: false }); } });
  ears.configure(hear);
  const N = 9600;
  for (let i = 0; i < mix.length; i += N) {
    const n = Math.min(N, mix.length - i), data = new Float32Array(n * 2);
    for (const ch of [0, 1]) { const from = mix.getChannelData(ch).subarray(i, i + n); for (let j = 0; j < n; j++) data[ch * n + j] = Math.max(-1, Math.min(1, from[j])); }
    const piece = new AudioData({ format: 'f32-planar', sampleRate: hear.sampleRate, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / hear.sampleRate) * 1e6), data });
    ears.encode(piece); piece.close();
  }

  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const painter = new Painter(canvas, film, { cast: stars, at, crew, pairs: PAIRS, last: LAST, beat: BEAT });
  await painter.open();
  const eyes = new VideoEncoder({ error: (e) => { trouble = e; }, output: (chunk, meta) => { seen.config ??= meta?.decoderConfig?.description; seen.samples.push({ data: take(chunk), lasts: 1, key: chunk.type === 'key' }); } });
  eyes.configure(look);
  try {
    const frames = Math.ceil(length * FPS);
    let rest = performance.now();
    for (let i = 0; i < frames; i++) {
      signal?.throwIfAborted();
      if (trouble) throw trouble;
      const t = i / FPS;
      if (t < at.film) await painter.opening(t); else await painter.scene(t - at.film);
      painter.mark(MARK);
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
      eyes.encode(frame, { keyFrame: i % (FPS * 2) === 0 });
      frame.close();
      while (eyes.encodeQueueSize > 6 && !trouble) await new Promise((r) => { eyes.addEventListener('dequeue', r, { once: true }); setTimeout(r, 200); });
      if (performance.now() - rest > 40) { onProgress(i / frames); await breath(); rest = performance.now(); }
    }
    await Promise.all([eyes.flush(), ears.flush()]);
    if (trouble) throw trouble;
  } finally { for (const e of [eyes, ears]) if (e.state !== 'closed') e.close(); }
  onProgress(1);
  const raw = (d) => (ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(d));
  return mp4([
    { kind: 'vide', scale: FPS, samples: seen.samples, size: SIZE, entry: picture(SIZE, raw(seen.config)) },
    { kind: 'soun', scale: hear.sampleRate, samples: heard.samples, entry: hear.codec === 'opus' ? sound('Opus', 48000, dOps(48000)) : sound('mp4a', hear.sampleRate, esds(raw(heard.config))) },
  ]);
}

const fileName = (title) => `upakatha-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'film'}.mp4`;
export function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: fileName(name) });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
