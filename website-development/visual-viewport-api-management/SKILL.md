---
name: visual-viewport-api-management
description:
  Architect, implement, and debug responsive UI layouts that adapt dynamically to mobile virtual soft-keyboards, pinch-zoom levels, and layout viewport vs visual viewport shifts using window.visualViewport.
---

# Visual Viewport API Management

## Purpose

The Visual Viewport API Management skill provides a production-grade protocol, JavaScript controller architecture, CSS variable synchronization system, and cross-platform debugging framework for handling mobile visual viewport shifts.

It solves critical mobile web UX breakages caused by software virtual keyboards (iOS Safari, Android Chrome), pinch-to-zoom offsets, and viewport chrome shifts. Without visual viewport management, fixed bottom toolbars, floating chat inputs, sticky action bars, and modal forms get obscured behind the soft keyboard, flicker during scroll, or detach from the bottom of the screen.

---

## Use Cases

- **Mobile Floating Action / Chat Docking:** Docking input bars, send buttons, or persistent toolbars directly above the soft keyboard when an input receives focus on mobile devices.
- **Full-Screen Mobile Modals & Sheet Dialogs:** Keeping modal submit buttons and input fields inside the visible screen area without keyboard coverage or layout clipping.
- **Pinch-Zoom UI Adaptation:** Repositioning pinned UI overlays (heads-up displays, fixed controls, tooltips) when users pinch-zoom in on a document.
- **Virtual Keyboard Height & Offset Calculation:** Computing exact keyboard height in pixels dynamically across iOS Safari and Android Chrome to set offset CSS variables.
- **Interactive Viewport Resizing Alignment:** Standardizing viewport resize behavior across browsers using `interactive-widget` meta tag settings combined with JS fallback detection.

---

## When NOT to Use

- **Standard Document Scrolling:** Static article content or standard form pages where standard page scrolling natively brings inputs into view.
- **Static Desktop Layouts:** Layouts designed exclusively for desktop environments where `window.visualViewport` equals `window.innerWidth/innerHeight` and scale is 1.
- **CSS Safe-Area Hardware Insets Only:** Static hardware notches and iOS home indicators that are fixed hardware boundaries (use `env(safe-area-inset-*)` via `mobile-viewport-implementation`).
- **CSS-Only Viewport Units:** Basic full-screen layout containers where dynamic units like `svh` or `dvh` suffice without soft-keyboard offset tracking.

---

## Inputs

1. **Target Fixed/Absolute Elements:** Selectors or element references for components requiring keyboard-relative positioning (e.g., `.chat-input-bar`, `.modal-footer`).
2. **Viewport Meta Configuration:** Existing `<meta name="viewport">` string (specifically `viewport-fit` and `interactive-widget` values).
3. **Focus Container & Active Form Controls:** Input, textarea, or contenteditable elements that trigger the virtual soft keyboard.
4. **Device & OS Profile:** OS-specific rendering behavior (iOS Safari overlay model vs Android Chrome layout resize model).

---

## Outputs

1. **`VisualViewportController` Instance:** Lightweight event-driven JS controller listening to `window.visualViewport` `resize` and `scroll` events.
2. **Synchronized CSS Custom Properties:** `--visual-viewport-height`, `--visual-viewport-top`, `--keyboard-offset`, `--visual-viewport-scale` bound to target containers.
3. **Smooth Soft-Keyboard Docking:** Pinned UI elements that track keyboard appearance/disappearance seamlessly without jank or scroll bleed.

---

## Workflow

### 1. Configure Viewport Meta Tag and Widget Resizing Mode
Modern mobile browsers support the `interactive-widget` key within the viewport meta tag to dictate how virtual keyboards alter the viewport:

- `resizes-visual` (default in Chrome for Android since v108): Only the visual viewport shrinks; the layout viewport and `position: fixed; bottom: 0` stay where they were, behind the keyboard. Needs this skill's JavaScript controller.
- `resizes-content`: The layout viewport (and the initial containing block) shrinks, so `bottom: 0` fixed elements and `dvh` units sit above the keyboard with no JavaScript. Chrome's pre-108 behavior.
- `overlays-content`: Neither viewport resizes; the keyboard covers content. Pair with the VirtualKeyboard API (`navigator.virtualKeyboard`, `env(keyboard-inset-height)`, Chromium-only) if you need the keyboard geometry.

`interactive-widget` is supported in Chromium and Firefox for Android; iOS Safari ignores it and behaves like `resizes-visual`, so the JavaScript path is still required there.

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
```

(Include `viewport-fit=cover` only if you also handle `env(safe-area-inset-*)`.)

### 2. Instantiate Visual Viewport Event Listeners
Listen to both `resize` and `scroll` events on `window.visualViewport` (not `window`). Both can fire many times per frame during pinch-zoom and keyboard animation, so coalesce updates into one `requestAnimationFrame` callback.

```javascript
if ('visualViewport' in window) {
  const vv = window.visualViewport;

  const updateViewportState = () => {
    const layoutHeight = window.innerHeight;
    const visualHeight = vv.height;
    const visualTop = vv.offsetTop;
    const scale = vv.scale;

    // Estimate virtual keyboard height when input is focused
    const keyboardHeight = Math.max(0, layoutHeight - visualHeight - visualTop);

    document.documentElement.style.setProperty('--vv-height', `${visualHeight}px`);
    document.documentElement.style.setProperty('--vv-top', `${visualTop}px`);
    document.documentElement.style.setProperty('--vv-scale', `${scale}`);
    document.documentElement.style.setProperty('--keyboard-offset', `${keyboardHeight}px`);
  };

  let frame = 0;
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; updateViewportState(); });
  };

  vv.addEventListener('resize', schedule);
  vv.addEventListener('scroll', schedule);
  updateViewportState();
}
```

### 3. Position Fixed Docked UI Using CSS Custom Properties
Apply CSS logical rules to pin elements to the visual viewport rather than the static layout bottom:

```css
.docked-bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  transform: translateY(calc(-1 * var(--keyboard-offset, 0px)));
  transition: transform 120ms cubic-bezier(0, 0, 0.2, 1);
  will-change: transform;
}
```

### 4. Handle iOS Safari Focus Scroll Shifts
On iOS Safari, focusing an input inside a scrollable container forces the document body or window to scroll, causing `vv.offsetTop` to become non-zero.

- Clamp document scroll when a modal or pinned input bar is focused.
- Adjust `transform` or `bottom` calculation using `vv.offsetTop` to keep the docked element aligned flush with the soft keyboard edge.

```javascript
const getKeyboardOffset = () => {
  if (!window.visualViewport) return 0;
  const vv = window.visualViewport;
  // Account for layout viewport vs visual viewport top offset on iOS
  const windowHeight = window.innerHeight;
  const keyboardHeight = windowHeight - vv.height - vv.offsetTop;
  return Math.max(0, keyboardHeight);
};
```

### 5. Prevent Scroll Bleed & Touch Stutter
When the keyboard is visible, dragging on non-scrollable background areas can cause layout viewport shifting.

- Apply `overscroll-behavior: contain` to scrollable sheets and chat logs so scroll chaining does not move the page behind them.
- Only where that is not enough, bind non-passive `touchmove` listeners (`{ passive: false }`) that call `preventDefault()` on modal backdrops or non-scrollable wrappers while `--keyboard-offset` > 0. Remove them when the keyboard closes.
- Ensure inputs use `scrollIntoView({ block: 'nearest', behavior: 'smooth' })` when focused if needed.

---

## Decision Rules

### Viewport Adapter Strategy Matrix

| Environment / Requirement | Strategy Choice | CSS Property Pattern | JS Event Listener Required? |
| :--- | :--- | :--- | :--- |
| **Chromium / Firefox Android with opt-in** | `interactive-widget=resizes-content` | `position: fixed; bottom: 0;` | No in those browsers (layout viewport resizes); still Yes for iOS Safari. |
| **iOS Safari / Mixed Mobile** | `window.visualViewport` Controller | `transform: translateY(calc(-1 * var(--keyboard-offset)))` | Yes (`resize` + `scroll` on `visualViewport`). |
| **Pinch-Zoom Docked Overlay** | Visual Viewport Scale & Offset | `transform: scale(calc(1 / var(--vv-scale))) translate(...)` | Yes (listen to scale change). |
| **Full-Screen Mobile Dialog** | Fixed Visual Height Container | `height: var(--vv-height, 100vh); top: var(--vv-top, 0px);` | Yes. |

---

## Constraints

- **Browser API Support:** `window.visualViewport` is supported in all modern browsers (Chrome 61+, Safari 13+, Firefox 91+). Provide feature detection check (`'visualViewport' in window`).
- **Resize Event Timing:** iOS Safari can fire `visualViewport` `resize` late relative to the keyboard animation. A short CSS transition (`100ms - 150ms`) on the transformed element hides the lag; disable it under `prefers-reduced-motion: reduce`.
- **Pinch-Zoom Distortions:** `position: fixed` elements are attached to the layout viewport, so when `vv.scale > 1` they are magnified with the page and can sit partly off the visible area. Counter-scaling with `scale(1 / vv.scale)` keeps them a constant physical size but defeats the user's zoom; reserve it for non-text chrome such as a close button, and never counter-scale text the user is trying to enlarge.
- **Performance:** Avoid expensive layout recalculations (reading `offsetHeight`, `getBoundingClientRect`) inside raw `visualViewport` scroll listeners. Request animation frames (`requestAnimationFrame`) or CSS custom variable updates.

---

## Non-Goals

- Managing static safe-area notch insets (`env(safe-area-inset-top)` / `bottom`) without dynamic virtual keyboard movement.
- Virtual key mapping or custom on-screen JS canvas keyboards.
- Native mobile app webview bridges (iOS WKWebView / Android WebView native keyboard events).

---

## Common Failure Patterns

- **Using `window.onresize` for Keyboard Detection:** `window.onresize` does NOT fire on iOS Safari when the virtual keyboard appears because iOS overlays the keyboard on top of the layout viewport.
- **`position: fixed` Bottom Detachment:** Assuming `bottom: 0` will automatically stick above the iOS keyboard. Without `visualViewport` offsets, `bottom: 0` stays attached to the bottom of the layout viewport *behind* the keyboard.
- **Ignoring `visualViewport.offsetTop`:** Calculating keyboard height strictly as `innerHeight - visualViewport.height`. If the page scrolled up when focusing an input, `offsetTop` is positive, resulting in inaccurate keyboard height calculations.
- **Janky Animation Loops:** Updating layout DOM properties (`height`, `margin`) on every `visualViewport` scroll event instead of setting high-performance transform variables (`translateY`).
- **Missing Touch Guards:** Allowing background page scrolling while the soft keyboard is open, causing the active input to scroll off-screen while the keyboard remains open.

---

## Validation Criteria

### 1. Visual Viewport API Feature & Setup Check
- [ ] Confirm `window.visualViewport` feature check exists before attaching listeners.
- [ ] Confirm `<meta name="viewport">` declares the intended `interactive-widget` mode (and `viewport-fit=cover` only where safe-area insets are handled), and that it does not disable zoom (`user-scalable=no` or `maximum-scale=1`).
- [ ] Verify `--keyboard-offset` and `--vv-height` CSS variables update dynamically in DOM inspector when virtual keyboard opens.

### 2. Device & Simulator Testing (iOS Safari & Android Chrome)
- [ ] **iOS Safari:** Tap an input field at the bottom of the screen. Verify the docked toolbar transitions smoothly to sit directly flush above the keyboard top edge.
- [ ] **Android Chrome:** Verify keyboard open/close triggers state updates cleanly without double-resizing or layout stutter.
- [ ] **Dismiss Test:** Tap outside or dismiss the keyboard. Verify the toolbar returns to `bottom: 0` without lingering whitespace.

### 3. Pinch-Zoom & Focus Scroll Audit
- [ ] Pinch-zoom into the page (scale > 1). Verify pinned UI controls maintain legibility and correct position relative to the visual screen frame.
- [ ] Focus input inside a scrollable container. Ensure input remains visible and focused state is not cut off by the keyboard.
