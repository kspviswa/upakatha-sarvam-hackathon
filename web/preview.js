// Cast preview: a scripted scene, so the look and the switch between characters can be judged before
// any API call is wired up. The live app replaces SCENE with lines from Sarvam.
import { Actor, CSS } from './engine/player.js';
import { draw, POSES } from './engine/rig.js';
import { hall } from './engine/hall.js';
import { poseFor } from './engine/moods.js';
import { cast, ANGLES } from './casts/mahabharata/cast.js';

const SCENE = {
  ask: { who: 'abhimanyu', mood: 'curious', text: 'What is a one-time password?' },
  krishna: [
    ['curious', 'Forget the password for a moment. How does the gate know it is really you?'],
    ['explain', 'Anyone can learn your secret. Only you are holding your phone right now. That is what it checks.'],
  ],
  bhishma: [
    ['neutral', 'The rule is old. One key opens one gate, one time.'],
    ['explain', 'A camp that never changes its watchword has already told it to the enemy.'],
  ],
  drona: [
    ['explain', 'Karna carried a weapon he could use only once. This code is the same.'],
    ['warning', 'It arrives. You use it. It is dead. Whoever copies it later is holding an empty bow.'],
  ],
  shakuni: [
    ['sly', 'Why would I steal it later? I will simply ring you now.'],
    ['happy', '"Hello sir, calling from your bank. Please read me the code." See? You handed it to me!'],
  ],
  yudhishthira: [
    ['neutral', 'It is safer. It is not free.'],
    ['curious', 'Lose your phone, and you are locked out of your own palace. Who lets you back in?'],
  ],
};

document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
const $ = (s) => document.querySelector(s);
const stage = $('.stage');
stage.insertAdjacentHTML('afterbegin', hall());
const teacher = new Actor($('.teacher'), cast.looks.drona, 'neutral', 1);
const seeker = new Actor($('.seeker'), cast.looks[SCENE.ask.who], 'neutral', -1);
let run;

async function line(actor, who, mood, text, signal) {
  if (signal.aborted) return;
  actor.pose(poseFor(mood));
  $('.say').classList.toggle('right', actor === seeker);
  $('.say').innerHTML = `<b>${cast.looks[who].name}</b>`;
  $('.say').append(text);
  await actor.mime(text, { signal });
  await new Promise((r) => setTimeout(r, 700));
}

async function ask(id, { fromStart = false } = {}) {
  run?.abort();
  const { signal } = (run = new AbortController());
  document.querySelectorAll('.teachers button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
  const row = $('.teachers'), chosen = row.querySelector(`[data-id=${id}]`)?.parentElement;
  if (chosen) row.scrollTo({ left: chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2, behavior: 'smooth' });
  if (teacher.look.id !== id) teacher.cast(cast.looks[id]);
  stage.style.setProperty('--wall', cast.teachers[id].colour);
  if (fromStart) await line(seeker, SCENE.ask.who, SCENE.ask.mood, SCENE.ask.text, signal);
  for (const [mood, text] of SCENE[id]) {
    if (signal.aborted) return;
    seeker.pose(mood === 'happy' || mood === 'warning' ? 'neutral' : 'think');
    await line(teacher, id, mood, text, signal);
  }
  if (!signal.aborted) { teacher.pose('neutral'); seeker.pose('delight'); }
}

for (const [id, t] of Object.entries(cast.teachers)) {
  const li = document.createElement('li');
  const face = draw(cast.looks[id]).replace(/viewBox="[^"]+"/, 'viewBox="70 -4 280 300" preserveAspectRatio="xMidYMin meet"');
  li.innerHTML = `<button data-id="${id}" aria-pressed="false" style="--c:${t.colour}"><span class="pic">${face}</span><strong>${cast.looks[id].name}</strong><span>${ANGLES[t.angle].label}</span></button>`;
  li.firstChild.onclick = () => ask(id);
  $('.teachers').append(li);
}

const pick = $('#who');
for (const c of Object.values(cast.looks)) pick.add(new Option(c.name, c.id));
const sheet = () => {
  $('.sheet').innerHTML = [[0, 'front'], [-1, 'left'], [1, 'right']].map(([turn, side]) => `<h3>${side}</h3>${Object.keys(POSES).map((p) => `<figure>${draw(cast.looks[pick.value], p, { turn })}<figcaption>${p}</figcaption></figure>`).join('')}`).join('');
};
pick.onchange = sheet;
sheet();
$('#replay').onclick = () => ask('drona', { fromStart: true });
ask('drona', { fromStart: true });
