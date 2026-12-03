export type InputFormat = 'decimal' | 'binary';

export interface MultiplicationInput {
  /** First operand (multiplicand, M) as a raw string from user input */
  multiplicand: string;
  /** Second operand (multiplier, Q) as a raw string from user input */
  multiplier: string;
  /** Bit width (data size) for the operands (must be >= 2) */
  bitWidth: number;
  /** Whether the input strings are in base-10 ('decimal') or base-2 ('binary') */
  format: InputFormat;
}

export interface MultiplicationStep {
  /** Pass number (0 = Init, 1..n = execution passes) */
  pass: number;
  /** Examined bit pair Q0 and Q-1 (e.g., "10", "01", "00", "11", or "-" at Init) */
  q0qMinus1: string;
  /** Human-readable description of the operation(s) performed in this pass */
  action: string;
  /** Accumulator register (n-bit binary string) */
  A: string;
  /** Multiplier register (n-bit binary string) */
  Q: string;
  /** Extra 1-bit register Q-1 ('0' or '1') */
  QMinus1: string;
}

export interface MultiplicationResult {
  /** Whether the computation succeeded without validation or range errors */
  success: boolean;
  /** Error message if success is false */
  error?: string;
  /** Parsed signed decimal value of the multiplicand (M) */
  multiplicandDecimal: bigint;
  /** Parsed signed decimal value of the multiplier (Q) */
  multiplierDecimal: bigint;
  /** n-bit two's complement binary representation of M */
  M: string;
  /** n-bit two's complement binary representation of -M */
  negM: string;
  /** n-bit two's complement binary representation of Q */
  Q: string;
  /** Step-by-step register trace from initialization to completion */
  steps: MultiplicationStep[];
  /** Final 2n-bit two's complement binary product (A concatenated with Q) */
  resultBinary: string;
  /** Final signed decimal product */
  resultDecimal: bigint;
}