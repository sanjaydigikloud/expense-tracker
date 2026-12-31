import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App as NativeApp } from "@capacitor/app";
import { api } from "./api.js";
import { money, prettyDate, today } from "./format.js";
import { lockStatus, verify } from "./lock.js";
import { NO_FILTER } from "./filter.js";
import { defaultDateFor, periodKey } from "./period.js";
import { isNative } from "./platform.js";
import { saveSettings } from "./storage.js";
import { applyTheme } from "./theme.js";
import CategorySheet from "./components/CategorySheet.jsx";
import DueSheet from "./components/DueSheet.jsx";
import Drawer, { PAGES } from "./components/Drawer.jsx";
import ExpenseSheet from "./components/ExpenseSheet.jsx";
import ExtraSheet from "./components/ExtraSheet.jsx";
import FilterSheet from "./components/FilterSheet.jsx";
import LockScreen from "./components/LockScreen.jsx";
import PeriodBar from "./components/PeriodBar.jsx";
import QuickSheet from "./components/QuickSheet.jsx";
import { PhotoViewer } from "./components/Photo.jsx";
import TopBar from "./components/TopBar.jsx";
import BackupPage from "./pages/BackupPage.jsx";
import CategoriesPage from "./pages/CategoriesPage.jsx";
import FriendsPage from "./pages/FriendsPage.jsx";
import ExpensesPage from "./pages/ExpensesPage.jsx";
import MonthsPage from "./pages/MonthsPage.jsx";

const RELOCK_AFTER_MS = 60_000; // ask for the fingerprint again after 1 minute in the background

export default function App({ initialSettings }) {
  const [settings, setSettings] = useState(initialSettings);
  const [locked, setLocked] = useState(isNative && initialSettings.lock);
  const [page, setPage] = useState("expenses");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [period, setPeriod] = useState({ mode: "month", anchor: today() });
  const [filter, setFilter] = useState(NO_FILTER);
  // null, or { type: "expense" | "extra" | "filter" | "quick" | "due", expense, due } (null when adding)
  const [sheet, setSheet] = useState(null);
  // null, or { category, onPick }; opens on top of another sheet when adding from there
  const [categorySheet, setCategorySheet] = useState(null);
  const [toast, setToast] = useState(null); // null, or { text, undo }
  const [viewer, setViewer] = useState(null); // photo name being viewed
  const [version, setVersion] = useState(0); // bumped after any change so pages reload
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  // Latest values for the native event listeners below.
  const state = useRef({});
  state.current = { settings, page, drawerOpen, sheet, categorySheet, viewer };
  const lastDay = useRef(today());
  const pausedAt = useRef(0);

  useEffect(() => applyTheme(settings.dark), [settings.dark]);

  // The date filter belongs to one month, so it goes when the month changes.
  const monthKey = periodKey(period);
  useEffect(() => setFilter((f) => (f.from || f.to ? { ...f, from: "", to: "" } : f)), [monthKey]);

  // When the app comes back: follow the date if it changed, and re-lock if it was away a while.
  useEffect(() => {
    function onResume() {
      const now = today();
      if (now !== lastDay.current) {
        const previous = lastDay.current;
        setPeriod((p) => (p.anchor === previous ? { ...p, anchor: now } : p));
        lastDay.current = now;
      }
      if (isNative && state.current.settings.lock && pausedAt.current && Date.now() - pausedAt.current > RELOCK_AFTER_MS) {
        setLocked(true);
      }
    }
    const onVisibility = () => (document.hidden ? (pausedAt.current = Date.now()) : onResume());
    document.addEventListener("visibilitychange", onVisibility);

    let handles = [];
    if (isNative) {
      handles.push(
        NativeApp.addListener("appStateChange", ({ isActive }) => (isActive ? onResume() : (pausedAt.current = Date.now()))),
        // Android back button: close whatever is open, then go back to Expenses, then leave.
        NativeApp.addListener("backButton", () => {
          const s = state.current;
          if (s.viewer) setViewer(null);
          else if (s.categorySheet) setCategorySheet(null);
          else if (s.sheet) setSheet(null);
          else if (s.drawerOpen) setDrawerOpen(false);
          else if (s.page !== "expenses") setPage("expenses");
          else NativeApp.minimizeApp();
        })
      );
    }
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      handles.forEach((h) => Promise.resolve(h).then((x) => x.remove()));
    };
  }, []);

  // Every month is a page about a whole year, so ‹ › moves by year there.
  const shownPeriod = useMemo(() => (page === "months" ? { ...period, mode: "year" } : period), [page, period]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // One tap on a quick button: save it for today, with a way back.
  async function quickAdd({ note, amount, category }) {
    try {
      const date = today();
      const { id } = await api.create({ note, amount, category, date });
      reload();
      setToast({
        text: `Added ${note} ${money(amount)}${date.startsWith(monthKey) ? "" : ` on ${prettyDate(date)}`}`,
        undo: async () => {
          await api.remove(id);
          setToast(null);
          reload();
        },
      });
    } catch (err) {
      setToast({ text: err.message });
    }
  }

  function updateSettings(next) {
    setSettings(next);
    saveSettings(next);
  }

  async function toggleLock() {
    if (!settings.lock) {
      const status = await lockStatus();
      if (!status.available) return alert(status.message);
      try {
        await verify("Confirm to turn on fingerprint lock");
      } catch {
        return;
      }
      updateSettings({ ...settings, lock: true });
    } else {
      try {
        await verify("Confirm to turn off fingerprint lock");
      } catch {
        return;
      }
      updateSettings({ ...settings, lock: false });
    }
  }

  function navigate(id) {
    setPage(id);
    setDrawerOpen(false);
    window.scrollTo({ top: 0 });
  }

  if (locked) return <LockScreen onUnlock={() => setLocked(false)} />;

  const newCategory = (onPick) => setCategorySheet({ category: null, onPick });

  function onSaved() {
    setSheet(null);
    reload();
  }

  const title = PAGES.find((p) => p.id === page).label;

  return (
    <div className="app">
      <div className="sticky-top">
        <TopBar title={title} onMenu={() => setDrawerOpen(true)} />
        {/* dues and categories aren't tied to a month */}
        {!["friends", "categories"].includes(page) && <PeriodBar period={shownPeriod} onChange={(p) => setPeriod({ ...p, mode: "month" })} />}
      </div>

      <main className="page">
        {page === "expenses" && (
          <ExpensesPage
            period={period}
            version={version}
            filter={filter}
            onOpenFilter={() => setSheet({ type: "filter" })}
            onClearFilter={() => setFilter(NO_FILTER)}
            onAddExtra={() => setSheet({ type: "extra" })}
            onQuickAdd={quickAdd}
            onEditQuick={() => setSheet({ type: "quick" })}
            onEdit={(expense) => setSheet({ type: "expense", expense })}
            onViewPhoto={setViewer}
            onChanged={reload}
          />
        )}
        {page === "months" && (
          <MonthsPage
            period={shownPeriod}
            version={version}
            onOpenMonth={(month) => {
              setPeriod({ mode: "month", anchor: `${month}-01` });
              navigate("expenses");
            }}
          />
        )}
        {page === "friends" && (
          <FriendsPage version={version} onEdit={(due) => setSheet({ type: "due", due })} onChanged={reload} />
        )}
        {page === "categories" && (
          <CategoriesPage version={version} onOpen={(category) => setCategorySheet({ category })} />
        )}
        {page === "backup" && <BackupPage period={period} version={version} onRestored={reload} />}
      </main>

      {page === "expenses" && (
        <button className="fab" onClick={() => setSheet({ type: "expense", expense: null })} aria-label="Add expense">
          +
        </button>
      )}
      {page === "friends" && (
        <button className="fab" onClick={() => setSheet({ type: "due", due: null })} aria-label="Add due">
          +
        </button>
      )}

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        page={page}
        onNavigate={navigate}
        settings={settings}
        onToggleDark={() => updateSettings({ ...settings, dark: !settings.dark })}
        onToggleLock={toggleLock}
        lockSupported={isNative}
      />

      {sheet?.type === "expense" && (
        <ExpenseSheet
          expense={sheet.expense}
          defaultDate={defaultDateFor(period)}
          onClose={() => setSheet(null)}
          onSaved={onSaved}
          onViewPhoto={setViewer}
          onNewCategory={newCategory}
        />
      )}

      {sheet?.type === "quick" && <QuickSheet onClose={() => setSheet(null)} onChanged={reload} onNewCategory={newCategory} />}

      {sheet?.type === "due" && (
        <DueSheet due={sheet.due} onClose={() => setSheet(null)} onSaved={onSaved} onNewCategory={newCategory} />
      )}

      {sheet?.type === "extra" && (
        <ExtraSheet monthKey={monthKey} defaultDate={defaultDateFor(period)} onClose={() => setSheet(null)} onSaved={onSaved} />
      )}

      {sheet?.type === "filter" && (
        <FilterSheet
          filter={filter}
          monthKey={monthKey}
          onClose={() => setSheet(null)}
          onApply={(next) => {
            setFilter(next);
            setSheet(null);
          }}
        />
      )}

      {categorySheet && (
        <CategorySheet
          category={categorySheet.category}
          onClose={() => setCategorySheet(null)}
          onSaved={(name) => {
            if (name) categorySheet.onPick?.(name);
            setCategorySheet(null);
            setFilter((f) => ({ ...f, categories: [] })); // a filtered category may be renamed or gone
            reload();
          }}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          {toast.undo && <button onClick={toast.undo}>Undo</button>}
        </div>
      )}

      {viewer && <PhotoViewer name={viewer} onClose={() => setViewer(null)} />}
    </div>
  );
}
