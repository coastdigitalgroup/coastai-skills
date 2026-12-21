# Implementation Notes: Dark Mode

## The `color-scheme` Property

The CSS property `color-scheme` (and the corresponding meta tag) is critical for
a high-quality dark mode implementation.

- It informs the browser about which color scheme the document supports.
- It automatically adjusts the default colors of form controls (inputs, buttons,
  checkboxes), scrollbars, and system-provided UI elements.
- Usage: `:root { color-scheme: light dark; }`, overridden by
  `:root[data-theme="dark"] { color-scheme: dark; }` (and the light equivalent)
  when the user makes an explicit choice.
- Also add `<meta name="color-scheme" content="light dark">` so the browser
  can paint the correct canvas color before the stylesheet loads.

## Flash of Unstyled Theme (FOUC)

FOUC occurs when the browser renders the page using the default theme (usually
light) before the JavaScript that applies the dark theme has finished executing.

- **Solution:** Place a small, blocking script in the `<head>` _before_ any CSS
  links or body content.
- This script must not use `defer` or `async`.
- It should only perform the minimum logic needed to set the theme attribute on
  the `<html>` tag: read a stored explicit choice (`'light'` or `'dark'`) and set
  `data-theme`. With no stored value, set nothing and let the CSS media query
  follow the OS. Wrap storage access in `try`/`catch` for blocked storage.
- If the preference is stored in a cookie or database, render `data-theme` on
  the server and skip the script.

## Contrast and Accessibility

- **WCAG Compliance:** Background/Foreground pairings must be checked for both
  themes.
- **Avoid Pure Black:** While `#000000` is efficient for OLED screens, it can
  cause "smearing" and high eye strain for some users. Dark grays like `#121212`
  are often preferred for main backgrounds.
- **Saturation:** High-saturation colors that look good in light mode can
  "vibrate" and be hard to read in dark mode. Consider using desaturated
  versions of your brand colors for the dark theme.

## Media and Assets

- **Images:** Logos and diagrams designed for light mode may disappear on dark
  backgrounds.
- **Strategy 1 (CSS Filters):** Use `filter: brightness(.8) contrast(1.2)` to
  make photos less blinding in dark rooms.
- **Strategy 2 (Picture Element):** Use the `<picture>` element with
  `media="(prefers-color-scheme: dark)"` to swap assets entirely. This follows
  only the OS setting, not a manual toggle; for toggled themes, swap images via
  CSS (`background-image`, or show/hide two images) keyed on `data-theme`.
- **Strategy 3 (Opacity):** Reducing the opacity of images (e.g.,
  `opacity: 0.8`) is a simple way to soften them for dark mode.

## Following System Changes

Offer three choices (Light, Dark, System) and store only explicit choices;
"System" removes the stored key and the `data-theme` attribute. Because the
System state is handled by the CSS `@media (prefers-color-scheme: dark)` rules,
OS theme changes apply live with no JavaScript listener.

The common failure is copying the system preference into `localStorage` or
`data-theme` on first load, which freezes the theme and stops the site
following the OS.

Only add a `matchMedia` listener when script itself must react (for example,
to redraw a canvas chart):

```javascript
const mql = window.matchMedia('(prefers-color-scheme: dark)')
mql.addEventListener('change', () => {
  if (!document.documentElement.dataset.theme) {
    redrawChart() // System state: re-read computed colors
  }
})
```
