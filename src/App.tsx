import { useEffect, type ReactNode } from "react";
import { useScrollReveal } from "./hooks/useScrollReveal";
import { AmbientBits } from "./components/AmbientBits";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { ArithmeticPage } from "./pages/ArithmeticPage";
import { ConverterPage } from "./pages/ConverterPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { Router, useRouter } from "./router";

const SITE_NAME = "CSARCH2 Integer Machine";

/**
 * Picks the page and document title for a path.
 * /multiplier-divider is the combined entry point and opens on multiplication.
 */
function resolveRoute(path: string): { title: string; page: ReactNode } {
  switch (path) {
    case "/":
      return { title: SITE_NAME, page: <HomePage /> };
    case "/converter":
      return { title: `Converter | ${SITE_NAME}`, page: <ConverterPage /> };
    case "/multiplier":
    case "/multiplier-divider":
      return { title: `Multiplier | ${SITE_NAME}`, page: <ArithmeticPage operation="multiply" /> };
    case "/divider":
      return { title: `Divider | ${SITE_NAME}`, page: <ArithmeticPage operation="divide" /> };
    default:
      return { title: `Not found | ${SITE_NAME}`, page: <NotFoundPage /> };
  }
}

/** Page chrome (background, header, footer) around the routed page. */
function Shell() {
  const { path } = useRouter();
  useScrollReveal(path);
  const { title, page } = resolveRoute(path);

  useEffect(() => {
    document.documentElement.dataset.direction = "mono";
  }, []);

  useEffect(() => {
    document.title = title;
    // The ambient bit grid dims the area behind text; a resize event makes it re-measure the new page.
    window.dispatchEvent(new Event("resize"));
  }, [path, title]);

  return (
    <div className="app">
      <AmbientBits variant="mono" />
       <div className="aurora" aria-hidden="true">
        <span className="aurora__coral" />
        <span className="aurora__blue" />
        <span className="aurora__deep" />
      </div>
      <Header />
      {page}
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Shell />
    </Router>
  );
}
