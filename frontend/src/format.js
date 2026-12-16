// Change this to "USD", "EUR", etc. to switch currency.
export const CURRENCY = "INR";

const moneyFormat = new Intl.NumberFormat(undefined, { style: "currency", currency: CURRENCY });
export const money = (n) => moneyFormat.format(n);

const pad = (n) => String(n).padStart(2, "0");

// Today's date in local time as YYYY-MM-DD (toISOString would use UTC and can be off by a day).
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const thisMonth = () => today().slice(0, 7);

export function prettyDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}
