const DAY_MS = 24 * 60 * 60 * 1000;

export function toDayKey(input: Date | number): string {
  const d = typeof input === "number" ? new Date(input) : input;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function dayDiff(aDayKey: string, bDayKey: string): number {
  const a = new Date(`${aDayKey}T00:00:00`);
  const b = new Date(`${bDayKey}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / DAY_MS);
}

export function weekKey(input: Date | number): string {
  const d0 = typeof input === "number" ? new Date(input) : new Date(input.getTime());
  const d = new Date(Date.UTC(d0.getFullYear(), d0.getMonth(), d0.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function inHourRange(date: Date, startInclusive: number, endExclusive: number): boolean {
  const h = date.getHours();
  if (startInclusive < endExclusive) return h >= startInclusive && h < endExclusive;
  return h >= startInclusive || h < endExclusive;
}

export function monthGrid(year: number, monthIndex0: number): Array<{ day?: number; key?: string }> {
  const first = new Date(year, monthIndex0, 1);
  const startWeekday = first.getDay();
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const cells: Array<{ day?: number; key?: string }> = [];

  for (let i = 0; i < startWeekday; i += 1) cells.push({});
  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = toDayKey(new Date(year, monthIndex0, day));
    cells.push({ day, key });
  }
  while (cells.length % 7 !== 0) cells.push({});
  return cells;
}
