// Filters for the expense list. They work inside the month being shown.
export const NO_FILTER = { from: "", to: "", categories: [], text: "", sort: "newest" };

export const SORTS = [
  ["newest", "Newest first"],
  ["oldest", "Oldest first"],
  ["highest", "Highest amount"],
  ["lowest", "Lowest amount"],
];

// Sorting isn't counted as a filter: it changes the order, not what's shown.
export const isFiltering = (f) => Boolean(f.from || f.to || f.categories.length || f.text.trim());

// How many filters are on, for the badge on the Filter button.
export const filterCount = (f) =>
  (f.from || f.to ? 1 : 0) + f.categories.length + (f.text.trim() ? 1 : 0) + (f.sort !== "newest" ? 1 : 0);

// `expenses` arrive newest first.
export function applyFilter(expenses, f) {
  const text = f.text.trim().toLowerCase();
  const list = expenses.filter(
    (e) =>
      (!f.from || e.date >= f.from) &&
      (!f.to || e.date <= f.to) &&
      (!f.categories.length || f.categories.includes(e.category)) &&
      (!text || `${e.note} ${e.category}`.toLowerCase().includes(text))
  );
  if (f.sort === "oldest") return list.reverse();
  if (f.sort === "highest") return list.sort((a, b) => b.amount - a.amount);
  if (f.sort === "lowest") return list.sort((a, b) => a.amount - b.amount);
  return list;
}

// The weeks of a month as [label, from, to]: 1–7, 8–14, 15–21, 22–end.
export function monthWeeks(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  const iso = (d) => `${monthKey}-${String(d).padStart(2, "0")}`;
  return [[1, 7], [8, 14], [15, 21], [22, last]].map(([a, b]) => [`${a}–${b}`, iso(a), iso(b)]);
}
