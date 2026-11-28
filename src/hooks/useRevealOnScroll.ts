import { useEffect, useState } from "react";

type RevealCallback = () => void;

let observer: IntersectionObserver | null = null;
const callbacks = new WeakMap<Element, RevealCallback>();

function getObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === "undefined") {
    return null;
  }

  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }

          const callback = callbacks.get(entry.target);
          if (!callback) {
            continue;
          }

          callback();
          callbacks.delete(entry.target);
          observer?.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
  }

  return observer;
}

function prefiereReducirMovimiento(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export interface UseRevealOnScrollResult<T extends HTMLElement> {
  ref: (node: T | null) => void;
  visible: boolean;
  shouldAnimate: boolean;
}

export function useRevealOnScroll<T extends HTMLElement>(): UseRevealOnScrollResult<T> {
  const [element, setElement] = useState<T | null>(null);
  const [visible, setVisible] = useState(false);
  const [shouldAnimate] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return (
      typeof IntersectionObserver !== "undefined" &&
      !prefiereReducirMovimiento()
    );
  });

  useEffect(() => {
    if (!shouldAnimate || !element || visible) {
      return;
    }

    const observerInstance = getObserver();
    if (!observerInstance) {
      return;
    }

    callbacks.set(element, () => setVisible(true));
    observerInstance.observe(element);

    return () => {
      callbacks.delete(element);
      observerInstance.unobserve(element);
    };
  }, [element, shouldAnimate, visible]);

  return { ref: setElement, visible, shouldAnimate };
}
