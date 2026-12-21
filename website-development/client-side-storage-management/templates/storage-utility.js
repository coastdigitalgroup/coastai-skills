/**
 * StorageManager.js
 * A robust wrapper for localStorage with JSON support, error handling,
 * and Time-To-Live (TTL) expiration.
 */

/**
 * Quota errors are reported differently across engines (name or legacy code).
 * @param {unknown} error
 * @returns {boolean}
 */
function isQuotaError(error) {
  return error instanceof DOMException && (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' || // Older Firefox
    error.code === 22 ||
    error.code === 1014
  );
}

const StorageManager = {
  /**
   * Set a value in storage
   * @param {string} key - The key to store the value under
   * @param {any} value - The value to store (will be JSON stringified)
   * @param {number} ttl - Time to live in milliseconds (optional)
   * @returns {boolean} - Success or failure (callers must handle false: the data was NOT saved)
   */
  set(key, value, ttl = null) {
    const payload = {
      data: value,
      expiry: ttl ? Date.now() + ttl : null,
    };

    let stringified;
    try {
      stringified = JSON.stringify(payload);
    } catch (error) {
      // Circular structures and BigInt values cannot be serialized
      console.error('StorageManager Error (serialize):', error);
      return false;
    }

    try {
      localStorage.setItem(key, stringified);
      return true;
    } catch (error) {
      if (isQuotaError(error)) {
        console.warn('StorageManager: Quota exceeded. Attempting to clear expired items...');
        this.clearExpired();
        // Try again once after clearing expired with the same payload
        try {
          localStorage.setItem(key, stringified);
          return true;
        } catch (retryError) {
          console.error('StorageManager: Still exceeding quota after cleanup.');
        }
      }
      console.error('StorageManager Error (set):', error);
      return false;
    }
  },

  /**
   * Get a value from storage
   * @param {string} key - The key to retrieve
   * @param {any} defaultValue - Value to return if key not found or expired
   * @returns {any}
   */
  get(key, defaultValue = null) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return defaultValue;

      const payload = JSON.parse(raw);

      // Check for expiration
      if (payload.expiry && Date.now() > payload.expiry) {
        this.remove(key);
        return defaultValue;
      }

      // Values not written by StorageManager are returned as parsed. Either way,
      // validate the shape before use: storage is user-editable, untrusted input.
      if (payload && typeof payload === 'object' && 'data' in payload) {
        return payload.data;
      }
      return payload;
    } catch (error) {
      console.error('StorageManager Error (get):', error);
      return defaultValue;
    }
  },

  /**
   * Remove an item from storage
   * @param {string} key
   */
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error('StorageManager Error (remove):', error);
    }
  },

  /**
   * Clear all items in storage
   */
  clear() {
    try {
      localStorage.clear();
    } catch (error) {
      console.error('StorageManager Error (clear):', error);
    }
  },

  /**
   * Iterates through all storage and removes expired items
   */
  clearExpired() {
    try {
      // Collect keys first to avoid mutation issues while iterating
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        keys.push(localStorage.key(i));
      }

      keys.forEach(key => {
        this.get(key); // The get method naturally purges expired items
      });
    } catch (error) {
      // Accessing localStorage itself can throw a SecurityError when storage is blocked
      console.error('StorageManager Error (clearExpired):', error);
    }
  },

  /**
   * Keep state in sync across tabs. The `storage` event fires in every other
   * same-origin tab, never in the tab that made the change.
   * @param {string} key - The key to watch
   * @param {(value: any) => void} callback - Receives the new value (null when removed or expired)
   * @returns {() => void} - Unsubscribe function
   */
  subscribe(key, callback) {
    const handler = (event) => {
      if (event.storageArea !== localStorage) return;
      // event.key is null when another tab called clear()
      if (event.key !== null && event.key !== key) return;
      callback(event.newValue === null ? null : this.get(key));
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  },

  /**
   * Checks if storage is available
   * @returns {boolean}
   */
  isAvailable() {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (e) {
      return false;
    }
  }
};

export default StorageManager;
