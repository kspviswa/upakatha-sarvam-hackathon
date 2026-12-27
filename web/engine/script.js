// script.js: the rules of the stage. A model writes the screenplay and will sometimes break them,
// so this puts a script right instead of failing. A film must always play.
//   - Nobody speaks or is spoken to before we have watched them walk in.
//   - Nobody walks in twice, or leaves and then speaks.
//   - One opening line from the narrator, one slow move in, and no silent moments: every beat moves or speaks.
//   - A "tell" is the storyteller's voice from the sky, over pictures. They need not be on stage.
import { MOODS } from './moods.js';
import { tidy } from './props.js';

const SHOTS = ['two', 'close', 'idea', 'wide'];
const MAX_LINES = 19, MAX_ON_STAGE = 4;
const id = (v) => (typeof v === 'string' ? v.toLowerCase().trim().split(/\s+/)[0] : undefined);

// known: ids that can be drawn. Returns a clean copy: [head, ...beats].
export function repair([head = {}, ...raw], known) {
  const ok = (v) => known.includes(id(v));
  const mood = (m) => (MOODS[id(m)] ? id(m) : 'neutral');
  const beats = raw.filter((b) => b && b.do && (b.do === 'narrate' || b.do === 'tell' || b.do === 'prop' || ok(b.who))).map((b) => {
    if (b.do === 'narrate' || b.do === 'prop') return { ...b };
    if (b.do === 'tell') return { ...b, who: ok(b.who) ? id(b.who) : undefined, mood: mood(b.mood) };
    const c = { ...b, who: id(b.who), mood: mood(b.mood) };
    if (ok(b.to) && id(b.to) !== c.who) c.to = id(b.to); else delete c.to;
    if (b.do === 'say') c.shot = SHOTS.includes(id(b.shot)) ? id(b.shot) : 'two';
    return c;
  });

  // Whoever is there at the start: at most two, and nobody we are about to see walk in.
  const firstMove = (who) => beats.find((b) => b.who === who && (b.do === 'enter' || b.do === 'exit' || b.do === 'say'))?.do;
  let open = [...new Set([head.open].flat().filter(ok).map(id))];
  const waiting = open.filter((who) => firstMove(who) !== 'enter');
  open = (waiting.length ? waiting : open).slice(0, 2);
  if (!open.length) open = beats.filter((b) => b.do === 'say').slice(0, 1).map((b) => b.who);

  const out = [], here = new Set(open);
  let lines = 0;
  const bring = (who, i) => {
    if (!who || here.has(who)) return;
    const j = beats.findIndex((b, k) => k > i && b.do === 'enter' && b.who === who); // meant to come in later: now, then
    out.push(j > 0 ? beats[j] : { do: 'enter', who, mood: 'neutral' });
    here.add(who);
  };
  const speaks = (who, i) => beats.some((b, k) => k > i && b.do === 'say' && b.who === who);
  for (const [i, b] of beats.entries()) {
    if (b.do === 'narrate') { if (!out.length) out.push(b); continue; }
    if (b.do === 'prop') { out.push(b); continue; }
    if (b.do === 'enter') { if (!here.has(b.who)) { here.add(b.who); out.push(b); } continue; }
    if (b.do === 'exit') { if (here.has(b.who) && here.size > 1 && !speaks(b.who, i)) { here.delete(b.who); out.push(b); } continue; }
    if (b.do === 'tell') { if (lines < MAX_LINES) { lines++; out.push(b); } continue; }
    if (b.do !== 'say' || lines >= MAX_LINES) continue;
    bring(b.who, i);
    if (here.size < MAX_ON_STAGE) bring(b.to, i);
    if (!here.has(b.to)) delete b.to;
    lines++;
    out.push(b);
  }

  // People walk up to whoever they are about to talk to.
  out.forEach((b, i) => {
    if (b.do === 'enter') {
      const talk = out.slice(i + 1).find((n) => n.do === 'say' && (n.who === b.who || n.to === b.who));
      if (talk) b.near = talk.who === b.who ? talk.to : talk.who;
    }
  });

  // One slow move in: on the line that says what the technology is.
  const says = out.filter((b) => b.do === 'say');
  const light = says.find((b) => b.step === 'name') || says.findLast((b) => b.shot === 'idea');
  for (const b of says) if (b.shot === 'idea' && b !== light) b.shot = 'two';
  if (light) light.shot = 'idea';
  skies(out);
  const set = tidy(head.set, out);
  for (let i = out.length - 1; i >= 0; i--) if (out[i].do === 'prop' && !out[i].acts.length) out.splice(i, 1);
  return [{ ...head, ...(set.length && { set }), open, cast: [...new Set([...open, ...out.map((b) => b.who).filter(Boolean)])] }, ...out];
}

// Pictures appear in the sky. In a film with a storyteller the sky is theirs alone: they teach up there, and the
// story stays on the ground. In a film without one, whoever explains goes up. Then one line without pictures,
// between two that have some, stays up there, and for one short line alone the camera doesn't go up at all.
export function skies(beats) {
  if (beats.some((b) => b.do === 'tell')) { for (const b of beats) if (b.do === 'tell') b.sky = true; else { delete b.sky; delete b.draw; } return; }
  const up = beats.map((b) => b.do === 'tell' || (b.do === 'say' && b.draw?.length > 0));
  beats.forEach((b, i) => { if (up[i] && b.do === 'say' && !up[i - 1] && !up[i + 1] && !up[i - 2] && !up[i + 2] && b.text.split(' ').length < 14) { up[i] = false; delete b.draw; } });
  beats.forEach((b, i) => { if (up[i] || (b.do === 'say' && up[i - 1] && up[i + 1])) b.sky = true; else delete b.sky; });
}
