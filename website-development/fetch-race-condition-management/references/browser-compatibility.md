# Browser Compatibility & Technical Notes

## AbortController Support

The `AbortController` and `AbortSignal` interfaces are widely supported in all
modern browsers.

| Browser | Version |
| ------- | ------- |
| Chrome  | 66+     |
| Edge    | 16+     |
| Firefox | 57+     |
| Safari  | 12.1+   |
| Node.js | 15.0.0+ |

### Timeout and Combined Signals

| API | Chrome / Edge | Firefox | Safari |
| --- | ------------- | ------- | ------ |
| `AbortSignal.timeout()` | 103+ | 100+ | 16+ |
| `AbortSignal.any()` | 116+ | 124+ | 17.4+ |

`AbortSignal.timeout(ms)` rejects the fetch with a `TimeoutError`, not an
`AbortError`, so handle both names. Confirm current support data before
relying on `AbortSignal.any()` for older Safari targets.

## Polyfills

For legacy environments that predate these versions, a polyfill for `AbortController` is
required. Popular options include:
- `abortcontroller-polyfill`
- `abort-controller` (NPM package)

## Server-Side Behavior

It is important to understand that calling `abort()` on the client-side:
1.  **Stops the browser** from waiting for the response.
2.  **Cancels the request on the wire** (closing the connection on HTTP/1.1,
    or resetting just that stream on HTTP/2 and HTTP/3).
3.  **Does NOT necessarily stop the server** from continuing to process the
    request (e.g., database queries).

To fully optimize performance, the server must also be "abort-aware" by
monitoring the connection state.

## Relationship with Debounce

While `AbortController` manages the **network lifecycle**, `debounce` manages
the **trigger frequency**.

- **Debounce:** Prevents sending 10 requests while the user is typing.
- **AbortController:** Ensures that if 3 requests *are* sent, only the last one
  affects the UI.

For the most robust experience, **use both**.
