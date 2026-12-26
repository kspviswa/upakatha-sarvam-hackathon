// npm run voices -- drona,shakuni ta : one audition clip per character in tmp/voices/
import fs from 'node:fs';
import './studio.mjs';
import { speak, LANGUAGES } from '../web/sarvam.js';
import { cast } from '../web/casts/mahabharata/cast.js';

const LINES = {
  en: ['explain', 'Listen carefully. A server waits, and answers only when it is asked.'],
  hi: ['explain', 'ध्यान से सुनो। Server इंतज़ार करता है, और पूछने पर ही जवाब देता है।'],
  ta: ['explain', 'கவனமாகக் கேள். Server காத்திருக்கும், கேட்டால் மட்டுமே பதில் சொல்லும்.'],
  te: ['explain', 'జాగ్రత్తగా విను. Server ఎదురుచూస్తుంది, అడిగితేనే జవాబు ఇస్తుంది.'],
};
const all = { ...cast.teachers, ...cast.seekers, ...cast.others, narrator: cast.narrator };
const [who, langs] = process.argv.slice(2);
fs.mkdirSync('tmp/voices', { recursive: true });
for (const id of who && who !== 'all' ? who.split(',') : Object.keys(all)) {
  for (const l of langs ? langs.split(',') : Object.keys(LINES)) {
    const [mood, text] = LINES[l], file = `tmp/voices/${id}-${l}.mp3`;
    try {
      const { audio, by } = await speak({ text, mood, voice: all[id].voice, language: LANGUAGES[l] }, process.env.SARVAM_API_KEY);
      fs.writeFileSync(file, audio);
      console.log('ok   ', file, all[id].voice, by);
    } catch (e) { console.log('FAIL ', file, e.message); }
  }
}
