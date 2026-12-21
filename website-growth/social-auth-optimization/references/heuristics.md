# Social Authentication Heuristics & Trust Patterns

## 1. Password Fatigue & The "Path of Least Resistance"
Users are more likely to sign up when they can use an existing identity instead of creating a new password. The cognitive load of creating a new, unique password (and remembering it) is a primary driver of registration abandonment.

## 2. The Reciprocity of Trust
Social authentication leverages the existing trust a user has with a provider (like Google or Apple) and transfers it to your platform. This is a form of "Trust by Association."

## 3. Permission Paradox
The more permissions you ask for, the less trust you receive.
- **High Trust:** Asking for `email` and `name` only.
- **Low Trust:** Asking for `access to contacts`, `calendar`, or `post on behalf of`.
Always start with the absolute minimum scope. You can ask for additional permissions later (Progressive Profiling) once the user has experienced value.

## 4. The iOS Apple Mandate
Apple's App Store Review Guideline 4.8 (as revised in January 2024) requires iOS apps that use a third-party or social login service to also offer an equivalent login option that limits data collection to name and email, lets users keep their email private, and does not track them for advertising without consent. Sign in with Apple is the usual way to meet it. Check the current guideline text before release. Web-only products are not bound by the guideline, but offering Sign in with Apple can still reduce friction for iPhone and Safari users; test it.

## 5. One-Tap & The "Surprise and Delight" Factor
Google One-Tap can raise signup conversion noticeably by removing the need for a user to find and click a sign-in button; measure the effect against your current flow. It presents a "Welcome back" or "Get started" prompt the moment they land, making the barrier to entry nearly invisible.
