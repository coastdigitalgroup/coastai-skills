# Carousel Accessibility & Performance Guide

## The ARIA Pattern

Following the WAI-ARIA Authoring Practices (APG) Carousel pattern, the carousel
container is a labelled region (a `<section>` with `aria-label`, or
`role="region"`), which also exposes it as a landmark.

### Essential Roles

- **`aria-roledescription="carousel"`**: Tells the screen reader this is a
  carousel, not just a generic section.
- **`aria-roledescription="slide"`**: Tells the screen reader each item is a
  slide.

### Live Regions

A common mistake is making the entire carousel an `aria-live` region. This
causes the screen reader to announce _everything_ in the slide every time it
changes, which is overwhelming. **Better approach:** Use a dedicated, visually
hidden live region that only announces the status (e.g., "Slide 2 of 5").

## Focus Management with IntersectionObserver

Traditional carousels often leave links inside off-screen slides in the tab
order. This means a keyboard user might have to press `Tab` 10 times to get
through a 3-item carousel if each slide has multiple links, even if the slides
aren't visible.

**The Solution (button-driven carousels, one slide shown at a time):** Use
`IntersectionObserver` (threshold around `0.5`) to detect when a slide is
mostly visible, and toggle the `inert` attribute.

- **Visible:** Remove `inert` from the slide.
- **Hidden:** Set `inert` on the slide. `inert` removes the slide and all of
  its descendants from the tab order and the accessibility tree.

Avoid the older pattern of `aria-hidden="true"` plus `tabindex="-1"` on each
link: `aria-hidden` alone leaves children tabbable, and per-link `tabindex`
misses any focusable element you did not enumerate.

**Free-scrolling scroll-snap carousels:** Leave slides reachable. Tabbing to a
link in an off-screen slide scrolls it into view natively; making it inert
would hide content that touch and screen reader users can scroll to.

## Performance: Scroll Snap vs. JS Animation

### Why CSS Scroll Snap?

1. **Main Thread Freedom:** Scrolling (including snapping) is generally handled
   off the main thread by the browser, so it stays smooth even when the main
   thread is busy.
2. **Touch Native:** It respects the user's native touch physics (momentum,
   friction).
3. **No Jank:** It prevents the "stutter" often seen in JS-driven animations on
   low-powered devices.

### Lazy Loading

Only the first visible slide(s) should have high-priority images.

- Slide 1: `<img src="..." fetchpriority="high">` (only if it is the page's LCP image)
- Slide 2+: `<img src="..." loading="lazy">`

## Accessibility of Pagination Dots

Pagination dots are often implemented as small divs or spans. To be accessible:

1. They **must** be `<button>` elements.
2. They **must** have a label (e.g., `aria-label="Go to slide 1"`).
3. The active dot **must** be identified with `aria-current="true"`.
4. They should be large enough to be easily clickable/tappable (min 24px,
   ideally 44px with padding).
