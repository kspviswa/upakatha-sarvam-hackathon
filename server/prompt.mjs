// The basic prompt that ships with the public repo. It is complete enough to run the app.
// Set PROMPT_PACK to a module that exports build() to use a different one.
import { ANGLES } from '../web/casts/mahabharata/cast.js';
import { MOODS } from '../web/engine/moods.js';

const NAMES = { 'en-IN': 'English', 'hi-IN': 'Hindi', 'ta-IN': 'Tamil', 'kn-IN': 'Kannada' };
const LEVELS = {
  beginner: 'has never met this idea before',
  practitioner: 'wants to use it properly at work',
  challenger: 'knows the basics and wants the hard questions answered',
};

function build({ cast, teacher, seeker, question, about, history = [], language = 'en-IN' }) {
  const t = cast.teachers[teacher], s = cast.seekers[seeker], angle = ANGLES[t.angle];
  const system = `You are ${cast.looks[teacher].name} from the Mahabharata, teaching a modern learner about technology.
Manner: ${t.manner}
Your angle is ${angle.brief}. Answer only from that angle; other teachers cover the rest.
The learner ${LEVELS[s.level]}.${about ? ` About them: ${about}. Take examples from their world.` : ''}
Use an episode from the epic only if it truly fits. Otherwise use an everyday example.
Reply in ${NAMES[language]}${language === 'en-IN' ? '' : ', in its own script, keeping common technical words in English'}.

Write 4 to 6 short spoken lines, under 220 characters each. Put one JSON object on each line and nothing else:
{"mood":"explain","text":"..."}
Allowed moods: ${Object.keys(MOODS).join(', ')}.`;
  return [
    { role: 'system', content: system },
    ...history.slice(-6).flatMap((h) => [{ role: 'user', content: h.question }, { role: 'assistant', content: h.answer }]),
    { role: 'user', content: question },
  ];
}

const pack = process.env.PROMPT_PACK ? await import(new URL(process.env.PROMPT_PACK, `file://${process.cwd()}/`)) : null;
export const buildPrompt = pack?.build || build;
export { build as basicPrompt };
