// The month (or year) being shown.
// A period is { mode: "month" | "year", anchor: "YYYY-MM-DD" }.
import { today } from "./format.js";

const pad = (n) => String(n).padStart(2, "0");

export const toIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function fromIso(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

// "2026-12" for a month, "2026" for a year.
// Expense dates start with this key when they belong to the period.
export function periodKey({ mode, anchor }) {
  if (mode === "month") return anchor.slice(0, 7);
  return anchor.slice(0, 4);
}

export const inPeriod = (date, period) => date.startsWith(periodKey(period));

export function periodLabel({ mode, anchor }) {
  const d = fromIso(anchor);
  if (mode === "month") return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  return String(d.getFullYear());
}

// "in December 2026" / "in 2026"
export const periodPhrase = (p) => `in ${periodLabel(p)}`;

export function shiftPeriod({ mode, anchor }, dir) {
  const d = fromIso(anchor);
  if (mode === "month") {
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + dir);
    const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, daysInMonth));
  } else {
    d.setFullYear(d.getFullYear() + dir);
  }
  return { mode, anchor: toIso(d) };
}

export const isCurrentPeriod = (p) => periodKey(p) === periodKey({ mode: p.mode, anchor: today() });

// The date a new expense gets: today if today is in the period, otherwise its first day.
export function defaultDateFor(period) {
  if (inPeriod(today(), period)) return today();
  if (period.mode === "month") return `${periodKey(period)}-01`;
  return `${periodKey(period)}-01-01`;
}

export const monthLabel = (monthKey, style = "long") =>
  fromIso(`${monthKey}-01`).toLocaleDateString(undefined, { month: style, year: "numeric" });
