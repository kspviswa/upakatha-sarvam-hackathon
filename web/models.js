// models.js: which Sarvam model did which job. Shown while a film is being made, and in its credits.
export const MODELS = {
  prism: 'Sarvam Prism', glm: 'GLM 5.3 Flash, on Sarvam Token Factory', think: 'Sarvam 105B', chat: 'Sarvam 105B Conversations', translate: 'Sarvam Mayura',
  latest: 'Sarvam’s latest TTS model', flash: 'Sarvam Bulbul v4 Flash',
};
export const LANGUAGES = { en: 'English', hi: 'Hindi', ta: 'Tamil', te: 'Telugu' };
export const TONGUES = { en: 'English', hi: 'हिन्दी', ta: 'தமிழ்', te: 'తెలుగు' }; // as their own speakers write them
export const voiceBy = (voices) => [...new Set(voices?.length ? voices : ['flash'])].map((v) => MODELS[v] || MODELS.flash).join(' and ');

// On every film, in the player and in the video file
export const MARK = '© 2026 ByteBanyan';

// Everybody who really worked on this film. head: the first line of its script.
// made: which of the optional helpers were used. Prism has two jobs: prism (what kind of question it is) and feelings. glm: it wrote the story. voices: which voice models spoke.
export const credits = ({ made = [], voices, language = 'en' }) => [
  ...(made.includes('prism') || made.includes('feelings') ? [[[made.includes('prism') && 'Understanding the question', made.includes('feelings') && 'Checking the feelings'].filter(Boolean).join(', ').replace(', C', ', c'), MODELS.prism]] : []),
  ['Story and dialogue', made.includes('glm') ? MODELS.glm : MODELS.think],
  ['Direction and drawings', MODELS.chat],
  ...(made.includes('translate') ? [[`Translation into ${LANGUAGES[language]}`, MODELS.translate]] : []),
  ['Voices', voiceBy(voices)],
  ['Sets, camera and music', 'Your browser'],
  ['Created by', 'Viswa Kumar'],
];
