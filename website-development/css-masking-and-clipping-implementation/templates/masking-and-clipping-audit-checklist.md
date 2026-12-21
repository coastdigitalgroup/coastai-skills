# CSS Masking and Clipping Audit Checklist

Use this diagnostic checklist when auditing or implementing CSS `clip-path`, `mask-image`, `mask-composite`, or edge scroll fades across web projects.

---

## 1. Syntax & Cross-Browser Vendor Prefix Coverage

- [ ] **Prefix Policy Matches the Support Matrix:** Unprefixed `mask-*` works in Chrome/Edge 120+, Safari 15.4+, and Firefox 53+. Are `-webkit-mask-*` fallbacks present only if older Chromium or Safari versions are in scope, and declared before the standard properties?
  ```css
  /* Only when pre-2024 Chromium/Safari are supported */
  -webkit-mask-image: linear-gradient(...);
  mask-image: linear-gradient(...);
  ```
- [ ] **Mask Property Match:** If legacy fallbacks are kept, do `-webkit-mask-size`, `-webkit-mask-repeat`, and `-webkit-mask-position` match the standard properties?
- [ ] **Compositing Keywords:** If using multi-mask compositing, does `mask-composite` use the standard keywords (`add`, `subtract`, `intersect`, `exclude`)? If a legacy `-webkit-mask-composite` fallback is required, is each keyword mapped deliberately to its Porter-Duff equivalent (e.g., `exclude` to `xor`) and verified visually, since the right subtract keyword depends on layer order?
- [ ] **Polygon Coordinate Units:** Are percentage (`%`) or `calc()` units used for responsive polygon coordinates rather than fixed hardware pixels?

---

## 2. Accessibility & Keyboard Focus Management

- [ ] **Focus Ring Preservation:** Is `:focus-visible` outline applied to an unclipped outer wrapper or rendered inside valid bounds via `box-shadow: inset`?
- [ ] **Hit-Testing Bounds:** Has pointer-event hit-testing been verified on clipped geometry? (Confirm that clicks outside `clip-path` boundaries pass through to underlying elements).
- [ ] **Screen Reader Reachability:** Confirm that clipping is NOT being used as a substitute for hiding elements from screen readers. (Clipped content is still rendered in the accessibility tree).
- [ ] **Text Contrast Ratio:** Does text placed over masked/clipped backgrounds maintain WCAG AA contrast (4.5:1 for normal text, 3:1 for large text)?

---

## 3. High Contrast & System Theme Compatibility

- [ ] **Forced Colors Override:** Is there a `@media (forced-colors: active)` media query block resetting custom masks and providing explicit system borders?
  ```css
  @media (forced-colors: active) {
    .masked-element {
      mask-image: none !important;
      -webkit-mask-image: none !important;
      border: 1px solid CanvasText;
    }
  }
  ```
- [ ] **Dark / Light Theme Adaptation:** Do gradient mask stops rely on alpha channels (`transparent` to `black`) rather than hardcoded surface theme colors (`#ffffff` or `#0f172a`)?

---

## 4. Stacking Context & Rendering Performance

- [ ] **Stacking Context Side-Effects:** Has the element's new Stacking Context been checked against sibling `z-index` layering and dropdown popovers?
- [ ] **Animation Cost:** Are `clip-path` or mask animations kept short and limited to small areas? They generally repaint on every frame on the main thread, and `will-change` does not guarantee compositor acceleration; profile them in the Performance panel.
- [ ] **Subpixel Anti-Aliasing:** Are clipped vector paths crisp without pixelation or aliasing artifacts across high-DPI (Retina) and standard displays?
- [ ] **Scroll Performance:** Do edge-masked scroll containers scroll smoothly on a throttled mid-range device, with no dropped frames in a Performance trace?

---

## 5. Automated / Manual Test Pass

- [ ] Tested on Chrome / Edge (Blink)
- [ ] Tested on Safari / iOS (WebKit)
- [ ] Tested on Firefox (Gecko)
- [ ] Verified Keyboard Focus Tabbing (`Tab` / `Shift+Tab`)
- [ ] Verified Forced Colors Mode Emulation
