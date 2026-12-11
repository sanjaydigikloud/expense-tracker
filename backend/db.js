// Database setup using libSQL (SQLite-compatible).
//  - On your computer it uses the local file backend/expenses.db.
//  - Online it uses a hosted Turso database when TURSO_DATABASE_URL is set,
//    because free hosting wipes local files whenever the server restarts.
import { createClient } from "@libsql/client";
import { fileURLToPath } from "node:url";

export const CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Entertainment",
  "Health",
  "Education",
  "Other",
];

// On Render, local files are deleted whenever the free server sleeps or redeploys.
// Refuse to start there without Turso, rather than silently losing everyone's data.
if (process.env.RENDER && !process.env.TURSO_DATABASE_URL) {
  console.error(
    "\n✖ TURSO_DATABASE_URL is not set.\n" +
      "  Without it, expenses would be saved to a temporary file that Render deletes on every restart.\n" +
      "  Fix: Render dashboard → this service → Environment → add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.\n"
  );
  process.exit(1);
}

const localFile = fileURLToPath(new URL("./expenses.db", import.meta.url)).replace(/\\/g, "/");

const client = createClient({
  url: process.env.TURSO_DATABASE_URL || `file:${localFile}`,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export const isRemote = Boolean(process.env.TURSO_DATABASE_URL);

// Small helpers so routes read naturally.
export const all = async (sql, args = []) => (await client.execute({ sql, args })).rows;
export const get = async (sql, args = []) => (await all(sql, args))[0];
export const run = (sql, args = []) => client.execute({ sql, args });

// Create tables if they don't exist yet.
// Money is stored as whole cents/paise (integers) to avoid rounding errors
// like 0.1 + 0.2 = 0.30000000000000004.
export async function initDb() {
  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS expenses (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        title        TEXT    NOT NULL,
        amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
        category     TEXT    NOT NULL,
        date         TEXT    NOT NULL,           -- YYYY-MM-DD
        note         TEXT    NOT NULL DEFAULT '',
        created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
      )`,
      `CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses (date)`,
      // One salary per month, e.g. month = '2026-12'
      `CREATE TABLE IF NOT EXISTS salaries (
        month        TEXT    PRIMARY KEY,
        amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0)
      )`,
    ],
    "write"
  );
}
