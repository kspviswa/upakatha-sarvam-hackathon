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
  // In the films, but not in the pop-up.
  others: {
    subhadra: { voice: 'shalini_en_companion', manner: 'Warm, quick, will not be talked down to.' },
    balarama: { voice: 'ratan_hi_sports', manner: 'Strong, blunt, quick to anger and quick to forgive.' },
  },
  narrator: { voice: 'sarang_en_narration' },
  looks,
};

// For the story writer. is: who they are to each other. talks: how they sound, whatever the topic.
// calls: what they call the others.
export const people = {
  krishna: {
    is: 'Brother of Subhadra and Balarama, uncle of Abhimanyu, dearest friend and charioteer of Arjuna.',
    talks: 'Relaxed and playful. Teases gently, enjoys a good muddle, then says the true thing in very simple words. Never loud, never rattled.',
    calls: { balarama: 'brother', abhimanyu: 'little lion', arjuna: 'my friend', draupadi: 'dear friend', bhishma: 'Grandsire', drona: 'Acharya' },
  },
  subhadra: {
    is: 'Sister of Krishna and Balarama, wife of Arjuna, mother of Abhimanyu.',
    talks: 'Quick, warm, practical. Gives orders lovingly and expects them done. Scolds the people she loves. When she is caught out, she changes the subject.',
    calls: { abhimanyu: 'my son', krishna: 'brother', balarama: 'brother', bhishma: 'Grandsire', drona: 'Acharya' },
  },
  balarama: {
    is: 'Elder brother of Krishna and Subhadra, uncle of Abhimanyu. Carries a plough.',
    talks: 'Booming. Very short sentences. Believes any problem can be lifted, pushed or hit. Furious in one breath, laughing in the next. Thinks about food.',
    calls: { krishna: 'little brother', subhadra: 'little sister', abhimanyu: 'boy', arjuna: 'archer' },
  },
  arjuna: {
    is: 'Father of Abhimanyu, husband of Subhadra and Draupadi, third of the five Pandava brothers, best student of Drona.',
    talks: 'Few words. Treats everything as a target to hit. Proud of his aim, clumsy with feelings, hates waiting.',
    calls: { abhimanyu: 'son', krishna: 'Krishna', drona: 'Acharya', bhishma: 'Grandsire', yudhishthira: 'brother' },
  },
  abhimanyu: {
    is: 'Teenage son of Arjuna and Subhadra, nephew of Krishna and Balarama.',
    talks: 'Breathless. Jumps in before others finish, sure he already knows. Boasts, then asks the one question that gives him away. Sulks loudly, forgives fast.',
    calls: { subhadra: 'Ma', arjuna: 'Father', krishna: 'Uncle', balarama: 'Uncle', drona: 'Acharya', bhishma: 'Grandsire', yudhishthira: 'Uncle', draupadi: 'Mother' },
  },
  draupadi: {
    is: 'Wife of the five Pandava brothers, close friend of Krishna.',
    talks: 'Dry, sharp, calm. Says in six words what others have avoided for an hour. Never raises her voice, which is what worries people.',
    calls: { krishna: 'Krishna', bhishma: 'Grandsire', drona: 'Acharya' },
  },
  yudhishthira: {
    is: 'Eldest of the five Pandava brothers, elder brother of Arjuna, husband of Draupadi.',
    talks: 'Gentle and exact. Cannot let a small inaccuracy pass, not even his own. Worries aloud about what is fair and what it will cost.',
    calls: { arjuna: 'brother', krishna: 'Krishna', bhishma: 'Grandsire', drona: 'Acharya' },
  },
  bhishma: {
    is: 'Grandsire of the whole family, the oldest and most respected person in the palace.',
    talks: 'Slow. Few words, each one heavy. Speaks as if every sentence were a promise. A very dry sense of humour he never admits to. Soft with the young.',
    calls: { drona: 'Drona', arjuna: 'child', abhimanyu: 'child' },
  },
  drona: {
    is: 'Weapons teacher of all the princes.',
    talks: 'Barks. Counts off steps. Meets every excuse with a drill. Has no patience for cleverness, and is secretly delighted by a good question.',
    calls: { arjuna: 'Arjuna', bhishma: 'Grandsire', abhimanyu: 'boy' },
  },
  shakuni: {
    is: 'Uncle of the rival Kaurava princes. A guest nobody quite trusts.',
    talks: 'Silky, flattering, never in a hurry. There is always a loophole and always a price. Enjoys being caught almost as much as winning.',
    calls: { yudhishthira: 'my dear king', abhimanyu: 'dear boy', bhishma: 'Grandsire', drona: 'Acharya' },
  },
};

export const voiceOf = (id) => (id === 'narrator' ? cast.narrator : cast.teachers[id] || cast.seekers[id] || cast.others[id])?.voice;

export const teacherFor = (angle) => Object.keys(cast.teachers).find((id) => cast.teachers[id].angle === angle);
