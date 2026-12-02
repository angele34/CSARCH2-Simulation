import './style.css'

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** One row of the sequential multiplier's register trace. */
interface MulStep {
  clk: number // clock cycle (0 = load)
  c: number // carry bit
  a: number // accumulator
  q: number // multiplier / low half of the product
  q0: number // the Q0 bit that was inspected this cycle
  added: boolean // true when M was added to A this cycle
}

/* ------------------------------------------------------------------ */
/* Core helpers (kept free of DOM code)                                */
/* ------------------------------------------------------------------ */

/**
 * Formats a non-negative integer as a zero-padded binary string.
 * @param value the integer to format
 * @param bits  the minimum width of the result
 * @returns binary string of exactly `bits` digits (or more if it overflows)
 */
function toBin(value: number, bits: number): string {
  return value.toString(2).padStart(bits, '0')
}

/**
 * Runs the sequential circuit binary multiplier (unsigned) and records
 * the C, A, Q registers after every clock cycle.
 * @param m    multiplicand
 * @param q    multiplier
 * @param bits register width n (also the number of cycles)
 * @returns trace with one load row followed by `bits` clock rows
 */
function multiplierTrace(m: number, q: number, bits: number): MulStep[] {
  const mask = (1 << bits) - 1
  let c = 0
  let a = 0
  let qReg = q
  const steps: MulStep[] = [{ clk: 0, c, a, q: qReg, q0: qReg & 1, added: false }]

  for (let clk = 1; clk <= bits; clk++) {
    const q0 = qReg & 1
    const added = q0 === 1

    // Step 1: if Q0 = 1, add M to A (carry goes into C)
    if (added) {
      const sum = a + m
      c = (sum >> bits) & 1
      a = sum & mask
    }

    // Step 2: shift C, A, Q right by one bit
    qReg = ((a & 1) << (bits - 1)) | (qReg >> 1)
    a = (c << (bits - 1)) | (a >> 1)
    c = 0

    steps.push({ clk, c, a, q: qReg, q0, added })
  }
  return steps
}

/**
 * Builds the decorative binary-digit backdrop.
 * @param rows number of text rows
 * @param cols number of digits per row
 * @returns a block of random 0/1 characters separated by spaces
 */
function binaryBackdrop(rows: number, cols: number): string {
  const lines: string[] = []
  for (let r = 0; r < rows; r++) {
    let line = ''
    for (let col = 0; col < cols; col++) {
      line += (Math.random() < 0.5 ? '0' : '1') + ' '
    }
    lines.push(line)
  }
  return lines.join('\n')
}

/* ------------------------------------------------------------------ */
/* Static demo data for the hero card                                  */
/* ------------------------------------------------------------------ */

const DEMO_BITS = 4
const DEMO_M = 7
const DEMO_Q = 3
const trace = multiplierTrace(DEMO_M, DEMO_Q, DEMO_BITS)
const finalStep = trace[trace.length - 1]
const product = DEMO_M * DEMO_Q
const productBin = toBin((finalStep.a << DEMO_BITS) | finalStep.q, DEMO_BITS * 2)
const productGrouped = `${productBin.slice(0, 4)} ${productBin.slice(4)}`

/** Renders the action line for a clock step, e.g. "Q₀ = 1 → ADD → SHIFT RIGHT". */
function actionMarkup(step: MulStep): string {
  const add = step.added ? '<span class="arrow">→</span><span>ADD</span>' : ''
  return `<span class="dot"></span><span>Q₀ = ${step.q0}</span>${add}<span class="arrow">→</span><span>SHIFT RIGHT</span>`
}

/* ------------------------------------------------------------------ */
/* Markup                                                              */
/* ------------------------------------------------------------------ */

const LOGO_SVG = `
<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#9cc0ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <polyline points="5 7 10 12 5 17"></polyline>
  <line x1="13" y1="17" x2="19" y2="17"></line>
</svg>`

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
<div class="backdrop" aria-hidden="true">${binaryBackdrop(70, 80)}</div>

<header id="navbar">
  <a class="brand" href="#top" aria-label="CSARCH2 Integer Machine">
    <span class="square">${LOGO_SVG}</span>
    <span class="brand-text">
      <span id="title">CSARCH2</span>
      <span id="subtitle">Integer Machine</span>
    </span>
  </a>
  <nav aria-label="Primary">
    <ul id="navbar-links">
      <li><a href="#converter">Converter</a></li>
      <li><a href="#multiplier">Multiplier &amp; Divider</a></li>
      <li><a href="#how-it-works">How it works</a></li>
    </ul>
  </nav>
  <a class="pill pill-outline pill-small" href="#converter">Open Converter <span aria-hidden="true">↗</span></a>
</header>

<main id="top">
  <section id="hero">
    <div class="hero-glow" aria-hidden="true"></div>

    <div class="hero-left">
      <h1 id="content-title">
        Watch integers computed one <span class="grad">bit at a time.</span>
      </h1>
      <p class="hero-sub">
        Convert decimal to signed and unsigned binary, then run sequential multiplication
        and non-restoring division on 2 to 64+ bit integers, one clock cycle at a time
      </p>
      <div class="hero-actions">
        <a class="pill pill-solid" href="#converter">Open Converter <span aria-hidden="true">→</span></a>
        <a class="pill pill-dark" href="#multiplier">Open Multiplier &amp; Divider</a>
      </div>
      <ul class="hero-tags">
        <li>2–64 bit</li>
        <li>Unsigned + two's complement</li>
        <li>Full step trace</li>
      </ul>
    </div>

    <div class="hero-right">
      <div class="machine" role="img" aria-label="Animated preview of a 4-bit sequential multiplier computing 7 times 3">
        <div class="machine-bar">
          <span class="dots"><i></i><i></i><i></i></span>
          <span class="machine-name">SEQUENTIAL_MULTIPLIER.EXE</span>
          <span class="live"><i></i>LIVE</span>
        </div>

        <div class="machine-io">
          <div class="io-cell">
            <span class="label">Operand A</span>
            <span class="big">${DEMO_M}</span>
            <span class="bin">${toBin(DEMO_M, DEMO_BITS)}</span>
          </div>
          <span class="op">×</span>
          <div class="io-cell">
            <span class="label">Operand B</span>
            <span class="big">${DEMO_Q}</span>
            <span class="bin">${toBin(DEMO_Q, DEMO_BITS)}</span>
          </div>
          <span class="op">=</span>
          <div class="io-cell io-product">
            <span class="label">Product</span>
            <span class="big">${product}</span>
            <span class="bin">${productGrouped}</span>
          </div>
        </div>

        <div class="trace-head">
          <span>Register trace</span>
          <span id="clk-label">CLK 01 / 0${DEMO_BITS}</span>
        </div>
        <div class="regs">
          <div class="reg"><span class="label">C</span><span class="reg-val" id="reg-c">0</span></div>
          <div class="reg"><span class="label">A</span><span class="reg-val" id="reg-a">0000</span></div>
          <div class="reg"><span class="label">Q</span><span class="reg-val" id="reg-q">0000</span></div>
        </div>
        <div class="action-row" id="action-row"></div>

        <div class="division-preview">
          <div>
            <span class="label">Non-restoring / division preview</span>
            <span class="div-expr">13 ÷ 3</span>
          </div>
          <span class="mini">A 0001</span>
          <span class="mini">Q 0100</span>
          <span class="mini">M 0011</span>
        </div>
      </div>
    </div>
  </section>

  <section id="simulators">
    <p class="eyebrow">01 / Simulators</p>
    <h2>Choose your machine.</h2>
    <p class="section-sub">Two focused tools. No black boxes.</p>

    <div class="cards">
      <a class="card" id="converter" href="#converter">
        <div class="card-head"><span>Converter</span><span>DEC ⇄ BIN</span></div>
        <div class="conv">
          <div class="conv-row">
            <span class="conv-in">−42</span>
            <span class="conv-arrow">→</span>
            <span class="conv-out">1101 0110</span>
          </div>
          <span class="conv-label">Signed / 8-bit</span>
          <div class="conv-row">
            <span class="conv-in">42</span>
            <span class="conv-arrow">→</span>
            <span class="conv-out">0010 1010</span>
          </div>
          <span class="conv-label">Unsigned</span>
          <span class="err-pill"><b>!</b> 300 doesn't fit in 8 bits (0 to 255)</span>
        </div>
        <h3>Decimal to binary</h3>
        <p>Convert decimal to unsigned and signed binary for 2 to 64+ bits, with out-of-range detection.</p>
        <div class="card-foot"><span>Open Converter</span><span aria-hidden="true">↗</span></div>
      </a>

      <a class="card card-active" id="multiplier" href="#multiplier">
        <div class="card-head"><span>Multiplier &amp; Divider</span><span>Step trace</span></div>
        <div class="table-wrap">
          <table class="mini-table">
            <thead><tr><th>CLK</th><th>C</th><th>A</th><th>Q</th><th>ACTION</th></tr></thead>
            <tbody>
              <tr><td>00</td><td>0</td><td>0000</td><td>0011</td><td>LOAD</td></tr>
              <tr><td>01</td><td>0</td><td>0011</td><td>1001</td><td>ADD, SHR</td></tr>
              <tr><td>02</td><td>0</td><td>0101</td><td>0100</td><td>ADD, SHR</td></tr>
            </tbody>
          </table>
        </div>
        <h3>Multiplier &amp; Divider</h3>
        <p>Sequential shift-and-add multiplication and non-restoring division, shown clock cycle by clock cycle. Accepts decimal or binary operands.</p>
        <div class="card-foot"><span>Open Multiplier &amp; Divider</span><span aria-hidden="true">↗</span></div>
      </a>
    </div>

    <ul class="chips">
      <li>Decimal or binary input</li>
      <li>Negatives &amp; overflow</li>
      <li>Division by zero handled</li>
    </ul>
  </section>

  <section id="how-it-works">
    <p class="eyebrow">02 / How it works</p>
    <h2>From value to voltage.</h2>
    <p class="section-sub">Every answer includes the complete path.</p>

    <div class="steps">
      <article class="step">
        <div class="step-demo">
          <span class="label">Operand</span>
          <span class="step-num">42</span>
          <span class="tag">8-bit</span>
        </div>
        <span class="step-index">01</span>
        <h3>Configure</h3>
        <p>Enter decimal or binary operands and choose a bit width (2 to 64+).</p>
      </article>

      <article class="step">
        <div class="step-demo">
          <span class="play" aria-hidden="true"><svg viewBox="0 0 10 10" width="10" height="10"><path d="M2 1 L9 5 L2 9 Z" fill="#0a0d24"/></svg></span>
          <span class="tag tag-step">Step</span>
          <span class="tag tag-right">CLK 02</span>
        </div>
        <span class="step-index">02</span>
        <h3>Execute</h3>
        <p>Run automatically or step one clock cycle at a time.</p>
      </article>

      <article class="step">
        <div class="step-demo">
          <span class="label">A</span>
          <s class="old">0011</s>
          <span class="new">0101</span>
          <span class="tag tag-right">Changed</span>
        </div>
        <span class="step-index">03</span>
        <h3>Understand</h3>
        <p>See what changed in each register, and why, at every cycle, plus the final result in binary and decimal.</p>
      </article>
    </div>
  </section>
</main>

<footer id="footer">
  <a class="brand" href="#top" aria-label="Back to top">
    <span class="square">${LOGO_SVG}</span>
    <span class="brand-text">
      <span id="title-foot" class="foot-title">CSARCH2</span>
      <span id="subtitle-foot" class="foot-sub">Integer Machine</span>
    </span>
  </a>
  <span class="foot-meta">CSARCH2 / T12827</span>
</footer>
`

/* ------------------------------------------------------------------ */
/* Hero animation: cycle through the multiplier's clock steps          */
/* ------------------------------------------------------------------ */

const regC = document.querySelector<HTMLSpanElement>('#reg-c')!
const regA = document.querySelector<HTMLSpanElement>('#reg-a')!
const regQ = document.querySelector<HTMLSpanElement>('#reg-q')!
const clkLabel = document.querySelector<HTMLSpanElement>('#clk-label')!
const actionRow = document.querySelector<HTMLDivElement>('#action-row')!

/**
 * Shows one clock cycle of the trace in the hero card.
 * @param index index into `trace` (1..bits; 0 is the load row and is skipped)
 */
function showStep(index: number): void {
  const step = trace[index]
  regC.textContent = String(step.c)
  regA.textContent = toBin(step.a, DEMO_BITS)
  regQ.textContent = toBin(step.q, DEMO_BITS)
  clkLabel.textContent = `CLK ${String(step.clk).padStart(2, '0')} / ${String(DEMO_BITS).padStart(2, '0')}`
  actionRow.innerHTML = actionMarkup(step)

  // Restart the flash animation so the change is visible each cycle
  for (const el of [regC, regA, regQ]) {
    el.classList.remove('flash')
    void el.offsetWidth
    el.classList.add('flash')
  }
}

let current = 1
showStep(current)

// Respect users who prefer reduced motion: keep the first step static
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  window.setInterval(() => {
    current = current >= DEMO_BITS ? 1 : current + 1
    showStep(current)
  }, 1800)
}