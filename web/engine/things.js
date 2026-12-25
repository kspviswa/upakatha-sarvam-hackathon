// things.js: everything that can appear in a vision, drawn with the same pen as the characters.
// Each thing sits around 0,0 and fits in a box of about 120 by 120. about: what the model is told
// it stands for. The model only ever picks names from this list; it never draws.
import { Pen, spline, ellipse, tube, hash, INK } from './ink.js';

const RED = '#C8303A', GOLD = '#F6B21A', TEAL = '#17918C', BLUE = '#3E8FD0', SKY = '#A8D8EA', PINK = '#EC7FA6', GREEN = '#3F9F5F', RICE = '#FFF6E2', GREY = '#B9C2CC', DARK = '#3A2A5C', WOOD = '#B4692C', PLUM = '#7A3B90';
const box = (x0, y0, x1, y1) => spline([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap((q) => [q, q]), true, 9);
const soft = (x0, y0, x1, y1, r = 10) => spline([[x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r]], true, 7);
const lines = (p, x0, x1, ys, c = GREY, w = 4) => ys.forEach((y, i) => p.stroke([[x0, y], [x1 - (i % 3 === 2 ? (x1 - x0) * 0.35 : 0), y]], w, c, 0.8));
const cube = (p, x, y, s, c, side, top) => {
  p.blob([box(x - s, y - s * 0.5, x + s * 0.5, y + s)], c, 3.6);
  p.blob(spline([[x - s, y - s * 0.5], [x - s * 0.45, y - s], [x + s, y - s], [x + s * 0.5, y - s * 0.5]].flatMap((q) => [q, q]), true, 8), top, 3.6);
  p.blob(spline([[x + s * 0.5, y - s * 0.5], [x + s, y - s], [x + s, y + s * 0.5], [x + s * 0.5, y + s]].flatMap((q) => [q, q]), true, 8), side, 3.6);
};
const crate = (p, x0, y0, x1, y1, c, dark, n = 5) => { p.blob(box(x0, y0, x1, y1), c, 4); for (let i = 1; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n; p.stroke([[x, y0 + 6], [x, y1 - 6]], 4, dark, 0.9); } };
const key = (p, c, x = 0, y = 0, s = 1) => {
  p.blob([ellipse(x - 28 * s, y, 23 * s, 23 * s), box(x - 10 * s, y - 6 * s, x + 50 * s, y + 6 * s), box(x + 24 * s, y + 2 * s, x + 33 * s, y + 20 * s), box(x + 41 * s, y + 2 * s, x + 50 * s, y + 24 * s)], c, 4);
  p.blob(ellipse(x - 28 * s, y, 9 * s), RICE, 3.4);
};
const padlock = (p, open, c = GOLD) => {
  p.blob(tube(open ? [[-20, -4], [-20, -34], [-2, -50], [18, -42], [22, -30]] : [[-20, 0], [-20, -28], [0, -46], [20, -28], [20, 0]], 6), GREY, 4);
  p.blob(soft(-34, -8, 34, 46, 9), c, 5); p.blob(ellipse(0, 14, 7), INK, 0); p.stroke([[0, 14], [0, 32]], 8, INK, 0.9);
};
const paper = (p, c = RICE) => { p.blob(spline([[-36, -50], [18, -50], [38, -30], [38, 50], [-36, 50]].flatMap((q) => [q, q]), true, 9), c, 5); p.blob(spline([[18, -50], [18, -30], [38, -30]].flatMap((q) => [q, q]), true, 6), GREY, 3.4); };
const envelope = (p, c = RICE) => { p.blob(box(-50, -32, 50, 34), c, 5); p.stroke([[-47, -28], [0, 8], [47, -28]], 5, INK, 0.8); };
const person = (p, x, y, s, c, skin = '#D9A066') => {
  p.blob(spline([[x - 30 * s, y + 46 * s], [x - 30 * s, y + 46 * s], [x - 26 * s, y + 14 * s], [x, y + 4 * s], [x + 26 * s, y + 14 * s], [x + 30 * s, y + 46 * s], [x + 30 * s, y + 46 * s]], true, 7), c, 4.4);
  p.blob(ellipse(x, y - 18 * s, 21 * s, 23 * s), skin, 4.4);
  p.blob(spline([[x - 22 * s, y - 20 * s], [x - 18 * s, y - 40 * s], [x + 4 * s, y - 46 * s], [x + 21 * s, y - 34 * s], [x + 22 * s, y - 20 * s], [x + 8 * s, y - 30 * s], [x - 10 * s, y - 29 * s]], true, 6), INK, 0);
  for (const k of [-8, 8]) p.dot(x + k * s, y - 15 * s, 2.8 * s, INK); p.stroke([[x - 6 * s, y - 6 * s], [x, y - 3 * s], [x + 6 * s, y - 6 * s]], 3, INK, 0.4);
};
const slab = (p, y, c = '#6E7FA8') => { p.blob(soft(-44, y - 14, 44, y + 14, 6), c, 4.4); p.dot(-30, y, 4.4, GOLD); p.dot(-17, y, 4.4, '#7BE0A0'); p.stroke([[4, y], [32, y]], 5, DARK, 0.9); };
const cloud = (p, c = '#FFFFFF') => p.blob([ellipse(-26, 10, 28, 23), ellipse(0, -10, 32, 30), ellipse(30, 8, 26, 22), box(-30, 8, 34, 32)], c, 5);
const grid = (p, n, s, sizes) => { for (let i = 0; i < n * n; i++) { const x = ((i % n) - (n - 1) / 2) * s, y = (Math.floor(i / n) - (n - 1) / 2) * s; p.dot(x, y, sizes(i), [RED, GOLD, TEAL, BLUE, PINK][(i * 7) % 5]); } };

export const THINGS = {
  laptop: { about: 'a computer somebody works on', draw(p) { p.blob(soft(-42, -44, 42, 20, 7), DARK, 5); p.blob(box(-34, -36, 34, 12), SKY, 0); lines(p, -26, 16, [-26, -14, -2], TEAL); p.blob(spline([[-44, 22], [44, 22], [58, 40], [-58, 40]].flatMap((q) => [q, q]), true, 9), GREY, 5); } },
  server: { about: 'a server, a machine that runs programs', draw(p) { for (const y of [-34, 0, 34]) slab(p, y); } },
  machines: { about: 'many machines working together, a cluster', draw(p) { for (const [x, y, s] of [[-32, -14, 0.52], [32, -14, 0.52], [0, 18, 0.62]]) p.group(`transform="translate(${x} ${y}) scale(${s})"`, () => { for (const k of [-34, 0, 34]) slab(p, k); }); } },
  phone: { about: 'a mobile phone', draw(p) { p.blob(soft(-27, -52, 27, 52, 11), DARK, 5); p.blob(box(-20, -40, 20, 34), SKY, 0); p.dot(0, 43, 4, GREY); for (let i = 0; i < 4; i++) p.blob(soft(-14 + (i % 2) * 16, -32 + (i >> 1) * 18, -2 + (i % 2) * 16, -20 + (i >> 1) * 18, 3), [RED, GOLD, GREEN, PINK][i], 2.4); } },
  cloud: { about: 'the cloud, somebody else\'s computers', draw(p) { cloud(p); } },
  internet: { about: 'the internet, the open network', draw(p) { p.blob(ellipse(0, 0, 46), BLUE, 5); for (const k of [18, 40]) p.stroke(ellipse(0, 0, k, 45).concat([[k, 0]]), 3.4, RICE, 0.9); for (const y of [-20, 0, 20]) p.stroke([[-Math.sqrt(2000 - y * y), y], [Math.sqrt(2000 - y * y), y]], 3.4, RICE, 0.9); } },
  database: { about: 'a database, where data is kept', draw(p) { p.blob([box(-38, -32, 38, 34), ellipse(0, 34, 38, 13)], TEAL, 5); for (const y of [-10, 14]) p.stroke([[-37, y - 2], [0, y + 11], [37, y - 2]], 4, INK, 0.9); p.blob(ellipse(0, -32, 38, 13), '#7CCBC4', 5); } },
  app: { about: 'an application, a program people use', draw(p) { p.blob(soft(-46, -40, 46, 40, 8), RICE, 5); p.blob(box(-44, -38, 44, -20), RED, 0); for (const [x, c] of [[-34, GOLD], [-22, RICE], [-10, SKY]]) p.dot(x, -29, 4, c); p.blob(spline([[0, 30], [-24, 6], [-16, -8], [0, 0], [16, -8], [24, 6]], true, 6), PINK, 3.6); } },
  code: { about: 'source code, instructions for a computer', draw(p) { p.blob(soft(-46, -44, 46, 44, 7), DARK, 5); p.stroke([[-18, -18], [-32, 0], [-18, 18]], 7, GOLD, 0.8); p.stroke([[18, -18], [32, 0], [18, 18]], 7, GOLD, 0.8); p.stroke([[8, -24], [-8, 24]], 7, PINK, 0.8); } },
  container: { about: 'a container, an app sealed with everything it needs', draw(p) { crate(p, -54, -30, 54, 32, BLUE, '#24639A', 7); p.blob(soft(-14, -13, 14, 13, 4), RICE, 3); p.dot(0, 0, 6, RED); } },
  containers: { about: 'several containers', draw(p) { crate(p, -56, 6, -2, 40, RED, '#8E1F28', 4); crate(p, 2, 6, 56, 40, BLUE, '#24639A', 4); crate(p, -28, -32, 28, 2, GOLD, '#B9780F', 4); } },
  docker: { about: 'Docker, the tool that packs and runs containers (a whale carrying boxes)', draw(p) {
    for (const [x, y, c] of [[-30, -10, RED], [-10, -10, GOLD], [10, -10, GREEN], [-20, -29, GOLD], [0, -29, PINK]]) p.blob(box(x - 9, y - 9, x + 9, y + 9), c, 3);
    p.blob(spline([[-56, 2], [-56, 2], [26, 2], [40, -8], [38, -26], [50, -18], [62, -26], [58, -6], [48, 8], [36, 34], [4, 46], [-34, 42], [-54, 22]], true, 7), BLUE, 5); p.dot(-34, 17, 4, INK); p.stroke([[-48, 28], [-36, 32], [-26, 28]], 3.4, INK, 0.4); } },
  image: { about: 'an image, a frozen copy that containers are started from', draw(p) { for (const [y, c] of [[26, TEAL], [8, GOLD], [-10, PINK]]) p.blob(spline([[0, y - 24], [52, y], [0, y + 24], [-52, y]].flatMap((q) => [q, q]), true, 9), c, 4.4); } },
  kubernetes: { about: 'Kubernetes, which keeps containers running (a ship\'s wheel)', draw(p) {
    for (let k = 0; k < 7; k++) { const t = k * 0.8976 - 1.571, c = Math.cos(t), s = Math.sin(t); p.blob(tube([[c * 10, s * 10], [c * 30, s * 30], [c * 54, s * 54]], 5), GOLD, 3.6); }
    p.blob([ellipse(0, 0, 40)], BLUE, 5); p.blob(ellipse(0, 0, 28), RICE, 3.6);
    for (let k = 0; k < 7; k++) { const t = k * 0.8976 - 1.571; p.stroke([[Math.cos(t) * 8, Math.sin(t) * 8], [Math.cos(t) * 28, Math.sin(t) * 28]], 6, BLUE, 0.9); } p.blob(ellipse(0, 0, 10), GOLD, 3.6); } },
  pod: { about: 'a pod, one running copy of an app', draw(p) { p.blob(soft(-46, -32, 46, 32, 30), '#BFE3C6', 5); cube(p, -17, 3, 15, BLUE, '#24639A', SKY); cube(p, 19, 3, 15, GOLD, '#B9780F', '#FBE07A'); } },
  document: { about: 'a document or a page of text', draw(p) { paper(p); lines(p, -24, 26, [-22, -6, 10, 26]); } },
  documents: { about: 'a pile of documents, somebody\'s own data', draw(p) { for (const [x, y] of [[-14, 8], [0, 0]]) p.group(`transform="translate(${x} ${y})"`, () => paper(p)); lines(p, -24, 26, [-22, -6, 10, 26]); } },
  library: { about: 'all the books, a huge amount of text to learn from', draw(p) { [[-46, RED, 60], [-28, GOLD, 72], [-10, TEAL, 54], [8, PINK, 76], [26, BLUE, 62]].forEach(([x, c, h]) => { p.blob(box(x, 40 - h, x + 17, 40), c, 4); p.stroke([[x + 4, 52 - h], [x + 13, 52 - h]], 3.4, RICE, 0.9); }); p.blob(box(-54, 40, 52, 50), WOOD, 4); } },
  words: { about: 'words or tokens, the pieces an AI reads and writes', draw(p) { for (const [x, y, w, c] of [[-50, -34, 44, GOLD], [0, -34, 50, PINK], [-50, -8, 60, SKY], [16, -8, 34, '#BFE3C6'], [-50, 18, 34, PINK], [-10, 18, 60, GOLD]]) { p.blob(soft(x, y, x + w, y + 21, 6), c, 3.4); p.stroke([[x + 9, y + 11], [x + w - 9, y + 11]], 4.4, INK, 0.8); } } },
  numbers: { about: 'exact numbers, a table of precise values', draw(p) { p.blob(soft(-46, -46, 46, 46, 7), RICE, 5); grid(p, 5, 17, (i) => 2.6 + ((i * 37) % 11) * 0.48); } },
  rounded_numbers: { about: 'rounded numbers, less exact but smaller', draw(p) { p.blob(soft(-32, -32, 32, 32, 7), RICE, 5); grid(p, 3, 19, (i) => (i % 2 ? 4 : 7)); } },
  big_model: { about: 'a large AI model, heavy and slow to move', draw(p) { cube(p, 0, 0, 50, PLUM, '#532466', '#A66BBB'); for (let i = 0; i < 9; i++) p.dot(-36 + (i % 3) * 20, -10 + Math.floor(i / 3) * 20, 5, GOLD); } },
  small_model: { about: 'a small AI model, light enough for a phone', draw(p) { cube(p, 0, 6, 27, PLUM, '#532466', '#A66BBB'); for (let i = 0; i < 4; i++) p.dot(-19 + (i % 2) * 14, 5 + (i >> 1) * 14, 4, GOLD); } },
  brain: { about: 'an AI model thinking', draw(p) { p.blob([ellipse(-18, -8, 27, 31), ellipse(18, -8, 27, 31), ellipse(-14, 18, 23, 19), ellipse(16, 18, 23, 19)], PINK, 5); p.stroke([[0, -36], [2, 0], [0, 34]], 4.4, '#9C2550', 0.7); for (const s of [-1, 1]) { p.stroke([[s * 34, -14], [s * 20, -20], [s * 14, -8]], 4, '#9C2550', 0.5); p.stroke([[s * 30, 12], [s * 18, 6], [s * 12, 18]], 4, '#9C2550', 0.5); } } },
  robot: { about: 'an AI agent that does things by itself', draw(p) { p.stroke([[0, -34], [0, -50]], 5, INK, 0.9); p.blob(ellipse(0, -52, 6), RED, 3); p.blob(soft(-32, -36, 32, 8, 11), GREY, 5); for (const x of [-13, 13]) { p.blob(ellipse(x, -16, 8), RICE, 3); p.dot(x, -16, 3.6, INK); } p.stroke([[-9, -1], [9, -1]], 4, INK, 0.7); p.blob(soft(-25, 12, 25, 48, 8), TEAL, 5); for (const s of [-1, 1]) p.blob(tube([[s * 27, 20], [s * 42, 26], [s * 46, 40]], 5), GREY, 3.6); } },
  chip: { about: 'a chip, the hardware that does the sums', draw(p) { for (const k of [-22, 0, 22]) { p.stroke([[k, -48], [k, 48]], 7, GREY, 0.95); p.stroke([[-48, k], [48, k]], 7, GREY, 0.95); } p.blob(soft(-34, -34, 34, 34, 5), '#2F6B4F', 5); p.blob(box(-17, -17, 17, 17), GOLD, 3.6); } },
  gear: { about: 'work being done, a process running', draw(p) { const pts = []; for (let i = 0; i < 8; i++) for (const [d, r] of [[-0.24, 35], [-0.15, 49], [0.15, 49], [0.24, 35]]) { const t = (i / 8) * Math.PI * 2 + d; pts.push([Math.cos(t) * r, Math.sin(t) * r], [Math.cos(t) * r, Math.sin(t) * r]); } p.blob(spline(pts, true, 4), GREY, 5); p.blob(ellipse(0, 0, 14), RICE, 4); } },
  part: { about: 'any other part: a plain box, with its name under it', draw(p) { cube(p, -3, 4, 40, GOLD, '#D98A12', '#FFD773'); } },
  tool: { about: 'a tool that a program can use', draw(p) { p.blob([tube([[-30, 36], [0, 6], [20, -14]], 9), ellipse(26, -22, 20)], GREY, 5); p.blob(spline([[24, -26], [38, -48], [50, -36]].flatMap((q) => [q, q]), true, 6), RICE, 0); } },
  magnifier: { about: 'searching, looking something up', draw(p) { p.blob(tube([[16, 16], [32, 32], [46, 46]], 8), WOOD, 4.4); p.blob(ellipse(-8, -10, 34), GOLD, 5); p.blob(ellipse(-8, -10, 24), '#D9F0F7', 3.4); p.stroke([[-22, -14], [-16, -24], [-6, -27]], 4.4, '#FFFFFF', 0.4); } },
  map_of_meaning: { about: 'a map where things with similar meaning lie close together', draw(p) { p.blob(soft(-48, -46, 48, 46, 6), RICE, 5); for (const [x, y, c] of [[-28, -24, RED], [-16, -30, RED], [-20, -14, RED], [24, -18, TEAL], [34, -26, TEAL], [20, -30, TEAL], [-4, 24, GOLD], [8, 30, GOLD], [10, 16, GOLD]]) p.blob(ellipse(x, y, 6), c, 2.6); } },
  key: { about: 'a secret key or password', draw(p) { key(p, GOLD); } },
  public_key: { about: 'a public key, which anybody may have', draw(p) { key(p, '#5CC27A'); } },
  private_key: { about: 'a private key, which its owner never shows', draw(p) { key(p, RED); } },
  lock: { about: 'locked, encrypted', draw(p) { padlock(p, false); } },
  open_lock: { about: 'unlocked, open to everybody', draw(p) { padlock(p, true); } },
  certificate: { about: 'a certificate, a signed proof of who somebody is', draw(p) { p.blob(soft(-52, -38, 52, 30, 5), RICE, 5); lines(p, -36, 36, [-22, -8, 6]); for (const s of [-1, 1]) p.blob(spline([[22 + s * 2, 22], [22 + s * 15, 50], [22 + s * 5, 45], [22, 32]], true, 6), RED, 3); p.blob(ellipse(22, 20, 15), GOLD, 4); } },
  authority: { about: 'an authority everybody trusts, who vouches for others', draw(p) { p.blob(spline([[-52, -14], [0, -48], [52, -14]].flatMap((q) => [q, q]), true, 9), GOLD, 5); for (const x of [-34, -11, 12, 35]) p.blob(box(x - 6, -12, x + 5, 30), RICE, 3.6); p.blob(box(-52, 30, 52, 44), GOLD, 4.4); p.blob(ellipse(0, -26, 7), RED, 3); } },
  letter: { about: 'a message or a request', draw(p) { envelope(p); } },
  locked_letter: { about: 'an encrypted message nobody else can read', draw(p) { envelope(p, SKY); p.group('transform="translate(0 6) scale(.58)"', () => padlock(p, false)); } },
  signature: { about: 'a signature that proves who sent it', draw(p) { paper(p); lines(p, -24, 26, [-24, -10]); p.stroke([[-26, 28], [-14, 12], [-8, 32], [2, 14], [10, 30], [28, 20]], 5, BLUE, 0.4); } },
  thief: { about: 'an attacker, somebody up to no good', draw(p) { person(p, 0, 2, 1.05, DARK); p.blob(spline([[-24, -28], [24, -28], [24, -12], [8, -10], [0, -15], [-8, -10], [-24, -12]], true, 6), INK, 0); for (const x of [-9, 9]) p.blob(ellipse(x, -19, 5, 4), RICE, 0); } },
  person: { about: 'one user', draw(p) { person(p, 0, 2, 1.05, TEAL); } },
  people: { about: 'many users', draw(p) { person(p, -32, -6, 0.7, PINK, '#B9764A'); person(p, 32, -6, 0.7, GOLD, '#EDBE8C'); person(p, 0, 10, 0.86, TEAL); } },
  shield: { about: 'protection, safety', draw(p) { p.blob(spline([[0, -50], [22, -40], [44, -38], [42, 4], [24, 34], [0, 50], [-24, 34], [-42, 4], [-44, -38], [-22, -40]], true, 7), TEAL, 5); p.stroke([[-18, 0], [-4, 15], [20, -16]], 9, RICE, 0.7); } },
  door: { about: 'an entrance to a system, an endpoint', draw(p) { p.blob(spline([[-34, 48], [-34, 48], [-34, -20], [0, -50], [34, -20], [34, 48], [34, 48]], true, 8), GOLD, 5); p.blob(spline([[-23, 48], [-23, 48], [-23, -14], [0, -36], [23, -14], [23, 48], [23, 48]], true, 8), WOOD, 4); p.blob(ellipse(12, 12, 4), GOLD, 2.4); } },
  ticket: { about: 'a pass or access token with limited use', draw(p) { p.blob(box(-52, -26, 52, 28), PINK, 5); for (const y of [-16, -4, 8, 20]) p.dot(18, y, 3, INK); lines(p, -40, 6, [-10, 6], RICE, 5); } },
  chat: { about: 'a chat, a question and an answer', draw(p) { p.blob(spline([[-50, -40], [20, -40], [28, -30], [28, -6], [20, 2], [-24, 2], [-38, 16], [-36, 2], [-50, 0]], true, 7), SKY, 4.4); p.blob(spline([[-12, 4], [46, 4], [52, 12], [52, 32], [44, 38], [40, 50], [28, 39], [-8, 39], [-16, 30]], true, 7), GOLD, 4.4); lines(p, -38, 14, [-26, -13], INK, 3.6); lines(p, -2, 40, [17, 27], INK, 3.6); } },
  clock: { about: 'time, waiting, or something that expires', draw(p) { p.blob(ellipse(0, 0, 44), RICE, 6); p.stroke([[0, 0], [0, -28]], 7, INK, 0.9); p.stroke([[0, 0], [20, 10]], 7, RED, 0.9); p.dot(0, 0, 5, INK); } },
  fast: { about: 'speed', draw(p) { p.blob(spline([[8, -52], [-32, 8], [-4, 8], [-12, 50], [34, -14], [6, -14]].flatMap((q) => [q, q]), true, 8), GOLD, 5); } },
  crash: { about: 'something broke or stopped', draw(p) { const pts = []; for (let i = 0; i < 18; i++) { const t = (i / 18) * Math.PI * 2, r = i % 2 ? 26 : 50; pts.push([Math.cos(t) * r, Math.sin(t) * r], [Math.cos(t) * r, Math.sin(t) * r]); } p.blob(spline(pts, true, 6), '#F2664F', 5); p.stroke([[0, -20], [0, 6]], 10, RICE, 0.8); p.dot(0, 19, 6, RICE); } },
  tick: { about: 'it works, correct', draw(p) { p.blob(ellipse(0, 0, 42), GREEN, 5); p.stroke([[-20, 2], [-5, 18], [22, -16]], 11, RICE, 0.7); } },
  cross: { about: 'it does not work, wrong', draw(p) { p.blob(ellipse(0, 0, 42), RED, 5); p.stroke([[-16, -16], [16, 16]], 11, RICE, 0.8); p.stroke([[16, -16], [-16, 16]], 11, RICE, 0.8); } },
  question: { about: 'nobody knows, a doubt', draw(p) { p.blob(ellipse(0, 0, 42), GOLD, 5); p.stroke([[-14, -12], [-6, -26], [12, -22], [12, -6], [0, 4], [0, 12]], 8, INK, 0.7); p.dot(0, 25, 5, INK); } },
};

const drawn = new Map();
// The drawing itself, around 0,0, without an <svg> of its own.
export function thing(id) {
  if (!drawn.has(id)) { const p = new Pen(hash(id), { wobble: 0.9, line: 5 }); THINGS[id].draw(p); drawn.set(id, p.toString()); }
  return drawn.get(id);
}
