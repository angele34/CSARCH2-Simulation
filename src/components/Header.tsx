import { Link, useRouter } from "../router";
import { BrandMark } from "./BrandMark";

export function Header() {
  const { path, hash } = useRouter();
  const onConverter = path === "/converter";
  const onArithmetic = ["/multiplier", "/divider", "/multiplier-divider"].includes(path);
  const onProcess = path === "/" && hash === "process";

  const ctaTo = onConverter ? "/multiplier-divider" : "/converter";
  const ctaLabel = onConverter ? "MULTIPLIER & DIVIDER" : "OPEN CONVERTER";

  return (
    <header className="site-header">
      <BrandMark />
      <nav aria-label="Page navigation">
        <Link to="/converter" aria-current={onConverter ? "page" : undefined}>
          CONVERTER
        </Link>
        <Link to="/multiplier-divider" aria-current={onArithmetic ? "page" : undefined}>
          MULTIPLIER &amp; DIVIDER
        </Link>
        <Link to="/#process" aria-current={onProcess ? "location" : undefined}>
          HOW IT WORKS
        </Link>
      </nav>
      <Link className="header-action" to={ctaTo}>
        {ctaLabel} <span aria-hidden="true">→</span>
      </Link>
    </header>
  );
}