// On-device storage: everything is saved in this browser/app on your phone.
// No server, no database, no internet needed. Data never leaves the device
// (except when you export a backup file yourself).
//
// The functions are async and keep the same shape the old server API had,
// so the components didn't need to change.

import { CATEGORY_STYLE } from "./categories.js";

const KEY = "expense-tracker:v1";
const CATEGORIES = Object.keys(CATEGORY_STYLE);
const MONTH_RE = /^\d{4}-\d{2}$/;

// ---------- reading & writing ----------

function emptyData() {
  return { expenses: [], salaries: {}, nextId: 1 };
}

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && Array.isArray(data.expenses)) return { ...emptyData(), ...data };
  } catch {
    /* corrupted or missing: start fresh */
  }
  return emptyData();
}

function write(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    throw new Error("Your phone's storage for this app is full. Export a backup and delete old expenses.");
  }
}

// ---------- helpers ----------

// Money is stored as whole cents/paise (integers) to avoid rounding errors.
const toExpense = (e) => ({
  id: e.id,
  title: e.title,
  amount: e.amount_cents / 100,
  category: e.category,
  date: e.date,
  note: e.note,
});

function validate(body = {}) {
  const errors = [];
  const title = String(body.title ?? "").trim();
  const amount = Number(body.amount);
  const category = body.category;
  const date = String(body.date ?? "");
  const note = String(body.note ?? "").trim();

  if (!title || title.length > 100) errors.push("Title is required (max 100 characters).");
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000)
    errors.push("Amount must be a positive number.");
  if (!CATEGORIES.includes(category)) errors.push("Choose a valid category.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))
    errors.push("Date must be a valid date.");
  if (note.length > 500) errors.push("Note can be at most 500 characters.");
  if (errors.length) throw new Error(errors.join(" "));

  return { title, amount_cents: Math.round(amount * 100), category, date, note };
}

const matches = (e, { month, category } = {}) =>
  (!month || e.date.startsWith(`${month}-`)) && (!category || e.category === category);

const newestFirst = (a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1);

const sum = (list) => list.reduce((t, e) => t + e.amount_cents, 0);

// ---------- the API the app uses ----------

export const api = {
  categories: async () => CATEGORIES,

  list: async (filters) => read().expenses.filter((e) => matches(e, filters)).sort(newestFirst).map(toExpense),

  summary: async (filters) => {
    const list = read().expenses.filter((e) => matches(e, filters));
    const groups = {};
    for (const e of list) {
      groups[e.category] ??= { category: e.category, total: 0, count: 0 };
      groups[e.category].total += e.amount_cents;
      groups[e.category].count += 1;
    }
    return {
      count: list.length,
      total: sum(list) / 100,
      byCategory: Object.values(groups)
        .sort((a, b) => b.total - a.total)
        .map((g) => ({ ...g, total: g.total / 100 })),
    };
  },

  create: async (body) => {
    const data = read();
    const expense = { id: data.nextId++, ...validate(body), createdAt: new Date().toISOString() };
    data.expenses.push(expense);
    write(data);
    return toExpense(expense);
  },

  update: async (id, body) => {
    const data = read();
    const i = data.expenses.findIndex((e) => e.id === id);
    if (i === -1) throw new Error("Expense not found.");
    data.expenses[i] = { ...data.expenses[i], ...validate(body) };
    write(data);
    return toExpense(data.expenses[i]);
  },

  remove: async (id) => {
    const data = read();
    data.expenses = data.expenses.filter((e) => e.id !== id);
    write(data);
    return null;
  },

  // Salary, spent and what's left for a month ("" = all time).
  // Category filters are ignored: every expense comes off the salary.
  salary: async (month) => {
    const { expenses, salaries } = read();
    const inMonth = month ? expenses.filter((e) => matches(e, { month })) : expenses;
    const spent = sum(inMonth);
    const months = Object.keys(salaries);
    const salary = month
      ? salaries[month] ?? null
      : months.length
        ? months.reduce((t, m) => t + salaries[m], 0)
        : null;
    const lastMonth = months.sort().at(-1);

    return {
      month: month || null,
      salary: salary === null ? null : salary / 100,
      spent: spent / 100,
      left: salary === null ? null : (salary - spent) / 100,
      lastSalary: lastMonth ? salaries[lastMonth] / 100 : null,
    };
  },

  setSalary: async (month, amount) => {
    const value = Number(amount);
    if (!MONTH_RE.test(month)) throw new Error("Pick a month first.");
    if (!Number.isFinite(value) || value < 0 || value > 1_000_000_000)
      throw new Error("Salary must be zero or a positive number.");
    const data = read();
    data.salaries[month] = Math.round(value * 100);
    write(data);
    return { month, salary: value };
  },

  // Every month that has a salary or expenses, newest first.
  history: async () => {
    const { expenses, salaries } = read();
    const months = new Set([...Object.keys(salaries), ...expenses.map((e) => e.date.slice(0, 7))]);
    return [...months]
      .sort()
      .reverse()
      .map((month) => {
        const list = expenses.filter((e) => e.date.startsWith(`${month}-`));
        const salary = salaries[month] ?? null;
        const spent = sum(list);
        return {
          month,
          count: list.length,
          salary: salary === null ? null : salary / 100,
          spent: spent / 100,
          left: salary === null ? null : (salary - spent) / 100,
        };
      });
  },

  // ---------- backup ----------

  exportData: async () => {
    const { expenses, salaries } = read();
    return JSON.stringify(
      { app: "expense-tracker", version: 1, exportedAt: new Date().toISOString(), expenses, salaries },
      null,
      2
    );
  },

  // Replaces everything on this device with the backup's contents.
  importData: async (text) => {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("That file isn't a valid backup.");
    }
    if (parsed?.app !== "expense-tracker" || !Array.isArray(parsed.expenses)) {
      throw new Error("That file isn't an Expense Tracker backup.");
    }

    const data = emptyData();
    for (const e of parsed.expenses) {
      const clean = validate({ ...e, amount: e.amount_cents / 100 });
      data.expenses.push({ id: data.nextId++, ...clean, createdAt: e.createdAt ?? new Date().toISOString() });
    }
    for (const [month, cents] of Object.entries(parsed.salaries ?? {})) {
      if (MONTH_RE.test(month) && Number.isInteger(cents) && cents >= 0) data.salaries[month] = cents;
    }
    write(data);
    return { expenses: data.expenses.length, months: Object.keys(data.salaries).length };
  },
};
