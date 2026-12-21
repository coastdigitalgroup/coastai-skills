---
name: web-font-optimization
description:
  Implement and debug optimized web font loading (WOFF2 subsetting, font-display,
  preload, and metric-matched fallbacks) to improve LCP, prevent font-swap layout
  shifts (CLS), and keep text visible while fonts load.
---

# Web Font Optimization

## Purpose

The Web Font Optimization skill ensures that custom typography is delivered
efficiently without compromising the user experience. It focuses on reducing
font file sizes, ensuring text remains visible during loading, and preventing
Cumulative Layout Shift (CLS) caused by font swaps.

## Use Cases

- Implementing self-hosted web fonts for privacy, performance, or offline
  capabilities.
- Fixing Cumulative Layout Shift (CLS) issues specifically related to font
  loading.
- Reducing the Largest Contentful Paint (LCP) by optimizing critical font
  assets.
- Migrating from third-party font services (e.g., Google Fonts) to self-hosted
  assets for better control.
- Auditing and debugging "invisible text" (FOIT) or "jumping text" (FOUT).

## When NOT to Use

- **System Font Stacks:** If the project uses only native system fonts (e.g.,
  `system-ui`, `Arial`, `sans-serif`), no optimization is needed.
- **Internal/Low-Traffic Tools:** Where performance and layout stability are not
  critical requirements.
- **Single-Page Proofs of Concept:** Where the overhead of optimization
  outweighs the benefits for a temporary project.

## Inputs

1. **Font Assets:** Raw font files (OTF, TTF) or existing web font formats.
2. **Design Specs:** Which weights (400, 700) and styles (normal, italic) are
   actually used.
3. **Target Audience:** Browser support requirements (determines format and
   feature needs).
4. **Performance Targets:** Specific goals for LCP and CLS.

## Outputs

1. **Optimized Assets:** Subsetted WOFF2 files.
2. **@font-face Declarations:** CSS with correct `font-display` and property
   mapping.
3. **Resource Hints:** `<link rel="preload">` or `<link rel="preconnect">` tags.
4. **Layout Shift Mitigation:** CSS using `size-adjust` and `ascent-override`
   for fallback fonts.

## Workflow

### 1. Audit and Inventory

- Identify every font file currently being loaded.
- Map which weights/styles are used in the CSS.
- Remove any fonts or weights that are not actively used.

### 2. Format and Subset

- **Convert to WOFF2:** Use WOFF2 as the primary format (highest compression,
  widely supported).
- **Subset:** Remove unused glyphs (e.g., keep only Latin characters if that is
  the project scope) to drastically reduce file size.
- **Variable Fonts:** If multiple weights are needed, consider a single Variable
  Font file instead of 5+ individual files.
- **Split by `unicode-range`:** For multilingual sites, ship one file per script
  (Latin, Latin Extended, Cyrillic, etc.) and declare each with `unicode-range`
  so browsers download only the ranges a page actually uses.

```css
@font-face {
  font-family: "Brand Sans";
  src: url("/fonts/brand-sans-latin.woff2") format("woff2");
  font-weight: 100 900; /* variable weight axis */
  font-style: normal;
  font-display: swap;
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20AC, U+2122;
}
```

### 3. Implement `@font-face`

- Use `font-display: swap;` to ensure text is visible immediately using a
  fallback font.
- Define `font-weight` and `font-style` explicitly to match the assets.
- Ensure the `src` path is correct and uses relative paths for self-hosted
  fonts.

### 4. Optimize Loading Strategy

- **Preload Critical Fonts:** Add
  `<link rel="preload" href="..." as="font" type="font/woff2" crossorigin>` for
  fonts used above the fold (e.g., the primary heading font).
- **Limit Preloads:** Preload only the most critical 1-2 files to avoid
  bandwidth contention.

### 5. Mitigate Layout Shift (CLS)

- Use modern CSS descriptors (`size-adjust`, `ascent-override`,
  `descent-override`, `line-gap-override`) on a `@font-face` declaration for the
  fallback font to match the dimensions of the custom font.
- This prevents the page from "jumping" when the custom font swaps in.
- Compute the values from the font files' metrics with a tool (e.g., Capsize or
  fontaine) rather than by eye; framework font helpers often generate them.

```css
@font-face {
  font-family: "Brand Sans Fallback";
  src: local("Arial");
  size-adjust: 104%;      /* values come from the metric tool */
  ascent-override: 92%;
  descent-override: 24%;
  line-gap-override: 0%;
}
body { font-family: "Brand Sans", "Brand Sans Fallback", sans-serif; }
```

- Safari supports `size-adjust` but has not supported the `*-override`
  descriptors; verify current support and check the swap in Safari separately.
- For fonts where a swap is not acceptable, combine `preload` with
  `font-display: optional`: the font is used only if it arrives within roughly
  100ms, which eliminates font-swap layout shift entirely.

## Decision Rules

- **Self-Hosting vs. CDN:** Prefer self-hosting. Browsers partition their HTTP
  cache per site, so a font CDN gives no cross-site cache benefit and adds
  DNS/TCP/TLS connections. Self-hosting also stops sending visitor IP addresses
  to the font provider; a German court (LG Munich I, January 2022) held that
  embedding Google Fonts without consent violated the GDPR. Have counsel assess
  your own obligations. If you must use a font CDN, `preconnect` to its font
  origin with `crossorigin`.
- **font-display strategy:** Use `swap` for body text (readability first). Use
  `block` only for icon fonts where a fallback character is meaningless. Use
  `optional` for non-critical decorative fonts.
- **Subsetting:** If the site is multi-lingual, ensure the subset includes all
  necessary character ranges (Unicode ranges).

## Constraints

- **CORS:** Preloaded fonts must include the `crossorigin` attribute even if
  they are on the same domain.
- **Browser Support:** WOFF2 is supported in all modern browsers; provide WOFF
  as a fallback only if legacy support (IE11) is required.
- **File Size:** As a rule of thumb, a Latin-subset WOFF2 for one static weight
  is typically a few tens of kilobytes; investigate any file far above that
  (missing subsetting, unused axes, or embedded glyph sets).

## Non-Goals

- Selecting or designing typefaces (Typography Design).
- Implementing complex canvas-based text rendering.
- Managing server-side HTTP headers (though they are related, this skill focuses
  on the frontend implementation).

## Common Failure Patterns

- **FOIT (Flash of Invisible Text):** Defaulting to `font-display: auto` which
  often hides text for up to 3 seconds.
- **FOUT (Flash of Unstyled Text) without Mitigation:** Text swaps in but causes
  a massive layout shift because the fallback and custom fonts have different
  heights.
- **Preloading Everything:** Preloading 10 font files, which delays the loading
  of the CSS and JavaScript.
- **Missing `crossorigin`:** Preload fails or downloads the font twice because
  the `crossorigin` attribute was omitted.
- **Redundant Weights:** Loading "Semi-Bold" when it's never used in the UI.

## Validation Criteria

- [ ] **Lighthouse Check:** Run a performance audit and check the render-blocking
      requests, font display, and LCP request discovery insights for font-related
      findings (audit names vary by Lighthouse version).
- [ ] **CLS Measurement:** Use Chrome DevTools "Performance" tab to ensure
      "Layout Shift" is near zero during font swap.
- [ ] **Network Analysis:** Verify that only the necessary WOFF2 files are
      downloaded and that they are compressed.
- [ ] **Text Visibility:** Throttle the network to a 3G preset in DevTools to
      verify that fallback text appears immediately.
- [ ] **Preload Usage:** The Console shows no "preloaded but not used"
      warnings, and the Network panel shows each preloaded font downloaded once.
- [ ] **Subset Check:** Verify that the font file size is significantly smaller
      than the original unoptimized version.
