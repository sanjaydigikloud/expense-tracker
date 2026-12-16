// Light / dark theme, including the phone's status bar.
import { SystemBars, SystemBarsStyle } from "@capacitor/core";
import { isNative } from "./platform.js";

export function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#1C1513" : "#F4EDE1");
  if (isNative) {
    // "Dark" style = light icons, for a dark background
    SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
  }
}
