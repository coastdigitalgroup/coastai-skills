---
name: third-party-embed-optimization
description:
  Optimize the loading and execution of third-party embeds (YouTube, Maps, Chat)
  using facades and lazy-loading to improve Core Web Vitals.
---

# Third-Party Embed Optimization

## Purpose

The Third-Party Embed Optimization skill provides a protocol for reducing the
performance impact of heavy third-party widgets. By replacing immediate iFrame
loading with "facades" (static previews) or intersection-based loading,
websites can significantly reduce Total Blocking Time (TBT), Largest Contentful
Paint (LCP), and network payload without losing functionality.

## Use Cases

- **Video Players:** YouTube, Vimeo, or Wistia embeds that load MBs of JS.
- **Maps:** Google Maps or Mapbox iFrames that block the main thread.
- **Customer Support:** Chat bubbles (Intercom, Drift, Zendesk) that aren't
  needed until a user interacts.
- **Social Feeds:** Twitter/X or Instagram embeds that pull in massive
  dependencies.

## When NOT to Use

- **Critical Content:** If the embed is the primary content above the fold and
  immediate playback/interaction is the core user intent (e.g., a video-only
  landing page).
- **Lightweight Scripts:** If the third-party script is truly minimal (rare for
  UI widgets) and already optimized.
- **Tracking/Analytics:** This skill is for UI-based embeds; non-visual
  tracking scripts should be managed via Tag Managers or specialized loading
  patterns.

## Inputs

1. **Embed Source:** The original iFrame or `<script>` snippet provided by the
   vendor.
2. **Interaction Trigger:** How should the full embed be loaded? (e.g., Click,
   Hover, or Scroll into view).
3. **Placeholder Assets:** A thumbnail image, icon, or CSS-based preview that
   resembles the final widget.

## Outputs

1. **Facade Component:** A lightweight HTML/CSS structure that mimics the
   third-party widget.
2. **Lazy-Loading Logic:** JavaScript that swaps the facade for the real embed
   upon the specified trigger.
3. **Resource Hints:** `<link rel="preconnect">` or `dns-prefetch` tags to warm
   up connections to third-party domains.

## Workflow

### 1. Audit the Cost

Identify the performance cost using DevTools (Network and Performance tabs).
Look for "Long Tasks" caused by third-party domains.

### 2. Implement a Facade (Static Preview)

- Create a `<button>` (or a link to the vendor page as a no-JS fallback) that
  reserves the embed's box with `aspect-ratio` (for example `16 / 9`).
- Use a self-hosted or vendor thumbnail (e.g., YouTube's `i.ytimg.com`
  assets) with explicit `width`/`height` and `loading="lazy"` when below the fold.
- Overlay a "Play" or "Interaction" icon to indicate it is interactive, and give
  the button an accessible name that names the content ("Play video: Product
  tour"), not just "Play".

### 3. Add Resource Hints

Warm the connection only when interaction looks likely. A `preconnect` in
`<head>` for every embed opens sockets (and sends a request to the third party)
even for users who never interact, which undoes part of the privacy benefit.
Inject the hint on `pointerover` or `focusin` of the facade instead:

```js
facade.addEventListener('pointerover', warm, { once: true });
facade.addEventListener('focusin', warm, { once: true });
function warm() {
  for (const href of ['https://www.youtube-nocookie.com', 'https://www.google.com']) {
    const link = Object.assign(document.createElement('link'), { rel: 'preconnect', href });
    document.head.append(link);
  }
}
```

Use a static `<link rel="preconnect">` in `<head>` only when most visitors are
expected to load the embed.

### 4. Implement the Swap Logic

- **On Click:** Replace the facade with the actual `<iframe>` when the user
  activates the preview. Request autoplay so one activation starts playback,
  copy every vendor attribute, give the iframe a `title`, and move focus into
  the new iframe so keyboard users do not lose their place:

```js
facade.addEventListener('click', () => {
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube-nocookie.com/embed/${facade.dataset.id}?autoplay=1`;
  iframe.title = facade.dataset.title; // required accessible name
  iframe.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
  iframe.allowFullscreen = true;
  iframe.width = facade.dataset.width;
  iframe.height = facade.dataset.height;
  facade.replaceWith(iframe);
  iframe.focus();
}, { once: true });
```

  Some mobile browsers still block autoplay, so the user may need a second tap
  on the vendor player; do not treat that as a bug in the facade.
- **On Scroll:** Use `IntersectionObserver` with a `rootMargin` (e.g., `400px`)
  to start loading the script/iFrame shortly before the element is visible.
- **Script widgets (chat):** On click, inject the vendor `<script>`, show a
  loading state on the button, and open the widget through the vendor's API once
  it reports ready, so the first click is not lost.

### 5. Prevent Layout Shift

Ensure the facade and the final embed have identical dimensions (`width` and
`height`) to prevent Cumulative Layout Shift (CLS) during the swap.

## Decision Rules

- **Use "Click-to-Load" if:** The widget is heavy and not everyone will use it
  (e.g., a chat bubble or a detailed map).
- **Use "Scroll-to-Load" if:** The content is a natural part of the page flow
  but isn't immediately visible (e.g., a video halfway down an article).
- **Use Native `loading="lazy"`:** On iFrames below the fold when a facade is
  not worth building. It is supported in all current major browsers, but it
  only defers the load until the iframe nears the viewport; once loaded, the
  full vendor payload still runs. Never use it on an above-the-fold embed.

## Constraints

- **Accessibility:** Facades must be keyboard-accessible (use a `<button>` as
  the container) with an accessible name that identifies the content, and the
  loaded `<iframe>` must have a `title`.
- **Privacy:** Facades stop requests, cookies, and storage access by the third
  party until the user interacts, which reduces data shared on page load. A
  click on "Play" is not by itself documented consent under GDPR or ePrivacy
  rules; where a jurisdiction requires consent for the vendor's cookies, route
  the facade through your consent management, and have counsel confirm the
  approach. `youtube-nocookie.com` still sets storage once the video plays.

## Non-Goals

- Replacing the functionality of the third-party widget itself.
- Managing server-side proxying of third-party assets.
- General JavaScript minification or bundling (covered by other skills).

## Common Failure Patterns

- **No Interaction Indicator:** Users don't realize the facade is interactive
  because it lacks a "Play" button icon.
- **Layout Jumps:** The facade is 300px tall but the loaded iFrame is 450px,
  causing a jump.
- **Loss of Features:** Forgetting to include `allowfullscreen` or specific
  vendor attributes when dynamically creating the iFrame.
- **Missing Accessibility:** Using a non-focusable `<div>` for the facade,
  preventing keyboard users from ever loading the content.

## Validation Criteria

- [ ] **Lighthouse Audit:** Run a report before and after and compare the
      third-party summary (the "Third parties" insight in current Lighthouse)
      and Total Blocking Time; confirm the vendor's bytes no longer appear
      before interaction.
- [ ] **Network Tab Check:** Verify that third-party scripts/iFrames are NOT
      downloaded until the trigger occurs.
- [ ] **Keyboard Test:** Ensure you can activate the facade using only the
      `Tab` and `Enter`/`Space` keys, and that focus lands in the loaded embed.
- [ ] **Screen Reader Check:** The facade announces as a button naming the
      content, and the loaded iframe announces its `title`.
- [ ] **CLS Check:** Use the "Layout Shift Regions" overlay in DevTools to
      ensure the swap is seamless.
