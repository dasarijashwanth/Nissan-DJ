"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const STORAGE_KEY = "dj-privacy-mode";

export function PrivacyToggle() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) === "1";
      const raf = requestAnimationFrame(() => {
        setHidden(saved);
        document.documentElement.setAttribute("data-privacy", saved ? "on" : "off");
      });
      return () => cancelAnimationFrame(raf);
    } catch {
      // ignore
    }
  }, []);

  function toggle() {
    setHidden((prev) => {
      const next = !prev;
      document.documentElement.setAttribute("data-privacy", next ? "on" : "off");
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={hidden}
      aria-label={hidden ? "Show amounts" : "Hide amounts"}
      title={hidden ? "Show amounts" : "Hide amounts"}
      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
    >
      {hidden ? <EyeOff className="size-5 text-indigo-600 dark:text-indigo-400" /> : <Eye className="size-5" />}
    </button>
  );
}
