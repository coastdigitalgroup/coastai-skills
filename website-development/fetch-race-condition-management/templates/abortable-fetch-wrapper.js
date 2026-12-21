/**
 * A reusable pattern for managing abortable fetch requests.
 * Use this to wrap your data-fetching logic in components that
 * trigger frequent updates (search, filters, etc.)
 *
 * Use it for reads. For writes such as auto-save, do not rely on aborting:
 * serialize saves or send a version number the server can reject.
 */
export function createAbortableFetch({ timeoutMs } = {}) {
  let currentController = null;

  /**
   * Performs an abortable fetch. Starting a new request aborts the previous one.
   * @param {string} url - The URL to fetch.
   * @param {Object} options - Standard fetch options.
   * @returns {Promise<Response|{aborted: true}>}
   */
  return async function (url, options = {}) {
    // 1. Abort any previous request managed by this instance
    if (currentController) {
      currentController.abort();
    }

    // 2. Create a new controller for the current request
    const controller = new AbortController();
    currentController = controller;

    // Optionally combine "superseded" with a deadline. A timeout rejects with
    // a TimeoutError, not an AbortError, so callers must handle both.
    const signal = timeoutMs
      ? AbortSignal.any([controller.signal, AbortSignal.timeout(timeoutMs)])
      : controller.signal;

    try {
      return await fetch(url, { ...options, signal });
    } catch (error) {
      // 3. Swallow only the planned abort (superseded by a newer request)
      if (error.name === 'AbortError') {
        return { aborted: true };
      }
      throw error; // TimeoutError, network errors, etc.
    } finally {
      // 4. Only clear the reference if no newer request replaced it
      if (currentController === controller) {
        currentController = null;
      }
    }
  };
}

// Example usage in a component:
/*
const safeFetch = createAbortableFetch({ timeoutMs: 8000 });

async function handleSearch(query) {
  try {
    const response = await safeFetch(`/api/search?q=${encodeURIComponent(query)}`);
    if (response.aborted) return; // Request was replaced by a newer one
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    // Reading the body can also reject with AbortError if a newer request
    // aborts this one mid-body.
    const data = await response.json();
    updateUI(data);
  } catch (error) {
    if (error.name === 'AbortError') return;
    if (error.name === 'TimeoutError') return showError('The search timed out.');
    showError(error);
  }
}
*/
