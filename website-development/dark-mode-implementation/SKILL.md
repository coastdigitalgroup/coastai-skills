---
name: dark-mode-implementation
description:
  Implement a robust, performant, and accessible dark mode system that respects
  system preferences, supports manual toggling, and prevents the Flash of
  Unstyled Theme (FOUT).
---

# Dark Mode Implementation

## Purpose

The Dark Mode Implementation skill provides a protocol for building a theme
switching system that is seamless for the user and maintainable for the
developer. It focuses on using CSS custom properties for theme management and
blocking scripts to prevent visual "flicker" on page load.

## Use Cases

- Adding a "Dark Mode" toggle to an existing website.
- Implementing "System Default" theme detection.
- Building a multi-theme system (e.g., Light, Dark, High Contrast).
- Fixing the "flash" of light mode that occurs before a dark theme is applied on
  page load.

## When NOT to Use

- **Static Themed Sites:** If a site is intended to have only one theme, this
  system is unnecessary overhead.
- **Media-Only Dark Mode:** If you only want to support `prefers-color-scheme`
  without a manual toggle, a simpler CSS-only approach is preferred.
- **Legacy Browser Support:** If you must support browsers without CSS Custom
  Properties, this approach will not work.
- For the dark theme's palette, elevation, and contrast design, use `dark-theme-design-system`.

## Inputs

1. **Color Palette:** A set of semantic color pairs (e.g., Background Light vs.
   Background Dark).
2. **Persistence Strategy:** Where to store the user's preference
   (`localStorage`, `Cookie`, or `Database`).
3. **Toggle UI:** The design of the theme switcher component.

## Outputs

1. **Theme Variable Architecture:** A CSS file defining custom properties for
   both modes.
2. **Critical Initialization Script:** A small, blocking JS snippet for the
   document `<head>` to prevent flickering.
3. **Theme Switcher Logic:** JavaScript to handle the toggle interaction and
   persistence.
4. **Metadata:** Correct use of the `color-scheme` meta tag and CSS property.

## Workflow

### 1. Define the Variable Architecture

Create a set of CSS custom properties that represent semantic roles rather than
fixed colors.

- **Bad:** `--white: #fff;`
- **Good:** `--bg-primary: #fff;` (which becomes `#121212` in dark mode)

### 2. Implement System Preference Detection

Use the `prefers-color-scheme` media query in CSS to provide a default
experience without requiring JavaScript, and let an explicit `data-theme`
attribute override it:

```css
:root {
  color-scheme: light dark;
  --bg-primary: #ffffff;
  --text-primary: #1a1a1a;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg-primary: #121212;
    --text-primary: #e6e6e6;
  }
}

:root[data-theme="dark"] {
  color-scheme: dark;
  --bg-primary: #121212;
  --text-primary: #e6e6e6;
}

:root[data-theme="light"] {
  color-scheme: light;
}
```

Where the support matrix allows (Baseline since 2024), the `light-dark()`
function removes the duplication: declare `--bg-primary: light-dark(#ffffff,
#121212);` once and switch themes by changing only `color-scheme` on `:root`.

### 3. Build the "Anti-Flicker" Initialization

To avoid the Flash of Unstyled Theme (FOUT), you must place a script in the
`<head>` of your HTML _before_ the body content is rendered. This script checks
for a saved preference or system setting and applies the correct class or
attribute to the `<html>` element immediately.

```html
<head>
  <script>
    (function () {
      try {
        var saved = localStorage.getItem('theme'); // 'light' | 'dark' | null
        if (saved === 'light' || saved === 'dark') {
          document.documentElement.dataset.theme = saved;
        }
      } catch (e) {
        /* Storage blocked: fall back to the CSS media query */
      }
    })();
  </script>
  <link rel="stylesheet" href="/styles.css">
</head>
```

Only an explicit choice is stored; "System" means no stored value, so the CSS
media query keeps following the OS. If the preference lives in a cookie or
database instead, render `data-theme` on the server and skip the script.

### 4. Implement Manual Toggle

Provide a UI element that allows users to override the system setting. Offer
three choices (Light, Dark, System), for example as a radio group or a
`<select>`, so users can return to following the OS. Save explicit choices to
`localStorage` and remove the key for System.

```javascript
function setTheme(choice) { // 'light' | 'dark' | 'system'
  if (choice === 'system') {
    delete document.documentElement.dataset.theme;
    localStorage.removeItem('theme');
  } else {
    document.documentElement.dataset.theme = choice;
    localStorage.setItem('theme', choice);
  }
}
```

Because the System state is handled by the CSS media query, OS theme changes
apply live with no JavaScript listener. Only add a
`matchMedia('(prefers-color-scheme: dark)')` `change` listener if script must
react too (for example, to redraw a canvas chart).

### 5. Coordinate with `color-scheme`

Apply the CSS `color-scheme` property to the `:root` or `html` element (as in
step 2). This tells the browser which theme the page is using, affecting
scrollbars, form controls, and the default canvas color. Also add
`<meta name="color-scheme" content="light dark">` so the browser can paint
the correct background before the stylesheet loads.

## Decision Rules

- **Attribute over Class:** Use a data attribute (e.g., `data-theme="dark"`) on
  the `<html>` element rather than a class. This is more semantic and less
  likely to conflict with utility classes.
- **Blocking is Necessary:** The initialization script MUST be blocking (not
  `async` or `defer`) and located in the `<head>` to prevent the light-mode
  flash.
- **Semantic First:** Always define variables based on their _purpose_ in the
  UI, not their color.

## Constraints

- **Accessibility:** Ensure that both light and dark themes meet WCAG contrast
  standards.
- **Performance:** Keep the initialization script extremely lightweight (< 1KB)
  as it blocks rendering.
- **Image Handling:** Consider how images (especially diagrams or logos) appear
  in dark mode. Use `filter: brightness(.8) contrast(1.2)`, or swap assets with
  the `<picture>` element. Note that `<source media="(prefers-color-scheme:
  dark)">` follows only the OS setting, not a manual toggle; for toggled
  themes, swap images via CSS or the `data-theme` attribute.

## Non-Goals

- Creating the actual color palettes (this is a design task).
- Implementing complex theme-switching animations.
- Backend synchronization of theme preferences.

## Common Failure Patterns

- **The "Flash of Light Mode":** Loading the theme script with `defer` or
  putting it at the bottom of the `<body>`.
- **Hard-coded Colors:** Missing an element because it uses a hex code instead
  of a variable.
- **Ignoring System Changes:** Copying the system preference into
  `localStorage` or `data-theme` on first load, so the site stops following
  the OS when it changes.
- **Inaccessible Contrast:** Creating a "dark" theme that is just gray-on-gray
  with poor legibility.

## Validation Criteria

- [ ] **Flicker Test:** Open the page in Dark Mode (manual or system) and
      refresh. Verify there is no "flash" of white.
- [ ] **System Sync Test:** Change your OS theme while the browser is open.
      Verify the website follows the change (if no manual override is set).
- [ ] **Persistence Test:** Set the theme to Dark, close the tab, and reopen it.
      Verify it remains in Dark mode.
- [ ] **Contrast Audit:** Run an accessibility tool (like Lighthouse or Axe) on
      both themes.
- [ ] **Form Control Check:** Verify that scrollbars and checkboxes look correct
      (requires `color-scheme` property).
