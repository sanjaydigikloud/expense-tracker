import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { money, today } from "../format.js";
import { periodKey, periodLabel, periodPhrase } from "../period.js";
import { isNative } from "../platform.js";
import { shareTextFile } from "../share.js";

export default function BackupPage({ period, version, onRestored }) {
  const fileInput = useRef(null);
  const [summary, setSummary] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    api.summary(period).then(setSummary);
  }, [period, version]);

  async function run(kind, task) {
    setMessage("");
    setError("");
    setBusy(kind);
    try {
      const msg = await task();
      if (msg) setMessage(msg);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  const year = { mode: "year", anchor: period.anchor };

  const exportCsv = (range) =>
    run("csv", async () => {
      const { csv, count } = await api.exportCsv(range);
      if (count === 0) throw new Error(`No expenses ${periodPhrase(range)} to export.`);
      const done = await shareTextFile(`ex-tracker-${periodKey(range)}.csv`, csv, "text/csv");
      return done && `Exported ${count} expenses ${periodPhrase(range)}.`;
    });

  const saveBackup = () =>
    run("backup", async () => {
      const json = await api.exportBackup();
      const done = await shareTextFile(`ex-tracker-backup-${today()}.json`, json, "application/json");
      return done && (isNative ? "Backup ready. Keep it somewhere safe, like Google Drive." : "Backup saved to your downloads.");
    });

  async function restore(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!confirm("Restoring replaces EVERYTHING (expenses, salaries, dues, categories and photos) on this device with the backup. Continue?")) return;
    await run("restore", async () => {
      const r = await api.importBackup(await file.text());
      onRestored();
      return `Restored ${r.expenses} expenses, ${r.months} months of salary, ${r.extras} extra money entries, ${r.dues} dues and ${r.photos} photos.`;
    });
  }

  return (
    <>
      <section className="card">
        <h2>Export {periodLabel(period)}</h2>
        <p className="muted small">
          A spreadsheet (CSV) of the expenses {periodPhrase(period)}, to open in Excel or Google Sheets. Use ‹ › above to
          change the month.
        </p>
        {summary && (
          <div className="export-stats">
            <span>{summary.count} expenses</span>
            <strong>{money(summary.total)}</strong>
          </div>
        )}
        <div className="stacked-buttons">
          <button className="primary wide" onClick={() => exportCsv(period)} disabled={!!busy}>
            {busy === "csv" ? "Preparing…" : `📊 Export ${periodLabel(period)}`}
          </button>
          <button className="secondary wide" onClick={() => exportCsv(year)} disabled={!!busy}>
            Export all of {periodLabel(year)}
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Full backup</h2>
        <p className="muted small">
          Your data is stored only on this phone. A backup file holds everything: every month, salaries, extra money,
          friends & dues, quick buttons, categories and receipt photos. Save one now and then, and use it to move to a new phone.
        </p>
        <div className="stacked-buttons">
          <button className="primary wide" onClick={saveBackup} disabled={!!busy}>
            {busy === "backup" ? "Preparing…" : "💾 Save backup"}
          </button>
          <button className="secondary wide" onClick={() => fileInput.current.click()} disabled={!!busy}>
            {busy === "restore" ? "Restoring…" : "♻️ Restore from backup"}
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept={isNative ? undefined : "application/json,.json"}
          hidden
          onChange={restore}
        />
      </section>

      {message && <p className="ok">{message}</p>}
      {error && <p className="error">{error}</p>}
    </>
  );
}
