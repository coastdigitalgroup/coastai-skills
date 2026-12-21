# Mutation XSS (mXSS) Heuristics and Sanitizer Spec Reference

## Overview & Core Mechanics

Mutation XSS (mXSS) is a class of client-side vulnerabilities where seemingly safe, non-executable HTML markup is transformed into executable JavaScript during browser DOM parsing and innerHTML re-serialization.

Unlike traditional XSS (where an unescaped `<script>` tag is rendered directly), mXSS relies on differences between:
1. **The String Parser State:** How the browser parses an HTML string into a Document Fragment.
2. **The Serialization State:** How `element.innerHTML` serializes the DOM tree back into an HTML string.
3. **The Re-parsing State:** How the browser re-parses that serialized string when assigned back to `innerHTML`.

---

## The Risk in String Round-Trips (`element.innerHTML = DOMPurify.sanitize(str)`)

Sanitizing to a string and assigning the result to `innerHTML` makes the browser parse the markup a second time:

```javascript
// ACCEPTABLE ONLY IF UNMODIFIED AND IN THE SAME CONTEXT
const cleanHTMLString = DOMPurify.sanitize(untrustedInput); // Returns clean string
container.innerHTML = cleanHTMLString; // Browser re-parses the string
```

### Where It Goes Wrong:

When `innerHTML` receives a string, the browser's HTML parser runs again. DOMPurify is designed so that its unmodified output, inserted into an ordinary HTML container, re-parses to the same safe tree; that is why this exact line is the one acceptable string path. It breaks when the string is changed (concatenated, regex-edited, decoded) after sanitizing, or inserted into a different parsing context (`<svg>`, `<math>`, `<textarea>`, `<noscript>`, `<template>`): the parser's state machine may then re-interpret attribute values or text nodes as HTML tags during the second pass. Each such re-parse is a chance for mutation.

### Safe Alternative: DOM Node / Fragment Insertion

```javascript
// SAFE PATTERN: Direct DOM Fragment Insertion (No string re-parsing)
const cleanFragment = DOMPurify.sanitize(untrustedInput, { RETURN_DOM_FRAGMENT: true });
container.replaceChildren(cleanFragment); // Appends live DOM nodes directly!
```

---

## Known mXSS Attack Vectors & Parsing Edge Cases

### 1. MathML & SVG Namespace Switching

HTML5 allows embedding MathML (`<math>`) and SVG (`<svg>`) inside HTML documents. These namespaces follow distinct parsing rules. Attackers exploit namespace transitions to trick sanitizers:

```html
<!-- Input String -->
<math><template><a id="</div><script>alert(1)</script>"></a></template></math>
```

- **Pass 1 (Sanitizer String Parse):** The sanitizer sees an `id` attribute inside `<template>` inside MathML. It considers the string safe because `<script>` is inside an attribute string value.
- **Pass 2 (Re-serialization):** Serializing the namespace-switched tree can produce output in which the attribute value is no longer protected (for example, a prematurely closed element followed by raw `</div><script>...`).
- **Pass 3 (Re-parsing):** When that string is parsed again as standard HTML, markup that was inert text becomes live elements and attributes, for example an event-handler attribute that runs. (Scripts inserted with `innerHTML` do not execute, but event handlers and `javascript:` URLs do.) Current sanitizers include defenses for known variants of this pattern, which is why staying on a current version matters.

---

### 2. Nesting Restrictions & Auto-Closing Tags

HTML rules dictate that certain tags automatically close preceding tags (e.g., `<p>` tags cannot contain `<div>` or `<table>` tags).

```html
<!-- Input -->
<p><div><script>alert(1)</script></div></p>
```

When parsed into DOM, the browser auto-corrects the tree to:
```html
<p></p>
<div><script>alert(1)</script></div>
<p></p>
```
If a custom sanitizer validates tags assuming strict `<p>` hierarchy, the browser's auto-correction moves the `<div>` and `<script>` outside the `<p>`, bypassing container-level scoping rules.

---

### 3. Backtick and Unquoted Attribute Context Shift

In legacy engines (notably old Internet Explorer), backticks (`` ` ``) were treated as attribute quotes, so markup like the following could shift context from attribute value to new attribute. Modern parsers do not do this, but sanitizer test suites still include it:

```html
<img src=`x`onerror=alert(1)>
```

---

## Native W3C Sanitizer API Heuristics

The Sanitizer API (`Element.prototype.setHTML()` / `Sanitizer`, specified by the WICG and integrated into the HTML standard) largely removes the mXSS risk by design: the browser parses the string once, for the target element's context, sanitizes the resulting nodes, and inserts them, so no sanitized string is ever re-parsed. `setHTML()` always removes script-executing markup, even with a permissive config; `setHTMLUnsafe()` does not and is not a sanitizer. Support is still partial across engines, so feature-detect it.

### Key API Signatures:

```javascript
// 1. Element.prototype.setHTML() with an inline config (or a Sanitizer instance)
element.setHTML(untrustedString, { sanitizer: { elements: ['p', 'b', 'i', 'a'] } });

// 2. Sanitizer constructor configuration (current spec shape)
const sanitizer = new Sanitizer({
  elements: ['p', 'b', 'i', 'a'],              // allowlist
  replaceWithChildrenElements: ['span'],       // unwrap, keep text
  removeElements: ['iframe'],                  // (use instead of an allowlist)
  attributes: ['href', 'class'],               // global attribute allowlist
  removeAttributes: ['style']
});
element.setHTML(untrustedString, { sanitizer });

// Note: the early Chrome 105 shape (allowElements, blockElements,
// dropElements, allowAttributes, dropAttributes) was removed. Its keys are
// ignored by the current API, which silently drops your intended allowlist.
```

### Operational Differences:

| Feature | Legacy `innerHTML` | Native `setHTML()` | DOMPurify Fragment |
| :--- | :--- | :--- | :--- |
| **Parsing Mechanism** | String -> HTML parser, no filtering | Single in-context parse, then sanitize nodes natively | Parse in an inert document, sanitize nodes in JavaScript |
| **mXSS Risk** | Not applicable (no sanitization at all) | Very low (no re-parse) | Low when returning a fragment; low for an unmodified string in the same context |
| **Performance** | Fastest, but unsafe | Native speed | Fast; measure on low-end devices for large inputs |
| **Script Execution** | Runs inline event handlers and `javascript:` URLs | Script-executing markup always removed | Script-free with a correct config and a current DOMPurify version |

---

## Baseline Element & Attribute Allowlist Rules

To maintain high security without breaking standard rich-text formatting, enforce the following baseline allowlist rules across all web applications:

### Allowed Tags (Safe Formatting):
`p`, `br`, `b`, `i`, `strong`, `em`, `u`, `s`, `sub`, `sup`, `h1`, `h2`, `h3`, `h4`, `h5`, `h6`, `ul`, `ol`, `li`, `blockquote`, `pre`, `code`, `a`, `img`, `table`, `thead`, `tbody`, `tr`, `th`, `td`, `span`, `div`

### Forbidden Tags (Always Strip):
`script`, `style`, `iframe`, `object`, `embed`, `form`, `input`, `button`, `select`, `textarea`, `base`, `meta`, `link`, `head`, `applet`, `frame`, `frameset`

### Forbidden Attributes (Always Strip):
- All event handlers: `onload`, `onerror`, `onclick`, `onmouseover`, `onfocus`, `onblur`, `onkeydown`, `onsubmit`, `onchange`.
- Direct frame attributes: `srcdoc`.
- Form actions: `formaction`, `action`.

### Allowed URI Schemes:
- `http:`
- `https:`
- `mailto:`
- `tel:`

*Reject all `javascript:`, `vbscript:`, and `data:` URIs (except `data:image/png;base64,...` if inline images are explicitly required by business rules).*
