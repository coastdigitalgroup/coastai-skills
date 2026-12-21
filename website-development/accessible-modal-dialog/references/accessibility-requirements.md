# Accessibility Requirements for Modals

To meet WCAG 2.2 AA, a modal dialog must satisfy several technical requirements. The native `<dialog>` element opened with `showModal()` provides most of them; a custom `role="dialog"` container must reproduce them by hand.

## ARIA Roles and Attributes

| Attribute | Required | Purpose |
| :--- | :--- | :--- |
| `role="dialog"` | Yes | Identifies the element as a dialog. (Implicit on native `<dialog>`) |
| `role="alertdialog"` | Selective | Use for urgent confirmation modals that interrupt the workflow. |
| `aria-labelledby` | Yes | Points to the ID of the title heading. Essential for screen reader context. |
| `aria-describedby` | Optional | Points to the ID of the descriptive text if the title isn't enough. |
| `aria-modal="true"` | Custom only | Tells assistive tech that content outside this element is inert. Not needed on a native `<dialog>` opened with `showModal()`, which is exposed as modal and makes the background inert. |

## Keyboard Interactions

| Key | Expected Action |
| :--- | :--- |
| `Tab` | Moves focus to the next focusable element inside the modal; never into the background page. With `showModal()` the background is inert and focus may pass to the browser's own controls (expected). A custom dialog must wrap focus to the start. |
| `Shift + Tab` | Moves focus to the previous focusable element inside the modal; never into the background page. A custom dialog must wrap focus to the end. |
| `Escape` | Closes the modal and returns focus to the trigger (native `cancel` event). Prevent it only when unsaved input would be lost, and then ask for confirmation. |
| `Enter` / `Space` | Activates the focused button inside the modal. |

## Focus Management Rules

1. **Trigger Preservation:** The element that opens the modal must remain in the DOM so focus can return to it.
2. **Initial Placement:** Focus should move to the most logical element: the first input for a form, the least destructive button ("Cancel") for a destructive confirmation, or the heading (`tabindex="-1"` plus `autofocus`) for long content.
3. **No Focus Leakage:** Users must not be able to "Tab out" of the modal into the navigation or footer of the background page.
4. **Restoration:** Once closed, the user should be exactly where they were before opening the modal.

## Visual Considerations

- **Backdrop Dimming:** A visual overlay helps low-vision users and users with cognitive disabilities focus on the active task.
- **Focus Indicators:** High-contrast focus rings are mandatory for elements within the modal.
- **Content Contrast:** All text inside the modal must meet minimum contrast ratios (4.5:1 for normal text).

## Helpful Resources
- [W3C WAI-ARIA Authoring Practices: Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
- [MDN Web Docs: The Dialog element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog)
