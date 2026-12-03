import { useEffect, useState, type FormEvent } from "react";
import { Link } from "../router";

export type Operation = "multiply" | "divide";

type Notation = "decimal" | "binary";
type Signedness = "unsigned" | "signed";

interface TraceRow {
  step: string;
  action: string;
  c?: string;
  a: string;
  q: string;
}

interface MultiplicationOutput {
  bits: number;
  multiplicandBinary: string;
  multiplierBinary: string;
  rows: TraceRow[];
  productBinary: string;
  productDecimal: string;
  notes: string[];
}

interface DivisionOutput {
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

/** What the last "Compute" produced. Errors remember which operation they belong to. */
type Outcome =
  | { kind: "error"; operation: Operation; message: string }
  | { kind: "multiply"; data: MultiplicationOutput }
  | { kind: "divide"; data: DivisionOutput };

/** Everything the form collects. */
interface Inputs {
  operation: Operation;
  notation: Notation;
  signedness: Signedness;
  bitsText: string;
  a: string;
  b: string;
}

const MIN_BITS = 2;
const MAX_BITS = 256;
const SIZE_PRESETS = [4, 8, 16, 32, 64];

/** Groups a binary string in blocks of `size` digits counted from the right. */
function groupBits(bin: string, size = 4): string {
  const groups: string[] = [];
  for (let end = bin.length; end > 0; end -= size) {
    groups.unshift(bin.slice(Math.max(0, end - size), end));
  }
  return groups.join(" ");
}

/**
 * Validates the form and runs the chosen operation.
 * @param inputs the current form values
 * @returns a finished result or a readable error
 */
function compute(inputs: Inputs): Outcome {
  // TODO: Wire up operand parsing, validation, and multiply/divide logic here.
  return {
    kind: "error",
    operation: inputs.operation,
    message: `${inputs.operation === "multiply" ? "Multiplier" : "Divider"} logic is not implemented yet.`,
  };
}

/** The operation an outcome belongs to. */
function outcomeOperation(outcome: Outcome): Operation {
  return outcome.kind === "error" ? outcome.operation : outcome.kind;
}

/** Small radio-style button group. */
function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; text: string }[];
  onChange: (next: T) => void;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.text}
        </button>
      ))}
    </div>
  );
}

/** One labelled result value (binary or decimal). */
function ResultCard({ label, binary, decimal }: { label: string; binary: string; decimal: string }) {
  return (
    <div className="result-card">
      <span className="result-label">{label}</span>
      <strong className="binary-out">{groupBits(binary)}</strong>
      <span className="decimal-out">{decimal}</span>
    </div>
  );
}

/**
 * Multiplier and divider page. The operation comes from the route
 * (/multiplier or /divider); both share the same form so inputs survive a switch.
 */
export function ArithmeticPage({ operation }: { operation: Operation }) {
  const [notation, setNotation] = useState<Notation>("decimal");
  const [signedness, setSignedness] = useState<Signedness>("unsigned");
  const [bitsText, setBitsText] = useState("4");
  const [a, setA] = useState(operation === "multiply" ? "7" : "13");
  const [b, setB] = useState("3");

  const current = (): Inputs => ({ operation, notation, signedness, bitsText, a, b });

  const [outcome, setOutcome] = useState<Outcome>(() => compute(current()));
  const [visible, setVisible] = useState(Number.MAX_SAFE_INTEGER);
  const [playing, setPlaying] = useState(false);

  // Recompute when the route switches between multiply and divide.
  useEffect(() => {
    setOutcome(compute(current()));
    setVisible(Number.MAX_SAFE_INTEGER);
    setPlaying(false);
  }, [operation]);

  const rows: TraceRow[] = outcome.kind === "error" ? [] : outcome.data.rows;
  const total = rows.length;
  const shown = Math.min(visible, total);

  // Auto-play: reveal one more trace row every 700 ms.
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setVisible((count) => count + 1), 700);
    return () => window.clearInterval(timer);
  }, [playing]);

  // Stop playing once the last row is visible.
  useEffect(() => {
    if (playing && total > 0 && visible >= total) setPlaying(false);
  }, [playing, visible, total]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setOutcome(compute(current()));
    setVisible(Number.MAX_SAFE_INTEGER);
    setPlaying(false);
  };

  const onPlay = () => {
    if (shown >= total) setVisible(1);
    setPlaying(true);
  };

  const isMultiply = operation === "multiply";
  const labelA = isMultiply ? "Multiplicand (M)" : "Dividend (Q)";
  const labelB = isMultiply ? "Multiplier (Q)" : "Divisor (M)";
  const hasCarry = outcome.kind === "multiply";
  // Only show a result that belongs to the operation currently selected.
  const matches = outcomeOperation(outcome) === operation;

  return (
    <main className="page section-shell">
      <div className="section-intro">
        <p className="section-index">MULTIPLIER &amp; DIVIDER</p>
        <div>
          <h2>{isMultiply ? "Sequential multiplier." : "Non-restoring divider."}</h2>
          <p>
            {isMultiply
              ? "Shift-and-add multiplication with the C, A, Q registers shown at every clock cycle."
              : "Non-restoring division with the A and Q registers shown at every clock cycle."}
          </p>
        </div>
      </div>

      <div className="tool-grid">
        <form className="tool-panel" onSubmit={onSubmit} noValidate>
          <h3 className="panel-title">INPUT</h3>

          <nav className="segmented" aria-label="Operation">
            <Link to="/multiplier" aria-current={isMultiply ? "page" : undefined}>
              MULTIPLY
            </Link>
            <Link to="/divider" aria-current={!isMultiply ? "page" : undefined}>
              DIVIDE
            </Link>
          </nav>

          <div className="field">
            <span className="field-caption">OPERAND FORMAT</span>
            <Segmented
              label="Operand format"
              value={notation}
              onChange={setNotation}
              options={[
                { value: "decimal", text: "DECIMAL" },
                { value: "binary", text: "BINARY" },
              ]}
            />
          </div>

          <div className="field">
            <span className="field-caption">INTERPRETATION</span>
            <Segmented
              label="Interpretation"
              value={signedness}
              onChange={setSignedness}
              options={[
                { value: "unsigned", text: "UNSIGNED" },
                { value: "signed", text: "SIGNED" },
              ]}
            />
          </div>

          <div className="field">
            <label htmlFor="arith-a">{labelA}</label>
            <input
              id="arith-a"
              value={a}
              onChange={(event) => setA(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              placeholder={notation === "decimal" ? "e.g. 7" : "e.g. 0111"}
            />
          </div>

          <div className="field">
            <label htmlFor="arith-b">{labelB}</label>
            <input
              id="arith-b"
              value={b}
              onChange={(event) => setB(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              placeholder={notation === "decimal" ? "e.g. 3" : "e.g. 0011"}
            />
          </div>

          <div className="field">
            <label htmlFor="arith-bits">Data size n (bits)</label>
            <input
              id="arith-bits"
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

          <p className="tool-hint">
            Binary operands may be shorter than the data size (they are zero-padded). In signed
            mode the pattern is read as two&apos;s complement.
          </p>

          <button className="button button--primary" type="submit">
            COMPUTE <span aria-hidden="true">→</span>
          </button>
        </form>

        <section className="tool-panel" aria-live="polite" aria-label="Computation result">
          <h3 className="panel-title">RESULT</h3>

          {!matches ? (
            <p className="tool-hint">
              Press COMPUTE to run the {isMultiply ? "multiplier" : "divider"}.
            </p>
          ) : outcome.kind === "error" ? (
            <div className="error-chip" role="alert">
              <b>!</b> {outcome.message}
            </div>
          ) : (
            <>
              <div className="chip-row register-chips">
                <span className="chip chip--static">n = {outcome.data.bits}</span>
                <span className="chip chip--static">
                  M ={" "}
                  {groupBits(
                    outcome.kind === "multiply"
                      ? outcome.data.multiplicandBinary
                      : outcome.data.divisorBinary,
                  )}
                </span>
                <span className="chip chip--static">
                  Q ={" "}
                  {groupBits(
                    outcome.kind === "multiply"
                      ? outcome.data.multiplierBinary
                      : outcome.data.dividendBinary,
                  )}
                </span>
              </div>

              <div className="result-grid">
                {outcome.kind === "multiply" ? (
                  <ResultCard
                    label={`PRODUCT (${outcome.data.bits * 2} BITS)`}
                    binary={outcome.data.productBinary}
                    decimal={outcome.data.productDecimal}
                  />
                ) : (
                  <>
                    <ResultCard
                      label="QUOTIENT (Q)"
                      binary={outcome.data.quotientBinary}
                      decimal={outcome.data.quotientDecimal}
                    />
                    <ResultCard
                      label="REMAINDER (A)"
                      binary={outcome.data.remainderBinary}
                      decimal={outcome.data.remainderDecimal}
                    />
                  </>
                )}
              </div>

              <div className="stepper" role="group" aria-label="Trace controls">
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    setPlaying(false);
                    setVisible(1);
                  }}
                >
                  RESET
                </button>
                <button
                  type="button"
                  className="chip"
                  disabled={shown >= total}
                  onClick={() => {
                    setPlaying(false);
                    setVisible(shown + 1);
                  }}
                >
                  STEP
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={playing ? () => setPlaying(false) : onPlay}
                >
                  {playing ? "PAUSE" : "PLAY"}
                </button>
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    setPlaying(false);
                    setVisible(Number.MAX_SAFE_INTEGER);
                  }}
                >
                  SHOW ALL
                </button>
                <span className="stepper-count">
                  {shown} / {total} ROWS
                </span>
              </div>

              <div className="trace-wrap">
                <table className="trace-table">
                  <thead>
                    <tr>
                      <th>STEP</th>
                      <th>ACTION</th>
                      {hasCarry && <th>C</th>}
                      <th>A</th>
                      <th>Q</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, shown).map((row, index) => (
                      <tr
                        key={index}
                        className={index === shown - 1 && shown < total ? "is-current" : undefined}
                      >
                        <td>{row.step}</td>
                        <td className="action">{row.action}</td>
                        {hasCarry && <td>{row.c}</td>}
                        <td>{groupBits(row.a)}</td>
                        <td>{groupBits(row.q)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="note-list">
                {outcome.data.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
  );
}