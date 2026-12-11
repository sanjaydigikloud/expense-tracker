# Expense Tracker

**Expense Tracker** is a full-stack personal finance web application. It helps people record their
daily expenses, set a monthly income budget, and see where their money goes by month and category.

The project was built as a hands-on full-stack learning exercise. It has a **React** frontend, a
**Node.js + Express** REST API, a SQL database, password-based authentication and cloud
deployment.

---

## Key features

- **Expense management**: create, view, edit and delete expenses with a title, amount, category,
  date and optional note.
- **Monthly budget tracking**: set a monthly salary. Each expense is deducted from it
  automatically, so you always see the balance left.
- **Filtering and insights**: filter by month and category. See total spending, the number of
  expenses, the top category and a breakdown by category.
- **Secure access**: password login when deployed online, with signed, HTTP-only session cookies.
- **Installable**: a Progressive Web App (PWA) that installs on desktop or phone with its own
  icon and window.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Node.js, Express.js (REST API) |
| Database | SQLite through libSQL: a local file in development, Turso in production |
| Authentication | Password login, HMAC-signed session cookies |
| Hosting | Render (application), Turso (database) |
| Version control | Git and GitHub |

## How it was built

- Designed a **REST API** in Express with separate routes for expenses, monthly salaries,
  summaries and categories, plus central error handling and a health-check endpoint.
- Wrote a small **database layer** that uses a local SQLite file during development and switches
  to a hosted Turso database in production through environment variables.
- Built the **React** user interface from reusable components (expense form, expense list,
  summary and salary card), using hooks for state and data loading.
- Kept all frontend-to-backend calls in a **single API module**, with the Vite dev server
  forwarding `/api` requests to the backend.
- Protected the API with **authentication middleware**. Secrets such as the password and session
  key are read from environment variables and never committed.
- Added a **web app manifest and service worker** so the app can be installed.
- **Deployed** the application to Render with a Blueprint (`render.yaml`).

## API reference

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/expenses?month=YYYY-MM&category=Food` | List expenses (filters optional) |
| POST | `/api/expenses` | Create an expense |
| PUT | `/api/expenses/:id` | Update an expense |
| DELETE | `/api/expenses/:id` | Delete an expense |
| GET | `/api/summary?month=YYYY-MM` | Monthly totals and category breakdown |
| GET | `/api/salary` | Monthly salaries |
| PUT / DELETE | `/api/salary/:month` | Set or remove a month's salary |
| GET | `/api/categories` | List of categories |
| GET | `/api/health` | Health check |

Example request body:

```json
{ "title": "Lunch", "amount": 250, "category": "Food", "date": "2026-12-11", "note": "" }
```

## Running locally

Requires Node.js 22.13 or later.

**Backend** (http://localhost:5000):

```bash
cd backend
npm install
npm run dev
```

**Frontend** (http://localhost:5173):

```bash
cd frontend
npm install
npm run dev
```

No login is needed locally, and data is stored in `backend/expenses.db`.

## Deployment

The app deploys to Render, with its data in a Turso database:

1. Create a Turso database and copy its URL and auth token.
2. On Render, create a **Blueprint** from this repository. It reads `render.yaml`.
3. Set the environment variables `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` and `APP_PASSWORD`.

A hosted database is used because free hosting does not keep files between restarts.

## Project structure

```
backend/
├── server.js        Express application and REST API routes
├── db.js            Database connection and schema
└── auth.js          Password login and session cookies
frontend/
├── public/          Logo, icons, web manifest and service worker
└── src/
    ├── App.jsx      Page layout, state and filters
    ├── api.js       All calls to the backend API
    ├── format.js    Currency and date formatting
    └── components/  ExpenseForm, ExpenseList, Summary, SalaryCard, Login
```

## What I learned

- Designing and building a REST API with Node.js and Express
- Working with a SQL database from Node.js
- Building component-based user interfaces with React hooks
- Connecting a frontend to a backend and handling asynchronous data
- Authentication, session cookies and managing secrets with environment variables
- Deploying a full-stack application to the cloud
