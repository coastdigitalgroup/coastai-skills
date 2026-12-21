/**
 * AccessibleDragAndDrop: A portable, lightweight vanilla JS class for
 * implementing keyboard, mouse, touch, and single-pointer (move button)
 * reordering on standard lists.
 *
 * Expected markup per item:
 *
 *   <li class="dnd-item" id="item-1">
 *     <button type="button" class="dnd-handle" aria-pressed="false"
 *             aria-label="Reorder Task A" aria-describedby="dnd-instructions">...</button>
 *     <span class="dnd-content">Task A</span>
 *     <button type="button" data-move="up" aria-label="Move Task A up">...</button>
 *     <button type="button" data-move="down" aria-label="Move Task A down">...</button>
 *   </li>
 *
 * The Move up / Move down buttons are the single-pointer alternative to
 * dragging required by WCAG 2.2 SC 2.5.7 (Dragging Movements). Keyboard
 * reordering alone does not satisfy it.
 */
class AccessibleDragAndDrop {
  /**
   * @param {Object} options
   * @param {string} options.listSelector - Selector for the list container (ul or ol)
   * @param {string} options.itemSelector - Selector for individual list items
   * @param {string} options.handleSelector - Selector for the grab handle button inside items
   * @param {string} options.announcerId - ID of an offscreen element with aria-live="assertive"
   * @param {Function} [options.onReorder] - Callback on list reordering completion
   */
  constructor({
    listSelector,
    itemSelector,
    handleSelector,
    announcerId,
    onReorder = () => {}
  }) {
    this.list = document.querySelector(listSelector);
    if (!this.list) {
      console.warn(`[AccessibleDragAndDrop] Container "${listSelector}" not found.`);
      return;
    }

    this.itemSelector = itemSelector;
    this.handleSelector = handleSelector;
    this.onReorder = onReorder;

    // Retrieve or create offscreen live announcer
    this.announcer = document.getElementById(announcerId);
    if (!this.announcer) {
      this.announcer = document.createElement('div');
      this.announcer.id = announcerId;
      this.announcer.className = 'sr-only';
      this.announcer.setAttribute('aria-live', 'assertive');
      this.announcer.setAttribute('aria-atomic', 'true');
      document.body.appendChild(this.announcer);
    }

    this.activeItem = null;
    this.grabbedIndex = -1;
    this.originalOrder = [];
    this.isMovingNode = false; // Guards focusout while the DOM is being rearranged

    // Drag-over styling classes
    this.grabbedClass = 'is-grabbed';
    this.dragOverTopClass = 'drag-over-top';
    this.dragOverBottomClass = 'drag-over-bottom';

    this.initKeyboard();
    this.initMoveButtons();
    this.initNativeDrag();
    this.initTouchDrag();
  }

  /**
   * Post assertive feedback to assistive technologies.
   * @param {string} text
   */
  announce(text) {
    this.announcer.textContent = '';
    // Small timeout ensures screen readers register the text node replacement
    setTimeout(() => {
      this.announcer.textContent = text;
    }, 50);
  }

  getItems() {
    return Array.from(this.list.querySelectorAll(`:scope > ${this.itemSelector}`));
  }

  getItemName(item) {
    // Attempt to read the handle's aria-label, fallback to inner text content
    const handle = item.querySelector(this.handleSelector);
    if (handle && handle.getAttribute('aria-label')) {
      return handle.getAttribute('aria-label').replace(/^Reorder\s*/i, '');
    }
    return item.textContent.replace(/\s+/g, ' ').trim();
  }

  getCurrentIndex(item) {
    return this.getItems().indexOf(item);
  }

  /**
   * Move a node to a new index while keeping keyboard focus on `focusTarget`.
   * DOM moves can blur the moved element, so focus is restored explicitly.
   */
  moveNode(item, toIndex, focusTarget) {
    const items = this.getItems();
    const fromIndex = items.indexOf(item);
    if (toIndex < 0 || toIndex >= items.length || toIndex === fromIndex) return false;

    const target = items[toIndex];
    this.isMovingNode = true;
    if (toIndex > fromIndex) {
      this.list.insertBefore(item, target.nextSibling);
    } else {
      this.list.insertBefore(item, target);
    }
    if (focusTarget) focusTarget.focus();
    this.isMovingNode = false;
    return true;
  }

  // --- KEYBOARD ORCHESTRATION ---
  initKeyboard() {
    this.list.addEventListener('keydown', (e) => {
      const handle = e.target.closest(this.handleSelector);
      if (!handle) return;

      const item = handle.closest(this.itemSelector);
      const items = this.getItems();
      const currentIndex = items.indexOf(item);

      switch (e.key) {
        case ' ': // Spacebar
        case 'Enter':
          e.preventDefault();
          this.toggleKeyboardGrab(item, handle);
          break;

        case 'ArrowDown':
        case 'ArrowRight':
          e.preventDefault();
          if (this.activeItem) {
            this.moveKeyboardItem(currentIndex + 1);
          } else {
            this.focusHandleAt(currentIndex + 1);
          }
          break;

        case 'ArrowUp':
        case 'ArrowLeft':
          e.preventDefault();
          if (this.activeItem) {
            this.moveKeyboardItem(currentIndex - 1);
          } else {
            this.focusHandleAt(currentIndex - 1);
          }
          break;

        case 'Escape':
          if (this.activeItem) {
            e.preventDefault();
            this.cancelKeyboardReorder();
          }
          break;
      }
    });

    // Tab away, click elsewhere, or any other blur drops the item where it is,
    // so nothing is left in a grabbed state
    this.list.addEventListener('focusout', (e) => {
      if (!this.activeItem || this.isMovingNode) return;
      const handle = this.activeItem.querySelector(this.handleSelector);
      if (e.target === handle && e.relatedTarget !== handle) {
        this.toggleKeyboardGrab(this.activeItem, handle);
      }
    });
  }

  focusHandleAt(index) {
    const items = this.getItems();
    if (index < 0 || index >= items.length) return;
    const handle = items[index].querySelector(this.handleSelector);
    if (handle) handle.focus();
  }

  toggleKeyboardGrab(item, handle) {
    const isGrabbed = handle.getAttribute('aria-pressed') === 'true';
    const index = this.getCurrentIndex(item);

    if (!isGrabbed) {
      // Begin reorder mode
      this.activeItem = item;
      this.grabbedIndex = index;
      this.originalOrder = this.getItems();

      item.classList.add(this.grabbedClass);
      handle.setAttribute('aria-pressed', 'true');

      this.announce(
        `Grabbed ${this.getItemName(item)}. Position ${index + 1} of ${this.originalOrder.length}. Use Up and Down arrows to move, Space to drop, Escape to cancel.`
      );
    } else {
      // Drop item
      this.activeItem = null;
      item.classList.remove(this.grabbedClass);
      handle.setAttribute('aria-pressed', 'false');

      this.announce(
        `Dropped ${this.getItemName(item)}. New position: ${index + 1} of ${this.getItems().length}.`
      );
      this.emitReorder();
    }
  }

  moveKeyboardItem(toIndex) {
    const item = this.activeItem;
    const handle = item.querySelector(this.handleSelector);
    if (this.moveNode(item, toIndex, handle)) {
      this.announce(`Moved ${this.getItemName(item)} to position ${toIndex + 1} of ${this.getItems().length}.`);
    }
  }

  cancelKeyboardReorder() {
    if (!this.activeItem) return;

    const item = this.activeItem;
    const handle = item.querySelector(this.handleSelector);

    // Restore the original order without destroying nodes
    this.isMovingNode = true;
    this.originalOrder.forEach(node => this.list.appendChild(node));
    if (handle) handle.focus();
    this.isMovingNode = false;

    item.classList.remove(this.grabbedClass);
    if (handle) handle.setAttribute('aria-pressed', 'false');

    this.announce(`Reordering canceled. ${this.getItemName(item)} returned to position ${this.grabbedIndex + 1} of ${this.originalOrder.length}.`);

    this.activeItem = null;
    this.originalOrder = [];
  }

  // --- SINGLE-POINTER ALTERNATIVE (WCAG 2.2 SC 2.5.7) ---
  initMoveButtons() {
    this.list.addEventListener('click', (e) => {
      const button = e.target.closest('[data-move]');
      if (!button) return;

      const item = button.closest(this.itemSelector);
      const index = this.getCurrentIndex(item);
      const toIndex = button.dataset.move === 'up' ? index - 1 : index + 1;

      if (this.moveNode(item, toIndex, button)) {
        this.announce(`Moved ${this.getItemName(item)} to position ${toIndex + 1} of ${this.getItems().length}.`);
        this.emitReorder();
      }
    });
  }

  // --- MOUSE: NATIVE HTML5 DRAG AND DROP ---
  initNativeDrag() {
    let draggedItem = null;
    let dragOverItem = null;

    // Make the handle the draggable node, so drags can only start from it
    // (dragstart's target is the draggable element, never a descendant)
    this.list.querySelectorAll(this.handleSelector).forEach(handle => {
      handle.setAttribute('draggable', 'true');
    });

    this.list.addEventListener('dragstart', (e) => {
      const handle = e.target.closest(this.handleSelector);
      if (!handle) return;

      draggedItem = handle.closest(this.itemSelector);
      if (!draggedItem) return;

      draggedItem.classList.add(this.grabbedClass);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', draggedItem.id || '');
      // Show the whole row as the drag image, not just the handle
      e.dataTransfer.setDragImage(draggedItem, 16, 16);

      this.announce(`Started dragging ${this.getItemName(draggedItem)}.`);
    });

    this.list.addEventListener('dragover', (e) => {
      if (!draggedItem) return;
      e.preventDefault(); // Allows drop to register
      const currentOverItem = e.target.closest(this.itemSelector);
      if (!currentOverItem || currentOverItem === draggedItem) return;

      if (dragOverItem && dragOverItem !== currentOverItem) {
        dragOverItem.classList.remove(this.dragOverTopClass, this.dragOverBottomClass);
      }

      dragOverItem = currentOverItem;

      // One rect read per dragover target is acceptable; avoid reading every item
      const rect = dragOverItem.getBoundingClientRect();
      const isTopHalf = e.clientY - rect.top < rect.height / 2;

      dragOverItem.classList.toggle(this.dragOverTopClass, isTopHalf);
      dragOverItem.classList.toggle(this.dragOverBottomClass, !isTopHalf);
    });

    this.list.addEventListener('dragleave', (e) => {
      const item = e.target.closest(this.itemSelector);
      if (item && !item.contains(e.relatedTarget)) {
        item.classList.remove(this.dragOverTopClass, this.dragOverBottomClass);
      }
    });

    this.list.addEventListener('drop', (e) => {
      e.preventDefault();
      if (!draggedItem || !dragOverItem) return;

      const insertBeforeTarget = dragOverItem.classList.contains(this.dragOverTopClass);

      if (insertBeforeTarget) {
        this.list.insertBefore(draggedItem, dragOverItem);
      } else {
        this.list.insertBefore(draggedItem, dragOverItem.nextSibling);
      }

      const finalIndex = this.getCurrentIndex(draggedItem);
      this.announce(`Dropped ${this.getItemName(draggedItem)}. New position: ${finalIndex + 1} of ${this.getItems().length}.`);
      this.emitReorder();
    });

    // Always clean up, even if the drag was canceled or dropped outside
    this.list.addEventListener('dragend', () => {
      if (draggedItem) {
        draggedItem.classList.remove(this.grabbedClass);
      }
      this.getItems().forEach(item => {
        item.classList.remove(this.dragOverTopClass, this.dragOverBottomClass);
      });
      draggedItem = null;
      dragOverItem = null;
    });
  }

  // --- TOUCH: POINTER EVENTS ---
  // Native DnD on touch screens is inconsistent, so touch drags use Pointer
  // Events. The handle needs `touch-action: none` in CSS.
  initTouchDrag() {
    let touchItem = null;
    let startIndex = -1;

    this.list.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      const handle = e.target.closest(this.handleSelector);
      if (!handle) return;

      touchItem = handle.closest(this.itemSelector);
      startIndex = this.getCurrentIndex(touchItem);
      handle.setPointerCapture(e.pointerId);
      touchItem.classList.add(this.grabbedClass);
    });

    this.list.addEventListener('pointermove', (e) => {
      if (!touchItem || e.pointerType !== 'touch') return;

      // Find the sibling under the finger and move the dragged item past it
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const overItem = under && under.closest(this.itemSelector);
      if (!overItem || overItem === touchItem || overItem.parentElement !== this.list) return;

      this.moveNode(touchItem, this.getCurrentIndex(overItem), null);
    });

    const endTouch = (e) => {
      if (!touchItem || e.pointerType !== 'touch') return;
      touchItem.classList.remove(this.grabbedClass);

      const finalIndex = this.getCurrentIndex(touchItem);
      if (finalIndex !== startIndex) {
        this.announce(`Dropped ${this.getItemName(touchItem)}. New position: ${finalIndex + 1} of ${this.getItems().length}.`);
        this.emitReorder();
      }
      touchItem = null;
    };

    this.list.addEventListener('pointerup', endTouch);
    this.list.addEventListener('pointercancel', endTouch);
  }

  emitReorder() {
    const finalItemsArray = this.getItems();
    const indexMap = finalItemsArray.map((item, index) => ({
      id: item.id || null,
      index,
      name: this.getItemName(item)
    }));
    this.onReorder(finalItemsArray, indexMap);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AccessibleDragAndDrop;
}
