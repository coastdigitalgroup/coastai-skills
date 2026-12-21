/**
 * ClientSideImageCompressor
 * A high-performance, accessible, and portable JavaScript class for downsampling
 * and compressing images on the client side before triggering server uploads.
 */
class ClientSideImageCompressor {
  /**
   * @param {Object} options Configuration parameters
   * @param {number} [options.maxWidth=1200] The maximum width of the output image in pixels
   * @param {number} [options.maxHeight=1200] The maximum height of the output image in pixels
   * @param {number} [options.quality=0.82] Floating-point value between 0.1 and 1.0 (JPEG/WebP)
   * @param {string} [options.mimeType='image/webp'] The target export format
   * @param {boolean} [options.keepAspectRatio=true] Preserve original aspect ratio during scaling
   * @param {boolean} [options.useOffscreenCanvas=true] Use OffscreenCanvas when supported (required inside a Web Worker)
   */
  constructor(options = {}) {
    this.maxWidth = options.maxWidth || 1200;
    this.maxHeight = options.maxHeight || 1200;
    this.quality = options.quality !== undefined ? options.quality : 0.82;
    this.mimeType = options.mimeType || 'image/webp';
    this.keepAspectRatio = options.keepAspectRatio !== undefined ? options.keepAspectRatio : true;
    this.useOffscreenCanvas = options.useOffscreenCanvas !== undefined ? options.useOffscreenCanvas : true;
  }

  /**
   * Processes a user-selected File object and returns compressed data.
   *
   * Note: OffscreenCanvas on the main thread does not by itself move work off
   * the main thread. For true offloading, run this class inside a Web Worker
   * (post the File to the worker; a File is cloned by reference, not copied).
   * It only touches `document` when OffscreenCanvas is unavailable.
   *
   * @param {File|Blob} file The raw input file from file picker or drag-and-drop
   * @returns {Promise<{blob: Blob, originalSize: number, compressedSize: number, originalResolution: string, compressedResolution: string, duration: number}>}
   */
  async compress(file) {
    const startTime = performance.now();

    if (!file || !(file instanceof Blob)) {
      throw new Error('Invalid input: A valid File or Blob object is required.');
    }

    // Allowlist compressible raster types by MIME type (not file extension).
    // SVG, GIF (animation would be lost), PDF, and other types bypass the compressor.
    if (!ClientSideImageCompressor.SUPPORTED_INPUT_TYPES.includes(file.type)) {
      throw new Error(`Unsupported format: Compression is not supported for '${file.type || 'unknown'}'.`);
    }

    const source = await this._decode(file);

    try {
      const { width: targetWidth, height: targetHeight } = this._calculateDimensions(source.width, source.height);
      const canvas = this._drawScaled(source.image, source.width, source.height, targetWidth, targetHeight);

      let blob = await this._encode(canvas, this.mimeType);

      // A browser that cannot encode the requested type silently returns PNG.
      // Check blob.type and fall back to JPEG instead of uploading a large PNG.
      if (blob.type !== this.mimeType) {
        blob = await this._encode(canvas, 'image/jpeg');
      }

      this._release(canvas);

      return {
        blob,
        originalSize: file.size,
        compressedSize: blob.size,
        originalResolution: `${source.width}px x ${source.height}px`,
        compressedResolution: `${targetWidth}px x ${targetHeight}px`,
        duration: Math.round(performance.now() - startTime)
      };
    } finally {
      source.close();
    }
  }

  /**
   * Main scaling calculation helper
   * @private
   */
  _calculateDimensions(width, height) {
    let targetWidth = width;
    let targetHeight = height;

    if (this.keepAspectRatio) {
      if (width > this.maxWidth || height > this.maxHeight) {
        // Scale by whichever bound is tighter so both limits are respected
        const scale = Math.min(this.maxWidth / width, this.maxHeight / height);
        targetWidth = Math.round(width * scale);
        targetHeight = Math.round(height * scale);
      }
    } else {
      targetWidth = Math.min(width, this.maxWidth);
      targetHeight = Math.min(height, this.maxHeight);
    }

    return this._clampToCeiling(Math.max(1, targetWidth), Math.max(1, targetHeight));
  }

  /**
   * Keep every canvas under a conservative size ceiling. iOS Safari limits total
   * canvas area (about 16.7 million pixels) and fails silently past it.
   * @private
   */
  _clampToCeiling(width, height) {
    const ceiling = ClientSideImageCompressor.CANVAS_MAX_CEILING;
    if (width > ceiling || height > ceiling) {
      const scale = Math.min(ceiling / width, ceiling / height);
      return { width: Math.round(width * scale), height: Math.round(height * scale) };
    }
    return { width, height };
  }

  /**
   * Decode the file. createImageBitmap decodes asynchronously and applies EXIF
   * orientation by default in current engines; an <img> is the fallback.
   * @private
   */
  async _decode(file) {
    if (typeof createImageBitmap !== 'undefined') {
      const bitmap = await createImageBitmap(file);
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    }

    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} };
    } catch (err) {
      throw new Error('Could not decode the source file as an image.');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /** @private */
  _createCanvas(width, height) {
    if (this.useOffscreenCanvas && typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(width, height);
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  /** @private */
  _getContext(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not retrieve a 2D canvas context.');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    return ctx;
  }

  /** Free a canvas's backing store promptly. @private */
  _release(canvas) {
    canvas.width = 0;
    canvas.height = 0;
  }

  /**
   * Step-down downsampling: when the ratio is 2x or more, halve the image in
   * passes until it is within 2x of the target, then draw the final size.
   * A single large drawImage downscale aliases (jagged edges, shimmering text).
   * @private
   */
  _drawScaled(source, sourceWidth, sourceHeight, targetWidth, targetHeight) {
    let current = source;
    let currentWidth = sourceWidth;
    let currentHeight = sourceHeight;

    while (Math.min(currentWidth / targetWidth, currentHeight / targetHeight) >= 2) {
      const step = this._clampToCeiling(
        Math.max(targetWidth, Math.round(currentWidth / 2)),
        Math.max(targetHeight, Math.round(currentHeight / 2))
      );
      const stepCanvas = this._createCanvas(step.width, step.height);
      this._getContext(stepCanvas).drawImage(current, 0, 0, step.width, step.height);

      if (current !== source) this._release(current);
      current = stepCanvas;
      currentWidth = step.width;
      currentHeight = step.height;
    }

    const output = this._createCanvas(targetWidth, targetHeight);
    this._getContext(output).drawImage(current, 0, 0, targetWidth, targetHeight);
    if (current !== source) this._release(current);

    return output;
  }

  /**
   * Encode the canvas. JPEG has no alpha channel, so transparent pixels are
   * flattened onto white instead of turning black.
   * @private
   */
  async _encode(canvas, type) {
    let target = canvas;

    if (type === 'image/jpeg') {
      target = this._createCanvas(canvas.width, canvas.height);
      const ctx = this._getContext(target);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, target.width, target.height);
      ctx.drawImage(canvas, 0, 0);
    }

    const quality = type === 'image/png' ? undefined : this.quality;

    try {
      if (typeof target.convertToBlob === 'function') {
        return await target.convertToBlob({ type, quality });
      }

      return await new Promise((resolve, reject) => {
        target.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Canvas toBlob extraction failed.'))),
          type,
          quality
        );
      });
    } finally {
      if (target !== canvas) this._release(target);
    }
  }
}

ClientSideImageCompressor.SUPPORTED_INPUT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
ClientSideImageCompressor.CANVAS_MAX_CEILING = 4096;

// Export for ES modules or global window binding
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ClientSideImageCompressor;
} else if (typeof define === 'function' && define.amd) {
  define(() => ClientSideImageCompressor);
} else {
  // globalThis works on the main thread and inside a Web Worker
  globalThis.ClientSideImageCompressor = ClientSideImageCompressor;
}
