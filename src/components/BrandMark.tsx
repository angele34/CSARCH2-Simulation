import { Link } from "../router";

export function BrandMark() {
  return (
    <Link className="brand" to="/" aria-label="CSARCH2 Integer Machine home">
      <span className="brand-prompt">&gt;_</span>
      <span>
        CSARCH2
        <small>INTEGER MACHINE</small>
      </span>
    </Link>
  );
}
