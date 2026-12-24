// The Mahabharata cast pack. The engine knows nothing about these characters: it asks a
// cast pack who can teach, who can ask, and which angle each teacher takes.
import { looks } from './looks.js';

// Five angles on any question. Every cast pack must fill all five.
export const ANGLES = {
  why: { label: 'Why it matters', brief: 'the purpose and the big picture' },
  rules: { label: 'The first rules', brief: 'the core principle and where it came from' },
  how: { label: 'How it works', brief: 'the mechanism, step by step' },
  breaks: { label: 'How it breaks', brief: 'how it is cheated, attacked or fails' },
  cost: { label: 'When not to use it', brief: 'the trade-offs and limits' },
};

// Voices are starting guesses. Audition them with `npm run voices` before relying on them.
export const cast = {
  id: 'mahabharata',
  teachers: {
    krishna: { angle: 'why', colour: '#E9A21B', voice: 'girish_hi_devotional', manner: 'Warm, unhurried and a little playful. Answers with the question behind the question.' },
    bhishma: { angle: 'rules', colour: '#3E6E9E', voice: 'mahesh_hi_documentary', manner: 'Grave and exact. Speaks in short vows and first principles.' },
    drona: { angle: 'how', colour: '#3F8F5B', voice: 'anand_hi_documentary', manner: 'A strict drill teacher. One step at a time, no wasted words.' },
    shakuni: { angle: 'breaks', colour: '#8C4A6E', voice: 'advait_hi_character', manner: 'Sly and amused. Always looking for the loophole.' },
    yudhishthira: { angle: 'cost', colour: '#17918C', voice: 'shubh_en_narration', manner: 'Fair and careful. Names the cost before the benefit.' },
  },
  seekers: {
    abhimanyu: { level: 'beginner', voice: 'kunal_hi_kids', manner: 'Eager, fearless, half-informed.' },
    arjuna: { level: 'practitioner', voice: 'dev_en_conversational', manner: 'Focused. Wants to use it properly.' },
    draupadi: { level: 'challenger', voice: 'aparna_en_companion', manner: 'Asks the question everyone else is avoiding.' },
  },
  looks,
};

export const teacherFor = (angle) => Object.keys(cast.teachers).find((id) => cast.teachers[id].angle === angle);
