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

// Voices were chosen by ear, in English. Hindi, Tamil and Telugu still need a listen: `npm run voices`.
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

// For the story writer. is: who they are to each other. known: what everybody knows about them from
// the epic, which is where their stories start. talks: how they sound, whatever the topic.
// calls: what they call the others. use: what kind of story needs them.
export const people = {
  krishna: {
    is: 'Brother of Subhadra and Balarama, uncle of Abhimanyu, dearest friend and charioteer of Arjuna.',
    known: 'As a child he stole butter. He drives Arjuna\'s chariot. Before the war he let Arjuna choose between his whole army and himself alone, and Arjuna chose him.',
    talks: 'Relaxed and playful. Teases gently, enjoys a good muddle, then says the true thing in very simple words. Never loud, never rattled.',
    use: 'seeing what everyone missed, steering without doing the work himself',
    calls: { balarama: 'brother', abhimanyu: 'little lion', arjuna: 'my friend', draupadi: 'dear friend', bhishma: 'Grandsire', drona: 'Acharya' },
  },
  subhadra: {
    gender: 'Female',
    is: 'Sister of Krishna and Balarama, wife of Arjuna, mother of Abhimanyu.',
    known: 'While she was carrying Abhimanyu, Arjuna told her how to break into the chakravyuha, the spinning battle formation. She fell asleep before he reached the way out.',
    talks: 'Quick, warm, practical. Gives orders lovingly and expects them done. Scolds the people she loves. When she is caught out, she changes the subject.',
    use: 'many jobs at once, or a message that arrived incomplete',
    calls: { abhimanyu: 'my son', krishna: 'brother', balarama: 'brother', bhishma: 'Grandsire', drona: 'Acharya' },
  },
  balarama: {
    is: 'Elder brother of Krishna and Subhadra, uncle of Abhimanyu. Carries a plough.',
    known: 'Carries a plough. Taught the mace to both Bhima and Duryodhana, and refused to take sides in the war.',
    talks: 'Booming. Very short sentences. Believes any problem can be lifted, pushed or hit. Furious in one breath, laughing in the next. Thinks about food.',
    use: 'brute force: the bigger, heavier way, and where it stops working',
    calls: { krishna: 'little brother', subhadra: 'little sister', abhimanyu: 'boy', arjuna: 'archer' },
  },
  arjuna: {
    is: 'Father of Abhimanyu, husband of Subhadra and Draupadi, third of the five Pandava brothers, best student of Drona.',
    known: 'In Drona\'s test, the others saw the tree, the branches and the bird. Arjuna saw only the eye of the bird.',
    talks: 'Few words. Treats everything as a target to hit. Proud of his aim, clumsy with feelings, hates waiting.',
    use: 'focus on one thing, and what focus misses',
    calls: { abhimanyu: 'son', krishna: 'Krishna', drona: 'Acharya', bhishma: 'Grandsire', yudhishthira: 'brother' },
  },
  abhimanyu: {
    is: 'Teenage son of Arjuna and Subhadra, nephew of Krishna and Balarama.',
    known: 'Heard the secret of the chakravyuha, the spinning battle formation, before he was born. He knows how to get in, but never heard how to get out.',
    talks: 'Breathless. Jumps in before others finish, sure he already knows. Boasts, then asks the one question that gives him away. Sulks loudly, forgives fast.',
    use: 'somebody who acts on half the knowledge, or asks what the viewer would',
    calls: { subhadra: 'Ma', arjuna: 'Father', krishna: 'Uncle', balarama: 'Uncle', drona: 'Acharya', bhishma: 'Grandsire', yudhishthira: 'Uncle', draupadi: 'Mother' },
  },
  draupadi: {
    gender: 'Female',
    is: 'Wife of the five Pandava brothers, close friend of Krishna.',
    known: 'Had a vessel from the sun god that fed everyone, every day, until she herself had eaten. Then it was empty until the next day.',
    talks: 'Dry, sharp, calm. Says in six words what others have avoided for an hour. Never raises her voice, which is what worries people.',
    use: 'limited supply, shared use, or the question that exposes a weak plan',
    calls: { krishna: 'Krishna', bhishma: 'Grandsire', drona: 'Acharya', abhimanyu: 'my son' },
  },
  yudhishthira: {
    is: 'Eldest of the five Pandava brothers, elder brother of Arjuna, husband of Draupadi.',
    known: 'Known for never telling a lie. Saved his brothers by answering the questions of the Yaksha at the lake.',
    talks: 'Gentle and exact. Cannot let a small inaccuracy pass, not even his own. Worries aloud about what is fair and what it will cost.',
    use: 'proof, exactness, a fair choice, weighing what something costs',
    calls: { arjuna: 'brother', krishna: 'Krishna', bhishma: 'Grandsire', drona: 'Acharya' },
  },
  bhishma: {
    is: 'Grandsire of the whole family, the oldest and most respected person in the palace.',
    known: 'Known for a promise he made when young and never broke. Everyone comes to him for advice.',
    talks: 'Slow. Few words, each one heavy. Speaks as if every sentence were a promise. A very dry sense of humour he never admits to. Soft with the young.',
    use: 'a rule that cannot change, a promise, an authority everyone trusts',
    calls: { drona: 'Drona', arjuna: 'child', abhimanyu: 'child' },
  },
  drona: {
    is: 'Weapons teacher of all the princes.',
    known: 'Taught archery to all the princes. Set the test with the wooden bird.',
    talks: 'Clipped and strict. Goes step by step and hates it when one is skipped. Answers an excuse with a task. Has no patience for cleverness, and is secretly delighted by a good question.',
    use: 'a process in strict order, practice, testing, correcting mistakes',
    calls: { arjuna: 'Arjuna', bhishma: 'Grandsire', abhimanyu: 'boy' },
  },
  shakuni: {
    is: 'Uncle of the rival Kaurava princes. A guest nobody quite trusts.',
    known: 'Known for tricks and loopholes.',
    talks: 'Silky, flattering, never in a hurry. There is always a loophole and always a price. Enjoys being caught almost as much as winning.',
    use: 'cheating, pretending, finding the gap in a rule',
    calls: { yudhishthira: 'my dear king', abhimanyu: 'dear boy', bhishma: 'Grandsire', drona: 'Acharya' },
  },
};

export const voiceOf = (id) => (id === 'narrator' ? cast.narrator : cast.teachers[id] || cast.seekers[id] || cast.others[id])?.voice;

export const teacherFor = (angle) => Object.keys(cast.teachers).find((id) => cast.teachers[id].angle === angle);
