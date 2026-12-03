
import { convertDecimalToBinary } from "./src/core/converter/decimalToBinary";

const testCases = [
    { decimal: "13", bits: 8 },
    { decimal: "-13", bits: 8 },
    { decimal: "0", bits: 8 },
    { decimal: "255", bits: 8 },
    { decimal: "-128", bits: 8 },
    { decimal: "300", bits: 8 },
    { decimal: "1", bits: 2 },
    { decimal: "18446744073709551615", bits: 64 },
    { decimal: "256", bits: 65 },
    { decimal: "abc", bits: 8 },
];

for (const test of testCases) {
    console.log("\n================================");
    console.log(`Decimal: ${test.decimal}`);
    console.log(`Bit Width: ${test.bits}`);
    console.log("================================");

    try {
        const result = convertDecimalToBinary(
            test.decimal,
            test.bits
        );

        console.log("\nUNSIGNED:");

        if (result.unsigned.valid) {
            console.log(result.unsigned.binary);
        } else {
            console.log(result.unsigned.error);
        }

        console.log("\nSIGNED:");

        if (result.signed.valid) {
            console.log(result.signed.binary);
        } else {
            console.log(result.signed.error);
        }

    } catch (error) {
        console.log(
            "ERROR:",
            error instanceof Error ? error.message : error
        );
    }
}
