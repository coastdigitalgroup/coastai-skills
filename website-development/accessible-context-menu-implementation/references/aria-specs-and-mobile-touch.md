# Context Menu Accessibility & Mobile Touch Reference

## WAI-ARIA APG Keyboard Interaction for `role="menu"`

Custom context menus must emulate native application menus so keyboard-only users can navigate options with standard patterns. `role="menu"` adds no keyboard behavior by itself; the script must implement the following interactions from the WAI-ARIA Authoring Practices Guide (APG) Menu pattern:

### Navigation Keys

| Key | Action |
| :--- | :--- |
| `ArrowDown` | Moves focus to the next item in the menu. Loops to the first item if focus is on the last item. |
| `ArrowUp` | Moves focus to the previous item in the menu. Loops to the last item if focus is on the first item. |
| `Home` | Instantly shifts focus to the first item in the menu. |
| `End` | Instantly shifts focus to the last item in the menu. |
| `Enter` / `Space` | Activates the focused item, triggers its callback action, and closes the menu. Focus is returned to the triggering element. |
| `Escape` | Closes the menu and restores focus back to the target element that initiated the context menu. |
| Printable character | Type-ahead: moves focus to the next item whose label starts with that character. |
| `Tab` | **Closes the menu.** A menu is not modal (WAI-ARIA APG Menu pattern): `Tab` closes the menu and focus returns to the element that opened it. Never block `Tab`; that creates a keyboard trap. |

---

## Screen Reader Semantics

### Landmarking and Relationship

1. **Menu Indicator on Target:**
   Any element that hosts a custom context menu can optionally denote this feature to screen readers using `aria-haspopup="menu"`.
   ```html
   <div class="file-card" tabindex="0" aria-haspopup="menu">...</div>
   ```

2. **Menu Semantics:**
   The menu overlay itself must carry `role="menu"` (a widget role, not a landmark) and an accessible name via `aria-label` (e.g. "Actions for report.pdf"), and each button should carry `role="menuitem"`. It is recommended to use standard buttons inside list items (`<li>` with `role="presentation"` or no role) to prevent screen readers from reading nested list depth, focusing strictly on the menuitem elements.

3. **Status Announcements:**
   When the menu triggers, screen readers expect the first element to receive focus immediately. This ensures that the screen reader reads the option labels and item indices instantly (e.g. *"Open, menuitem, 1 of 5"*). If focus is left on the background or onto the outer container, the user has no confirmation that the menu successfully loaded.

---

## Mobile Touch Long-Press (Hold) Implementation Heuristics

Mobile devices have no right-click mechanism. Android browsers fire `contextmenu` on long-press, so the standard `contextmenu` handler already covers them. iOS Safari does not, so add a timer-based long-press fallback and guard against opening the menu twice.

### Touch Event Flow

1. **`touchstart`:**
   - Record the screen coordinates of the finger placement: `e.touches[0].clientX` and `e.touches[0].clientY`.
   - Start a setTimeout timer for `~500ms` - `550ms`.
   - Do not try to suppress the native text magnifier, selection overlay, or copy-paste callout with `e.preventDefault()` inside the timer: by the time the timer fires, the `touchstart` event has already been dispatched and the call has no effect. Apply `-webkit-touch-callout: none; user-select: none;` in CSS to the trigger elements instead.
   - The `touchstart` listener can stay `{ passive: true }`, which keeps page scrolling smooth.

2. **`touchmove`:**
   - On mobile, users scroll pages by dragging their fingers. If a user starts dragging, they are scrolling, not holding.
   - Track finger drift by comparing the active touch coordinates with the original touchstart position.
   - If the finger drifts more than **8px to 10px** along either the X or Y axis, **cancel the setTimeout timer** immediately to let the background page scroll normally.

3. **`touchend` / `touchcancel`:**
   - If the user releases their finger *before* the 500ms timer completes, cancel the timer. This represents a standard tap or click action rather than a long-press.
   - Always call cleanups to release touch coords.

### Avoiding "Double Triggers" on Hybrid Devices
Devices and browsers can deliver both a native `contextmenu` event (Android long-press, touch-enabled laptops) and your long-press timer for the same gesture. Ensure the menu does not open twice:
- In the open function, return early if the menu is already open for the same target (for a popover, check `menu.matches(':popover-open')`).
- Clear the long-press timer on `touchend`, `touchcancel`, and when the finger drifts, so a normal tap never opens the menu.

---

## High Contrast / Forced Colors Styling Heuristics

Users with low vision often utilize OS-level Forced Contrast modes (e.g., Windows High Contrast Mode) which strip out custom styling sheets and force elements into system-defined palettes.

1. **Visible Borders:**
   Forced colors mode removes CSS box-shadows. This means a floating context menu with no border will blend completely into the background page, making its borders invisible.
   - *Fix:* Always supply a standard border (`1px solid var(--border-color)`) on the menu element, or utilize the `@media (forced-colors: active)` query to explicitly define a high-contrast border:
     ```css
     @media (forced-colors: active) {
       .context-menu {
         border: 2px solid ButtonText;
       }
     }
     ```

2. **Focus Indicators:**
   Avoid utilizing background color *alone* to indicate focus.
   - *Fix:* Ensure the active item has a clear outline, and in forced-colors mode use the system color pair `Highlight` (background) and `HighlightText` (text), plus an outline in `CanvasText`.
