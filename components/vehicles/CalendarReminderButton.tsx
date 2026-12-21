"use client";

import { CalendarPlus } from "lucide-react";

function toIcsDate(iso: string): string {
  const d = new Date(iso);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

export function CalendarReminderButton({
  title,
  date,
  description,
}: {
  title: string;
  date: string;
  description?: string;
}) {
  function downloadIcs() {
    const start = toIcsDate(date);
    const next = new Date(date);
    next.setUTCDate(next.getUTCDate() + 1);
    const end = toIcsDate(next.toISOString());
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    const uid = `${start}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}@dj-ledger`;
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//DJ//Vehicle Reminders//EN",
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${escapeIcs(title)}`,
      ...(description ? [`DESCRIPTION:${escapeIcs(description)}`] : []),
      "END:VEVENT",
      "END:VCALENDAR",
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={downloadIcs}
      className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-500/30 bg-surface-card px-2.5 py-1 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-500/15 dark:text-amber-300"
      aria-label={`Add ${title} to calendar`}
    >
      <CalendarPlus className="size-3.5" />
      <span className="hidden sm:inline">Add to calendar</span>
    </button>
  );
}
