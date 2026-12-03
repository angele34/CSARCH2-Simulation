// Run with: node --experimental-strip-types --no-warnings --test tests/divider.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nonRestoringDivide as div } from '../src/core/divider/nonRestoring.ts';
import { InputError, parseOperand } from '../src/utils/bits.ts';

// ---------- Named test cases (these match DIVISION_TEST_CASES.md / the README table) ----------
test('div-01 normal: 7 / 2 (4-bit) = 3 R 1', () => {
  const r = div(7n, 2n, 4);
  assert.equal(r.quotientBin, '0011');
  assert.equal(r.remainderBin, '0001');
  assert.equal(r.steps.length, 4);
});
test('div-02 binary input: 0111 / 0010', () => {
  const r = div(parseOperand('0111', 'binary', 4, 'unsigned'), parseOperand('0010', 'binary', 4, 'unsigned'), 4);
  assert.deepEqual([r.quotient, r.remainder], [3n, 1n]);
});
test('div-03 exact: 8 / 4 = 2 R 0 (A ends negative, so the correction step runs)', () => {
  const r = div(8n, 4n, 4);
  assert.deepEqual([r.quotient, r.remainder], [2n, 0n]);
  assert.ok(r.finalCorrection);
});
test('div-04 dividend < divisor: 3 / 7 = 0 R 3 (needs remainder correction)', () => {
  const r = div(3n, 7n, 4);
  assert.deepEqual([r.quotient, r.remainder], [0n, 3n]);
  assert.ok(r.finalCorrection);
});
test('div-05 zero dividend: 0 / 5 = 0 R 0', () => {
  const r = div(0n, 5n, 4);
  assert.deepEqual([r.quotient, r.remainder], [0n, 0n]);
});
test('div-06 divide by one (max value): 15 / 1 = 15 R 0', () => {
  const r = div(15n, 1n, 4);
  assert.deepEqual([r.quotient, r.remainder], [15n, 0n]);
});
test('div-07 same operands: 15 / 15 = 1 R 0', () => {
  const r = div(15n, 15n, 4);
  assert.deepEqual([r.quotient, r.remainder], [1n, 0n]);
});
test('div-08 smallest size: 3 / 2 (2-bit) = 1 R 1', () => {
  const r = div(3n, 2n, 2);
  assert.deepEqual([r.quotient, r.remainder], [1n, 1n]);
  assert.equal(r.quotientBin, '01');
});
test('div-09 larger: 200 / 13 (8-bit) = 15 R 5', () => {
  const r = div(200n, 13n, 8);
  assert.equal(r.quotientBin, '00001111');
  assert.equal(r.remainderBin, '00000101');
});
test('div-10 64-bit: 2^64-1 / 3', () => {
  const a = (1n << 64n) - 1n;
  const r = div(a, 3n, 64);
  assert.deepEqual([r.quotient, r.remainder], [a / 3n, a % 3n]);
});
test('div-11 beyond 64 bits (128-bit)', () => {
  const a = 10n ** 38n, b = 7n ** 12n;
  const r = div(a, b, 128);
  assert.deepEqual([r.quotient, r.remainder], [a / b, a % b]);
});
test('div-12 error: divide by zero', () => assert.throws(() => div(5n, 0n, 4), /zero/));
test('div-13 error: dividend out of range (16 in 4-bit)', () => assert.throws(() => div(16n, 2n, 4), /out of range/));
test('div-14 error: negative operand is out of range (unsigned only)', () => assert.throws(() => div(-5n, 2n, 4), /out of range/));
test('div-15 error: invalid input rejected by parser', () => {
  assert.throws(() => parseOperand('abc', 'decimal', 8, 'unsigned'), InputError);
  assert.throws(() => parseOperand('', 'decimal', 8, 'unsigned'), InputError);
  assert.throws(() => parseOperand('0102', 'binary', 8, 'unsigned'), InputError);
});
test('div-16 error: binary input longer than the data size', () => {
  assert.throws(() => parseOperand('100000000', 'binary', 8, 'unsigned'), InputError); // 9 digits
});
test('bit size below 2 rejected', () => assert.throws(() => div(1n, 1n, 1), InputError));

// ---------- Trace shape ----------
test('7 / 2 trace matches hand calculation', () => {
  const r = div(7n, 2n, 4);
  assert.deepEqual(r.init, { A: '00000', Q: '0111', M: '00010' });
  assert.deepEqual(r.steps.map((s) => s.afterQ0), [
    { A: '11110', Q: '1110' },
    { A: '11111', Q: '1100' },
    { A: '00001', Q: '1001' },
    { A: '00001', Q: '0011' },
  ]);
  assert.equal(r.finalCorrection, null);
});

// ---------- Exhaustive: every operand pair for 2..8 bits ----------
test('exhaustive agreement with BigInt division', () => {
  let checked = 0;
  for (let n = 2; n <= 8; n++) {
    const max = (1n << BigInt(n)) - 1n;
    for (let a = 0n; a <= max; a++) {
      for (let b = 1n; b <= max; b++) {
        const r = div(a, b, n);
        assert.equal(r.quotient, a / b, `${a}/${b} n=${n} quotient`);
        assert.equal(r.remainder, a % b, `${a}/${b} n=${n} remainder`);
        checked++;
      }
    }
  }
  assert.ok(checked > 10000);
});
