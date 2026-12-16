import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, integrate, findDropouts, analyse } from './engine.js';
import { SAMPLES } from './samples.js';
const run = name => analyse(parseCsv(SAMPLES[name]).samples);

test('constant 10 V at 1 A for an hour is 10 Wh and 1000 mAh', () => {
  const r = integrate([{ t: 0, v: 10, a: 1 }, { t: 3600, v: 10, a: 1 }]);
  assert.equal(r.wh, 10); assert.equal(r.mah, 1000);
});
test('bad rows are rejected with a reason, not repaired', () => {
  const { samples, rejected } = parseCsv('t,v,a\n0,5,1\n10,,1\n5,-5,1\n20,5,1\n15,5,1');
  assert.equal(samples.length, 2);
  assert.deepEqual(rejected.map(r => r.reason), ['not three numbers', 'negative reading', 'time went backwards']);
});
test('idle time before and after charging is not a dropout', () => {
  const s = [0, 0, 1, 0, 1, 0, 0].map((a, i) => ({ t: i, v: 5, a }));
  assert.deepEqual(findDropouts(s), [{ from: 3, to: 4 }]);
});
test('a session with no current has no dropouts and scores Poor', () => {
  const s = [0, 1, 2].map(t => ({ t, v: 5, a: 0 }));
  assert.deepEqual(findDropouts(s), []); assert.equal(analyse(s).grade, 'Poor');
});
test('sample sessions land in the expected grades', () => {
  assert.equal(run('Healthy 18 W charge').grade, 'Good');
  assert.equal(run('Loose connector').dropouts.length, 2);
  assert.equal(run('Weak cable').grade, 'Poor');
});
test('too little data gives no grade', () => assert.equal(analyse([]).grade, null));
