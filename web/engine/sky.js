// sky.js: where the camera goes when somebody explains. A cloud to draw in, high above the scene.
import { Pen, ellipse, rng } from './ink.js';

const svg = (cls, art) => `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 620" width="1000" height="620" aria-hidden="true">${art}</svg>`;
const bank = (p, y, r, colour, seed) => { const k = rng(seed), list = []; for (let x = -40; x < 1060; x += r * 1.15) list.push(ellipse(x, y + k() * r * 0.4, r * (0.8 + k() * 0.4), r * (0.62 + k() * 0.25))); p.blob(list, colour, 5); };

export function sky() {
  const p = new Pen(71, { wobble: 1.4, line: 5 }), r = rng(8);
  p.raw('<defs><linearGradient id="above" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A1F66"/><stop offset=".6" stop-color="#6B4FA8"/><stop offset="1" stop-color="#E08AA8"/></linearGradient></defs><rect x="-10" y="-10" width="1020" height="700" fill="url(#above)"/>');
  for (let i = 0; i < 60; i++) p.raw(`<circle cx="${(r() * 1000).toFixed(0)}" cy="${(r() * 460).toFixed(0)}" r="${(1.2 + r() * 2.6).toFixed(1)}" fill="#FFE9B0" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`);
  // the cloud: a ring of puffs around a wide, quiet middle
  const puffs = [ellipse(500, 232, 400, 176)];
  for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2; puffs.push(ellipse(500 + Math.cos(a) * 372, 232 + Math.sin(a) * 140, 88 + (i % 3) * 13, 66 + (i % 4) * 7)); }
  p.blob(puffs, '#FFFAEE', 6);
  const front = new Pen(72, { wobble: 1.4, line: 5 });
  bank(front, 640, 74, '#CDB6EE', 3); bank(front, 668, 66, '#F3E9FF', 4);
  return { back: svg('sky-back', p), front: svg('sky-front', front) };
}
