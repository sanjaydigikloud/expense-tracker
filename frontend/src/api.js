// All expense data, stored on the device. No server, no internet.
//
// Data shape:
//   expenses: [{ id, amount_cents, category, date: "YYYY-MM-DD", note, photo, createdAt }]
//   salaries: { "2026-12": 4000000 }   (amounts in paise/cents)
//   extras: [{ id, amount_cents, date, note, createdAt }]   (money not from the salary)
//   categories: [{ name, icon, color }]   (the user's own, on top of the built-in ones)
//   quick: [{ id, note, amount_cents, category }]   (one-tap expenses)
//   dues: [{ id, person, type: "lent" | "borrowed", amount_cents, date, note, settled: null | date }]
//
// Money is stored as whole cents/paise to avoid rounding errors like 0.1 + 0.2.
import { categoryNames, isBuiltIn, setCustomCategories } from "./categories.js";
import { inPeriod, periodKey } from "./period.js";
import { deletePhoto, isPhotoName, readPhotoBase64, writePhotoBase64 } from "./photos.js";
import { getJSON, setJSON } from "./storage.js";

const DATA_KEY = "extracker:data";
const LEGACY_KEY = "expense-tracker:v1"; // the older web version's storage
const MONTH_RE = /^\d{4}-\d{2}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const COLOR_RE = /^#[0-9a-f]{6}$/i;

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// ---------- loading & saving ----------

const empty = () => ({
  version: 4,
  expenses: [],
  salaries: {},
  extras: [],
  categories: [],
  quick: [],
  dues: [],
  nextId: 1,
});

// Accepts current data, the old web version's data (with titles) or a backup,
// and returns clean current data. Old titles become part of the note.
function normalize(raw) {
  const data = empty();
  for (const c of raw?.categories ?? []) {
    const name = String(c.name ?? "").trim().slice(0, 20);
    if (!name || isBuiltIn(name) || data.categories.some((x) => sameName(x.name, name))) continue;
    data.categories.push({ name, icon: String(c.icon || "⭐").slice(0, 12), color: COLOR_RE.test(c.color) ? c.color : "#6B5B53" });
  }
  // A category that no longer exists becomes "Other", so its expenses are kept.
  const known = (name) => (isBuiltIn(name) || data.categories.some((c) => c.name === name) ? name : "Other");
  for (const e of raw?.expenses ?? []) {
    const note = [e.title, e.note].map((s) => String(s ?? "").trim()).filter(Boolean).join(" · ");
    const amount_cents = Number(e.amount_cents);
    if (!Number.isInteger(amount_cents) || amount_cents <= 0) continue;
    if (!DATE_RE.test(String(e.date))) continue;
    data.expenses.push({
      id: data.nextId++,
      amount_cents,
      category: known(e.category),
      date: e.date,
      note: note.slice(0, 500),
      photo: isPhotoName(e.photo) ? e.photo : null,
      createdAt: e.createdAt ?? new Date().toISOString(),
    });
  }
  for (const [month, cents] of Object.entries(raw?.salaries ?? {})) {
    if (MONTH_RE.test(month) && Number.isInteger(cents) && cents >= 0) data.salaries[month] = cents;
  }
  for (const x of raw?.extras ?? []) {
    if (!Number.isInteger(x.amount_cents) || x.amount_cents <= 0 || !DATE_RE.test(String(x.date))) continue;
    data.extras.push({
      id: data.nextId++,
      amount_cents: x.amount_cents,
      date: x.date,
      note: String(x.note ?? "").slice(0, 100),
      createdAt: x.createdAt ?? new Date().toISOString(),
    });
  }
  for (const q of raw?.quick ?? []) {
    if (!Number.isInteger(q.amount_cents) || q.amount_cents <= 0) continue;
    data.quick.push({
      id: data.nextId++,
      note: String(q.note ?? "").slice(0, 40),
      amount_cents: q.amount_cents,
      category: known(q.category),
    });
  }
  for (const d of raw?.dues ?? []) {
    const person = String(d.person ?? "").trim().slice(0, 40);
    if (!person || !["lent", "borrowed"].includes(d.type)) continue;
    if (!Number.isInteger(d.amount_cents) || d.amount_cents <= 0 || !DATE_RE.test(String(d.date))) continue;
    data.dues.push({
      id: data.nextId++,
      person,
      type: d.type,
      amount_cents: d.amount_cents,
      date: d.date,
      note: String(d.note ?? "").slice(0, 100),
      settled: DATE_RE.test(String(d.settled)) ? d.settled : null,
    });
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
      cache = { ...empty(), ...stored, version: 4 }; // older data lacks the newer lists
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
    setCustomCategories(cache.categories);
    return cache;
  })();
  return loading;
}

async function write(data) {
  cache = data;
  setCustomCategories(data.categories);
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

// A typed amount as whole cents/paise.
function toCents(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value) || value < 0.01 || value > 1_000_000_000) throw new Error("Enter an amount greater than 0.");
  return Math.round(value * 100);
}

function checkDate(date) {
  if (!DATE_RE.test(String(date)) || Number.isNaN(Date.parse(date))) throw new Error("Choose a valid date.");
  return date;
}

function checkPerson(person) {
  const name = String(person ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
  if (!name) throw new Error("Enter your friend's name.");
  return name;
}

function validate(body = {}) {
  const amount = Number(body.amount);
  const note = String(body.note ?? "").trim();
  const errors = [];
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) errors.push("Enter an amount greater than 0.");
  if (!categoryNames().includes(body.category)) errors.push("Choose a category.");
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

// Money in and out. "salary" and "left" are null when nothing was set.
function totals(expenses, salaries, extras) {
  const spent = sum(expenses);
  const extra = sum(extras);
  const salary = salaries.length ? salaries.reduce((t, s) => t + s, 0) : null;
  const hasIncome = salary !== null || extra > 0;
  return {
    salary: cents(salary),
    extra: extra / 100,
    income: hasIncome ? ((salary ?? 0) + extra) / 100 : null,
    spent: spent / 100,
    left: hasIncome ? ((salary ?? 0) + extra - spent) / 100 : null,
  };
}

// Equal shares in cents/paise; the user covers any leftover paisa.
export function splitShares(total, friends) {
  const share = Math.floor(total / (friends + 1));
  return { share, mine: total - share * friends };
}

// ---------- the API the screens use ----------

export const api = {
  list: async (period) =>
    (await read()).expenses.filter((e) => inPeriod(e.date, period)).sort(newestFirst).map(toExpense),

  summary: async (period) => {
    const list = (await read()).expenses.filter((e) => inPeriod(e.date, period));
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

  // Salary, extra money, spent and left for the month or year.
  budget: async (period) => {
    const { expenses, salaries, extras } = await read();
    const key = periodKey(period);
    const salaryMonths = Object.keys(salaries).sort();
    return {
      monthKey: period.anchor.slice(0, 7),
      lastSalary: salaryMonths.length ? cents(salaries[salaryMonths.at(-1)]) : null,
      ...totals(
        expenses.filter((e) => e.date.startsWith(key)),
        salaryMonths.filter((m) => m.startsWith(key)).map((m) => salaries[m]),
        extras.filter((x) => x.date.startsWith(key))
      ),
    };
  },

  // ---------- extra money (not from the salary) ----------

  extras: async (month) =>
    (await read()).extras
      .filter((x) => x.date.startsWith(month))
      .sort(newestFirst)
      .map((x) => ({ id: x.id, amount: x.amount_cents / 100, date: x.date, note: x.note })),

  // Adds a new entry, or changes the one with this id.
  saveExtra: async ({ id, amount, date, note }) => {
    const fields = { amount_cents: toCents(amount), date: checkDate(date), note: String(note ?? "").trim().slice(0, 100) };
    const data = await read();
    if (id) {
      const entry = data.extras.find((x) => x.id === id);
      if (!entry) throw new Error("Extra money not found.");
      Object.assign(entry, fields);
    } else {
      data.extras.push({ id: data.nextId++, ...fields, createdAt: new Date().toISOString() });
    }
    await write(data);
  },

  removeExtra: async (id) => {
    const data = await read();
    data.extras = data.extras.filter((x) => x.id !== id);
    await write(data);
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

  // ---------- quick add buttons ----------

  quickButtons: async () =>
    (await read()).quick.map((q) => ({ id: q.id, note: q.note, amount: q.amount_cents / 100, category: q.category })),

  saveQuick: async ({ id, note, amount, category }) => {
    const name = String(note ?? "").trim().slice(0, 40);
    if (!name) throw new Error("Give the button a name.");
    const data = await read();
    if (!categoryNames().includes(category)) throw new Error("Choose a category.");
    const fields = { note: name, amount_cents: toCents(amount), category };
    const existing = data.quick.find((q) => q.id === id);
    if (existing) Object.assign(existing, fields);
    else data.quick.push({ id: data.nextId++, ...fields });
    await write(data);
  },

  removeQuick: async (id) => {
    const data = await read();
    data.quick = data.quick.filter((q) => q.id !== id);
    await write(data);
  },

  // ---------- the user's own categories ----------

  customCategories: async () => {
    const { categories, expenses } = await read();
    return categories.map((c) => ({ ...c, count: expenses.filter((e) => e.category === c.name).length }));
  },

  // Adds a category, or changes the one called `original` (its expenses follow a rename).
  saveCategory: async ({ original, name, icon, color }) => {
    const clean = String(name ?? "").trim().replace(/\s+/g, " ").slice(0, 20);
    if (!clean) throw new Error("Give the category a name.");
    const data = await read();
    if (categoryNames().some((n) => n !== original && sameName(n, clean))) throw new Error(`"${clean}" already exists.`);
    if (original) {
      const i = data.categories.findIndex((c) => c.name === original);
      if (i === -1) throw new Error("Category not found.");
      data.categories[i] = { name: clean, icon, color };
      for (const item of [...data.expenses, ...data.quick]) if (item.category === original) item.category = clean;
    } else {
      data.categories.push({ name: clean, icon, color });
    }
    await write(data);
    return clean;
  },

  // Its expenses and quick buttons move to "Other".
  removeCategory: async (name) => {
    const data = await read();
    data.categories = data.categories.filter((c) => c.name !== name);
    for (const item of [...data.expenses, ...data.quick]) if (item.category === name) item.category = "Other";
    await write(data);
  },

  // ---------- friends & dues ----------

  // Everyone with dues. A positive balance means they owe the user.
  dues: async () => {
    const groups = new Map();
    for (const d of [...(await read()).dues].sort(newestFirst)) {
      const key = d.person.toLowerCase();
      if (!groups.has(key)) groups.set(key, { name: d.person, balance: 0, open: [], settled: [] });
      const g = groups.get(key);
      (d.settled ? g.settled : g.open).push({ ...d, amount: d.amount_cents / 100 });
      if (!d.settled) g.balance += d.type === "lent" ? d.amount_cents : -d.amount_cents;
    }
    const people = [...groups.values()].sort(
      (a, b) => (b.open.length > 0) - (a.open.length > 0) || Math.abs(b.balance) - Math.abs(a.balance) || a.name.localeCompare(b.name)
    );
    const total = (sign) => people.reduce((t, p) => t + Math.max(0, sign * p.balance), 0) / 100;
    return { toGet: total(1), toPay: total(-1), people: people.map((p) => ({ ...p, balance: p.balance / 100 })) };
  },

  saveDue: async ({ id, person, type, amount, date, note }) => {
    const fields = {
      person: checkPerson(person),
      type: type === "borrowed" ? "borrowed" : "lent",
      amount_cents: toCents(amount),
      date: checkDate(date),
      note: String(note ?? "").trim().slice(0, 100),
    };
    const data = await read();
    const existing = data.dues.find((d) => d.id === id);
    if (existing) Object.assign(existing, fields);
    else data.dues.push({ id: data.nextId++, ...fields, settled: null });
    await write(data);
  },

  removeDue: async (id) => {
    const data = await read();
    data.dues = data.dues.filter((d) => d.id !== id);
    await write(data);
  },

  // Mark dues as paid on a date, or as not paid again (date = null).
  settleDues: async (ids, date) => {
    const data = await read();
    for (const d of data.dues) if (ids.includes(d.id)) d.settled = date;
    await write(data);
  },

  // The user paid a bill for everyone: each friend owes an equal share, and the
  // user's own share can be saved as an expense.
  splitBill: async ({ amount, people, date, note, category, addExpense }) => {
    const names = people.map(checkPerson);
    if (!names.length) throw new Error("Add at least one friend.");
    const { share, mine } = splitShares(toCents(amount), names.length);
    if (share < 1) throw new Error("That amount is too small to split.");
    checkDate(date);
    const text = String(note ?? "").trim().slice(0, 100);
    const data = await read();
    const expense = addExpense && validate({ amount: mine / 100, category, date, note: text });
    for (const person of names)
      data.dues.push({ id: data.nextId++, person, type: "lent", amount_cents: share, date, note: text, settled: null });
    if (expense) data.expenses.push({ id: data.nextId++, ...expense, createdAt: new Date().toISOString() });
    await write(data);
  },

  // Every month of a year that has a salary, extra money or expenses, newest first.
  history: async (year) => {
    const { expenses, salaries, extras } = await read();
    const months = new Set([...Object.keys(salaries), ...[...expenses, ...extras].map((e) => e.date.slice(0, 7))]);
    return [...months]
      .filter((m) => m.startsWith(year))
      .sort()
      .reverse()
      .map((month) => {
        const list = expenses.filter((e) => e.date.startsWith(month));
        return {
          month,
          count: list.length,
          ...totals(
            list,
            month in salaries ? [salaries[month]] : [],
            extras.filter((x) => x.date.startsWith(month))
          ),
        };
      });
  },

  // ---------- backup & export ----------

  // Everything, including receipt photos, as one JSON file.
  exportBackup: async () => {
    const { expenses, salaries, extras, categories, quick, dues } = await read();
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
      version: 4,
      exportedAt: new Date().toISOString(),
      expenses,
      salaries,
      extras,
      categories,
      quick,
      dues,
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
      extras: next.extras.length,
      dues: next.dues.length,
      photos: keep.size,
    };
  },

  // The period's expenses as a spreadsheet file (opens in Excel / Google Sheets).
  exportCsv: async (period) => {
    const data = await read();
    const pick = (items) => items.filter((e) => inPeriod(e.date, period)).sort((a, b) => -newestFirst(a, b));
    const list = pick(data.expenses);
    const extras = pick(data.extras);
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ["Date", "Category", "Amount", "Note", "Receipt photo"],
      ...list.map((e) => [e.date, e.category, (e.amount_cents / 100).toFixed(2), e.note, e.photo ? "yes" : ""]),
      [],
      ["Total", "", (sum(list) / 100).toFixed(2), "", ""],
    ];
    if (extras.length) {
      rows.push(
        [],
        ...extras.map((x) => [x.date, "Extra money", (x.amount_cents / 100).toFixed(2), x.note, ""]),
        ["Total extra money", "", (sum(extras) / 100).toFixed(2), "", ""]
      );
    }
    return { csv: rows.map((r) => r.map(esc).join(",")).join("\r\n"), count: list.length };
  },
};
