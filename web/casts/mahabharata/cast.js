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

// Voices were chosen by ear, in English. Hindi, Tamil and Kannada still need a listen: `npm run voices`.
// Chosen for the two characters still to be drawn: subhadra shalini_en_companion, balarama ratan_hi_sports.
export const cast = {
  id: 'mahabharata',
  teachers: {
    krishna: { angle: 'why', colour: '#E9A21B', voice: 'nachiket_en_ads', manner: 'Warm, unhurried and a little playful. Answers with the question behind the question.' },
    bhishma: { angle: 'rules', colour: '#3E6E9E', voice: 'girish_en_documentary', manner: 'Grave and exact. Speaks in short vows and first principles.' },
    drona: { angle: 'how', colour: '#3F8F5B', voice: 'ratan_hi_documentary', manner: 'A strict drill teacher. One step at a time, no wasted words.' },
    shakuni: { angle: 'breaks', colour: '#8C4A6E', voice: 'ashwin_en_sports', manner: 'Sly and amused. Always looking for the loophole.' },
    yudhishthira: { angle: 'cost', colour: '#17918C', voice: 'shubh_en_audiobook', manner: 'Fair and careful. Names the cost before the benefit.' },
  },
  seekers: {
    abhimanyu: { level: 'beginner', voice: 'nupur_en_kids', manner: 'Eager, fearless, half-informed.' },
    arjuna: { level: 'practitioner', voice: 'ojas_en_social', manner: 'Focused. Wants to use it properly.' },
    draupadi: { level: 'challenger', voice: 'aditi_en_stories', manner: 'Asks the question everyone else is avoiding.' },
  },
  looks,
};

export const teacherFor = (angle) => Object.keys(cast.teachers).find((id) => cast.teachers[id].angle === angle);
