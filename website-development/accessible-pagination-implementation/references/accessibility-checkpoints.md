# Pagination Accessibility Checkpoints

Follow these checkpoints to ensure your pagination implementation meets WCAG 2.2 AA.

## 1. Perceivable

- **[ ] Semantic Landmark (WCAG 1.3.1):** Use a `<nav>` element with an
  `aria-label` to identify the pagination block.
- **[ ] Information Relationship (WCAG 1.3.1):** Use a list (`<ul>`, `<li>`) to
  group page links so screen readers can announce "List, 5 items."
- **[ ] Contrast (WCAG 1.4.3):** Ensure all text and the "Current Page"
  indicator meet a minimum contrast ratio of 4.5:1.
- **[ ] Not Color Alone (WCAG 1.4.1):** Do not use color as the only way to
  identify the current page. Use bold text, icons, or borders.

## 2. Operable

- **[ ] Keyboard Access (WCAG 2.1.1):** All pagination items must be reachable
  via the `Tab` key and activatable via `Enter` or `Space`.
- **[ ] Focus Visibility (WCAG 2.4.7):** Ensure there is a highly visible focus
  ring on all links and buttons.
- **[ ] Touch Targets (WCAG 2.5.8, AA):** All interactive items must be at
  least 24x24 CSS px; target 44x44px (SC 2.5.5, AAA) on touch layouts.
- **[ ] Meaningful Labels (WCAG 2.4.6):** Use `aria-label` on links to provide
  context (e.g., "Go to Page 4" instead of just "4").

## 3. Understandable

- **[ ] Current State (WCAG 4.1.2):** Apply `aria-current="page"` to the link or
  button for the current page.
- **[ ] Dynamic Feedback (WCAG 4.1.3):** If using AJAX and focus stays on the
  pagination control, use an `aria-live` region to announce the update (e.g.,
  "Page 2 loaded"). If focus moves to the results heading, do not also update a
  live region; the heading text ("Results, page 2 of 10") is the announcement.

## 4. Robust

- **[ ] Correct Controls:** Use `<a>` tags for navigation that changes the URL
  and `<button>` tags for actions that don't (AJAX updates).
- **[ ] Focus Management:** When content updates via AJAX, move focus to the
  results heading (or top of the content container) with `tabindex="-1"` to
  prevent "focus loss." Never move focus into an `aria-live` region.
- **[ ] URL State:** If page numbers are `<a href>` links updated client-side,
  call `history.pushState` so Back, refresh, and shared URLs keep the page.
