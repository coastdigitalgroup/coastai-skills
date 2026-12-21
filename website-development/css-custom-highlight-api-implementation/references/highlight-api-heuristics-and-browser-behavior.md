# CSS Custom Highlight API Technical Reference

## 1. Specification Overview & Allowed CSS Properties

The W3C CSS Custom Highlight API Module Level 1 defines a mechanism for styling arbitrary DOM `Range` objects using custom named CSS pseudo-elements (`::highlight(<name>)`).

Because highlights are rendered directly during the browser's **Paint Phase**, the rendering engine restricts properties supported inside `::highlight()` pseudo-elements to styling properties that do not alter the layout geometry of surrounding text nodes.

### Permitted CSS Properties in `::highlight()`
- `color`
- `background-color`
- `text-decoration` (and sub-properties: `text-decoration-line`, `text-decoration-color`, `text-decoration-style`, `text-decoration-thickness`)
- `text-shadow`
- `stroke-color`, `fill-color` (for SVG text)
- `-webkit-text-fill-color`, `-webkit-text-stroke`
- `caret-color`

### Strictly Ignored Properties
Properties that alter element geometry or layout parameters are **silently ignored** by browser style engines when declared inside `::highlight()`:
- `font-size`, `font-family`, `font-weight`, `line-height`
- `margin`, `padding`, `border`
- `display`, `position`, `flex`, `grid`
- `width`, `height`, `transform`
- `opacity` (use alpha channel in `background-color` instead, e.g. `rgba()`)

---

## 2. Rendering Pipeline Mechanics & Performance Benchmarks

### Legacy DOM Node Wrapping vs. `CSS.highlights` Pipeline

```text
LEGACY DOM WRAPPING PIPELINE:
[ JS Input ] ──> [ Split Text Nodes ] ──> [ Insert <span> ] ──> [ Recalculate Style ] ──> [ Layout / Reflow ] ──> [ Paint ] ──> [ Composite ]
                 (Destructive DOM Mutation)                    (High CPU Cost: O(N) Layout Passes)

CSS CUSTOM HIGHLIGHT API PIPELINE:
[ JS Input ] ──> [ Create Range() ] ──> [ CSS.highlights.set() ] ──> [ Paint Phase ] ──> [ Composite ]
                 (Zero DOM Mutation)                                (Zero Layout / Reflow)
```

### Qualitative Comparison (measure your own content for real numbers)

| Aspect | Legacy `innerHTML` Replace | Legacy `Range.surroundContents()` | Native `CSS.highlights` |
| :--- | :--- | :--- | :--- |
| **Work per Update** | Re-parses and rebuilds the subtree | Splits text nodes and inserts one element per match | Creates `Range` objects only; repaint, no layout |
| **Style / Layout** | Recalculation and layout for the rebuilt subtree | Recalculation and layout for every inserted element | **None** (paint only) |
| **Contenteditable Caret** | Lost (nodes replaced) | Often shifted or lost | **Preserved** |
| **User Selection State** | Cleared | Often collapsed | **Preserved** |
| **DOM Footprint** | New nodes for the whole subtree | One wrapper element per match | **No new DOM nodes** |

---

## 3. Accessibility Heuristics (WCAG AA & Forced Colors)

### WCAG AA Color Contrast Requirements (SC 1.4.3)
When defining highlight background and text colors in `::highlight()`, ensure the contrast ratio between text `color` and `background-color` satisfies:
- **Minimum 4.5:1** for standard body text.
- **Minimum 3.0:1** for large text (18pt / 24px or bold 14pt / 18.66px).

```css
/* WCAG AA Compliant Search Highlight */
::highlight(search-primary) {
  background-color: #fef08a; /* Yellow-200 */
  color: #854d0e;            /* Yellow-800 -> about 5.9:1 Contrast Ratio */
  text-decoration: underline 2px #ca8a04;
}
```

### Windows High Contrast / WHCM (`forced-colors: active`)
In forced-colors mode, system-defined colors override custom web colors. You must supply appropriate system color keywords (`Highlight`, `HighlightText`, `Mark`, `MarkText`) inside `@media (forced-colors: active)`.

```css
@media (forced-colors: active) {
  ::highlight(search-match) {
    background-color: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }

  ::highlight(search-active) {
    background-color: Mark;
    color: MarkText;
    forced-color-adjust: none;
  }
}
```

### Screen Reader Live Region Strategy
Because `CSS.highlights` operates on the paint layer without altering the DOM accessibility tree, screen readers do NOT automatically announce highlight additions.

You MUST complement visual custom highlights with an `aria-live="polite"` status element:

```html
<div id="search-status" class="visually-hidden" aria-live="polite" aria-atomic="true">
  12 matches found for "accessibility"
</div>
```

---

## 4. Browser Support Matrix

| Browser Engine | Version Baseline | First Release Date |
| :--- | :--- | :--- |
| **Chromium (Chrome, Edge, Opera)** | **v105+** | September 2022 |
| **Apple Safari (WebKit)** | **v17.2+** | December 2023 |
| **Mozilla Firefox (Gecko)** | **around v140** (confirm current support data) | 2025 |
| **iOS Safari / iPadOS** | **v17.2+** | December 2023 |
| **Android Chrome** | **v105+** | September 2022 |

*Feature detection MUST be performed using `if ('highlights' in CSS)` before referencing `Highlight` or `CSS.highlights`.*

---

## 5. Range Lifetime & Invalidation Rules

1. **Text Node Re-parenting:** Moving a text node is a removal plus an insertion, so the boundary points of any live `Range` inside it are reset to the old parent (the range collapses). Recompute ranges after moving nodes.
2. **Text Content Modification:** Live `Range` objects adjust their offsets for character-level edits (`insertData()`, `deleteData()`, `replaceData()`, typing in `contenteditable`), but replacing a text node's whole value (`node.data = ...`, `textContent = ...`) collapses ranges inside it to the start. Re-rendered content always needs fresh ranges.
3. **Node Deletion / Removal:** If a text node referenced in a `Range` is removed from the document (`element.remove()`), the live range's boundary points move to the removed node's parent and the range collapses, so the highlight silently disappears. Remove stale ranges from their `Highlight` so they can be garbage collected.
4. **Best Practice:** Attach a `MutationObserver` or input event listener to recompute character offsets (`findTextRanges()`) whenever document content mutates.
