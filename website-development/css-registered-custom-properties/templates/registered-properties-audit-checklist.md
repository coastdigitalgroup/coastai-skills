# CSS Registered Custom Properties Audit Checklist

Use this checklist to audit, verify, and debug CSS custom property declarations using the W3C CSS Properties and Values API (`@property` in CSS and `CSS.registerProperty()` in JavaScript).

---

## 1. Syntax & Descriptor Compliance

- [ ] **Angle Brackets Included:** Every explicit `syntax` descriptor uses valid angle brackets (e.g., `syntax: "<color>"`, `syntax: "<angle>"`, `syntax: "<length>"`) unless using universal `syntax: "*"`.
- [ ] **Valid Data Type String:** Property syntax string matches standard W3C types:
  - `<color>`
  - `<length>`
  - `<percentage>`
  - `<angle>`
  - `<time>`
  - `<number>`
  - `<integer>`
  - `<transform-function>`
  - `<custom-ident>`
- [ ] **Mandatory Descriptors Present:** CSS `@property` blocks include `syntax` and `inherits`, plus `initial-value` for any syntax other than `"*"`. A rule missing a required descriptor is ignored.
- [ ] **Initial Value Compatibility:** The `initial-value` parses as the declared `syntax` type (e.g., `0px` for `<length>`, `0deg` for `<angle>`, `#000000` or `transparent` for `<color>`).
- [ ] **Computationally Independent Initial Value:** The `initial-value` uses absolute values only: no `em`/`rem` or `var()` (e.g., `16px`, not `1rem`). Unitless `0` is allowed for `<length>`, but a non-zero unitless number is not.

---

## 2. Animation & Interpolation Functionality

- [ ] **Transition Target Binding:** Custom property names (`--my-prop`) are explicitly listed in `transition-property` or `transition` shorthands (e.g., `transition: --my-angle 0.5s ease`).
- [ ] **Keyframe Animation Validation:** When using `@keyframes`, custom properties update across keyframe steps (e.g., `0% { --my-angle: 0deg; } 100% { --my-angle: 360deg; }`).
- [ ] **No Instant Snapping:** Hovering or toggling UI states shows intermediate frames in the DevTools Animations panel rather than an instantaneous state jump.
- [ ] **Performance Profile:** Animated custom properties run on the main thread and repaint each frame (they are not compositor-accelerated); confirm in the Chrome DevTools Performance panel that the repainted area stays small and frames are not dropped on a throttled CPU.

---

## 3. Encapsulation & Cascading Controls

- [ ] **Inheritance Isolated:** Private or component-scoped variables set `inherits: false` to prevent accidental property leakage into nested child DOM elements.
- [ ] **Global Tokens Inherit:** Global design system variables intended to cascade set `inherits: true`.
- [ ] **Duplicate Registration Guard:** JavaScript calls to `CSS.registerProperty()` are wrapped in `try...catch` blocks or feature-checks to prevent unhandled `InvalidModificationError` exceptions when the same name is registered from JS more than once (for example, a module evaluated twice). Registering in JS a name that also has an `@property` rule does not throw; the JS registration wins.

---

## 4. Accessibility & Responsive Safety

- [ ] **Reduced Motion Support:** `@media (prefers-reduced-motion: reduce)` rules disable or neutralize variable transitions/animations for users with motion sensitivity.
- [ ] **Forced Colors Compatibility:** Custom properties driving colors or backgrounds gracefully adapt in `@media (forced-colors: active)` mode using system color keywords (`Canvas`, `CanvasText`, `Highlight`).
- [ ] **Contrast Verification:** Animated color properties maintain minimum WCAG AA contrast ratios (4.5:1 for body text, 3:1 for large text/UI components) throughout the entire animation sequence.
