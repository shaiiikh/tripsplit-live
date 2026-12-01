# Build log

Build started: 1:28 PM PKT, Tuesday 1 December 2026.

## Slice 1: spec and plan (PR #1)

- Asked for: understand the brief, ask every open question, then write SPEC.md and PLAN.md and stop for approval.
- Built: 12 questions, then the spec, a 12-slice plan with Must and Later labels, decisions, roadmap and this log. No app code.
- Probed the real APIs instead of guessing: `GET /v1/models` confirmed both Paranine model IDs, and one tiny call per model showed both accept a strict JSON schema. The gpt-oss model also returns its reasoning in a separate field, which the app must never show.
- What broke: the first start time in this log was wrong (1:10, then 1:30). The real start is the brief's message timestamp, 1:28 PM. Lesson: every time comes from a timestamp, not from memory.
- What broke: the fresh reviewer found 12 gaps in the first draft. The worst were blocked profanity reaching the projector, a guard bypass through its own rate limit, and retries that could never succeed. All are fixed and listed in REVIEWS.md. Lesson: a reviewer with no memory of writing the doc finds what the author cannot see.
- What broke: after a Node upgrade, the shell could not find `node` until the nvm folder was put back on PATH.

## Slice 2: repo foundation (PR #2)

- Asked for: the repo basics from the brief: CI, secret scanning, licence, security policy, PR template, Dependabot, Node version, and the starter's email pages removed.
- Built:
  - `ci.yml` (lint, typecheck, test, build, with no secrets) and `secrets.yml` (gitleaks over the full history).
  - Every action pinned to a commit SHA, read-only permissions.
  - Vitest wired in.
  - 26 starter files deleted.
  - The motion reviewer agent made read-only.
- What broke:
  - The untouched starter already failed lint (a `require()` in the Tailwind config).
  - After a local build, ESLint started linting Next's own `.next` output: 500 KB of errors from generated code.
  - Fixed both: an import, and an ignore list in the ESLint config.
- What broke: adding Vitest failed on a peer-dependency clash. The starter pinned Node 20 types, and Vitest wants 22 or newer. Fixed by moving the types to Node 26, the same version as `.nvmrc` and Vercel's default.
