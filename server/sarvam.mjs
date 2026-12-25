// The only file that talks to Sarvam. Three products, one function each:
//   route()  Sarvam Prism  -> which angle should answer first
//   answer() Sarvam 105B   -> the answer, streamed one spoken line at a time
//   speak()  Bulbul        -> one line of audio
const BASE = process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai';
export const MODELS = {
  route: process.env.SARVAM_ROUTE_MODEL || 'sarvam-prism',
  // The conversations variant of sarvam-105b never spends time on reasoning.
  chat: process.env.SARVAM_CHAT_MODEL || 'sarvam-105b-conversations',
  voice: process.env.SARVAM_TTS_MODEL || 'bulbul:v4-flash',
};
export const LANGUAGES = { en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN', kn: 'kn-IN' };

export class SarvamError extends Error {
  constructor(status, body) {
    super(`Sarvam ${status}: ${String(body).slice(0, 300)}`);
    this.status = status;
  }
}

async function call(path, body, key, { signal, timeout = 90_000 } = {}) {
  if (!key) throw new SarvamError(401, 'No Sarvam API key was given');
  const limit = AbortSignal.timeout(timeout);
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'api-subscription-key': key },
    body: JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, limit]) : limit,
  });
  if (!res.ok) throw new SarvamError(res.status, await res.text());
  return res;
}

export async function route(question, angles, key, opt) {
  const res = await call('/v2/systemone', {
    model: MODELS.route,
    state: question,
    questions: {
      angle: {
        type: 'choice',
        instructions: 'Which kind of explanation would help this person most right now?',
        criteria: Object.fromEntries(Object.entries(angles).map(([k, a]) => [k, a.brief])),
      },
    },
  }, key, opt);
  const { choice, probabilities } = (await res.json()).answers.angle;
  return { angle: choice, probabilities };
}

// Yields { mood, text } objects as soon as each JSON line is complete.
export async function* answer(messages, key, opt) {
  const res = await call('/v2/chat/completions', { model: MODELS.chat, messages, stream: true, temperature: 0.7, max_tokens: 900 }, key, opt);
  let text = '';
  for await (const delta of sse(res.body)) {
    text += delta.choices?.[0]?.delta?.content || '';
    let cut;
    while ((cut = text.indexOf('\n')) >= 0) {
      const line = parseLine(text.slice(0, cut));
      text = text.slice(cut + 1);
      if (line) yield line;
    }
  }
  const last = parseLine(text);
  if (last) yield last;
}

export function parseLine(raw) {
  const s = raw.trim().replace(/^```\w*|```$/g, '').replace(/,$/, '').trim();
  if (!s || s === '[' || s === ']') return null;
  if (s.startsWith('{')) {
    try {
      const o = JSON.parse(s);
      return o.text ? { mood: String(o.mood || 'explain').toLowerCase(), text: String(o.text).trim() } : null;
    } catch { return null; }
  }
  return { mood: 'explain', text: s }; // the model forgot the format: still say it
}

async function* sse(stream) {
  const dec = new TextDecoder();
  let buf = '';
  for await (const chunk of stream) {
    buf += dec.decode(chunk, { stream: true });
    let cut;
    while ((cut = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, cut).trim();
      buf = buf.slice(cut + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') return;
      try { yield JSON.parse(data); } catch { /* keep-alive or partial noise */ }
    }
  }
}

// How each mood is spoken: speed and loudness.
const DELIVERY = {
  sad: [0.88, 0.85], fear: [1.1, 0.95], angry: [1.1, 1.35], warning: [0.95, 1.2], whisper: [0.9, 0.65],
  happy: [1.06, 1.1], sly: [0.94, 1], explain: [0.97, 1], confused: [0.96, 0.95],
};

// An optional local file can turn a mood into markup for expressive voice models.
const local = await import('./local/voice-tags.mjs').catch(() => null);

export async function speak({ text, mood = 'neutral', voice, language = 'en-IN' }, key, opt) {
  const expressive = !MODELS.voice.endsWith('flash') && local;
  const [pace, loudness] = DELIVERY[mood] || [1, 1];
  const res = await call('/text-to-speech', {
    model: MODELS.voice,
    text: expressive ? local.tag(text, mood) : text,
    language_code: language,
    speaker: voice,
    ...(expressive ? {} : { pace, loudness }),
    output_audio_codec: 'mp3',
  }, key, opt);
  return Buffer.from((await res.json()).audios[0], 'base64');
}
