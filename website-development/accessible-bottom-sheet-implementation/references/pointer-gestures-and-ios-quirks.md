# Pointer Gestures and iOS Quirks Reference

Building a fluid, mobile-first sliding bottom sheet on the web requires deep understanding of pointer events, layout rendering, and mobile browser engine quirks (specifically Apple WebKit/iOS Safari). This document outlines key technical references for frontend engineers.

---

## 1. Unified Inputs with Pointer Events

Historically, developers had to maintain duplicate listener trees to support mouse and touch drags:
- Mouse listeners: `mousedown`, `mousemove`, `mouseup`
- Touch listeners: `touchstart`, `touchmove`, `touchend`

This approach is highly prone to synchronization bugs and double-firing issues (since touch devices fire simulated mouse events for backward compatibility). Modern evergreen browsers support **Pointer Events**, which unify mouse, physical touch, and pen/stylus inputs.

### Why Pointer Capture is Critical
When a user swipes or drags their finger rapidly down a screen, they often slide off the tiny visual drag bar.
- Without pointer capture, once the pointer leaves the bounds of the drag bar, the `pointermove` and `pointerup` events stop firing, and the sheet gets permanently "stuck" in a half-dragged state.
- Calling `element.setPointerCapture(pointerId)` on `pointerdown` instructs the browser to redirect *all* subsequent pointer movements to that element, regardless of where the finger coordinates wander.
- Calling `element.releasePointerCapture(pointerId)` on `pointerup` cleanups this redirection.

```javascript
dragHandle.addEventListener('pointerdown', (e) => {
  // Direct all move/up actions to dragHandle
  dragHandle.setPointerCapture(e.pointerId);
});
```

---

## 2. Eliminating Browser Interference (`touch-action`)

By default, mobile browsers intercept touch movements to perform native zoom or scroll behaviors. If you try to drag an element vertically on iOS Safari or Chrome, the browser might assume you are trying to scroll the page or trigger a pull-to-refresh action, which cancels your custom JavaScript gesture tracking.

To prevent this conflict, you **must** use the CSS `touch-action` property.

```css
.sheet-drag-handle {
  /* Do not let the browser scroll or pan this element natively */
  touch-action: none;
}
```

Declaring `touch-action: none` tells the browser that your JavaScript code is entirely responsible for handling all touch gestures on this element, freeing up smooth tracking for `pointermove`.

---

## 3. Resolving the iOS Safari Background Scroll Leak

`showModal()` makes the page inert but does not stop it from scrolling. Start with a root-level lock:

```css
html:has(dialog.sheet-panel[open]) {
  overflow: hidden;
  scrollbar-gutter: stable;
}
```

Older iOS Safari releases ignored `overflow: hidden` for touch scrolling, and some configurations can still let the background document scroll or elastic-bounce under the sheet. Always test on an actual iOS device. If background movement remains, use one of these fallbacks:

### Option A: The Touch Interception Protocol
Prevent the default behavior of `touchmove` events that do not start inside the sheet's scrollable content. Browsers treat `touchmove` listeners on the window, document, and body as passive by default, so you must explicitly specify `{ passive: false }`.

```javascript
dialog.addEventListener('touchmove', (e) => {
  // Allow scrolling inside the sheet content; block it everywhere else (backdrop, handle)
  if (!e.target.closest('.sheet-content') && e.cancelable) e.preventDefault();
}, { passive: false });
```

### Option B: The Position-Fixed Hard Lock
Instantly lock the page layout when the sheet opens by freezing the body's coordinates.

```javascript
// On Open:
const currentScrollY = window.scrollY;
document.body.style.position = 'fixed';
document.body.style.top = `-${currentScrollY}px`;
document.body.style.width = '100%';

// On Close:
document.body.style.position = '';
document.body.style.top = '';
document.body.style.width = '';
window.scrollTo(0, currentScrollY);
```

This approach works across iOS Safari releases and doesn't require coordinate tracking inside dynamic containers. See `body-scroll-lock-implementation` for a complete version.

---

## 4. Modern Viewport Sizing (`dvh` and safe-area insets)

### The `vh` vs. `dvh` Trap
On mobile devices, native browser UI overlays (like the Safari address bar or navigation bars) collapse and expand dynamically as the user interacts with the page.
- Sizing a bottom sheet panel using standard CSS `max-height: 90vh` is problematic because on mobile `100vh` equals the *large* viewport (address bar collapsed). When the address bar is visible, the bottom of the sheet can be clipped off-screen, hiding action buttons or form fields.
- **Dynamic Viewport Height** (`dvh`) tracks the currently visible viewport as browser UI expands and collapses. Sizing sheets with `max-height: 90dvh` keeps the panel framed. Note that `dvh` does not account for the on-screen keyboard in every browser; see section 5.

### Safe Area Insets (The Notch)
Devices with screen notches or home indicators (most current iPhones and iPads) require bottom sheets to respect system Safe Area margins. Without accounting for safe areas, action buttons sitting at the absolute bottom of a sheet are covered by the system home bar.

Use the `env()` safe-area variables (with `viewport-fit=cover` in the viewport meta tag) to pad the footer:

```css
.sheet-footer {
  padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px));
}
```

---

## 5. Mobile Virtual Keyboard Collisions

When a user taps an input element inside a bottom sheet, the mobile browser launches its software virtual keyboard.
- In many cases, the browser automatically resizes the page, but in some configurations, the virtual keyboard simply floats *over* the bottom sheet, completely obscuring the text field.
- Utilizing the standard **Visual Viewport API** allows developers to track virtual keyboard heights in real time and offset the bottom sheet accordingly.

```javascript
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => {
    const keyboardHeight = window.innerHeight - window.visualViewport.height;
    if (keyboardHeight > 0) {
      // Shift the sheet panel upwards to keep input visible
      sheet.style.bottom = `${keyboardHeight}px`;
    } else {
      sheet.style.bottom = '0px';
    }
  });
}
```
