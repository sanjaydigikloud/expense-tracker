import { APP_NAME } from "../platform.js";

export default function TopBar({ title, onMenu }) {
  return (
    <header className="topbar">
      <img className="topbar-logo" src="/logo.svg" alt="" />
      <div className="topbar-text">
        <span className="topbar-app">{APP_NAME}</span>
        <span className="topbar-page">{title}</span>
      </div>
      <button className="icon-btn" onClick={onMenu} aria-label="Open menu">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <circle cx="12" cy="5" r="2" fill="currentColor" />
          <circle cx="12" cy="12" r="2" fill="currentColor" />
          <circle cx="12" cy="19" r="2" fill="currentColor" />
        </svg>
      </button>
    </header>
  );
}
