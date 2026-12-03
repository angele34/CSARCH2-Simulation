// Run with: node --test tests/   (Node 22.6+ strips the TypeScript types itself)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nonRestoringDivide } from '../src/core/divider/nonRestoring.ts';
import { InputError, parseOperand, rangeOf } from '../src/utils/bits.ts';
import type { Signedness } from '../src/core/types/trace.ts';

const div = (a: bigint, b: bigint, n: number, m: Signedness = 'unsigned') => nonRestoringDivide(a, b, n, m);

// ---------- Named test cases (these match the README table / screenshots) ----------
test('div-01 normal: 7 / 2 (4-bit unsigned) = 3 R 1', () => {
  const r = div(7n, 2n, 4);
  assert.equal(r.quotientBin, '0011');
  assert.equal(r.remainderBin, '0001');
  assert.equal(r.steps.length, 4);
});
test('div-02 binary input: 0111 / 0010', () => {
  const r = div(parseOperand('0111', 'binary', 4, 'unsigned'), parseOperand('0010', 'binary', 4, 'unsigned'), 4);
  assert.deepEqual([r.quotient, r.remainder], [3n, 1n]);
});
test('div-03 exact: 8 / 4 = 2 R 0 (no final correction needed)', () => {
  const r = div(8n, 4n, 4);
  assert.deepEqual([r.quotient, r.remainder], [2n, 0n]);
});
test('div-04 negative dividend: -7 / 2 (4-bit signed) = -3 R -1', () => {
  const r = div(-7n, 2n, 4, 'signed');
  assert.deepEqual([r.quotient, r.remainder], [-3n, -1n]);
  assert.equal(r.quotientBin, '1101');
  assert.equal(r.remainderBin, '1111');
});
test('div-05 negative divisor: 7 / -2 (4-bit signed) = -3 R 1', () => {
  const r = div(7n, -2n, 4, 'signed');
  assert.deepEqual([r.quotient, r.remainder], [-3n, 1n]);
});
test('div-06 dividend < divisor: 3 / 7 = 0 R 3', () => {
  const r = div(3n, 7n, 4);
  assert.deepEqual([r.quotient, r.remainder], [0n, 3n]);
  assert.ok(r.finalCorrection, 'remainder must be corrected');
});
test('div-07 divide by zero', () => assert.throws(() => div(5n, 0n, 4), InputError));
test('div-08 zero dividend: 0 / 5 = 0 R 0', () => {
  const r = div(0n, 5n, 4);
  assert.deepEqual([r.quotient, r.remainder], [0n, 0n]);
});
test('div-09 both negative: -8 / -3 (4-bit signed) = 2 R -2', () => {
  const r = div(-8n, -3n, 4, 'signed');
  assert.deepEqual([r.quotient, r.remainder], [2n, -2n]);
});
test('div-10 signed overflow: -8 / -1 (4-bit) is rejected', () => assert.throws(() => div(-8n, -1n, 4, 'signed'), /Overflow/));
test('div-11 max unsigned: 15 / 1 = 15 R 0 and 15 / 15 = 1 R 0', () => {
  assert.deepEqual([div(15n, 1n, 4).quotient, div(15n, 1n, 4).remainder], [15n, 0n]);
  assert.deepEqual([div(15n, 15n, 4).quotient, div(15n, 15n, 4).remainder], [1n, 0n]);
});
test('div-12 min signed: -8 / 1 = -8 R 0', () => {
  const r = div(-8n, 1n, 4, 'signed');
  assert.deepEqual([r.quotient, r.remainder], [-8n, 0n]);
});
test('div-13 smallest size: 3 / 2 (2-bit unsigned) = 1 R 1', () => {
  const r = div(3n, 2n, 2);
  assert.deepEqual([r.quotient, r.remainder], [1n, 1n]);
});
test('div-14 dividend out of range: 16 / 2 (4-bit unsigned)', () => assert.throws(() => div(16n, 2n, 4), /out of range/));
test('div-15 64-bit: 2^64-1 / 3', () => {
  const a = (1n << 64n) - 1n;
  const r = div(a, 3n, 64);
  assert.deepEqual([r.quotient, r.remainder], [a / 3n, a % 3n]);
});
test('div-16 beyond 64 bits (128-bit signed)', () => {
  const a = -(10n ** 30n), b = 7n ** 12n;
  const r = div(a, b, 128, 'signed');
  assert.deepEqual([r.quotient, r.remainder], [a / b, a % b]); // BigInt truncates toward zero too
});
test('invalid input rejected by parser', () => {
  assert.throws(() => parseOperand('abc', 'decimal', 8, 'signed'), InputError);
  assert.throws(() => parseOperand('', 'decimal', 8, 'signed'), InputError);
  assert.throws(() => parseOperand('0102', 'binary', 8, 'unsigned'), InputError);
  assert.throws(() => parseOperand('100000000', 'binary', 8, 'unsigned'), InputError); // 9 digits
  assert.throws(() => parseOperand('-5', 'decimal', 8, 'unsigned'), InputError);
  assert.equal(parseOperand('1101', 'binary', 4, 'signed'), -3n);
});
test('bit size below 2 rejected', () => assert.throws(() => div(1n, 1n, 1), InputError));

// ---------- Trace shape ----------
test('7 / 2 trace matches hand calculation', () => {
  const r = div(7n, 2n, 4);
  assert.deepEqual(r.init, { A: '00000', Q: '0111', M: '00010' });
  const q = r.steps.map((s) => s.afterQ0);
  assert.deepEqual(q, [
    { A: '11110', Q: '1110' },
    { A: '11111', Q: '1100' },
    { A: '00001', Q: '1001' },
    { A: '00001', Q: '0011' },
  ]);
  assert.equal(r.finalCorrection, null);
});

// ---------- Exhaustive: every operand pair, bit sizes 2..6, both modes ----------
test('exhaustive agreement with BigInt division', () => {
  let checked = 0;
  for (let n = 2; n <= 6; n++) {
    for (const mode of ['unsigned', 'signed'] as const) {
      const { min, max } = rangeOf(n, mode);
      for (let a = min; a <= max; a++) {
        for (let b = min; b <= max; b++) {
          if (b === 0n) { assert.throws(() => div(a, b, n, mode), InputError); continue; }
          if (mode === 'signed' && a === min && b === -1n) { assert.throws(() => div(a, b, n, mode), InputError); continue; }
          const r = div(a, b, n, mode);
          assert.equal(r.quotient, a / b, `${a}/${b} n=${n} ${mode} quotient`);
          assert.equal(r.remainder, a % b, `${a}/${b} n=${n} ${mode} remainder`);
          assert.equal(r.quotient * b + r.remainder, a, 'Q*M+R = dividend');
          checked++;
        }
      }
    }
  }
  assert.ok(checked > 10000);
});
