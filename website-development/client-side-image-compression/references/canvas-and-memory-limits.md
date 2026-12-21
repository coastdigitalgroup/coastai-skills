# HTML5 Canvas Limitations, Memory Budgets, and Browser Quirks

Drawing, resizing, and compressing images on the client side using HTML5 Canvas is highly efficient, but it exposes developers to strict browser limits, platform-specific bugs, and memory boundaries.

---

## 1. Canvas Size Limits and Memory Caps

All modern browser engines place absolute limits on the maximum width, height, and overall pixel area of an HTML5 `<canvas>` element. These limitations exist to prevent malicious scripts from exhausting system RAM.

### Approximate Canvas Size Thresholds

These limits are not standardized, change between releases, and can be lower on memory-constrained devices. Treat them as orders of magnitude and test on your target devices (feature-detecting libraries such as `canvas-size` can probe the real limit at runtime).

| Browser / Operating System | Maximum Width or Height (approx.) | Maximum Total Area (approx.) |
| :--- | :--- | :--- |
| **Desktop Chrome / Edge** | 32,767 px | 268,435,456 px (16,384 x 16,384) |
| **Desktop Firefox** | 32,767 px | Several hundred million px; lower in older versions |
| **iOS / iPadOS Safari** | Large per side, but limited by area | 16,777,216 px (4,096 x 4,096) |

iOS Safari also caps the total memory used by all live canvases on a page, so intermediate canvases that are never released (set `width` and `height` to `0`) count against the budget.

### The iOS Safari Canvas Silent Crash

iOS Safari's memory limits are strict. If your script creates a canvas that exceeds the total area limit, the browser typically does not throw a catchable exception. Instead:
- `getContext('2d')` may return `null`, or drawing silently yields a **blank transparent image** (always check the context and the output blob).
- On older or memory-constrained devices, the entire tab may immediately refresh with the error: *"This webpage was reloaded because it was using too much memory."*

**Mitigation Rule:** Never initialize a canvas (including intermediate step-down canvases) larger than `4096px` in width or height when building mobile-responsive upload forms. Clamp dimensions down to a safe resolution before creating the canvas, and release intermediate canvases as soon as they are drawn.

---

## 2. EXIF Orientation History and Evolution

For years, image orientation on the web was a major headache. Cameras on mobile devices embed a metadata tag called **EXIF (Exchangeable Image File Format)** indicating how the physical device was held when the photo was snapped (e.g., Portrait, Upside Down, Landscape Left, Landscape Right).

### The Canvas EXIF Bug

When drawing a JPEG to a canvas:
- **Historically (Pre-2020):** Browsers ignored EXIF metadata during canvas rendering. An image captured vertically on an iPhone would be drawn sideways (rotated 90 degrees) on the canvas because the raw pixel buffer is stored in landscape orientation.
- **Modern Behavior (Safari 13.4+, Chrome 81+, Firefox 77+):** Modern engines respect EXIF orientation automatically (CSS `image-orientation: from-image` is the default), and `createImageBitmap` applies it by default. Drawing the decoded image to the canvas renders it with the correct orientation. Canvas export does not copy EXIF metadata, so the output is upright with no orientation tag (and no location data).

### Programmatic Support Check

To check if the browser supports automatic image orientation:
1. Load a tiny, explicitly rotated 2x1 JPEG base64 string.
2. Render it and inspect its natural dimensions or pixel colors.
3. If automatic orientation is not supported, read EXIF tags manually using a metadata decoder before drawing to canvas.

---

## 3. High-Performance APIs: OffscreenCanvas and Web Workers

Drawing large images to a standard canvas blocks the browser's **Main Thread**, which handles layout calculations, user scrolling, and typing events. Doing this on the main thread results in visual jank and directly degrades **Interaction to Next Paint (INP)**.

To keep the UI responsive, modern web standards provide two powerful APIs:

### 1. OffscreenCanvas

`OffscreenCanvas` decouples the canvas rendering pipeline from the DOM, allowing it to be used inside **Web Workers**.

```javascript
// Main Thread
const worker = new Worker('compress-worker.js');
const fileInput = document.querySelector('input[type="file"]');

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  // A File is structured-cloned by reference (no byte copy), so posting it is cheap.
  // Decoding then happens in the worker, off the main thread.
  // (If you already hold an ImageBitmap, transfer it instead: postMessage(bitmap, [bitmap]).)
  worker.postMessage({ file, maxSize: 800 });
});

worker.onmessage = (e) => {
  const { blob } = e.data; // Ready to append to FormData
};

// compress-worker.js (Worker Thread)
self.onmessage = async (e) => {
  const { file, maxSize } = e.data;

  const imageBitmap = await createImageBitmap(file);
  // Preserve aspect ratio; never upscale
  const scale = Math.min(1, maxSize / imageBitmap.width, maxSize / imageBitmap.height);
  const width = Math.round(imageBitmap.width * scale);
  const height = Math.round(imageBitmap.height * scale);

  const offscreen = new OffscreenCanvas(width, height);
  const ctx = offscreen.getContext('2d');
  ctx.imageSmoothingQuality = 'high';

  // For ratios of 2x or more, step down by halves first (see SKILL.md)
  ctx.drawImage(imageBitmap, 0, 0, width, height);
  imageBitmap.close();

  let blob = await offscreen.convertToBlob({ type: 'image/webp', quality: 0.8 });
  if (blob.type !== 'image/webp') {
    // Encoder unsupported: the browser returned PNG, so re-export as JPEG
    // (flatten transparent sources onto white first; JPEG has no alpha)
    blob = await offscreen.convertToBlob({ type: 'image/jpeg', quality: 0.8 });
  }
  self.postMessage({ blob });
};
```

### 2. createImageBitmap

`createImageBitmap()` decodes asynchronously (off the main thread in most engines) and is available inside workers. A `new Image()` loaded from a DataURL first base64-encodes the whole file into a string, and drawing it may decode synchronously on the main thread. Prefer `createImageBitmap(file)`; if you must use an `<img>`, load it from `URL.createObjectURL(file)` and `await img.decode()` before drawing.
