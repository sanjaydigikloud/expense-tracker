// All calls to the backend live here, so components stay simple.

async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "/login") {
    // Session expired or not logged in: tell the app to show the login screen.
    window.dispatchEvent(new Event("unauthorized"));
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// Drop empty filters so the URL stays clean: { month: "", category: "Food" } -> "?category=Food"
function query(params = {}) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v));
  const qs = new URLSearchParams(clean).toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  me: () => request("/me"),
  login: (password) => request("/login", { method: "POST", body: JSON.stringify({ password }) }),
  logout: () => request("/logout", { method: "POST" }),
  categories: () => request("/categories"),
  list: (filters) => request(`/expenses${query(filters)}`),
  summary: (filters) => request(`/summary${query(filters)}`),
  create: (expense) => request("/expenses", { method: "POST", body: JSON.stringify(expense) }),
  update: (id, expense) => request(`/expenses/${id}`, { method: "PUT", body: JSON.stringify(expense) }),
  remove: (id) => request(`/expenses/${id}`, { method: "DELETE" }),
  salary: (month) => request(`/salary${query({ month })}`),
  setSalary: (month, amount) => request(`/salary/${month}`, { method: "PUT", body: JSON.stringify({ amount }) }),
};
