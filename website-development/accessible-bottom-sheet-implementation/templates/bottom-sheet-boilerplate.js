/**
 * Accessible & Gesture-Dismissible Bottom Sheet Controller
 * Boilerplate template for standard frontend applications
 *
 * Built on the native <dialog> element opened with showModal(). The browser
 * supplies the top layer, ::backdrop, an inert background (focus containment),
 * Escape handling, and focus restoration. This controller only adds the
 * pointer-driven drag-to-dismiss gesture and a few fallbacks.
 *
 * Expected markup:
 *
 *   <button type="button" class="js-open-sheet" aria-haspopup="dialog">Filter</button>
 *   <dialog id="bottom-sheet" class="sheet-panel" aria-labelledby="sheet-title" closedby="any">
 *     <div class="sheet-drag-handle" aria-hidden="true"><span class="sheet-drag-bar"></span></div>
 *     <header class="sheet-header">
 *       <h2 id="sheet-title" class="sheet-title">Filter Options</h2>
 *       <form method="dialog"><button class="sheet-close-btn" aria-label="Close filters">&times;</button></form>
 *     </header>
 *     <div class="sheet-content">...</div>
 *   </dialog>
 */
class AccessibleBottomSheet {
  /**
   * @param {Object} config
   * @param {string} config.dialogSelector - CSS selector for the <dialog class="sheet-panel"> element
   * @param {string} config.dragHandleSelector - CSS selector (inside the dialog) for the drag handle
   * @param {string} config.triggerSelector - CSS selector for the button(s) that open the sheet
   * @param {string} [config.closeSelector] - Extra close buttons that are not inside a <form method="dialog">
   * @param {number} [config.dismissThreshold=0.3] - Height ratio (0 to 1) past which a drag release dismisses
   * @param {number} [config.velocityThreshold=0.5] - Downward release velocity (px/ms) that dismisses
   * @param {number} [config.desktopBreakpoint=768] - Min width (px) at which dragging is disabled
   * @param {Function} [config.onOpen] - Callback executed after the sheet opens
   * @param {Function} [config.onClose] - Callback executed after the sheet closes (receives returnValue)
   */
  constructor({
    dialogSelector,
    dragHandleSelector,
    triggerSelector,
    closeSelector = null,
    dismissThreshold = 0.3,
    velocityThreshold = 0.5,
    desktopBreakpoint = 768,
    onOpen = null,
    onClose = null
  }) {
    this.dialog = document.querySelector(dialogSelector);
    this.dragHandle = this.dialog && dragHandleSelector
      ? this.dialog.querySelector(dragHandleSelector)
      : null;
    this.triggers = triggerSelector ? document.querySelectorAll(triggerSelector) : [];
    this.closeButtons = closeSelector ? document.querySelectorAll(closeSelector) : [];

    this.dismissThreshold = dismissThreshold;
    this.velocityThreshold = velocityThreshold;
    this.desktopQuery = window.matchMedia(`(min-width: ${desktopBreakpoint}px)`);
    this.onOpen = onOpen;
    this.onClose = onClose;

    // Drag state
    this.isDragging = false;
    this.startY = 0;
    this.deltaY = 0;
    this.lastY = 0;
    this.lastTime = 0;
    this.velocity = 0;
    this.frame = 0;
    this.lastTrigger = null;

    // Scope bindings
    this.open = this.open.bind(this);
    this.close = this.close.bind(this);
    this.handleCloseEvent = this.handleCloseEvent.bind(this);
    this.handleBackdropClick = this.handleBackdropClick.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleBreakpointChange = this.handleBreakpointChange.bind(this);

    if (this.dialog instanceof HTMLDialogElement) {
      this.init();
    } else {
      console.error('AccessibleBottomSheet: dialogSelector must match a <dialog> element.');
    }
  }

  init() {
    // Light dismiss (backdrop tap) where closedby is supported
    if (!this.dialog.hasAttribute('closedby')) {
      this.dialog.setAttribute('closedby', 'any');
    }

    this.triggers.forEach(trigger => {
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.addEventListener('click', this.open);
    });

    this.closeButtons.forEach(btn => btn.addEventListener('click', this.close));

    // Backdrop-tap fallback for browsers without closedby support
    this.dialog.addEventListener('click', this.handleBackdropClick);

    // Fires for every close path: close button, Escape, backdrop, drag dismiss
    this.dialog.addEventListener('close', this.handleCloseEvent);

    if (this.dragHandle) {
      this.dragHandle.addEventListener('pointerdown', this.handlePointerDown);
    }

    this.desktopQuery.addEventListener('change', this.handleBreakpointChange);
  }

  open(event) {
    if (this.dialog.open) return;

    this.lastTrigger = event && event.currentTarget instanceof HTMLElement
      ? event.currentTarget
      : document.activeElement;

    this.dialog.style.setProperty('--sheet-translate-y', '0px');

    // showModal() moves focus to [autofocus] or the first focusable element,
    // makes the rest of the page inert, and enables Escape to close.
    this.dialog.showModal();

    if (typeof this.onOpen === 'function') {
      this.onOpen();
    }
  }

  close(returnValue) {
    if (!this.dialog.open) return;
    this.dialog.close(typeof returnValue === 'string' ? returnValue : undefined);
  }

  handleCloseEvent() {
    this.cancelDrag();
    this.dialog.style.setProperty('--sheet-translate-y', '0px');

    // The browser restores focus to the previously focused element. If that
    // element was removed or re-rendered, focus lands on <body>; recover it.
    if (document.activeElement === document.body && this.lastTrigger && this.lastTrigger.isConnected) {
      this.lastTrigger.focus();
    }

    if (typeof this.onClose === 'function') {
      this.onClose(this.dialog.returnValue);
    }
  }

  handleBackdropClick(e) {
    if ('closedBy' in HTMLDialogElement.prototype) return; // native light dismiss handles it
    if (e.target !== this.dialog) return;

    // A click whose target is the dialog itself but lands outside its box is a ::backdrop click
    const rect = this.dialog.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left && e.clientX <= rect.right &&
      e.clientY >= rect.top && e.clientY <= rect.bottom;

    if (!inside) this.close();
  }

  /* ==========================================================================
     Pointer Gesture Handlers (Unifies Touch, Mouse & Stylus)
     ========================================================================== */
  handlePointerDown(e) {
    if (this.desktopQuery.matches) return; // No drag gesture on centered desktop modal
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    this.isDragging = true;
    this.startY = e.clientY;
    this.lastY = e.clientY;
    this.lastTime = e.timeStamp;
    this.deltaY = 0;
    this.velocity = 0;

    // Keep receiving move/up events even when the finger leaves the handle
    this.dragHandle.setPointerCapture(e.pointerId);
    this.dialog.classList.add('is-dragging'); // disables the CSS transition

    this.dragHandle.addEventListener('pointermove', this.handlePointerMove);
    this.dragHandle.addEventListener('pointerup', this.handlePointerUp);
    this.dragHandle.addEventListener('pointercancel', this.handlePointerUp);
  }

  handlePointerMove(e) {
    if (!this.isDragging) return;

    const rawDelta = e.clientY - this.startY;
    // Track downward drags 1:1; apply heavy resistance to upward drags
    this.deltaY = rawDelta > 0 ? rawDelta : rawDelta * 0.12;

    const dt = e.timeStamp - this.lastTime;
    if (dt > 0) {
      this.velocity = (e.clientY - this.lastY) / dt; // px/ms, positive = downward
    }
    this.lastY = e.clientY;
    this.lastTime = e.timeStamp;

    if (!this.frame) {
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        this.dialog.style.setProperty('--sheet-translate-y', `${this.deltaY}px`);
      });
    }
  }

  handlePointerUp(e) {
    if (!this.isDragging) return;

    const shouldDismiss =
      e.type === 'pointerup' &&
      (this.deltaY > this.dialog.offsetHeight * this.dismissThreshold ||
        this.velocity > this.velocityThreshold);

    if (this.dragHandle.hasPointerCapture(e.pointerId)) {
      this.dragHandle.releasePointerCapture(e.pointerId);
    }
    this.cancelDrag();

    if (shouldDismiss) {
      this.close(); // the :not([open]) CSS rule animates the exit
    } else {
      // Spring back with the CSS easing
      this.dialog.style.setProperty('--sheet-translate-y', '0px');
    }
  }

  cancelDrag() {
    this.isDragging = false;
    if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
    this.dialog.classList.remove('is-dragging');

    if (this.dragHandle) {
      this.dragHandle.removeEventListener('pointermove', this.handlePointerMove);
      this.dragHandle.removeEventListener('pointerup', this.handlePointerUp);
      this.dragHandle.removeEventListener('pointercancel', this.handlePointerUp);
    }
  }

  handleBreakpointChange() {
    // Crossing into the desktop layout mid-gesture: drop any drag offset
    this.cancelDrag();
    this.dialog.style.setProperty('--sheet-translate-y', '0px');
  }

  /**
   * Destroys instance, cleaning up all event listeners and state
   */
  destroy() {
    this.close();
    this.cancelDrag();

    this.triggers.forEach(trigger => trigger.removeEventListener('click', this.open));
    this.closeButtons.forEach(btn => btn.removeEventListener('click', this.close));
    this.dialog.removeEventListener('click', this.handleBackdropClick);
    this.dialog.removeEventListener('close', this.handleCloseEvent);

    if (this.dragHandle) {
      this.dragHandle.removeEventListener('pointerdown', this.handlePointerDown);
    }

    this.desktopQuery.removeEventListener('change', this.handleBreakpointChange);
  }
}

// Export for module support if required
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AccessibleBottomSheet;
}
