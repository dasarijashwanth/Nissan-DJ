"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Silky GPU-composited scroll-reveal wrapper using IntersectionObserver.
 * Animates transform (translate3d + subtle scale) and opacity cleanly on scroll,
 * and respects prefers-reduced-motion via CSS in globals.css.
 */
export function ScrollReveal({
  children,
  className,
  delay = 0,
  replay = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  replay?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            if (!replay) observer.unobserve(entry.target);
          } else if (replay && entry.boundingClientRect.top > 0) {
            // Reset only when scrolled back above the element so scrolling down replays smoothly
            setVisible(false);
          }
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -40px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [replay]);

  return (
    <div
      ref={ref}
      className={cn("scroll-reveal", visible && "is-visible", className)}
      style={delay > 0 && visible ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

