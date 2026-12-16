import { useRef } from "react";
import { today } from "../format.js";
import { MODES, isCurrentPeriod, periodLabel, shiftPeriod } from "../period.js";

// Day / Month / Year tracker shown at the top of every page.
export default function PeriodBar({ period, onChange }) {
  const dayInput = useRef(null);
  const monthInput = useRef(null);
  const todayText = periodLabel({ mode: "day", anchor: today() });

  function openPicker() {
    const input = period.mode === "day" ? dayInput.current : period.mode === "month" ? monthInput.current : null;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      input.focus();
      input.click();
    }
  }

  function pickDay(e) {
    if (e.target.value) onChange({ ...period, anchor: e.target.value });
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
          📅 {todayText}
        </button>
        <div className="seg" role="tablist" aria-label="Track by">
          {MODES.map(([mode, label]) => (
            <button
              key={mode}
              role="tab"
              aria-selected={period.mode === mode}
              className={period.mode === mode ? "active" : ""}
              onClick={() => onChange({ ...period, mode })}
            >
              {label}
            </button>
          ))}
        </div>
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
        <input ref={dayInput} className="hidden-input" type="date" value={period.anchor} onChange={pickDay} tabIndex={-1} aria-hidden="true" />
        <input ref={monthInput} className="hidden-input" type="month" value={period.anchor.slice(0, 7)} onChange={pickMonth} tabIndex={-1} aria-hidden="true" />
      </div>
    </div>
  );
}
