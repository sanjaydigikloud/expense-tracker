import { useRef } from "react";
import { prettyDate, today } from "../format.js";
import { isCurrentPeriod, periodLabel, shiftPeriod } from "../period.js";

// Today's date and the month (or year) being shown, at the top of every page.
export default function PeriodBar({ period, onChange }) {
  const monthInput = useRef(null);

  function openPicker() {
    const input = monthInput.current;
    if (period.mode !== "month") return;
    try {
      input.showPicker();
    } catch {
      input.focus();
      input.click();
    }
  }

  function pickMonth(e) {
    if (!e.target.value) return;
    const day = period.anchor.slice(8, 10);
    const [y, m] = e.target.value.split("-").map(Number);
    const last = new Date(y, m, 0).getDate();
    onChange({ ...period, anchor: `${e.target.value}-${String(Math.min(Number(day), last)).padStart(2, "0")}` });
  }

  return (
    <div className="periodbar">
      <div className="period-row">
        <button
          className={isCurrentPeriod(period) ? "today-chip current" : "today-chip"}
          onClick={() => onChange({ ...period, anchor: today() })}
          title="Jump to today"
        >
          📅 {prettyDate(today())}
        </button>
      </div>

      <div className="period-nav">
        <button className="icon-btn" onClick={() => onChange(shiftPeriod(period, -1))} aria-label="Previous">
          ‹
        </button>
        <button className="period-label" onClick={openPicker}>
          {periodLabel(period)}
          {period.mode !== "year" && <span aria-hidden="true"> ▾</span>}
        </button>
        <button className="icon-btn" onClick={() => onChange(shiftPeriod(period, 1))} aria-label="Next">
          ›
        </button>
        <input ref={monthInput} className="hidden-input" type="month" value={period.anchor.slice(0, 7)} onChange={pickMonth} tabIndex={-1} aria-hidden="true" />
      </div>
    </div>
  );
}
