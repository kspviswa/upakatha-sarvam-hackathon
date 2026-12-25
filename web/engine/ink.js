// ink.js: a tiny hand-inked drawing kit. Every shape is an ink underlay plus a flat
// fill whose edges wobble independently, so the line weight varies like a brush pen.
// Deterministic: the same seed always draws the same picture. No dependencies.

export const INK = '#2B1A10';

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

// Catmull-Rom through the points. Repeat a point to get a sharp corner.
export function spline(p, closed = false, step = 7) {
  const n = p.length;
  if (n < 3) return p.map((q) => [...q]);
  const at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  const out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const len = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const k = Math.max(1, Math.round(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t
        + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2
        + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3)));
    }
  }
  if (!closed) out.push([...p[n - 1]]);
  return out;
}

export function ellipse(cx, cy, rx, ry = rx, rot = 0) {
  const n = Math.max(10, Math.round((rx + ry) / 2.4)), out = [];
  const c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}

// A tapered tube along a curve: arms, fingers, strands.
export function tube(points, r0, r1 = r0) {
  const c = spline(points, false, 6), n = c.length, L = [], R = [];
  const nrm = (i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  };
  for (let i = 0; i < n; i++) {
    const r = r0 + (r1 - r0) * (i / (n - 1)), [x, y] = nrm(i);
    L.push([c[i][0] + x * r, c[i][1] + y * r]);
    R.unshift([c[i][0] - x * r, c[i][1] - y * r]);
  }
  const cap = (i, r, dir) => {
    const [x, y] = nrm(i), out = [];
    for (const a of [0.25, 0.5, 0.75]) {
      const t = a * Math.PI;
      out.push([c[i][0] + dir * (x * Math.cos(t) * r + y * Math.sin(t) * r),
        c[i][1] + dir * (y * Math.cos(t) * r - x * Math.sin(t) * r)]);
    }
    return out;
  };
  return [...L, ...cap(n - 1, r1, 1), ...R, ...cap(0, r0, -1)];
}

const f = (n) => (Math.round(n * 10) / 10).toString();

export function toPath(p, closed = true) {
  const n = p.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (n < 3) return 'M' + p.map((q) => q.map(f).join(' ')).join('L');
  let d = '';
  if (closed) {
    const s = mid(p[n - 1], p[0]);
    d = `M${f(s[0])} ${f(s[1])}`;
    for (let i = 0; i < n; i++) {
      const m = mid(p[i], p[(i + 1) % n]);
      d += `Q${f(p[i][0])} ${f(p[i][1])} ${f(m[0])} ${f(m[1])}`;
    }
    return d + 'Z';
  }
  d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < n - 1; i++) {
    const m = mid(p[i], p[i + 1]);
    d += `Q${f(p[i][0])} ${f(p[i][1])} ${f(m[0])} ${f(m[1])}`;
  }
  return d + `L${f(p[n - 1][0])} ${f(p[n - 1][1])}`;
}

let pens = 0; // clip shapes need a name of their own on the page, even when the same thing is drawn twice

export class Pen {
  constructor(seed = 1, { wobble = 0.9, line = 5 } = {}) {
    this.r = rng(seed);
    this.wobble = wobble;
    this.line = line;
    this.out = [];
    this.ids = 0;
    this.uid = `u${(seed >>> 0).toString(36)}_${pens++}`;
  }

  // Slow sideways drift along the outline, like an unsteady wrist.
  shake(p, amp = this.wobble) {
    const n = p.length, k = Math.max(3, Math.round(n / 5)), v = [];
    for (let i = 0; i < k; i++) v.push((this.r() - 0.5) * 2 * amp);
    return p.map(([x, y], i) => {
      const t = (i / n) * k, a = Math.floor(t), u = t - a, e = u * u * (3 - 2 * u);
      const off = v[a % k] * (1 - e) + v[(a + 1) % k] * e;
      const q = p[(i + 1) % n], o = p[(i - 1 + n) % n];
      const d = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
      return [x - ((q[1] - o[1]) / d) * off, y + ((q[0] - o[0]) / d) * off];
    });
  }

  raw(s) { this.out.push(s); return this; }

  // While fn runs, every point goes through map first. Used to turn heads.
  bend(map, fn) {
    const before = this.map;
    this.map = map;
    fn();
    this.map = before;
    return this;
  }

  bent(p) { return this.map ? p.map(this.map) : p; }

  group(attrs, fn) {
    this.raw(`<g ${attrs}>`);
    fn();
    return this.raw('</g>');
  }

  // One or more parts that share a single outline.
  blob(parts, color, w = this.line) {
    const list = (typeof parts[0][0] === 'number' ? [parts] : parts).map((p) => this.bent(p));
    if (w) {
      const d = list.map((p) => toPath(this.shake(p))).join('');
      this.raw(`<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${f(w * 1.7)}" stroke-linejoin="round"/>`);
    }
    list.forEach((p) => this.raw(`<path d="${toPath(this.shake(p))}" fill="${color}"/>`));
    return this;
  }

  flat(p, color, extra = '') { return this.raw(`<path d="${toPath(this.shake(this.bent(p), this.wobble * 0.6))}" fill="${color}" ${extra}/>`); }

  // Draw something, clipped to a shape.
  within(p, fn) {
    const id = `${this.uid}-${this.ids++}`;
    this.raw(`<clipPath id="${id}"><path d="${toPath(this.bent(p))}"/></clipPath>`);
    return this.group(`clip-path="url(#${id})"`, fn);
  }

  // Brush stroke: fat in the middle, tapering at the ends.
  stroke(points, w = this.line, color = INK, taper = 0.35) {
    const c = this.shake(this.bent(spline(points, false, 5)), this.wobble * 0.5), n = c.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / (n - 1);
      const r = (w / 2) * (taper + (1 - taper) * Math.sin(Math.PI * t) ** 0.6) * (0.92 + this.r() * 0.16);
      const x = (-(b[1] - a[1]) / d) * r, y = ((b[0] - a[0]) / d) * r;
      L.push([c[i][0] + x, c[i][1] + y]);
      R.unshift([c[i][0] - x, c[i][1] - y]);
    }
    this.raw(`<path d="${toPath([...L, ...R])}" fill="${color}" stroke="${color}" stroke-width=".8" stroke-linejoin="round"/>`);
    return this;
  }

  dot(x, y, r, color) { return this.flat(ellipse(x, y, r), color); }

  // Scenery in layers, from far to near. Call layer(depth) before drawing each one.
  layer(depth) { (this.layers ??= []).push({ depth, from: this.out.length }); return this; }

  sheets(cls) {
    return this.layers.map(({ depth, from }, i) => ({
      depth,
      svg: `<svg class="${cls}" viewBox="0 0 1000 620" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${this.out.slice(from, this.layers[i + 1]?.from).join('')}</svg>`,
    }));
  }

  toString() { return this.out.join(''); }
}
