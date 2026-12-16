import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { isNative } from "./platform.js";
import { getSettings } from "./storage.js";
import { applyTheme } from "./theme.js";
import "./index.css";

// Load settings first so the right theme shows from the very first frame.
getSettings().then((settings) => {
  applyTheme(settings.dark);
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <App initialSettings={settings} />
    </StrictMode>
  );
});

if (!isNative) {
  // Browser only: ask to keep data even when space is low, and make the web version work offline.
  navigator.storage?.persist?.();
  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js"));
  }
}
