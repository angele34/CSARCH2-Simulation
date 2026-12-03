import { BrandMark } from "./BrandMark";

export function Header() {
  return (
    <header className="site-header">
      <BrandMark />
      <nav aria-label="Page navigation">
        <a href="#converter">CONVERTER</a>
        <a href="#multiplier-divider">MULTIPLIER &amp; DIVIDER</a>
        <a href="#process">HOW IT WORKS</a>
      </nav>
      <a className="header-action" href="#converter">
        OPEN CONVERTER <span aria-hidden="true">↗</span>
      </a>
    </header>
  );
}
