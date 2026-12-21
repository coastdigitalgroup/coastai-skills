---
name: accessible-bottom-sheet-implementation
description:
  Implement and audit highly responsive mobile bottom sheets with smooth touch gestures (pan/swipe), pointer capture, spring physics, proper ARIA roles, focus trapping, and background scroll locking.
---

# Accessible Bottom Sheet Implementation

## Purpose

The Accessible Bottom Sheet Implementation skill provides a robust technical framework and protocol for building and auditing mobile-first sliding panels (bottom sheets). Because standard dialog modals are often cumbersome on small screens, bottom sheets are widely used on mobile webs to present contextual content, forms, actions, or filters.

However, implementing a high-fidelity bottom sheet is notoriously difficult. Developers frequently fail to handle touch inertia, cause background scrolling leaks (especially on iOS Safari), introduce layout thrashing during dragging, or create keyboard trap/screen-reader black holes. This skill details the implementation of a gesture-dismissible, scroll-locked, and fully keyboard/screen-reader compliant bottom sheet.

---

## Use Cases

- **Mobile Filters & Sorts:** Slide-up panels on e-commerce Product Listing Pages (PLPs) to select filters.
- **Action Sheets:** Quick options triggered by a button (e.g., "Share", "Duplicate", "Delete", "Add to Playlist").
- **Product Detail Configurator:** Expanding a mobile buy-drawer to choose size, color, or quantity before adding to cart.
- **Contextual Input Forms:** Modal inputs like adding a comment, rating a product, or selecting a shipping address without leaving the primary viewport context.

---

## When NOT to Use

- **Desktop-Only Interfaces:** Bottom sheets are optimized for mobile touch targets. On desktop screens, displaying a wide bar sliding up from the bottom is visually awkward. Use a standard centered modal (see `accessible-modal-dialog`) or a localized popover instead.
- **Navigation Menus:** For primary header menus, use dedicated responsive mobile navigation structures (see `responsive-navigation-implementation`).
- **Heavy Document Editing:** Complex workflows with massive data inputs (like editing a rich-text document or managing full spreadsheets) should occur on dedicated pages, not inside a mobile drawer.
- For the bottom sheet's visual design: snap heights, handles, and layering, use `bottom-sheet-design-system`.

---

## Inputs

1. **Trigger Element:** The button or element that opens the bottom sheet.
2. **Sheet Content:** The interactive HTML markup inside the sheet, which may include form fields, scrollable text lists, or action buttons.
3. **Gesture Physics Configuration:** Drag thresholds for dismissal (default: swipe down past 30% of the panel height or release faster than 0.5px/ms).
4. **Desktop Presentation Strategy:** Whether to transform the sheet into a centered modal, a slide-out sidebar, or keep it as a narrow bottom sheet on wider screens.

---

## Outputs

1. **Semantic HTML Structure:** A native `<dialog>` opened with `showModal()`, labelled with `aria-labelledby` and `aria-describedby`.
2. **Compositor-Friendly CSS:** Transitions limited to `transform` and `opacity`, entry/exit animation via `@starting-style` and `allow-discrete`, and `touch-action: none` on the drag handle.
3. **Vanilla JS Pointer Controller:** A JavaScript class or module implementing Pointer Events (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) to support touch, mouse, and stylus input with pointer capture.
4. **Accessible Focus and Scroll Management:** Native modal focus containment and Escape handling, focus restoration to the trigger, and background scroll locking.

---

## Workflow

### 1. Structure the HTML Semantically

A bottom sheet is a modal dialog positioned at the bottom edge. Build it on the native `<dialog>` element opened with `showModal()`, which supplies the top layer, `::backdrop`, an inert background, and Escape handling (see `accessible-modal-dialog`). Use a custom `role="dialog"` container only if the support matrix forces it, and then reproduce all of those behaviors by hand.

```html
<button type="button" id="open-sheet-btn" aria-haspopup="dialog">
  Filter Products
</button>

<dialog id="bottom-sheet"
        class="sheet-panel"
        aria-labelledby="sheet-title"
        aria-describedby="sheet-desc">

  <!-- Drag handle: pointer-only affordance, hidden from assistive tech -->
  <div class="sheet-drag-handle" aria-hidden="true">
    <span class="sheet-drag-bar"></span>
  </div>

  <header class="sheet-header">
    <h2 id="sheet-title" class="sheet-title">Filter Options</h2>
    <p id="sheet-desc" class="sr-only">Use the controls below to filter the product listings.</p>
    <!-- The visible close button is the keyboard and screen reader equivalent of swipe-to-dismiss -->
    <form method="dialog">
      <button class="sheet-close-btn" aria-label="Close filters">&times;</button>
    </form>
  </header>

  <div class="sheet-content">
    <!-- Form elements, scrollable list, etc. -->
  </div>
</dialog>
```

Never put `aria-hidden="true"` on an element that contains the sheet; it hides the dialog itself from screen readers.

---

### 2. Design the Style System (CSS)

The sheet must slide in smoothly from the bottom, sit absolute at the base, and remain visually stable under dynamic viewport resizing (like the iOS Safari address bar collapsing/expanding).

- **Positioning:** Pin the sheet to the bottom using `position: fixed`. Use CSS Custom Properties (`--sheet-translate-y`) for gesture-driven sliding.
- **Hardware Acceleration:** Ensure CSS transitions operate solely on `transform` and `opacity` to avoid triggering layout/reflow rendering stages.
- **Touch-Action Optimization:** Disable default browser pan-scrolling gestures on the drag handle using `touch-action: none` to prevent conflicts with custom JavaScript dragging handlers.

```css
.sheet-panel {
  /* Reset the UA dialog centering and pin to the bottom edge */
  margin: auto 0 0;
  inline-size: 100%;
  max-inline-size: 100%;
  max-block-size: 90dvh;
  min-block-size: 200px;
  padding: 0;
  border: 0;
  background-color: #ffffff;
  border-start-start-radius: 16px;
  border-start-end-radius: 16px;
  transform: translateY(var(--sheet-translate-y, 0px));
  flex-direction: column;
}

.sheet-panel[open] {
  display: flex;
}

.sheet-panel::backdrop {
  background-color: rgb(0 0 0 / 0.5);
}

@media (prefers-reduced-motion: no-preference) {
  .sheet-panel {
    transition:
      transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1),
      overlay 0.3s allow-discrete,
      display 0.3s allow-discrete;
  }

  /* Entry animation: start off-screen when the dialog opens */
  @starting-style {
    .sheet-panel[open] {
      transform: translateY(100%);
    }
  }

  /* Exit animation: slide down before leaving the top layer */
  .sheet-panel:not([open]) {
    transform: translateY(100%);
  }
}

/* While dragging, JS adds .is-dragging so the panel tracks the finger 1:1 */
.sheet-panel.is-dragging {
  transition: none;
}

/* Drag Handle Styling */
.sheet-drag-handle {
  width: 100%;
  height: 24px;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: grab;
  /* Crucial: Prevent browser swipe-to-scroll conflicts */
  touch-action: none;
}

.sheet-drag-bar {
  width: 40px;
  height: 4px;
  background-color: #cbd5e1;
  border-radius: 2px;
}

/* Scrollable Container */
.sheet-content {
  flex-grow: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 16px;
}
```

---

### 3. Implement Pointer Gestures for Drag-to-Dismiss

To make the sheet feel natural and responsive, track touch, mouse, and stylus interactions via **Pointer Events**. Pointer events unify these inputs into a single interface.

#### Dynamic Drag Mechanics:
- Listen to `pointerdown` on the drag handle or header. Record the initial Y pointer position.
- Call `element.setPointerCapture(pointerId)` on the drag handle so touch movements are captured even if the user slides their finger slightly outside the handle.
- Listen to `pointermove`. Calculate the vertical difference (`deltaY = currentY - startY`).
- If `deltaY > 0` (dragging downwards), add `.is-dragging` to the panel (disabling the transition) and set `--sheet-translate-y` to `${deltaY}px` inside a `requestAnimationFrame` callback. Ignore upward drags or apply heavy resistance.
- Listen to `pointerup` and `pointercancel`. Release pointer capture and remove `.is-dragging`. Dismiss if `deltaY` exceeds 30% of the panel height or the release velocity exceeds 0.5px/ms; call `dialog.close()` so the exit transition runs. Otherwise reset `--sheet-translate-y` to `0px` so the panel springs back with the CSS easing.

---

### 4. Manage Accessible Focus

With `showModal()`, the browser handles the modal mechanics:
- **Transfer Focus:** `showModal()` focuses the element with `autofocus`, otherwise the first focusable element. Put `autofocus` on the first form control or on the close button.
- **Contain Focus:** The rest of the document becomes inert, so `Tab` cannot reach background content. No manual Tab-wrapping script is needed.
- **Escape:** The dialog fires `cancel` and closes. Only call `event.preventDefault()` on `cancel` when the sheet holds unsaved input, and then ask for confirmation.
- **Restore Focus:** Browsers return focus to the previously focused element on close. In the `close` handler, focus the trigger explicitly if `document.activeElement` is `document.body` (the trigger was removed or re-rendered).
- **Backdrop Tap:** Use `closedby="any"` where supported; otherwise close when a click's `event.target` is the `<dialog>` itself.

---

### 5. Control Body Scrolling and iOS Overlays

`showModal()` does not stop the page behind from scrolling. When a bottom sheet is active, users scrolling the sheet itself must not leak scrolls to the background page.
- Add `html:has(dialog.sheet-panel[open]) { overflow: hidden; scrollbar-gutter: stable; }`.
- If testing on iOS Safari still shows background movement, use the `position: fixed` body lock approach (see `body-scroll-lock-implementation`).
- Style the scrollable content inside the sheet with `overscroll-behavior: contain` to prevent the scroll boundary from chaining up to the parent page.

---

## Decision Rules

### Responsive Presentation Rules (Mobile vs. Desktop)

| Viewport Width | Visual Design Choice | Transition Behavior | Accessibility Consideration |
| :--- | :--- | :--- | :--- |
| **Mobile (< 768px)** | **Bottom Sheet Drawer** sliding from base. | Transform: `translateY()` | Trapped focus, swipe-to-dismiss active, large tap targets (44px+). |
| **Tablet (768px - 1024px)** | **Centered Modal Dialog** or **Sidebar Drawer**. | Transform: `translateY()` or `translateX()` | Convert drag-dismiss handle into a clean visible button; disable vertical panning. |
| **Desktop (> 1024px)** | **Centered Modal** or **Sidebar Drawer** or **Dropdown Popover**. | Transform: `scale()` or `opacity` fade | Standard focus trapping, click backdrop to close, remove drag bar entirely. |

---

## Constraints

- **Dynamic Visual Viewport:** Mobile keyboards (virtual keyboards) resize the viewport when inputting text inside a bottom sheet. Always size the panel using `max-height: 90dvh` (Dynamic Viewport Height) or listen to `window.visualViewport` changes to prevent input fields from being hidden behind the keyboard.
- **Touch Targets:** Give the drag handle padding so its interactive height is at least **44px**. Because dragging is a path-based gesture, WCAG 2.2 SC 2.5.7 (Dragging Movements) also requires a single-pointer alternative: the visible close button.
- **Pointer Events Fallbacks:** Use modern Pointer Events (`pointerdown`, `pointermove`, etc.) rather than split mouse/touch listener trees. Ensure the CSS property `-webkit-tap-highlight-color: transparent` is declared to prevent blue click flashes on iOS Safari during drags.
- **Performance:** Avoid tracking and changing layout properties (`height`, `top`, `bottom`, `margin-top`) inside drag loops. Always animate using GPU-accelerated CSS `transform: translateY()` properties.

---

## Non-Goals

- Creating a complete UI styling framework (e.g., custom form inputs or checkbox styles inside the sheet).
- Handling server-side data submissions, state validation, or loading states.
- Re-architecting state engines inside SPAs (React, Vue, Svelte) — the principles apply to vanilla DOM but easily port to any framework lifecycle.

---

## Common Failure Patterns

- **The iOS Scroll Leak:** Standard `overflow: hidden` is placed on the body, but iOS touch drags on the sheet backdrop still scroll the background website behind it.
- **Layout Thrashing inside Drag Loop:** Modifying the `.style.height` of the drawer dynamically in the `pointermove` handler. This forces the browser to recalculate layouts 60 times a second, creating massive visual lag/jank. Always use `transform: translateY()`.
- **Keyboard Trap / Screen Reader Isolation:** Building the sheet from a `div` or opening a `<dialog>` with `show()` instead of `showModal()`, allowing keyboard-only users to "tab through" background links underneath the active sheet.
- **Hidden Dialog:** Leaving `aria-hidden="true"` on an overlay wrapper that contains the sheet, so screen readers hear nothing when it opens.
- **Virtual Keyboard Collision:** When clicking an input inside a bottom sheet, the mobile keyboard pops up and covers the input field completely because the sheet was sized using static `vh` instead of dynamic `dvh` or lacks a dynamic Visual Viewport height handler.
- **Missing Pointer Capture:** Forgetting to run `setPointerCapture` on the drag element. If a touch swipe is fast or deviates horizontally, the browser loses track of the pointer and the sheet gets "stuck" mid-drag.
- **Double Scroll Contention:** Having the drag handle inside the scrollable content container, causing the browser to fight between dragging the sheet down and scrolling the container's contents.

---

## Validation Criteria

- [ ] **Pointer Drag Test:** On a mobile touch screen (or Chrome Device Emulator), press and drag the drag handle down. Confirm the sheet tracks your finger in real time with absolute fluid responsiveness.
- [ ] **Dismissal Threshold Check:** Drag the sheet down past 30% height and release. Confirm that it closes completely and fires any registered closing callbacks. Drag it down only 10% and release. Confirm that it springs back to full height gracefully.
- [ ] **Keyboard Interaction & Focus Trap Test:** Tab to the trigger and hit `Space`/`Enter` to open.
  - Verify that focus moves immediately inside the sheet (e.g., to the close button or first input).
  - Press `Tab` repeatedly. Confirm that focus never leaves the sheet boundaries.
  - Press `Escape`. Confirm that the sheet closes immediately and focus is restored precisely to the original trigger button.
- [ ] **Screen Reader Walkthrough:** Turn on a screen reader (e.g., VoiceOver, TalkBack). Ensure that background elements cannot be reached in browse mode (the `showModal()` inert background) and that the sheet container announces itself as a "Dialog" or "Modal window".
- [ ] **iOS Safari Scroll Test:** Open the sheet on an actual iOS device. Swipe the backdrop or drag-handle. Verify that the underlying body text is completely stationary and does not bounce at scroll limits.
- [ ] **Virtual Keyboard Audit:** Tap a text input inside the bottom sheet on mobile. Confirm that the sheet moves up or scales cleanly so the active input remains clearly visible above the virtual keyboard.
