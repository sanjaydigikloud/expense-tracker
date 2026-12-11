// Simple password protection for a personal app.
//  - If APP_PASSWORD is not set (e.g. on your computer), no login is needed.
//  - If it is set (online), you log in once and a signed cookie keeps you logged in.
import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";

const PASSWORD = process.env.APP_PASSWORD || "";
const SECRET = process.env.SESSION_SECRET || randomBytes(32).toString("hex");
const COOKIE = "session";
const MAX_AGE_SECONDS = 90 * 24 * 60 * 60; // stay logged in for 90 days

export const authRequired = PASSWORD.length > 0;

if (authRequired && !process.env.SESSION_SECRET) {
  console.warn("SESSION_SECRET is not set: everyone will be logged out when the server restarts.");
}

const sign = (value) => createHmac("sha256", SECRET).update(value).digest("hex");

// Compare two strings without leaking how many characters matched.
function safeEqual(a, b) {
  const ha = createHash("sha256").update(String(a)).digest();
  const hb = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

function readCookie(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

export function isLoggedIn(req) {
  if (!authRequired) return true;
  const token = readCookie(req, COOKIE);
  if (!token) return false;
  const [issued, sig] = token.split(".");
  if (!issued || !sig || !safeEqual(sig, sign(issued))) return false;
  return Date.now() - Number(issued) < MAX_AGE_SECONDS * 1000;
}

function setCookie(req, res, value, maxAge) {
  const secure = req.secure ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
  );
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function authRoutes(app) {
  app.get("/api/me", (req, res) => res.json({ authRequired, loggedIn: isLoggedIn(req) }));

  app.post("/api/login", async (req, res) => {
    if (!authRequired) return res.json({ ok: true });
    if (!safeEqual(req.body?.password ?? "", PASSWORD)) {
      await sleep(1000); // slow down password guessing
      return res.status(401).json({ error: "Wrong password." });
    }
    const issued = String(Date.now());
    setCookie(req, res, `${issued}.${sign(issued)}`, MAX_AGE_SECONDS);
    res.json({ ok: true });
  });

  app.post("/api/logout", (req, res) => {
    setCookie(req, res, "", 0);
    res.json({ ok: true });
  });
}

// Blocks every other /api route until logged in.
export function requireLogin(req, res, next) {
  if (isLoggedIn(req)) return next();
  res.status(401).json({ error: "Please log in." });
}
