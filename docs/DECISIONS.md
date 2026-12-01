# Decisions

One line per decision and why. Newest at the bottom.

## Architecture

- **Single Next.js repo, modular monolith, organised by feature.** One deployable app with one team; a monorepo would add tooling with nothing to share.
- **No embeddings, RAG, MCP, tool calling or agents.** There is no data to retrieve and nothing the model should be allowed to do, so each would only add attack surface. Least privilege is a design choice here, not a gap.
- **The browser never writes to the database directly.** All writes go through server code after zod, rate limits, room checks and the guard. Write grants are revoked from `anon` and `authenticated`, so the public key cannot bypass any of it.
- **RLS policies only `select` own rows (`user_id = auth.uid()`) on `friends` and `payments`.** "My row" is read with the caller's own session, so the database proves isolation. No policy grants access just for being authenticated.
- **Friends are Supabase anonymous users, signed in by the server inside the join action.** Phones never load the Supabase client, which keeps their JavaScript small. The session cookie is httpOnly.
- **Hosts are not Supabase users.** A host PIN creates a hashed, expiring host session, and host actions use the service role only after that check. PIN failures are limited app-wide, so guessing cannot take over.
- **Projector uses a payload-free Realtime broadcast ping, then fetches a snapshot from a host-only endpoint.** The fast path is under one second, and no room data ever travels on a public channel.
- **Phones poll every 3 seconds instead of subscribing to Realtime.** With 60 subscribers every change costs 60 Realtime messages, which a burst of joins would push past the free plan's per-second cap. Polling also survives flaky WiFi.
- **Rate limits, provider health and idempotency live in Postgres.** Vercel functions are stateless and run as many instances, so in-memory counters would not hold.

## Money

- **Trip costs are group totals divided by the number of approved friends.** The brief says the split must add up exactly to the total, and watching each share drop as friends join is a strong projector moment.
- **Rounding:** base = floor(total / n), and the first r friends by join order pay one extra rupee. Shares always sum exactly to the total, deterministically.
- **Only approved friends count in the split.** The projector must match what the room can see. A waiting phone sees its share marked "provisional".
- **A single payment is 1 to 100,000 whole PKR.** A zero payment records nothing, and decimals are rejected because the app works in whole rupees.
- **Monthly saving is rounded up.** Saving × months always covers what is owed. Zero months shows "Due now".

## AI

- **Paranine docs, read 1 December 2026:**
  - Base URL is `https://sovereign.paranine.com/v1`, with a Bearer key.
  - Chat completions follow OpenAI's format.
  - Unknown parameters are refused with 400.
  - `n` must be 1.
  - Prepaid credit in PKR, with no free tier.
  - Default limit is 60 requests per minute per key. This key is raised to 120 and capped at Rs 500.
  - Retry 429 and 5xx after `Retry-After`; never retry other 4xx.
  - An `Idempotency-Key` duplicate within 24 hours returns 409.
- **Paranine models, confirmed with `GET /v1/models` on this key:**
  - `paranine/qwen3.5-9b`: guard; 8,192-token context; Rs 31.89 in and Rs 47.83 out per 1M tokens.
  - `paranine/gpt-oss-120b(high)`: generator; 128,000-token context; Rs 30.08 in and Rs 150.39 out per 1M tokens.
  - Both run in Paranine's Pakistan pool.
- **Paranine JSON probe, one call per model:**
  - Both models accepted `response_format: json_schema` with `strict: true` and returned JSON matching the schema.
  - Qwen: 557 ms, 8 completion tokens, no reasoning text.
  - gpt-oss: 2.3 s; its reasoning came back in a separate `message.reasoning` field.
  - The docs do not promise schema enforcement, so zod validation stays the source of truth. A response that does not match is repaired once, then replaced by a safe fallback.
- **gpt-oss reasoning text is never shown, stored or logged; only token counts are kept.** It can echo user input and is not part of the product.
- **Gemini is the fallback, called through its OpenAI-compatible endpoint with the same client.** One client for both providers keeps routing, logging and validation in one place.
- **Proposed Gemini fallback models, awaiting host confirmation:** `gemini-3.5-flash-lite` (guard) and `gemini-3.5-flash` (generator). Both are stable, non-preview models on this key's list. The free-tier limits must be checked in AI Studio.
- **Generator calls fall back to Gemini after two consecutive Paranine failures, or immediately on a 429.** This follows the brief. The counters are shared across instances in Postgres.
- **Guard calls fall back to Gemini after two consecutive failures, but a Paranine 429 sends names straight to local checks plus manual approval.** This follows the owner's answer to question 6, which overrides the brief for the guard.
- **Each attempt, including the repair, sends a fresh `Idempotency-Key`.** Reusing a key on retry would get a 409 and no result. Exactly-once per button press is enforced in `ai_results` instead.
- **Every host request has one overall deadline of 45 seconds.** Retries, the fallback and the repair could otherwise add up past the function's time limit.
- **The 10-call room budget counts generator calls only.** Guarding up to 60 names cannot fit in 10 calls.
- **Name attempts are limited per device (3 per 10 minutes) and per room (120 guard calls). Hitting a limit rejects the name; it never skips the guard.** This keeps a full room well inside the Rs 500 key limit without opening a bypass.
- **Every generator output passes the guard before it is shown, and both calls share one trace.** Model output is untrusted. This also gives the brief's "guard call and generator call under one trace" a real meaning.
- **The nudge only names friends whose guard label is clean.** A name approved by hand while the guard was off never passed the guard, so it is counted in "and N more" instead.
- **Plan output must have one entry per day, every day's cost at least 1, and a total between 30 and 100 percent of the per-person budget. Nudge `names` must be a subset of the names sent.** These catch "the trip is free" and invented names, even when the JSON is valid.
- **Blocked text is redacted by reason before it is stored.** Injection attempts keep up to 40 characters (the projector lesson). Profanity and personal data keep only a label and length or shape. The projector must never show an unapproved name or personal data.
- **When the guard is off, failing or rate limited, the name is stored as `unchecked` and waits for manual approval.** Local rules always run. An unchecked name is never approved in bulk.
- **The kill switch turns off every model call, including the guard.** "AI off" must mean no calls at all. The app keeps working with local rules and manual approval.
- **Prompts are versioned TypeScript files, not Markdown.** They are type-checked, bundled with the server code (no file tracing on Vercel), and still carry a header comment for readers.
- **Engineer view shows estimated cost in rupees from Paranine's listed prices, and "free tier" for Gemini.** Paranine bills in PKR, so rupees are the honest unit.

## Product and process

- **Removed the starter's email sign-up and login pages.** The app collects no emails and uses no email auth.
- **Recommendation to the host:** turn off the Supabase email provider but keep "Allow new users to sign up" on. Per the docs (unverified until the local check), anonymous sign-ins count as new users, so turning sign-ups off would break joining. Checked on local Supabase in the schema slice before the host changes production.
- **The 60-friend cap counts friends who are not hidden, and hiding frees a place.** A script with fresh incognito sessions could otherwise fill the room. Moderation plus the per-room join limit is the defence; CAPTCHA is on the roadmap.
- **The room's 3-hour clock starts at creation and restarts on reset.** A room set up before class must not close during the 3:00 to 5:30 session.
- **The seed button only works on an empty room.** It is the WiFi-failure fallback, not an addition to a live room, which could push past 60.
- **The host PIN uses a soft, app-wide limit (20 failures a minute) with no permanent lockout.** Students on the shared lab IP must not be able to lock the host out. An existing host session is never affected.
- **Payments from two tabs are de-duplicated twice.** The pending payment's key is shared through localStorage, and the server treats the same amount and method from the same friend within 10 seconds as one payment.
- **Paranine is paid, so "all free tiers" becomes "free tiers plus a few rupees of Paranine credit".** The Rs 500 key cap bounds the worst case.
- **For this repo, the brief's Playwright tests and `feat/`, `fix/`, `docs/`, `chore/` branches override the author's global defaults.** The brief is the newer, project-specific decision.
- **Firefox runs and e2e tests for rotation, split screen, zoom and resizing are Later (ROADMAP 3 and 4).** The phones in the room run Chromium or WebKit engines. Those layout cases are prevented by the fluid layout rules and checked by hand. One build day cannot also automate them without risking the Must slices.
- **Node 26 in `.nvmrc`, `@types/node` 26.** It is Vercel's current default runtime and the local version, so CI, local and production all run the same major version.
- **Vitest for unit tests.** It is fast, TypeScript-native, and the Vite tooling the students will meet elsewhere. `--passWithNoTests` is temporary until the money slice adds the first tests.
- **gitleaks PR comments are off.** Comments would need write permission. With read-only permissions, the workflow fails on a leak and the logs say where.
- **Cache Components and Partial Prefetching are on.** They are Next.js 16's recommended setup for new apps, and the build warns without the second flag.
- **The MIT licence names the GitHub account (`shaiiikh`), not a personal name.** The repo is public, and the account already identifies the owner.
- **Provisional palette:** off-white `#FAF9F6` and near-black `#141414`, with one accent, "Attabad teal", around `#0B7A75`, about 4.9:1 on the off-white.
  - The accent is taken from the lake on the road to Hunza.
  - It is calm and confident, and far from the purple "AI startup" look.
  - Status uses text labels, not just colour.
  - Final values and a full contrast table come in the design-system slice.

## Process exceptions

- **Temporary CI exception (owner's decision, Prompt 4).** While GitHub Actions is blocked by a billing lock on the owner's account, a PR may merge when local lint, typecheck, test and build pass (real output in the PR) and the Vercel preview builds. Once Actions is unlocked, CI is re-run on `main` and on every PR merged under the exception (#2 onwards), and any failure is fixed before the next slice. GitHub Support ticket #5083746 was opened at 2:57 PM PKT to remove the billing lock. Actions ran again at 3:02 PM PKT. The re-runs of CI and the secret scan on `main` (ece42bc) and on PR #2 all passed, so the exception is closed and normal rules apply from PR #4 onwards.
- **The motion reviewer agent may use Read, Grep, Glob and the read-only MCP resource tool, nothing that writes.** It needs the MCP tool to read Motion's audit guide; the owner approved it as read-only.

## Database

- **Write logic that must be atomic lives in Postgres.** Payments use `record_payment` with a per-friend advisory lock. The 60-friend cap and closed-room checks are triggers that lock the room row. Two serverless instances racing cannot both win.
- **Database errors use short stable messages (`room_full`, `room_closed`, `friend_hidden`, `not_your_row`).** The server maps them to designed states and blocked events; nothing raw reaches a screen.
- **Room codes are unique only among open rooms.** Codes are reused after a room closes; 4 digits give 9,000 codes, far more than open rooms.
- **`config.jsonc` (Supabase CLI 3.4) sets local auth: anonymous sign-ins on, 300 per hour, email provider off, sign-ups on.** Supabase docs say the GitHub integration's production deploy applies migrations only and ignores Auth settings in the config file. Production auth stays as the owner set it in the dashboard (unverified beyond the docs).
- **Database tests (`npm run test:db`) run on local Supabase only and refuse any non-localhost URL.** CI has no database. They prove the security rules the app relies on, so they run before every schema PR.
- **Dependabot ignores major versions until after 6 December; minor and patch updates stay on.** The first grouped update bundled Tailwind 4, TypeScript 7, ESLint 10 and lucide 1.x, each with breaking changes, days before the live workshop (ROADMAP 8).
- **New tables, sequences and functions in `public` start with no browser grants (default privileges revoked).** A later migration that forgets RLS or adds a function cannot open a hole by default.
- **Closed rooms refuse joining and approving, but the host can still hide a name.** "Read-only" applies to participants; the host must be able to remove an offensive name at any time.
- **Payment checks take share locks on the room and the friend.** A close or hide that commits at the same instant can never let a payment slip in afterwards.
- **A reused idempotency key with a different amount or method raises `idempotency_mismatch`.** Silently returning the earlier payment would hide a client bug or tampering.
- **Rate-limit events do not bump the room version or ping the projector.** A flood of rejected requests must not become a flood of room updates; the events appear on the projector's next refresh.
- **The database refuses long digit runs (Latin, Arabic or Urdu) and "@" in names and destinations, and caps the size of AI logs.** This is a backstop behind the app's own checks for "no personal data" and against unbounded rows.
- **The projector ping stays on a public broadcast channel with a random 64-character topic.** A private channel would need the host to be a Supabase user, which the owner ruled out. Someone who guessed the topic could only send or receive "changed" pings, so the host page debounces refetches (at most one every 500 ms) and only ever trusts its own host-only snapshot.
- **Concurrency is proven by tests that race real requests.** Removing either lock makes them fail: the payment race failed 3 of 3 times and the join race 2 of 3 times without its lock.

## Design system

- **Final palette is in `lib/design/tokens.ts`; a unit test checks all 14 text and background pairs for WCAG AA in both themes (28 checks).** Contrast is proven, not eyeballed. The light accent text is a darker teal (`#0A6964`) than the fill (`#0B7A75`) so small text still passes on tinted backgrounds.
- **Light and dark mode follow the system setting (`prefers-color-scheme`), with no theme switch and no theme script.** Students' phones already have a preference. It removes `next-themes` and a flash of the wrong theme.
- **Tokens become CSS variables through a Tailwind plugin, so components only use token names (`bg-surface`, `text-muted`).** One source of truth, and dark mode is a variable swap, not a second set of classes.
- **System font stack, no web font.** It is native on iPhone and Android, costs zero bytes, and handles Urdu script.
- **The starter's shadcn components, Radix packages, `class-variance-authority`, `tailwind-merge` and `tailwindcss-animate` are removed; the components are our own, written in shadcn's style.** Each started from the starter's demo pages, which are gone. Fewer bytes on phones. `cn()` no longer merges classes, because our custom token names (`text-text`, `text-display`) confuse `tailwind-merge`.
- **The bottom sheet is a native `<dialog>`.** The browser provides the focus trap, Escape, an inert background and the top layer, with no library. The slide-up uses CSS `@starting-style`. Browsers without it (Safari before 17.5, so iOS 16 and early 17) open and close the sheet without the slide, but it works the same.
- **Drag-to-dismiss lives on the sheet's handle only, closing on a 120 px drag or a flick faster than 0.11 px/ms.** Dragging the whole sheet would fight scrolling inside it. The thresholds follow the design skill's guidance.
- **Number count-ups use Motion's `animate()` with a spring and update the text directly, not React state.** No re-render per frame, and reduced motion shows the final value at once.
- **The sheet has a visible Close button, and the keyboard is handled per platform.** Android uses `interactive-widget=resizes-content`; iOS lifts the sheet by what `visualViewport` says the keyboard covers. Screen-reader users need a focusable way out, and Save must never sit behind the keyboard.
- **Control borders have their own token (`inputBorder`), tested at 3:1.** The hairline `border` colour is for dividers only (WCAG non-text contrast).

## Money maths

- **`lib/money` is pure functions on whole rupees, with no I/O.** Every rule in SPEC 3 is unit tested, including a 1,000-room randomised check that shares always add up exactly to the total. The server is the only place shares are computed; phones receive the results.
- **One amount parser for browser and server (`parseAmount`).** It accepts what people actually type or paste: commas in correct thousands or lakh grouping (5,000 or 1,00,000), "Rs" or "PKR" before or after, the "/-" ending, Urdu and Arabic digits, full-width digits, ".00", and invisible direction marks from WhatsApp. It rejects decimals (including the Arabic decimal separator ٫ and "1.000"), misplaced commas ("1,5"), negatives, "1e9", hex, text and anything over Rs 100,000, each with its own plain message. Instant feedback on the phone and the real check on the server always agree.
- **A share of 0 counts as "Paid", and someone who owes nothing never sees "Due now".** A share is 0 only when the total is smaller than the number of friends; SPEC 3 row 5 now says paid ≥ share wins over "Owes when paid = 0".
- **Bulk room changes run in one SQL function with per-row version bumps switched off (`reset_room`, PR #8).** A reset deletes hundreds of rows. Bumping per row would send hundreds of Realtime pings at once, and separate calls could leave a room half reset. Instead it runs as one transaction with one bump and one ping. The switch is a transaction-local setting that only server-side SQL can set.
