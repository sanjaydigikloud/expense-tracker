import { money } from "../format.js";
import { styleFor } from "../categories.js";

// `hero` is the salary card shown on the left.
export default function Summary({ summary, hero }) {
  return (
    <section className="summary">
      {hero}

      <div className="card">
        <h2>
          Where it went{" "}
          {summary && summary.count > 0 && (
            <span className="muted count">
              · {summary.count} {summary.count === 1 ? "expense" : "expenses"}
            </span>
          )}
        </h2>
        {!summary || summary.byCategory.length === 0 ? (
          <p className="muted">Nothing spent yet. Enjoy the quiet.</p>
        ) : (
          <>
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
          </>
        )}
      </div>
    </section>
  );
}
