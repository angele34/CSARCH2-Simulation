import { Link } from "../router";
import { BrandMark } from "./BrandMark";

export function Footer() {
  return (
    <footer className="site-footer section-shell">
      <BrandMark />
      <div>
        <Link to="/converter">CONVERTER</Link>
        <Link to="/multiplier">MULTIPLIER</Link>
        <Link to="/divider">DIVIDER</Link>
        <span>CSARCH2 / T12627</span>
      </div>
    </footer>
  );
}
