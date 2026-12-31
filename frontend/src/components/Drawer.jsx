import { APP_NAME, APP_VERSION } from "../platform.js";

export const PAGES = [
  { id: "expenses", label: "Expenses", icon: "🧾" },
  { id: "months", label: "Every month", icon: "📅" },
  { id: "friends", label: "Friends & dues", icon: "🤝" },
  { id: "categories", label: "Categories", icon: "🏷️" },
  { id: "backup", label: "Backup", icon: "💾" },
];

function Switch({ on, onChange, label, hint, disabled }) {
  return (
    <button
      className="setting"
      role="switch"
      aria-checked={on}
      onClick={onChange}
      disabled={disabled}
    >
      <span className="setting-text">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </span>
      <span className={on ? "switch on" : "switch"} aria-hidden="true">
        <span />
      </span>
    </button>
  );
}

// The slide-out menu opened from the ⋮ button.
export default function Drawer({ open, onClose, page, onNavigate, settings, onToggleDark, onToggleLock, lockSupported }) {
  return (
    <div className={open ? "drawer-wrap open" : "drawer-wrap"} aria-hidden={!open}>
      <div className="drawer-backdrop" onClick={onClose} />
      <nav className="drawer" aria-label="Menu">
        <div className="drawer-head">
          <img src="/logo.svg" alt="" />
          <div>
            <strong>{APP_NAME}</strong>
            <small>Little spends, tracked by moonlight</small>
          </div>
        </div>

        <div className="drawer-section">
          {PAGES.map((p) => (
            <button
              key={p.id}
              className={page === p.id ? "drawer-item active" : "drawer-item"}
              onClick={() => onNavigate(p.id)}
            >
              <span className="drawer-icon" aria-hidden="true">{p.icon}</span>
              {p.label}
            </button>
          ))}
        </div>

        <div className="drawer-section">
          <span className="drawer-label">Settings</span>
          <Switch label="🌙 Dark mode" on={settings.dark} onChange={onToggleDark} />
          <Switch
            label="🔒 Fingerprint lock"
            hint={lockSupported ? "Ask for your fingerprint when opening the app" : "Available in the phone app"}
            on={settings.lock}
            onChange={onToggleLock}
            disabled={!lockSupported}
          />
        </div>

        <div className="drawer-foot">Version {APP_VERSION} · data stays on this device</div>
      </nav>
    </div>
  );
}
