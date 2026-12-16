import { money } from "../format.js";
import { styleFor } from "../categories.js";

// "Where it went": spending split by category.
export default function Breakdown({ summary }) {
  if (!summary || summary.byCategory.length === 0) return null;

  return (
    <section className="card">
      <h2>
        Where it went <span className="muted count">· {summary.count} {summary.count === 1 ? "expense" : "expenses"}</span>
      </h2>
      <div className="stack">
        {summary.byCategory.map((c) => (
          <span
            key={c.category}
            title={c.category}
            style={{ width: `${(c.total / summary.total) * 100}%`, background: styleFor(c.category).color }}
          />
        ))}
      </div>
      <ul className="legend">
        {summary.byCategory.map((c) => (
          <li key={c.category}>
            <span className="dot" style={{ background: styleFor(c.category).color }} />
            {c.category}
            <span className="value">
              {money(c.total)} <span className="muted">· {Math.round((c.total / summary.total) * 100)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
