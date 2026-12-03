import { Link } from "../../router";

export function Modules() {
  return (
    <section className="modules section-shell" id="modules" aria-labelledby="modules-title">
      <div className="section-intro">
        <p className="section-index">01 / SIMULATORS</p>
        <div>
          <h2 id="modules-title">Choose your machine.</h2>
          <p>Two focused tools. No black boxes.</p>
        </div>
      </div>
      <div className="module-grid">
        <article className="module-card module-card--converter" id="converter">
          <div className="card-topline">
            <span>CONVERTER</span>
            <span>DEC ↔ BIN</span>
          </div>
          <div className="conversion-demo">
            <div>
              <span>−42</span>
              <i aria-hidden="true">→</i>
              <strong>1101 0110</strong>
              <small>SIGNED / 8-BIT</small>
            </div>
            <div>
              <span>42</span>
              <i aria-hidden="true">→</i>
              <strong>0010 1010</strong>
              <small>UNSIGNED</small>
            </div>
            <div className="error-chip" role="status">
              <b>!</b> 300 doesn&apos;t fit in 8 bits (0 to 255)
            </div>
          </div>
          <h3>Decimal to binary</h3>
          <p>
            Convert decimal to unsigned and signed binary for 2 to 64+ bits, with out-of-range
            detection.
          </p>
          <Link to="/converter">OPEN CONVERTER <span aria-hidden="true">↗</span></Link>
        </article>
        <article
          className="module-card module-card--arithmetic"
          id="multiplier-divider"
        >
          <div className="card-topline">
            <span>MULTIPLIER &amp; DIVIDER</span>
            <span>STEP TRACE</span>
          </div>
          <pre className="mini-trace" aria-label="7 times 3 multiplier trace">{`CLK  C   A      Q      ACTION
00   0  0000   0011   LOAD
01   0  0011   1001   ADD, SHR
02   0  0101   0100   ADD, SHR`}</pre>
          <h3>Multiplier &amp; Divider</h3>
          <p>
            Sequential shift-and-add multiplication and non-restoring division, shown clock cycle
            by clock cycle. Accepts decimal or binary operands.
          </p>
          <Link to="/multiplier-divider">OPEN MULTIPLIER &amp; DIVIDER <span aria-hidden="true">↗</span></Link>
        </article>
      </div>
      <div className="feature-chips" aria-label="Simulator features">
        <span>Decimal or binary input</span>
        <span>Negatives &amp; overflow</span>
        <span>Division by zero handled</span>
      </div>
    </section>
  );
}
