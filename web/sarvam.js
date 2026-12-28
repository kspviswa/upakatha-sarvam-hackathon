// The only file that talks to Sarvam. Five jobs:
//   decide()     Sarvam Prism  -> a quick choice: how to tell this topic, or which guru should answer
//   compose()    GLM 5.3 Flash -> the story, on Sarvam Token Factory, handed over as it is written
//   write()      Sarvam 105B   -> the direction and the drawings (answer() streams a guru's reply)
//   translate()  Mayura        -> one spoken line in Hindi, Tamil or Telugu
//   speak()      text to speech -> one line of audio
// It runs in the visitor's browser, and calls Sarvam directly. Every call uses the key it is given:
// there is no server in between, and no key of ours.

export const sleep = (ms, signal) => new Promise((ok, no) => {
  const t = setTimeout(ok, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true });
});

export const FLASH = 'bulbul:v4-flash';
// scripts/studio.mjs changes these for the scripts, from .env. In the browser they stay as they are.
export const setup = { base: 'https://api.sarvam.ai', act: null }; // act(text, mood): markup for a voice model that can act
export const MODELS = {
  route: 'sarvam-prism',
  story: 'glm5.3-flash', // on Sarvam Token Factory
  chat: 'sarvam-105b-conversations', // never spends time on reasoning
  think: 'sarvam-105b',
  translate: 'mayura:v1',
  voice: FLASH,
};
export const voiceKind = (model = MODELS.voice) => (model === FLASH ? 'flash' : 'latest');
export const LANGUAGES = { en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN', te: 'te-IN' };

export class SarvamError extends Error {
  constructor(status, body) {
    super(`Sarvam ${status}: ${String(body).slice(0, 300)}`);
    this.status = status;
  }
}

// Stops when either of them does. Older browsers have no AbortSignal.any.
function either(a, b) {
  if (AbortSignal.any) return AbortSignal.any([a, b]);
  const both = new AbortController();
  for (const s of [a, b]) if (s.aborted) both.abort(s.reason); else s.addEventListener('abort', () => both.abort(s.reason), { once: true });
  return both.signal;
}

async function call(path, body, key, { signal, timeout = 90_000 } = {}) {
  if (!key) throw new SarvamError(401, 'No Sarvam API key was given');
  const limit = AbortSignal.timeout(timeout), stop = signal ? either(signal, limit) : limit;
  for (let tries = 0; ; tries++) {
    const res = await fetch(setup.base + path, {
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

// A long piece of writing, handed over while it is written. The model thinks first: on({ thought, text }) hears how much of each there is.
export async function compose(messages, key, { max = 40000, effort = 'high', on = () => {}, ...opt } = {}) {
  const res = await call('/v2/chat/completions', { model: MODELS.story, messages, stream: true, reasoning_effort: effort, max_tokens: max }, key, { timeout: 180_000, ...opt });
  let text = '', thought = 0, end;
  for await (const { choices } of sse(res.body)) {
    const d = choices?.[0]?.delta || {};
    thought += (d.reasoning_content || d.reasoning || '').length;
    text += d.content || '';
    end = choices?.[0]?.finish_reason || end;
    on({ thought, text });
  }
  if (!text.trim()) throw new SarvamError(502, `the model returned nothing (${end})`);
  return text.trim();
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
  const dec = new TextDecoder(), reader = stream.getReader(); // Safari can't loop over a stream
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buf += dec.decode(value, { stream: true });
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

// Returns { audio, by }: the mp3, and which kind of voice model spoke ('latest' or 'flash').
export async function speak({ text, mood = 'neutral', voice, language = 'en-IN', model: wanted = MODELS.voice }, key, opt) {
  const [pace, loudness] = DELIVERY[mood] || DELIVERY.neutral;
  const say = async (model) => {
    const acts = voiceKind(model) === 'latest' && setup.act; // it acts the mood, so it needs no help with loudness
    const res = await call('/text-to-speech', {
      model, text: acts ? acts(text, mood) : text, language_code: language, speaker: voice, pace, ...(!acts && { loudness }), output_audio_codec: 'mp3',
    }, key, opt);
    return { audio: Uint8Array.from(atob((await res.json()).audios[0]), (c) => c.charCodeAt(0)), by: voiceKind(model) };
  };
  try { return await say(wanted); } catch (e) {
    if (e.status !== 422 || wanted === FLASH) throw e; // 422: this key has no access to the latest model
    return say(FLASH);
  }
}
