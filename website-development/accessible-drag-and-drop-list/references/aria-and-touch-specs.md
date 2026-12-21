# Accessible Reordering Specifications & References

## W3C WAI-ARIA Authoring Practices (APG) Patterns

To comply with the Web Content Accessibility Guidelines (WCAG) 2.1 and 2.2, reordering systems must provide functional equivalency for all forms of keyboard navigation and screen readers.

### Keyboard Interface Specification

- **Focus Target:** Standard list items containing complex content must isolate their interactive reordering trigger to a single native `<button>` (the grab handle) carrying `aria-pressed` for the grabbed state. If the list is text-only with no focusable elements inside, the element itself can double as the focus target using `tabindex="0"`.
- **Space / Enter:**
  - Grabs the item and initiates reorder mode.
  - While in reorder mode, locks keyboard navigation so Arrow keys manipulate element position *instead* of standard focus flows.
  - Pressing Space or Enter a second time releases/drops the item.
- **Up / Down Arrow Keys:**
  - Moves the grabbed item up or down respectively inside a vertical list container.
  - For horizontal list structures, swap with **Left / Right Arrow Keys**.
  - Always keep the browser focus pinned directly onto the active moving node. Swapping elements via `container.insertBefore()` often strips browser focus; the controller must intercept this and call `element.focus()` dynamically.
- **Escape Key:**
  - Cancels the reordering layout in progress.
  - The DOM structure must revert instantly to its original order, cached when the item was grabbed.
  - Reverts the handle button state to `aria-pressed="false"`.

- **Tab / Blur:** Moving focus away drops the item at its current position and resets `aria-pressed="false"`, so no item is left grabbed.
- **Deprecated attributes:** Do not use `aria-grabbed` or `aria-dropeffect` (deprecated in ARIA 1.1, unreliably supported).

### Single-Pointer Alternative (WCAG 2.2 SC 2.5.7)
Dragging Movements (Level AA) requires a way to reorder with single taps or clicks, such as "Move up" / "Move down" buttons or a position menu on each item. Keyboard reordering alone does not satisfy it.

---

## Dynamic State Communication (ARIA-Live Announcements)

Assistive technologies cannot visually track elements moving on a 2D screen coordinate. We must use an explicit offscreen announcer region to broadcast structural changes.

### Semantic Configuration
```html
<div id="reorder-announcer" class="sr-only" aria-live="assertive" aria-atomic="true"></div>
```
- **`sr-only` class:** Clips the element to a 1px box so sighted users do not see it, while keeping it in the accessibility tree for screen readers.
- **`aria-live="assertive"`:** Instructs the screen reader to immediately interrupt any current announcements to relay the reorder state change. This is essential because spatial movement is immediate.
- **`aria-atomic="true"`:** Forces the screen reader to read the entire contents of the announcer div as a single unified announcement rather than reading partial text updates.

---

## PointerEvents and Mobile Touch Engineering

Using standard desktop-only drag events (`drag`, `dragover`, `drop`) does not provide adequate support on mobile Safari or Android Chrome. PointerEvents solve this by standardizing mouse, touch, and pen gestures.

### Scroll Interference Mitigation
When a user slides their finger vertically to drag an item, the mobile browser naturally tries to scroll the entire viewport. This breaks the drag lifecycle and causes glitchy rendering jumps.

1. **CSS `touch-action` Property:**
   Apply `touch-action: none` to drag handles or draggable lists to prevent viewport panning gestures while active dragging is occurring:
   ```css
   .dnd-handle {
     touch-action: none;
   }
   ```
2. **Pointer Capture:**
   Call `element.setPointerCapture(pointerId)` on the handle in `pointerdown` so all subsequent pointer events for that touch are delivered to it until `pointerup` / `pointercancel`. Use `document.elementFromPoint(clientX, clientY)` to find the sibling under the finger.

### Rendering Performance Heuristics
- **GPU Acceleration:** Always use CSS `transform: translateY(Ypx)` or CSS `transform: translate3d(Xpx, Ypx, 0)` for sliding dragging visuals. Using `top` or `margin-top` forces full visual reflows (Layout & Paint cycles), which causes framerate drops.
- **Reduced Motion Support:**
  ```css
  @media (prefers-reduced-motion: reduce) {
    .sortable-item {
      transition: none !important;
      transform: none !important;
    }
  }
  ```
