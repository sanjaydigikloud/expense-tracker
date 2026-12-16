// Key-value storage that the phone keeps safe.
// In the app it uses Android/iOS app storage; in a browser it falls back to localStorage.
import { Preferences } from "@capacitor/preferences";

export async function getJSON(key, fallback) {
  const { value } = await Preferences.get({ key });
  if (value == null) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export async function setJSON(key, data) {
  await Preferences.set({ key, value: JSON.stringify(data) });
}

// ---------- settings ----------

const SETTINGS_KEY = "extracker:settings";
const DEFAULT_SETTINGS = { dark: false, lock: false };

export async function getSettings() {
  return { ...DEFAULT_SETTINGS, ...(await getJSON(SETTINGS_KEY, {})) };
}

export async function saveSettings(settings) {
  await setJSON(SETTINGS_KEY, settings);
}
