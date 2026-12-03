/**
 * Bit helpers and input parsing. BigInt is used everywhere, so bit sizes of
 * 64 and beyond work without precision loss.
 */
import type { InputFormat, Signedness } from '../core/types/trace.ts';

export class InputError extends Error {}

export function assertBits(bits: number): void {
  if (!Number.isInteger(bits) || bits < 2) {
    throw new InputError('Data size must be a whole number of at least 2 bits.');
  }
}

/** All-ones mask of `width` bits. */
export const mask = (width: number): bigint => (1n << BigInt(width)) - 1n;

/** Two's complement / unsigned bit pattern of `value`, left-padded to `width`. */
export function toBits(value: bigint, width: number): string {
  return (value & mask(width)).toString(2).padStart(width, '0');
}

/** Inclusive value range for an n-bit representation. */
export function rangeOf(bits: number, mode: Signedness): { min: bigint; max: bigint } {
  return mode === 'unsigned'
    ? { min: 0n, max: (1n << BigInt(bits)) - 1n }
    : { min: -(1n << BigInt(bits - 1)), max: (1n << BigInt(bits - 1)) - 1n };
}

/** Interpret an n-bit pattern as unsigned or two's complement signed. */
export function fromBits(pattern: bigint, bits: number, mode: Signedness): bigint {
  const p = pattern & mask(bits);
  return mode === 'signed' && (p >> BigInt(bits - 1)) === 1n ? p - (1n << BigInt(bits)) : p;
}

/**
 * Parse one operand typed by the user.
 *  - decimal: optional +/- sign, digits only; must fit the chosen range.
 *  - binary:  0/1 only, at most `bits` digits; shorter input is zero-padded on
 *             the left, then read as unsigned or two's complement.
 */
export function parseOperand(
  text: string,
  format: InputFormat,
  bits: number,
  mode: Signedness,
): bigint {
  assertBits(bits);
  const raw = text.replace(/[\s_]/g, '');
  if (raw === '') throw new InputError('Input is empty.');

  if (format === 'decimal') {
    if (!/^[+-]?\d+$/.test(raw)) throw new InputError(`"${text}" is not a valid decimal integer.`);
    const value = BigInt(raw);
    const { min, max } = rangeOf(bits, mode);
    if (value < min || value > max) {
      throw new InputError(`${value} is out of range for ${bits}-bit ${mode} (${min} to ${max}).`);
    }
    return value;
  }

  if (!/^[01]+$/.test(raw)) throw new InputError(`"${text}" is not a valid binary number.`);
  if (raw.length > bits) throw new InputError(`Binary input has ${raw.length} digits but the data size is ${bits} bits.`);
  return fromBits(BigInt('0b' + raw), bits, mode);
}
