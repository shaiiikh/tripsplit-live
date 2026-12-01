# Reviews

Every pull request gets two review layers before the owner approves it:

1. **Verification:** real check output pasted into the PR.
2. **Fresh review:** a subagent that did not write the change reviews it for security, accessibility, performance and clarity. Findings are fixed or answered here. After 3 rounds the remaining disputes go to the owner.

## PR #1: spec and plan

- Verification: docs only, no code, so lint, typecheck, tests and build do not apply. CI arrives in slice 2.
- Fresh review, round 1: 12 findings.
  - 11 fixed as suggested.
  - 1 fixed differently (#5), because the owner's answer overrides the reviewer's preferred fix.

| # | Finding | Outcome |
|---|---|---|
| 1 | Blocked profanity or emails would show verbatim on the projector | Fixed: redaction by reason. Injection keeps 40 characters; profanity and personal data keep only a label and shape. |
| 2 | Guard calls stored the raw blocked name in `ai_calls` | Fixed: guard calls store the redacted form; generator calls keep exact messages. |
| 3 | Names approved by hand while unchecked could reach the generator | Fixed: the nudge sends only clean-labelled names; the others count in "and N more". |
| 4 | Hitting the guard's own rate limit stored names as unchecked, a bypass | Fixed: an app limit rejects the name; only provider failure leads to unchecked. |
| 5 | Guard behaviour on a Paranine 429 contradicted the owner's answer | Fixed per the owner: a 429 means manual approval; two failures mean Gemini guard. |
| 6 | Sign-in before validation wasted sign-ins; "device" overstated; 60 cap rules and the sign-in IP claim unclear | Fixed: validate and rate limit before sign-in; "device" means browser session; the cap counts friends who are not hidden; seed only on an empty room; the IP claim is marked unverified. |
| 7 | An app-wide PIN lockout could lock the host out | Fixed: a soft 20-per-minute limit, no permanent lockout, existing sessions unaffected. |
| 8 | Reusing the idempotency key on retry would return 409 forever | Fixed: a fresh key per attempt; exactly-once enforced in `ai_results`. |
| 9 | A "free trip" plan and invented nudge names would pass validation | Fixed: per-day cost floor, a 30 to 100 percent budget band, names must be a subset, plus an output guard. |
| 10 | Money edge cases undefined | Fixed: total of at least 1, hidden friends cannot pay, AI buttons disabled with no friends or nobody owing, host figure defined as "up to". |
| 11 | Room could expire mid-class; no overall AI deadline | Fixed: the clock restarts on reset; a 45-second deadline per request; `maxDuration` 60. |
| 12 | Some break-the-UI cases missing; Firefox contradiction; unverified claims; trace meaning; no slack | Fixed: two tabs, refresh and 60-friend tests added to slice 7; Firefox in the manual checklist; claims marked unverified; trace defined; cut order starts with the larger cuts. |
