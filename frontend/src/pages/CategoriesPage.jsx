import { useEffect, useState } from "react";
import { api } from "../api.js";
import { categoryEntries, isBuiltIn } from "../categories.js";

export default function CategoriesPage({ version, onOpen }) {
  const [custom, setCustom] = useState(null);

  useEffect(() => {
    api.customCategories().then(setCustom);
  }, [version]);

  if (!custom) return null;

  return (
    <>
      <section className="card">
        <h2>Your categories</h2>
        {custom.length === 0 && <p className="muted small">None yet. Add your own, like Petrol, Rent or Gym, with an icon and colour.</p>}
        <ul className="list">
          {custom.map((c) => (
            <li key={c.name}>
              <button className="extra-row" onClick={() => onOpen(c)}>
                <span className="icon" style={{ background: `${c.color}40` }} aria-hidden="true">
                  {c.icon}
                </span>
                <span className="item-main">
                  <strong>{c.name}</strong>
                  <span className="item-sub">
                    {c.count} {c.count === 1 ? "expense" : "expenses"}
                  </span>
                </span>
                <span className="muted small">Edit</span>
              </button>
            </li>
          ))}
        </ul>
        <button className="primary wide add-category" onClick={() => onOpen(null)}>
          + New category
        </button>
      </section>

      <section className="card">
        <h2>Built-in</h2>
        <div className="wrap-chips">
          {categoryEntries()
            .filter(([name]) => isBuiltIn(name))
            .map(([name, { icon }]) => (
              <span key={name} className="chip">
                {icon} {name}
              </span>
            ))}
        </div>
      </section>
    </>
  );
}
