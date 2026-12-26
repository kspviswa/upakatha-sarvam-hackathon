// For the scripts only: settings from .env, which the website never sees.
import { MODELS, setup } from '../web/sarvam.js';

const { SARVAM_BASE_URL, SARVAM_ROUTE_MODEL, SARVAM_CHAT_MODEL, SARVAM_THINK_MODEL, SARVAM_TRANSLATE_MODEL, SARVAM_TTS_MODEL } = process.env;
if (SARVAM_BASE_URL) setup.base = SARVAM_BASE_URL;
for (const [job, name] of Object.entries({ route: SARVAM_ROUTE_MODEL, chat: SARVAM_CHAT_MODEL, think: SARVAM_THINK_MODEL, translate: SARVAM_TRANSLATE_MODEL, voice: SARVAM_TTS_MODEL })) if (name) MODELS[job] = name;
// an optional file, outside the repo, that turns a mood into markup for a voice model that can act
setup.act = await import('../server/local/voice-tags.mjs').then((m) => m.tag, () => null);
