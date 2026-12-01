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

## PR #2: repo foundation

- Verification: lint, typecheck, test and build run locally; the output is in the PR description. CI runs the same steps on the PR.
- Fresh review, round 1: 5 findings, 4 fixed, 1 left to the owner.

| # | Finding | Outcome |
|---|---|---|
| 1 | gitleaks-action scans only the pushed commit range, not the full history | Fixed: the workflow now downloads the gitleaks CLI at a pinned version, checks its SHA-256 and runs `gitleaks git` over every commit. |
| 2 | The proxy matcher lost a backslash, so `.` matched any character | Fixed: `\.` restored. |
| 3 | Missing Supabase env vars crashed every request with a cryptic error | Fixed: `lib/supabase/env.ts` validates both values with zod and fails with a clear message. |
| 4 | Restricting the motion reviewer to Read, Grep and Glob stops it reading Motion's guide over MCP | Owner's call: the brief asks for exactly those three tools. Adding the read-only MCP resource tool is offered in the PR. |
| 5 | The proxy comment claimed it always creates an anonymous session | Fixed: the comment now says it refreshes an existing session. |

## PR #4: database schema and RLS

- Verification: 22 of 22 database tests pass on local Supabase (`npm run test:db`); lint, typecheck, unit tests and build pass. The output is in the PR description.
- Regression proof: with the room lock or the payment advisory lock removed, the race tests fail (payments 3 of 3 runs, joins 2 of 3); with the locks restored, all 22 pass.
- Fresh review, round 1: no current hole (a catalog check showed browsers have no grants beyond reading their own rows). There were 8 findings, all fixed.

| # | Finding | Outcome |
|---|---|---|
| 1 | Default privileges would give browsers full access to future tables and functions | Fixed: default privileges revoked for `anon`, `authenticated` and `PUBLIC`; verified in `pg_default_acl`. |
| 2 | The race-condition guarantees had no tests | Fixed: 4 simultaneous joins for the last place, and 5 simultaneous taps with different keys. |
| 3 | Gaps: payment RLS, phone B's side, every function as anon, `friend_hidden`, hidden names left out, real second payments, email sign-up off | Fixed: 9 new tests. |
| 4 | A reused key with a different amount was silently accepted | Fixed: raises `idempotency_mismatch`. |
| 5 | Every blocked event bumped the room and pinged the projector, even in a flood | Fixed: rate-limit events skip the bump. |
| 6 | The payment trigger took no locks; approving after close was possible | Fixed: share locks on the room and the friend; approving needs an open room, while hiding is always allowed. |
| 7 | The public ping channel could be subscribed to, or spoofed, by someone who knows the topic | Accepted with mitigation: the topic is random and host-only, the ping carries no data, and the host debounces refetches (SPEC 4.3.1). |
| 8 | No database backstop for personal data; unbounded AI log text; `rate_hits` never pruned | Fixed: digit-run and "@" checks, size caps on AI logs. Pruning of `rate_hits` goes in the cleanup script (slice 11). |

## PR #6: design system

- Verification: lint, typecheck, 36 unit tests (contrast: 28 text checks at 4.5:1 and 8 control checks at 3:1) and build pass. Compiled CSS checked for every token class used.
- Fresh review, round 1: 10 findings, all fixed.

| # | Finding | Outcome |
|---|---|---|
| 1 | `surface2` became `surface-2`, so `bg-surface2` and `--c-surface2` did not exist: invisible skeletons and backgrounds | Fixed: the name conversion only splits on capitals; the compiled CSS now has the class and variable. |
| 2 | Backdrop tap and drag called `onClose` twice | Fixed: the dialog's close event is the only caller; closing from the `open` prop is not reported back. |
| 3 | The keyboard could cover the sheet's Save button | Fixed: `interactive-widget=resizes-content` for Android, and a `visualViewport` lift for iOS. |
| 4 | Input borders were 1.3:1, so controls were hard to see | Fixed: a new `inputBorder` token at 3:1 or more, with 8 new contrast checks for control borders. |
| 5 | No focusable way to close the sheet for screen-reader users | Fixed: a visible 44 px Close button. |
| 6 | NumberTicker restarted on every render and flashed the final value | Fixed: module-level formatter, the format held in a ref, and React renders only the first value. |
| 7 | Older engines dropped the whole transition (`allow-discrete`) | Fixed: a plain `transition` line first, so the drag snap-back still animates; open and close may snap on those engines. |
| 8 | No scroll lock behind the sheet | Fixed: `html:has(dialog.sheet[open]) { overflow: hidden }`. |
| 9 | A tiny wobble could count as a flick; a lost pointer capture could leave dragging stuck | Fixed: a flick needs more than 10 px; `onLostPointerCapture` ends the drag. |
| 10 | `role="alert"` on every field error | Fixed: removed. Forms will move focus to the first invalid field. |

## PR #7: money maths

- Verification: 61 money and amount tests pass, plus lint, typecheck, the full unit suite and build (output in the PR). The split was also checked by the reviewer against an independent implementation for every friend count from 1 to 60, with no differences.
- Fresh review, round 1: 8 findings, all fixed.

| # | Finding | Outcome |
|---|---|---|
| 1 | The Arabic decimal separator (٫) was deleted like a comma: "۱۲٫۵۰" became Rs 1,250 | Fixed: ٫ is read as a decimal point and rejected as paisa. |
| 2 | A fully paid friend saw "Due now" when months = 0 | Fixed: nothing owed means a saving of 0. |
| 3 | "1.000" was accepted as Rs 1 | Fixed: only ".0" or ".00" counts as whole rupees; "1.000" is rejected. |
| 4 | "Rs. 5,000/-" (the usual Pakistani form) was rejected | Fixed: the "/-" or "/=" ending and a trailing "Rs" are accepted. |
| 5 | Commas were removed anywhere ("1,5" became 15) | Fixed: commas must follow thousands or lakh grouping. |
| 6 | Invisible direction marks pasted from WhatsApp gave "not a number" | Fixed: invisible marks are removed first. |
| 7 | SPEC contradicted itself for a share of 0 | Fixed: a share of 0 is Paid; SPEC 3 rows 5 and 8 updated. |
| 8 | Tests missed these cases and did not check where the extra rupee goes | Fixed: 18 new cases, and the random test checks every share's exact value. |

## Pinned action SHA verification (Prompt 11, logged in PR #9)

The VS Code GitHub Actions extension reported "Unable to resolve action" for the checkout pin. Each pin was checked with `gh api`.
- Tag ref: `git/ref/tags/<tag>` must point at the pinned commit.
- Release: `releases/tags/<tag>` must be published, and not a draft or a prerelease.
- Ancestry: `compare/main...<sha>` must show the commit is an ancestor of the official repo's `main`, so it is not a commit that exists only in a fork.

| # | Workflow line | Pin | Tag | Tag points to pin | Release | On official `main` | Result |
|---|---|---|---|---|---|---|---|
| 1 | ci.yml:27 and secrets.yml:23 | actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 | v7.0.1 | yes | published 2026-07-20, not draft or prerelease | yes (1 commit behind `main`) | ✅ same SHA in both files |
| 2 | ci.yml:30 | actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 | v7.1.0 | yes | published 2026-10-08, not draft or prerelease | yes (4 commits behind `main`) | ✅ |
| 3 | secrets.yml (binary, not an action) | gitleaks 8.30.1 linux_x64, SHA-256 551f6fc8… | v8.30.1 | n/a | published, not draft | n/a | ✅ checksum from the official release's checksums file |

Nothing needed fixing. The editor warning comes from the VS Code extension failing to resolve the action, not from the pin: GitHub's API resolves it, and CI has run with it.

## PR #9: design system v2

- Verification: lint, typecheck, 105 unit tests (44 contrast checks) and build pass. The Tailwind CLI build confirmed every class used in app/ and components/ is generated.
- Fresh review, round 1: 10 findings, all fixed or documented.

| # | Finding | Outcome |
|---|---|---|
| 1 | `outline-none` on inputs left keyboard focus nearly invisible (1.1:1) | Fixed: a 3 px inset focus ring on the whole row. |
| 2 | `color-mix()` breaks the glass background on iOS 16.0 and 16.1, older Chrome and Samsung Internet 21 | Fixed: solid by default; translucent only when both features are supported. |
| 3 | Dark error text on a focused row was 4.0:1 | Fixed: #FF8A84, plus 6 new surface2 contrast checks. |
| 4 | Light sheet and rows were both white, so grouping disappeared | Fixed: light sheets are #F2F2F7. |
| 5 | The row insert animation (fade, scale 0.98) was described but not built | Fixed: a CSS `row-in` animation on grouped rows. |
| 6 | The number spring took about 0.7 s, over the 400 ms rule | Fixed: the iOS spring (300 and 30) settles in about 0.3 s. |
| 7 | Slice 6's branch uses removed classes | Handled when slice 6 rebases onto this PR (class migration in that PR). |
| 8 | The projector skeleton used the laptop's theme; hairlines were too faint at 1x | Fixed: a `.theme-dark` skeleton rule, and 0.5 px only at 2x or more. |
| 9 | 18% fills, buttons not full width by default, double-indented errors, an off-scale padding | Fixed: 15% fills, `block` on by default, single indent, spacer element. Arbitrary values documented. |
| 10 | `prefers-reduced-transparency` support in Safari unconfirmed | Documented in DECISIONS. |

## PR #10: host room

- Verification:
  - Checked on local Supabase: the snapshot returns approved friends, masked pending names, exact shares (135,001 + 135,000), and fun facts (fastest to join, first to pay, most generous).
  - Without a session it answers 401; when the database fails it answers 503.
  - Lint, typecheck, unit tests and build pass (output in the PR).
- Fresh review, round 1: 10 findings, all fixed.

| # | Finding | Outcome |
|---|---|---|
| 1 | After one "Edit trip" save, the snapshot fetch looped forever | Fixed: each result is handled once (ref), and the form remounts each time the sheet opens. |
| 2 | A database hiccup counted as "not host" and logged the projector out | Fixed: `isHost` throws on error and the route answers 503; only a real 401 reloads. |
| 3 | The PIN limit was check-then-count and failed open | Fixed: every attempt is counted first with `hit_rate_limit`, which fails closed; a weak `HOST_PIN` is logged. |
| 4 | An older snapshot could overwrite a newer one; updates waited 500 ms | Fixed: lower versions of the same room are ignored; the first ping refreshes at once, then throttles. |
| 5 | The QR code had about 1.5 modules of white border | Fixed: a 4-module quiet zone on a white background. |
| 6 | 60 friends did not fit on 1920x1080 | Fixed: compact cards above 24 friends, and a denser grid on wide screens. |
| 7 | Index-based keys re-animated rows after a hide | Fixed: stable keys from name, emoji and occurrence. |
| 8 | Unchecked names showed in clear on the projector | Fixed: masked until the host taps "Show". |
| 9 | "Edit trip" reported success on a closed room; expiry never refreshed the screen | Fixed: the update checks the row count and that the room is unexpired; the hook refreshes at `expires_at`. |
| 10 | Reset was not atomic and flooded Realtime; login and page crashes showed raw errors | Fixed: `reset_room()` (PR #8); the login has a try/catch; `app/host/error.tsx` shows a friendly screen. |

## PR #12: join and pay

- Verification:
  - Lint, typecheck, unit tests and build pass.
  - The phone state endpoint was checked on local Supabase: no ids, 304 on an unchanged room, 404 for unknown codes.
  - Phone page JavaScript: 181 KB gzip (accepted by the owner).
- Fresh review, round 1: 10 findings, all fixed. Tests for the server actions are still missing; the manual checklist in DEVICES.md covers those flows for now.

| # | Finding | Outcome |
|---|---|---|
| 1 | The outbox was cleared on temporary failures (a rate limit or a server error), losing the payment | Fixed: actions return `retry: true` for temporary failures; the outbox clears only on success or a final answer. |
| 2 | Blocked-event inserts had no limit, so junk requests could flood the projector with pings | Fixed: blocked events are capped at 40 per room per minute. |
| 3 | A stalled poll could block every later poll | Fixed: an 8-second `AbortSignal.timeout` on each poll. |
| 4 | The ETag missed expiry and room identity | Fixed: room id, version, open or closed, and the caller are all in the ETag. |
| 5 | The 304 came only after about 5 queries | Fixed: the ETag is built from one room query plus the session claims, before the full state. |
| 6 | A live update wiped the amount being typed | Fixed: the form fills only when the sheet opens. |
| 7 | HTML names were not logged; every 23514 was called personal data | Fixed: an `injection` event with the first 40 characters; the constraint name decides personal data versus too long. |
| 8 | A full room and personal-data names were checked only after signing in | Fixed: the 60-friend count and the digits/@ rule run before any sign-in (the rule also runs on the phone). |
| 9 | Errors in the phone state were ignored; "You" could be marked on the wrong row | Fixed: every query throws on error, and the "You" flag is dropped if the friend list changed between reads. |
| 10 | Storage exceptions in in-app browsers, a key replaced on edit, tab ARIA, long names only in `title` | Fixed: storage calls in try/catch; the key is kept until the server answers (a mismatch is reported, never double counted); all tab panels render with `hidden` and arrow keys move between tabs; names wrap onto 2 lines. |

## PR #13: AI client, guard and moderation

- Verification:
  - `npm run eval`: attacks 15/15, golden 4/4, the model answered every call (output in the PR).
  - Lint, typecheck, unit tests and build pass.
- Fresh review, round 1: 9 findings. Eight are fixed; one (#5) is accepted and documented.

| # | Finding | Outcome |
|---|---|---|
| 1 | Two failures switched Paranine off forever (no cooldown, no reset) | Fixed: a 60-second cooldown after two failures, then one probe call. |
| 2 | Unicode tag characters, combining stacks, full-width digits and dotted phones got past validation and the local rules | Fixed: NFKC, Cf removed, mark stacks cut, a 40-code-point cap, dotted phone pattern; tests added. |
| 3 | Profanity reached the projector inside an injection label | Fixed: profanity and personal data are checked first; AI-flagged names are always redacted. |
| 4 | During a 429 cooldown, guard calls went to Gemini | Fixed: the guard returns "rate limited" (manual approval) during any cooldown. |
| 5 | Read-then-write race on the failure counter | Accepted and documented in DECISIONS: worst case one extra failed call. |
| 6 | Evals could pass without testing the model, and ignored failed golden cases or unavailable models | Fixed: model-only attack results, golden cases and model availability all decide the exit code. |
| 7 | Evals could write to the production database | Fixed: they refuse to run unless the database is localhost. |
| 8 | CI eval secrets were visible to install scripts | Fixed: the keys are given only to the eval step. |
| 9 | A missing AI setting crashed joins; a malformed body was retried; a short Urdu word matched inside other names | Fixed: safeParse with a fallback to manual approval, a malformed body is treated as an invalid answer, and the Urdu word must match a whole word. |

## PR #16: Plan our trip and Nudge

- Verification:
  - `npm run eval`: golden 9/9 and attacks 18/18 against the real models.
  - An end-to-end local run covered: plan and nudge with an output guard each, the double tap returning the stored result, the cooldown, AI off, and the Gemini fallback (3.2 s).
  - Lint, typecheck, unit tests and build pass.
- Fresh review, round 1: 10 findings, all fixed.

| # | Finding | Outcome |
|---|---|---|
| 1 | No output guard on generated text (DECISIONS claimed one) | Fixed: local rules plus the guard model (`output-guard.v1`) on the same trace; it fails closed. |
| 2 | The nudge check trusted the model's own `names` list | Fixed: the text is scanned for other friends' and the examples' names, and amounts are rejected. |
| 3 | An AI run blocked other host actions (server actions run one at a time) | Fixed: `POST /api/host/ai` route handler. |
| 4 | AI buttons stayed disabled after the cooldown; `aiBusy` could get stuck | Fixed: a timer re-renders at the end of the cooldown; `finally` clears busy. |
| 5 | Rejected outputs were logged as "ok" | Fixed: `setCallOutcome` writes `blocked_output` or `repaired`. |
| 6 | A repair after the deadline counted as a Paranine failure | Fixed: no attempt with under 3 s left; an unsent call is "skipped" and never counted. |
| 7 | The repair turn could carry model text onto the projector | Fixed: the repair names the broken rule only, never names or text. |
| 8 | The budget counted one per press, read then written | Fixed: every billed call counts, charged by compare-and-set; closed rooms are refused. |
| 9 | Evals could pass for the wrong reason (impossible destinations, no name attacks, eval and server disagreeing) | Fixed: the server's own checks and the output guard run in the evals; there is a name-field attack, and the provider is recorded. |
| 10 | Stored outputs were cast; duplicate day numbers | Fixed: `safeParse` when reading; days must be numbered 1..n. |
