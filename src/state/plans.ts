import { type FocusPlan, type PlanScope } from "./types";
import { uid } from "../utils/math";

export interface PlanDraft {
  title: string;
  scope: PlanScope;
  time: string;
  date?: string;
  durationMinutes: number;
  autoLock: boolean;
}

function parseTime(time: string): { hour: number; minute: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

function startOfDay(ts: number): Date {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function toLocalDate(dateInput: string | undefined, fallbackTs: number): Date {
  if (!dateInput) return startOfDay(fallbackTs);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput.trim());
  if (!m) return startOfDay(fallbackTs);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function withinDays(base: Date, target: Date, days: number): boolean {
  const ms = target.getTime() - base.getTime();
  return ms >= 0 && ms <= days * 24 * 60 * 60 * 1000;
}

function resolveStartAt(scope: PlanScope, time: string, date: string | undefined, nowTs: number): number | null {
  const parsed = parseTime(time);
  if (!parsed) return null;

  const base = startOfDay(nowTs);
  let day = startOfDay(nowTs);

  if (scope === "tomorrow") day.setDate(day.getDate() + 1);
  if (scope === "day_after") day.setDate(day.getDate() + 2);
  if (scope === "week" || scope === "month") {
    day = toLocalDate(date, nowTs);
    const maxDays = scope === "week" ? 7 : 31;
    if (!withinDays(base, day, maxDays)) return null;
  }

  day.setHours(parsed.hour, parsed.minute, 0, 0);
  return day.getTime();
}

export function scopeLabel(scope: PlanScope): string {
  if (scope === "today") return "\u4eca\u5929";
  if (scope === "tomorrow") return "\u660e\u5929";
  if (scope === "day_after") return "\u540e\u5929";
  if (scope === "week") return "\u672c\u5468";
  return "\u672c\u6708";
}

export function createPlanFromDraft(draft: PlanDraft, nowTs = Date.now()): { plan: FocusPlan | null; error: string | null } {
  const title = draft.title.trim() || "\u672a\u547d\u540d\u8ba1\u5212";
  const durationMinutes = Math.round(Math.max(5, Math.min(180, draft.durationMinutes)));
  const startAt = resolveStartAt(draft.scope, draft.time, draft.date, nowTs);
  if (!startAt) return { plan: null, error: "\u65f6\u95f4\u4e0d\u5408\u6cd5\u6216\u4e0d\u5728\u8303\u56f4\u5185" };
  if (startAt < nowTs - 60_000) return { plan: null, error: "\u5f00\u59cb\u65f6\u95f4\u5df2\u8fc7\u671f" };

  return {
    plan: {
      id: uid("plan"),
      title,
      scope: draft.scope,
      startAt,
      durationMinutes,
      autoLock: draft.autoLock,
      status: "pending",
      createdAt: nowTs
    },
    error: null
  };
}

export function getDuePlans(items: FocusPlan[], nowTs = Date.now()): FocusPlan[] {
  return items
    .filter((item) => item.status === "pending" && item.startAt <= nowTs)
    .sort((a, b) => a.startAt - b.startAt);
}

export function markOverdueAsMissed(items: FocusPlan[], nowTs = Date.now(), graceMs = 30 * 60 * 1000): FocusPlan[] {
  return items.map((item) => {
    if (item.status !== "pending") return item;
    if (nowTs - item.startAt <= graceMs) return item;
    return { ...item, status: "missed" as const };
  });
}

