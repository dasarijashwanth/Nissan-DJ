"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Target,
  CheckCircle2,
  Circle,
  Flame,
  Trophy,
  Calendar as CalendarIcon,
  Plus,
  Trash2,
  Sun,
  Sunset,
  Moon,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { AnimatedAmount } from "@/components/ui/AnimatedAmount";
import { useToast } from "@/components/ui/Toast";
import { TiltCard } from "@/components/vision/TiltCard";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { cn, formatDate } from "@/lib/utils";

const CATEGORY_GRADIENT: Record<string, string> = {
  Money: "from-emerald-400 via-teal-400 to-cyan-400",
  Career: "from-indigo-400 via-violet-400 to-purple-500",
  Health: "from-rose-400 via-pink-500 to-orange-400",
  Family: "from-amber-400 via-orange-400 to-pink-400",
  Learning: "from-sky-400 via-blue-500 to-indigo-500",
  Lifestyle: "from-violet-400 via-fuchsia-400 to-pink-400",
};
import type {
  AchievementDTO,
  DailyRoutineLogDTO,
  RoutineHabitDTO,
  VisionGoalDTO,
} from "@/lib/visionQueries";

const CATEGORIES = ["Career", "Money", "Health", "Family", "Learning", "Lifestyle"] as const;
const QUARTERS = ["Q1", "Q2", "Q3", "Q4", "All Year"] as const;
const BLOCKS = [
  { key: "morning", label: "Morning", icon: Sun },
  { key: "afternoon", label: "Afternoon", icon: Sunset },
  { key: "evening", label: "Evening", icon: Moon },
] as const;

type SubTab = "board" | "routine" | "calendar" | "achievements";

function isoToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function VisionBoardClient({
  dbReady,
  goals,
  habits,
  logs,
  achievements,
}: {
  dbReady: boolean;
  goals: VisionGoalDTO[];
  habits: RoutineHabitDTO[];
  logs: DailyRoutineLogDTO[];
  achievements: AchievementDTO[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<SubTab>("board");
  const heroRef = useRef<HTMLDivElement>(null);

  // Apple-style scroll-linked hero depth: smooth scale, subtle parallax drift & fade
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / 380));
      hero.style.transform = `translate3d(0, ${(p * -24).toFixed(1)}px, 0) scale(${(1 - p * 0.055).toFixed(4)})`;
      hero.style.opacity = `${(1 - p * 0.4).toFixed(3)}`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  const today = isoToday();
  const [selectedDate, setSelectedDate] = useState(today);
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  // Goal form
  const [gTitle, setGTitle] = useState("");
  const [gCat, setGCat] = useState<string>("Money");
  const [gQ, setGQ] = useState<string>("Q1");
  const [gWhy, setGWhy] = useState("");
  const [gImg, setGImg] = useState("");
  const [busy, setBusy] = useState(false);

  // Habit form
  const [hTitle, setHTitle] = useState("");
  const [hBlock, setHBlock] = useState<"morning" | "afternoon" | "evening">("morning");

  // Achievement form
  const [aTitle, setATitle] = useState("");
  const [aCat, setACat] = useState<string>("Lifestyle");
  const [aNotes, setANotes] = useState("");

  // Daily reflection
  const logByDate = useMemo(() => {
    const m = new Map<string, DailyRoutineLogDTO>();
    for (const l of logs) m.set(l.date, l);
    return m;
  }, [logs]);

  const activeLog = logByDate.get(selectedDate);
  const [mood, setMood] = useState<number>(activeLog?.mood ?? 4);
  const [win, setWin] = useState(activeLog?.win ?? "");
  const [lesson, setLesson] = useState(activeLog?.lesson ?? "");
  const [focus, setFocus] = useState(activeLog?.focus ?? "");

  function selectCalendarDate(dateStr: string) {
    setSelectedDate(dateStr);
    const l = logByDate.get(dateStr);
    setMood(l?.mood ?? 4);
    setWin(l?.win ?? "");
    setLesson(l?.lesson ?? "");
    setFocus(l?.focus ?? "");
  }

  // Stats
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const dayOfYear = Math.max(1, Math.floor((now.getTime() - startOfYear.getTime()) / 86400000) + 1);
  const daysInYear = now.getFullYear() % 4 === 0 ? 366 : 365;
  const daysLeft = Math.max(0, daysInYear - dayOfYear);

  const avgProgress = goals.length > 0 ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length) : 0;
  const completedGoals = goals.filter((g) => g.status === "completed").length;

  const streak = useMemo(() => {
    if (habits.length === 0) return 0;
    let count = 0;
    const d = new Date();
    for (let i = 0; i < 366; i++) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const log = logByDate.get(key);
      if (log && log.completedHabitIds.length > 0) count++;
      else if (i > 0) break;
      d.setDate(d.getDate() - 1);
    }
    return count;
  }, [habits.length, logByDate]);

  // 84-day (12-week) consistency heatmap
  const heatmapDays = useMemo(() => {
    const out: { date: string; ratio: number }[] = [];
    const base = new Date();
    for (let i = 83; i >= 0; i--) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const log = logByDate.get(key);
      const ratio = habits.length > 0 && log ? Math.min(1, log.completedHabitIds.length / habits.length) : 0;
      out.push({ date: key, ratio });
    }
    return out;
  }, [habits.length, logByDate]);

  async function addGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!gTitle.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/vision/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: gTitle, category: gCat, quarter: gQ, why: gWhy, imageUrl: gImg }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(j.error ?? "Could not add goal");
        return;
      }
      setGTitle("");
      setGWhy("");
      setGImg("");
      toast.success("Goal added to 2027 Vision Board!");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function updateGoal(id: string, patch: { progress?: number; status?: "active" | "completed" }) {
    const res = await fetch(`/api/vision/goals/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      if (patch.status === "completed") toast.success("Goal completed — logged to Achievements!");
      router.refresh();
    }
  }

  async function deleteGoal(id: string) {
    if (!confirm("Delete this vision goal?")) return;
    const res = await fetch(`/api/vision/goals/${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  async function addHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!hTitle.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/vision/habits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: hTitle, block: hBlock }),
      });
      if (res.ok) {
        setHTitle("");
        toast.success("Habit added!");
        router.refresh();
      } else {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(j.error ?? "Could not add habit");
      }
    } finally {
      setBusy(false);
    }
  }

  async function deleteHabit(id: string) {
    const res = await fetch(`/api/vision/habits/${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  async function toggleHabitForDate(date: string, habitId: string) {
    const existing = logByDate.get(date)?.completedHabitIds ?? [];
    const next = existing.includes(habitId) ? existing.filter((x) => x !== habitId) : [...existing, habitId];
    const res = await fetch("/api/vision/daily", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, completedHabitIds: next }),
    });
    if (res.ok) router.refresh();
  }

  async function saveReflection(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/vision/daily", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: selectedDate, mood, win, lesson, focus }),
      });
      if (res.ok) {
        toast.success("Daily reflection saved!");
        router.refresh();
      } else {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(j.error ?? "Could not save reflection");
      }
    } finally {
      setBusy(false);
    }
  }

  async function addAchievement(e: React.FormEvent) {
    e.preventDefault();
    if (!aTitle.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/vision/achievements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: aTitle, category: aCat, notes: aNotes }),
      });
      if (res.ok) {
        setATitle("");
        setANotes("");
        toast.success("Achievement unlocked!");
        router.refresh();
      } else {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(j.error ?? "Could not save achievement");
      }
    } finally {
      setBusy(false);
    }
  }

  async function deleteAchievement(id: string) {
    if (!confirm("Delete this achievement?")) return;
    const res = await fetch(`/api/vision/achievements/${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  // Monthly calendar grid
  const firstDay = new Date(calMonth.year, calMonth.month, 1).getDay();
  const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
  const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(
    new Date(calMonth.year, calMonth.month, 1)
  );

  const todayDone = (logByDate.get(today)?.completedHabitIds ?? []).length;
  const todayPct = habits.length > 0 ? Math.round((todayDone / habits.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Luxury Aurora Hero Banner — Apple Scroll-Linked Depth */}
      <div
        ref={heroRef}
        className="relative overflow-hidden rounded-3xl border border-violet-400/25 bg-[#0e0b1f]/90 p-6 text-white shadow-[0_24px_80px_-20px_rgba(124,58,237,0.55)] backdrop-blur-xl will-change-transform sm:p-10"
      >
        <div
          aria-hidden="true"
          className="vision-orb pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-indigo-500/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="vision-orb-delay pointer-events-none absolute -right-16 -bottom-24 size-72 rounded-full bg-fuchsia-500/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/12 blur-3xl"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-widest text-violet-200 uppercase backdrop-blur-md">
              <Sparkles className="size-3.5 text-amber-300" />
              2027 Vision OS
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              <span className="vision-gradient-text">Design Your Best Year</span>
            </h1>
            <p className="mt-2 text-sm text-indigo-100/75">
              Day <span className="font-semibold text-white">{dayOfYear}</span> of {daysInYear} ·{" "}
              <span className="font-semibold text-amber-300">{daysLeft} days</span> left to make 2027 unforgettable
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Animated Goal Progress Ring */}
            <div className="relative flex size-20 shrink-0 items-center justify-center rounded-full bg-white/5 backdrop-blur-md">
              <svg width={80} height={80} className="-rotate-90">
                <circle cx={40} cy={40} r={33} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={6} />
                <circle
                  cx={40}
                  cy={40}
                  r={33}
                  fill="none"
                  stroke="url(#visionRingGrad)"
                  strokeWidth={6}
                  strokeDasharray={2 * Math.PI * 33}
                  strokeDashoffset={2 * Math.PI * 33 * (1 - avgProgress / 100)}
                  strokeLinecap="round"
                  className="transition-all duration-700"
                />
                <defs>
                  <linearGradient id="visionRingGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#818cf8" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="absolute text-sm font-bold tabular-nums text-white">
                <AnimatedAmount value={avgProgress} formatType="percent0" />
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white/15">
                <p className="inline-flex items-center gap-1 text-[11px] text-indigo-100/80">
                  <Flame className="size-3 text-amber-400" />
                  Streak
                </p>
                <p className="text-xl font-bold tabular-nums text-white">
                  <AnimatedAmount value={streak} formatType="integer" />d
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5 hover:bg-white/15">
                <p className="inline-flex items-center gap-1 text-[11px] text-indigo-100/80">
                  <Trophy className="size-3 text-emerald-400" />
                  Wins
                </p>
                <p className="text-xl font-bold tabular-nums text-emerald-300">
                  <AnimatedAmount value={achievements.length} formatType="integer" />
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {!dbReady && (
        <Card className="flex items-start gap-3 border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-semibold">One-time database setup needed</p>
            <p className="text-xs opacity-90">
              Run the SQL in <code>prisma/migrations/20270101000000_add_vision_board/migration.sql</code> inside your Supabase SQL Editor to enable saving &amp; syncing across phone and laptop.
            </p>
          </div>
        </Card>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "board", label: "Vision Board", icon: Target },
            { key: "routine", label: `Daily Routine (${todayPct}%)`, icon: CheckCircle2 },
            { key: "calendar", label: "Daily Calendar", icon: CalendarIcon },
            { key: "achievements", label: `Achievements (${achievements.length})`, icon: Trophy },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]",
              tab === t.key
                ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-[0_8px_24px_-6px_rgba(99,102,241,0.55)]"
                : "border border-black/[0.08] bg-surface-card text-text-secondary hover:border-violet-400/40 hover:bg-violet-500/[0.06]"
            )}
          >
            <t.icon className="size-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: VISION BOARD */}
      {tab === "board" && (
        <div key="board" className="vision-tab-enter space-y-6">
          <Card className="p-5">
            <p className="mb-3 text-sm font-medium text-text-secondary">Pin a 2027 Goal</p>
            <form onSubmit={addGoal} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Input label="Goal Title" placeholder="e.g. Save $10,000 / Run 5K" value={gTitle} onChange={(e) => setGTitle(e.target.value)} required />
              <Select label="Category" value={gCat} onChange={(e) => setGCat(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
              <Select label="Target Quarter" value={gQ} onChange={(e) => setGQ(e.target.value)}>
                {QUARTERS.map((q) => <option key={q} value={q}>{q}</option>)}
              </Select>
              <Input label="Why It Matters (optional)" placeholder="Your motivation..." value={gWhy} onChange={(e) => setGWhy(e.target.value)} />
              <Input label="Image URL (optional)" placeholder="https://..." value={gImg} onChange={(e) => setGImg(e.target.value)} />
              <div className="flex items-end">
                <Button type="submit" className="w-full" loading={busy}>
                  <Plus className="size-4" />
                  Add to Vision Board
                </Button>
              </div>
            </form>
          </Card>

          {goals.length === 0 ? (
            <Card className="py-14 text-center text-sm text-text-muted">
              No 2027 goals pinned yet — add your first goal above! ({completedGoals} completed)
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {goals.map((g, idx) => (
                <ScrollReveal key={g.id} delay={Math.min(idx * 55, 280)}>
                <TiltCard className={cn("flex h-full flex-col bg-[#110e24]/85 text-slate-100 backdrop-blur-xl", g.status === "completed" && "ring-2 ring-emerald-400/60")}>
                  <div className={cn("h-1.5 w-full bg-gradient-to-r", CATEGORY_GRADIENT[g.category] ?? CATEGORY_GRADIENT.Lifestyle)} />
                  {g.imageUrl && (
                    <div className="h-40 w-full overflow-hidden bg-black/[0.06]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={g.imageUrl} alt={g.title} className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105" />
                    </div>
                  )}
                  <div className="relative z-20 flex flex-1 flex-col gap-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                          {g.category} · {g.quarter}
                        </span>
                        <h3 className="mt-1.5 text-base font-semibold text-text-primary">{g.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteGoal(g.id)}
                        aria-label={`Delete ${g.title}`}
                        className="rounded p-1 text-text-muted hover:bg-red-500/10 hover:text-red-500"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                    {g.why && <p className="text-xs text-text-muted">{g.why}</p>}
                    <div className="mt-auto space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-muted">Progress</span>
                        <span className="font-semibold tabular-nums text-text-primary">{g.progress}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={g.progress}
                        onChange={(e) => updateGoal(g.id, { progress: Number(e.target.value) })}
                        className="w-full accent-indigo-600"
                      />
                      <Button
                        size="sm"
                        variant={g.status === "completed" ? "outline" : "primary"}
                        className="w-full"
                        onClick={() =>
                          updateGoal(g.id, {
                            status: g.status === "completed" ? "active" : "completed",
                            progress: g.status === "completed" ? 50 : 100,
                          })
                        }
                      >
                        <CheckCircle2 className="size-3.5" />
                        {g.status === "completed" ? "Completed! (Reopen)" : "Mark Completed"}
                      </Button>
                    </div>
                  </div>
                </TiltCard>
                </ScrollReveal>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DAILY ROUTINE */}
      {tab === "routine" && (
        <div key="routine" className="vision-tab-enter space-y-6">
          <Card className="p-5">
            <p className="mb-3 text-sm font-medium text-text-secondary">Add a Daily Habit</p>
            <form onSubmit={addHabit} className="flex flex-wrap items-end gap-3">
              <Input label="Habit" placeholder="e.g. Workout 30 min, Read 20 pages" value={hTitle} onChange={(e) => setHTitle(e.target.value)} className="min-w-[220px] flex-1" required />
              <Select label="Time Block" value={hBlock} onChange={(e) => setHBlock(e.target.value as typeof hBlock)} className="w-40">
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
              </Select>
              <Button type="submit" loading={busy}>
                <Plus className="size-4" />
                Add Habit
              </Button>
            </form>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {BLOCKS.map(({ key, label, icon: Icon }) => {
              const items = habits.filter((h) => h.block === key);
              const doneSet = new Set(logByDate.get(today)?.completedHabitIds ?? []);
              return (
                <Card key={key} className="p-4">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-text-primary">
                    <Icon className="size-4 text-amber-500" />
                    {label}
                  </div>
                  {items.length === 0 ? (
                    <p className="text-xs text-text-muted">No {label.toLowerCase()} habits yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {items.map((h) => {
                        const checked = doneSet.has(h.id);
                        return (
                          <li key={h.id} className="flex items-center justify-between gap-2 rounded-lg border border-black/[0.06] px-3 py-2">
                            <button
                              type="button"
                              onClick={() => toggleHabitForDate(today, h.id)}
                              className="flex flex-1 items-center gap-2 text-left text-sm"
                            >
                              {checked ? (
                                <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                              ) : (
                                <Circle className="size-4 shrink-0 text-text-muted" />
                              )}
                              <span className={cn(checked && "line-through text-text-muted")}>{h.title}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteHabit(h.id)}
                              aria-label={`Remove ${h.title}`}
                              className="rounded p-1 text-text-muted hover:text-red-500"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </Card>
              );
            })}
          </div>

          {/* 12-week Consistency Heatmap */}
          <Card className="p-5">
            <p className="mb-3 text-sm font-medium text-text-secondary">12-Week Consistency Heatmap</p>
            <div className="grid grid-cols-12 gap-1.5 sm:grid-cols-14">
              {heatmapDays.map((d) => (
                <div
                  key={d.date}
                  title={`${d.date}: ${Math.round(d.ratio * 100)}% done`}
                  className={cn(
                    "aspect-square rounded-sm transition-colors",
                    d.ratio === 0
                      ? "bg-black/[0.06] dark:bg-white/[0.08]"
                      : d.ratio < 0.5
                        ? "bg-emerald-300 dark:bg-emerald-800"
                        : d.ratio < 1
                          ? "bg-emerald-500"
                          : "bg-emerald-600 dark:bg-emerald-400"
                  )}
                />
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: DAILY CALENDAR */}
      {tab === "calendar" && (
        <div key="calendar" className="vision-tab-enter grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-text-primary">{monthName}</p>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setCalMonth((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }))}
                  className="rounded-md p-1.5 text-text-muted hover:bg-black/[0.06]"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCalMonth((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }))}
                  className="rounded-md p-1.5 text-text-muted hover:bg-black/[0.06]"
                  aria-label="Next month"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
            <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-medium text-text-muted">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <span key={d}>{d}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const key = `${calMonth.year}-${String(calMonth.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const l = logByDate.get(key);
                const hasDone = (l?.completedHabitIds.length ?? 0) > 0;
                const hasNote = !!(l?.win || l?.lesson || l?.focus);
                const isSelected = key === selectedDate;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => selectCalendarDate(key)}
                    className={cn(
                      "flex h-10 flex-col items-center justify-center rounded-lg border text-xs font-medium transition-colors",
                      isSelected
                        ? "border-primary bg-primary text-white"
                        : key === today
                          ? "border-indigo-400 bg-indigo-500/10 text-text-primary"
                          : "border-black/[0.06] text-text-secondary hover:bg-black/[0.04]"
                    )}
                  >
                    <span>{day}</span>
                    {(hasDone || hasNote) && (
                      <span className={cn("mt-0.5 size-1.5 rounded-full", isSelected ? "bg-white" : hasDone ? "bg-emerald-500" : "bg-amber-500")} />
                    )}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <p className="mb-1 text-sm font-semibold text-text-primary">Daily Check-In · {selectedDate}</p>
            <p className="mb-4 text-xs text-text-muted">Mood, habits &amp; nightly 3-line reflection</p>
            <form onSubmit={saveReflection} className="space-y-3">
              <div>
                <p className="mb-1 text-xs font-medium text-text-secondary">Mood (1–5)</p>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setMood(n)}
                      className={cn(
                        "size-9 rounded-lg border text-sm font-semibold transition-colors",
                        mood === n ? "border-primary bg-primary text-white" : "border-black/[0.08] text-text-secondary hover:bg-black/[0.04]"
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <Textarea label="Today's Win" placeholder="One thing you're proud of today..." value={win} onChange={(e) => setWin(e.target.value)} />
              <Textarea label="Lesson Learned" placeholder="What would you improve?" value={lesson} onChange={(e) => setLesson(e.target.value)} />
              <Input label="Tomorrow's Top 1 Focus" placeholder="Your #1 priority..." value={focus} onChange={(e) => setFocus(e.target.value)} />
              <Button type="submit" className="w-full" loading={busy}>
                Save Daily Check-In
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* TAB 4: ACHIEVEMENTS */}
      {tab === "achievements" && (
        <div key="achievements" className="vision-tab-enter space-y-6">
          <Card className="p-5">
            <p className="mb-3 text-sm font-medium text-text-secondary">Log an Achievement / Win</p>
            <form onSubmit={addAchievement} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input label="Achievement" placeholder="e.g. Cleared car debt!" value={aTitle} onChange={(e) => setATitle(e.target.value)} required />
              <Select label="Category" value={aCat} onChange={(e) => setACat(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
              <Input label="Notes (optional)" placeholder="How did it feel?" value={aNotes} onChange={(e) => setANotes(e.target.value)} />
              <div className="sm:col-span-3">
                <Button type="submit" loading={busy}>
                  <Trophy className="size-4" />
                  Add Achievement
                </Button>
              </div>
            </form>
          </Card>

          {achievements.length === 0 ? (
            <Card className="py-14 text-center text-sm text-text-muted">
              No achievements logged yet — complete a 2027 goal or add your first win!
            </Card>
          ) : (
            <div className="space-y-3">
              {achievements.map((a) => (
                <Card key={a.id} className="flex items-start justify-between gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                      <Trophy className="size-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-text-primary">{a.title}</p>
                      <p className="text-xs text-text-muted">
                        {a.category} · {formatDate(a.achievedAt)}
                      </p>
                      {a.notes && <p className="mt-1 text-xs text-text-secondary">{a.notes}</p>}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteAchievement(a.id)}
                    aria-label={`Delete ${a.title}`}
                    className="rounded p-1.5 text-text-muted hover:bg-red-500/10 hover:text-red-500"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
