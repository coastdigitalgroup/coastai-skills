# Switch Accessibility Specifications

This reference document outlines the core accessibility standards, browser/assistive technology interactions, and design metrics required to deliver a compliant and inclusive toggle switch.

---

## 1. Semantic Markup & ARIA Properties

### The `role="switch"` Widget Role
The ARIA `switch` role (a widget role, not a landmark) indicates a binary state (On or Off) that takes immediate effect when selected. It inherits from `role="checkbox"`, but differs in how it communicates intent:
- A **checkbox** implies selection of an option which will be submitted *later* as part of a form batch.
- A **switch** implies action that takes place *immediately* (e.g., turning on Bluetooth or switching a page layout).

### Essential ARIA Attributes

| Attribute | Value | Description |
|---|---|---|
| `role="switch"` | String | Informs assistive technology that this element behaves as a toggle switch. |
| `aria-checked` | `"true"` or `"false"` | Communicates the active or inactive state of the switch. **Required** when using the `<button>` implementation. |
| `aria-labelledby` | String (ID reference) | Direct association with the text node labeling the switch. Preferred over inline labels. |
| `aria-describedby` | String (ID reference) | Identifies descriptive metadata (e.g., "Allow system connections to peripheral devices"). |

---

## 2. Keyboard Interaction Model

A fully accessible switch must respond to both mouse and keyboard events. Tab focus and activation keys must follow native expectations:

| Action | Key | Expected Behavior |
|---|---|---|
| **Focus** | `Tab` | Moves focus onto the switch component. Adds a high-contrast focus ring. |
| **Blur** | `Tab` / `Shift + Tab` | Safely leaves the component and moves focus to the adjacent interactive element. |
| **Activation** | `Space` | Toggles the switch state (`aria-checked` flips, checkbox toggles state). |
| **Activation** | `Enter` | For `<button role="switch">`, toggles state natively. For `<input type="checkbox" role="switch">`, custom listeners must be added to trigger activation on Enter. |

*Note: Swiping gestures (touch dragging) are fine as visual sugar but must never replace direct keyboard button activation.*

---

## 3. Contrast Requirements (WCAG 2.2)

To satisfy **WCAG 2.2 Success Criterion 1.4.3 (Contrast - Minimum)** and **1.4.11 (Non-text Contrast)**, the visual elements of the switch must meet specific ratios:

```text
    Label Text (Push Notifications) -----> Min 4.5:1 Contrast (AA)

     [===== (O) =====]
      ^      ^
      |      +------ Thumb element -> Min 3:1 Contrast against track
      +------------- Track background -> Min 3:1 Contrast against body when ON
```

1. **Text Contrast:** The text label describing the switch must maintain a **4.5:1** contrast ratio against the background.
2. **Component Contrast (Non-Text):** The border, background track, and thumb must have at least **3:1** contrast against the adjacent background in both active (On) and inactive (Off) states, unless they are purely decorative or their state is communicated via visible text.
3. **No Red/Green Bias:** Colorblind users (e.g., protanopia, deuteranopia) cannot differentiate between standard red (Off) and green (On) states. Relying *only* on color changes is a violation of WCAG 1.4.1. The state transition must also be represented by spatial movement of the thumb (left vs. right alignment) or supplementary textual labels.

---

## 4. Touch Targets & Spacing (WCAG 2.2 Success Criterion 2.5.8)

In modern web layouts, tap targets must be easy to activate for users with limited motor control.
- **Minimum Interactive Target Size:** The target must be at least **24x24 CSS pixels** (WCAG 2.2 SC 2.5.8 Target Size (Minimum), Level AA). Aim for **44x44 CSS pixels** on touch layouts (SC 2.5.5 Target Size (Enhanced), Level AAA).
- **Remediation Tip:** Since a styled switch track is typically compact (e.g., 48x24px), inflate the clickable box toward 44x44px. For a `<button>` switch, an absolutely positioned `::after` on the button works because the pseudo-element is part of the button. For a checkbox switch, enlarge the invisible input itself (for example `inset: -10px`); a pseudo-element on a wrapper is not part of the input and does not toggle it. An associated `<label>` also enlarges the effective target.

---

## 5. Screen Reader Speech Profiles

Typical announcements for `role="switch"` (exact wording varies by screen reader version, browser, and verbosity settings, so verify with the tools your users run):

- **VoiceOver (macOS / iOS):** *"Push notifications, off, switch"* (when toggled: *"on"*).
- **NVDA (Windows):** *"Push notifications, switch, off"* (when toggled: *"on"*).
- **JAWS (Windows):** announces the name, a switch or toggle role, and an on/off state.

If a screen reader announces "checkbox, checked" instead, check that `role="switch"` is actually present on the focused element.
