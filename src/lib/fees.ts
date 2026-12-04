export const MONTHLY_FEE_INR = 2000;
export const FEE_CYCLE_DAYS = 30;

const DAY_MS = 86_400_000;

function toUtcDay(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.floor((toUtcDay(toIso) - toUtcDay(fromIso)) / DAY_MS);
}

/** Completed 30-day months of practice since joining. */
export function monthsPracticing(joinedOn: string, today: string): number {
  return Math.max(0, Math.floor(daysBetween(joinedOn, today) / FEE_CYCLE_DAYS));
}

/** Fee falls due 30 days after the last payment, or after joining if never paid. */
export function nextDueDate(joinedOn: string, lastPaidOn: string | null): string {
  const base = toUtcDay(lastPaidOn ?? joinedOn);
  return new Date(base + FEE_CYCLE_DAYS * DAY_MS).toISOString().slice(0, 10);
}

/** Positive = days left, 0 = due today, negative = days overdue. */
export function daysUntilDue(joinedOn: string, lastPaidOn: string | null, today: string): number {
  return daysBetween(today, nextDueDate(joinedOn, lastPaidOn));
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
