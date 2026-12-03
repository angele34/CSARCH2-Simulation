import { Link } from "../router";

/** Shown for any path that is not a known route. */
export function NotFoundPage() {
  return (
    <main className="page section-shell">
      <div className="section-intro">
        <p className="section-index">404 / NOT FOUND</p>
        <div>
          <h2>No such machine.</h2>
          <p>That address doesn&apos;t lead anywhere. Pick one of the tools instead.</p>
        </div>
      </div>
      <div className="chip-row">
        <Link className="button button--primary" to="/">
          BACK HOME
        </Link>
        <Link className="button button--secondary" to="/converter">
          CONVERTER
        </Link>
        <Link className="button button--secondary" to="/multiplier-divider">
          MULTIPLIER &amp; DIVIDER
        </Link>
      </div>
    </main>
  );
}
