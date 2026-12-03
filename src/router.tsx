import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

/** Where the app currently is: a path such as "/converter" and an optional #hash. */
interface Location {
  path: string;
  hash: string;
}

interface RouterValue extends Location {
  navigate: (to: string) => void;
}

/** Removes a trailing slash so "/converter/" and "/converter" match. */
function normalizePath(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, "") || "/" : path;
}

/** Reads the browser's current URL into a Location. */
function readLocation(): Location {
  return {
    path: normalizePath(window.location.pathname),
    hash: window.location.hash.replace(/^#/, ""),
  };
}

const RouterContext = createContext<RouterValue>({
  path: "/",
  hash: "",
  navigate: () => {},
});

/**
 * Tiny History-API router (no dependency). Provides the current path and a
 * `navigate` function, handles the browser back/forward buttons, and scrolls
 * to the top (or to the #hash target) after every navigation.
 */
export function Router({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<Location>(readLocation);

  useEffect(() => {
    const onPopState = () => setLocation(readLocation());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // After the new page has rendered: jump to the #hash target, or to the top.
  useEffect(() => {
    if (location.hash) {
      document.getElementById(location.hash)?.scrollIntoView();
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [location]);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    const next = { path: normalizePath(url.pathname), hash: url.hash.replace(/^#/, "") };
    const target = url.pathname + url.search + url.hash;
    if (target !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.pushState(null, "", target);
    }
    setLocation(next);
  }, []);

  const value = useMemo(() => ({ ...location, navigate }), [location, navigate]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

/** Access the current path, hash and the `navigate` function. */
export function useRouter(): RouterValue {
  return useContext(RouterContext);
}

type LinkProps = { to: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">;

/**
 * Drop-in replacement for <a> that navigates without a page reload.
 * Modified clicks (ctrl/cmd/shift, middle button) and target="_blank" keep the
 * browser's normal behavior so "open in new tab" still works.
 */
export function Link({ to, onClick, target, ...rest }: LinkProps) {
  const { navigate } = useRouter();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      target === "_blank"
    ) {
      return;
    }
    event.preventDefault();
    navigate(to);
  };

  return <a {...rest} href={to} target={target} onClick={handleClick} />;
}
