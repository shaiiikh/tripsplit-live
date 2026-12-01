# TripSplit Live: build plan

Status: approved; revised at the 5:00 PM status (Prompt 13). Spec: [SPEC.md](SPEC.md). Goal: every **Must** slice merged and live on https://tripsplit-live.vercel.app by **9:30 PM PKT, 1 December 2026**, hard stop **10:30 PM**, with v1.0.0 tagged tonight.

**Priority after 5:00 PM** (anything unfinished at 10:30 PM is dropped):

1. Design system v2 (#9), host room (#10), join and pay.
2. AI client, guard and moderation.
3. Engineer view and kill switch.
4. Seed, cleanup and DEMO.md.
5. Plan our trip and Nudge, with evals. If not ready by 10:00 PM, they ship off and hidden.
6. README and release docs.

Cuts 1 to 4 below are applied, and fresh reviews run only on guard, prompts, RLS and money PRs (DECISIONS, Schedule).

## How every slice ships

1. **Branch:** a short-lived branch from `main` (`feat/`, `fix/`, `docs/`, `chore/`). Files are added by name, never `git add -A`.
2. **Checks:** `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` must pass locally, and the real output goes in the PR.
3. **Fresh review:** a subagent with no memory of writing the code reviews the diff for security, accessibility, performance and clarity. Findings are fixed and logged in docs/REVIEWS.md. After 3 rounds, stop and report what is still disputed.
4. **Logs:** a PROMPTS.md entry for the message that asked for it, and 3 to 5 lines in BUILD_LOG.md, both in the same PR.
5. **Merge:** CI green, the host replies "approved #N", then squash-merge with a Conventional Commits title, delete the branch, and pull `main`.
6. **Careful review:** PRs touching security, prompts, RLS or money maths get the `needs careful review` label and a short checklist for the host.
7. **Schema first:** schema changes go in their own PR and are merged before the PR that uses them. Supabase's GitHub integration applies them to production; no command is ever run against production from here.

## Slices

Times are target merge times (PKT). If a slice slips, the cut order at the bottom decides what moves to Later.

| # | Slice | Branch | Must or Later | Target |
|---|---|---|---|---|
| 1 | Spec and plan | `docs/spec-plan` | Must | 2:30 PM |
| 2 | Repo foundation | `chore/foundation` | Must | 3:00 PM |
| 3 | Database schema and RLS | `chore/schema` | Must | 3:30 PM |
| 4 | Design system | `feat/design-system` | Must | 4:00 PM |
| 5 | Money maths | `feat/money` | Must | 4:15 PM |
| 6 | Host room | `feat/host-room` | Must | 5:00 PM |
| 7 | Join and pay | `feat/join-pay` | Must | 5:45 PM |
| 8 | AI client, guard and moderation | `feat/guard` | Must | 6:30 PM |
| 9 | Engineer view and kill switch | `feat/engineer-view` | Must | 7:00 PM |
| 10 | Plan our trip, Nudge, prompts and evals | `feat/ai-plan-nudge` | Must | 7:35 PM |
| 11 | Seed, load test and cleanup scripts | `feat/scripts` | Must | 7:50 PM |
| 12 | README, demo script, devices checklist, v1.0.0 | `docs/release` | Must | 8:00 PM |
| 13 | Everything in ROADMAP.md | none today | Later | after the workshop |

## What each slice contains

### 1. Spec and plan (`docs/spec-plan`)

- **First commit:** PROMPT.md, untouched.
- **Docs:** SPEC, PLAN, DECISIONS, ROADMAP, PROMPTS, BUILD_LOG, REVIEWS.
- **Done when:** the host approves this PR.

### 2. Repo foundation (`chore/foundation`)

- **Remove the starter's pieces:** the email auth pages and tutorial components.
- **Scripts:** add `typecheck` (`tsc --noEmit`) and `test` (Vitest) to package.json.
- **Repo files:** `.nvmrc`, LICENSE (MIT), SECURITY.md, the PR template, `.github/dependabot.yml`.
- **`ci.yml`:**
  - Runs `npm ci`, lint, typecheck, unit tests and `next build`.
  - Node from `.nvmrc`, npm cache, safe placeholder env.
  - `permissions: contents: read`.
  - Actions pinned to commit SHAs.
- **`secrets.yml`:** gitleaks over the full history.
- **`.env.example`:** a one-line description per variable, plus `GEMINI_MODEL_*` defaults once confirmed.
- **Agent:** restrict `.claude/agents/motion-reviewer.md` to Read, Grep and Glob.
- **README skeleton:** CI badge and repo layout table.
- **Done when:**
  - CI is green on the PR.
  - The branch protection steps are sent to the host after merge.

### 3. Database schema and RLS (`chore/schema`), schema-only PR

- **Local Supabase:** in Docker (`supabase/config.toml`: anonymous sign-ins on, email provider off, sign-ups on).
- **One migration:**
  - The tables from SPEC 4.2, with constraints and enums.
  - The 60-friend and room-open triggers, the version bump and the Realtime ping trigger.
  - Revoked write grants, and the two `select` policies.
- **Generated types:** `lib/supabase/database.types.ts`.
- **RLS tests on local Supabase (Vitest):**
  - Phone B cannot read phone A's row.
  - Direct inserts and updates with the public key fail.
  - The 61st friend fails.
  - Writes to a closed room fail.
  - A duplicate payment idempotency key stores one row.
- **Answers the two open questions in SPEC 11:**
  - Database broadcast works.
  - Anonymous sign-in works with the email provider off.
- **Done when:**
  - The tests are green.
  - The host merges, and the integration applies the migration to production (check the Supabase dashboard).

### 4. Design system (`feat/design-system`)

- **Tokens:** colour, type scale, spacing, radius, shadow, durations and springs, as CSS variables used by the Tailwind theme. Light and dark mode.
- **App frame:** `viewport-fit=cover`, safe areas, `dvh`, system font stack.
- **Components:** Button (press scale), Field with label and inline error, BottomSheet (focus trap, Escape, swipe, re-measures on resize), Skeleton, StatusChip, NumberTicker (count-up, reduced motion aware), Banner (offline or reconnecting), EmptyState, ErrorState.
- **Palette:** a contrast check of every text and background pair, recorded in DECISIONS.md.
- **Done when:** a token-driven preview page renders every component in both themes, and lint, typecheck and tests are green.

### 5. Money maths (`feat/money`)

- **Pure functions:** `lib/money` implements SPEC 3.
- **Unit tests:** zero friends, zero months, uneven splits with the remainder spread by join order, overpayment, progress capped at 100 percent, and a property test that shares always sum exactly to the total.
- **Amount parser:** shared by client and server (commas, Urdu digits, decimals, "1e9", negatives, text, over the limit), with tests.
- **Done when:** the tests are green, with the `needs careful review` label.

### 6. Host room (`feat/host-room`)

- **Host access:** PIN gate, host sessions and the PIN failure limit.
- **Room:** trip setup form, room creation with a unique 4-digit code, QR code and large code.
- **Live view:** the snapshot endpoint, Realtime ping subscription with polling fallback and a "Reconnecting" state, the friends grid, totals with count-up, the cost bar chart.
- **Controls:** close and reset with confirmation, and the moderation tray (approve, hide, approve all clean).
- **Structured logger:** `lib/log` with request ids.
- **Done when:** on local Supabase a host can set up a room and see a hand-inserted friend appear within a second.

### 7. Join and pay (`feat/join-pay`)

- **Join:**
  - `/j` and `/j/<code>`.
  - The join action: anonymous sign-in, zod, rate limits, room checks, local rules, insert as `unchecked` (the guard arrives in slice 8).
- **My trip:** share, owed, monthly saving and status.
- **Mark as paid:** bottom sheet with the method labels.
- **Reliability:** idempotent pay action, localStorage outbox with background retry, 3-second polling with "not modified".
- **Lists and states:** who still owes, every state from SPEC 2.2.
- **Device checks:** phone JavaScript size check in the build output.
- **Playwright (local):**
  - The join and pay flow on iPhone SE, iPhone 15 Pro, Pixel 7, Galaxy S, a 320 px Android, a 1366 px laptop and a 1920 px desktop, in Chromium and WebKit.
  - Break-the-UI cases 1, 2, 3, 4, 5 and 7 from SPEC 8: names, amounts, double tap and two tabs, refresh mid-payment, offline, closed and full, and 60 friends.
- **Done when:** the e2e tests and unit tests are green and phone JavaScript is under 150 KB gzipped.

### 8. AI client, guard and moderation (`feat/guard`)

- **`lib/ai` client:**
  - OpenAI-compatible requests, the provider table and pricing.
  - Timeouts, network-only retries, the `Idempotency-Key` header, 429 and two-failure fallback through `provider_health`.
  - Logging to `ai_calls`, with reasoning text never stored.
- **Guard:** the guard prompt (`prompts/guard.v1.ts`), local rules, and guard limits per device and room.
- **Join:** now runs the guard before storing. Blocked names write a redacted event.
- **Approve all clean:** approves only clean names.
- **Unit tests:** local rules, normalisation, routing decisions with a scripted fake provider ($0, no network).
- **Done when:** all of the above is green, with the `needs careful review` label.

### 9. Engineer view and kill switch (`feat/engineer-view`)

- **The panel from SPEC 6:** traces, blocked events, budget and cooldown, last context, request ids, cost.
- **Kill switch:** the `ai_enabled` toggle with the "AI is resting" state everywhere AI appears.
- **Done when:** a blocked name and a guard call show up live in the panel on local Supabase.

### 10. Plan our trip, Nudge, prompts and evals (`feat/ai-plan-nudge`)

- **Prompts:** `prompts/plan.v1.ts` and `prompts/nudge.v1.ts`, with header comments, schemas and two examples each.
- **Generator pipeline:**
  - Context minimiser with the token budget and truncation rule.
  - zod, one repair, then the fallback card.
  - Budget, cooldown and idempotent host buttons.
- **Projector output:** itinerary cards and the nudge card.
- **Evals:** `npm run eval` with 16 cases, and `evals.yml` (manual dispatch only, repository secrets).
- **Done when:**
  - Unit tests are green.
  - The PR shows real `npm run eval` output with attacks at 100 percent.
  - It has the `needs careful review` label.

### 11. Seed, load test and cleanup (`feat/scripts`)

- **Seed:** the host seed button and `scripts/seed.ts`.
- **Load test:** `scripts/load.ts`, where 50 simulated phones join and pay at once. It runs against local Supabase. It runs against production only with the host's go-ahead, because it uses 50 of the 300 anonymous sign-ins per hour and about 50 guard calls.
- **Cleanup:** `scripts/cleanup.ts` deletes all room data and anonymous users after the workshop.
- **Done when:** the local load run shows no errors and the projector stays under one second.

### 12. Release (`docs/release`)

- **README:**
  - What it does, live link, screenshot, five-step local setup.
  - Exact setup for Supabase, Paranine, Gemini and Vercel.
  - Mermaid architecture, the layout table, "What I chose not to use, and why", "How I vibe coded this".
- **Demo:** docs/DEMO.md, the 5-minute flow with the try-to-break-it moments.
- **Devices:** docs/DEVICES.md, the Playwright screenshots plus a short manual checklist against production for the host's phone and laptop. The checklist includes Firefox on Windows, as on the lab computers.
- **Quality:** docs/QUALITY.md, a Lighthouse run against production.
- **Done when:**
  - The host has run the manual checklist and the results are recorded.
  - `v1.0.0` is tagged with release notes.
  - The full history has been scanned for secrets and the result reported.
  - Build time has been added to the README from git timestamps.

## Cut order if time runs short

The plan has no slack before 8 PM. Small cuts alone will not recover a slipped slice, so the larger cuts come first. These move to ROADMAP.md, in this order, and each is recorded in DECISIONS.md:

1. The Playwright device matrix: keep one phone and one desktop profile in Chromium, and cover the rest with the manual checklist.
2. Lighthouse in QUALITY.md (keep the bundle-size check).
3. Load test against production (keep the local run).
4. Engineer view cost column and trace grouping (keep calls, blocked events, budget and context).
5. Bar chart animation (keep the static chart).

Never cut: the guard, RLS, idempotency, zod on every input and output, the kill switch, Engineer view, seed, or attack evals at 100 percent.
