import type {
  MultiplicationInput,
  MultiplicationResult,
  MultiplicationStep,
} from '../types/multiplier.ts';
import {
  fromTwosComplement,
  parseOperand,
  toTwosComplement,
} from '../../utils/bitHelpers.ts';

/**
 * Performs k-bit two's complement binary addition on two k-bit binary strings,
 * discarding any carry out beyond k bits.
 *
 * @param binA - First k-bit binary string
 * @param binB - Second k-bit binary string
 * @param width - Bit width k
 * @returns Resulting k-bit binary string
 */
function addBinary(binA: string, binB: string, width: number): string {
  const valA = BigInt('0b' + binA);
  const valB = BigInt('0b' + binB);
  const modulo = 1n << BigInt(width);
  const sum = (valA + valB) % modulo;
  return sum.toString(2).padStart(width, '0');
}

/**
 * Performs a 1-bit Arithmetic Shift Right (ASR) across the combined
 * register group [A, Q, Q-1]. The sign bit (MSB) of A is preserved.
 *
 * @param A - Current Accumulator string (n+1 bits internally to prevent -M overflow)
 * @param Q - Current n-bit Multiplier string
 * @returns Updated values for A, Q, and QMinus1 after shifting right by 1 bit
 */
function arithmeticShiftRight(
  A: string,
  Q: string
): { A: string; Q: string; QMinus1: string } {
  const signBit = A[0];
  const newQMinus1 = Q[Q.length - 1];
  const newQ = A[A.length - 1] + Q.slice(0, -1);
  const newA = signBit + A.slice(0, -1);

  return {
    A: newA,
    Q: newQ,
    QMinus1: newQMinus1,
  };
}

/**
 * Helper to construct a standardized error result object when validation fails.
 *
 * @param error - Human-readable validation error message
 * @returns MultiplicationResult with success set to false
 */
function buildErrorResult(error: string): MultiplicationResult {
  return {
    success: false,
    error,
    multiplicandDecimal: 0n,
    multiplierDecimal: 0n,
    M: '',
    negM: '',
    Q: '',
    steps: [],
    resultBinary: '',
    resultDecimal: 0n,
  };
}

/**
 * Executes the Sequential Circuit Binary Multiplier (Booth's Algorithm) on two
 * signed operands (provided in decimal or binary) for a given bit width.
 *
 * Note: Internal accumulator and multiplicand arithmetic uses (n + 1) bits so
 * negating the minimum two's complement value (-2^(n-1)) never overflows,
 * while displaying standard n-bit registers at every pass.
 *
 * @param input - Multiplicand, multiplier, bit width, and input format
 * @returns Complete step-by-step register trace and final product
 */
export function multiplySequential(
  input: MultiplicationInput
): MultiplicationResult {
  const { multiplicand, multiplier, bitWidth, format } = input;

  // Validate bit width (must be an integer >= 2)
  if (!Number.isInteger(bitWidth) || bitWidth < 2) {
    return buildErrorResult('Data size (bit width) must be an integer of at least 2 bits.');
  }

  // Validate and parse both operands into signed decimal and n-bit two's complement binary
  const parsedM = parseOperand(multiplicand, bitWidth, format, 'Multiplicand');
  if (!parsedM.valid) {
    return buildErrorResult(parsedM.error);
  }

  const parsedQ = parseOperand(multiplier, bitWidth, format, 'Multiplier');
  if (!parsedQ.valid) {
    return buildErrorResult(parsedQ.error);
  }

  // Use (bitWidth + 1) internally for A, M, and -M to safely handle M = -2^(n-1)
  const internalWidth = bitWidth + 1;
  const internalM = toTwosComplement(parsedM.decimal, internalWidth);
  const internalNegM = toTwosComplement(-parsedM.decimal, internalWidth);

  let A = '0'.repeat(internalWidth);
  let Q = parsedQ.binary;
  let QMinus1 = '0';

  const steps: MultiplicationStep[] = [
    {
      pass: 0,
      q0qMinus1: '-',
      action: 'Initialize registers (A ← 0, Q-1 ← 0)',
      A: A.slice(1),
      Q,
      QMinus1,
    },
  ];

  // Execute n passes (one for each bit of the multiplier)
  for (let pass = 1; pass <= bitWidth; pass++) {
    const q0 = Q[Q.length - 1];
    const q0qMinus1 = q0 + QMinus1;
    let actionLabel = '';

    // Step 1: Check Q0 Q-1 and perform A <- A + M or A <- A - M if required
    if (q0qMinus1 === '01') {
      A = addBinary(A, internalM, internalWidth);
      actionLabel = 'Q0Q-1 = 01: A ← A + M, then ASR';
    } else if (q0qMinus1 === '10') {
      A = addBinary(A, internalNegM, internalWidth);
      actionLabel = 'Q0Q-1 = 10: A ← A - M, then ASR';
    } else {
      actionLabel = `Q0Q-1 = ${q0qMinus1}: No op, then ASR`;
    }

    // Step 2: Arithmetic Shift Right across A, Q, Q-1
    const shifted = arithmeticShiftRight(A, Q);
    A = shifted.A;
    Q = shifted.Q;
    QMinus1 = shifted.QMinus1;

    // Record n-bit register state at the end of this pass
    steps.push({
      pass,
      q0qMinus1,
      action: actionLabel,
      A: A.slice(1),
      Q,
      QMinus1,
    });
  }

  // Combine lower n bits of A and Q to form the 2n-bit signed two's complement product
  const finalA = A.slice(1);
  const resultBinary = finalA + Q;
  const resultDecimal = fromTwosComplement(resultBinary);

  return {
    success: true,
    multiplicandDecimal: parsedM.decimal,
    multiplierDecimal: parsedQ.decimal,
    M: parsedM.binary,
    negM: toTwosComplement(-parsedM.decimal, bitWidth),
    Q: parsedQ.binary,
    steps,
    resultBinary,
    resultDecimal,
  };
}