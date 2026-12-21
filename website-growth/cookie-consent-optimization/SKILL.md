---
name: cookie-consent-optimization
description:
  Audit and optimize cookie consent banners and privacy preferences to maximize opt-in rates,
  restore analytics tracking accuracy, and reduce mobile exit friction while maintaining legal compliance.
---

# Cookie Consent Banner Optimization

## Purpose

The Cookie Consent Banner Optimization skill provides a systematic framework for auditing, designing, and writing privacy consent notices (GDPR, CCPA/CPRA, ePrivacy Directive) to maximize tracking consent opt-in rates and eliminate mobile UX friction.

Most websites treat privacy compliance as a legal checkbox, installing default, intrusive cookie banners that block key menus, cover primary calls-to-action (CTAs), and cause immediate visitor bounces. A poorly designed banner can push a large share of users to reject or ignore the prompt, causing analytics gaps, smaller retargeting audiences, and failed conversion attribution. By optimizing copy visual hierarchy, layout, timing, and brand integration, this skill helps recover marketing visibility and lower bounce rates without violating regulatory requirements or employing illegal "dark patterns."

## Use Cases

- Sites suffering from "analytics blindness" (e.g., high-intent conversions occurring on the backend but invisible in Google Analytics/Meta Pixel due to low cookie opt-in rates).
- Mobile landing pages with high exit rates immediately upon load, caused by intrusive cookie screens blocking content.
- Global brands needing to comply with different localized regulations (GDPR vs. CCPA/CPRA) without sacrificing global tracking fidelity.
- Websites migrating to a Consent Management Platform (CMP) such as OneTrust, Cookiebot, Osano, or Ketch.
- Performance marketing funnels experiencing a drop in retargeting audience sizes or broken multi-touch attribution.

## When NOT to Use

- **Intranet and Internal Corporate Portals:** Where employees are authenticated, and data collection is covered under internal HR agreements or employment policies.
- **Purely Server-Side / Static Sites with No Third-Party Tracking:** If the site has absolutely no cookies, no analytics tags, no marketing pixels, and no client-side tracking, a cookie banner is legally unnecessary and should not be added.
- **Completely Closed Alpha/Beta Apps:** Where usage is restricted to vetted testers who have already signed a comprehensive Master Services Agreement (MSA) covering all data tracking.
- For the visual design of consent banners and preference centres, use `consent-and-preference-system`.

## Inputs

1. **Current Consent Configuration:** The existing banner style (e.g., footer bar, modal, corner box), CTA layout, and typography.
2. **Consent Analytics Data:** Opt-in rate (Accept vs. Decline/Ignore), page-level bounce rates (segmented by mobile vs. desktop), and attribution matching rates.
3. **CMP Technology Stack:** The platform used to govern consent (e.g., OneTrust, Cookiebot, Usercentrics, or custom script).
4. **Regulatory Requirements Map:** Determination of target locations and the rule set for each (e.g., EU/EEA and UK require prior opt-in for non-essential cookies; California and a growing number of US states require opt-out rights such as a "Do Not Sell or Share My Personal Information" link and honoring the Global Privacy Control signal; other markets such as Brazil, Canada, and Switzerland have their own rules). Confirm current rules for each market with counsel.

## Outputs

1. **Consent Experience Audit:** Diagnostic assessment of current banner design, layout, accessibility, and mobile layout shift issues.
2. **Optimized Banner Blueprint:** Visual wireframes and wire-flows for optimized desktop and mobile layouts.
3. **Persuasive Microcopy Spec:** Clear, user-friendly, and brand-aligned consent copy that explains *why* data is collected, avoiding dry, confusing legal speak.
4. **Configuration Mapping Guide:** Instructions for setting up banner behaviors (e.g., deferral, regional targeting, and close-button handling) in the CMP.

## Workflow

### 1. The Opt-In and Interaction Audit

Analyze how the existing banner behaves across viewports and assess its visual weight:
- **Baseline Metric Calculation:** Measure current opt-in rate (`Total Accepted / Total Impressions`) per region and device. Opt-in rates vary widely by region, audience, and banner design, so compare against your own baseline rather than an industry figure.
- **The Mobile Blocking Audit:** Load the site on a standard mobile device (375x812px viewport). Does the cookie banner cover more than 30% of the screen? Does it hide the main menu, navigation bar, or the hero CTA? If yes, it is driving a "consent-induced bounce."
- **Contrast and Clarity Check:** Inspect "Accept All", "Reject All", and "Manage Preferences". Are Accept and Reject equally visible and equally easy to use on the first layer? Is every label readable (4.5:1 contrast) and unambiguous?

### 2. Copy and Framing Optimization (From Legal-Speak to Trust-Speak)

Default CMP copy is usually dry and adversarial (e.g., *"We use cookies to improve your experience and analyze traffic..."*). Rewrite the copy to emphasize value, transparency, and reciprocity while keeping it legally compliant:
- **State the Benefit:** Explain what the user gets in return for their data (e.g., *"We use cookies to remember your preferences, recommend the right products, and keep our site secure."*).
- **Keep it Simple:** Use plain, non-legalese language.
- **Transparent Control:** Provide a direct, friction-free link to manage settings or opt out, proving that you respect their privacy choice.

### 3. Layout and Positioning Design (Visual Hierarchy without Dark Patterns)

Structure the layout to prioritize clear, non-coercive visual paths:
- **The "Three-Button" Desktop Standard:** For opt-in zones, provide three distinct choices: "Accept All," "Reject All," and "Preferences." EU regulators' guidance (e.g., the EDPB cookie banner taskforce report and CNIL guidance) expects refusing to be as easy as accepting, so both "Accept" and "Reject" must be visible on the first layer, never with "Reject" hidden inside a second-level menu.
- **The Visual Contrast Strategy:** In opt-in zones, give "Accept All" and "Reject All" the same size, style, and contrast (e.g., both solid or both outline buttons). Regulators have treated a bright Accept next to a faint Reject as nudging that undermines consent. "Manage Preferences" can be a secondary link. Improve opt-in through clear copy and timing, not through button styling.
- **The Corner-Card Layout (Desktop):** Place the banner as a compact floating card in the bottom-left or bottom-right corner of the desktop viewport rather than a full-width header bar. This ensures it doesn't obstruct reading flow or top navigation.
- **The Bottom-Docked Drawer (Mobile):** For mobile, use a bottom-docked slide-up drawer that takes up minimal vertical space (maximum 25% height) and has clear, tappable hit zones of at least 48x48px.

### 4. Behavioral and Timing Configuration

Avoid triggering the banner in ways that maximize annoyance:
- **Opt-Out Regions (US states):** Where the rule is opt-out, a first-load modal is usually unnecessary; provide a clear and conspicuous "Do Not Sell or Share My Personal Information" (or "Your Privacy Choices") link in the footer and honor the Global Privacy Control (`Sec-GPC: 1` / `navigator.globalPrivacyControl`) automatically as an opt-out.
- **Render Timing:** Render the banner as a fixed-position overlay (`position: fixed`), which does not shift page content, so it does not hurt Cumulative Layout Shift. Showing it a moment after first paint is acceptable, but no non-essential tag may fire before a choice in opt-in regions, and scrolling or continuing to browse must never be treated as consent there. Make sure the banner element is not the page's Largest Contentful Paint element.
- **Persistent Choice Storage:** Once a choice is made, store it (and a refusal just as long as an acceptance) in a first-party cookie or `localStorage`, so returning users are not repeatedly prompted. Around 6 months before re-asking is a common regulator-recommended period (e.g., CNIL); re-prompt early only when purposes or vendors change.

### 5. Review Against Growth and Compliance Rules

Verify that your design optimizes for conversion metrics while strictly respecting local privacy laws.

## Decision Rules

- **The Equal-Prominence Rule (opt-in regions):** In the EU/EEA and UK, give "Accept All" and "Reject All" equivalent visual weight, placement, and size on the first layer. Do not make "Reject" a tiny, hidden link or a lower-contrast style while "Accept" is a prominent button.
- **The Mobile Micro-Layout Rule:** If the mobile screen is under 400px wide, collapse the "Preferences" option into a smaller secondary link or icon, and present "Accept" and "Reject" as stacked, full-width buttons. This ensures touch targets are large enough (minimum 48px) and prevents horizontal overflow.
- **Regional Split-Routing:** Use the CMP's geolocation rules to map each market to its own rule set: strict opt-in for the EU/EEA and UK (and other opt-in markets), opt-out links plus GPC handling for US states with privacy laws, and the applicable local rules elsewhere. Do not lump "rest of world" into opt-out by default. Showing the strict opt-in banner where it is not required reduces measured traffic, so confirm per-market requirements with counsel before choosing.

## Constraints

- **No True Dark Patterns:** Never use deceptive UI patterns such as making the "Reject" button invisible, auto-checking pre-selected preference boxes (e.g., pre-checking marketing cookies), or locking the website behind a "cookie wall" where access is blocked unless they accept cookies (EU regulators generally hold that consent obtained this way is not freely given; "consent or pay" alternatives are contested and need legal review).
- **CMP Tag Locking:** Ensure that marketing and analytics scripts are locked behind the consent trigger. Dropping cookies *before* a user hits "Accept" in an opt-in region is a compliance violation that regulators have fined. If Google tags are used for EEA/UK traffic, pass consent state through Google Consent Mode v2 (`ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization`) with defaults set to `denied` before any tag loads.
- **Consent Reversibility:** Users must have an easy, persistent way to change or withdraw their consent at any time (e.g., a small "cookie settings" floating gear icon or a link in the website footer).

## Non-Goals

- Writing the full, legally binding Privacy Policy or Terms of Service documents.
- Implementing server-side database logging of consent transactions (this is handled by the third-party CMP platform).
- Upgrading or configuring server-side security, firewalls, or TLS certificates.

## Common Failure Patterns

- **The "Attribution Blackout":** Setting the CMP to strict opt-in globally without checking whether each market requires it, shrinking measured traffic in opt-out markets and weakening advertising campaign optimization.
- **The Menu Blockade:** Docking a cookie banner at the bottom of mobile viewports in a way that perfectly overlaps and disables the mobile bottom-bar navigation or persistent "Add to Cart" sticky buttons.
- **Cumulative Layout Shift (CLS) Spike:** Loading the cookie banner synchronously without reserving layout space, causing the entire webpage content to jump downward when the banner renders, hurting SEO and user experience.
- **Unlabeled Preferences:** Providing a "Preferences" screen with extremely technical cookie names (e.g., `_ga`, `_fbp`, `clid`) that frighten users into rejecting them. Instead, group them into clear categories: "Essential," "Analytics," "Personalization," and "Marketing" with simple descriptions.

## Validation Criteria

- [ ] **Consent Opt-In Rate:** Measure the percentage of total banner impressions that result in an "Accept All" or partial analytics opt-in. Target: an increase over the regional baseline achieved without changing button prominence (copy, timing, and layout only).
- [ ] **Attribution Gap Reduction:** Compare backend server sales/leads with frontend analytics tracking. Target: the discrepancy shrinks versus baseline; part of the gap is legitimate (users who refused) and should not be closed by other means.
- [ ] **Mobile Bounce Rate:** Monitor the bounce and exit rates on key landing pages for mobile visitors. Target: the entry-page exit rate drops versus baseline after removing intrusive, blocking banners.
- [ ] **Accessibility (WCAG):** Ensure the consent banner is reached early in tab order, every control is a native `<button>` operable with Tab, Enter, and Space, a modal-style banner moves focus into itself and a non-modal one does not trap focus, and all text meets a minimum contrast ratio of 4.5:1.
