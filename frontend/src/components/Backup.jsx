import { useRef, useState } from "react";
import { api } from "../api.js";
import { today } from "../format.js";

// Data lives only on this phone, so a backup file is the way to keep it safe
// or move it to a new phone.
export default function Backup({ onRestored }) {
  const fileInput = useRef(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function download() {
    setError("");
    const json = await api.exportData();
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `expenses-backup-${today()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Backup saved to your downloads.");
  }

  async function restore(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again later
    if (!file) return;
    setMessage("");
    setError("");
    if (!confirm("Restoring replaces all expenses and salaries on this device with the backup. Continue?")) return;
    try {
      const result = await api.importData(await file.text());
      setMessage(`Restored ${result.expenses} expenses and ${result.months} months of salary.`);
      onRestored();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="backup">
      <p className="muted">
        Your data is stored only on this device. Save a backup now and then, and use it to move to a new phone.
      </p>
      <div className="actions">
        <button className="secondary" onClick={download}>Save backup</button>
        <button className="secondary" onClick={() => fileInput.current.click()}>Restore backup</button>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={restore} />
      </div>
      {message && <p className="ok">{message}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
