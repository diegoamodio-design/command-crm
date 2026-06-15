import {
  startOfDay,
  endOfDay,
  startOfWeek,
  startOfMonth,
  endOfMonth,
  subDays,
  subMonths,
  format,
} from "date-fns";

export function todayRange() {
  const now = new Date();
  return { start: startOfDay(now), end: endOfDay(now) };
}

export function weekAgo() {
  return subDays(new Date(), 7);
}

export function thisWeekStart() {
  return startOfWeek(new Date(), { weekStartsOn: 1 });
}

export function thisMonthRange() {
  const now = new Date();
  return { start: startOfMonth(now), end: endOfMonth(now) };
}

/** Trailing N calendar months as { start, end, label } buckets, oldest first. */
export function trailingMonths(n: number) {
  const out: { start: Date; end: Date; label: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = subMonths(new Date(), i);
    out.push({ start: startOfMonth(d), end: endOfMonth(d), label: format(d, "MMM") });
  }
  return out;
}

export { startOfDay, endOfDay, format };
