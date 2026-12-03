/** Shared types for the step-by-step traces shown in the UI. */

export type Signedness = 'unsigned' | 'signed';
export type InputFormat = 'decimal' | 'binary';

/** Register snapshot. Every field is a fixed-width binary string. */
export interface Registers {
  /** Accumulator / partial remainder (n+1 bits in the divider). */
  A: string;
  /** Dividend, which gradually becomes the quotient (n bits). */
  Q: string;
}

/** One iteration of the non-restoring division loop. */
export interface DivisionStep {
  /** 1-based iteration number (1..n). */
  step: number;
  /** Sign of A *before* the shift: this decides add (A<0) or subtract (A>=0). */
  signBefore: 'negative' | 'non-negative';
  /** A:Q right after the left shift. */
  afterShift: Registers;
  /** Which ALU operation was chosen. */
  operation: 'add' | 'subtract';
  /** A:Q after A = A + M or A = A - M. */
  afterOperation: Registers;
  /** Quotient bit written into Q0 (1 if A is now >= 0, otherwise 0). */
  q0: 0 | 1;
  /** A:Q after Q0 has been set. This is the state at the end of the step. */
  afterQ0: Registers;
  /** Plain-English explanation for the write-up / UI. */
  explanation: string;
}

export interface DivisionResult {
  mode: Signedness;
  bits: number;
  /** The operands as the user entered them (after parsing). */
  dividend: bigint;
  divisor: bigint;
  /** Binary strings of the operands (n bits). */
  dividendBin: string;
  divisorBin: string;
  /**
   * Signed mode only: the magnitudes actually fed to the unsigned core,
   * plus a note on how the signs are restored at the end. Null in unsigned mode.
   */
  preparation: null | {
    dividendMagnitudeBin: string;
    divisorMagnitudeBin: string;
    note: string;
  };
  /** Initial registers: A = 0 (n+1 bits), Q = dividend magnitude, M = divisor magnitude (n+1 bits). */
  init: { A: string; Q: string; M: string };
  steps: DivisionStep[];
  /** Present only when A was negative after the last step. */
  finalCorrection: null | { before: string; after: string; explanation: string };
  /** Unsigned-core results (magnitudes), as binary strings. */
  quotientMagnitudeBin: string;
  remainderMagnitudeBin: string;
  /** Final results with signs applied. */
  quotient: bigint;
  remainder: bigint;
  quotientBin: string;
  remainderBin: string;
}
