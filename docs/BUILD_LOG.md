# Build log

Build started: 1:28 PM PKT, Tuesday 1 December 2026.

## Slice 1: spec and plan (PR #1)

- Asked for: understand the brief, ask every open question, then write SPEC.md and PLAN.md and stop for approval.
- Built: 12 questions, then the spec, a 12-slice plan with Must and Later labels, decisions, roadmap and this log. No app code.
- Probed the real APIs instead of guessing: `GET /v1/models` confirmed both Paranine model IDs, and one tiny call per model showed both accept a strict JSON schema. The gpt-oss model also returns its reasoning in a separate field, which the app must never show.
- What broke: the first start time in this log was wrong (1:10, then 1:30). The real start is the brief's message timestamp, 1:28 PM. Lesson: every time comes from a timestamp, not from memory.
- What broke: the fresh reviewer found 12 gaps in the first draft. The worst were blocked profanity reaching the projector, a guard bypass through its own rate limit, and retries that could never succeed. All are fixed and listed in REVIEWS.md. Lesson: a reviewer with no memory of writing the doc finds what the author cannot see.
- What broke: after a Node upgrade, the shell could not find `node` until the nvm folder was put back on PATH.
