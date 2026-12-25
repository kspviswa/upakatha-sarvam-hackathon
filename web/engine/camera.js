// camera.js: a camera operator, not a slideshow. The stage says what to look at; this decides
// how to get there. Pure: the same film gives the same picture at the same moment, every time.
//   - It cuts the way an editor would, for a face that matters, and otherwise moves by hand:
//     it speeds up, slows down and settles, and can follow somebody who is walking.
//   - It is never perfectly still, and never does the same move twice in a row for no reason.
export const WORLD = [1000, 620];
export const FLOOR = 575; // where feet stand
const RATIO = WORLD[1] / WORLD[0], DT = 1 / 60;
const headY = (size = 1) => FLOOR - 221 * size;
const keep = (c, half, max) => Math.max(half, Math.min(max - half, c)); // stay inside the drawing

// ---------- what fits in the picture ----------
// People are { x, size }. Each returns the centre and width of the picture.
export const around = (people, w, cx) => ({ cx, w, cy: Math.min(...people.map((p) => headY(p.size))) - 132 + (w * RATIO) / 2 });
export const wide = () => ({ cx: 500, cy: 310, w: 1000 });
export function group(people) {
  const xs = people.map((p) => p.x), lo = Math.min(...xs), hi = Math.max(...xs);
  return around(people, Math.min(1000, Math.max(660, hi - lo + 380)), (lo + hi) / 2);
}
// Both people, leaning towards the one who is speaking. closer: 0 to 1, as the talk heats up.
export function two(who, to, closer = 0) {
  if (!to) return around([who], 560, who.x);
  const gap = Math.abs(who.x - to.x);
  return around([who, to], Math.min(1000, Math.max(560, gap + 330 - 50 * closer)), (who.x + to.x) / 2 + (who.x - to.x) * 0.07);
}
// One face. others: where everybody else stands, so that nobody is left half in the picture.
export function close(who, others = []) {
  const w = 392 * (who.size || 1) ** 0.5, edge = 92;
  let cx = who.x;
  for (const x of others) {
    if (x > who.x) cx = Math.min(cx, x - edge - w / 2);
    if (x < who.x) cx = Math.max(cx, x + edge + w / 2);
  }
  return { cx: Math.max(who.x - 45, Math.min(who.x + 45, cx)), cy: headY(who.size) + 6, w };
}
// Walking: stay a little ahead of them.
export const follow = (who, turn = 0) => around([who], 640, who.x + turn * 90);

// ---------- how it gets there ----------
// A shot is { t, aim(t), smooth, cut }. smooth: about how many seconds the move takes to settle.
export class Camera {
  constructor() { this.shots = []; this.path = []; }

  shoot(shot) {
    this.shots.push({ smooth: 1, ...shot });
    this.path.length = Math.min(this.path.length, Math.max(0, Math.floor(shot.t / DT)));
  }

  shotAt(t) {
    let i = this.shots.length - 1;
    while (i > 0 && this.shots[i].t > t) i--;
    return this.shots[i];
  }

  // Follows the aim like a hand on a tripod: a spring that never overshoots.
  run(n) {
    for (let i = this.path.length; i <= n; i++) {
      const t = i * DT, shot = this.shotAt(t), aim = shot.aim(t), last = this.path[i - 1];
      const goal = [keep(aim.cx, aim.w / 2, WORLD[0]), keep(aim.cy, (aim.w * RATIO) / 2, WORLD[1]), Math.log(aim.w)];
      if (!last || (shot.cut && last.shot !== shot)) {
        // after a cut the picture is already gently closing in
        this.path.push({ shot, p: [goal[0], goal[1], goal[2] + (last ? 0.05 : 0)], v: [0, 0, last ? -0.02 : 0] });
        continue;
      }
      const w = 4 / shot.smooth, e = Math.exp(-w * DT), p = [], v = [];
      for (let k = 0; k < 3; k++) {
        const d = last.p[k] - goal[k], c = (last.v[k] + w * d) * DT;
        p.push(goal[k] + (d + c) * e);
        v.push((last.v[k] - w * c) * e);
      }
      this.path.push({ shot, p, v });
    }
  }

  // The picture at time t, always inside the drawing. still: only cuts, no movement.
  view(t, still = false) {
    let cx, cy, w;
    if (still) {
      const shot = this.shotAt(t), next = this.shots[this.shots.indexOf(shot) + 1];
      ({ cx, cy, w } = shot.aim(shot.rest ?? (next ? next.t : shot.t + 30)));
    } else {
      const f = Math.max(0, t) / DT, i = Math.floor(f), k = f - i;
      this.run(i + 1);
      const a = this.path[i], b = this.path[i + 1], cut = b.shot !== a.shot && b.shot.cut;
      const p = a.p.map((v, j) => (cut ? v : v + (b.p[j] - v) * k));
      w = Math.exp(p[2]);
      cx = p[0] + w * 0.0032 * (Math.sin(t * 0.83) + 0.6 * Math.sin(t * 1.71 + 1.3));
      cy = p[1] + w * 0.0024 * (Math.sin(t * 0.97 + 2) + 0.6 * Math.sin(t * 1.93));
    }
    w = Math.min(w, WORLD[0]);
    const h = w * RATIO;
    return { cx: keep(cx, w / 2, WORLD[0]), cy: keep(cy, h / 2, WORLD[1]), w, h };
  }
}

// Things further away move less than things near by. Returns a CSS transform for a layer of scenery.
const GROUND = 515; // where the floor meets the wall
export function parallax(depth, { cx, w }) {
  if (!depth) return '';
  const z = (w / WORLD[0]) ** (depth * 0.55), x = (cx - 500) * depth;
  return `translate(${(cx + (x - cx) * z).toFixed(2)}px, ${(GROUND * (1 - z)).toFixed(2)}px) scale(${z.toFixed(4)})`;
}
