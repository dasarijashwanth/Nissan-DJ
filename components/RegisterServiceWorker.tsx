"use client";

import { useEffect } from "react";

export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    let cancelled = false;

    // Verify /serwist/sw.js is healthy before registering — avoids repeated 500s / stalled
    // loads if the dynamic route isn't available on the current serverless runtime.
    fetch("/serwist/sw.js", { method: "HEAD", cache: "no-store" })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.unregister()));
          return;
        }
        await navigator.serviceWorker.register("/serwist/sw.js");
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
