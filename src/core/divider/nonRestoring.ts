/**
 * Non-restoring division for unsigned integers, built from n register steps.
 *
 * Registers
 *   A : (n+1) bits, partial remainder, starts at 0
 *   Q : n bits, starts as the dividend, ends as the quotient
 *   M : (n+1) bits, the divisor (the extra bit keeps A's sign bit meaningful)
 *
 * Repeat n times
 *   1. Look at the sign of A (BEFORE shifting).
 *   2. Shift A:Q left by one bit.
 *   3. If A was negative: A = A + M, otherwise A = A - M.
 *   4. If A is now >= 0 set Q0 = 1, otherwise Q0 = 0.
 * After n steps, if A < 0 do one correction: A = A + M.
 * The quotient is in Q and the remainder is in A.
 */
import type { DivisionResult, DivisionStep, Registers } from '../types/trace.ts';
import { InputError, assertBits, mask, rangeOf, toBits } from '../../utils/bits.ts';

export function nonRestoringDivide(dividend: bigint, divisor: bigint, bits: number): DivisionResult {
  assertBits(bits);

  // Operands must fit in n bits unsigned: 0 .. 2^n - 1
  const { min, max } = rangeOf(bits, 'unsigned');
  for (const [name, v] of [['Dividend', dividend], ['Divisor', divisor]] as const) {
    if (v < min || v > max) {
      throw new InputError(`${name} ${v} is out of range for ${bits}-bit unsigned (${min} to ${max}).`);
    }
  }
  if (divisor === 0n) throw new InputError('Division by zero is undefined.');

  const w = bits + 1; // width of A and M
  const wMask = mask(w);
  const isNeg = (a: bigint) => ((a >> BigInt(bits)) & 1n) === 1n; // top bit of the (n+1)-bit A

  let A = 0n;
  let Q = dividend;
  const M = divisor;

  const snap = (): Registers => ({ A: toBits(A, w), Q: toBits(Q, bits) });
  const init = { A: toBits(A, w), Q: toBits(Q, bits), M: toBits(M, w) };

  const steps: DivisionStep[] = [];
  for (let i = 1; i <= bits; i++) {
    const negBefore = isNeg(A);

    // 2. shift A:Q left by one (the top bit of Q moves into A)
    const qTop = (Q >> BigInt(bits - 1)) & 1n;
    A = ((A << 1n) | qTop) & wMask;
    Q = (Q << 1n) & mask(bits);
    const afterShift = snap();

    // 3. add or subtract M depending on the sign A had before the shift
    const operation = negBefore ? 'add' : 'subtract';
    A = (negBefore ? A + M : A - M) & wMask;
    const afterOperation = snap();

    // 4. set Q0
    const q0 = isNeg(A) ? 0 : 1;
    Q |= BigInt(q0);
    const afterQ0 = snap();

    steps.push({
      step: i,
      signBefore: negBefore ? 'negative' : 'non-negative',
      afterShift,
      operation,
      afterOperation,
      q0,
      afterQ0,
      explanation:
        `A was ${negBefore ? 'negative' : 'non-negative'}, so after the shift: A = A ${negBefore ? '+' : '-'} M. ` +
        `A is now ${q0 ? 'non-negative, so Q0 = 1' : 'negative, so Q0 = 0'}.`,
    });
  }

  // Final remainder correction
  let finalCorrection: DivisionResult['finalCorrection'] = null;
  if (isNeg(A)) {
    const before = toBits(A, w);
    A = (A + M) & wMask;
    finalCorrection = {
      before,
      after: toBits(A, w),
      explanation: 'A is negative after the last step, so the remainder is corrected: A = A + M.',
    };
  }

  return {
    bits,
    dividend,
    divisor,
    dividendBin: toBits(dividend, bits),
    divisorBin: toBits(divisor, bits),
    init,
    steps,
    finalCorrection,
    quotient: Q,
    remainder: A,
    quotientBin: toBits(Q, bits),
    remainderBin: toBits(A, bits),
  };
}
