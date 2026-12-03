import { useEffect } from "react";
import { AmbientBits } from "./components/AmbientBits";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/sections/Hero";
import { Modules } from "./components/sections/Modules";
import { Process } from "./components/sections/Process";

export default function App() {
  useEffect(() => {
    document.documentElement.dataset.direction = "mono";
  }, []);

  return (
    <div className="app">
      <AmbientBits variant="mono" />
      <div className="aurora" aria-hidden="true">
        <span className="aurora__coral" />
        <span className="aurora__blue" />
        <span className="aurora__deep" />
      </div>
      <Header />
      <Hero />
      <Modules />
      <Process />
      <Footer />
    </div>
  );
}
