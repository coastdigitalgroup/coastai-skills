---
name: web-worker-implementation
description:
  Implement and debug Web Workers to offload heavy computations, data
  processing, and background tasks from the main thread to ensure smooth UI
  responsiveness.
---

# Web Worker Implementation

## Purpose

The Web Worker Implementation skill provides a technical protocol for moving
intensive JavaScript execution off the main thread. It solves the problem of UI
freezing ("jank") caused by long-running scripts, ensuring that the browser
remains responsive to user input (clicks, scrolls, typing) while complex tasks
are processed in the background.

## Use Cases

- **Heavy Data Processing:** Filtering, sorting, or aggregating large datasets
  (e.g., > 10,000 items).
- **Image/Video Manipulation:** Client-side image processing, filtering, or
  canvas rendering via `OffscreenCanvas` (transfer a canvas with
  `canvas.transferControlToOffscreen()` and draw from the worker).
- **Complex Mathematical Calculations:** Cryptography, physics simulations, or
  data-intensive algorithms.
- **Background Polling/Syncing:** Managing persistent connections or large
  state synchronizations without interrupting UI animations.
- **Parsing Large Payloads:** Decompressing or parsing massive JSON or XML
  files that would otherwise block the main thread.

## When NOT to Use

- **DOM Manipulation:** Workers cannot access the DOM. If your task is purely
  about updating the UI, it must stay on the main thread.
- **Small, Fast Tasks:** The overhead of spawning a worker and the latency of
  message passing (serialization) can make a 10ms task take longer in a worker
   than on the main thread.
- **Simple API Calls:** Standard `fetch()` calls are already asynchronous and
  don't block the main thread; you only need a worker if you're doing heavy
  processing on the *result*.
- **Shared Main-Thread State:** If the task needs synchronous access to
  main-thread objects (framework state, DOM-derived data) on every step,
  messaging overhead will dominate; restructure the data first.

## Inputs

1. **The Task Logic:** The specific function or algorithm to be offloaded.
2. **Input Data:** The data to be processed (must be serializable via the
   Structured Clone algorithm).
3. **Worker Script:** A separate JavaScript file (or a Blob URL) containing the
   worker code. Avoid `data:` URLs: they give the worker an opaque origin, which
   breaks same-origin `fetch`, storage, and module imports.

## Outputs

1. **Worker Script File:** A standalone `.js` file containing the background
   logic.
2. **Main Thread Integration:** Logic to instantiate the `Worker`, send data via
   `postMessage()`, and handle results via the `message` event.
3. **Promise-based Wrapper:** (Recommended) A clean interface for the rest of
   the application to "await" worker results.
4. **Cleanup Logic:** Implementation of `worker.terminate()` or `self.close()` to
   prevent memory leaks.

## Workflow

### 1. Identify the Bottleneck
Use the Chrome DevTools **Performance** panel to identify long-running tasks
(marked with a red corner) that exceed 50ms and are not related to layout or
paint.

### 2. Isolate the Logic
Extract the heavy computation into a separate file. Ensure it does not rely on
global variables like `window`, `document`, or `parent`.

### 3. Implement the Worker Script
Inside the worker file, listen for the `message` event:
```javascript
self.onmessage = (event) => {
  const result = heavyCalculation(event.data);
  self.postMessage(result);
};
```

### 4. Instantiate and Communicate from Main
Use a module worker and the `new URL(..., import.meta.url)` pattern so bundlers
(Vite, webpack 5, esbuild-based tools) emit and fingerprint the worker file.
Wrap messaging in promises with request IDs so concurrent calls cannot receive
each other's results:

```javascript
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
const pending = new Map();
let nextId = 0;

worker.addEventListener('message', ({ data }) => {
  const call = pending.get(data.id);
  if (!call) return;
  pending.delete(data.id);
  data.error ? call.reject(new Error(data.error)) : call.resolve(data.result);
});

export function runInWorker(payload, transfer = []) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, payload }, transfer);
  });
}
```

The worker side echoes the `id` and returns `{ id, result }`, or
`{ id, error: err.message }` from a `try/catch`.

### 5. Implement Error Handling
- Catch errors inside the worker and post them back with the request `id`, as
  above, so the matching promise rejects.
- Listen for the worker's `error` event for uncaught exceptions and script load
  failures; reject every pending promise there, since the failing request
  cannot be identified.
- Listen for `messageerror`, which fires when a message cannot be
  deserialized.

### 6. Manage Lifecycle
Terminate the worker when it's no longer needed (for example on component
unmount) and reject any pending promises. For repeated tasks, reuse one worker
(or a small pool sized from `navigator.hardwareConcurrency`) rather than
spawning one per call; worker startup costs tens of milliseconds and its own
memory.

## Decision Rules

- **Dedicated Worker vs. Shared Worker:** Use **Dedicated Workers** (standard)
  for tasks specific to a single page. Use **Shared Workers** only if multiple
  tabs/windows need to share the same state or connection, and check support
  first; some mobile browsers have shipped them late or not at all.
- **Inline vs. External File:** Use an **External File** for most cases (better
  caching, cleaner separation). Use an **Inline Blob/URL** only if the worker
  logic is small and you need to avoid extra network requests.
- **Structured Clone vs. Transferables:** Use **Structured Clone** (default) for
  most data. Use **Transferables** (e.g., `ArrayBuffer`, `ImageBitmap`,
  `OffscreenCanvas`, `MessagePort`) when passing large binary data, via
  `postMessage(data, [buffer])`. Transferring moves ownership: the sender's
  buffer is detached (`byteLength` becomes 0) and must not be reused.

## Constraints

- **No DOM Access:** Workers cannot access `window`, `document`, or UI elements.
- **Structured Clone Limitations:** Functions, DOM nodes, and objects that
  contain them throw a `DataCloneError`. Class instances clone as plain objects:
  own data properties survive, but the prototype (and its methods) is lost, so
  rehydrate them on the receiving side.
- **Origin Policy:** The worker script must be served from the same origin as
  the main page (a cross-origin script can only be loaded indirectly, e.g. via a
  same-origin Blob that calls `importScripts`). Pages with a CSP need
  `worker-src` (falling back to `child-src`/`script-src`) to allow the worker's
  URL, including `blob:` if used.

## Non-Goals

- Building a general-purpose "threading" library.
- Implementing Service Workers (for caching and offline support).
- Handling server-side Node.js Worker Threads.

## Common Failure Patterns

- **Serialization Bottleneck:** Passing massive, complex objects that take
  longer to "clone" than to process.
- **The "Zombie" Worker:** Forgetting to `terminate()` workers, leading to
  memory leaks as new workers are spawned repeatedly.
- **Dependency Confusion:** Trying to `import` modules in a worker without the
  correct `type: "module"` configuration.
- **Main Thread Blocking:** Still performing preparation or post-processing
  steps on the main thread that are heavy enough to cause jank.
- **Global Context Errors:** Assuming `this` or `self` refers to `window`.

## Validation Criteria

- [ ] **UI Responsiveness Test:** Run the heavy task and verify that the page
      still responds to typing and clicks, and that a JavaScript-driven
      animation (not just a compositor-only CSS spinner, which keeps running even
      when the main thread is blocked) stays smooth.
- [ ] **Performance Panel Audit:** Verify in DevTools that the "Main" thread
      is clear during the computation and the work appears in a "Worker" track.
- [ ] **Error Handling Check:** Intentionally throw an error in the worker and
      ensure the main thread catches it via the `error` event.
- [ ] **Memory Audit:** Verify in the Task Manager or Memory panel that the
      number of active workers doesn't grow indefinitely over time.
- [ ] **Structured Clone Test:** Ensure the data returned from the worker
      maintains its integrity (Dates, Sets, Maps, and typed arrays clone
      natively; class instances need rehydration).
- [ ] **Concurrency Test:** Fire several requests at once and confirm each
      promise resolves with its own result.
