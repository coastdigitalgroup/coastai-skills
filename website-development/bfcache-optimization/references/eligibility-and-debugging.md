# Bfcache Eligibility and Debugging Reference

Ensuring a page is eligible for bfcache requires avoiding specific APIs and
header configurations that signal to the browser that the page cannot be safely
frozen and restored.

## Common Bfcache Blockers

The following are the most common reasons a page is excluded from bfcache:

### 1. `unload` Event Listeners
The use of `window.onunload` or `window.addEventListener('unload', ...)` is the
single most common reason for bfcache exclusion. Modern browsers cannot
guarantee that the page is in a stable state to be restored if an `unload`
handler has performed destructive cleanup.

**Solution:** Use `pagehide` instead.

### 2. `Cache-Control: no-store`
The `no-store` directive tells the browser that the response should never be
stored in any cache. It has historically excluded pages from bfcache in every
browser. Chrome has begun admitting some `no-store` pages when no cookies
changed, so treat the behavior as browser-specific and test it.

**Solution:** Use `Cache-Control: no-cache` or `max-age=0, must-revalidate`
unless `no-store` is truly required for security. These allow the page to be
kept in bfcache. Note that a bfcache restore does **not** revalidate with the
server: the page comes back exactly as it was, so refresh any data that may be
stale in a `pageshow` handler when `event.persisted` is `true`.

### 3. Active "Blocking" Connections
Some browsers will exclude a page if it has active connections that it doesn't
know how to "freeze" safely.
- **WebSockets:** Open connections may block caching in some browsers.
- **SSE (Server-Sent Events):** Similarly can block caching.
- **Plugin/Extension Interaction:** Some browser extensions may prevent
  caching if they are actively modifying the DOM or network state.

### 4. `window.open` with `opener`
If a page was opened via `window.open` and still has a reference to its
`window.opener`, it might be ineligible for bfcache to prevent state
inconsistencies between the two windows.

## How to Debug in Chrome

Chrome provides a dedicated panel for auditing bfcache eligibility.

1.  Open **Chrome DevTools**.
2.  Navigate to the **Application** tab.
3.  On the left sidebar, select **Back/forward cache**.
4.  Click the **Test back/forward cache** button.
5.  Chrome will navigate away and then attempt to navigate back.
6.  The panel will display:
    - **Success:** If the page was successfully restored.
    - **Failure Reason:** A detailed breakdown of why the page was excluded
      (e.g., "Page used unload listener", "Response contains no-store").

## Browser Support & Differences

| Feature | Chrome / Edge | Firefox | Safari |
| :--- | :--- | :--- | :--- |
| **Bfcache Support** | Yes | Yes | Yes |
| **`unload` behavior** | Blocks on desktop (Chrome for Android may still cache the page and skip `unload`); Chrome is phasing out `unload` | Blocks | Does not block, but `unload` is not fired when the page enters bfcache |
| **`no-store` behavior** | Historically blocks; now admits some pages when no cookies changed | Blocks | Blocks |
| **`persisted` property** | Supported | Supported | Supported |

*Note: Eligibility rules differ between engines and change over time. Because
`unload` is unreliable everywhere (it blocks bfcache in some browsers and is
skipped in others), replacing it with `pagehide` and `visibilitychange` is the
right move for every engine. Verify current behavior in each target browser.*
