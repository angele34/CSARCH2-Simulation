import { useState, type FormEvent } from "react";
import {convertDecimalToBinary, MAX_BIT_WIDTH,} from "../core/converter/decimalToBinary";

const MIN_BITS = 2;
const MAX_BITS = MAX_BIT_WIDTH;

/** Data sizes offered as one-click shortcuts. */
const SIZE_PRESETS = [4, 8, 16, 32, 64, 128];

/** Example inputs that show off normal, negative, edge and error cases. */
const EXAMPLES: { value: string; bits: string }[] = [
  { value: "13", bits: "8" },
  { value: "-13", bits: "8" },
  { value: "255", bits: "8" },
  { value: "-128", bits: "8" },
  { value: "300", bits: "8" },
];

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

type Representation =
  | { ok: true; binary: string; range: string }
  | { ok: false; error: string; range: string };

interface ConversionOutput {
  decimal: string;
  bits: number;
  unsigned: Representation;
  signed: Representation;
}

/** Groups a binary string in blocks of `size` digits counted from the right. */
function groupBits(bin: string, size = 4): string {
  const groups: string[] = [];
  for (let end = bin.length; end > 0; end -= size) {
    groups.unshift(bin.slice(Math.max(0, end - size), end));
  }
  return groups.join(" ");
}

/**
 * Validates the size field, then converts the value.
 * @param _value decimal text from the input field
 * @param _bitsText data-size text from the input field
 */
function run(value: string, bitsText: string): Result<ConversionOutput> {
  try {
    const result = convertDecimalToBinary(value, bitsText);

    const unsigned: Representation = result.unsigned.valid
      ? {
          ok: true,
          binary: result.unsigned.binary!,
          range: `${result.unsigned.minValue} to ${result.unsigned.maxValue}`,
        }
      : {
          ok: false,
          error: result.unsigned.error!,
          range: `${result.unsigned.minValue} to ${result.unsigned.maxValue}`,
        };

    const signed: Representation = result.signed.valid
      ? {
          ok: true,
          binary: result.signed.binary!,
          range: `${result.signed.minValue} to ${result.signed.maxValue}`,
        }
      : {
          ok: false,
          error: result.signed.error!,
          range: `${result.signed.minValue} to ${result.signed.maxValue}`,
        };

    return {
      ok: true,
      value: {
        decimal: result.decimalValue,
        bits: result.bitWidth,
        unsigned,
        signed,
      },
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error
        ? error.message
        : "An unexpected error occurred.",
    };
  }
}

/** One result card: the binary string, or the reason the value doesn't fit. */
function RepresentationCard({ title, rep }: { title: string; rep: Representation }) {
  return (
    <div className={`result-card${rep.ok ? "" : " result-card--error"}`}>
      <span className="result-label">{title}</span>
      {rep.ok ? (
        <strong className="binary-out">{groupBits(rep.binary)}</strong>
      ) : (
        <div className="error-chip" role="status">
          <b>!</b> {rep.error}
        </div>
      )}
      <small className="result-range">RANGE {rep.range}</small>
    </div>
  );
}

/** Decimal to unsigned / signed (two's complement) binary converter. */
export function ConverterPage() {
  const [value, setValue] = useState("13");
  const [bitsText, setBitsText] = useState("8");
  const [output, setOutput] = useState<Result<ConversionOutput>>(() => run("13", "8"));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setOutput(run(value, bitsText));
  };

  /** Fills both fields and converts immediately. */
  const apply = (nextValue: string, nextBits: string) => {
    setValue(nextValue);
    setBitsText(nextBits);
    setOutput(run(nextValue, nextBits));
  };

  return (
    <main className="page section-shell">
      <div className="section-intro" data-reveal>
        <p className="section-index">CONVERTER / DEC → BIN</p>
        <div>
          <h2>Decimal to binary.</h2>
          <p>
            Unsigned and two&apos;s complement for {MIN_BITS} to {MAX_BITS} bits, with out-of-range
            detection.
          </p>
        </div>
      </div>

      <div className="tool-grid" data-reveal data-reveal-delay="200">
        <form className="tool-panel" onSubmit={onSubmit} noValidate>
          <h3 className="panel-title">INPUT</h3>

          <div className="field">
            <label htmlFor="conv-value">Decimal value</label>
            <input
              id="conv-value"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              inputMode="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="e.g. -42"
            />
          </div>

          <div className="field">
            <label htmlFor="conv-bits">Data size (bits)</label>
            <input
              id="conv-bits"
              type="number"
              min={MIN_BITS}
              max={MAX_BITS}
              value={bitsText}
              onChange={(event) => setBitsText(event.target.value)}
              autoComplete="off"
            />
            <div className="chip-row">
              {SIZE_PRESETS.map((size) => (
                <button
                  key={size}
                  type="button"
                  className="chip"
                  onClick={() => setBitsText(String(size))}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <button className="button button--primary" type="submit">
            CONVERT <span aria-hidden="true">→</span>
          </button>

          <div className="field field--examples">
            <span className="field-caption">TRY AN EXAMPLE</span>
            <div className="chip-row">
              {EXAMPLES.map((example) => (
                <button
                  key={`${example.value}-${example.bits}`}
                  type="button"
                  className="chip"
                  onClick={() => apply(example.value, example.bits)}
                >
                  {example.value} · {example.bits}-bit
                </button>
              ))}
            </div>
          </div>
        </form>

        <section className="tool-panel" aria-live="polite" aria-label="Conversion result">
          <h3 className="panel-title">RESULT</h3>
          {output.ok ? (
            <>
              <p className="result-summary">
                <strong>{output.value.decimal}</strong> in {output.value.bits} bits
              </p>
              <div className="result-grid">
                <RepresentationCard title="UNSIGNED" rep={output.value.unsigned} />
                <RepresentationCard title="SIGNED (TWO'S COMPLEMENT)" rep={output.value.signed} />
              </div>
              <ul className="note-list">
                <li>
                  Negative values use two&apos;s complement: invert every bit of the magnitude and
                  add 1.
                </li>
                <li>
                  A value that fits one representation but not the other only fails the one it
                  doesn&apos;t fit.
                </li>
              </ul>
            </>
          ) : (
            <div className="error-chip" role="alert">
              <b>!</b> {output.error}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
