# View Transitions API References

## Official Documentation

- **MDN Web Docs: View Transitions API**
  https://developer.mozilla.org/en-US/docs/Web/API/View_Transitions_API
- **Chrome for Developers: Smooth and simple transitions**
  https://developer.chrome.com/docs/web-platform/view-transitions/
- **W3C Specification (Draft)**
  https://drafts.csswg.org/css-view-transitions-1/

## Browser Support

Verify current support before shipping; at the time of writing:

- **Chrome / Edge / Opera:** Same-document transitions from v111; cross-document transitions from v126.
- **Safari:** Same-document transitions from v18; cross-document transitions from v18.2.
- **Firefox:** Same-document transitions from v144; cross-document transitions not yet shipped.

*Always use feature detection and provide fallbacks for production environments.*

## Best Practices

- **Accessibility first:** Always respect `prefers-reduced-motion`.
- **Keep it fast:** Ideal transition durations for UI state changes are between 150ms and 300ms.
- **Unique names:** Ensure `view-transition-name` is unique on the page. If you have a list, only apply the name to the active/clicked item during the transition.
- **Fallbacks:** The API is designed for progressive enhancement. Your site should remain fully functional if `startViewTransition` is missing.
