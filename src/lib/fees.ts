export const DEFAULT_FEE_INR = 2000;
export const DEFAULT_CYCLE_DAYS = 30;

/** @deprecated Use DEFAULT_FEE_INR — fee is now configurable via academy_settings */
export const MONTHLY_FEE_INR = DEFAULT_FEE_INR;
/** @deprecated Use DEFAULT_CYCLE_DAYS — cycle is now configurable via academy_settings */
export const FEE_CYCLE_DAYS = DEFAULT_CYCLE_DAYS;

const DAY_MS = 86_400_000;

function toUtcDay(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.floor((toUtcDay(toIso) - toUtcDay(fromIso)) / DAY_MS);
}

/** Completed billing-cycle months of practice since joining. */
export function monthsPracticing(joinedOn: string, today: string, cycleDays = DEFAULT_CYCLE_DAYS): number {
  return Math.max(0, Math.floor(daysBetween(joinedOn, today) / cycleDays));
}

/** Fee falls due one cycle after the last payment, or after joining if never paid. */
export function nextDueDate(joinedOn: string, lastPaidOn: string | null, cycleDays = DEFAULT_CYCLE_DAYS): string {
  const base = toUtcDay(lastPaidOn ?? joinedOn);
  return new Date(base + cycleDays * DAY_MS).toISOString().slice(0, 10);
}

/** Positive = days left, 0 = due today, negative = days overdue. */
export function daysUntilDue(joinedOn: string, lastPaidOn: string | null, today: string, cycleDays = DEFAULT_CYCLE_DAYS): number {
  return daysBetween(today, nextDueDate(joinedOn, lastPaidOn, cycleDays));
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
