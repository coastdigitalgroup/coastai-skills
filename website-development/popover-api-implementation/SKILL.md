---
name: popover-api-implementation
description:
  Implement and debug non-modal overlays like menus, dropdowns, and tooltips
  using the native HTML Popover API for automatic top-layer management and
  light-dismiss behavior.
---

# Popover API Implementation

## Purpose

The Popover API Implementation skill provides a technical protocol for building
non-modal overlays using native browser capabilities. It eliminates the need for
complex `z-index` management, manual "click-outside" logic, and focus trapping
for non-modal elements by leveraging the browser's built-in "top layer" and
"light dismiss" behaviors.

## Use Cases

- Implementing action menus, dropdowns, and nested submenus.
- Creating "megamenus" that appear on hover or click.
- Building rich-content tooltips and "tours" that don't block the main page.
- Implementing non-modal notifications or status indicators.
- Transitioning from legacy `z-index` hacks to a native stacking model.

## When NOT to Use

- **Modal Dialogs:** If the user *must* interact with the overlay before
  continuing (e.g., a confirmation dialog), use the `<dialog>` element with
  `showModal()` instead. Popovers are non-modal by default.
- **Persistent Sidebars:** If the content is meant to be always visible or part
  of the standard document flow, do not use the Popover API.
- **Legacy Browser Support:** If you must support browsers older than mid-2023
  (e.g., Safari < 17, Chrome < 114) without a polyfill.
- For tooltip trigger, `aria-describedby`, hover and focus timing, and Escape code, use `accessible-tooltip-implementation`.
- For positioning a floating element against its trigger with CSS anchor positioning, use `css-anchor-positioning-implementation`.

## Inputs

1. **Popover Content:** The HTML element to be displayed as an overlay.
2. **Invoker Element:** The button or control that triggers the popover.
3. **Dismissal Logic:** Whether the popover should close when clicking outside
   (auto) or only via specific actions (manual).
4. **Positioning Strategy:** CSS Anchoring, absolute positioning, or dynamic JS
   positioning.

## Outputs

1. **Semantic HTML:** Elements using the `popover` attribute and `popovertarget`.
2. **Top-Layer Styling:** CSS targeting the `:popover-open` pseudo-class and
   `::backdrop`.
3. **Accessibility Metadata:** Programmatic links between the invoker and the
   popover (handled natively but verifiable).
4. **Interaction Logic:** JS listeners for transition events (`beforetoggle`,
   `toggle`) if complex state management is needed.

## Workflow

### 1. Define the Popover Element

Add the `popover` attribute to the element you want to use as an overlay.
Assign it a unique `id`.

```html
<div id="my-popover" popover>
  <p>Popover content goes here.</p>
</div>
```

### 2. Connect the Invoker

Add the `popovertarget` attribute to a `<button>` or `<input type="button">`,
pointing to the popover's `id`.

```html
<button popovertarget="my-popover">Open Popover</button>
```

### 3. Configure Dismissal Behavior

- **Auto (Default):** Use `popover="auto"` for "light-dismiss" behavior (closes
  on `Esc` or clicking outside).
- **Manual:** Use `popover="manual"` if you need full control over closing (e.g.,
  it stays open until a specific close button is clicked).

### 4. Style for the Top Layer

Use the `:popover-open` pseudo-class to style the popover when active. Note that
the element is promoted to the **top layer**, meaning it sits above all other
content regardless of parent `z-index` or `overflow`.

```css
[popover]:popover-open {
  border: 1px solid #ccc;
  padding: 1rem;
}
```

Non-modal popovers normally have no visible backdrop; leave `::backdrop`
transparent unless the design intentionally dims the page (and if it does,
reconsider whether a modal `<dialog>` is the right element).

### 5. Handle Positioning

- **Basic:** The UA stylesheet gives an open popover `position: fixed` with
  `inset: 0; margin: auto` (centered in the viewport), so `position: absolute`
  relative to the trigger does not work. Set `inset: auto` and position it
  with `top`/`left` from the trigger's `getBoundingClientRect()`.
- **Advanced:** Use **CSS Anchor Positioning** to pin the popover to the
  trigger button without JavaScript (`anchor-name` on the trigger,
  `position-anchor` and `position-area` on the popover, `position-try-fallbacks`
  for edge-flipping). It shipped in Chrome 125, Safari 26, and Firefox 147,
  becoming Baseline in early 2026; confirm your support matrix.
- **Fallback:** Use a JS library (like Floating UI) to calculate positions if
  Anchor Positioning is not yet supported in the target browsers.

### 6. Manage Transitions

Animate entry and exit in CSS. `@starting-style` defines the "from" state
on open, and transitioning `display` and `overlay` with
`transition-behavior: allow-discrete` keeps the popover in the top layer
until the exit transition finishes:

```css
[popover] {
  opacity: 0;
  transform: translateY(-4px);
  transition: opacity 150ms, transform 150ms, display 150ms allow-discrete,
    overlay 150ms allow-discrete;
}
[popover]:popover-open {
  opacity: 1;
  transform: none;
}
@starting-style {
  [popover]:popover-open {
    opacity: 0;
    transform: translateY(-4px);
  }
}
@media (prefers-reduced-motion: reduce) {
  [popover] { transition: none; }
}
```

Use the `beforetoggle` event (`event.newState === 'open'`) for state work
such as fetching content or updating the trigger's label, not for animation.

## Decision Rules

- **Popover vs. Dialog:** Use **Popover** for transient, non-blocking UI
  (menus, tooltips). Use **Dialog** (`showModal`) for blocking UI that traps
  focus and requires a response.
- **Auto vs. Manual:** Use `auto` for 90% of cases. Use `manual` only for persistent
  UI like a multi-step tutorial where clicking the background should not close the
  step.
- **CSS vs. JS Invocation:** Prefer `popovertarget` for simple toggling. Use
  `.showPopover()` and `.hidePopover()` in JS only when the trigger logic is
  complex (e.g., conditional opening).

## Constraints

- **Single "Auto" Popover:** Opening a new `popover="auto"` will automatically
  close other active `auto` popovers (unless they are nested).
- **No Focus Trap:** Unlike `showModal()`, the Popover API does not trap focus
  within the element. This is intentional for non-modal UI.
- **Top Layer Isolation:** Styles from the main document apply, but the element
  is physically removed from the parent's layout constraints.

## Non-Goals

- Implementing full modal dialog behavior (use the `<dialog>` skill).
- Managing global state (Redux/Zustand) for multiple popovers.
- Building the Anchor Positioning API polyfill from scratch.

## Common Failure Patterns

- **Z-index Wars:** Attempting to use `z-index` to put things *over* a popover.
  Popovers live in the top layer; nothing in the standard document flow can be
  above them.
- **Accessibility Disconnect:** Using a `<div>` as a trigger instead of a
  `<button>`. `popovertarget` works best on buttons to ensure keyboard
  operability.
- **Broken Transitions:** Forgetting that `display: none` (the default state of
  a popover) cannot be animated directly without using `@starting-style` or
  transitioning `display` (modern browsers).
- **Missing Surface Style:** Leaving the popover without a border, shadow, or
  background that contrasts with the page, so it blends into the content
  behind it. Style the popover itself, not `::backdrop`.

## Validation Criteria

- [ ] **Top Layer Check:** Inspect the element in DevTools; verify it appears in
      the `#top-layer` section.
- [ ] **Light Dismiss Test:** With `popover="auto"`, verify the popover closes
      when pressing `Esc` or clicking outside it, and that focus returns to
      the invoker when it was inside the popover.
- [ ] **Keyboard Invocation:** Tab to the trigger button and press `Enter` or
      `Space`. Verify the popover opens.
- [ ] **Accessibility Audit:** Use a screen reader to verify that the popover
      is announced as expanded/collapsed when the trigger is used.
- [ ] **Layout Isolation:** Verify that the popover is not clipped by a parent
      with `overflow: hidden`.
