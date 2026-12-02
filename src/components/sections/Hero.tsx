import { MachinePreview } from "../MachinePreview";

export function Hero() {
  return (
    <main className="hero" id="top">
      <section className="hero-copy">
        <h1>
          Watch integers computed <em>one bit at a time.</em>
        </h1>
        <p className="description">
          Convert decimal to signed and unsigned binary, then run sequential multiplication and
          non-restoring division on 2 to 64+ bit integers, one clock cycle at a time.
        </p>
        <div className="hero-actions">
          <a className="button button--primary" href="#converter">
            OPEN CONVERTER <span aria-hidden="true">→</span>
          </a>
          <a className="button button--secondary" href="#multiplier-divider">
            OPEN MULTIPLIER &amp; DIVIDER
          </a>
        </div>
        <div className="hero-meta" aria-label="Machine capabilities">
          <span>2—64 BIT</span>
          <span>UNSIGNED + TWO&apos;S COMPLEMENT</span>
          <span>FULL STEP TRACE</span>
        </div>
      </section>
      <MachinePreview />
    </main>
  );
}
