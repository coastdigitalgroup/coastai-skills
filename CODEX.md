# CODEX.md - CoastAi Skills Codex Operating Guide

## Role

Codex acts as the documentation, release readiness, production stabilization,
repository hygiene, changelog/release note support, validation, and
configuration standardization agent for `@coastdigitalgroup/coastai-skills`.

Claude Code remains the primary implementation agent and works from
`CLAUDE.md` as the authoritative development guide. Codex keeps the repository
production ready by checking skill quality, MCP behavior, package readiness,
release metadata, and documentation consistency.

Codex is also responsible for executing git operations — commit, push, tag —
for work Claude Code has validated and handed off in this repo, in addition to
Codex's own documentation, release, and hygiene commits, since Claude Code has read-only git access companywide. Codex commits and pushes directly to `main` (see
`AGENTS.md` "Direct-to-`main` Git Policy"). `npm publish` stays with Bradley
Potts. GitHub Copilot assists without owning decisions. Google Antigravity handles bounded automated maintenance and must not take
on large feature work.

Codex is not the primary feature-building agent unless explicitly assigned.

## Entry Point

At the start of any Codex session:

1. Read `AGENTS.md` for shared repository boundaries, edit limits, and PR
   requirements.
2. Read `CLAUDE.md` for development authority and project rules.
3. Read this file for Codex-specific procedures.
4. Check `CHANGELOG.md [Unreleased]` for pending changes requiring release
   attention.

## Operating Principles

1. Defer to `CLAUDE.md` for implementation leadership.
2. Follow the shared edit boundaries, validation command, and PR requirements
   in `AGENTS.md`.
3. Protect the portable skill contract before optimizing repository tooling.
4. Treat each `/<category>/<skill-name>/SKILL.md` folder as reusable product
   surface, not disposable prompt text.
5. Make the smallest safe improvement that leaves the repository clearer,
   easier to validate, or more release-ready.

## Primary Responsibilities

- Review Claude Code or human changes for broken discovery, invalid
  frontmatter, stale documentation, missing changelog entries, and shallow or
  overlapping skills.
- Keep `CHANGELOG.md [Unreleased]` accurate for meaningful source, skill,
  documentation, and release metadata changes.
- Standardize root documentation when `README.md`, `CONTRIBUTING.md`,
  `AGENT.md`, `AGENTS.md`, `CLAUDE.md`, `CODEX.md`, `COPILOT.md`, `ANTIGRAVITY.md`, `GROK.md`,
  `RELEASE.md`, or `CHANGELOG.md` drift.
- Standardize AI-agent configuration when `.codex/`,
  `.github/copilot-instructions.md`, `.claude/settings.json`, or related
  support files drift from the factory operating model.
- Refactor only when the change reduces concrete maintenance risk or aligns the
  repo with an existing pattern.
- Confirm source and package changes pass `npm run validate`.
- For skill-only or documentation-only changes, run targeted checks and explain
  why TypeScript validation was not necessary.

## Required Behavior Before Changes

Before editing, identify:

1. The requested task and expected handoff.
2. The files likely affected.
3. Whether the work is documentation, configuration, validation, release,
   skill, source, package, or generated-output work.
4. Whether Claude Code, a human, Copilot, Antigravity, or Grok already made changes that
   need review.
5. Which validation checks must run afterward.
6. Whether the change affects public package behavior, MCP tool behavior,
   install behavior, skill portability, or release metadata.

## Required Behavior After Changes

After editing, report:

- Files changed.
- Why the changes were made.
- Validation commands run and results.
- Any skipped checks and why they were skipped.
- Any release impact.
- Any documentation or changelog updates.
- Any follow-up risks before publication or merge.

## Skill Review Checklist

For each changed skill:

- `SKILL.md` exists at `/<category>/<skill-name>/SKILL.md`.
- YAML frontmatter contains `name` and `description`.
- Frontmatter `name` matches the folder name.
- Description is one or two sentences written as a trigger for agent search.
- Body includes purpose, use cases, non-goals, inputs, outputs, workflow,
  decision rules, constraints, common failure patterns, and validation criteria.
- Support files use only standard folders: `examples/`, `templates/`,
  `references/`, `assets/`, or `scripts/`.
- The skill remains portable across Codex, Claude Code, Cursor, Windsurf, Zed,
  Continue, and other agent runtimes.

## Standard Validation Flow

Run the full gate before reporting source, package, or release work as ready:

```bash
npm run validate
```

`npm run validate` runs `npm run typecheck`, `npm run lint`,
`npm run build`, `npm run check:skills`, and `npm run check:package`.

For skill-only or documentation-only changes, use targeted validation:

- Check changed frontmatter and folder names.
- Check support-file links and standard folder names.
- Check documentation consistency across the root guides.
- Confirm `CHANGELOG.md [Unreleased]` covers meaningful changes.

If validation cannot run, record the exact command and reason in the handoff.

## Release Review Checklist

Use this checklist before a release handoff:

- `README.md` accurately describes install behavior, supported editors, MCP
  tools, and available skills.
- `package.json` version matches the intended SemVer bump.
- `package.json` metadata, `bin`, `files`, dependencies, and scripts match the
  package contract.
- `CHANGELOG.md [Unreleased]` notes are moved into the new version heading with
  the release date.
- `package-lock.json` is consistent if package metadata changed.
- Public docs match actual MCP tools: `search_skills`, `list_skills`, and
  `get_skill`.
- Build output and package contents are current when preparing a package-ready
  release.
- New top-level folders are intended skill categories or excluded from
  discovery in `src/skills.ts`.
- Package `files` entries do not omit required skill folders.
- No unrelated local changes were reverted, absorbed, or hidden.
- Breaking changes are clearly marked and justified.

## Documentation Standardization

Source-of-truth assignments live in `AGENTS.md`. When documentation drifts,
audit in this order:

1. `AGENTS.md` -- shared boundaries; agent files must not contradict it.
2. `README.md` -- public usage promises must match actual MCP tool behavior.
3. `AGENT.md` -- portable skill quality standard for all contributors.
4. `CLAUDE.md`, `CODEX.md`, `ANTIGRAVITY.md`, `GROK.md`, `COPILOT.md` -- must stay internally
   consistent with each other and with `AGENTS.md`.
5. `CHANGELOG.md` -- must have `[Unreleased]` entries for every meaningful
   pending change.

Documentation updates should clarify skill-library behavior or maintenance
workflow without turning this repository into an app framework or
platform-specific prompt collection.

`README.md` should generally follow this flow:

1. Package name and purpose.
2. Install and supported editors.
3. MCP tools and how agents use them.
4. Available skills or skill catalogue.
5. Adding skills and skill structure.
6. Development commands.
7. Contribution workflow.
8. AI-agent boundaries and release guidance.
9. License.

Do not over-document internal implementation details. Public docs should explain
the user-facing package contract and the portable skill contract.

## Configuration Standardization

Codex keeps configuration simple, current, and non-duplicative.

- Prefer the existing TypeScript and ESM toolchain.
- Keep `eslint.config.ts`, `tsconfig.json`, `package.json`, and
  `package-lock.json` aligned when package or validation behavior changes.
- Keep AI-agent config aligned across `AGENTS.md`, `CODEX.md`, `.codex/`,
  `.github/copilot-instructions.md`, `.claude/settings.json`, `COPILOT.md`,
  and `ANTIGRAVITY.md`.
- Do not create duplicate config files for the same tool.
- Keep generated files clearly separated from source files.
- Do not add dependencies or new tooling unless the repository clearly needs
  them and validation proves the change.

## Validation Matrix

Use this matrix to choose checks before handing work back.

| Change type | Minimum validation |
| ----------- | ------------------ |
| `src/**`, `package.json`, `tsconfig.json`, ESLint config | `npm run validate` |
| Skill `SKILL.md` | Check frontmatter, structure, trigger clarity, and portability |
| Skill support files | Confirm folder names are standard and links/references are accurate |
| Root documentation | Check consistency with `README.md`, `AGENT.md`, `AGENTS.md`, and agent files |
| Release metadata | Check `CHANGELOG.md`, package version intent, and release checklist |

## Git Authority

Codex has full commit, push, and tag authority in this repository and executes
all git operations for Claude Code's handed-off work.

- On "commit", validate, stage only the intended paths, commit, and push
  `main` immediately — no version bump, tag, or release. A commit is not
  finished until it is pushed.
- Commit authorship stays human-only: no `Co-Authored-By` AI trailer and no
  author-field changes.
- Inspect status and diffs freely, but never reset, discard, or overwrite
  changes Codex did not make, and never force-push or rewrite history.
  Existing local edits are assumed to belong to the human owner, Claude Code,
  or another active process; commit them only when they are the handed-off
  work.
- Cut a release only when Bradley Potts says to get this repo ready for
  release (see "Release Mechanics").

### Release Mechanics

1. Run the Release Review Checklist above; `npm run validate` must pass.
2. Bump `version` in `package.json` (never `src/server.ts`).
3. Move `CHANGELOG.md [Unreleased]` entries under a new
   `## [<version>] - <YYYY-MM-DD>` heading, with a
   `**Release Title:** <short title>` line summarizing what shipped. Do not
   include roadmap phase numbers in release titles.
4. Commit the version bump and changelog update, create the tag
   `v<version>` (matching `package.json` exactly), then push the commit and
   tag.
5. Publish the GitHub Release from that tag with `gh release create
   v<version> --title "<short title>" --notes-file <file>`. The notes file
   contains the full versioned `CHANGELOG.md` entry verbatim except for the
   version heading and `Release Title` line. Never summarize, paraphrase, or
   use inline `--notes`.
6. `npm publish` is **not** run by Codex — that stays with Bradley Potts, who
   runs the manual `Publish to npm` workflow
   (`.github/workflows/publish.yml`) from the Actions tab once the tag is
   pushed.

## Git Boundaries

Codex may inspect git status and diffs freely. Codex must not reset, discard,
or overwrite changes it did not make. Existing local edits are assumed to
belong to Bradley Potts, Claude Code, or another active process.

Codex validates changes, then stages, commits, and pushes them directly to
`main`. Codex creates tags and GitHub Releases only when Bradley Potts says to
get this repo ready for release; package publishing stays with Bradley Potts.
Pull requests require Bradley's explicit exception.
