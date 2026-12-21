# Accessibility Checkpoints for File Uploads

## WCAG Compliance Checklist

### 1. Perceivable
- [ ] **Text Alternatives (1.1.1):** Ensure all non-text content (icons, thumbnails) has a text alternative or is marked as decorative (`alt=""`).
- [ ] **Contrast (1.4.3):** Check that text, labels, and borders of the drop zone have a contrast ratio of at least 4.5:1 (3:1 for large text and UI components).
- [ ] **Status Messages (4.1.3):** Use ARIA live regions to announce the results of uploads and deletions without moving focus.

### 2. Operable
- [ ] **Keyboard Accessible (2.1.1):** All functionality must be available via keyboard. Users must be able to trigger the file picker and manage the file list using `Tab`, `Enter`, and `Space`.
- [ ] **No Keyboard Trap (2.1.2):** Ensure focus doesn't get stuck inside the uploader or the file picker dialog.
- [ ] **Focus Visible (2.4.7):** Provide clear, high-contrast focus indicators for the drop zone, the hidden input (when focused), and all "Remove" buttons.
- [ ] **Dragging Movements (2.5.7, AA in WCAG 2.2):** Drag-and-drop is a convenience; it must not be the *only* way to upload files. A standard click/keyboard-activated file picker must be available.

### 3. Understandable
- [ ] **Labels or Instructions (3.3.2):** Provide clear labels for the input and instructions regarding file type and size limits. Use `aria-describedby` to link instructions to the input.
- [ ] **Error Suggestion (3.3.3):** If a file is rejected (e.g., wrong type), provide a specific reason in the announcement.

## ARIA Pattern: File Upload

| Attribute | Applied To | Purpose |
|-----------|------------|---------|
| `role="status"` | Status div | Turns the container into a live region for non-critical updates (implies `aria-live="polite"`). |
| `aria-live="polite"` | Status div | Ensures screen readers announce content changes when the user is idle. Use either this or `role="status"`. |
| `aria-atomic="true"`| Wrapper div | Forces the screen reader to read the entire message when part of it changes. |
| `aria-invalid` | Native Input | Indicates that the current selection contains errors. |
| `aria-describedby`| Native Input | Links the input to hints (limits) or the list of already selected files. |
| `aria-label` | Remove Button | Provides context for which file will be removed (e.g., "Remove photo.jpg"). |

## Implementation Tips

- **The Hidden Input Hack:** When hiding the native `<input type="file">` to style a custom trigger, keep it focusable: `opacity: 0` positioned over the trigger, or a visually clipped (`sr-only`-style) input with a `<label for>` trigger, showing focus via `:has(input:focus-visible)` or `input:focus-visible + label`. A `<label for>` is not keyboard-focusable on its own, so it only works while the input itself stays in the tab order. Alternatively hide the input and use a real `<button type="button">` that calls `input.showPicker()` (falling back to `input.click()`). Never hide a label-only trigger's input with `display: none` or `visibility: hidden`: keyboard users then have nothing to focus.
- **Focus Management:** If the user removes a file, consider where the focus should go. If it was the last item in a list, move focus back to the "Add File" trigger or the container.
- **Progressive Enhancement:** Ensure the native file input works if JavaScript fails to load. The drag-and-drop and local preview features should be treated as enhancements.
