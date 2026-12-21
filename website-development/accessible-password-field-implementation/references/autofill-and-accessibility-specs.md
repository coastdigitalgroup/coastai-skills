# Autofill and Accessibility Specs for Password Fields

Designing password input fields that are fully compatible with both accessibility standards and automatic password manager extensions is a sophisticated task. This document details the exact technical reasons behind common browser glitches and specifies how modern browsers and screen readers interact with secure input fields.

---

## 1. The Caret-Jumping Bug: Root Cause & Solution

### The Problem
When a developer toggles the visibility of a password input by swapping its `type` attribute between `password` and `text`:

```javascript
// A simple toggle that triggers the bug:
input.type = input.type === 'password' ? 'text' : 'password';
```

The element itself is not replaced (it keeps its identity, value, and event listeners), but the browser rebuilds the input's internal editing state for the new type. Behavior varies by engine and version, so do not rely on any one browser keeping the selection.

As a result:
1. The **text selection range** (`input.selectionStart` and `input.selectionEnd`) can be reset. Depending on the browser, the caret may move to the start or the end of the text.
2. Some mobile browsers, notably older iOS Safari, can drop **focus** or close and reopen the on-screen keyboard during the swap.

If a user types a long password, notices a typo at character 4, clicks the "Show" toggle button to see the text, and their caret jumps to character 12, they will be extremely frustrated when they start typing and overwrite the wrong characters.

### The Technical Solution
To prevent caret jumps, we must capture the cursor indices *before* mutating the input's type, and programmatically restore them *immediately* afterwards:

```javascript
// 1. Capture current caret selection state and focus
const selectionStart = input.selectionStart;
const selectionEnd = input.selectionEnd;
const hasFocus = document.activeElement === input;

// 2. Perform the type swap
input.type = input.type === 'password' ? 'text' : 'password';

// 3. Restore focus and cursor positions
if (hasFocus) {
  input.focus();
}
input.setSelectionRange(selectionStart, selectionEnd);
```

---

## 2. Password Manager Heuristics (1Password, Bitwarden, LastPass)

Password managers do not rely on standard JavaScript APIs to prefill credentials. Instead, they run specialized background scripts that parse the page's DOM looking for form fields using **heuristics**. If your password field does not match their heuristics, the password manager will fail to autofill or save credentials, creating massive user friction.

### Priority Heuristics Checklist

1. **The `autocomplete` parameter (High Priority):**
   - Always use `autocomplete="new-password"` on registration and password reset forms. This tells password managers to generate a strong, randomized password and save it under a *new* entry.
   - Always use `autocomplete="current-password"` on login forms. This tells password managers to prefill an *existing* credential.
   - Avoid `autocomplete="off"` on password fields. Most browsers and password managers ignore it for credential fields anyway, and where it is honored it only blocks helpful prefilling and password generation.

2. **Semantic `<form>` wrapper:**
   - Password and username inputs should always reside inside an active `<form>` element. Browsers and password managers use form submission (and navigation after it) to detect and offer to save new credentials.
   - Include a username or email field with `autocomplete="username"` in the same form (a hidden one is acceptable on password-only steps) so the saved credential is associated with an account.
   - Switch a revealed field back to `type="password"` on `submit`, so the browser recognizes it as a password field when it offers to save.

3. **Field Names & IDs:**
   - Use standard attributes like `name="password"` or `id="password"`. Password managers use substring matches on these attributes (e.g. searching for `"pass"`, `"pwd"`) to verify the field type.

4. **Avoiding Toggle Overlay Collisions:**
   - Some password managers insert an interactive visual icon (like a lock or logo) directly inside the right boundary of the password field. If your custom Show/Hide toggle sits in the exact same location, the two elements will overlap, making it impossible for the user to click the toggle button.
   - **Fix:** Ensure the toggle button has a high enough `z-index` and that the password input has enough right padding (for example `48px`, or more if a manager icon also appears) so the text, toggle, and manager icons do not overlap. Test with the password managers your users actually run.

---

## 3. Accessibility Standards & WCAG Compliance

A poorly implemented custom password field violates several Web Content Accessibility Guidelines (WCAG):

### WCAG 1.3.1 - Info and Relationships (Level A)
- **Rule:** Information, structure, and relationships conveyed through presentation can be programmatically determined or are available in text.
- **Violation:** Placing visual guidelines or requirements next to the input without linking them via `aria-describedby` means screen reader users never hear the rules when entering characters.

### WCAG 2.1.1 - Keyboard (Level A)
- **Rule:** All functionality of the content is operable through a keyboard interface.
- **Violation:** Styling a `<div>` or `<span>` to look like a "Show/Hide" toggle without giving it a `tabindex="0"` or adding an `Enter`/`Space` key listener makes the toggle completely unreachable for keyboard-only users. Use a native `<button type="button">`, which needs neither.

### WCAG 4.1.2 - Name, Role, Value (Level A)
- **Rule:** For all user interface components, the name and role can be programmatically determined; states, properties, and values that can be set by the user can be programmatically set.
- **Violation:** Creating a custom toggle button that lacks the `aria-pressed` state or proper accessible labelling prevents screen readers from announcing whether the password is currently hidden or exposed. Keep the accessible name constant ("Show password") and let `aria-pressed` carry the state; changing the name as well produces contradictory output such as "Hide password, toggle button, pressed".

### WCAG 3.3.8 - Accessible Authentication (Minimum) (Level AA, new in 2.2)
- **Rule:** A cognitive function test, such as remembering or transcribing a password, is not required to log in unless an alternative or assistance is provided.
- **Violation:** Blocking paste into the password field, or breaking password-manager autofill, removes the assistance this criterion relies on. Never block paste on password fields.

---

## 4. Screen Reader Speech Behaviors

Understanding how screen readers vocalize password inputs is essential for debugging. Exact wording depends on the screen reader, its version, and the user's verbosity and typing-echo settings, so verify with the tools your users run rather than relying on this summary:

| Screen Reader | Hidden (`type="password"`) | Revealed (`type="text"`) |
| :--- | :--- | :--- |
| **VoiceOver (macOS / iOS)** | Identifies the field as a secure text field and does not speak typed characters (it may play a click or say "bullet"). | Echoes typed characters like any text field, subject to typing-echo settings. The toggle announces its `aria-pressed` state change. |
| **NVDA (Windows)** | Identifies the field as protected and does not speak typed characters (it may say "star" or stay silent, depending on settings). | Echoes typed characters according to the user's typing-echo settings. |
| **JAWS (Windows)** | Identifies the field as protected and does not speak typed characters (it may say "star" or stay silent, depending on settings). | Echoes typed characters according to the user's typing-echo settings. |
