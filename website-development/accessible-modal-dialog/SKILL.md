---
name: accessible-modal-dialog
description:
  Implement and debug accessible modal dialogs that manage focus, handle
  keyboard interactions, and communicate state to assistive technologies.
---

# Accessible Modal Dialog

## Purpose

The Accessible Modal Dialog skill ensures that UI overlays (modals) are usable by all users, including those relying on screen readers and keyboard-only navigation. It focuses on correct semantic structure, focus management, and expected keyboard behavior.

## Use Cases

- Implementing a new modal for user confirmation, login forms, or detailed information.
- Auditing and fixing accessibility issues in existing custom modal implementations.
- Transitioning from legacy `div`-based modals to the native `<dialog>` element.
- Implementing "alert" dialogs that require immediate user attention.

## When NOT to Use

- **Non-modal Overlays:** Do not use this skill for tooltips, dropdown menus, or "popovers" that do not interrupt the main workflow or require focus trapping.
- **Persistent Sidebars:** If the content is meant to be navigated alongside the main content, it is not a modal dialog.
- **Complex Page Navigation:** If the content is large enough to be its own page, consider routing instead of a modal.
- For trapping keyboard focus inside a container in code, use `focus-trap-implementation`.
- For the visual design of overlays, modals, and drawers, use `overlay-and-dialog-system`.

## Inputs

1. **Modal Content:** The HTML structure of the content to be displayed.
2. **Trigger Element:** The button or action that opens the modal.
3. **Implementation Type:** Choice between native `<dialog>` or custom ARIA-based implementation.
4. **Context:** Is it a standard dialog or an `alertdialog` (requires immediate attention)?

## Outputs

1. **Semantic HTML:** A structure using `<dialog>` or appropriate `role="dialog"` attributes.
2. **Focus Management Logic:** Scripts to trap focus within the modal and restore it upon closing.
3. **Keyboard Handlers:** Logic for `Escape` key and tab order management.
4. **Accessibility Metadata:** Proper labeling (`aria-labelledby`, `aria-describedby`).

## Workflow

### 1. Choose Implementation Method

- **Default:** Use the native `<dialog>` element opened with `showModal()`. It has shipped in every major browser since 2022 and, with `showModal()`, provides the top layer, a `::backdrop`, an inert background, and Escape handling for free.
- **Custom `role="dialog"`:** Build one only when the support matrix includes browsers without `<dialog>` or a framework constraint forces it. A custom dialog must reproduce every behaviour below by hand (see `focus-trap-implementation` and `inert-attribute-management`).

### 2. Establish Semantic Structure

```html
<button type="button" id="delete-trigger">Delete project</button>

<dialog id="delete-dialog" aria-labelledby="delete-title" aria-describedby="delete-desc">
  <h2 id="delete-title">Delete "Website redesign"?</h2>
  <p id="delete-desc">This removes 42 files. You can't undo this.</p>
  <form method="dialog">
    <button value="cancel" autofocus>Cancel</button>
    <button value="confirm">Delete project</button>
  </form>
</dialog>
```

- Label the dialog with `aria-labelledby` pointing at its visible heading; add `aria-describedby` only for a short message, never for a long form.
- Use `<form method="dialog">` for the action buttons: submitting closes the dialog and sets `dialog.returnValue` to the pressed button's `value`, with no click handlers needed.
- Always provide a visible close or cancel control; Escape alone is not discoverable.
- For a custom implementation, add `role="dialog"` (or `alertdialog`), `aria-modal="true"`, and `tabindex="-1"` on the container.

### 3. Open and Set Initial Focus

```js
const trigger = document.getElementById('delete-trigger');
const dialog = document.getElementById('delete-dialog');

trigger.addEventListener('click', () => dialog.showModal());

dialog.addEventListener('close', () => {
  if (dialog.returnValue === 'confirm') deleteProject();
  // Browsers restore focus to the previously focused element on close.
  // If that element was removed or re-rendered, focus falls to <body>; restore explicitly.
  if (!document.activeElement || document.activeElement === document.body) {
    document.getElementById('delete-trigger')?.focus();
  }
});
```

- `showModal()` moves focus to the element with `autofocus`, or else the first focusable element. Place `autofocus` deliberately (see Decision Rules) rather than relying on DOM order.
- For long content whose first focusable element is far down, put `tabindex="-1"` and `autofocus` on the heading so reading starts at the top.
- Never call `show()` for a modal: it opens a non-modal dialog with no inert background and no Escape handling.

### 4. Handle Dismissal

- **Escape:** Native dialogs fire `cancel`, then close. Listen for `cancel` and call `event.preventDefault()` only when closing would lose unsaved work, then ask for confirmation instead.
- **Backdrop click:** Use `closedby="any"` where supported. Otherwise close when a click's `event.target` is the `<dialog>` element itself, which happens only on the backdrop when the dialog's content fills it with an inner wrapper. Do not enable backdrop dismissal for dialogs that hold unsaved input.
- **Background inertness:** `showModal()` already makes the rest of the document inert. Do not add `aria-hidden` to an ancestor of the dialog; it hides the dialog too.

### 5. Lock Background Scroll and Style

- `showModal()` does not stop the page behind from scrolling. Add `html:has(dialog[open]) { overflow: hidden; scrollbar-gutter: stable; }` or follow `body-scroll-lock-implementation` for iOS edge cases.
- Style `::backdrop` with a semi-opaque scrim; keep the dialog's focus indicators at full contrast (see `focus-visible-styling-system`).
- Animate open and close with `@starting-style`, `transition-behavior: allow-discrete`, and the `overlay` property so the close animation runs before the dialog leaves the top layer (see `discrete-property-transitions-implementation`). Disable motion under `prefers-reduced-motion`.

## Decision Rules

- **Alert vs. Dialog:** Use `role="alertdialog"` only when the user *must* respond before continuing (e.g., "Discard changes?"). Use `role="dialog"` for standard informational or functional overlays.
- **Initial Focus:** If the modal contains a form, focus the first input. If it's a confirmation of a destructive action, focus the least destructive button ("Cancel") to prevent accidental submission. If the content is long, focus the heading.
- **Native vs. Custom:** Use native `<dialog>` with `showModal()` unless the support matrix includes browsers released before 2022. Custom dialogs carry permanent maintenance cost for focus, inertness, and stacking.
- **Modal vs. Non-Modal:** If users must be able to keep working in the page while the overlay is open, it is not a modal: use the Popover API (`popover-api-implementation`) or a non-modal `show()` dialog instead.
- **Escape Interception:** Only prevent Escape from closing when there is unsaved input, and then always ask rather than silently ignore the key.

## Constraints

- **Single Active Modal:** Avoid "nesting" or stacking multiple modals. If a new modal must open, close the previous one or ensure the hierarchy is managed strictly.
- **Keyboard Only:** The entire modal experience must be functional without a mouse.
- **Contrast:** Ensure the backdrop contrast is sufficient to make the modal stand out.

## Non-Goals

- Styling the specific look and feel (beyond accessibility requirements).
- Handling complex state management (Redux/Zustand) for the modal's open/close state.
- Implementing non-modal "drawers" that don't trap focus.

## Common Failure Patterns

- **Focus Leak:** Tabbing out of the modal into the background page content.
- **Focus Loss:** Closing the modal and the focus disappearing (dropping to the `body` instead of the trigger).
- **Missing Labels:** Screen reader users hearing "Dialog" without knowing what the dialog is for.
- **No Escape:** Forgetting to close the modal when the `Escape` key is pressed.
- **Inertia Issues:** Background content remaining scrollable or clickable while the modal is open.
- **Hidden Dialog:** Setting `aria-hidden="true"` on a wrapper that also contains the dialog, so screen readers hear nothing at all.
- **Wrong Open Method:** Calling `show()` or toggling the `open` attribute directly, which produces a non-modal dialog without an inert background or Escape handling.

## Validation Criteria

- [ ] **Screen Reader Test:** Verify the title and description are announced when the modal opens.
- [ ] **Keyboard Containment Test:** Press `Tab` and `Shift + Tab` repeatedly; focus must never reach background page content. (Native dialogs may let focus move to the browser's own controls; that is expected, not a leak.)
- [ ] **Escape Key Test:** Verify the modal closes when `Esc` is pressed, or asks for confirmation when it holds unsaved input.
- [ ] **Focus Restoration Test:** Verify focus returns to the opening button after closure, including when the trigger re-renders.
- [ ] **Background Inertness Test:** With a screen reader's browse mode and with a mouse, verify background content cannot be reached or clicked while the modal is open.
- [ ] **Scroll Lock Test:** Scroll inside and outside the dialog on desktop and iOS; the page behind must not move.
- [ ] **Native Check:** If using `<dialog>`, confirm it is invoked with `showModal()` and not just `show()`.
