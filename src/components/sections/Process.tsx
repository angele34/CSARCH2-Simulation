export function Process() {
  return (
    <section className="process section-shell" id="process" aria-labelledby="process-title">
      <div className="section-intro" data-reveal>
        <p className="section-index">02 / HOW IT WORKS</p>
        <div>
          <h2 id="process-title">Bit by bit, cycle by cycle.</h2>
          <p>Every answer includes the complete register trace.</p>
        </div>
      </div>
      <div className="process-steps">
        <article data-reveal data-reveal-delay="120">
          <div className="step-illustration step-illustration--input" aria-hidden="true">
            <span>OPERAND</span>
            <strong>42</strong>
            <i>8-BIT</i>
          </div>
          <span>01</span>
          <h3>Configure</h3>
          <p>Enter decimal or binary operands and choose a bit width (2 to 64+).</p>
        </article>
        <article data-reveal data-reveal-delay="240">
          <div className="step-illustration step-illustration--controls" aria-hidden="true">
            <b>▶</b>
            <span>STEP</span>
            <i>CLK 02</i>
          </div>
          <span>02</span>
          <h3>Execute</h3>
          <p>Run automatically or step one clock cycle at a time.</p>
        </article>
        <article>
          <div className="step-illustration step-illustration--register" aria-hidden="true">
            <span>A</span>
            <del>0011</del>
            <strong>0101</strong>
            <i>CHANGED</i>
          </div>
          <span>03</span>
          <h3>Understand</h3>
          <p>
            See what changed in each register, and why, at every cycle, plus the final result in
            binary and decimal.
          </p>
        </article>
      </div>
    </section>
  );
}
