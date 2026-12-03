import { Link } from "../../router";

export function Modules() {
  return (
    <section className="modules section-shell" id="modules" aria-labelledby="modules-title">
      <div className="section-intro" data-reveal>
        <p className="section-index">01 / SIMULATORS</p>
        <div>
          <h2 id="modules-title">Choose your machine.</h2>
          <p>Two focused tools. Every step shown.</p>
        </div>
      </div>
      <div className="module-grid">
        <article className="module-card module-card--converter" id="converter" data-reveal>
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
          data-reveal data-reveal-delay="120"
        >
          <div className="card-topline">
            <span>MULTIPLIER &amp; DIVIDER</span>
            <span>STEP TRACE</span>
          </div>
          <pre className="mini-trace" aria-label="4 times 5 sequential multiplier trace">{`PASS  A      Q      Q₋₁  ACTION
00    0000   0101   0    INIT
01    1110   0010   1    SUB, ASR
02    0001   0001   0    ADD, ASR`}</pre>
          <h3>Multiplier &amp; Divider</h3>
          <p>
            Sequential circuit binary multiplication (Booth&apos;s algorithm) and non-restoring
            division, shown pass by pass. Accepts decimal or binary operands.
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