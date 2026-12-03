import type { InputFormat } from '../core/types/multiplier.ts';

/**
 * Computes the valid signed two's complement range [-2^(n-1), 2^(n-1) - 1]
 * for a given bit width n.
 *
 * @param bitWidth - Number of bits (must be >= 2)
 * @returns Object containing min and max BigInt bounds
 */
export function getSignedBounds(bitWidth: number): { min: bigint; max: bigint } {
  const halfRange = 1n << BigInt(bitWidth - 1);
  return {
    min: -halfRange,
    max: halfRange - 1n,
  };
}

/**
 * Converts a signed BigInt into an n-bit two's complement binary string.
 *
 * @param value - Signed integer value (must fit within n-bit signed bounds)
 * @param bitWidth - Target binary string length in bits
 * @returns n-bit two's complement binary string (e.g., -3 in 5 bits -> "11101")
 */
export function toTwosComplement(value: bigint, bitWidth: number): string {
  const modulo = 1n << BigInt(bitWidth);
  const masked = ((value % modulo) + modulo) % modulo;
  return masked.toString(2).padStart(bitWidth, '0');
}

/**
 * Converts an n-bit two's complement binary string into a signed BigInt.
 *
 * @param binary - Binary string consisting only of '0' and '1'
 * @returns Signed BigInt value
 */
export function fromTwosComplement(binary: string): bigint {
  const bitWidth = binary.length;
  const unsigned = BigInt('0b' + binary);
  const signBit = 1n << BigInt(bitWidth - 1);
  if (unsigned >= signBit) {
    return unsigned - (1n << BigInt(bitWidth));
  }
  return unsigned;
}

/**
 * Validates and parses a user operand (either decimal or binary) into both
 * its signed BigInt decimal value and its n-bit two's complement binary string.
 *
 * @param rawInput - Raw input string from the user
 * @param bitWidth - Target bit width (n >= 2)
 * @param format - 'decimal' or 'binary'
 * @param label - Field name for clear error messages (e.g., "Multiplicand")
 * @returns Parsed decimal and n-bit binary representation, or an error string
 */
export function parseOperand(
  rawInput: string,
  bitWidth: number,
  format: InputFormat,
  label: string
): { valid: true; decimal: bigint; binary: string } | { valid: false; error: string } {
  const trimmed = rawInput.trim();

  if (!trimmed) {
    return { valid: false, error: `${label} cannot be empty.` };
  }

  const { min, max } = getSignedBounds(bitWidth);

  if (format === 'decimal') {
    if (!/^[+-]?\d+$/.test(trimmed)) {
      return {
        valid: false,
        error: `${label} must be a valid integer in decimal format.`,
      };
    }

    const decimal = BigInt(trimmed);
    if (decimal < min || decimal > max) {
      return {
        valid: false,
        error: `${label} (${decimal}) is out of bounds for ${bitWidth}-bit signed range [${min}, ${max}].`,
      };
    }

    return {
      valid: true,
      decimal,
      binary: toTwosComplement(decimal, bitWidth),
    };
  }

  const cleanedBinary = trimmed.replace(/\s+/g, '');

  if (!/^[01]+$/.test(cleanedBinary)) {
    return {
      valid: false,
      error: `${label} must contain only 0s and 1s in binary format.`,
    };
  }

  if (cleanedBinary.length !== bitWidth) {
    return {
      valid: false,
      error: `${label} must be exactly ${bitWidth} bits long (received ${cleanedBinary.length} bits).`,
    };
  }

  const decimal = fromTwosComplement(cleanedBinary);
  return {
    valid: true,
    decimal,
    binary: cleanedBinary,
  };
}