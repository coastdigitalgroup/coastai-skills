# iOS Safari Touch & Scrolling Quirks

When developing modal dialogs, drawers, or slide-out overlays, managing scrolling on mobile devices—particularly iOS Safari—presents several browser-specific quirks. This reference document details why standard desktop solutions fail and how to programmatically bypass WebKit's unique constraints.

---

## 1. Why Older iOS Safari Ignored `overflow: hidden`

On desktop browsers (Chrome, Firefox, Edge, Safari), Android Chrome, and **iOS Safari 16 and later**, applying `overflow: hidden` to the `<html>` element is sufficient to freeze the viewport scroll.

**iOS Safari 15 and earlier (WebKit)** ignored this CSS directive on the root:
- WebKit treated the root element (`html`/`body`) as an elastic canvas rather than a rigid frame.
- Dragging/swiping gestures anywhere on the screen were mapped directly to viewport panning, regardless of the overflow rules applied to the root.
- As a result, users could still swipe and scroll the background content through a dark modal backdrop overlay.

Current iOS can still rubber-band or chain scroll from an inner scroller at its boundary (see below), so test on a real device before deciding you need the JavaScript fallbacks.

---

## 2. Rubber-Banding and Scroll Leakage

When a scrollable element inside an overlay (like a text panel or a dropdown list) reaches its scroll boundary (top or bottom):
- Further swipe gestures trigger a **rubber-banding** (elastic bounce) animation.
- Once an element cannot scroll any further in that direction, the gesture is "chained" to the nearest scrollable ancestor, usually the page, unless the element has `overscroll-behavior: contain`.
- This results in a **scroll leak**, where dragging your finger downwards at the top of a scrollable modal container unexpectedly scrolls the background homepage upwards.

---

## 3. Passive Event Listeners & `{ passive: false }`

Historically, developers cancelled background scrolling simply by listening to `touchmove` events and calling `event.preventDefault()`.

In modern browsers (Chrome 56+, iOS Safari 11.3+):
- Touch listeners registered on the document or window default to `passive: true`.
- **Why?** Passive listeners tell the browser's compositor thread that the event handler will *never* call `preventDefault()`. This allows the browser to scroll the page immediately without waiting for JavaScript execution, yielding a buttery-smooth 60fps scroll.
- **The Catch:** If you call `preventDefault()` inside a passive listener, the browser ignores it and logs a console warning:
  `[Intervention] Ignored attempt to cancel a touchmove event with cancelable=false, for example because scrolling is in progress and cannot be interrupted.`
- **The Fix:** When registering touch event handlers to lock scrolling, you **must** pass `{ passive: false }` as the third parameter to `addEventListener()` to allow WebKit to block the gesture.

---

## 4. Architectural Tradeoffs: Event Interception vs. Position Fixed

There are two main technical workarounds to resolve the iOS background scroll leak. The table below compares these approaches:

| Metric / Aspect | Approach A: Touchmove Interception (Touch Coordinates) | Approach B: Position-Fixed Hack (`position: fixed` Body) |
| :--- | :--- | :--- |
| **How it Works** | Hooks `touchmove` with `{ passive: false }` and blocks events unless they are within scrollable coordinates. | Saves `scrollY` on open, applies `position: fixed; top: -scrollYpx; width: 100%` to body, and restores on close. |
| **Pros** | - Keeps the underlying page layout intact.<br>- Keeps form inputs, sticky headers, and layout elements visually stationary.<br>- Excellent UX for overlay panels and partial menus. | - Works across browsers and versions without touch coordinate math.<br>- Handles scroll-keys (space, arrows) natively on desktop. |
| **Cons** | - Requires JavaScript coordinate tracking.<br>- Requires identifying and passing explicit scrollable elements.<br>- Slight JS overhead on touch movements. | - Mutates the document layout, causing absolute or fixed elements on the background to "jump" or shift.<br>- Forces the window scroll position to 0 during open, which can break dynamic layout calculations inside third-party trackers. |
| **Best Used For** | Elegant overlays, slideouts, bottom drawers, and modal sheets with complex nested scroll needs. | Heavy full-screen takeovers, age gates, cookie overlays, and frameworks where tracking individual elements is too complex. |

---

## 5. Viewport and Styling Optimizations

In addition to programmatic JavaScript locking, apply the following CSS properties to your modals and containers:

### `overscroll-behavior: contain`
```css
.modal-body {
  overscroll-behavior: contain;
}
```
- This CSS property tells the browser to isolate scroll boundaries. When the element hits its limits, the scroll does not chain to the parent.
- **Note:** It is supported in Safari 16+. It only governs scroll chaining from that scroller; dragging on a non-scrollable part of the modal (like a header or the backdrop) is handled by the `overflow: hidden` root lock on iOS 16+. Add the JavaScript touch fallback only if device testing still shows leakage or you support iOS 15 and earlier.

### `-webkit-overflow-scrolling: touch` (obsolete)
- This property once enabled momentum scrolling in WebKit scroll containers. iOS Safari has used momentum scrolling by default since iOS 13, and the property no longer has any effect. Remove it from stylesheets rather than keeping it.
