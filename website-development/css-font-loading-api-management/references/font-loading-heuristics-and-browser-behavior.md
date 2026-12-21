# CSS Font Loading API Heuristics & Browser Behavior

This reference guide details technical browser behaviors, spec requirements, and engineering heuristics for managing custom web fonts using the W3C CSS Font Loading API (`document.fonts` and `FontFace`).

---

## 1. Browser Font Discovery & Rendering Pipeline

Understanding the exact sequence of browser font discovery is critical for diagnosing FOIT, FOUT, and canvas text bugs.

```
[HTML Parsing] ---> [DOM Node Construction] ---> [CSSOM Attachment]
                                                        |
                                                        v
                                             [Style & Layout Tree]
                                                        |
[Font Download Triggered] <--- (Is Node Rendered & Custom Font Applied?)
          |
          v
[Font Binary Download & Decoding] ---> [FontFaceSet Status: 'loaded']
```

### Key Insight
Declarative CSS `@font-face` rules are **lazy**. Browsers do NOT initiate font binary network fetches when CSS is parsed. A font request is only dispatched when the layout engine proves that a visible DOM element uses that specific `font-family`.

Programmatic font loading bypasses layout discovery: `document.fonts.load()` and `fontFace.load()` initiate the network fetch **immediately**. Note that `new FontFace(family, 'url(...)')` alone does not fetch anything; the download starts when `load()` is called or when the font is used. (A `FontFace` constructed from an `ArrayBuffer` starts loading at construction.)

---

## 2. CSS Font Shorthand Parsing Rules

`document.fonts.check()` and `document.fonts.load()` execute internal CSS font shorthand parsing algorithms.

### Valid Syntax Requirements

The spec requires a valid CSS font shorthand string containing at least a **font size** and a **font family**.

```javascript
// ✅ VALID (Includes size and family)
document.fonts.check('16px "BrandSans"');
document.fonts.check('bold italic 1.2rem "BrandSans"');

// ❌ INVALID (Throws SyntaxError or returns false)
document.fonts.check('BrandSans');
document.fonts.check('"BrandSans"');
```

---

## 3. Fallback Font Metric Matching Formulas

To prevent Cumulative Layout Shift (CLS) when custom fonts swap in, align fallback font metrics using CSS `@font-face` descriptor overrides:

- **`size-adjust`:** Scales the glyph outline bounding box.
- **`ascent-override`:** Specifies the maximum height above the baseline.
- **`descent-override`:** Specifies the maximum depth below the baseline.
- **`line-gap-override`:** Specifies the recommended line gap.

### Formula & Approximations
The overrides are percentages of the used font size, and `size-adjust` also scales them, so derive them from the custom font's own metrics:

$$\text{size-adjust} = \frac{\text{Custom Font average glyph width}}{\text{Fallback Font average glyph width}} \times 100\%$$

$$\text{ascent-override} = \frac{\text{Custom Font Ascent} / \text{Custom Font unitsPerEm}}{\text{size-adjust}}$$

(`descent-override` and `line-gap-override` follow the same pattern.) Tools such as Capsize or Fontaine compute these values for you.

```css
/* Values are illustrative; derive them from the real font's metrics */
@font-face {
  font-family: 'AlignedFallback';
  src: local('Arial');
  ascent-override: 90%;
  descent-override: 20%;
  line-gap-override: 0%;
  size-adjust: 100%;
}
```

---

## 4. Canvas & WebGL Rendering Gotchas

Unlike standard HTML DOM elements, `<canvas>` 2D contexts do not automatically trigger reflows or re-renders when a web font finishes loading in the background.

```javascript
// ❌ WRONG: Canvas will permanently render Arial because CustomFont isn't loaded yet
ctx.font = '24px CustomFont';
ctx.fillText('Hello World', 10, 50);

// ✅ CORRECT: Await document.fonts.load() before fillText()
await document.fonts.load('24px CustomFont');
ctx.font = '24px CustomFont';
ctx.fillText('Hello World', 10, 50);
```

---

## 5. Browser Compatibility & CORS Constraints

| Feature | Chrome / Edge | Firefox | Safari | iOS Safari |
| :--- | :--- | :--- | :--- | :--- |
| `document.fonts` (`FontFaceSet`) | 35+ | 41+ | 10+ | 10+ |
| `FontFace` Constructor | 35+ | 41+ | 10+ | 10+ |
| `font-display` Descriptor | 60+ | 58+ | 11.1+ | 11.1+ |
| Metric Overrides (`ascent-override`) | 87+ | 89+ | Check current support data | Check current support data |

### CORS Enforcement
Custom fonts fetched via `FontFace` or `document.fonts.load()` across origins must return `Access-Control-Allow-Origin` headers. Failing CORS results in immediate promise rejection with a `DOMException` (NetworkError).
