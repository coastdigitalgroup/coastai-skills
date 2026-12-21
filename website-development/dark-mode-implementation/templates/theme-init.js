/**
 * Critical Theme Initialization
 * Place this script inline inside the <head> of your HTML, BEFORE any CSS or
 * body content. It must be a blocking script (no defer/async) to prevent the
 * Flash of Unstyled Theme (FOUC).
 *
 * Only an explicit user choice ('light' | 'dark') is stored. "System" means no
 * stored value: no data-theme attribute is set, so the CSS
 * `@media (prefers-color-scheme: dark)` rules keep following the OS live.
 * Do NOT copy the system preference into data-theme or storage here, or the
 * site stops following the OS when it changes.
 *
 * If the preference lives in a cookie or database, render data-theme on the
 * server instead and skip this script.
 */
;(function () {
  var STORAGE_KEY = 'theme' // Adjust this to match your app's convention
  try {
    var saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.dataset.theme = saved
    }
  } catch (e) {
    /* Storage blocked: fall back to the CSS media query */
  }
})()
