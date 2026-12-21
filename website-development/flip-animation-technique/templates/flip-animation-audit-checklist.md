# FLIP Animation Implementation & Performance Audit Checklist

Use this audit checklist when implementing or troubleshooting FLIP (First, Last, Invert, Play) layout animations on grid lists, search filters, detail card expansions, or dynamic DOM reordering.

---

## 1. Batch Geometry & Layout Thrashing
- [ ] **Batched First Reads:** Are all initial geometry reads (`getBoundingClientRect()`) performed for all target elements *before* any DOM mutations occur?
- [ ] **Synchronous Mutation:** Is the DOM mutation (e.g., node reordering, CSS class toggle, unmounting) executed cleanly in a single synchronous pass?
- [ ] **Batched Last Reads:** Are all final geometry reads performed immediately after the DOM mutation in a single pass?
- [ ] **No Interleaved Loops:** Have you verified that `getBoundingClientRect()` and DOM assignments (`appendChild`, `classList.toggle`) are **never** interleaved inside a `forEach` loop?

---

## 2. Transform Integrity & Scale Fixes
- [ ] **Top-Left Origin:** Is `transform-origin: 0 0` (or `top left`) explicitly set on all animating FLIP containers?
- [ ] **Invert Delta Calculation:** Are layout deltas calculated correctly ($\Delta X = First.left - Last.left$, $\Delta Y = First.top - Last.top$)?
- [ ] **Scale Ratio Calculation:** Is scale computed as $scaleX = First.width / Last.width$ and $scaleY = First.height / Last.height$?
- [ ] **Child Counter-Scaling:** If the container changes dimensions during expansion, is an inverse scale (`1 / scaleX`, `1 / scaleY`) applied to child text/image content to prevent aspect ratio distortion?
- [ ] **Transform-Only Keyframes:** Do keyframes animate only `transform` (plain `translate()`/`scale()` is fine; `translate3d` is not required for compositing)?

---

## 3. WAAPI & Layer Lifecycle
- [ ] **No Filled Animations:** Do FLIP animations omit `fill: 'forwards'` / `'both'` (or call `commitStyles()` then `cancel()`), so finished animations do not pile up or override later `transform` changes?
- [ ] **No Permanent Layer Promotion:** Is `will-change: transform` omitted from static CSS on large lists? (WAAPI transform animations are promoted for their duration automatically.)
- [ ] **Clean End State:** After animation completes, is the element left in its natural CSS grid/flex position without persisting inline transform overrides?

---

## 4. Accessibility & User Preferences
- [ ] **`prefers-reduced-motion` Check:** Does the FLIP function check `window.matchMedia('(prefers-reduced-motion: reduce)').matches`?
- [ ] **Instant Fallback:** If reduced motion is preferred, does the implementation skip FLIP motion transforms and apply the DOM state update instantly or with a simple opacity cross-fade?
- [ ] **Focus Preservation:** When reordering interactive list items (buttons, links), is active keyboard focus (`document.activeElement`) preserved across DOM node shifts?

---

## 5. Performance Verification
- [ ] **Single Layout Pass in DevTools:** Does the Chrome DevTools Performance trace show **exactly one** layout pass following the DOM mutation?
- [ ] **Frame Stability Under Throttling:** With CPU throttling (4x slowdown), does the Performance trace show no dropped or partially presented frames during reordering or expansion?
- [ ] **Composite-Only Playback:** During playback, does the trace show no Layout or Paint work per frame for the animating elements?
- [ ] **View Transitions Considered:** Was `document.startViewTransition()` evaluated first for this reorder/morph (Chromium 111+, Safari 18+, Firefox 144+), with hand-written FLIP kept for older browsers or interruptible animations?
