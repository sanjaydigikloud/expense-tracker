// All expense data, stored on the device. No server, no internet.
//
// Data shape:
//   expenses: [{ id, amount_cents, category, date: "YYYY-MM-DD", note, photo, createdAt }]
//   salaries: { "2026-12": 4000000 }   (amounts in paise/cents)
//
// Money is stored as whole cents/paise to avoid rounding errors like 0.1 + 0.2.
import { CATEGORY_STYLE } from "./categories.js";
import { inPeriod, periodKey } from "./period.js";
import { deletePhoto, isPhotoName, readPhotoBase64, writePhotoBase64 } from "./photos.js";
import { getJSON, setJSON } from "./storage.js";

const DATA_KEY = "extracker:data";
const LEGACY_KEY = "expense-tracker:v1"; // the older web version's storage
const CATEGORIES = Object.keys(CATEGORY_STYLE);
const MONTH_RE = /^\d{4}-\d{2}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// ---------- loading & saving ----------

const empty = () => ({ version: 2, expenses: [], salaries: {}, nextId: 1 });

// Accepts current data, the old web version's data (with titles) or a backup,
// and returns clean current data. Old titles become part of the note.
function normalize(raw) {
  const data = empty();
  for (const e of raw?.expenses ?? []) {
    const note = [e.title, e.note].map((s) => String(s ?? "").trim()).filter(Boolean).join(" · ");
    const amount_cents = Number(e.amount_cents);
    if (!Number.isInteger(amount_cents) || amount_cents <= 0) continue;
    if (!DATE_RE.test(String(e.date)) || !CATEGORIES.includes(e.category)) continue;
    data.expenses.push({
      id: data.nextId++,
      amount_cents,
      category: e.category,
      date: e.date,
      note: note.slice(0, 500),
      photo: isPhotoName(e.photo) ? e.photo : null,
      createdAt: e.createdAt ?? new Date().toISOString(),
    });
  }
  for (const [month, cents] of Object.entries(raw?.salaries ?? {})) {
    if (MONTH_RE.test(month) && Number.isInteger(cents) && cents >= 0) data.salaries[month] = cents;
  }
  return data;
}

let cache = null;
let loading = null;

async function read() {
  if (cache) return cache;
  loading ??= (async () => {
    let stored = await getJSON(DATA_KEY, null);
    if (stored) {
      cache = { ...empty(), ...stored };
    } else {
      // First run: bring over data from the older web version, if any.
      let legacy = null;
      try {
        legacy = JSON.parse(localStorage.getItem(LEGACY_KEY));
      } catch {
        /* none */
      }
      cache = normalize(legacy);
      await setJSON(DATA_KEY, cache);
    }
    return cache;
  })();
  return loading;
}

async function write(data) {
  cache = data;
  try {
    await setJSON(DATA_KEY, data);
  } catch {
    throw new Error("Storage is full. Save a backup and delete some old expenses or photos.");
  }
}

// ---------- helpers ----------

const cents = (v) => (v == null ? null : v / 100);
const sum = (list) => list.reduce((t, e) => t + e.amount_cents, 0);
const newestFirst = (a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1);

const toExpense = (e) => ({
  id: e.id,
  amount: e.amount_cents / 100,
  category: e.category,
  date: e.date,
  note: e.note,
  photo: e.photo,
});

function validate(body = {}) {
  const amount = Number(body.amount);
  const note = String(body.note ?? "").trim();
  const errors = [];
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) errors.push("Enter an amount greater than 0.");
  if (!CATEGORIES.includes(body.category)) errors.push("Choose a category.");
  if (!DATE_RE.test(String(body.date)) || Number.isNaN(Date.parse(body.date))) errors.push("Choose a valid date.");
  if (note.length > 500) errors.push("Note can be at most 500 characters.");
  if (errors.length) throw new Error(errors.join(" "));
  return {
    amount_cents: Math.round(amount * 100),
    category: body.category,
    date: body.date,
    note,
    photo: isPhotoName(body.photo) ? body.photo : null,
  };
}

const matches = (e, period, category) => inPeriod(e.date, period) && (!category || e.category === category);

// ---------- the API the screens use ----------

export const api = {
  categories: () => CATEGORIES,

  list: async (period, category) =>
    (await read()).expenses.filter((e) => matches(e, period, category)).sort(newestFirst).map(toExpense),

  summary: async (period, category) => {
    const list = (await read()).expenses.filter((e) => matches(e, period, category));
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

  // Salary, spent and left for the period. Every expense comes off the salary,
  // whatever category filter is showing.
  budget: async (period) => {
    const { expenses, salaries } = await read();
    const spentIn = (key) => sum(expenses.filter((e) => e.date.startsWith(key)));
    const monthKey = period.anchor.slice(0, 7);
    const monthSalary = salaries[monthKey] ?? null;
    const monthSpent = spentIn(monthKey);
    const salaryMonths = Object.keys(salaries).sort();
    const base = {
      mode: period.mode,
      monthKey,
      monthSalary: cents(monthSalary),
      monthSpent: monthSpent / 100,
      monthLeft: monthSalary === null ? null : (monthSalary - monthSpent) / 100,
      lastSalary: salaryMonths.length ? cents(salaries[salaryMonths.at(-1)]) : null,
    };

    if (period.mode === "day") return { ...base, spent: spentIn(period.anchor) / 100, salary: null, left: null };
    if (period.mode === "month") return { ...base, spent: base.monthSpent, salary: base.monthSalary, left: base.monthLeft };

    const year = periodKey(period);
    const yearMonths = salaryMonths.filter((m) => m.startsWith(year));
    const salary = yearMonths.length ? yearMonths.reduce((t, m) => t + salaries[m], 0) : null;
    const spent = spentIn(year);
    return {
      ...base,
      spent: spent / 100,
      salary: cents(salary),
      left: salary === null ? null : (salary - spent) / 100,
      salaryMonths: yearMonths.length,
    };
  },

  setSalary: async (month, amount) => {
    const value = Number(amount);
    if (!MONTH_RE.test(month)) throw new Error("Pick a month first.");
    if (!Number.isFinite(value) || value < 0 || value > 1_000_000_000)
      throw new Error("Salary must be zero or a positive number.");
    const data = await read();
    data.salaries[month] = Math.round(value * 100);
    await write(data);
  },

  create: async (body) => {
    const data = await read();
    const expense = { id: data.nextId++, ...validate(body), createdAt: new Date().toISOString() };
    data.expenses.push(expense);
    await write(data);
    return toExpense(expense);
  },

  update: async (id, body) => {
    const data = await read();
    const i = data.expenses.findIndex((e) => e.id === id);
    if (i === -1) throw new Error("Expense not found.");
    const before = data.expenses[i];
    data.expenses[i] = { ...before, ...validate(body) };
    await write(data);
    if (before.photo && before.photo !== data.expenses[i].photo) await deletePhoto(before.photo);
    return toExpense(data.expenses[i]);
  },

  remove: async (id) => {
    const data = await read();
    const expense = data.expenses.find((e) => e.id === id);
    data.expenses = data.expenses.filter((e) => e.id !== id);
    await write(data);
    if (expense?.photo) await deletePhoto(expense.photo);
  },

  // Every month of a year that has a salary or expenses, newest first.
  history: async (year) => {
    const { expenses, salaries } = await read();
    const months = new Set([
      ...Object.keys(salaries).filter((m) => m.startsWith(year)),
      ...expenses.filter((e) => e.date.startsWith(year)).map((e) => e.date.slice(0, 7)),
    ]);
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
          salary: cents(salary),
          spent: spent / 100,
          left: salary === null ? null : (salary - spent) / 100,
        };
      });
  },

  // ---------- backup & export ----------

  // Everything, including receipt photos, as one JSON file.
  exportBackup: async () => {
    const { expenses, salaries } = await read();
    const photos = {};
    for (const e of expenses) {
      if (!e.photo) continue;
      try {
        photos[e.photo] = await readPhotoBase64(e.photo);
      } catch {
        /* photo file missing: skip it */
      }
    }
    return JSON.stringify({
      app: "ex-tracker",
      version: 2,
      exportedAt: new Date().toISOString(),
      expenses,
      salaries,
      photos,
    });
  },

  // Replaces everything on this device with the backup. Also reads backups
  // from the older "Expense Tracker" web version.
  importBackup: async (text) => {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("That file isn't a valid backup.");
    }
    if (!["ex-tracker", "expense-tracker"].includes(parsed?.app) || !Array.isArray(parsed.expenses)) {
      throw new Error("That file isn't an Ex Tracker backup.");
    }

    const photos = parsed.photos ?? {};
    for (const e of parsed.expenses) {
      if (e.photo && !photos[e.photo]) e.photo = null; // photo not included in the file
    }
    const next = normalize(parsed);
    for (const e of next.expenses) {
      if (e.photo) await writePhotoBase64(e.photo, photos[e.photo]);
    }

    // Remove photos that belonged only to the data being replaced.
    const old = await read();
    const keep = new Set(next.expenses.map((e) => e.photo).filter(Boolean));
    await write(next);
    for (const e of old.expenses) if (e.photo && !keep.has(e.photo)) await deletePhoto(e.photo);

    return {
      expenses: next.expenses.length,
      months: Object.keys(next.salaries).length,
      photos: keep.size,
    };
  },

  // The period's expenses as a spreadsheet file (opens in Excel / Google Sheets).
  exportCsv: async (period) => {
    const list = (await read()).expenses.filter((e) => inPeriod(e.date, period)).sort((a, b) => (a.date < b.date ? -1 : 1));
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ["Date", "Category", "Amount", "Note", "Receipt photo"],
      ...list.map((e) => [e.date, e.category, (e.amount_cents / 100).toFixed(2), e.note, e.photo ? "yes" : ""]),
      [],
      ["Total", "", (sum(list) / 100).toFixed(2), "", ""],
    ];
    return { csv: rows.map((r) => r.map(esc).join(",")).join("\r\n"), count: list.length };
  },
};
