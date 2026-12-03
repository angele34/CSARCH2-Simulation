import { Hero } from "../components/sections/Hero";
import { Modules } from "../components/sections/Modules";
import { Process } from "../components/sections/Process";

/** Landing page: hero, the two simulator cards, and the how-it-works steps. */
export function HomePage() {
  return (
    <>
      <Hero />
      <Modules />
      <Process />
    </>
  );
}
