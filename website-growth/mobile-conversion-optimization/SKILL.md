---
name: mobile-conversion-optimization
description:
  Audit and optimize the mobile-specific user experience to close the "Mobile
  Conversion Gap." Trigger this skill when mobile conversion rates are
  significantly lower than desktop, or when mobile bounce rates on key landing
  pages are high.
---

# Mobile Conversion Optimization

## Purpose

The Mobile Conversion Optimization skill provides a systematic framework for
identifying and neutralizing friction points unique to the mobile experience.
While desktop users benefit from large screens and precise input (mouse), mobile
users face constraints in screen real estate, attention span, and "fat-finger"
interactions. This skill focuses on closing the **Mobile Conversion Gap**—the
common delta between desktop and mobile conversion rates—by optimizing for
portability, speed, and thumb-driven ergonomics.

## Use Cases

- Sites where mobile traffic is high (50%+) but mobile conversion rate (CVR) is
  less than 50% of the desktop CVR.
- Optimizing mobile-first landing pages for social media campaigns (TikTok,
  Instagram).
- Reducing mobile cart abandonment in e-commerce.
- Improving lead capture form completion on small screens.

## When NOT to Use

- **B2B Power Tools:** Complex, spreadsheet-heavy admin dashboards designed
  primarily for desktop workflows.
- **Pure App Environments:** Native mobile apps have different UX patterns and
  technical constraints better served by Mobile App Optimization.
- **Early-Stage Acquisition:** If the traffic source itself is the problem
  (e.g., accidental clicks from mobile games), CVR optimization won't fix it.

## Inputs

1. **Comparative Analytics:** Conversion Rate (CVR) and Bounce Rate broken down
   by device (Mobile vs. Desktop vs. Tablet).
2. **Mobile-Specific Session Recordings:** To observe where users struggle with
   tap targets or scrolling.
3. **Current Viewport Data:** The most common screen sizes and resolutions for
   your mobile audience.
4. **Checkout/Lead Funnel:** Screenshots or access to the mobile version of the
   primary conversion path.

## Outputs

1. **Mobile Friction Audit:** Identification of viewport-blocking elements,
   tiny tap targets, and "thumb-unfriendly" layouts.
2. **Optimized Mobile Wireframe/Specs:** Guidance on "Thumb-Zone" placement,
   sticky elements, and simplified navigation.
3. **Input & Form Optimizations:** Specific HTML5 input type requirements and
   labeling improvements for mobile keyboards.
4. **Performance & Speed Roadmap:** Recommendations to improve mobile-specific
   loading metrics (LCP, INP).

## Workflow

### 1. Calculate the Mobile Conversion Gap

Determine the priority level by comparing device performance.
- Formula: `(Mobile CVR / Desktop CVR) * 100`.
- **Target:** There is no universal ratio; mobile CVR is commonly well below
  desktop, especially for high-consideration purchases. Compare the ratio with
  your own history and with industry benchmarks from your analytics or
  commerce platform, and prioritize pages where mobile traffic share is high and
  the ratio is lowest.

### 2. Conduct the "Thumb-Zone" Audit

Overlay a "Thumb-Zone" map onto your key conversion pages.
- Are primary CTAs in the "Natural" reaching area (the bottom 2/3 of the screen)?
- Are secondary links tucked into the "Hard" to reach corners (the top corners)?
- Is the navigation menu reachable without shifting the hand grip?

### 3. Neutralize Mobile Friction Points

Audit and fix common mobile-only bottlenecks:
- **Sticky CTAs:** For long pages, implement a sticky "Buy" or "Sign Up" button
  at the bottom of the viewport so the user never has to scroll back up.
- **Tap Target Size:** Make primary interactive elements at least 44x44 CSS px
  (Apple guidance; Android Material uses 48x48 dp). WCAG 2.2 SC 2.5.8 (Level AA)
  sets the floor at 24x24 CSS px or equivalent spacing; 44x44 is the AAA
  criterion 2.5.5.
- **Remove "Intrusive Interstitials":** Audit pop-ups and overlays. Google's
  page experience guidance treats overlays that cover the main content right
  after landing from search, or that must be dismissed before reading, as
  intrusive. Replace them with small banners or inline modules, and make any
  remaining overlay closable with a visible 44x44 close button and the Escape
  key.
- **Keyboard Optimization:** Ensure every field triggers the correct keyboard
  (e.g., `type="tel"` for phone, `type="email"` for email).

### 4. Streamline the Visual Narrative

Simplify the page for the "On-the-Go" user.
- **The "Squint Test":** If you squint at the mobile screen, is the one primary
  action still obvious?
- **Progressive Disclosure:** Hide secondary information behind "Read More"
  toggles or accordions to keep the vertical scroll manageable.
- **Mobile-Specific Assets:** Use images that are cropped for vertical viewing
  rather than just shrinking wide desktop photos.

### 5. Review Against Decision Rules

Verify that the mobile experience is optimized for speed, reachability, and
focus.

## Decision Rules

- **Reach Over Beauty:** If a design choice looks good on desktop but puts the
  primary button in the "Hard" thumb zone on mobile, prioritize reachability.
- **The "One-Handed" Rule:** A user should be able to complete the primary
  conversion action using only their thumb, without repositioning their phone.
- **Speed is CVR:** Slower mobile pages convert worse; quantify the
  relationship on your own site by comparing conversion across LCP and INP
  buckets in real-user monitoring data. Hold mobile pages to the Core Web
  Vitals "good" thresholds at the 75th percentile (LCP 2.5 s or less, INP
  200 ms or less, CLS 0.1 or less) and prefer lightweight assets and native
  browser patterns over heavy scripts.
- **Sticky by Default:** On any page longer than 1.5 viewports, the primary
  CTA should be persistent or repeat at each major section; test the sticky
  version against the repeated-inline version.

## Constraints

- **Viewport Fidelity:** Optimizations must be tested on real mobile devices or
  high-fidelity simulators; desktop "Inspect" mode does not accurately simulate
  mobile touch behavior or network latency.
- **Technical Implementation:** Some sticky or fixed-position patterns may
  conflict with mobile OS UI (like bottom navigation bars) and require CSS
  adjustment for "Safe Areas": add `viewport-fit=cover` to the viewport meta
  tag and pad fixed bars with `env(safe-area-inset-bottom)`.
- **Brand Consistency:** Mobile-specific simplifications must not strip away
  essential brand identity or legal requirements.

## Non-Goals

- Building a native mobile application.
- Improving mobile-specific SEO (AMP, mobile-first indexing).
- Deep technical performance tuning (server-side caching, CDN config), though
  front-end performance is relevant.

## Common Failure Patterns

- **The "Desktop Mirror":** Simply stacking desktop elements vertically without
  considering the hierarchy or reachability.
- **Tiny Touch Targets:** Placing links too close together, leading to "rage
  clicks" and accidental navigation.
- **The Keyboard Block:** Fixed headers or footers that overlap the input field
  when the mobile keyboard is active. Hide sticky bars while a form field has
  focus, or use the `interactive-widget=resizes-content` viewport setting or
  the `visualViewport` API so fixed elements sit above the keyboard.
- **Hidden CTAs:** Forcing the user to scroll through a long hero image or
  paragraph before seeing the first button.
- **Heavy Media:** Using desktop-sized images that take seconds to load on
  mobile 4G/5G connections.

## Validation Criteria

- [ ] **Mobile-to-Desktop CVR Ratio:** Measure the improvement in the ratio after
  optimization.
- [ ] **Mobile Add-to-Cart (ATC) Rate:** Percentage of mobile visitors who start the
  conversion process.
- [ ] **Interaction to Next Paint (INP):** Mobile INP at the 75th percentile is
  200 ms or less in field data (CrUX or your RUM tool).
- [ ] **Form Error Rate (Mobile):** Measure if errors decrease after implementing
  optimized input types and labels.
