# Client-Side Storage Comparison

Choosing the right storage mechanism depends on the data's size, persistence requirements, and security sensitivity.

| Feature | Cookies | LocalStorage | SessionStorage | IndexedDB |
| :--- | :--- | :--- | :--- | :--- |
| **Capacity** | ~4KB per cookie | ~5MB per origin (varies by browser) | ~5MB per origin | Large, quota-managed: a share of available disk that varies by browser (check `navigator.storage.estimate()`) |
| **Persistence** | Expires as set | Until cleared or evicted | Until the tab is closed | Until cleared or evicted |
| **Access** | Client & Server (`HttpOnly` cookies are server only) | Client only | Client only | Client only (also Workers) |
| **Complexity** | Low | Low | Low | High |
| **Browser Support** | Universal | Universal | Universal | Universal |
| **Synchronous** | Yes (`document.cookie`) | Yes | Yes | No (Asynchronous) |

"Until cleared or evicted" is not forever: browsers may evict best-effort storage under disk pressure, Safari's tracking prevention can delete script-writable storage for sites without user interaction for several days, and users can clear site data at any time. Call `navigator.storage.persist()` for data the user cannot afford to lose, and treat all client storage as a cache.

## Security Considerations

### 1. Cross-Site Scripting (XSS)
Any data in `localStorage`, `sessionStorage`, or `IndexedDB` is accessible to any JavaScript running on the same origin.
- **Vulnerability:** If an attacker successfully injects a script (XSS), they can read all your stored data.
- **Prevention:** Do not store sensitive session tokens or PII in these stores. Use `HttpOnly` and `Secure` cookies for authentication tokens.

### 2. Cross-Site Request Forgery (CSRF)
Cookies are automatically sent with every request to the domain they are set for.
- **Vulnerability:** Attackers can trick a user's browser into making requests to your server with the user's credentials.
- **Prevention:** Use `SameSite=Strict` or `SameSite=Lax` for cookies and implement CSRF tokens.

### 3. Data Integrity
Users can easily modify data in client-side storage via the browser's DevTools.
- **Risk:** The application could crash or behave unexpectedly if the data format is changed.
- **Prevention:** Always validate and sanitize data retrieved from storage before using it in your application. Treat it as "untrusted" input.

## Performance Heuristics

1.  **Main Thread Blocking:** `localStorage` and `sessionStorage` are synchronous. Writing or reading large chunks of data (e.g., a 2MB JSON string) will block the UI and cause visible stuttering (jank).
2.  **Serialization Overhead:** `JSON.stringify` and `JSON.parse` are expensive for large objects. Avoid frequent reads/writes of large structures.
3.  **IO Latency:** Disk access is significantly slower than memory access. Cache frequently used values in application memory and only sync to storage when necessary.
4.  **IndexedDB for Blobs:** If you need to store large images or files, use `IndexedDB`. It stores `Blob`s natively (no base64 string inflation) and its I/O is asynchronous. Structured cloning of the value still happens on the calling thread, so very large object graphs can still cause jank; move heavy writes into a Web Worker if needed.
