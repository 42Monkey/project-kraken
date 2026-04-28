// ─── Anchor Configuration ─────────────────────────────────────────────────────
// Set PISCINE_START in .env to reconfigure for any piscine.
// Format: ISO 8601 with timezone, e.g. "2026-05-04T08:42:00+07:00"

const rawStart = process.env.NEXT_PUBLIC_PISCINE_START ?? "2026-05-04T08:42:00+07:00";
export const PISCINE_START = new Date(rawStart);

// Helper: date offset from piscine start
const offset = (days: number, hours = 0, mins = 0) => {
  const d = new Date(PISCINE_START);
  d.setDate(d.getDate() + days);
  d.setHours(hours, mins, 0, 0);
  return d;
};

export const PISCINE_END = offset(25, 23, 42);

// ─── Pace Milestones ──────────────────────────────────────────────────────────

export type Milestone = {
  day:      number;
  label:    string;
  required: string[];
};

export const MILESTONES: Milestone[] = [
  { day: 1,  label: "Shell00", required: ["c-piscine-shell-00"] },
  { day: 3,  label: "C00",     required: ["c-piscine-shell-00", "c-piscine-c-00"] },
  { day: 10, label: "C02–C04", required: ["c-piscine-shell-00", "c-piscine-c-00", "c-piscine-c-01", "c-piscine-c-02", "c-piscine-c-03", "c-piscine-c-04"] },
  { day: 17, label: "C05–C06", required: ["c-piscine-shell-00", "c-piscine-c-00", "c-piscine-c-01", "c-piscine-c-02", "c-piscine-c-03", "c-piscine-c-04", "c-piscine-c-05", "c-piscine-c-06"] },
  { day: 24, label: "C07–C09", required: ["c-piscine-shell-00", "c-piscine-c-00", "c-piscine-c-01", "c-piscine-c-02", "c-piscine-c-03", "c-piscine-c-04", "c-piscine-c-05", "c-piscine-c-06", "c-piscine-c-07", "c-piscine-c-08", "c-piscine-c-09"] },
];

// ─── Schedule Events ──────────────────────────────────────────────────────────

export type EventType = "start" | "end" | "exam" | "rush" | "bsq" | "deadline";
export type ScheduleEvent = { label: string; date: Date; type: EventType };

export const SCHEDULE_EVENTS: ScheduleEvent[] = [
  { label: "Piscine Start",    date: PISCINE_START,       type: "start"    },
  { label: "Shell00 Deadline", date: offset(1,  23, 42),  type: "deadline" },
  { label: "C00 Deadline",     date: offset(3,  12, 0),   type: "deadline" },
  { label: "Exam00",           date: offset(4,  9,  0),   type: "exam"     },
  { label: "Rush00 Start",     date: offset(4,  16, 42),  type: "rush"     },
  { label: "Exam01",           date: offset(11, 9,  0),   type: "exam"     },
  { label: "Rush01 Start",     date: offset(11, 16, 42),  type: "rush"     },
  { label: "Exam02",           date: offset(18, 9,  0),   type: "exam"     },
  { label: "Rush02 Start",     date: offset(18, 16, 42),  type: "rush"     },
  { label: "BSQ Start",        date: offset(21, 11, 42),  type: "bsq"      },
  { label: "BSQ Deadline",     date: offset(23, 17, 42),  type: "bsq"      },
  { label: "Final Exam",       date: offset(25, 9,  0),   type: "exam"     },
  { label: "End of Piscine",   date: PISCINE_END,         type: "end"      },
];

// ─── Constants ────────────────────────────────────────────────────────────────

export const EVENT_COLOR: Record<EventType, string> = {
  start:    "#4ade80",
  end:      "#71717a",
  exam:     "#f87171",
  rush:     "#fb923c",
  bsq:      "#fbbf24",
  deadline: "#a78bfa",
};

// ─── Logic ────────────────────────────────────────────────────────────────────

export type Pace = "SPEEDRUN" | "ON PACE" | "BEHIND";

export function calcPace(validatedSlugs: string[], now: Date = new Date()): Pace {
  const validated   = new Set(validatedSlugs);
  const daysElapsed = (now.getTime() - PISCINE_START.getTime()) / (1000 * 60 * 60 * 24);
  if (daysElapsed < 0) return "ON PACE";

  const currentIdx = MILESTONES.indexOf(
    [...MILESTONES].reverse().find((m) => m.day <= daysElapsed)!
  );

  const meetsAt = (idx: number) =>
    idx < 0 || idx >= MILESTONES.length
      ? true
      : MILESTONES[idx].required.every((s) => validated.has(s));

  if (meetsAt(currentIdx + 2) || (currentIdx === MILESTONES.length - 1 && meetsAt(currentIdx))) return "SPEEDRUN";
  return meetsAt(currentIdx) ? "ON PACE" : "BEHIND";
}

export function getNextEvent(now: Date = new Date()): (ScheduleEvent & { urgent: boolean }) | null {
  const next = [...SCHEDULE_EVENTS]
    .filter((e) => e.date > now)
    .sort((a, b) => a.date.getTime() - b.date.getTime())[0];
  return next ? { ...next, urgent: next.date.getTime() - now.getTime() < 24 * 60 * 60 * 1000 } : null;
}