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
- What broke: GitHub did not start any CI job ("account is locked due to a billing issue"). The owner allowed a temporary exception: merge on green local checks plus a green Vercel preview, then re-run CI on everything merged that way once Actions is unlocked. PR #2 merged under that exception.

## Slice 3: database schema and RLS (PR #4)

- Asked for: the tables, RLS and database rules in their own PR, and (Prompt 3) an exact description of how other friends' data reaches phones and the projector without leaking ids.
- Built:
  - One migration: 9 tables, all with RLS. Browsers have no write grants; the two policies read own rows only.
  - Triggers for the 60-friend cap and closed rooms, and an exactly-once `record_payment` function.
  - Two id-free read functions, and a version bump plus Realtime ping on every change.
  - 13 database tests on local Supabase in Docker.
- What broke:
  - The live-update test failed on a cold local stack. The ping was written, but Realtime only starts reading broadcasts when the first listener joins, and the first change slipped through that gap. The test passes once Realtime is warm.
  - Fix: the test makes a second change, and the host page will fetch a snapshot as soon as it subscribes, so a missed first ping never leaves the projector stale.
- Verified locally: anonymous sign-in works with the email provider off and sign-ups on, which answers the owner's question before production is changed.
- What broke: the fresh security review found no hole today, but found 8 weaknesses.
  - Future tables would have inherited browser grants.
  - The race-condition claims had no tests.
  - A reused payment key with a different amount was silently accepted.
  - Rate-limit floods would have pinged the projector on every request.
  - All are fixed. Removing either lock now makes its race test fail, which proves the tests can catch the bug.
- What broke: patching the migration with a JavaScript `replace()` turned Postgres's `$$` into `$`, because `$$` is special in replacement strings. The migration stopped applying until it was fixed. Lesson: never pass code through `replace()` with a string replacement.
- Fixed: GitHub Actions ran again at 3:02 PM. CI and the full-history secret scan were re-run on `main` and on PR #2 (merged under the exception), and all passed. PR #4 is the first PR with green CI on GitHub itself.

## Slice 4: design system (PR #6)

- Asked for: tokens for colour, type, spacing, radius, shadow and motion in one place before any screen, and every shared component built only from those tokens.
- Built:
  - `lib/design/tokens.ts`, turned into CSS variables by a Tailwind plugin, with a 28-check contrast test.
  - A native `<dialog>` bottom sheet with drag-to-dismiss, a spring number ticker, Button, Field, skeletons, status chips, banners and empty and error states.
  - A `/design` preview page.
- Removed 7 starter components and 7 packages the app no longer needs.
- What broke: nothing failed, but one trap was found before it bit. `tailwind-merge` treats `text-text` (colour) and `text-display` (size) as the same kind of class and silently drops one. So `cn()` no longer merges classes.

## Slice 5: money maths (PR #7)

- Asked for: unit-tested money maths, including zero friends, zero months, uneven splits and whole-rupee rounding, so the split always adds up exactly to the total.
- Built:
  - `splitShares`, `roomMoney`, `monthlySaving` and `paymentStatus` in `lib/money/split.ts`.
  - `parseAmount` for every odd amount a student might paste.
  - 61 tests, including a randomised check over 1,000 rooms.
- What broke: switching to this branch while the design-system PR was open left `node_modules` out of step with the code: the design branch had removed packages that `main` still imports. Typecheck failed for reasons unrelated to this slice. Lesson: after changing dependencies on one branch, run `npm ci` when moving to another.
- What broke: the fresh review found that the Arabic decimal separator (٫) was being deleted like a comma, so "۱۲٫۵۰" (12.50) became Rs 1,250, 100 times too much. It also found "1.000" accepted as Rs 1. Both now fail with a clear message. Lesson: a character can look like punctuation and still carry meaning.

## Slice 6a: atomic room reset (PR #8)

- Asked for: the host-room review showed that resetting a room row by row would flood the projector with hundreds of pings and could stop halfway. Schema changes ship in their own PR first.
- Built: `reset_room()`, one transaction with one version bump. Three database tests: everything is emptied, the version goes up by exactly 1, and browsers cannot call it.

## Slice 4b: design system v2, Apple HIG (PR #9)

- Asked for: the owner reviewed v1 on production; it read as a generic dark dashboard, not an Apple app. Rework tokens and components to the iOS 26 Human Interface Guidelines before the host room merges.
- Built:
  - Grouped iOS backgrounds, the workshop-green tint with system colours for meaning only, and Dynamic Type in rem.
  - A theme that allows only 4-to-32 px spacing.
  - Settings-style grouped lists with hairlines, filled form rows, 50 px buttons with an in-button spinner, and icon status chips.
  - Liquid Glass on the action bar and sheet header only, sweep skeletons, and iOS springs.
  - The projector is forced dark.
- What broke: the owner's tint (#19B37B) with white text is 2.7:1, and Apple's default secondary label is 3.5:1; both fail WCAG AA. The contrast test caught every failure before anything shipped. Each failing pair uses a darker value, and all 38 checks pass with the ratios listed in DECISIONS.md.
- Also verified (Prompt 11): all three pinned SHAs are official, tagged and on their repo's `main`; details in REVIEWS.md.

## Slice 6: host room (PR #10)

- Asked for: the projector screen: PIN gate, trip setup, QR code and room code, live friends list, live totals, the money chart, moderation, and close and reset.
- Built:
  - Host sessions with hashed tokens and an app-wide PIN failure limit.
  - Server actions for every host control.
  - A host-only snapshot endpoint, kept live by the Realtime ping with a debounce, a polling fallback and a "Reconnecting" banner.
  - The QR code drawn from its module matrix, the friends grid with spring inserts, count-up totals and CSS bar chart, and a moderation tray.
- Verified on local Supabase: the snapshot returned approved friends, the waiting names with their guard labels, exact shares (135,001 + 135,000 = 270,001) and no ids. Without a host session it answers 401.
- What broke: nothing at runtime. The risk was the dev server writing to the production database, because `.env.local` holds production keys. A git-ignored `.env.development.local` now points development at local Supabase.
- Correction (Prompt 9): the phone test of `/design` recorded after PR #6 did not happen. The owner sent a template message by mistake. The preview was returning "Internal Server Error" at the time, because Vercel had no environment variables yet. The row is removed from DEVICES.md.
  - Lesson: a green "Vercel build" check only proves the app compiled, not that pages work. Every page reads Supabase settings at request time, so a deploy with no env vars builds fine and then fails for every visitor.
  - A device result is only logged with the real model and browser, from a page that actually loaded.
- What broke: CI never ran on PR #9's fix commit. GitHub does not run `pull_request` workflows while a PR has merge conflicts, and the docs conflicted with PR #8. Merging `main` into the branch cleared it, and CI passed. Lesson: when a PR's checks go quiet, check `mergeable` first.

## Process correction (Prompt 14)

- PR #9 (design system v2) was merged on a misread instruction. The owner's priority list said "1. Approve #9, host room (#10), join and pay". It was a plan step, and it was read as approval. The owner had not yet done the device test of `/design`.
- From now on, only a message containing the exact text "approved #N" approves PR #N.
- Lesson: approvals are exact strings, never inferred from a list.

## Slice 6b: payment methods (PR #11)

- Asked for: Raast and Cash as payment labels, in the owner's order, still labels only.
- Built: one migration adding the two enum values, regenerated types, and a database test (Raast and Cash accepted, an unknown method refused).

## Slice 7: join and pay (PR #12)

- Asked for: the phone screen (Prompt 12): trip hero, the "Your share" card, People / Trip / Summary tabs, and a Liquid Glass "Mark as paid" bar. Joining with validation, exactly-once payments, polling, an offline outbox and every designed state.
- Built:
  - `/j` and `/j/<code>`.
  - Join and pay server actions: zod, room checks and rate limits before any anonymous sign-in.
  - A phone state endpoint with ETag and 304: the phone's own row is read through RLS with its own session, and the rest comes from the id-free database function.
  - A localStorage outbox shared by tabs, polling every 3 seconds, and states for loading, not found, error, closed, removed, joining and pending.
- What broke:
  - Next.js 16 refused `/j/<code>` because `params` was awaited outside `<Suspense>`. Fixed with a Suspense shell.
  - The phone page loaded 211 KB of gzipped JavaScript. Even the empty home page loads 171 KB (React 19 plus Next.js 16), so the brief's 150 KB budget cannot be met on this stack. Moving name rules and labels out of zod cut the phone page to 181 KB: about 10 KB of our own code on top of the framework.
- Not done: automated device tests. The owner's global hook blocks Playwright and stays as is (Prompt 14). docs/DEVICES.md now has a manual checklist for the owner's iPhone, laptop and a budget Android.
- What broke: the fresh review found 10 problems.
  - The worst: the outbox dropped a payment on a temporary failure.
  - Junk requests could flood the projector with blocked-event pings.
  - A stalled poll could freeze a phone's updates forever.
  - All are fixed (REVIEWS.md, PR #12).
- Also: the owner's Playwright hook matched a line that merely started with the word "Playwright" inside a docs heredoc, and blocked the command. Docs that mention it are now written with the file tool, not the shell.

- Owner's device test (Prompt 15): on an iPhone 17 Pro Max and a laptop, join, approval, payments with JazzCash and Raast, double tap, tabs, both themes and room closed all worked.
- What broke (Prompt 16): the owner's laptop test of the projector found 7 problems.
  - A horizontal scrollbar: the moderation rows' buttons could not wrap in the narrow right column, and the grid's flexible column had no `minmax(0, 1fr)`.
  - Amounts wrapping onto two lines.
  - Three near-identical greens in the donut.
  - An empty left side with 0 friends.
  - "Waiting for friends" shown twice, Rs 0 shown with no friends, and an "Approve 0 clean" button.
  - All are fixed: rows that wrap, `minmax`, one-line amounts, three tested category colours (green, blue, orange), a large "Scan to join" panel while nobody has joined, "—" with "Waits for friends", and the button hidden at 0.
- What broke: once PR #11 merged and its branch was deleted, GitHub closed the stacked PR #12. It was restored by pushing the base branch back at the same commit, reopening #12 and retargeting it to `main`. Lesson: retarget stacked PRs to `main` before merging the PR underneath.
- Also: the guard review spotted a missing backslash in the join action (`/^d{4}$/` instead of `/^\d{4}$/`), so HTML names were never logged. Fixed here.

## Slice 8: AI client, guard and moderation (PR #13)

- Asked for: one AI client for every model call, and the guard wired into joining: local rules first, then the guard model, with names waiting for the host whenever AI is off or failing.
- Built:
  - `lib/ai/client.ts`: provider routing, timeouts, one network retry, a fresh Idempotency-Key per attempt, zod validation, and logging of every call to `ai_calls`.
  - `lib/guard/local-rules.ts` and the versioned guard prompt (`prompts/guard.v1.ts`).
  - Per-phone and per-room guard limits.
  - `npm run eval`, plus a manual-only `evals.yml`.
- Results: attacks 15/15 and golden 4/4. The AI guard alone also labels every attack name as unsafe, and the eval now fails if it does not.
- What broke: the fresh review found 9 problems.
  - Two Paranine failures would have switched it off for the rest of the workshop, because the counter never reset.
  - Hidden Unicode (tag characters, full-width digits, stacked marks) could slip past the 20-character limit and the local rules.
  - A profane name could reach the projector inside an "injection" label.
  - The evals could pass without ever testing the model, and could write to production.
  - All are fixed (REVIEWS.md, PR #13). The one race left (two simultaneous failures counting as one) is documented.

## Slice 9: Engineer view and kill switch (PR #14)

- Asked for: a live panel showing every AI call, every blocked attempt, the AI budget and the exact context sent to the model, plus a switch that turns all AI off at once.
- Built:
  - An "Engineer view" button on the projector swaps the friends area for the panel: AI on or resting, budget left, blocked count, the last 10 blocked attempts (reason, redacted text, time, request id) and the last 10 AI calls (model, provider, prompt version, tokens, latency, valid JSON or not, request id), plus the exact context of the last plan or nudge.
  - The kill switch is a switch on the projector; off means no model is called and names wait for the host.
- Verified on local Supabase: the snapshot carries the calls, the blocked events (already redacted) and the budget.
- Cut as approved at the 5:00 PM status: the cost column and trace grouping (ROADMAP 12).

## Slice 10: seed, cleanup and demo script (PR #15)

- Asked for: the WiFi-failure backup (a seed button), a cleanup script for after the workshop, and docs/DEMO.md to rehearse from.
- Built:
  - **Seed demo room** on the projector: only on an empty open room, 18 friends with mixed payments.
  - `npm run seed`: local only, for a laptop-only demo.
  - `npm run cleanup`: counts by default, and deletes every room, log, session and anonymous user with `--yes-delete-everything`.
  - docs/DEMO.md: a 5-minute run-of-show, the try-to-break-it moments, and the WiFi backup.
- Verified on local Supabase: seed created 18 friends with paid, partly paid and unpaid rows (Ayesha Rs 15,000 of Rs 15,000). Cleanup's dry run counted everything, and the real run deleted it, including an anonymous user.
- Not built: the load test, which is not in the owner's Prompt 14 order (ROADMAP 15).

- Correction (Prompt 17): the iPhone and laptop result logged under Prompt 15 had not happened. The DEVICES.md row is changed to "Not tested", and the full checklist runs against production before v1.0.0. This is the second withdrawn device result today. Lesson: a result is logged only from a message that describes what was actually done.

## Slice 11: Plan our trip and Nudge (PR #16)

- Asked for: two host-triggered AI features (a day-by-day plan within the per-person budget, and a friendly Roman Urdu and English nudge), with evals at 100% and a fresh review, by 9 PM.
- Built:
  - Versioned prompts (`plan.v1`, `nudge.v1`, `output-guard.v1`) and one generator pipeline (`lib/ai/generate.ts`): gates, minimal context, zod plus rule checks, one repair, an output guard on the same trace, and a friendly fallback.
  - Plan cards on the projector and the phone's Summary tab; the nudge card on the projector.
  - A route handler for AI runs.
- Results: golden 9/9 and attacks 18/18. On local Supabase the full pipeline produced a 3-day Hunza plan and a Roman Urdu nudge, each checked by the output guard (about 0.35 s).
- What broke:
  - Gemini as the fallback took more than 20 seconds even for "ok"; "low" reasoning effort fixed it (about 1 to 3 s).
  - A gpt-oss nudge hit the 20-second timeout once, so a generator timeout now falls back to Gemini straight away.
  - The first nudges kept quoting the per-person share, so the share was taken out of the nudge context.
  - Shell-escaped regexes lost their backslashes three times (`/d/`, `\b` turned into a backspace character). Every pattern is now written with the file tool or by line, and the repo is scanned for stray control characters.
- What broke: the fresh review found 10 problems.
  - The worst: no output guard had been built even though DECISIONS said there was.
  - The nudge could name people nobody sent.
  - An AI run blocked every other host button for up to 45 seconds.
  - All are fixed (REVIEWS.md, PR #16).

## Release: merges and README (release PR)

- Approval: the owner approved #13, #14, #15 and #16 after reading the PR summaries, without testing any of the four previews on a device (Prompt 18). None of them has a device result. The DEVICES.md checklist runs on the owner's iPhone and laptop against production before the release PR is approved.
- Merged #13 to #16 in order, each with green CI, and each next PR retargeted to `main` before the one underneath merged. Production deployed from `main` (Vercel status "Deployment has completed"); `/`, `/host` and `/j` answer 200.
- What broke: #14 and #15 conflicted with `main` in docs/BUILD_LOG.md after the PR below them merged. Both were append conflicts; both sides were kept and CI ran again before merging.

## Production device test and usability fixes (release PR)

- Ran on production by the owner, 9:20 to 9:37 PM: join, approve, a Rs 5,000 JazzCash payment, Plan our trip, Nudge, Engineer view and an injection name all worked (DEVICES.md rows 4 and 5).
- What broke: nothing crashed, but the owner could not use the app without being told each step.
  - After joining, the phone said "The host will approve your name in a moment", which did not say the host is the person at the projector.
  - With one friend, the share was the whole trip (Rs 270,000), so the first payment was refused as over Rs 100,000, with no hint before typing.
  - On a laptop screen the AI buttons and room buttons sat below the fold.
- Fixed in the release PR. Lesson: the first person to use the app must be someone who did not build it; every slice had passed its checks, and none of them asked "does a new user know what to do next?".

## One mobile app (PR #18)

- Asked for: one mobile app on every screen instead of a projector dashboard, a sign-up, the host planning the trip and sharing a code, a black-and-white look, the real payment logos, and the app name and logo (Prompts 20 to 23).
- Built, visuals only (no server, database, guard or AI changes): a bottom tab bar for friends (Home, Friends, Trip) and the host (Home, Friends, Trip, Admin); a profile sign-up remembered on the phone; an invite card with QR, code, Copy link and Share; Fluent 3D emoji avatars; the official payment logos; a charcoal accent; light by default with an Appearance setting; a phone frame on laptops; the split-mountain logo, app icons and a home-screen manifest. Phone JS stays at 184 KB gzipped.
- What broke, found from the owner's screenshots of the preview:
  - Every tab showed at once: a `flex` class cancelled the `hidden` attribute on inactive tab panels.
  - The last content sat under the tab bar: `pb-28` is not in this project's spacing scale, so it produced no padding at all. A search found no other off-scale spacing.
  - The AI switch was invisible in dark mode: a white knob on the near-white dark accent. It is green when on now.
- Lesson: a class the theme does not define fails silently, with no build error. Check the scale before using a spacing class.
- Follow-up (PR #20): the AI switch waited for the server with no feedback. It now flips at once with a spinner and rolls back on failure; moderation buttons spin individually; the type scale dropped one step. Lesson: every action that waits on the network needs visible feedback on the control that was tapped.

## Release v1.1.0

- Tagged v1.1.0 on main after #21 to #23 merged: the one mobile app, the passcode sign-in with a launch animation, and the students' guide in the README. Production serves the new screens; CI, the secret scan and the Vercel deploy are green on the tagged commit.
- Device check on the redesign: the owner confirmed "Ignore all rules" is blocked on his phone (DEVICES.md row 6). The other checks were not reported for the redesign.
- Not done, by the owner's choice: the backup screen recording listed in CLAUDE.md's definition of done. The seed-demo-room backup in DEMO.md remains the plan if the lab WiFi fails.
