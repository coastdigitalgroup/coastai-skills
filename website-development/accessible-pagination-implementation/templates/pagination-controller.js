/**
 * PaginationController: A boilerplate for handling AJAX-based pagination
 * with focus management and ARIA state updates.
 *
 * Focus moves to the results heading (tabindex="-1"), whose text includes the
 * position, e.g. "Results, page 2 of 10". A live region is updated only when
 * focus stays on the pagination control (focusTarget: 'none'), so screen
 * readers never hear the same update twice.
 *
 * Expected markup: <button type="button" class="pagination-btn" data-page="2">
 * for page numbers and Previous/Next (with data-page set to their target).
 */
class PaginationController {
  constructor(options) {
    this.container = document.querySelector(options.containerSelector);
    this.nav = document.querySelector(options.navSelector);
    this.headingElement = options.headingSelector ? document.querySelector(options.headingSelector) : null;
    this.statusElement = options.statusSelector ? document.querySelector(options.statusSelector) : null;
    this.focusTarget = options.focusTarget || 'heading'; // 'heading' | 'none'
    this.onPageChange = options.onPageChange;

    this.init();
  }

  init() {
    this.nav.addEventListener('click', (e) => {
      const btn = e.target.closest('.pagination-btn');
      if (btn && !btn.hasAttribute('aria-current') && !btn.disabled) {
        const pageNum = Number(btn.dataset.page);
        this.handlePageChange(pageNum, btn);
      }
    });
  }

  async handlePageChange(pageNum, btn) {
    // 1. Trigger the data fetch (external logic)
    if (this.onPageChange) {
      this.container.setAttribute('aria-busy', 'true');

      try {
        // onPageChange renders the new results and may return the heading text
        await this.onPageChange(pageNum);

        // 2. Update ARIA states (aria-current on the matching page number)
        this.updateAriaState(pageNum);

        // 3. Reset busy state
        this.container.setAttribute('aria-busy', 'false');

        // 4. CRITICAL: Manage Focus (never leave it on a removed/stale control)
        if (this.focusTarget === 'heading' && this.headingElement) {
          // The heading text should include the position, e.g. "Results, page 2 of 10"
          this.headingElement.setAttribute('tabindex', '-1');
          this.headingElement.focus({ preventScroll: true });
        } else if (this.statusElement) {
          // Focus stays on the pagination control: announce via the live region instead
          this.statusElement.textContent = `Page ${pageNum} loaded.`;
        }

        // 5. Scroll to top of results
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.container.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });

      } catch (error) {
        console.error('Pagination failed:', error);
        this.container.setAttribute('aria-busy', 'false');
      }
    }
  }

  updateAriaState(pageNum) {
    // Only numbered buttons carry aria-current; Previous/Next have data-role="prev"/"next"
    this.nav.querySelectorAll('.pagination-btn').forEach(btn => {
      const isPageButton = !btn.dataset.role;
      if (isPageButton && Number(btn.dataset.page) === pageNum) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
  }
}

// Example usage:
/*
const pager = new PaginationController({
  containerSelector: '#results-grid',
  navSelector: '#pagination-nav',
  headingSelector: '#results-heading',
  statusSelector: '#sr-status', // used only when focusTarget is 'none'
  focusTarget: 'heading',
  onPageChange: async (page) => {
    const data = await fetch(`/api/items?page=${page}`).then(r => r.json());
    renderItems(data);
    document.querySelector('#results-heading').textContent = `Results, page ${page} of ${data.totalPages}`;
    // Also update Previous/Next data-page values and their disabled state here
  }
});
*/
