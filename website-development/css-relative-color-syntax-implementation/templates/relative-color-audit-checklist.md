# CSS Relative Color Syntax (RCS) Audit Checklist

Use this audit checklist when implementing, refactoring, or reviewing CSS Relative Color Syntax (`from <color>`) across design systems, component libraries, and web applications.

---

## 1. Syntax & Channel Unit Verification

- [ ] **Valid `from <color>` Declaration:** Verify all relative color rules follow `color-function(from <origin-color> <channel-1> <channel-2> <channel-3> [/ <alpha>])`.
- [ ] **Channel Keyword Accuracy:**
  - `oklch()`: uses `l` (lightness), `c` (chroma), `h` (hue).
  - `oklab()`: uses `l` (lightness), `a` (green-red), `b` (blue-yellow).
  - `hsl()`: uses `h` (hue), `s` (saturation), `l` (lightness).
  - `rgb()`: uses `r` (red), `g` (green), `b` (blue).
- [ ] **Unit Compatibility in `calc()` Math:**
  - Channel keywords always resolve to unitless numbers, so `calc()` math must use plain numbers.
  - For `oklch()` lightness (`l`), treat `l` as a 0..1 number (e.g. `calc(l - 0.08)`, not `calc(l - 8%)`), even if the origin color was written with `%`.
  - For `hsl()` saturation (`s`) and lightness (`l`), use numbers 0..100 without `%` (e.g., `calc(l - 10)`). `calc(l - 10%)` is invalid in current engines; only Safari's pre-18 implementation accepted it.
  - For `rgb()` channels (`r`, `g`, `b`), use numbers 0..255 (e.g., `calc(r + 20)`).
- [ ] **Alpha Channel Slash Separator:** Ensure alpha channel opacity modifications use the forward-slash (`/`) separator (e.g., `oklch(from var(--brand) l c h / 0.15)`), NOT a comma.

---

## 2. Progressive Enhancement & Fallback Strategy

- [ ] **`@supports`-Gated RCS:** Ensure static color values live in the base rules and every relative color declaration is gated behind `@supports (color: oklch(from red l c h))`. A static fallback on the line before an RCS value that uses `var()` is discarded in older browsers (the `var()` declaration becomes invalid at computed-value time and resolves to the initial value, e.g. `transparent`):
  ```css
  .button {
    background-color: #2563eb; /* Static value for every browser */
  }

  @supports (color: oklch(from red l c h)) {
    .button {
      background-color: oklch(from var(--brand) l c h); /* RCS Modern */
    }
  }
  ```
- [ ] **Focus Indicators Survive Fallback:** Confirm focus styles do not depend only on an RCS-derived `box-shadow`; older browsers would drop it and leave no visible focus indicator.
- [ ] **PostCSS / Build Pipeline Verification:** If using build tools (e.g. PostCSS `postcss-preset-env`), verify whether RCS is transformed at build time or preserved as native CSS based on browser targets.

---

## 3. Accessibility & Contrast Preservation (WCAG 2.1)

- [ ] **Interactive Hover / Active Contrast:** Check derived button hover and active background states against text color to ensure WCAG AA (4.5:1 ratio for normal text, 3:1 for large text).
- [ ] **Focus Halo & Ring Visibility:** Verify semi-transparent focus rings (e.g. `/ 0.45` alpha) maintain at least a 3:1 contrast ratio against both component background and adjacent page backdrop.
- [ ] **Dark Mode Inversion Check:** Ensure lightness operations switch correctly in dark mode (darken in light mode `calc(l - 0.08)`, lighten in dark mode `calc(l + 0.08)`).
- [ ] **Forced Colors Mode Safeguard:** Verify components rely on standard borders or outlines so high-contrast mode users retain visual boundaries when forced system colors override RCS rules.

---

## 4. Color Gamut & Performance Integrity

- [ ] **Chroma Thresholding in OKLCH:** Keep chroma (`c`) values within `0.01` to `0.28` for general web UI elements to avoid unexpected gamut clipping or color shifts on sRGB displays.
- [ ] **No Unnecessary Repaints:** Ensure relative color CSS declarations modify only CSS properties and do not force layout reflows or unnecessary compositing layers (unlike `filter: brightness()`).
- [ ] **Dynamic Theme Mutation Test:** Programmatically update origin CSS variables at runtime (`document.documentElement.style.setProperty('--brand-primary', newColor)`) and confirm all component states adapt smoothly without visual glitches.
