import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compute } from '../src/core/arithmetic/compute.ts';

const base = { operation: 'divide', notation: 'decimal', signedness: 'unsigned', bitsText: '4', a: '7', b: '2' } as const;

test('compute divide happy path', () => {
  const o = compute(base);
  assert.equal(o.kind, 'divide');
  if (o.kind === 'divide') {
    assert.equal(o.data.quotientDecimal, '3');
    assert.equal(o.data.remainderDecimal, '1');
    assert.equal(o.data.rows.length, 1 + 4 * 3);
    assert.equal(o.data.rows[0].step, 'Init');
  }
});
test('compute divide: binary input', () => {
  const o = compute({ ...base, notation: 'binary', a: '0111', b: '0010' });
  assert.ok(o.kind === 'divide' && o.data.quotientDecimal === '3' && o.data.remainderDecimal === '1');
});
test('compute divide ignores the signed toggle (division is unsigned only)', () => {
  const o = compute({ ...base, signedness: 'signed', a: '12', b: '5' }); // 12 would be out of range for 4-bit signed
  assert.ok(o.kind === 'divide' && o.data.quotientDecimal === '2' && o.data.remainderDecimal === '2');
});
test('compute divide: negative decimal is an error', () => {
  assert.equal(compute({ ...base, a: '-7' }).kind, 'error');
});
test('compute divide: errors are returned, not thrown', () => {
  const errs = [
    { ...base, b: '0' }, { ...base, a: '99' }, { ...base, a: 'abc' }, { ...base, bitsText: '1' },
    { ...base, bitsText: '' }, { ...base, notation: 'binary', a: '10101' },
  ] as const;
  for (const e of errs) assert.equal(compute(e).kind, 'error', JSON.stringify(e));
});
test('multiply is still a placeholder error', () => assert.equal(compute({ ...base, operation: 'multiply' }).kind, 'error'));
