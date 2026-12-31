# Ex Tracker

**Ex Tracker** is an offline-first personal finance app for Android. It helps people record their
daily expenses, set a monthly income budget, and see where their money goes each month and year.
All data stays on the user's device: there is no account to create, no server and no internet
connection required.

The project was built as a hands-on full-stack learning exercise. It went from a client-server web
application (React, Node.js, Express, SQL) to an installable Progressive Web App (PWA), and then to
a native Android application with an automated build-and-release pipeline.

---

## Key features

- **Expense recording**: log an expense with an amount, a category, a date and an optional note.
- **Monthly budget tracking**: set a monthly salary. Each expense is deducted from it
  automatically, so you always see the balance left.
- **Extra income**: add money that isn't from the salary, such as gifts, refunds or freelance work.
  It is added to the month's balance and shown separately.
- **Quick add buttons**: save frequent purchases as buttons and record them with one tap, with undo.
- **Custom categories**: create categories with a chosen name, icon and colour.
- **Friends and dues**: track money lent and borrowed, split bills equally and mark dues as paid.
  Dues are kept separate from the monthly balance.
- **Filter and sort**: narrow a month's expenses by date, category or note, and sort them by date or
  amount, with a total for the matching expenses.
- **Monthly view**: browse any month, with totals and a breakdown by category.
- **Receipt capture**: attach a photo of the bill from the device camera or photo gallery.
- **Monthly history**: a summary page comparing spending month by month.
- **Backup and restore**: export all data, receipt photos included, to a single file and restore
  it on any device. Any month or year can also be exported as a CSV spreadsheet.
- **Security and personalisation**: optional fingerprint (biometric) lock and a dark mode, both
  switched on or off from settings.
- **Privacy by design**: data never leaves the phone unless the user exports it.

## Technology stack

| Layer | Technology |
|---|---|
| User interface | React 19, Vite, CSS (light and dark themes with CSS variables) |
| Mobile platform | Capacitor (Android), native camera, filesystem, biometric and share APIs |
| Data storage | On-device storage (Capacitor Preferences / browser localStorage) |
| Earlier backend (v1) | Node.js, Express.js REST API, SQLite / Turso (libSQL), cookie-based login |
| CI/CD | GitHub Actions: automated, signed Android APK builds and GitHub Releases |
| Version control | Git and GitHub, with tagged releases |

## How it was built

The app was built in stages. Each stage covers a different part of full-stack development.

### Version 1: full-stack web application
- Built a **REST API with Node.js and Express** for creating, reading, updating and deleting
  expenses, managing monthly salaries and calculating monthly summaries.
- Stored data in **SQLite**, using a hosted **Turso** database in production.
- Built the **React** frontend and connected it to the API.
- Added **password-based authentication** with signed, HTTP-only session cookies to protect the
  API.
- **Deployed** the application to the cloud on Render.

### Version 2: offline Progressive Web App
- Moved data storage from the server to the user's device, so the app works with no internet
  connection or hosting cost.
- Added a **service worker** and web app manifest, so the app can be installed on a phone's home
  screen.

### Version 3: native Android application
- Packaged the React application as a **native Android app with Capacitor**.
- Added device features: **camera and gallery** access for receipts, a **fingerprint lock** and
  native file sharing for backups.
- Redesigned the interface into separate pages (Expenses, Monthly history, Backup), reached from a
  side navigation menu.
- Set up a **CI/CD pipeline with GitHub Actions**. Every new version is built, signed and
  published as a downloadable APK automatically.

### Version 3.1: filters and extra income
- Added a filter and sort panel for the expense list, which now loads a few expenses at a time.
- Added extra income alongside the salary, included in the monthly history, backups and exports.
- Simplified navigation to one month at a time.

### Version 3.2: friends, quick add and custom categories
- Added a Friends & dues page with balances per person, bill splitting and settlement history.
- Added one-tap quick add buttons and user-defined categories.
- Extended the data model and backup format, while still reading data and backups from earlier
  versions.

## Installation

1. Open the [Releases](../../releases) page and download the latest `Ex-Tracker-vX.Y.Z.apk`.
2. Open the file on an Android phone (Android 8.0 or later) and tap **Install**. If prompted,
   allow installation from unknown sources.

Updates install over the previous version and keep all existing data.

## Running locally

Requires Node.js 22 or later.

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173 in a browser. Camera and gallery fall back to a file picker. The
fingerprint lock is available only in the Android app.

To build the Android app locally, you also need Android Studio (JDK 21 and the Android SDK):

```bash
npm run android:sync
cd android
./gradlew assembleRelease
```

## Build and release pipeline

The workflow in `.github/workflows/android.yml` runs on GitHub Actions:

1. Installs dependencies and builds the React app.
2. Syncs the web build into the Android project with Capacitor.
3. Builds and signs the release APK with Gradle. The signing key is kept in encrypted
   repository secrets, never in the code.
4. Publishes the APK to GitHub Releases when a version tag such as `v3.0.0` is pushed.

## Project structure

```
frontend/
├── android/              Native Android project (Capacitor)
├── public/               Icons, web manifest and service worker
├── scripts/              Icon and splash-screen generators
└── src/
    ├── App.jsx           Application shell: navigation, pages, lock and theme
    ├── pages/            Expenses, Monthly history, Friends, Categories and Backup pages
    ├── components/       Reusable UI components
    ├── api.js            Data layer: expenses, salaries, extra income, dues, backup and CSV export
    ├── filter.js         Expense filtering and sorting
    ├── period.js         Month and year date calculations
    ├── photos.js         Camera, gallery and receipt photo storage
    └── lock.js, theme.js Biometric lock and dark mode
```

The Version 1 server code (Express REST API and database layer) is kept in the Git history.

## What I learned

- Designing and building a REST API with Node.js and Express
- Building component-based user interfaces with React hooks and state management
- Connecting a frontend to a backend and handling asynchronous data
- Authentication, session management and protecting secrets
- Cloud deployment and the limits of free hosting (non-persistent storage)
- Offline-first design and Progressive Web Apps
- Turning a web app into a native mobile app with Capacitor
- Automating builds and releases with GitHub Actions
