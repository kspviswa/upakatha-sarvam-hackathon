import test from 'node:test';
import assert from 'node:assert/strict';
import { Board, kindOf, sketch } from '../web/engine/board.js';
import { skies } from '../web/engine/script.js';

test('the model may be loose with names, and nothing unknown is drawn', () => {
  assert.equal(kindOf('The Server 2'), 'server#2');
  assert.equal(kindOf('k8s'), 'kubernetes');
  assert.equal(kindOf('lentil soup'), null);
  assert.deepEqual(sketch([['soup', 'boils', 'nothing'], null, 'x'], {}, 'text'), []);
  assert.deepEqual(sketch([['part', 'is', 'cross']], {}, 'text'), []); // a box nobody named
});

test('who does what to what becomes drawings, on the words that name them', () => {
  const draw = sketch([['authority', 'signs', 'certificate'], ['image', 'holds', 'code'], ['person', 'holds', 'key'], ['authority', 'is', 'crash']], { authority: 'certificate authority' }, 'The certificate authority signs a certificate.');
  assert.deepEqual(draw.map((d) => d.op), ['put', 'put', 'arrow', 'put', 'put', 'put', 'put', 'arrow']);
  assert.equal(draw[0].label, 'certificate authority');
  assert.equal(draw[2].on, 'sign');
  assert.equal(draw[4].inside, 'image'); // an image can hold code
  assert.equal(draw[6].inside, undefined); // nobody wears a key on their face
});

test('the cloud never gets crowded, and any moment can be drawn on its own', () => {
  const board = new Board();
  ['server', 'laptop', 'cloud', 'phone', 'key', 'lock'].forEach((id, i) => board.push({ draw: sketch([[id, 'sends', 'app']], {}, id), text: id }, i * 3, 2));
  for (let t = 0; t < 20; t += 0.5) {
    const now = board.at(t);
    assert.deepEqual(now, board.at(t));
    assert.ok(now.things.filter((i) => i.o === 1).length <= 5);
    for (const i of now.things) assert.ok([i.x, i.y, i.s].every(Number.isFinite));
  }
});

test('the camera stays up between two pictures, and stays down for one short line', () => {
  const say = (n, drawn) => ({ do: 'say', text: 'word '.repeat(n).trim(), ...(drawn && { draw: [{ op: 'put', id: 'key' }] }) });
  const beats = [say(5), say(5, true), say(5), say(5), say(9, true), say(3), say(9, true), say(4)];
  skies(beats);
  assert.deepEqual(beats.map((b) => !!b.sky), [false, false, false, false, true, true, true, false]);
});
