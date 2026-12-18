# CoastAi Skills Execution Todo

Phase 1 (Foundation) is complete -- see [ROADMAP.md](ROADMAP.md) for the
delivered-phases summary and [CHANGELOG.md](CHANGELOG.md) for
release-by-release detail. This file holds open work only: completed items
are removed once verified, not checked off. Priorities, execution order, and
scope limits live in [ROADMAP.md](ROADMAP.md#explicitly-out-of-scope).

## Phase 2 - Mature Operations

### P0: Skill Quality Hardening

Structure (every skill on the full section skeleton) and the overlap review
are done. What remains is a per-skill depth read -- the content quality pass
in `AUDIT.md` -- which only spot-checked the shortest files so far.

- [ ] Depth-audit each `website-design` skill -- flag shallow workflow
  guidance against the definition-of-done in `AGENT.md`
- [ ] Depth-audit each `website-development` skill -- decision rules,
  constraints, and failure patterns current with today's platform (e.g.
  advice written before a native API shipped)
- [ ] Depth-audit each `website-growth` skill -- workflow steps procedural
  enough to execute without guesswork, and legal or regulatory claims still
  current
- [ ] Fix or strengthen any skill that fails the audit; record each update in
  `CHANGELOG.md [Unreleased]`

### P1: Skill Coverage Expansion

- [ ] Survey agent queries and team usage to identify the top 5-10 skill gaps
  not yet covered by the library
- [ ] Prioritize categories with fewer than 5 skills or high agent miss-rate
- [ ] Add new skills only at full definition-of-done quality; no shallow drafts
- [ ] Keep each new skill portable across all agent runtimes

Candidate expansion areas (ready to build proactively). A 2026-12-18 survey of
the 311-skill library found these with no dedicated skill, only passing
mentions inside other skills. Proposed names; check each against existing
skills for overlap before writing:

- `website-development`
  - [ ] `structured-data-implementation` -- JSON-LD and schema.org types,
    validation, rich-result eligibility (today only touched by
    `search-snippet-optimization`)
  - [ ] `seo-metadata-and-indexing-implementation` -- titles, meta
    descriptions, Open Graph, canonicals, hreflang, robots, sitemaps
  - [ ] `largest-contentful-paint-optimization` -- LCP has no dedicated
    skill; CLS (`cumulative-layout-shift-mitigation`) and INP
    (`interaction-performance-optimization`) already do
  - [ ] `core-web-vitals-field-monitoring` -- real-user measurement,
    attribution, and regression alerting
  - [ ] `content-security-policy-implementation` -- CSP and related
    security headers (complements `trusted-types-implementation`)
  - [ ] `analytics-event-instrumentation` -- consent-aware event taxonomy,
    naming, and data-layer design
  - [ ] `accessibility-audit-and-remediation` -- page-level audit workflow
    tying the per-component accessibility skills together
- `website-growth`
  - [ ] `ab-test-design-and-analysis` -- hypothesis, sample size, run
    length, and reading results; many growth skills say "A/B test" without
    a method to follow
  - [ ] `conversion-copywriting-framework` -- value proposition, messaging
    hierarchy, and voice (headlines are only covered inside other skills)
  - [ ] `lifecycle-email-optimization` -- welcome, abandonment, and
    post-purchase sequences

### P2: Discovery and Search Improvements

- [ ] Run representative agent queries against current skills; identify false
  negatives where the right skill is not returned
- [ ] Decide on approach: improved descriptions, expanded body keyword scoring,
  or frontmatter aliases field
- [ ] Implement chosen approach and measure recall improvement
- [ ] Update skill descriptions where trigger phrases are too narrow

### P3: Versioning and Release Automation

- [ ] Add `release:propose` script that reads `CHANGELOG.md [Unreleased]` and
  proposes a semver bump (new skills -> minor, breaking changes -> major,
  fixes -> patch)
- [ ] Wire the script into `RELEASE.md` and `CODEX.md` release procedures
- [ ] Keep final version authority with Bradley Potts -- script is advisory
