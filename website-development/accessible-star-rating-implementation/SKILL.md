---
name: accessible-star-rating-implementation
description:
  Implement and debug accessible star rating widgets using radio-group patterns,
  ensuring clear visual feedback, keyboard operability, and screen reader
  compatibility.
---

# Accessible Star Rating Implementation

## Purpose

The Accessible Star Rating Implementation skill provides a technical protocol for building and auditing star rating inputs. While visually simple, these widgets are often implemented as inaccessible "icon-only" clusters that fail to communicate state or value to assistive technology. This skill ensures star ratings are built using standard form elements (radio buttons) to provide a robust, accessible foundation.

## Use Cases

- Implementing a product review form where users provide a 1–5 star rating.
- Auditing existing "div-based" star ratings for keyboard and screen reader accessibility.
- Creating "rating-only" feedback widgets for content satisfaction.
- Building interactive summaries (e.g., "Filter by 4 stars and up").

## When NOT to Use

- **Read-Only Ratings:** If the rating is just for display (non-interactive), use a simple graphic with a descriptive `aria-label` rather than an input-based approach.
- **Binary Feedback:** For simple "Helpful/Not Helpful" or "Upvote/Downvote," use standard buttons or a single toggle.
- **Continuous Ranges:** For precise values (e.g., 4.72 out of 10), use a `<input type="range">` (slider) with appropriate labeling.
- For review collection and display tuned for conversion, use `customer-review-and-rating-optimization`.
- For the visual design of reviews and rating displays, use `review-and-rating-system`.

## Inputs

1. **Rating Scale:** The number of levels (usually 5).
2. **Value Representation:** Are half-stars allowed?
3. **Context:** Is it part of a larger form or a standalone interactive element?
4. **Visual Specs:** Symbols for empty, hovered, and selected states.

## Outputs

1. **Semantic HTML:** A fieldset containing a group of radio buttons with corresponding labels.
2. **Accessible Styling:** CSS using the `:has()` selector to manage "fill" states based on selection and hover while maintaining natural tab order.
3. **State Management:** Logic for handling value changes and providing immediate feedback.
4. **Validation Logic:** Ensuring a rating is selected if the field is required.

## Workflow

### 1. Establish the Radio-Group Structure

Use a `<fieldset>` with a `<legend>` to group the stars. Use five pairs of `<label>` and `<input type="radio">`. Placing the label *before* the input allows modern CSS `:has()` to fill the trail while maintaining natural keyboard navigation.

```html
<fieldset class="star-rating">
  <legend>Your Rating</legend>
  <div class="stars">
    <label for="star1">
      <svg aria-hidden="true" viewBox="0 0 24 24">...</svg>
      <span class="sr-only">1 Star</span>
    </label>
    <input type="radio" id="star1" name="rating" value="1" required>

    <label for="star2">...</label>
    <input type="radio" id="star2" name="rating" value="2">
    <!-- ... repeat for 3-5 ... -->
  </div>
</fieldset>
```

### 2. Implement the "Visual Fill" Logic (CSS)

Use the `:has()` selector to highlight all labels that precede the checked input.

```css
/* Fill labels that have a checked radio button later in the DOM (~ or +) */
.stars label:has(~ input:checked),
.stars label:has(+ input:checked) {
  fill: #b45309; /* High-contrast Amber */
}
```

### 3. Handle Hover States

Hovering should also use `:has()` to highlight stars in the same "fill up to" pattern.

```css
.stars label:hover,
.stars label:has(~ label:hover) {
  stroke: #d97706;
}
```

### 4. Provide Screen Reader Context

Ensure each radio button's label clearly describes the value (e.g., "3 stars"). Screen readers already announce the selected radio with its position ("3 stars, radio button, checked, 3 of 5"), so do not add an `aria-live` announcement on change; it double-speaks the selection.

### 5. Hide the Radios and Show Focus

Visually hide each radio with a clip pattern (`position: absolute; opacity: 0; width: 1px; height: 1px;` or a `.sr-only` utility), never `display: none`, which removes it from keyboard and screen reader access. Because the label precedes its input, draw the focus ring on the label with `:has()`:

```css
.stars label:has(+ input:focus-visible) {
  outline: 2px solid #1d4ed8;
  outline-offset: 2px;
}
```

### 6. Handle Keyboard Interactions

Standard radio button behavior handles `Tab` to reach the group and `ArrowKeys` to change selection. Ensure focus states are clearly visible on the labels.

## Decision Rules

- **Native Radio vs. Custom Button:** Always prefer radio buttons for input-based ratings. They provide built-in group semantics (`role="radiogroup"`) and keyboard navigation that buttons lack.
- **SVG vs. Unicode/Webfont:** Use inline SVGs for the star icons. They offer the most control over styling (fill, stroke) and don't rely on external font loading.
- **No-JS Fallback:** Ensure the core selection still works and is visually reflected via standard radio selection even if JavaScript is disabled.

## Constraints

- **Touch Targets:** Each star (label) must be at least 24x24 CSS px (WCAG 2.2 SC 2.5.8, AA); target 44x44px for reliable tapping on mobile devices.
- **Contrast:** Empty star outlines and filled stars must each meet 3:1 against the background (SC 1.4.11 Non-text Contrast), and filled vs. empty must differ by more than color alone (for example, outline-only vs. solid fill).
- **Natural Order:** Do not use `flex-direction: row-reverse` as it inverts keyboard arrow key behavior.

## Non-Goals

- Implementing the backend database for storing ratings.
- Handling complex average calculations for display.
- Creating highly decorative animations.

## Common Failure Patterns

- **Inverted Navigation:** Using `row-reverse` which makes Right Arrow go to the previous star.
- **Low Contrast:** Using light yellow (`#ffff00`) which is invisible to many users on white backgrounds.
- **Icon-Only Buttons:** Using `<button>` with no label, making it inaccessible to screen readers.
- **Broken Selectors:** Using selectors that only highlight the *last* clicked star instead of the trail.

## Validation Criteria

- [ ] **Keyboard Test:** Verify `Right Arrow` moves focus and selection to the next star (higher value).
- [ ] **Screen Reader Test:** Verify that each star is announced with its value and the total count (e.g., "3 of 5").
- [ ] **Contrast Check:** Verify that filled and empty star graphics each have at least 3:1 contrast against the background.
- [ ] **Focus Check:** Tab into the group and confirm a visible focus ring appears on the star whose radio is focused.
- [ ] **No-JS Test:** Verify the visual "trail" still works with pure CSS.
