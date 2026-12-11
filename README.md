# Expense Tracker

**Expense Tracker** is an offline-first personal finance app. It helps people record their daily
expenses, set a monthly income budget, and keep a month-by-month history of their spending.
All data is stored on the user's device: there is no account to create, no server and no internet
connection required.

This version turns the earlier full-stack application (React, Node.js, Express and a SQL
database) into an installable **Progressive Web App (PWA)** that runs entirely on the device.

---

## Key features

- **Expense management**: create, edit and delete expenses with a title, amount, category, date
  and optional note.
- **Monthly budget tracking**: set a monthly salary. Each expense is deducted from it
  automatically, so you always see the balance left.
- **Filtering and insights**: filter by month and category, with a breakdown of spending by
  category.
- **Monthly history**: salary, total spent and balance for every month.
- **Backup and restore**: export all data to a file and restore it on any device.
- **Works offline**: once installed, the app runs with no internet connection.
- **Privacy by design**: data never leaves the device unless the user exports it.

## Technology stack

| Layer | Technology |
|---|---|
| User interface | React, Vite, CSS |
| Data storage | Browser localStorage (on the device) |
| Offline support | Service worker and web app manifest (PWA) |
| Hosting | Static hosting on Render (serves the app files only, never user data) |
| Version control | Git and GitHub |

## How it was built

- Started from **Version 1**, a full-stack app with a React frontend, an Express REST API and a
  hosted SQL database.
- Found that a server and a cloud database added cost, setup and a dependency on the internet
  that a personal app doesn't need.
- **Rewrote the data layer** (`api.js`) to store expenses and salaries on the device, keeping the
  same function interface. As a result, the React components did not need to change, which showed
  the value of keeping data access separate from the UI.
- Added a **service worker** that caches the app's files, so it loads and works offline.
- Added a **monthly history** view and **backup / restore** to a file, so users can keep their
  data safe or move it to a new phone.
- Deployed the app as a **static site**. The host only delivers the app files, and all data stays
  on the phone.

## Installation

The app is installed from its hosted address:

- **Android (Chrome)**: menu → **Install app**
- **iPhone (Safari)**: Share → **Add to Home Screen**

After installing, it works without an internet connection.

## Running locally

Requires Node.js 22 or later.

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173.

## Deployment

The app deploys as a static site on Render (`render.yaml`):

- Build command: `npm ci --prefix frontend && npm run build --prefix frontend`
- Publish directory: `frontend/dist`

## Project structure

```
frontend/
├── public/
│   ├── manifest.webmanifest   Makes the app installable
│   ├── sw.js                  Service worker for offline support
│   └── icons/, logo.svg       App icons
└── src/
    ├── App.jsx                Page layout and state
    ├── api.js                 On-device data: expenses, salaries, backup
    ├── categories.js          Category definitions
    ├── format.js              Currency and date formatting
    └── components/            SalaryCard, Summary, ExpenseForm, ExpenseList,
                               MonthHistory, Backup
```

The Version 1 server code (Express REST API, database and login) is kept in the Git history.

## What I learned

- Offline-first application design
- Progressive Web Apps: service workers, caching and web app manifests
- Storing and migrating data on the client side
- Designing a data layer that can change without affecting the UI
- Static site deployment
