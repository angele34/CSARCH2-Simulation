import { useState, type FormEvent } from "react";
import { convertDecimal, type ConversionOutput, type Representation } from "../core/converter";
import type { Result } from "../core/types";
import { checkBitWidth, groupBits, MAX_BITS, MIN_BITS } from "../utils/bits";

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

/**
 * Validates the size field, then converts the value.
 * @param value decimal text from the input field
 * @param bitsText data-size text from the input field
 */
function run(value: string, bitsText: string): Result<ConversionOutput> {
  if (bitsText.trim() === "") return { ok: false, error: "Enter a data size in bits." };
  const sizeError = checkBitWidth(Number(bitsText));
  if (sizeError) return { ok: false, error: sizeError };
  return convertDecimal(value, Number(bitsText));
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
      <div className="section-intro">
        <p className="section-index">CONVERTER / DEC → BIN</p>
        <div>
          <h2>Decimal to binary.</h2>
          <p>
            Unsigned and two&apos;s complement for {MIN_BITS} to {MAX_BITS} bits, with out-of-range
            detection.
          </p>
        </div>
      </div>

      <div className="tool-grid">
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
