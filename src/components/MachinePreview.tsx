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
          <span>OPERAND A</span>
          <strong>7</strong>
          <code>0111</code>
        </div>
        <b>×</b>
        <div>
          <span>OPERAND B</span>
          <strong>3</strong>
          <code>0011</code>
        </div>
        <b>=</b>
        <div className="equation-result">
          <span>PRODUCT</span>
          <strong>21</strong>
          <code>0001 0101</code>
        </div>
      </div>

      <div className="register-heading">
        <span>REGISTER TRACE</span>
        <span>CLK 01 / 04</span>
      </div>
      <div className="registers">
        <div>
          <span>C</span>
          <strong>0</strong>
        </div>
        <div>
          <span>A</span>
          <strong>0011</strong>
        </div>
        <div>
          <span>Q</span>
          <strong>1001</strong>
        </div>
      </div>
      <div className="operation-line">
        <span className="operation-pulse" />
        Q₀ = 1 <span>→</span> ADD <span>→</span> SHIFT RIGHT
      </div>
      <div className="division-teaser">
        <div>
          <span>NON-RESTORING / DIVISION PREVIEW</span>
          <strong>13 ÷ 3</strong>
        </div>
        <dl>
          <div>
            <dt>A</dt>
            <dd>0001</dd>
          </div>
          <div>
            <dt>Q</dt>
            <dd>0100</dd>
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
