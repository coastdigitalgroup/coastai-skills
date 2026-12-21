---
name: bfcache-optimization
description:
  Optimize websites for the Back/Forward Cache (bfcache) to enable instant
  navigations by managing lifecycle events and eliminating eligibility blockers.
---

# Bfcache Optimization

## Purpose

The Bfcache Optimization skill provides a technical protocol for ensuring that
web pages are eligible for the browser's Back/Forward Cache. This feature
allows for instant navigations when a user moves back or forward in their
history by keeping a complete snapshot of the page (including the JS heap) in
memory.

## Use Cases

- Improving user-perceived performance for multi-page navigations.
- Improving Core Web Vitals (chiefly LCP and CLS) for back/forward navigations.
- Modernizing legacy codebases that rely on the `unload` event.
- Handling real-time UI state (e.g., shopping carts, notifications) that must
  stay fresh even when restored from cache.

## When NOT to Use

- **Highly Sensitive Data:** Pages displaying extremely sensitive information
  (e.g., bank balances that change every second) may require `Cache-Control:
  no-store` to ensure the data is never cached, even in memory.
- **Short-Lived Authentication:** If a page's entire purpose is a one-time
  security check that must never be re-entered.

## Inputs

1. **Eligibility Audit:** Reports from Chrome DevTools "Back/forward cache"
   panel identifying why a page is not being cached.
2. **Event Inventory:** Identification of `unload` or `beforeunload` listeners.
3. **Caching Headers:** Current `Cache-Control` configuration.
4. **Restoration Logic:** Identification of UI elements that need to be
   updated when a user returns to the page.

## Outputs

1. **Bfcache-Eligible Codebase:** Removal of blockers like `unload` listeners.
2. **Lifecycle Management Logic:** Implementation of `pageshow` and `pagehide`
   handlers.
3. **State Synchronization:** Scripts that update stale UI components upon
   restoration using `event.persisted`.
4. **Optimized Headers:** `Cache-Control` settings that allow bfcache while
   maintaining security.

## Workflow

### 1. Audit Eligibility
- Open Chrome DevTools, go to **Application** > **Back/forward cache**.
- Click **Test back/forward cache**.
- Address any listed "Not restored" reasons (e.g., "Page used unload listener").

### 2. Replace `unload` Listeners
- **The Problem:** The `unload` event is a primary blocker for bfcache because
  it was historically used to perform cleanup that would be broken if the page
  remained in memory.
- **The Fix:** Move logic from `unload` to `pagehide` or `visibilitychange`.
- Use `pagehide` for cleanup that should happen when the user navigates away.
- Use `visibilitychange` (when `document.visibilityState === 'hidden'`) for
  saving user data or state, sending it with `navigator.sendBeacon()` or
  `fetch(url, { keepalive: true })`.
- Chrome is phasing out the `unload` event. Send the response header
  `Permissions-Policy: unload=()` to stop third-party scripts from adding
  `unload` listeners that would silently block bfcache.
- Only add a `beforeunload` listener while there is unsaved data, and remove
  it once the data is saved.

### 3. Handle Restoration with `pageshow`
- When a page is restored from bfcache, the standard `DOMContentLoaded` or
  `load` events do **not** fire.
- Use the `pageshow` event to detect restoration:
  ```javascript
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      // Page was restored from bfcache
      refreshStaleData();
    }
  });
  ```

### 4. Manage Active Connections
- **WebSockets/SSE:** Close active connections in `pagehide` and re-establish
  them in `pageshow` (if `event.persisted` is true).
- **Timers:** JavaScript is frozen while the page is in bfcache, so timers do
  not run. On `pageshow` with `persisted`, recompute anything based on elapsed
  time (countdowns, "updated 2 minutes ago" labels, session-expiry warnings).
- **Other blockers:** Close open IndexedDB connections that would block a
  `versionchange` from another tab, and abort in-flight `fetch` requests, in
  `pagehide`. The DevTools panel lists any remaining blocker by name.

### 5. Configure Headers
- Avoid `Cache-Control: no-store` unless absolutely necessary for security.
  It has historically excluded pages from bfcache in every browser; Chrome has
  begun admitting some `no-store` pages when no cookies changed, so treat the
  behavior as browser-specific and test it rather than relying on it either
  way.
- Prefer `Cache-Control: no-cache` or `max-age=0, must-revalidate` which allow
  the browser to cache the page in the bfcache while still requiring it to
  re-validate with the server for fresh navigations.

## Decision Rules

- **`pagehide` vs. `unload`:** Always use `pagehide`. It fires in all scenarios
  where `unload` does but does not block bfcache.
- **`visibilitychange` vs. `pagehide`:** Use `visibilitychange` to save data
  periodically or when the tab is hidden (e.g., user switches tabs). Use
  `pagehide` for the final "leaving the page" cleanup.
- **Handling Stale Content:** If the page content changes frequently, use the
  `pageshow` event to fetch only the deltas rather than reloading the entire
  page.

## Constraints

- **No Duplicate Side Effects:** `pageshow` also fires on the initial load
  (with `persisted === false`). Gate restore-only work on `event.persisted` so
  it does not send duplicate analytics pings or run UI refreshes twice.
- **Browser Behavior:** Be aware that different browsers (Safari/Firefox vs.
  Chrome) have slightly different heuristics for bfcache eligibility, but
  removing `unload` is the universal first step.

## Non-Goals

- Implementing a custom client-side caching layer (e.g., IndexedDB or
  localStorage).
- General HTTP caching strategy for static assets (CSS, JS, Images).
- Managing Service Worker caches (though they interact with bfcache).

## Common Failure Patterns

- **Sticking with `unload`:** Continuing to use `window.onunload`, one of the
  most common causes of bfcache exclusion (often added by third-party scripts).
- **Stale UI after Restore:** A user clicks "Back" and sees a shopping cart
  with 0 items even though they just added 3 on the previous page.
- **Broken Analytics:** Not tracking "Back/Forward" navigations because the
  analytics script only runs on the initial `load` event.
- **Zombie Connections:** Leaving WebSockets open, causing the server to keep
  connections alive for pages that are "frozen" in the user's cache.

## Validation Criteria

- [ ] **DevTools Audit:** Verify "Back/forward cache" panel shows "Successfully
      restored from back/forward cache."
- [ ] **Event Execution Check:** Confirm that `pageshow` fires and its
      `persisted` property is `true` when using the Back button.
- [ ] **State Restoration Test:** Verify that any dynamic UI (counters, cart
      totals, timestamps) is updated correctly upon return.
- [ ] **Connection Audit:** Verify that network connections (WebSockets) are
      cleanly closed when navigating away and reopened when returning.
- [ ] **Header Inspection:** Ensure `Cache-Control` is not set to `no-store`.
