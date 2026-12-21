/**
 * AccessibleContextMenu.js
 * A lightweight, production-ready Vanilla JavaScript component for implementing
 * semantic, accessible, viewport-collision-aware custom context menus.
 *
 * Compliant with WAI-ARIA Menu and Menuitem specs, keyboard navigation (roving tabindex),
 * type-ahead, focus restoration, and touch long-press gestures.
 *
 * The menu element must carry popover="manual" so it opens in the top layer
 * (escaping parent overflow: hidden and z-index stacking) and stays hidden,
 * and unfocusable, while closed.
 *
 * Trigger elements should carry the .prevent-select class (see the CSS) so a
 * long-press does not start native text selection or the iOS callout.
 *
 * @example
 * import { AccessibleContextMenu } from './context-menu-boilerplate.js';
 *
 * const menu = new AccessibleContextMenu({
 *   menuElement: document.getElementById('my-context-menu'),
 *   triggerSelector: '.my-interactive-card',
 *   onAction: (action, targetEl) => {
 *     console.log(`Executed ${action} on`, targetEl);
 *   }
 * });
 */

export class AccessibleContextMenu {
  /**
   * @param {Object} options
   * @param {HTMLElement} options.menuElement - The container element with role="menu" and popover="manual"
   * @param {string} options.triggerSelector - Selector for triggering elements
   * @param {Function} [options.onAction] - Callback function called on item activation
   * @param {number} [options.longPressDuration=500] - Duration in ms for touch hold
   */
  constructor({ menuElement, triggerSelector, onAction, longPressDuration = 500 }) {
    this.menu = menuElement;
    this.triggerSelector = triggerSelector;
    this.onAction = onAction || (() => {});
    this.longPressDuration = longPressDuration;

    this.items = Array.from(this.menu.querySelectorAll('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]'));
    this.activeTrigger = null;
    this.currentIndex = 0;

    // Timer references for long-press
    this.touchTimer = null;
    this.touchStartCoords = null;

    // Bind Event Methods to Keep Context
    this.handleContextMenu = this.handleContextMenu.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleMenuKeyDown = this.handleMenuKeyDown.bind(this);
    this.handleMenuClick = this.handleMenuClick.bind(this);
    this.handleDocumentClick = this.handleDocumentClick.bind(this);
    this.handleTouchStart = this.handleTouchStart.bind(this);
    this.handleTouchMove = this.handleTouchMove.bind(this);
    this.handleTouchEnd = this.handleTouchEnd.bind(this);

    this.init();
  }

  init() {
    if (!this.menu) {
      console.error('AccessibleContextMenu: menuElement is required.');
      return;
    }

    // Set initial semantics. popover="manual" keeps the menu hidden until
    // showPopover() and promotes it to the top layer when open.
    this.menu.setAttribute('role', 'menu');
    if (!this.menu.hasAttribute('popover')) {
      this.menu.setAttribute('popover', 'manual');
    }
    this.menu.setAttribute('tabindex', '-1');

    this.items.forEach(item => {
      item.setAttribute('tabindex', '-1');
    });

    // Add listeners to document for event delegation on triggers
    document.addEventListener('contextmenu', this.handleContextMenu);
    document.addEventListener('keydown', this.handleKeyDown);
    document.addEventListener('click', this.handleDocumentClick);

    // Touch setup for mobile devices (iOS Safari does not fire contextmenu on long-press)
    document.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    document.addEventListener('touchmove', this.handleTouchMove, { passive: true });
    document.addEventListener('touchend', this.handleTouchEnd);
    document.addEventListener('touchcancel', this.handleTouchEnd);

    // Inner menu interaction listeners
    this.menu.addEventListener('keydown', this.handleMenuKeyDown);
    this.menu.addEventListener('click', this.handleMenuClick);
  }

  /**
   * Handle contextmenu click interception (Right-Click)
   */
  handleContextMenu(e) {
    const trigger = e.target.closest(this.triggerSelector);
    if (!trigger) {
      // Clicked outside triggers. If menu is open, dismiss it.
      if (!this.menu.contains(e.target)) {
        this.close();
      }
      return;
    }

    e.preventDefault();

    // Check if keyboard triggered (clientX/Y are 0 or centered)
    const isKeyboard = e.button === 0 || (e.clientX === 0 && e.clientY === 0);
    let posX = e.clientX;
    let posY = e.clientY;

    if (isKeyboard) {
      // Align bottom-left to target bounds
      const rect = trigger.getBoundingClientRect();
      posX = rect.left;
      posY = rect.bottom;
    }

    this.open(posX, posY, trigger);
  }

  /**
   * Shift+F10 keyboard shortcut fallback. Most browsers already fire
   * contextmenu for Shift+F10 and the Menu key (handled above); this covers
   * environments that do not, and preventDefault stops a duplicate event.
   */
  handleKeyDown(e) {
    if (e.shiftKey && e.key === 'F10') {
      const trigger = document.activeElement && document.activeElement.closest(this.triggerSelector);
      if (trigger) {
        e.preventDefault();
        const rect = trigger.getBoundingClientRect();
        this.open(rect.left, rect.bottom, trigger);
      }
    }
  }

  isOpen() {
    return this.menu.matches(':popover-open');
  }

  /**
   * Calculate collision-free coordinates. Call after showPopover() so the menu
   * has layout. The popover is position: fixed, so coordinates are
   * viewport-relative (clientX/clientY); do not add scroll offsets.
   */
  calculatePosition(x, y) {
    const menuWidth = this.menu.offsetWidth;
    const menuHeight = this.menu.offsetHeight;
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;

    let finalX = x;
    let finalY = y;

    // Boundary Overflow check: Right-side collision (flip left, clamp to edge)
    if (x + menuWidth > viewportWidth) {
      finalX = Math.max(0, x - menuWidth);
    }

    // Boundary Overflow check: Bottom-side collision (flip up, clamp to edge)
    if (y + menuHeight > viewportHeight) {
      finalY = Math.max(0, y - menuHeight);
    }

    return { x: finalX, y: finalY };
  }

  open(clientX, clientY, triggerElement) {
    // Guard against double opening (e.g. Android fires contextmenu on long-press too)
    if (this.isOpen()) {
      if (this.activeTrigger === triggerElement) return;
      this.menu.hidePopover();
    }

    this.activeTrigger = triggerElement;

    // Show first so the menu can be measured, then place it
    this.menu.showPopover();
    const coords = this.calculatePosition(clientX, clientY);
    this.menu.style.left = `${coords.x}px`;
    this.menu.style.top = `${coords.y}px`;

    // Roving Index focus initialization
    this.currentIndex = 0;
    this.items.forEach((item, idx) => {
      item.setAttribute('tabindex', idx === 0 ? '0' : '-1');
    });

    // Move focus onto the first item (WAI-ARIA Menu requirement)
    if (this.items.length > 0) {
      this.items[0].focus();
    }
  }

  close({ restoreFocus = true } = {}) {
    if (!this.isOpen()) return;

    this.menu.hidePopover();

    this.items.forEach(item => {
      item.setAttribute('tabindex', '-1');
    });

    // Restore Focus back to Trigger Element
    if (this.activeTrigger && restoreFocus) {
      this.activeTrigger.focus();
    }
    this.activeTrigger = null;
  }

  /**
   * Roving Index Keyboard Handler inside Open Menu
   */
  handleMenuKeyDown(e) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.moveFocus(1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.moveFocus(-1);
        break;
      case 'Home':
        e.preventDefault();
        this.currentIndex = 0;
        this.focusCurrentItem();
        break;
      case 'End':
        e.preventDefault();
        this.currentIndex = this.items.length - 1;
        this.focusCurrentItem();
        break;
      case 'Escape':
        e.preventDefault();
        this.close();
        break;
      case 'Tab':
        // Menus are not modal (WAI-ARIA APG): Tab closes the menu and focus returns to the trigger
        e.preventDefault();
        this.close();
        break;
      default:
        // Type-ahead: jump to the next item whose label starts with the typed character
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          this.focusByChar(e.key);
        }
    }
  }

  focusByChar(char) {
    const lower = char.toLowerCase();
    for (let i = 1; i <= this.items.length; i++) {
      const index = (this.currentIndex + i) % this.items.length;
      const label = this.items[index].querySelector('.menuitem-label') || this.items[index];
      if (label.textContent.trim().toLowerCase().startsWith(lower)) {
        this.items[this.currentIndex].setAttribute('tabindex', '-1');
        this.currentIndex = index;
        this.focusCurrentItem();
        return;
      }
    }
  }

  moveFocus(direction) {
    if (this.items.length === 0) return;
    this.items[this.currentIndex].setAttribute('tabindex', '-1');
    this.currentIndex = (this.currentIndex + direction + this.items.length) % this.items.length;
    this.focusCurrentItem();
  }

  focusCurrentItem() {
    const activeItem = this.items[this.currentIndex];
    if (activeItem) {
      activeItem.setAttribute('tabindex', '0');
      activeItem.focus();
    }
  }

  /**
   * Menuitem activation click router
   */
  handleMenuClick(e) {
    const item = e.target.closest('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]');
    if (!item) return;

    const action = item.getAttribute('data-action');
    if (action) {
      this.onAction(action, this.activeTrigger);
    }
    this.close();
  }

  /**
   * Dismiss context menu on out-clicks
   */
  handleDocumentClick(e) {
    if (this.isOpen() && !this.menu.contains(e.target)) {
      // Do not pull focus back from whatever the user just clicked
      this.close({ restoreFocus: false });
    }
  }

  // --- Mobile Touch Gesture Handlers (Long-Press) ---

  handleTouchStart(e) {
    const trigger = e.target.closest(this.triggerSelector);
    if (!trigger) return;

    const touch = e.touches[0];
    this.touchStartCoords = { x: touch.clientX, y: touch.clientY };

    // Setup Timer to open menu after delay. Calling preventDefault() here would
    // have no effect (the touchstart event has already been dispatched); the
    // .prevent-select CSS class suppresses native selection and the iOS callout.
    this.touchTimer = setTimeout(() => {
      this.touchTimer = null;
      this.open(touch.clientX, touch.clientY, trigger); // open() skips if Android already opened it
    }, this.longPressDuration);
  }

  handleTouchMove(e) {
    if (!this.touchStartCoords) return;

    const touch = e.touches[0];
    const diffX = Math.abs(touch.clientX - this.touchStartCoords.x);
    const diffY = Math.abs(touch.clientY - this.touchStartCoords.y);

    // If swipe travel is greater than 10px, prioritize page scroll and discard timer
    if (diffX > 10 || diffY > 10) {
      this.cancelTouchTimer();
    }
  }

  handleTouchEnd() {
    this.cancelTouchTimer();
  }

  cancelTouchTimer() {
    if (this.touchTimer) {
      clearTimeout(this.touchTimer);
      this.touchTimer = null;
    }
    this.touchStartCoords = null;
  }

  /**
   * Perform garbage collection, releasing all registered listeners
   */
  destroy() {
    document.removeEventListener('contextmenu', this.handleContextMenu);
    document.removeEventListener('keydown', this.handleKeyDown);
    document.removeEventListener('click', this.handleDocumentClick);

    document.removeEventListener('touchstart', this.handleTouchStart);
    document.removeEventListener('touchmove', this.handleTouchMove);
    document.removeEventListener('touchend', this.handleTouchEnd);
    document.removeEventListener('touchcancel', this.handleTouchEnd);

    this.menu.removeEventListener('keydown', this.handleMenuKeyDown);
    this.menu.removeEventListener('click', this.handleMenuClick);

    this.close({ restoreFocus: false });
    this.cancelTouchTimer();
    this.items = [];
    this.activeTrigger = null;
  }
}
