// Theme switch: auto (system) -> light -> dark. Choice kept in localStorage; data-theme on <html> (none = follow system).
import { t } from "./i18n.js";

const KEY = "jolserik.theme";
const ORDER = ["auto", "light", "dark"];
const META = { light: "#1f4a3a", dark: "#0f241c" };
const ICON = {
  auto: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
  light: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  dark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor"/></svg>',
};
const root = document.documentElement;

export function getTheme() {
  const a = root.getAttribute("data-theme");
  return a === "light" || a === "dark" ? a : "auto";
}
function syncMeta(mode) {
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    if (!m.dataset.orig) m.dataset.orig = m.getAttribute("content");
    m.setAttribute("content", mode === "auto" ? m.dataset.orig : META[mode]);
  });
}
export function setTheme(mode) {
  if (mode === "auto") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", mode);
  try { if (mode === "auto") localStorage.removeItem(KEY); else localStorage.setItem(KEY, mode); } catch { /* storage unavailable */ }
  syncMeta(mode);
  renderThemeBtn();
}
export function renderThemeBtn() {
  const b = document.getElementById("themeBtn");
  if (!b) return;
  const m = getTheme();
  b.innerHTML = ICON[m];
  const label = t("theme_" + m);
  b.setAttribute("aria-label", label);
  b.title = label;
}
document.addEventListener("langchange", renderThemeBtn);
document.getElementById("themeBtn")?.addEventListener("click", () => setTheme(ORDER[(ORDER.indexOf(getTheme()) + 1) % 3]));
syncMeta(getTheme());
renderThemeBtn();
