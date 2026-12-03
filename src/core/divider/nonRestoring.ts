import type { DivisionResult, DivisionStep, Registers, Signedness } from '../types/trace.ts';
import { InputError, assertBits, mask, rangeOf, toBits } from '../../utils/bits.ts';

export function nonRestoringDivide(
  dividend: bigint,
  divisor: bigint,
  bits: number,
  mode: Signedness,
): DivisionResult {
  assertBits(bits);

  const { min, max } = rangeOf(bits, mode);
  for (const [name, v] of [['Dividend', dividend], ['Divisor', divisor]] as const) {
    if (v < min || v > max) {
      throw new InputError(`${name} ${v} is out of range for ${bits}-bit ${mode} (${min} to ${max}).`);
    }
  }
  if (divisor === 0n) throw new InputError('Division by zero is undefined.');
  if (mode === 'signed' && dividend === min && divisor === -1n) {
    throw new InputError(`Overflow: ${min} / -1 = ${-min} does not fit in ${bits}-bit signed.`);
  }

  const abs = (v: bigint) => (v < 0n ? -v : v);
  const dMag = mode === 'signed' ? abs(dividend) : dividend; // fits in n bits even for -2^(n-1)
  const vMag = mode === 'signed' ? abs(divisor) : divisor;

  const w = bits + 1; // width of A and M
  const wMask = mask(w);
  const isNeg = (a: bigint) => ((a >> BigInt(bits)) & 1n) === 1n;

  let A = 0n;
  let Q = dMag;
  const M = vMag;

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

    // 3. add or subtract M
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

  const qMag = Q;
  const rMag = A;

  let quotient = qMag;
  let remainder = rMag;
  if (mode === 'signed') {
    if ((dividend < 0n) !== (divisor < 0n)) quotient = -qMag;
    if (dividend < 0n) remainder = -rMag;
  }

  return {
    mode,
    bits,
    dividend,
    divisor,
    dividendBin: toBits(dividend, bits),
    divisorBin: toBits(divisor, bits),
    preparation:
      mode === 'signed'
        ? {
            dividendMagnitudeBin: toBits(dMag, bits),
            divisorMagnitudeBin: toBits(vMag, bits),
            note:
              'Signed mode: divide the magnitudes, then quotient sign = sign(dividend) XOR sign(divisor), ' +
              'and the remainder takes the sign of the dividend.',
          }
        : null,
    init,
    steps,
    finalCorrection,
    quotientMagnitudeBin: toBits(qMag, bits),
    remainderMagnitudeBin: toBits(rMag, bits),
    quotient,
    remainder,
    quotientBin: toBits(quotient, bits),
    remainderBin: toBits(remainder, bits),
  };
}
