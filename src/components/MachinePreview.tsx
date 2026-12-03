export function MachinePreview() {
  return (
    <div className="machine-preview" aria-label="Sequential multiplier register preview">
      <div className="preview-header">
        <span className="preview-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>SEQUENTIAL_MULTIPLIER.EXE</span>
        <span className="live-status">LIVE</span>
      </div>

      <div className="preview-equation" style={{ paddingBlock: "22px" }}>
        <div>
          <span>MULTIPLICAND (M)</span>
          <strong>4</strong>
          <code>0100</code>
        </div>
        <b>×</b>
        <div>
          <span>MULTIPLIER (Q)</span>
          <strong>5</strong>
          <code>0101</code>
        </div>
        <b>=</b>
        <div className="equation-result">
          <span>PRODUCT (AQ)</span>
          <strong>20</strong>
          <code>0001 0100</code>
        </div>
      </div>

      <div className="register-heading">
        <span>REGISTER TRACE</span>
        <span>PASS 01 / 04</span>
      </div>
      <div className="registers">
        <div>
          <span>A</span>
          <strong>1110</strong>
        </div>
        <div>
          <span>Q</span>
          <strong>0010</strong>
        </div>
        <div>
          <span>Q₋₁</span>
          <strong>1</strong>
        </div>
      </div>
      <div className="operation-line">
        <span className="operation-pulse" />
        Q₀Q₋₁ = 10 <span>→</span> A ← A − M <span>→</span> ASR
      </div>
      <div className="division-teaser">
        <div>
          <span>NON-RESTORING / DIVISION PREVIEW</span>
          <strong>7 ÷ 3</strong>
        </div>
        <dl>
          <div>
            <dt>A</dt>
            <dd>00001</dd>
          </div>
          <div>
            <dt>Q</dt>
            <dd>010</dd>
          </div>
          <div>
            <dt>M</dt>
            <dd>0011</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}