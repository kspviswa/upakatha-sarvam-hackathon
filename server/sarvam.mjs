// The only file that talks to Sarvam. Four products:
//   decide()     Sarvam Prism  -> a quick choice: how to tell this topic, or which guru should answer
//   write()      Sarvam 105B   -> stories, screenplays, dialogue and drawings (answer() streams a guru's reply)
//   translate()  Mayura        -> one spoken line in Hindi, Tamil or Telugu
//   speak()      text to speech -> one line of audio
// Every call uses the key it is given. No key is ever read from this machine's settings here.

export const sleep = (ms, signal) => new Promise((ok, no) => {
  const t = setTimeout(ok, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true });
});

const BASE = process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai';
export const MODELS = {
  route: process.env.SARVAM_ROUTE_MODEL || 'sarvam-prism',
  // The conversations variant of sarvam-105b never spends time on reasoning.
  chat: process.env.SARVAM_CHAT_MODEL || 'sarvam-105b-conversations',
  think: process.env.SARVAM_THINK_MODEL || 'sarvam-105b',
  translate: process.env.SARVAM_TRANSLATE_MODEL || 'mayura:v1',
  // Sarvam's latest TTS model is used when its name is set. A key without access to it gets FLASH.
  voice: process.env.SARVAM_TTS_MODEL || 'bulbul:v4-flash',
};
const FLASH = 'bulbul:v4-flash';
export const voiceKind = (model = MODELS.voice) => (model === FLASH ? 'flash' : 'latest');
export const LANGUAGES = { en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN', te: 'te-IN' };

export class SarvamError extends Error {
  constructor(status, body) {
    super(`Sarvam ${status}: ${String(body).slice(0, 300)}`);
    this.status = status;
  }
}

async function call(path, body, key, { signal, timeout = 90_000 } = {}) {
  if (!key) throw new SarvamError(401, 'No Sarvam API key was given');
  const limit = AbortSignal.timeout(timeout);
  const stop = signal ? AbortSignal.any([signal, limit]) : limit;
  for (let tries = 0; ; tries++) {
    const res = await fetch(BASE + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'api-subscription-key': key },
      body: JSON.stringify(body),
      signal: stop,
    });
    if (res.ok) return res;
    const why = await res.text();
    if (res.status !== 429 || tries === 5) throw new SarvamError(res.status, why);
    // too many requests this minute: wait a little longer each time
    await sleep((Number(res.headers.get('retry-after')) || 1.5 * 2 ** tries) * 1000 * (0.8 + Math.random() * 0.4), stop);
  }
}

// criteria: { choice: when it is the right one }
export async function decide(state, instructions, criteria, key, opt) {
  const res = await call('/v2/systemone', { model: MODELS.route, state, questions: { angle: { type: 'choice', instructions, criteria } } }, key, opt);
  return (await res.json()).answers.angle;
}

export async function route(question, angles, key, opt) {
  const { choice, probabilities } = await decide(question, 'Which kind of explanation would help this person most right now?', Object.fromEntries(Object.entries(angles).map(([k, a]) => [k, a.brief])), key, opt);
  return { angle: choice, probabilities };
}

// The way people talk at home: technical words stay in English.
export async function translate({ text, language, gender = 'Male' }, key, opt) {
  const res = await call('/translate', { model: MODELS.translate, input: text, source_language_code: 'en-IN', target_language_code: language, speaker_gender: gender, mode: 'modern-colloquial' }, key, opt);
  return (await res.json()).translated_text.trim();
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

// One whole reply. think: use the model that reasons first (slower, better at planning).
export async function write(messages, key, { think = false, max = think ? 16000 : 400, temperature = 0.8, ...opt } = {}) {
  const res = await call('/v2/chat/completions', {
    model: think ? MODELS.think : MODELS.chat, messages, temperature, max_tokens: max, ...(think ? { reasoning_effort: 'low' } : {}),
  }, key, opt);
  const { message, finish_reason } = (await res.json()).choices[0];
  if (!message.content?.trim()) throw new SarvamError(502, `the model returned nothing (${finish_reason})`);
  return message.content.trim();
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
// People at home talk faster than a recording, so even a calm line is a little quicker than 1.
const DELIVERY = {
  neutral: [1.12, 1], curious: [1.14, 1], explain: [1.08, 1], confused: [1.04, 0.95], sly: [1.04, 1], happy: [1.18, 1.1],
  warning: [1.08, 1.2], angry: [1.2, 1.35], fear: [1.22, 0.95], whisper: [1, 0.65], sad: [0.96, 0.85],
};

// An optional local file can turn a mood into markup for expressive voice models.
const local = await import('./local/voice-tags.mjs').catch(() => null);

// Returns { audio, by }: the mp3, and which kind of voice model spoke ('latest' or 'flash').
export async function speak({ text, mood = 'neutral', voice, language = 'en-IN' }, key, opt) {
  const [pace, loudness] = DELIVERY[mood] || DELIVERY.neutral;
  const say = async (model) => {
    const acts = voiceKind(model) === 'latest' && local; // it acts the mood, so it needs no help with loudness
    const res = await call('/text-to-speech', {
      model, text: acts ? local.tag(text, mood) : text, language_code: language, speaker: voice, pace, ...(!acts && { loudness }), output_audio_codec: 'mp3',
    }, key, opt);
    return { audio: Buffer.from((await res.json()).audios[0], 'base64'), by: voiceKind(model) };
  };
  try { return await say(MODELS.voice); } catch (e) {
    if (e.status !== 422 || MODELS.voice === FLASH) throw e; // 422: this key has no access to the latest model
    return say(FLASH);
  }
}
