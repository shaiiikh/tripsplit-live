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
- **Provisional palette (superseded by Design system v2).** The first palette used an "Attabad teal" accent; the owner replaced it with the workshop green in Prompt 10.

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

## Design system (v1, superseded by v2 below)

Kept as history: the owner reviewed v1 on production and asked for an Apple HIG rework (Prompt 10).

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


## Design system v2: Apple Human Interface Guidelines (Prompt 10)

The owner reviewed v1 on production and found it read as a generic dark dashboard. v2 follows the HIG for iOS 26: Wallet and Apple Cash for money, Settings for grouped lists, Fitness for big numbers, Find My for sheets. The values come from the owner's brief, which follows Apple's published tables. The HIG pages below are linked for reference and were not re-fetched during the build.

- **Grouped backgrounds, as iOS does it.** Light: page #F2F2F7, cards #FFFFFF. Dark: page #000000, cards #1C1C1E, sheets #2C2C2E, tertiary #3A3A3C. Hairline (0.5 px) separators run between rows inside a card, inset 16 px from the leading edge; there are no borders around cards. ([Color](https://developer.apple.com/design/human-interface-guidelines/color), [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables))
- **The phone follows the system theme. The projector is always dark (`.theme-dark`).** Dark reads better on a projector in a lit lab.
- **One tint, the workshop green #19B37B, plus system green, orange and red for meaning only.** Nothing else is coloured, and there are no gradients on content.
- **Where Apple's default fails WCAG AA, we use Apple's own "Increase Contrast" style darker value. Every substitution is tested.**
  - Light-mode tint as a fill and as text is #0B7A53. White on #19B37B is only 2.7:1, so a white button label on it would fail.
  - Dark mode keeps #19B37B with a black label (7.8:1).
  - secondaryLabel is #6C6C70 in light mode, not the 60% default, which is about 3.5:1 on white.
  - Status text uses darker green, orange and red in light mode; the bright system colours are kept for icons and fills.
  - tertiaryLabel (#A2A2A7) is used only for decoration, never for text that must be read. Placeholders use secondaryLabel.
  - A destructive action is red text on a red tint, not white on red, which is only 3.6:1.
  - ([Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility))
- **Dynamic Type in rem (Large Title 34/41 down to Caption 12/16), with Apple's tighter tracking on titles.** It follows the phone's text size setting. Money uses SF Pro Rounded where the system has it (`ui-rounded`) and tabular figures everywhere. ([Typography](https://developer.apple.com/design/human-interface-guidelines/typography))
- **Padding, margins and gaps can only be 4, 8, 12, 16, 20, 24 or 32 px; the Tailwind theme allows nothing else.** Screen margins are 16 px on phones and 20 px on larger screens, plus the safe area. ([Layout](https://developer.apple.com/design/human-interface-guidelines/layout))
- **Shape: cards 16 px, buttons 12 px or a capsule for the main action, chips a capsule, sheets 24 px on top.**
- **Controls follow iOS.** ([Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons))
  - Primary: tint fill, 50 px tall, full width on phones. Secondary: a 14 to 18% tinted fill with a tint label.
  - Inputs are filled rows inside a grouped card, with the error in red plus an icon.
  - "Sending" keeps full colour with a spinner and a short label.
- **Status chips are capsules 28 px tall with 15 px semibold text and an icon** (check, half circle, clock), so status never depends on colour alone and reads from the back row.
- **Liquid Glass is used only on the bottom action bar and the sheet header.** It is translucent with a 20 px blur and a soft top highlight. A solid fallback is used where `backdrop-filter` is unsupported or `prefers-reduced-transparency` is set. Content cards are never glass. ([Materials](https://developer.apple.com/design/human-interface-guidelines/materials), [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets))
- **Motion stays under 400 ms.** ([Motion](https://developer.apple.com/design/human-interface-guidelines/motion))
  - Grouped-list rows insert with a CSS fade and a scale from 0.98 on an iOS spring curve (280 ms). CSS needs no JavaScript on phones.
  - Count-ups and moving elements use Motion's spring (stiffness 300, damping 30), which settles in about 0.3 s.
  - Sheets slide up in 380 ms with a slight overshoot.
  - Reduced motion keeps only fades.
- **Skeletons use the system fill colour with a soft sweep, visible in both themes, and the sweep stops under reduced motion.**

### Review follow-ups (PR #9)

- **Tinted fills are 14% (light) and 15% (dark), inside the brief's 12 to 15% range.** Dark error text is #FF8A84, so it still passes on a focused row (#3A3A3C).
- **Light-mode sheets are #F2F2F7, so white form rows inside a sheet still read as a group (iOS grouped sheets).**
- **Form rows show keyboard focus as a 3 px inset ring in the focus colour.** The input itself has no outline, because the card clips anything drawn outside it.
- **Glass is translucent only where both `backdrop-filter` and `color-mix()` work. Everything else gets the solid sheet colour.** iOS 16.0 and 16.1, older Chrome and Samsung Internet 21 support the blur but not `color-mix()`, and would otherwise show no background at all.
- **Safari support for `prefers-reduced-transparency` is unconfirmed (docs suggest Chromium only).** On iPhones with Reduce Transparency on, the glass may still appear, which is a visual preference, not a readability failure.
- **Hairlines are 0.5 px only on screens of 2x or more, and 1 px elsewhere.** On the 1x projector, 0.5 px would nearly vanish.
- **Primary buttons are full width on phones by default (`block`), as iOS does it.** Inline buttons pass `block={false}`.
- **Arbitrary Tailwind values (`p-[13px]`) can still bypass the spacing scale.** The rule is held by review, not by tooling.
- **"Max four groups per screen" is a screen-level rule, checked when the phone and host screens are built (slices 6 and 7).**
- **iOS Dynamic Type: rem sizes follow Safari's own text-size setting, but not necessarily the system Dynamic Type setting** (unverified; `font: -apple-system-body` would opt in). This is on the roadmap after the workshop.

### Contrast table (generated by the contrast test's formula)

| Pair | Rule | Light colours | Light ratio | Dark colours | Dark ratio |
|---|---|---|---|---|---|
| text on bg | text 4.5:1 | #000000 / #F2F2F7 | 18.82 | #FFFFFF / #000000 | 21.00 |
| text on surface | text 4.5:1 | #000000 / #FFFFFF | 21.00 | #FFFFFF / #1C1C1E | 17.01 |
| text on raised | text 4.5:1 | #000000 / #F2F2F7 | 18.82 | #FFFFFF / #2C2C2E | 13.94 |
| muted on bg | text 4.5:1 | #6C6C70 / #F2F2F7 | 4.69 | #AEAEB2 / #000000 | 9.50 |
| muted on surface | text 4.5:1 | #6C6C70 / #FFFFFF | 5.23 | #AEAEB2 / #1C1C1E | 7.69 |
| muted on raised | text 4.5:1 | #6C6C70 / #F2F2F7 | 4.69 | #AEAEB2 / #2C2C2E | 6.30 |
| accentText on bg | text 4.5:1 | #0B7A53 / #F2F2F7 | 4.80 | #19B37B / #000000 | 7.78 |
| accentText on surface | text 4.5:1 | #0B7A53 / #FFFFFF | 5.35 | #19B37B / #1C1C1E | 6.30 |
| accentText on raised | text 4.5:1 | #0B7A53 / #F2F2F7 | 4.80 | #19B37B / #2C2C2E | 5.16 |
| accentText on accentSoft | text 4.5:1 | #0B7A53 / #DFF4ED | 4.67 | #19B37B / #1C332C | 4.99 |
| onAccent on accent | text 4.5:1 | #FFFFFF / #0B7A53 | 5.35 | #000000 / #19B37B | 7.78 |
| successText on successSoft | text 4.5:1 | #1B6E2F / #E1F7E6 | 5.62 | #30D158 / #1F3727 | 6.36 |
| warningText on warningSoft | text 4.5:1 | #9A4700 / #FFEFD9 | 5.68 | #FF9F0A / #3E301B | 6.22 |
| dangerText on dangerSoft | text 4.5:1 | #C1000F / #FFE7E6 | 5.44 | #FF8A84 / #3E2222 | 6.33 |
| dangerText on surface | text 4.5:1 | #C1000F / #FFFFFF | 6.41 | #FF8A84 / #1C1C1E | 7.47 |
| text on surface2 | text 4.5:1 | #000000 / #F2F2F7 | 18.82 | #FFFFFF / #3A3A3C | 11.35 |
| muted on surface2 | text 4.5:1 | #6C6C70 / #F2F2F7 | 4.69 | #AEAEB2 / #3A3A3C | 5.13 |
| dangerText on surface2 | text 4.5:1 | #C1000F / #F2F2F7 | 5.75 | #FF8A84 / #3A3A3C | 4.98 |
| accent on surface | non-text 3:1 | #0B7A53 / #FFFFFF | 5.35 | #19B37B / #1C1C1E | 6.30 |
| accent on bg | non-text 3:1 | #0B7A53 / #F2F2F7 | 4.80 | #19B37B / #000000 | 7.78 |
| focus on surface | non-text 3:1 | #0B7A53 / #FFFFFF | 5.35 | #19B37B / #1C1C1E | 6.30 |
| focus on bg | non-text 3:1 | #0B7A53 / #F2F2F7 | 4.80 | #19B37B / #000000 | 7.78 |

## Host room

- **Host sessions are random 32-byte tokens in an httpOnly, SameSite=strict cookie, and only their SHA-256 hash is stored.** A leaked database row cannot log anyone in, and scripts in the page cannot read the cookie.
- **The PIN is compared in constant time (hashes compared with `timingSafeEqual`), and failures are counted in Postgres (20 a minute, app-wide).** No timing hints, and the limit holds across serverless instances.
- **Host mutations are Next.js server actions that check the host session first, validate with zod and log one JSON line with a request id.** Server actions come with Next's built-in origin check, and one helper (`hostAction`) gives every action the same checks, logging and friendly errors.
- **The QR code is drawn as SVG path data from the `qrcode` module matrix, not injected as an SVG string.** The project rule bans `dangerouslySetInnerHTML`, and this keeps it true even for trusted markup.
- **The host dashboard is client-rendered from `/api/host/snapshot`.** The projector needs live data anyway, and one code path for the first load and every update avoids two ways to render the same screen.
- **Local development uses `.env.development.local` (git-ignored) pointing at local Supabase in Docker.** Next.js loads it only in development, so the dev server never writes to the production database.

## Projector design (Prompt 12)

- **The projector is always dark (`.theme-dark`) and fits one 1920x1080 screen.** Up to 24 friends get large avatar cards; above that the cards turn compact, so all 60 fit without scrolling.
- **The QR code keeps the standard 4-module white quiet zone and stays in the top-right corner while the room is open.** Phones at the back of a lab need the quiet zone to scan reliably.
- **The donut and the category rows use three shades of the one tint, plus an icon and a text legend (bus, bed, fork).** Separate category colours would break the single-tint rule, and the legend means the chart never depends on colour alone.
- **Avatars use one of four soft system-colour backgrounds, picked from a hash of the first name.** The same person gets the same colour on every screen. The colours sit behind an emoji, never behind text, so they are decoration, not meaning.
- **Fun facts are positive only (fastest to join, first to pay, most generous).** Showing who owes the most would shame students in front of their class.
- **Names that the AI did not mark clean are masked on the projector until the host taps "Show".** The moderation tray is on the projected screen too.
- **The session check calls `connection()` first.** It compares against the current time, and Next.js 16 with Cache Components requires request-time values to be marked as dynamic.

## Schedule (5:00 PM status, Prompt 13)

- **Go-live moved to 9:30 PM PKT, with a hard stop at 10:30 PM and v1.0.0 tagged tonight.** At 5:00 PM, about 4h15m of Must work remained against 3h until the original 8 PM.
- **Cuts approved by the owner (PLAN cut order 1 to 4):**
  1. Playwright is reduced to the minimal set (iPhone SE and a 1366 px laptop), and only if the owner's global hook allows it in this repo.
  2. No Lighthouse run.
  3. No load test against production (local only).
  4. Engineer view without the cost column and trace grouping.
- **Fresh-review subagents run only on PRs that touch the guard, prompts, RLS or money (cut A).** Scripts and docs PRs get verification only. Review effort goes where a mistake would hurt students or leak data.
- **AI safety rule: an AI feature merges only with attack evals at 100% and its fresh review done.** If Plan or Nudge is not ready by 10:00 PM, it ships switched off and hidden from the host screen, the README says so, and it goes to ROADMAP.md.

## Process and testing (Prompt 14)

- **Only a message from the owner containing the exact text "approved #N" approves PR #N.** PR #9 was merged on a misread priority list. A plan step or list item is never approval.
- **Playwright is dropped completely; the owner's global hook blocks it and stays as is.** Device coverage is a manual checklist in docs/DEVICES.md, run on the owner's iPhone and laptop against production, with a row for a budget Android before Saturday. The brief's Playwright requirements move to ROADMAP.md.
- **The phone JavaScript (181 KB gzip, about 10 KB above the framework) is accepted by the owner.**
- **Payment methods, in the owner's order: JazzCash, Easypaisa, SadaPay, NayaPay, Raast, Bank transfer, Cash.** They are labels with generic icons, never brand logos or colours. No account numbers, phone numbers or IBANs are ever asked for or stored. Adding Raast and Cash is a schema change (an enum), so it ships first in its own PR.

## Phone screen (slice 7, Prompt 12)

- **Supabase session cookies are httpOnly.** Phones never use the browser Supabase client, and the projector's browser client only listens to Realtime with the public key. No page script needs the session, so a script injected into a page could not steal it.
- **Phones poll `/api/rooms/<code>/state` every 3 seconds with an ETag (the room version, plus the caller's own approval and paid amount); an unchanged room answers 304 with no body.** It is cheap enough for 60 phones on lab WiFi, and it pauses while the tab is hidden.
- **"This row is you" is worked out on the server and sent as a flag.** The phone never receives its own or anyone else's ids.
- **A pending friend sees a provisional share, as if they were approved next, labelled "once approved".** The number is honest about what they will owe, and it changes on approval only by the rounding rupee.
- **The People tab chips are green "Paid", orange "Owes Rs X" and grey "Waiting" (my own name before approval).** This is the owner's spec. Orange instead of red keeps the tone friendly in front of the class.
- **No validation library on the phone.** The name rules and payment labels live in zod-free modules that the server's zod schemas reuse, so both sides still run identical rules.
- **JavaScript budget, measured on a production build (gzip):**

  | # | Page | Size | Note |
  |---|---|---|---|
  | 1 | `/` (empty page) | 171 KB | React 19 plus Next.js 16 framework |
  | 2 | `/j/<code>` (phone) | 181 KB | about 10 KB of app code |
  | 3 | `/host` | 347 KB | Realtime client and Motion; projector only |

  The brief's 150 KB target is below the framework's own floor. The practical rule is now "the phone page adds no more than 20 KB above the framework", which it meets.

- **Cost categories get three clearly different colours: green transport, blue hotel, orange food (Prompt 16).** They are the same on the projector donut and the phone Trip tab, always beside an icon and a text label. Light and dark values are tested at 3:1 or more against cards. This is a deliberate exception to "one tint", because three greens could not be told apart from the back of the lab.
- **The projector shows a large "Scan to join" panel while nobody has joined. Once friends join, the fun facts and the friends grid take that space, and the QR moves to a compact corner panel.** The screen is balanced in both states, and the join code is always visible while the room is open.

## AI guard (slice 8)

- **Names are normalised with NFKC, invisible format characters (Unicode Cf, including tag characters) are removed, and stacks of combining marks are cut to two. A name may have at most 40 code points as well as 20 visible characters.** Full-width digits and hidden text then go through the same rules as everything else.
- **Local rules check personal data, then profanity, then injection.** An injection attempt is shown on the projector only when no profanity or personal data is inside it. Names the AI flags (they got past the local rules) are always redacted as "[label, N characters]".
- **Paranine cools down for 60 seconds after two failures in a row (or for its Retry-After after a 429), then one call goes through again as a probe.** Without the cooldown, two failures would have switched Paranine off for good.
- **The guard never moves to Gemini while Paranine is cooling down: those names wait for the host.** This keeps the owner's rule (a rate-limited guard means manual approval) and the 5-second guard budget. The Gemini guard model stays configured for a later version.
- **The failure counter is read, then written, so two failures at the same moment can count as one (known race).** The worst case is one extra failed call before the cooldown, which is not worth an extra migration for a single workshop.
- **`npm run eval` fails unless all attacks and golden cases pass, the AI guard alone labels every attack name unsafe, and every model call answered.** It refuses to run against a non-local database. The manual CI workflow gives the API keys only to the eval step.
- **A missing AI setting means "no AI": names wait for the host instead of every join failing.**

## Engineer view (slice 9)

- **Engineer view replaces the friends area on the projector instead of opening as a side panel.** At 1920x1080 the right column is already full, and the class should be able to read the attacks being caught from the back row.
- **It shows only data that is already safe to project.** Blocked text is redacted when stored, guard calls store the name's length rather than the name, and request ids are shortened to 8 characters, enough to find the matching log line.
- **The kill switch is a projector switch stored on the room (`ai_enabled`).** It takes effect on the very next join, with no redeploy. While it is off, names are stored "unchecked" and wait for the host.

## Seed and cleanup (slice 10)

- **The seed button works only on an empty open room, and seeded friends have no device (`user_id` null).** It is a WiFi-failure backup, not a way to pad a live room, and no phone can act as a seeded friend.
- **`npm run seed` refuses any non-local database; production seeding happens only through the host's button.** A script must never write demo data into the live room by accident.
- **`npm run cleanup` is a dry run unless `--yes-delete-everything` is passed.** Deleting everything after the workshop is the point, but it must never happen by accident.

## Plan our trip and Nudge (slice 11)

- **Every generated text passes an output guard before anyone sees it: local rules, then the guard model with its own prompt (`output-guard.v1`) on the same trace.** If the guard is unavailable the output is blocked and the host sees the fallback. Failing closed costs nothing here.
- **The nudge context has no amounts at all: destination, how many still owe, clean first names and a "more" count.** The share is the same for everyone and the model kept quoting it; amounts in a public nudge could shame.
- **The nudge may only name friends that were sent.** The text is scanned for every other friend's name and the examples' names, and amounts, links and "free" are rejected.
- **The budget counts billed model calls, with a repair counting as a second call, claimed with a compare-and-set update.** Two host tabs cannot both spend the last call. The output-guard check is not charged, because it is part of keeping the room safe.
- **AI runs go through `POST /api/host/ai`, not a server action.** Next.js runs a page's server actions one at a time, so a 45-second AI call would freeze approve, hide and the kill switch.
- **A generator timeout falls back to Gemini straight away, and Gemini runs with `reasoning_effort: "low"`.** A 20-second timeout uses half the 45-second limit. Gemini's default thinking took more than 20 seconds, and "low" answers in 1 to 3 seconds (probed 1 Dec 2026).
- **Destinations go through the same local rules as names.** The destination reaches the AI prompts.
- **Stored AI outputs are parsed with zod when read, never cast.** An older or unexpected shape is simply not shown.

## Release

- **The stacked PRs #13 to #16 were merged with merge commits, not squashed.** Each branch already holds the commits of the one below it; a squash would give `main` new commits that every later branch then conflicts with line by line.
- **The README's build time is filled in after the v1.0.0 tag, from the tag's commit time.** The owner asked for the end time from git only, and the tag does not exist until the release PR has merged.
- **"Where the money goes" is the last card in the projector's side column.** The host's controls (waiting names, AI switch, AI features, what to show, room buttons) must fit a laptop screen without scrolling; the donut is the one card that can sit below the fold.

## One mobile app (Prompts 20 to 22)

- **Every screen is the phone layout, centred on a laptop or projector.** The owner shows his own host view on the big screen; there is no separate projector dashboard. This supersedes the projector design decisions above and the brief's "not a stretched phone screen" line for desktops: the newer instruction wins.
- **Palette: black and white. A soft neutral grey page (#F2F3F5), white cards with a soft shadow, charcoal (#151618) as the one accent for buttons, tabs and switches (near-white in dark mode). Green is kept only for money that is paid, red only for my own "still owe" number, and the category and avatar tints add warmth.** The owner asked for a charcoal black-and-white look like Paymatrix (Prompt 23); every pair still passes the contrast tests.
- **Sign-up is a first name and an emoji, with no email, phone or password.** The phone keeps its own sign-in, and the name and emoji are remembered on that phone only. Email breaks the no-personal-data rule, and Google sign-in fails inside the WhatsApp and Instagram browsers.
- **Payment methods show the brands' official logos (their App Store icons; Raast from the State Bank of Pakistan site).** This reverses the earlier "generic icons only" rule at the owner's request (Prompt 22). The names are written the way each brand writes them.
- **Avatar emojis are Microsoft Fluent 3D images (MIT), not Apple's.** Apple's emoji artwork is only licensed on Apple devices; Fluent 3D looks the same on every phone and on the Windows laptop.
- **The phone has no count-up animation.** The animation library would push the phone page from 184 KB to 212 KB gzipped; the host screen keeps it.
- **"Remind everyone who owes" covers the whole group, never one person.** A per-person reminder would single someone out in front of the class.
- **Light is the default on every device; Dark and Automatic are a choice in Appearance, kept on that device.** The owner's laptop runs in dark mode, but the demo should be bright. A tiny build-time script applies the choice before the first paint.
- **On a laptop or projector the app sits in a phone frame.** The big screen shows exactly what students see on their phones; the frame is a transformed box, so the fixed tab bar pins to it.
- **Amoeba (a desktop app that manages Claude sessions) was not installed.** It is a 347 MB installer for the whole machine from an unverified account with no source code, and it would not change how the app looks.
- **The prompt log is written up in clear English.** The owner typed quickly during the build; each entry keeps his intent, the order and the outcome exactly, with spelling and grammar cleaned so students can learn from it (Prompt 26). The PIN is always redacted.
