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
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  shape: "rect" | "circle" | "ribbon" | "spark" | "twinkle";
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  exploded: boolean;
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
    const rockets: Rocket[] = [];

    const spawnCannon = (originX: number, originY: number, dirX: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + dirX * (0.25 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.4;
        const speed = 9 + Math.random() * 12;
        particles.push({
          x: originX,
          y: originY,
          prevX: originX,
          prevY: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 5 + Math.random() * 6,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.28,
          alpha: 1,
          life: 0,
          maxLife: 140 + Math.random() * 90,
          gravity: 0.19,
          drag: 0.985,
          shape: i % 5 === 0 ? "circle" : i % 3 === 0 ? "ribbon" : "rect",
        });
      }
    };

    const spawnFirecrackerBurst = (cx: number, cy: number, color: string, count = 64) => {
      // Bright outer ring of glowing spark streaks
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = 2.8 + Math.random() * 7.8;
        particles.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.2 + Math.random() * 2.5,
          color: i % 4 === 0 ? "#ffffff" : i % 3 === 0 ? COLORS[Math.floor(Math.random() * COLORS.length)] : color,
          rotation: 0,
          vr: 0,
          alpha: 1,
          life: 0,
          maxLife: 55 + Math.random() * 45,
          gravity: 0.08,
          drag: 0.96,
          shape: "spark",
        });
      }
      // Inner glittering crackle core
      for (let i = 0; i < 20; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.8 + Math.random() * 3.2;
        particles.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2 + Math.random() * 3,
          color: "#fef08a",
          rotation: Math.random() * Math.PI,
          vr: 0.15,
          alpha: 1,
          life: 0,
          maxLife: 40 + Math.random() * 30,
          gravity: 0.04,
          drag: 0.95,
          shape: "twinkle",
        });
      }
    };

    const spawnPageSparkles = (count: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (let i = 0; i < count; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: (Math.random() - 0.5) * 0.7,
          vy: -0.4 - Math.random() * 1.1,
          size: 2 + Math.random() * 3.5,
          color: i % 2 === 0 ? "#fde047" : COLORS[Math.floor(Math.random() * COLORS.length)],
          rotation: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.15,
          alpha: 1,
          life: 0,
          maxLife: 80 + Math.random() * 80,
          gravity: 0,
          drag: 0.995,
          shape: "twinkle",
        });
      }
    };

    const launchRocket = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      rockets.push({
        x: w * (0.08 + Math.random() * 0.84),
        y: h + 10,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -(11 + Math.random() * 5.5),
        targetY: h * (0.12 + Math.random() * 0.42),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        exploded: false,
      });
    };

    const w = window.innerWidth;
    const h = window.innerHeight;

    // Opening twin side cannons + full-page sparkles + initial rocket salvo
    spawnCannon(20, h * 0.88, 1, 75);
    spawnCannon(w - 20, h * 0.88, -1, 75);
    spawnPageSparkles(60);
    launchRocket();
    launchRocket();
    launchRocket();

    const timers: ReturnType<typeof setTimeout>[] = [
      setTimeout(() => { launchRocket(); launchRocket(); }, 450),
      setTimeout(() => { spawnPageSparkles(45); launchRocket(); launchRocket(); launchRocket(); }, 1050),
      setTimeout(() => { launchRocket(); launchRocket(); }, 1750),
      setTimeout(() => {
        spawnCannon(w * 0.15, h * 0.92, 0.65, 50);
        spawnCannon(w * 0.85, h * 0.92, -0.65, 50);
        launchRocket();
        launchRocket();
      }, 2400),
      setTimeout(() => { spawnPageSparkles(50); launchRocket(); launchRocket(); launchRocket(); }, 3200),
      setTimeout(() => { launchRocket(); launchRocket(); }, 4100),
      setTimeout(() => { spawnPageSparkles(40); launchRocket(); launchRocket(); }, 5000),
      setTimeout(() => { launchRocket(); launchRocket(); launchRocket(); }, 6000),
    ];

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // Update & draw rising firecracker rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.14;

        // Rising spark tail
        particles.push({
          x: r.x + (Math.random() - 0.5) * 3,
          y: r.y,
          prevX: r.x,
          prevY: r.y + 4,
          vx: (Math.random() - 0.5) * 0.8,
          vy: 1.5 + Math.random() * 1.5,
          size: 2.2,
          color: "#fde68a",
          rotation: 0,
          vr: 0,
          alpha: 0.9,
          life: 0,
          maxLife: 18,
          gravity: 0.05,
          drag: 0.94,
          shape: "spark",
        });

        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY || r.vy >= -0.5) {
          spawnFirecrackerBurst(r.x, r.y, r.color, 64);
          rockets.splice(i, 1);
        }
      }

      // Draw particles (additive glow for sparks & twinkles)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life++;
        p.prevX = p.x;
        p.prevY = p.y;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.rotation += p.vr;
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);

        if (p.life >= p.maxLife || p.y > window.innerHeight + 50) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;

        if (p.shape === "spark") {
          ctx.globalCompositeOperation = "lighter";
          ctx.lineWidth = p.size;
          ctx.lineCap = "round";
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else if (p.shape === "twinkle") {
          ctx.globalCompositeOperation = "lighter";
          const twinkle = 0.45 + 0.55 * Math.sin(p.life * 0.45);
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;
          const s = p.size;
          // 4-point star sparkle
          ctx.beginPath();
          ctx.moveTo(0, -s * 1.4);
          ctx.lineTo(s * 0.35, -s * 0.35);
          ctx.lineTo(s * 1.4, 0);
          ctx.lineTo(s * 0.35, s * 0.35);
          ctx.lineTo(0, s * 1.4);
          ctx.lineTo(-s * 0.35, s * 0.35);
          ctx.lineTo(-s * 1.4, 0);
          ctx.lineTo(-s * 0.35, -s * 0.35);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === "circle") {
          ctx.translate(p.x, p.y);
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === "ribbon") {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillRect(-p.size, -p.size / 4, p.size * 2, p.size / 2);
        } else {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    const stopTimer = setTimeout(() => cancelAnimationFrame(rafId), 10500);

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
