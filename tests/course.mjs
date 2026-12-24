import assert from 'node:assert/strict';
import { decode, complete, built, portable, validLink } from '../src/course.js';
import { navigation } from '../src/navigation.js';
import { front, v } from '../src/shapes.js';
const d = decode();
assert.equal(d.done, 0);
assert.equal(built(d), 1);
assert(!complete(d, 0));
Object.assign(d, { name: 'Вика', planet: 'Мята' });
for (let i = 0; i < 6; i++) {
  assert(!complete(d, i + 1));
  assert(complete(d, i));
  assert(!complete(d, i));
  assert.equal(built(d), Math.min(6, i + 2));
  assert.equal(d.decor, (1 << Math.min(5, i + 1)) - 1);
  assert.deepEqual(decode(portable(d)), d);
}
const old = decode({
  name: 'Ира',
  grade: '11',
  links: { 0: 'javascript:1', 1: 'https://example.org/' },
  best: 4.7,
  seen: [1, 2, 2, 3, 7, -1],
  palette: 2,
  hair: -1,
  night: true,
});
assert.equal(old.done, 0);
assert.equal(built(old), 6);
assert.deepEqual(old.seen, [1, 2, 3]);
assert.equal(old.hair, 0);
assert.deepEqual(old.links, { 1: 'https://example.org/' });
assert(!validLink('http://account:secret@host.test'));
assert(!validLink('data:text/html,hi'));
assert.throws(() => decode({ version: 3, done: 7 }));
assert.throws(() => decode({ version: 2, done: -1 }));
assert.equal(decode({ version: 2, done: 2, decor: 31 }).decor, 3);
const obstacle = { n: front, size: 0.91 };
const nav = navigation([obstacle]),
  edge = v(0.15, 0, 1).normalize();
assert(nav.free(edge));
obstacle.size = 1.885;
nav.refresh();
assert(!nav.free(edge));
console.log('OK · order, one reward per module, copies, old data, bounds, links, rebuilt collision');
