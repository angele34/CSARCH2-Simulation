import { Link } from "../../router";
import { MachinePreview } from "../MachinePreview";

export function Hero() {
  return (
    <main className="hero" id="top">
      <section className="hero-copy" data-reveal>
        <h1>
          Watch integers computed one<em>bit at a time.</em>
        </h1>
        <p className="description">
          Convert decimal to signed and unsigned binary, then run sequential multiplication and
          non-restoring division on 2 to 64+ bit integers, one clock cycle at a time.
        </p>
        <div className="hero-actions">
          <Link className="button button--primary" to="/converter">
            OPEN CONVERTER <span aria-hidden="true">→</span>
          </Link>
          <Link className="button button--secondary" to="/multiplier-divider">
            OPEN MULTIPLIER &amp; DIVIDER
          </Link>
        </div>
        <div className="hero-meta" aria-label="Machine capabilities">
          <span>2—64+ BIT</span>
          <span>UNSIGNED + TWO&apos;S COMPLEMENT</span>
          <span>FULL STEP TRACE</span>
        </div>
      </section>
      <div data-reveal data-reveal-delay="150">
        <MachinePreview />
      </div>
    </main>
  );
}