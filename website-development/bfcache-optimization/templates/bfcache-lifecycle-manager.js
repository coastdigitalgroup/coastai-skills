/**
 * Bfcache Lifecycle Manager Template
 *
 * This template provides a robust structure for managing the complete
 * lifecycle of a page in a way that is compatible with the Back/Forward Cache.
 * It replaces the deprecated 'unload' event with 'pagehide' and 'visibilitychange'.
 */

const BfcacheLifecycleManager = {
  // Configuration
  config: {
    refreshInterval: 60000, // 1 minute
  },

  // State
  state: {
    activeConnections: [],
    refreshTimerId: null,
  },

  /**
   * Initialize the manager
   */
  init() {
    this.setupListeners();
    this.onInitialLoad();
  },

  /**
   * Setup event listeners for the complete lifecycle
   */
  setupListeners() {
    // 1. Handle Restoration and Initial Load
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) {
        this.onRestoredFromCache();
      } else {
        // Initial load is handled by init()/onInitialLoad(); pageshow also
        // fires here with persisted === false, so do not repeat that work.
      }
    });

    // 2. Handle Cleanup when Navigating Away
    // Replaces 'unload' - ensures bfcache eligibility
    window.addEventListener('pagehide', (event) => {
      this.onNavigateAway(event.persisted);
    });

    // 3. Handle Visibility Changes (Tab switching)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.onTabHidden();
      } else {
        this.onTabVisible();
      }
    });
  },

  /**
   * Logic for when the page first loads
   */
  onInitialLoad() {
    console.log('Manager initialized: Initial load');
    this.startActiveProcesses();
    this.resumeTimers();
  },

  /**
   * Logic for when the page is restored from bfcache
   */
  onRestoredFromCache() {
    console.log('Manager: Page restored from bfcache');
    // 1. Re-establish connections (WebSockets, etc.)
    this.startActiveProcesses();

    // 2. Refresh stale data. JavaScript was frozen in the cache, so also
    //    recompute anything based on elapsed time.
    this.refreshStaleContent();
    this.resumeTimers();

    // 3. Optional: Sync analytics for the back/forward navigation
    this.trackNavigation('back-forward');
  },

  /**
   * Logic for when the user is leaving the page
   * @param {boolean} isCaching - true if the page is entering bfcache
   */
  onNavigateAway(isCaching) {
    console.log(`Manager: Navigating away. Entering cache: ${isCaching}`);

    // 1. Close active connections to save server resources
    //    (open connections can also block bfcache in some browsers)
    this.stopActiveProcesses();
    this.pauseTimers();

    // Note: If isCaching is false, the page is being destroyed.
    // Data is saved in onTabHidden: visibilitychange to 'hidden' fires before
    // pagehide and is the last event mobile browsers reliably deliver.
  },

  /**
   * Logic for backgrounding the tab (also fires before navigating away)
   */
  onTabHidden() {
    // Save user data while it is still reliable to do so
    this.saveUserProgress();
    // Pause non-essential animations or intervals
    this.pauseTimers();
  },

  /**
   * Logic for foregrounding the tab
   */
  onTabVisible() {
    this.resumeTimers();
  },

  // Helper Methods (Implementation Specific)

  startActiveProcesses() {
    // Example: Initialize a WebSocket
    // const socket = new WebSocket('ws://example.com');
    // this.state.activeConnections.push(socket);
  },

  stopActiveProcesses() {
    // Example: Clean up connections
    this.state.activeConnections.forEach(conn => conn.close());
    this.state.activeConnections = [];
  },

  pauseTimers() {
    clearInterval(this.state.refreshTimerId);
    this.state.refreshTimerId = null;
  },

  resumeTimers() {
    if (this.state.refreshTimerId !== null) return; // Already running
    this.state.refreshTimerId = setInterval(
      () => this.refreshStaleContent(),
      this.config.refreshInterval
    );
  },

  refreshStaleContent() {
    // Perform fetch() calls for critical UI state
  },

  trackNavigation(type) {
    // Custom analytics logic
  },

  saveUserProgress() {
    // Use navigator.sendBeacon (or fetch with keepalive: true) for final small pings
    // navigator.sendBeacon('/api/save-state', JSON.stringify({ ... }));
  }
};

// Start the manager
BfcacheLifecycleManager.init();
