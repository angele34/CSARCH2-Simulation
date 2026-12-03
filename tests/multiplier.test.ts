import { multiplySequential } from '../src/core/multiplier/sequentialMultiplier.ts';

/**
 * Lightweight assertion helper so tests run cleanly without requiring @types/node.
 * Throws an Error with expected vs. actual details if values do not match.
 *
 * @param actual - Computed value
 * @param expected - Expected value
 * @param message - Description of the assertion
 */
function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message} | Expected: ${String(expected)}, Received: ${String(actual)}`);
  }
}

/**
 * Runs all verification tests for the Sequential Circuit Binary Multiplier
 * (Booth's Algorithm), covering CSARCH2 lecture examples, README test cases,
 * edge cases, and 64+ bit widths.
 */
function runMultiplierTests(): void {
  console.log('Running Sequential Circuit Binary Multiplier tests...\n');

  // 1. Lecture Slide 6-10 Example: 0100 (4) * 0101 (5) in 4-bit
  const slideEx1 = multiplySequential({
    multiplicand: '0100',
    multiplier: '0101',
    bitWidth: 4,
    format: 'binary',
  });
  assertEqual(slideEx1.success, true, 'Slide Ex 1 success');
  assertEqual(slideEx1.resultBinary, '00010100', 'Slide Ex 1 binary result');
  assertEqual(slideEx1.resultDecimal, 20n, 'Slide Ex 1 decimal result');
  // Verify intermediate register states match Slide 7-10
  assertEqual(slideEx1.steps[1].A, '1110', 'Slide Ex 1 Pass 1 A');
  assertEqual(slideEx1.steps[1].Q, '0010', 'Slide Ex 1 Pass 1 Q');
  assertEqual(slideEx1.steps[2].A, '0001', 'Slide Ex 1 Pass 2 A');
  assertEqual(slideEx1.steps[2].Q, '0001', 'Slide Ex 1 Pass 2 Q');
  assertEqual(slideEx1.steps[3].A, '1110', 'Slide Ex 1 Pass 3 A');
  assertEqual(slideEx1.steps[3].Q, '1000', 'Slide Ex 1 Pass 3 Q');
  assertEqual(slideEx1.steps[4].A, '0001', 'Slide Ex 1 Pass 4 A');
  assertEqual(slideEx1.steps[4].Q, '0100', 'Slide Ex 1 Pass 4 Q');
  console.log('PASS: Lecture Slide 6-10 example (0100 * 0101 = 00010100 / 20)');

  // 2. Lecture Slide 11 Example: 11101 (-3) * 11010 (-6) in 5-bit
  const slideEx2 = multiplySequential({
    multiplicand: '11101',
    multiplier: '11010',
    bitWidth: 5,
    format: 'binary',
  });
  assertEqual(slideEx2.success, true, 'Slide Ex 2 success');
  assertEqual(slideEx2.multiplicandDecimal, -3n, 'Slide Ex 2 multiplicand');
  assertEqual(slideEx2.multiplierDecimal, -6n, 'Slide Ex 2 multiplier');
  assertEqual(slideEx2.resultBinary, '0000010010', 'Slide Ex 2 binary result');
  assertEqual(slideEx2.resultDecimal, 18n, 'Slide Ex 2 decimal result');
  console.log('PASS: Lecture Slide 11 example (11101 * 11010 = 0000010010 / 18)');

  // 3. README mul-01: Normal decimal (7 * 3, 4-bit)
  const mul01 = multiplySequential({
    multiplicand: '7',
    multiplier: '3',
    bitWidth: 4,
    format: 'decimal',
  });
  assertEqual(mul01.success, true, 'mul-01 success');
  assertEqual(mul01.resultBinary, '00010101', 'mul-01 binary');
  assertEqual(mul01.resultDecimal, 21n, 'mul-01 decimal');
  console.log('PASS: mul-01 Normal decimal (7 * 3 = 21)');

  // 4. README mul-02: Binary input (0111 * 0011, 4-bit)
  const mul02 = multiplySequential({
    multiplicand: '0111',
    multiplier: '0011',
    bitWidth: 4,
    format: 'binary',
  });
  assertEqual(mul02.success, true, 'mul-02 success');
  assertEqual(mul02.resultBinary, '00010101', 'mul-02 binary');
  assertEqual(mul02.resultDecimal, 21n, 'mul-02 decimal');
  console.log('PASS: mul-02 Binary input (0111 * 0011 = 21)');

  // 5. README mul-03: Negative operand (-5 * 3, 4-bit)
  const mul03 = multiplySequential({
    multiplicand: '-5',
    multiplier: '3',
    bitWidth: 4,
    format: 'decimal',
  });
  assertEqual(mul03.success, true, 'mul-03 success');
  assertEqual(mul03.resultBinary, '11110001', 'mul-03 binary');
  assertEqual(mul03.resultDecimal, -15n, 'mul-03 decimal');
  console.log('PASS: mul-03 Negative operand (-5 * 3 = -15)');

  // 6. README mul-04: Both negative (-5 * -3, 4-bit)
  const mul04 = multiplySequential({
    multiplicand: '-5',
    multiplier: '-3',
    bitWidth: 4,
    format: 'decimal',
  });
  assertEqual(mul04.success, true, 'mul-04 success');
  assertEqual(mul04.resultBinary, '00001111', 'mul-04 binary');
  assertEqual(mul04.resultDecimal, 15n, 'mul-04 decimal');
  console.log('PASS: mul-04 Both negative (-5 * -3 = 15)');

  // 7. README mul-05: Multiply by zero (5 * 0, 4-bit)
  const mul05 = multiplySequential({
    multiplicand: '5',
    multiplier: '0',
    bitWidth: 4,
    format: 'decimal',
  });
  assertEqual(mul05.success, true, 'mul-05 success');
  assertEqual(mul05.resultBinary, '00000000', 'mul-05 binary');
  assertEqual(mul05.resultDecimal, 0n, 'mul-05 decimal');
  console.log('PASS: mul-05 Multiply by zero (5 * 0 = 0)');

  // 8. README mul-06: Multiply by one (5 * 1, 4-bit)
  const mul06 = multiplySequential({
    multiplicand: '5',
    multiplier: '1',
    bitWidth: 4,
    format: 'decimal',
  });
  assertEqual(mul06.success, true, 'mul-06 success');
  assertEqual(mul06.resultBinary, '00000101', 'mul-06 binary');
  assertEqual(mul06.resultDecimal, 5n, 'mul-06 decimal');
  console.log('PASS: mul-06 Multiply by one (5 * 1 = 5)');

  // 9. README mul-07: Boundary min values (-8 * -8, 4-bit)
  const mul07 = multiplySequential({
    multiplicand: '-8',
    multiplier: '-8',
    bitWidth: 4,
    format: 'decimal',
  });
  assertEqual(mul07.success, true, 'mul-07 success');
  assertEqual(mul07.resultBinary, '01000000', 'mul-07 binary');
  assertEqual(mul07.resultDecimal, 64n, 'mul-07 decimal');
  console.log('PASS: mul-07 Boundary values (-8 * -8 = 64)');

  // 10. README mul-08: Out-of-range error (8 in 4-bit signed range [-8, 7])
  const mul08 = multiplySequential({
    multiplicand: '8',
    multiplier: '3',
    bitWidth: 4,
    format: 'decimal',
  });
  assertEqual(mul08.success, false, 'mul-08 should fail');
  assertEqual(Boolean(mul08.error?.includes('out of bounds')), true, 'mul-08 out-of-bounds error');
  console.log('PASS: mul-08 Out-of-bounds validation rejected 8 in 4-bit signed mode');

  // 11. Large bit width (> 64 bits: 72-bit multiplication)
  const largeTest = multiplySequential({
    multiplicand: '-1000000000000000000',
    multiplier: '25',
    bitWidth: 72,
    format: 'decimal',
  });
  assertEqual(largeTest.success, true, '72-bit success');
  assertEqual(largeTest.resultDecimal, -25000000000000000000n, '72-bit decimal');
  assertEqual(largeTest.resultBinary.length, 144, '72-bit output length');
  console.log('PASS: 72-bit large integer multiplication (-10^18 * 25)');

  console.log('\nAll 11 sequential multiplier tests passed!');
}

runMultiplierTests();