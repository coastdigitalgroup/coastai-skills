/**
 * AccessibleDatePicker - A WCAG 2.2 AA oriented custom calendar date picker
 * written in vanilla JavaScript.
 *
 * Follows the WAI-ARIA APG Date Picker Dialog pattern: a native <dialog>
 * opened with showModal() (top layer, inert background, Escape handling,
 * focus restoration) containing a role="grid" table navigated with a roving
 * tabindex.
 */
class AccessibleDatePicker {
  /**
   * @param {Object} config - Configuration object
   * @param {HTMLInputElement} config.inputElement - Target manual text input
   * @param {HTMLButtonElement} config.toggleButton - Trigger button for opening the calendar
   * @param {HTMLDialogElement} config.dialogElement - Native <dialog> containing the calendar
   * @param {HTMLElement} config.daysContainer - Tbody where day rows will render
   * @param {HTMLElement} config.titleElement - Heading showing month and year (e.g. h2)
   * @param {HTMLButtonElement} config.prevButton - Button to navigate to previous month
   * @param {HTMLButtonElement} config.nextButton - Button to navigate to next month
   * @param {HTMLElement} config.liveAnnouncer - Screen reader polite live region
   * @param {Date} [config.minDate] - Earliest selectable date (defaults to today)
   * @param {Date} [config.maxDate] - Latest selectable date (optional)
   * @param {string} [config.locale] - BCP 47 locale for spoken labels and the month heading
   * @param {Function} [config.onSelect] - Selection callback passing selected Date
   */
  constructor({
    inputElement,
    toggleButton,
    dialogElement,
    daysContainer,
    titleElement,
    prevButton,
    nextButton,
    liveAnnouncer,
    minDate = null,
    maxDate = null,
    locale = undefined,
    onSelect = null
  }) {
    this.input = inputElement;
    this.toggle = toggleButton;
    this.dialog = dialogElement;
    this.daysContainer = daysContainer;
    this.titleElement = titleElement;
    this.prevBtn = prevButton;
    this.nextBtn = nextButton;
    this.announcer = liveAnnouncer;

    this.minDate = new Date(minDate || new Date());
    this.minDate.setHours(0, 0, 0, 0);
    this.maxDate = maxDate ? new Date(maxDate) : null;
    if (this.maxDate) this.maxDate.setHours(0, 0, 0, 0);

    // Spoken labels ("Monday, October 16, 2023") and headings come from Intl
    this.fullDateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
    this.monthYearFormat = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
    this.onSelect = onSelect;

    this.currentViewDate = this.startOfMonth(new Date());
    this.selectedDate = null;
    this.focusedDate = null;

    this.init();
  }

  /**
   * Set up event listeners
   */
  init() {
    // Protect forms: buttons without a type default to submit
    [this.toggle, this.prevBtn, this.nextBtn].forEach(btn => {
      if (btn.getAttribute('type') !== 'button') btn.setAttribute('type', 'button');
    });

    this.toggle.setAttribute('aria-haspopup', 'dialog');
    this.toggle.setAttribute('aria-expanded', 'false');

    // Open the modal calendar
    this.toggle.addEventListener('click', () => this.openDialog());

    // Month Navigation (focus stays on the button, per the APG date picker dialog)
    this.prevBtn.addEventListener('click', () => this.changeMonth(-1));
    this.nextBtn.addEventListener('click', () => this.changeMonth(1));

    // Validation on native text input
    this.input.addEventListener('blur', () => this.validateInput());

    // Every close path (Escape via the native cancel event, backdrop, selection)
    // fires "close". The browser restores focus to the toggle that opened it.
    this.dialog.addEventListener('close', () => {
      this.toggle.setAttribute('aria-expanded', 'false');
      if (document.activeElement === document.body) this.toggle.focus();
    });

    // Light dismiss: closedby="any" where supported, click-on-backdrop fallback otherwise
    if (!this.dialog.hasAttribute('closedby')) this.dialog.setAttribute('closedby', 'any');
    this.dialog.addEventListener('click', (e) => {
      if ('closedBy' in HTMLDialogElement.prototype || e.target !== this.dialog) return;
      const r = this.dialog.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) this.closeDialog();
    });

    // Arrow keys inside the grid. Tab containment and Escape are native to showModal().
    this.daysContainer.addEventListener('keydown', (e) => this.handleGridKeyDown(e));
  }

  isDisabled(date) {
    return (this.minDate && date < this.minDate) || (this.maxDate && date > this.maxDate);
  }

  clampDate(date) {
    if (this.minDate && date < this.minDate) return new Date(this.minDate);
    if (this.maxDate && date > this.maxDate) return new Date(this.maxDate);
    return date;
  }

  openDialog() {
    if (this.dialog.open) return;

    // Parse current input field value or fall back to today (clamped to range)
    const parsed = this.parseDateString(this.input.value);
    if (parsed && !this.isDisabled(parsed)) {
      this.selectedDate = parsed;
      this.focusedDate = new Date(parsed);
    } else {
      this.focusedDate = this.clampDate(new Date(new Date().setHours(0, 0, 0, 0)));
    }
    this.currentViewDate = this.startOfMonth(this.focusedDate);
    this.renderCalendar();

    // Top layer, inert background, Escape closes
    this.dialog.showModal();
    this.toggle.setAttribute('aria-expanded', 'true');

    // Move focus to the roving tabindex day inside the grid
    this.focusActiveDay();
  }

  closeDialog() {
    if (this.dialog.open) this.dialog.close();
  }

  focusActiveDay() {
    const activeCell = this.daysContainer.querySelector('.day-btn[tabindex="0"]');
    if (activeCell) activeCell.focus();
  }

  changeMonth(offset) {
    this.focusedDate = this.clampDate(this.addMonths(this.focusedDate || this.currentViewDate, offset));
    this.currentViewDate = this.startOfMonth(this.focusedDate);

    this.renderCalendar();
    this.announceState(this.monthYearFormat.format(this.currentViewDate));
  }

  announceState(message) {
    if (this.announcer) {
      this.announcer.textContent = message;
    }
  }

  renderCalendar() {
    const year = this.currentViewDate.getFullYear();
    const month = this.currentViewDate.getMonth();

    this.titleElement.textContent = this.monthYearFormat.format(this.currentViewDate);

    // Get starting day index and total days count
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const prevMonthTotalDays = new Date(year, month, 0).getDate();

    this.daysContainer.innerHTML = '';

    let row = document.createElement('tr');
    row.setAttribute('role', 'row');

    // Previous month filler days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const prevDate = new Date(year, month - 1, prevMonthTotalDays - i);
      row.appendChild(this.createDayCell(prevDate, 'prev-month'));
    }

    // Current month days
    for (let day = 1; day <= totalDays; day++) {
      if (row.children.length === 7) {
        this.daysContainer.appendChild(row);
        row = document.createElement('tr');
        row.setAttribute('role', 'row');
      }
      row.appendChild(this.createDayCell(new Date(year, month, day), 'current-month'));
    }

    // Next month filler days
    let nextDayIndex = 1;
    while (row.children.length < 7) {
      const nextDate = new Date(year, month + 1, nextDayIndex++);
      row.appendChild(this.createDayCell(nextDate, 'next-month'));
    }
    this.daysContainer.appendChild(row);
  }

  createDayCell(date, monthType) {
    // The <td> keeps its implicit gridcell role; never put role="gridcell" on the button
    const td = document.createElement('td');

    const button = document.createElement('button');
    button.type = 'button';
    button.className = `day-btn ${monthType}`;
    button.textContent = date.getDate();
    button.dataset.date = this.formatDate(date);

    const isToday = this.isSameDay(date, new Date());
    const isSelected = this.selectedDate && this.isSameDay(date, this.selectedDate);
    const isFocused = monthType === 'current-month' && this.focusedDate && this.isSameDay(date, this.focusedDate);
    const isDisabled = this.isDisabled(date);

    if (isToday) {
      button.classList.add('today');
      button.setAttribute('aria-current', 'date');
    }

    // Spoken semantic label for screen reader compatibility
    let label = this.fullDateFormat.format(date);
    if (isDisabled) {
      // aria-disabled (not the disabled attribute): arrow keys can still land
      // here and the user hears why the date cannot be chosen
      label += ', unavailable';
      button.setAttribute('aria-disabled', 'true');
    }
    button.setAttribute('aria-label', label);

    // aria-selected is valid on the gridcell, not on a button
    td.setAttribute('aria-selected', isSelected ? 'true' : 'false');

    // Roving Tabindex management
    button.setAttribute('tabindex', isFocused ? '0' : '-1');

    button.addEventListener('click', () => this.selectDate(date));

    td.appendChild(button);
    return td;
  }

  selectDate(date) {
    if (this.isDisabled(date)) return; // Ignore activation of unavailable dates

    this.selectedDate = date;
    this.input.value = this.formatDate(date);
    this.input.removeAttribute('aria-invalid');

    // Trigger standard change event for framework watchers
    this.input.dispatchEvent(new Event('change', { bubbles: true }));

    this.closeDialog();

    if (this.onSelect) {
      this.onSelect(date);
    }
  }

  navigateToDate(targetDate) {
    // Apply boundary caps
    targetDate = this.clampDate(targetDate);
    this.focusedDate = new Date(targetDate);

    const needsRerender =
      targetDate.getMonth() !== this.currentViewDate.getMonth() ||
      targetDate.getFullYear() !== this.currentViewDate.getFullYear();

    if (needsRerender) {
      this.currentViewDate = this.startOfMonth(targetDate);
      this.renderCalendar();
      this.announceState(this.monthYearFormat.format(this.currentViewDate));
      this.focusActiveDay();
      return;
    }

    // In-place update of tabindex without a re-render
    this.daysContainer.querySelectorAll('.day-btn').forEach(btn => {
      btn.setAttribute('tabindex', '-1');
    });

    const targetBtn = this.daysContainer.querySelector(
      `.day-btn.current-month[data-date="${this.formatDate(targetDate)}"]`
    );
    if (targetBtn) {
      targetBtn.setAttribute('tabindex', '0');
      targetBtn.focus();
    }
  }

  handleGridKeyDown(e) {
    if (!e.target.classList.contains('day-btn')) return;

    let handled = true;
    let nextDate = new Date(this.focusedDate);

    switch (e.key) {
      case 'ArrowLeft':
        nextDate.setDate(nextDate.getDate() - 1);
        break;
      case 'ArrowRight':
        nextDate.setDate(nextDate.getDate() + 1);
        break;
      case 'ArrowUp':
        nextDate.setDate(nextDate.getDate() - 7);
        break;
      case 'ArrowDown':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
      case 'PageUp':
        nextDate = this.addMonths(nextDate, e.shiftKey ? -12 : -1);
        break;
      case 'PageDown':
        nextDate = this.addMonths(nextDate, e.shiftKey ? 12 : 1);
        break;
      case 'Home':
        nextDate.setDate(nextDate.getDate() - nextDate.getDay());
        break;
      case 'End':
        nextDate.setDate(nextDate.getDate() + (6 - nextDate.getDay()));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault(); // Also stops the synthetic click
        this.selectDate(this.focusedDate);
        return;
      default:
        handled = false;
    }

    if (handled) {
      e.preventDefault();
      this.navigateToDate(nextDate);
    }
  }

  validateInput() {
    const val = this.input.value.trim();
    if (val === '') {
      this.input.removeAttribute('aria-invalid');
      return;
    }

    const parsed = this.parseDateString(val);

    if (!parsed || this.isDisabled(parsed)) {
      this.input.setAttribute('aria-invalid', 'true');
    } else {
      this.input.removeAttribute('aria-invalid');
      this.selectedDate = parsed;
    }
  }

  startOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  // Add months, clamping to the last day when the target month is shorter
  addMonths(date, count) {
    const target = new Date(date.getFullYear(), date.getMonth() + count, 1);
    const daysInTarget = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(date.getDate(), daysInTarget));
    return target;
  }

  formatDate(date) {
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${mm}/${dd}/${yyyy}`;
  }

  parseDateString(str) {
    const parts = str.trim().split('/');
    if (parts.length !== 3) return null;

    const month = parseInt(parts[0], 10) - 1;
    const day = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);

    if (isNaN(month) || isNaN(day) || isNaN(year) || year < 1000 || year > 9999) {
      return null;
    }

    const testDate = new Date(year, month, day);
    if (testDate.getFullYear() === year && testDate.getMonth() === month && testDate.getDate() === day) {
      return testDate;
    }
    return null;
  }

  isSameDay(d1, d2) {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  }
}

// Export for portable consumption across ESM/CJS contexts
if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = AccessibleDatePicker;
} else {
  window.AccessibleDatePicker = AccessibleDatePicker;
}
