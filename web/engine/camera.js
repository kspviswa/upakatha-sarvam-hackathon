// camera.js: the script says whose face matters (focus), and this turns it into framing and
// movement. Pure functions: nothing here touches the page, so it can all be tested.
export const WORLD = [1000, 620];
export const FLOOR = 575; // where feet stand
const RATIO = WORLD[1] / WORLD[0];
const headY = (size = 1) => FLOOR - 221 * size;

const WIDE = { key: 'all', cx: 500, cy: 310, w: 1000 };

// who and to are { id, x, size, turn }. Returns the centre and width of the picture.
export function frame(focus, who, to) {
  if (focus === 'listener' && to) return close(to);
  if (focus === 'speaker') return close(who);
  if (focus === 'idea') return { ...close(who), key: `idea:${who.id}`, from: { cx: who.x, cy: 365, w: 640 } };
  if (focus === 'both' && to) {
    const w = Math.min(1000, Math.max(640, Math.abs(who.x - to.x) + 330));
    const top = Math.min(headY(who.size), headY(to.size)) - 150;
    return { key: `both:${[who.id, to.id].sort()}`, cx: (who.x + to.x) / 2, cy: top + (w * RATIO) / 2, w };
  }
  return WIDE;
}

// Off-centre, with room on the side they are looking towards.
const close = (a) => ({ key: `close:${a.id}`, cx: a.x + (a.turn || 0) * 18, cy: headY(a.size) + 2, w: 400 * (a.size || 1) ** 0.5, tight: true });

// Two tight shots in a row cut. Everything else glides.
export function nextShot(prev, framing, t, seconds) {
  if (prev && prev.key === framing.key) return null;
  const cut = !prev || (prev.tight && framing.tight && !framing.from);
  return { ...framing, t, glide: cut ? 0 : 0.8, push: framing.from ? seconds : 0 };
}

const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mix = (a, b, k) => ({ cx: a.cx + (b.cx - a.cx) * k, cy: a.cy + (b.cy - a.cy) * k, w: a.w + (b.w - a.w) * k });

function hold(shot, t, still) {
  if (still) return shot;
  if (shot.push) return mix(shot.from, shot, ease((t - shot.t) / shot.push));
  return { cx: shot.cx, cy: shot.cy, w: shot.w * (1 - 0.045 * Math.min(1, (t - shot.t) / 9)) }; // slow drift
}

// What the camera sees at time t, kept inside the picture. still: no movement, only cuts.
export function view(shots, t, still = false) {
  let i = shots.length - 1;
  while (i > 0 && shots[i].t > t) i--;
  const shot = shots[i];
  let v = hold(shot, t, still);
  if (!still && i && shot.glide && t < shot.t + shot.glide) v = mix(hold(shots[i - 1], shot.t), v, ease((t - shot.t) / shot.glide));
  const w = Math.min(v.w, WORLD[0]), h = w * RATIO;
  const keep = (c, half, max) => Math.max(half, Math.min(max - half, c));
  return { cx: keep(v.cx, w / 2, WORLD[0]), cy: keep(v.cy, h / 2, WORLD[1]), w, h };
}
