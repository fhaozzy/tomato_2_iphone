export function clamp(v: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, v));
}

export function floorDiv(n: number, d: number): number {
  return Math.floor(n / d);
}

export function minutes(ms: number): number {
  return Math.round(ms / 60000);
}

export function uid(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}
