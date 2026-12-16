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

  const exportCsv = () =>
    run("csv", async () => {
      const { csv, count } = await api.exportCsv(period);
      if (count === 0) throw new Error(`No expenses ${periodPhrase(period)} to export.`);
      const done = await shareTextFile(`ex-tracker-${periodKey(period)}.csv`, csv, "text/csv");
      return done && `Exported ${count} expenses ${periodPhrase(period)}.`;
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
    if (!confirm("Restoring replaces ALL expenses, salaries and photos on this device with the backup. Continue?")) return;
    await run("restore", async () => {
      const r = await api.importBackup(await file.text());
      onRestored();
      return `Restored ${r.expenses} expenses, ${r.months} months of salary and ${r.photos} photos.`;
    });
  }

  return (
    <>
      <section className="card">
        <h2>Export {periodLabel(period)}</h2>
        <p className="muted small">
          A spreadsheet (CSV) of the expenses {periodPhrase(period)}, to open in Excel or Google Sheets. Change the period
          with the tracker above.
        </p>
        {summary && (
          <div className="export-stats">
            <span>{summary.count} expenses</span>
            <strong>{money(summary.total)}</strong>
          </div>
        )}
        <button className="primary wide" onClick={exportCsv} disabled={!!busy}>
          {busy === "csv" ? "Preparing…" : "📊 Export as spreadsheet"}
        </button>
      </section>

      <section className="card">
        <h2>Full backup</h2>
        <p className="muted small">
          Your data is stored only on this phone. A backup file holds everything: every month, salaries and receipt
          photos. Save one now and then, and use it to move to a new phone.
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
