import { useEffect } from "react";

/**
 * Fades elements in the first time they scroll into view.
 *
 * Mark any element with `data-reveal` (optionally `data-reveal-delay="120"` in ms for a
 * stagger). Elements stay visible if JavaScript or IntersectionObserver is unavailable,
 * and when the user prefers reduced motion.
 */
export function useScrollReveal(routeKey: string): void {  
  useEffect(() => {
    const root = document.documentElement;
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) return;

    for (const element of targets) {
      element.style.setProperty("--reveal-delay", `${element.dataset.revealDelay ?? 0}ms`);
    }
    root.classList.add("reveal-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target); // reveal once, never hide again
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    targets.forEach((element) => observer.observe(element));

    return () => {
      observer.disconnect();
      root.classList.remove("reveal-ready");
    };
  }, [routeKey]);
}
