
// represents the result of one binary conversion
export interface BinaryRepresentation 
{
    valid: boolean;
    binary: string | null;
    minValue: string;
    maxValue: string;
    error: string | null;
}

// represents the complete conversion result
export interface DecimalToBinaryResult 
{
    decimalValue: string;
    bitWidth: number;
    unsigned: BinaryRepresentation;
    signed: BinaryRepresentation;
}

// maximum supported bit width.
export const MAX_BIT_WIDTH = 1000000;


// converts a non-negative BigInt into a fixed-width binary string
function toFixedWidthBinary(value: bigint, bitWidth: number): string {
    return value.toString(2).padStart(bitWidth, "0");
}


// creates a result for a value that is outside
function createInvalidResult(minValue: bigint, maxValue: bigint): BinaryRepresentation {
    return {
        valid: false,
        binary: null,
        minValue: minValue.toString(),
        maxValue: maxValue.toString(),
        error: `Value must be between ${minValue} and ${maxValue}.`
    };
}


// creates a successful binary conversion result
function createValidResult(binary: string, minValue: bigint, maxValue: bigint): 
BinaryRepresentation {
    return {
        valid: true,
        binary,
        minValue: minValue.toString(),
        maxValue: maxValue.toString(),
        error: null
    };
}

// converts a decimal integer into both unsigned
export function convertDecimalToBinary(decimalInput: string,bitWidthInput: number | string): 
DecimalToBinaryResult {
    if (typeof decimalInput !== "string") {
        throw new Error(
            "Decimal input must be provided as a string."
        );
    }

    const decimalText = decimalInput.trim();

    // reject empty input
    if (decimalText.length === 0) {
        throw new Error("Decimal input cannot be empty.");
    }

    // accept only decimal integers with an optional sign
    // reject decimal fractions, letters and other symbols
    if (!/^[+-]?\d+$/.test(decimalText)) {
        throw new Error(
            "Invalid decimal input. Please enter a valid integer."
        );
    }

    // BigInt prevents precision loss for large integers
    const decimalValue = BigInt(decimalText);
    

    const widthText = String(bitWidthInput).trim();

    // bit width must contain digits only
    if (!/^\d+$/.test(widthText)) {
        throw new Error(
            "Invalid bit width. Please enter a positive integer."
        );
    }

    const bitWidth = Number(widthText);

    // reject unsafe integer widths and widths below 2
    if (!Number.isSafeInteger(bitWidth) || bitWidth < 2) {
        throw new Error(
            "Bit width must be an integer of at least 2 bits."
        );
    }

    // prevent impractically large allocations
    if (bitWidth > MAX_BIT_WIDTH) {
        throw new Error(
            `Bit width cannot exceed ${MAX_BIT_WIDTH.toLocaleString()} bits.`
        );
    }

    // calculate unsigned range
    const unsignedMin = 0n;

    const unsignedMax = (1n << BigInt(bitWidth)) - 1n;


    // calculate signed range
    const signedMin = -(1n << BigInt(bitWidth - 1));

    const signedMax = (1n << BigInt(bitWidth - 1)) - 1n;


    // unsigned conversion
    let unsignedResult: BinaryRepresentation;

    if (decimalValue < unsignedMin || decimalValue > unsignedMax
    ) {
        unsignedResult = createInvalidResult(unsignedMin, unsignedMax);
    } else {
        // convert non-negative decimal value to binary
        const unsignedBinary = toFixedWidthBinary(decimalValue, bitWidth);
        unsignedResult = createValidResult(unsignedBinary, unsignedMin, unsignedMax);
    }

    // signed conversion
    let signedResult: BinaryRepresentation;

    if (decimalValue < signedMin || decimalValue > signedMax
    ) {signedResult = createInvalidResult(signedMin, signedMax);
    } else {
        // convert negative values using two's complement
        const encodedValue = decimalValue < 0n ? (1n << BigInt(bitWidth)) + decimalValue: decimalValue;
        const signedBinary = toFixedWidthBinary(encodedValue, bitWidth);
        signedResult = createValidResult(signedBinary, signedMin, signedMax);
    }

    return {
        decimalValue: decimalValue.toString(),
        bitWidth,
        unsigned: unsignedResult,
        signed: signedResult
    };
}
