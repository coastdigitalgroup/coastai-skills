# Cumulative Layout Shift (CLS) References

## Browser Behavior & Layout Mechanics

- **Layout Instability API:** Browsers use this API to track layout shifts. A shift is only counted if the element's start position changes. Changes in size (if the top/left stays the same) usually don't trigger CLS for that element, but may shift elements *below* it.
- **500ms Grace Period:** Any shift that happens within 500ms of a "discrete user input" (like a click) is excluded from the CLS score. This allows for interactive menus and modals without penalty.
- **The "Pre-paint" Phase:** All major browsers (since roughly 2020-2021) map `width` and `height` attributes on `<img>` and `<video>` to a default `aspect-ratio`, so space is reserved before the image downloads. This is why these attributes are critical even if you use CSS for sizing.
- **Transforms Do Not Count:** Moving content with `transform` is not a layout shift; animating `top`, `margin`, or `height` of in-flow content is.

## Web Vitals Specification

- **Impact Fraction:** The measure of how much space an unstable element takes up in the viewport.
- **Distance Fraction:** The measure of how far the element moved relative to the viewport.
- **Shift Score Formula:** `Layout Shift Score = Impact Fraction * Distance Fraction`.
- **CLS:** The page's CLS is the largest **session window** of shift scores (shifts less than 1 second apart, capped at 5 seconds per window) over the page's whole lifetime, not only during load. Lighthouse measures only the load, so confirm with field data (CrUX or RUM) at the 75th percentile.

## High-Impact Mitigation Strategies

### 1. Aspect Ratio Inference
Since 2020, all major browsers support "automatic aspect ratio" calculation.
```html
<!-- Browser sees this and reserves a 1.5:1 space immediately -->
<img src="photo.jpg" width="600" height="400">
```

### 2. bfcache (Back/Forward Cache)
Layout shifts can occur when a user navigates back to a page. Ensuring your site is bfcache-eligible prevents the "re-execution" of scripts that might inject content late, thus avoiding shifts on return visits.

### 3. Font Metric Overrides
`size-adjust` is derived from the average glyph width of your custom font vs. a system fallback, and `ascent-override`, `descent-override`, and `line-gap-override` from the custom font's vertical metrics (divided by its units-per-em and by `size-adjust`). Choose `font-display` deliberately: `swap` shows text immediately but shifts layout when the font arrives (so pair it with matched metrics); `optional` avoids the late swap entirely and is the zero-shift choice for body text.
- **Tool Recommendation:** [Font-style-matcher](https://meowni.ca/font-style-matcher/) or [Capsize](https://seek-oss.github.io/capsize/) can help generate the exact CSS overrides needed.

## Performance vs. Stability
Note that CLS mitigation sometimes involves a trade-off with Largest Contentful Paint (LCP). For example, preloading many fonts might improve CLS (by ensuring they are ready) but could delay the image that constitutes your LCP. Always measure both.
