/**
 * Glue between the page's form and the machine logic. Parses and validates the
 * form, runs the multiplier or divider, and converts the traces into the flat
 * rows the step table renders. No React / DOM code here.
 */
import type { InputFormat, Signedness } from '../types/trace.ts';
import { multiplySequential } from '../multiplier/sequentialMultiplier.ts';
import { nonRestoringDivide } from '../divider/nonRestoring.ts';
import { InputError, parseOperand } from '../../utils/bits.ts';

const MIN_BITS = 2;
const MAX_BITS = 256;

export type Operation = 'multiply' | 'divide';
export type Notation = InputFormat;
export type { Signedness };

export interface TraceRow {
  step: string;
  action: string;
  c?: string;
  qMinus1?: string;
  a: string;
  q: string;
}

export interface MultiplicationOutput {
  bits: number;
  multiplicandBinary: string;
  multiplierBinary: string;
  negMBinary: string;
  rows: TraceRow[];
  productBinary: string;
  productDecimal: string;
  notes: string[];
}

export interface DivisionOutput {
  bits: number;
  divisorBinary: string;
  dividendBinary: string;
  rows: TraceRow[];
  quotientBinary: string;
  quotientDecimal: string;
  remainderBinary: string;
  remainderDecimal: string;
  notes: string[];
}

export type Outcome =
  | { kind: 'error'; operation: Operation; message: string }
  | { kind: 'multiply'; data: MultiplicationOutput }
  | { kind: 'divide'; data: DivisionOutput };

export interface Inputs {
  operation: Operation;
  notation: Notation;
  signedness: Signedness;
  bitsText: string;
  a: string;
  b: string;
}

function parseBits(text: string): number {
  const raw = text.trim();
  if (raw === '') throw new InputError('Enter a data size.');
  if (!/^\d+$/.test(raw)) throw new InputError('Data size must be a whole number.');
  const bits = Number(raw);
  if (bits < MIN_BITS || bits > MAX_BITS) {
    throw new InputError(`Data size must be between ${MIN_BITS} and ${MAX_BITS} bits.`);
  }
  return bits;
}

/** Parse one operand and prefix its name onto any error. */
function operand(label: string, text: string, inputs: Inputs, bits: number): bigint {
  try {
    return parseOperand(text, inputs.notation, bits, inputs.signedness);
  } catch (e) {
    if (e instanceof InputError) throw new InputError(`${label}: ${e.message}`);
    throw e;
  }
}

export function compute(inputs: Inputs): Outcome {
  try {
    const bits = parseBits(inputs.bitsText);

    if (inputs.operation === 'multiply') {
      return { kind: 'multiply', data: runMultiply(inputs.a, inputs.b, bits, inputs.notation) };
    }

    // Division is unsigned only, whatever the page's signed/unsigned toggle says
    // (the toggle is shared with the multiplier tab).
    const unsignedInputs: Inputs = { ...inputs, signedness: 'unsigned' };
    const dividend = operand('Dividend', inputs.a, unsignedInputs, bits);
    const divisor = operand('Divisor', inputs.b, unsignedInputs, bits);
    return { kind: 'divide', data: runDivide(dividend, divisor, bits) };
  } catch (e) {
    if (e instanceof InputError) return { kind: 'error', operation: inputs.operation, message: e.message };
    throw e;
  }
}

function runMultiply(
  multiplicand: string,
  multiplier: string,
  bits: number,
  format: Notation
): MultiplicationOutput {
  const res = multiplySequential({
    multiplicand,
    multiplier,
    bitWidth: bits,
    format,
  });

  if (!res.success) {
    throw new InputError(res.error ?? 'Invalid multiplication input.');
  }

  const rows: TraceRow[] = res.steps.map((s) => ({
    step: s.pass === 0 ? 'Init' : String(s.pass),
    action: s.action,
    c: s.QMinus1, // Kept on `c` temporarily so existing table rendering works immediately
    qMinus1: s.QMinus1,
    a: s.A,
    q: s.Q,
  }));

  const notes = [
    `Signed two's complement representation (M = ${res.M}, −M = ${res.negM}, Q = ${res.Q}).`,
    'Each pass inspects Q₀Q₋₁ (01 → A ← A + M, 10 → A ← A − M) followed by an Arithmetic Shift Right (ASR) across A, Q, and Q₋₁.',
    `Check: ${res.multiplicandDecimal} × ${res.multiplierDecimal} = ${res.resultDecimal} (${bits * 2}-bit product in A:Q).`,
  ];

  return {
    bits,
    multiplicandBinary: res.M,
    multiplierBinary: res.Q,
    negMBinary: res.negM,
    rows,
    productBinary: res.resultBinary,
    productDecimal: res.resultDecimal.toString(),
    notes,
  };
}

function runDivide(dividend: bigint, divisor: bigint, bits: number): DivisionOutput {
  const r = nonRestoringDivide(dividend, divisor, bits);

  const rows: TraceRow[] = [
    { step: 'Init', action: 'A = 0, Q = dividend, M = divisor', a: r.init.A, q: r.init.Q },
  ];
  for (const s of r.steps) {
    rows.push({ step: `${s.step}.1`, action: `Shift left A:Q (A was ${s.signBefore})`, a: s.afterShift.A, q: s.afterShift.Q });
    rows.push({
      step: `${s.step}.2`,
      action: s.operation === 'add' ? 'A < 0: A = A + M' : 'A ≥ 0: A = A − M',
      a: s.afterOperation.A,
      q: s.afterOperation.Q,
    });
    rows.push({
      step: `${s.step}.3`,
      action: s.q0 === 1 ? 'A ≥ 0: Q0 = 1' : 'A < 0: Q0 = 0',
      a: s.afterQ0.A,
      q: s.afterQ0.Q,
    });
  }
  if (r.finalCorrection) {
    rows.push({ step: 'Fix', action: 'A < 0: A = A + M (remainder correction)', a: r.finalCorrection.after, q: r.quotientBin });
  }

  const notes = [
    'A and M are n+1 bits wide so the sign of A stays visible. The sign of A is read before each shift.',
    r.finalCorrection
      ? 'A was negative after the last step, so one correction (A = A + M) gave the remainder.'
      : 'A was non-negative after the last step, so no remainder correction was needed.',
    `Check: ${r.quotient} × ${divisor} + ${r.remainder} = ${dividend}.`,
  ];

  return {
    bits,
    divisorBinary: r.divisorBin,
    dividendBinary: r.dividendBin,
    rows,
    quotientBinary: r.quotientBin,
    quotientDecimal: r.quotient.toString(),
    remainderBinary: r.remainderBin,
    remainderDecimal: r.remainder.toString(),
    notes,
  };
}
