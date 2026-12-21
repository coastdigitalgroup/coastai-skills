# Bottom Sheet Implementation Audit Checklist

Use this checklist to audit any dynamic mobile bottom sheet or slide-up panel implementation to ensure complete accessibility compliance, high-fidelity gesture physics, visual stability, and responsive performance.

---

## 1. Accessibility & ARIA Semantics (WCAG AA Compliance)

- [ ] **Native Dialog:** Is the sheet a `<dialog>` opened with `showModal()` (not `show()` or a toggled `open` attribute)? If a custom container is unavoidable, does it carry `role="dialog"` and `aria-modal="true"`?
- [ ] **Accurate Labeling:** Does the sheet point to a visible heading element via `aria-labelledby="[heading-id]"`?
- [ ] **Clear Description:** If the purpose is descriptive, is there a subtext or screen-reader-only block linked via `aria-describedby="[desc-id]"`?
- [ ] **Inert Background:** Is background content unreachable while the sheet is open (automatic with `showModal()`; for a custom container, `inert` on the page siblings of the sheet)? Confirm no ancestor of the sheet carries `aria-hidden="true"`.
- [ ] **Trigger Semantics:** Is the trigger a real `<button>` with `aria-haspopup="dialog"`?

---

## 2. Keyboard Navigation & Focus Management

- [ ] **Initial Focus Transfer:** On open, does focus land inside the sheet (`showModal()` focuses the `autofocus` element, otherwise the first focusable element)? Is `autofocus` placed on the first form control or the close button?
- [ ] **Focus Containment:** Does `Tab` / `Shift+Tab` stay inside the sheet because the rest of the page is inert (automatic with `showModal()`; a custom container needs `inert` on the page siblings)? No manual Tab-wrapping script should be needed.
- [ ] **Escape Key Dismissal:** Does pressing `Escape` close the sheet from any focus target (native `cancel` event)? Is `cancel` only prevented when the sheet holds unsaved input, and then with a confirmation?
- [ ] **Post-Deactivation Focus Restoration:** Upon close, does focus return to the trigger button? If the trigger was removed or re-rendered, does the `close` handler focus it explicitly when `document.activeElement` is `document.body`?
- [ ] **Visible Close Button:** Is there a visible close button (the keyboard and single-pointer alternative to swipe-to-dismiss, WCAG 2.2 SC 2.5.7 Dragging Movements)?

---

## 3. Gestures & Touch Physics

- [ ] **Touch Action Suppression:** Does the CSS declare `touch-action: none` specifically on the drag handle and non-scrollable header blocks to prevent standard browser interactions (like mobile page refresh or swipe navigation)?
- [ ] **Pointer Events Unification:** Does the JavaScript track dragging using pointer events (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) instead of separate touch/mouse listener trees?
- [ ] **Pointer Capture Activation:** Does the dragging start handler invoke `setPointerCapture()` on the target element to maintain gesture tracking even if the user slides their finger off the handle?
- [ ] **Directional Filtering:** Is dragging confined strictly to the downward direction (`deltaY > 0`) for dismissals? If the user drags up, is there a heavy visual dampening resistance (e.g., 10-15% scale) to prevent pulling the sheet out of the viewport?
- [ ] **Inertia/Dismissal Snap Points:** Does releasing the drag past the threshold (default: >30% of the panel height, or a release velocity above 0.5px/ms) call `dialog.close()` and run the exit animation?
- [ ] **Cancel/Spring Restorations:** Does releasing the drag *below* the threshold trigger a graceful spring animation resetting the position back to `translateY(0%)`?

---

## 4. Scroll Control & Layout Stability

- [ ] **Background Scroll Lock:** When the sheet is active, is background scrolling locked (`showModal()` does not do this)? Use `html:has(dialog.sheet-panel[open]) { overflow: hidden; }`, and if testing on an actual iOS device still shows background movement, fall back to the `position: fixed` body lock.
- [ ] **Horizontal Layout Stability:** When the scroll lock class is toggled on desktop browsers, does it prevent layout shifts (horizontal content jumping) by declaring `scrollbar-gutter: stable` or matching the padding offset of the scrollbar width?
- [ ] **Inner Containment Scroll:** Does the main sheet body support inner content scrolling (`overflow-y: auto`) for long documents?
- [ ] **Overscroll Behavior:** Is `overscroll-behavior: contain` declared on the scrollable inner container to prevent the scroll boundary from chaining up to the parent page?
- [ ] **Drag/Scroll Isolation:** Is the drag handle separate from the scrollable text viewport to prevent scroll contention conflicts?

---

## 5. Viewport Adaptation & Performance

- [ ] **Dynamic Viewport Height:** Is the panel sized using modern CSS viewport units like `max-height: 90dvh` or `max-height: 90svh` to handle iOS Safari floating address bars?
- [ ] **Virtual Keyboard Interception:** When an input element inside the sheet is focused on mobile, does the sheet reposition itself or scale cleanly so the input stays visible above the virtual keyboard?
- [ ] **Compositor-Only Animation:** Does the dragging and sliding animation rely exclusively on GPU-accelerated CSS properties (`transform: translateY()` and `opacity`) rather than layout-triggering properties (`height`, `top`, `bottom`, `margin`)?
- [ ] **will-change Optimization:** Does the sliding container use `will-change: transform` to promote it to its own GPU layer during active transitions?
- [ ] **Responsive Refactoring (Tablet/Desktop):** Does the CSS include media queries that refactor the bottom sheet on wider viewports (e.g. tablet/desktop width > 768px) into a centered dialog or sidebar, disabling touch dragging?

---

## 6. Visual Fidelity & Environments

- [ ] **Interactive Targets Size:** Do the drag handle and close button meet at least **24x24px** (WCAG 2.2 SC 2.5.8 Target Size (Minimum), AA), and ideally **44x44px** (SC 2.5.5 Target Size (Enhanced), AAA)? The drag handle should be at least 44px tall.
- [ ] **Click Accent Suppression:** Is `-webkit-tap-highlight-color: transparent` declared on dragging targets to prevent ugly gray or blue flash artifacts on iOS?
- [ ] **High Contrast Theme Support:** Does the stylesheet utilize system colors (`ButtonText`, `SelectedText`) or border style fallbacks inside `@media (forced-colors: active)` blocks to keep states clear for low-vision users?
