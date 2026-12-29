"use client";

import { useEffect, useRef, useState } from "react";
import { PartyPopper, Sparkles, Trophy, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { AnimatedAmount } from "@/components/ui/AnimatedAmount";
import { formatCurrency } from "@/lib/utils";

const COLORS = ["#10b981", "#34d399", "#f59e0b", "#fbbf24", "#6366f1", "#a78bfa", "#ec4899", "#38bdf8"];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  alpha: number;
  life: number;
  maxLife: number;
  shape: "rect" | "circle" | "ribbon";
}

function playCelebrationChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.09;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.6);
    });
  } catch {
    // Ignore audio errors on restricted devices
  }
}

function FireworksCanvas({ burstKey }: { burstKey: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const particles: Particle[] = [];

    const spawnCannon = (originX: number, originY: number, dirX: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + dirX * (0.28 + Math.random() * 0.55) + (Math.random() - 0.5) * 0.35;
        const speed = 9 + Math.random() * 11;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 5 + Math.random() * 6,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.28,
          alpha: 1,
          life: 0,
          maxLife: 130 + Math.random() * 90,
          shape: i % 5 === 0 ? "circle" : i % 3 === 0 ? "ribbon" : "rect",
        });
      }
    };

    const spawnBurst = (cx: number, cy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
        const speed = 2.5 + Math.random() * 6.5;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          size: 4 + Math.random() * 5,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.22,
          alpha: 1,
          life: 0,
          maxLife: 95 + Math.random() * 65,
          shape: i % 2 === 0 ? "circle" : "rect",
        });
      }
    };

    const w = window.innerWidth;
    const h = window.innerHeight;

    // Opening twin side cannons
    spawnCannon(20, h * 0.88, 1, 70);
    spawnCannon(w - 20, h * 0.88, -1, 70);

    // Staggered firework bursts
    const timers = [
      setTimeout(() => spawnBurst(w * 0.5, h * 0.28, 60), 320),
      setTimeout(() => spawnBurst(w * 0.25, h * 0.35, 45), 750),
      setTimeout(() => spawnBurst(w * 0.75, h * 0.32, 45), 1100),
      setTimeout(() => {
        spawnCannon(w * 0.15, h * 0.92, 0.7, 45);
        spawnCannon(w * 0.85, h * 0.92, -0.7, 45);
      }, 1500),
    ];

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life++;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.19;
        p.rotation += p.vr;
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);

        if (p.life >= p.maxLife || p.y > window.innerHeight + 40) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === "ribbon") {
          ctx.fillRect(-p.size, -p.size / 4, p.size * 2, p.size / 2);
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        }
        ctx.restore();
      }

      if (particles.length > 0 || timers.length > 0) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    const stopTimer = setTimeout(() => cancelAnimationFrame(rafId), 6500);

    return () => {
      cancelAnimationFrame(rafId);
      timers.forEach(clearTimeout);
      clearTimeout(stopTimer);
      window.removeEventListener("resize", resize);
    };
  }, [burstKey]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
    />
  );
}

export function DebtClearedCelebration({ amount }: { amount: number }) {
  const [burstKey, setBurstKey] = useState(1);
  const [showModal, setShowModal] = useState(true);

  function replay(withSound = true) {
    if (withSound) playCelebrationChime();
    setBurstKey((k) => k + 1);
  }

  return (
    <>
      <FireworksCanvas key={burstKey} burstKey={burstKey} />

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Car Debt Cleared celebration"
            onClick={(e) => e.stopPropagation()}
            className="animate-slide-up-fade relative w-full max-w-md overflow-hidden rounded-2xl border border-emerald-400/40 bg-surface-card p-8 text-center shadow-2xl"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(16,185,129,0.22),transparent_62%)]"
            />
            <button
              type="button"
              onClick={() => setShowModal(false)}
              aria-label="Close celebration"
              className="absolute top-3.5 right-3.5 rounded-full p-1.5 text-text-muted transition-colors hover:bg-black/[0.06] hover:text-text-primary"
            >
              <X className="size-4" />
            </button>

            <div className="relative mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 via-yellow-300 to-emerald-400 shadow-[0_0_40px_rgba(16,185,129,0.45)]">
              <Trophy className="size-10 text-slate-900" />
            </div>

            <p className="relative text-xs font-semibold tracking-[0.2em] text-emerald-600 uppercase dark:text-emerald-400">
              Milestone Unlocked
            </p>
            <h2 className="relative mt-1 font-display text-3xl font-bold text-text-primary">
              Car Debt Cleared!
            </h2>
            <p className="relative mt-2 text-sm text-text-secondary">
              You officially broke even and moved into the green on your car.
            </p>

            <div className="relative mt-5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 py-3">
              <p className="text-[11px] font-medium text-emerald-700 uppercase tracking-wide dark:text-emerald-300">
                All-Time Net Savings
              </p>
              <p className="mt-0.5 text-4xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                <AnimatedAmount value={amount} formatType="usd" />
              </p>
            </div>

            <div className="relative mt-6 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => replay(true)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <Sparkles className="size-4" />
                Fireworks &amp; Sound
              </button>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="inline-flex flex-1 items-center justify-center rounded-xl border border-black/[0.1] bg-surface-card px-4 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-black/[0.04]"
              >
                View Stats
              </button>
            </div>
          </div>
        </div>
      )}

      <Card className="relative overflow-hidden border-emerald-500/40 bg-gradient-to-r from-emerald-500/15 via-amber-400/10 to-indigo-500/15 p-5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/25 to-amber-400/25 text-emerald-600 dark:text-emerald-400">
              <PartyPopper className="size-6" />
            </div>
            <div>
              <p className="text-base font-semibold text-emerald-700 dark:text-emerald-300">
                Car Debt Cleared!
              </p>
              <p className="text-sm text-text-secondary">
                All-time Net Savings is{" "}
                <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {formatCurrency(amount)}
                </span>{" "}
                — you&apos;re officially break-even or in the positive!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowModal(true);
                replay(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-surface-card px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-500/10 dark:text-emerald-300"
            >
              <Sparkles className="size-3.5" />
              Celebrate again
            </button>
          </div>
        </div>
      </Card>
    </>
  );
}
