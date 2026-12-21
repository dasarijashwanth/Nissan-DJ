import { useEffect, useState } from "react";

/**
 * Smooth 60/120fps count-up using requestAnimationFrame with cubic ease-out.
 * Automatically respects prefers-reduced-motion.
 */
export function useCountUp(target: number, duration = 700): number {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      duration <= 0 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const raf = requestAnimationFrame(() => setCurrent(target));
      return () => cancelAnimationFrame(raf);
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out for a smooth, natural deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(target * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setCurrent(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return current;
}
