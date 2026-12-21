/**
 * Focus Manager Utility for SPAs
 *
 * Handles the visual and programmatic cleanup required during client-side
 * navigation.
 */

/**
 * Resets focus to a specific element and ensures it is accessible.
 * @param {HTMLElement} element - The element to focus (typically h1).
 */
export function resetFocus(element) {
  if (!element) return;

  // 1. Make element focusable programmatically if it isn't already
  if (!element.hasAttribute('tabindex')) {
    element.setAttribute('tabindex', '-1');
  }

  // 2. Focus the element without jumping the scroll position
  //    (the caller scrolls to top explicitly)
  element.focus({ preventScroll: true });

  // 3. Hide the focus ring on non-interactive targets in CSS
  //    (e.g. `h1[tabindex="-1"]:focus { outline: none; }`), never on
  //    interactive elements.
}

/**
 * Updates the document title and announces the change to screen readers.
 * @param {string} title - The new page title.
 * @param {string} siteName - The suffix for the document title.
 * @param {string} announcerId - The ID of the aria-live announcer element.
 */
export function handlePageMetadata(title, siteName = '', announcerId = 'route-announcer') {
  // 1. Update document title
  const fullTitle = siteName ? `${title} | ${siteName}` : title;
  document.title = fullTitle;

  // 2. Update live region
  const announcer = document.getElementById(announcerId);
  if (announcer) {
    // Clear first, then set after a short delay, so a repeated title is
    // still announced. If focusing the heading already announces the page
    // reliably in your tested screen readers, skip this step to avoid a
    // duplicate announcement.
    announcer.textContent = '';
    setTimeout(() => {
      announcer.textContent = `Navigated to ${title}`;
    }, 100);
  }
}

/**
 * A comprehensive navigation handler. Call it once per route change, after
 * the new view has rendered (e.g. from your router's "after render" hook).
 * @param {Object} options
 * @param {string} options.title - The new page title.
 * @param {string} [options.siteName] - Suffix for the document title.
 * @param {HTMLElement} [options.focusTarget] - The element to focus
 *   (defaults to the new view's `main h1`, then `main`).
 * @param {boolean} [options.shouldScroll=true] - Whether to scroll to top.
 */
export function onNavigate({ title, siteName = '', focusTarget, shouldScroll = true }) {
  handlePageMetadata(title, siteName);

  if (shouldScroll) {
    window.scrollTo(0, 0);
  }

  // Fall back to <main> so focus never drops to <body>
  const target =
    focusTarget ||
    document.querySelector('main h1') ||
    document.querySelector('main');
  resetFocus(target);
}
