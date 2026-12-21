---
name: post-conversion-momentum
description:
  Audit and optimize the "Thank You" or success page experience to drive
  secondary actions, maintain engagement, and leverage the post-conversion
  "trust peak." Trigger this skill when users drop off immediately after a
  primary conversion without taking logical next steps.
---

# Post-Conversion Momentum

## Purpose

The Post-Conversion Momentum skill provides a systematic framework for
transforming the "Thank You" page from a dead-end into a discovery hub. When a
user has just converted (signed up, purchased, or downloaded), their trust and
engagement levels are at a peak. This skill focuses on capturing that momentum
to drive secondary actions—such as referrals, social sharing, profile
completion, or immediate product usage—thereby increasing Lifetime Value (LTV)
and viral growth.

## Use Cases

- **E-commerce:** Driving repeat purchases or social sharing after a checkout.
- **SaaS Signups:** Encouraging immediate profile setup, team invites, or
  integration connection.
- **Lead Generation:** Moving a user from a whitepaper download to a demo
  request or webinar registration.
- **Newsletter Subscriptions:** Prompting users to follow on social media or
  add the sender address to their contacts so the next email is not filtered.

## When NOT to Use

- **High-Friction Primary Conversions:** If the primary conversion was
  exhausting or difficult, avoid asking for more immediately; focus on
  confirmation and reassurance first.
- **Privacy-Sensitive Transactions:** In fields like healthcare or legal
  services, social sharing or public-facing secondary actions may be
  inappropriate.
- **Transactional Confirmation Only:** For purely administrative changes (e.g.,
  "Password Changed" or "Email Updated"), momentum building is often overkill.

## Inputs

1. **Primary Conversion Data:** What action did the user just complete?
2. **Desired Secondary Actions:** A prioritized list of next steps (e.g.,
   referral, app download, survey).
3. **User Success Path:** What is the most logical next step for the user to
   get value from their recent conversion?
4. **Current Post-Conversion Metrics:** Bounce rate on the "Thank You" page and
   conversion rate for secondary actions.

## Outputs

1. **Momentum Audit:** Identification of friction points or "leaks" on the
   existing success page.
2. **Secondary Action Strategy:** A prioritized map of what to ask for and when.
3. **Success Page UI Specs:** Recommendations for layout, copy, and visual
   prompts for the optimized success page.
4. **Tracking Plan:** Requirements for measuring the lift in secondary
   conversions.

## Workflow

### 1. Identify the "Momentum Window"

Recognize that the user has just committed and is still on the page with their
attention on your product. Map the immediate state for this conversion type
(e.g., relief after a purchase, curiosity after a download, eagerness to start
after a signup) and pick a next step that fits it.

### 2. Prioritize Secondary Actions

Don't ask for everything. Choose ONE primary secondary action and at most two
tertiary ones.

- **High Intent:** Move them deeper into the product (e.g., "Connect your
  calendar").
- **High Growth:** Leverage them for acquisition (e.g., "Invite a teammate").
- **High Retention:** Build a community connection (e.g., "Join our Discord").

### 3. Apply the "Principle of Least Effort"

Make the next step easier than the last.

- Use pre-filled fields.
- Provide "One-Click" options for social sharing or invites.
- Use "Magic Links" to bypass login if the user needs to go into an app.

### 4. Optimize the Confirmation Narrative

Move beyond "Success!"

- **Validate the Decision:** Reiterate the value they are about to receive.
- **Set Expectations:** Tell them exactly what happens next (e.g., "Your report
  will arrive in 5 minutes").
- **Bridge to Action:** Connect the confirmation to the next step (e.g., "While
  you wait, why not invite your team?").

### 5. Review Against Decision Rules

Ensure the momentum-building elements don't overshadow the primary
confirmation.

## Decision Rules

- **The "One Main Path" Rule:** The success page should have one clear,
  dominant call to action for the secondary goal.
- **The Relevance Rule:** The secondary action must be a logical extension of
  the primary conversion (e.g., don't ask for a referral if they haven't seen
  the product value yet; ask for profile setup instead).
- **The "Confirmation First" Rule:** The user's primary need is to know the
  action was successful. This must be the most prominent element on the page.
- **Value Reciprocity:** If asking for a secondary action that benefits the
  business (like a referral), offer immediate value in return (like a discount
  or bonus content).

## Constraints

- **Confirmation First:** The success page must clearly confirm the user's completed action before any secondary ask is introduced.
- **Non-Exploitative Tone:** Post-conversion messaging must feel like a natural extension of the relationship — not a bait-and-switch that undermines trust.
- **Subordinate CTAs:** Secondary actions must be visually subordinate to the confirmation and must not create confusion about whether the primary action succeeded.

## Non-Goals

- Email-based onboarding sequences triggered after conversion.
- Full user activation or product onboarding flow design (see `user-onboarding-optimization`).
- Loyalty program design or long-term retention strategy.

## Common Failure Patterns

- **The "Dead End":** A success page that only says "Thank you" and has no
  further links.
- **The "Ask Overload":** Presenting five different buttons for social sharing,
  newsletters, and surveys simultaneously.
- **Delayed Gratification:** Forcing the user to check their email to get the
  value they just signed up for, instead of providing an immediate "Success
  Download."
- **Broken Context:** Asking the user to re-enter information they just
  provided in the primary conversion form.

## Validation Criteria

- [ ] **Secondary Conversion Rate:** The percentage of users who complete the
  additional action on the success page.
- [ ] **Bounce Rate on Success Page:** A high bounce rate indicates a missed
  opportunity for momentum.
- [ ] **Time to Activation:** Measure if post-conversion prompts (like profile
  setup) decrease the time it takes for a user to reach their "Aha! Moment."
- [ ] **Referral Volume:** Track the increase in organic invites originating
  specifically from the "Thank You" page.
