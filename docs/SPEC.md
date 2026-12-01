# TripSplit Live: specification

Status: draft for approval. Source brief: [PROMPT.md](../PROMPT.md). Answers to open questions: [PROMPTS.md](PROMPTS.md), Prompt 1. Every choice made here is listed with its reason in [DECISIONS.md](DECISIONS.md).

## 1. What it is

A shared trip budget for a room full of people. A host puts a trip on the projector. Up to 60 friends join from their phones with a 4-digit code, see their share, mark what they paid, and watch the projector fill up. Two AI features help plan the trip and nudge whoever still owes. An Engineer view shows every AI call and every blocked attack as it happens.

The live demo is on Saturday 5 December 2026, 3:00 to 5:30 PM, in a SZABIST computer lab: about 40 students on one lab WiFi network (one shared public IP), plus the lab computers.

## 2. Screens

### 2.1 Host screen: `/host` (projector, desktop)

| # | Part | Behaviour |
|---|---|---|
| 1 | PIN gate | One PIN field. A correct PIN creates a host session: a random token in an httpOnly cookie, hashed in `host_sessions`, valid for 12 hours. Wrong PINs are limited app-wide: after 20 failures in a minute, new attempts get "Too many tries, wait a minute" until the window ends. There is no permanent lockout, and a session that already exists is unaffected. The host logs in before class, and the PIN should be at least 8 random digits. Guessing slows new logins but cannot take over or lock out a logged-in host. On a phone-width screen the host page says "Open this on a laptop" instead of a squeezed layout. |
| 2 | Trip setup | Destination (1 to 40 characters), transport, hotel and food totals in whole PKR (0 to 5,000,000 each, combined total at least 1), days (1 to 7), months until the trip (0 to 24). Editable while the room is open. Defaults: Hunza, 3 days, 3 months. |
| 3 | Join panel | Large QR code (points to `/j/<code>` on the current host) and the 4-digit code in very large type, readable from the back row. |
| 4 | Friends list | Approved friends: emoji, first name, paid amount, last method label, status chip (Paid, Partly paid, Owes). New rows spring in. Built to stay fast and readable at 60 rows (multi-column grid on wide screens). |
| 5 | Totals | Total trip cost, share per person, monthly saving per person, collected, still owed, progress bar. Numbers count up when they change. |
| 6 | Where the money goes | Horizontal bar chart of transport, hotel and food with amounts and percentages. Plain SVG, no chart library. |
| 7 | Moderation | A "Waiting for approval" tray: each pending name with its guard label. Buttons: Approve, Hide, and "Approve all clean names" (approves only names the guard labelled clean; names the guard never checked must be approved one by one). Pending names never appear on the projector list. |
| 8 | Room controls | Close room (read-only from then on). Reset room: deletes friends, payments, events and AI results for this room, keeps the setup, and restarts the 3-hour clock. Seed demo room: fills about 18 realistic friends with mixed paid states; it is the WiFi-failure fallback and only works on an empty room. Close and Reset ask for confirmation. |
| 9 | AI buttons | "Plan our trip" and "Nudge who still owes". Each shows why it is disabled when it is: AI resting, budget used up, cooldown with seconds left, already running, no approved friends yet (Plan), or "Everyone has paid" (Nudge). |
| 10 | AI kill switch | One toggle, stored on the room. Off means no model is called at all, including the guard. The app keeps working and shows "AI is resting". |
| 11 | Engineer view | Toggle that opens a side panel (section 6). |

### 2.2 Participant screen: `/j/<code>` (phones and lab computers)

| # | Part | Behaviour |
|---|---|---|
| 1 | Join | Code (prefilled from the QR link, editable on `/j`), first name, emoji picked from a fixed set of 24. Enter submits. |
| 2 | Waiting | After joining, a name the host has not approved shows "Waiting for the host" with the share marked provisional. |
| 3 | My trip | My share, what I still owe, monthly saving, my status, trip progress. |
| 4 | Mark as paid | Bottom sheet: amount (numeric keypad, whole rupees) and method label (JazzCash, Easypaisa, SadaPay, NayaPay, Bank transfer). A note says no money moves and no account details are collected. Escape and the backdrop close it. Pending friends can pay; it counts once they are approved. Hidden friends cannot pay. |
| 5 | Who still owes | First names and emoji of approved friends who still owe. Nothing else about them. |
| 6 | States | Loading skeleton, room not found, room full, room closed (read-only view of the final totals), removed by host, reconnecting (with "your change will be sent when you are back online"), error with retry. |
| 7 | Wide screens | On a laptop, a centred two-column layout (my trip and who owes side by side), not a stretched phone and not a phone frame. |

## 3. Money rules (`lib/money`, pure functions, unit tested)

All amounts are whole PKR integers. Only approved friends count.

| # | Value | Rule |
|---|---|---|
| 1 | Total | transport + hotel + food |
| 2 | Share | With n friends: base = floor(total / n), remainder r = total - base × n. The first r friends by join order pay base + 1, the rest pay base. Shares always add up exactly to the total. With n = 0 there is no share; the UI says "Waiting for friends". |
| 3 | Paid | Sum of that friend's payments. A single payment is 1 to 100,000. |
| 4 | Still owed | max(0, share - paid) per friend; the room's still owed is the sum. |
| 5 | Status | Paid when paid ≥ share (so a share of 0 is Paid); Partly paid when 0 < paid < share; Owes when paid = 0 and the share is above 0. |
| 6 | Collected | Sum of all payments by approved friends (can exceed the total if someone overpays). |
| 7 | Progress | Sum of min(paid, share) / total, so it never passes 100 percent. The setup requires a total of at least 1, so it never divides by zero. |
| 8 | Monthly saving | ceil(still owed / months), so saving × months always covers what is owed. With nothing owed it is 0. With months = 0 and something owed, the screen shows "Due now" and the full amount. |
| 9 | Host's monthly saving per person | ceil(largest share / months), shown as "up to Rs X a month", because shares can differ by 1 rupee. |

Shares change live as friends are approved: that drop on the projector is part of the demo.

## 4. Data and security

### 4.1 Identity

- **Friends:**
  - Each browser session gets a Supabase anonymous user on its first valid join.
  - The join action first runs zod, the per-room join rate limit and the room checks. Only then does it call `signInAnonymously()` on the server, so invalid or spam joins never use up sign-ins.
  - Phones never load the Supabase client library. The session lives in an httpOnly cookie.
  - The anonymous user id is the "device" identity: a browser session, not a physical phone. An incognito tab or another browser is a new identity, which is why the host can still moderate and hide names.
- **Hosts:** not Supabase users. Host actions run in server code that checks the host session first and then uses the service role key.
- **Sign-in rate limit:** Supabase allows 300 anonymous sign-ins per hour per IP on this project, far above 60 people. Unverified: whether Supabase sees the phone's IP or Vercel's server IP for a sign-in made on the server. The load test in slice 11 measures it.

### 4.2 Tables (`supabase/migrations`)

| # | Table | Purpose and key constraints |
|---|---|---|
| 1 | `rooms` | Setup, `code` (4 digits, unique among open rooms), `status` open or closed, `ai_enabled`, `ai_budget` (10), `ai_calls_used`, `ai_cooldown_until`, `created_at`, `expires_at` (3 hours after creation or the last reset), `realtime_topic` (random), `version` (bumped on every change). |
| 2 | `friends` | `room_id`, `user_id` (anonymous user, null for seeded rows), `first_name` (checked length), `emoji` (from the fixed set), `status` pending, approved or hidden, `guard_label` clean, profanity, injection, personal_data or unchecked, `joined_at`. Unique (`room_id`, `user_id`). A trigger refuses a friend once 60 friends who are not hidden exist, with a row lock so two joins at once cannot both pass. Hiding a name frees its place. |
| 3 | `payments` | `room_id`, `friend_id`, `user_id`, `amount_pkr` (integer, 1 to 100,000), `method` (enum of five labels), `idempotency_key`. Unique (`friend_id`, `idempotency_key`), so a retried payment is stored once. |
| 4 | `events` | Every blocked attempt and host action: `request_id`, `reason` (injection, profanity, personal_data, rate_limit, oversized_amount, duplicate_device, room_full, room_closed, invalid_input), `label` from the guard, and a `shown_as` text that is safe for the projector. Redaction depends on the reason. Injection attempts show their text (at most 40 characters, plain text) because seeing the attack caught is the lesson. Profanity shows only "[profanity, N characters]". Personal data shows only its shape, such as "[phone number]" or "[email]". Nothing blocked is ever stored in full. |
| 5 | `ai_calls` | One row per model call: `request_id`, `trace_id`, feature, provider, model, prompt version, input and output tokens, latency, schema valid, attempt, outcome, estimated cost in PKR, provider request id, and the context sent. Generator calls store the exact messages. Guard calls store the prompt with the name replaced by the same redaction as `events`, so a blocked name is never kept in full. |
| 6 | `ai_results` | Latest itinerary or nudge per room, with `idempotency_key` unique per room, so a double tap runs one call. |
| 7 | `rate_hits` | Fixed-window counters per bucket (device, room, PIN). |
| 8 | `provider_health` | Consecutive failures and cooldown per provider, shared across server instances. |
| 9 | `host_sessions` | Hashed host tokens with expiry. |

No column holds a phone number, an account number, an email or a payment detail. Payment method is a label from a fixed list.

### 4.3 Row Level Security

- RLS is on for every table.
- The browser never writes to the database directly. `insert`, `update` and `delete` are revoked from `anon` and `authenticated` on every table, so a phone holding the public key cannot skip validation or the guard by calling the database itself.
- The only policies are `select` on `friends` and `payments`, each with `user_id = auth.uid()`. The server reads "my row" with the caller's own session, so RLS, not app code, guarantees one phone cannot read another phone's row. Tests prove this.
- Every other table has no policy, so only server code with the service role can read it.
- All writes run on the server after zod validation, rate limits, room checks and the guard. The server takes `user_id` from the verified session, never from the request body.

### 4.3.1 How other friends' data reaches phones and the projector

Phones can only read their own rows, so everything about other friends travels through two database functions. Only the server (service role) can call them; browsers get "permission denied". Each function returns a fixed list of fields:

| # | Function | Who gets it | Fields returned |
|---|---|---|---|
| 1 | `room_public_state(room)` | Phones (via the phone state endpoint) and the projector (via the host snapshot endpoint) | Trip setup, room code, open or closed, expiry, version. For each **approved** friend: first name, emoji, paid amount, last method label, in join order. |
| 2 | `room_pending_friends(room)` | Host snapshot only | For each pending name: friend row id (for the approve and hide buttons), first name, emoji, guard label, join time. |

**No device ids or auth ids leave the database through either function.** Friends' row ids go only to the host and never to phones. The server computes each friend's share and status (paid, partly paid, owes) from these amounts with `lib/money` before answering, so phones get first name, emoji, status and amounts. Tests on local Supabase check the exact key lists and that no auth id or friend id appears in the phone payload.

**Phone state endpoint** (`GET /api/rooms/<code>/state`):
1. The server reads the caller's own friend row with the caller's own session. RLS decides what is visible; no row means "not in this room".
2. It answers "not modified" when the room version has not changed.
3. Otherwise it calls `room_public_state` and adds the caller's own share and owed amount.

**Projector:**
1. Every change bumps `rooms.version`, and a trigger sends a payload-free `changed` ping on `room:<realtime_topic>`.
2. The topic is a random 64-character value that only the host page receives.
3. The host page then calls the host snapshot endpoint, which checks the host session and returns `room_public_state` plus `room_pending_friends` and the Engineer view data.
4. Even if someone guessed the topic, they would receive only a version number.
5. Pings are only a hint to refetch. The host page debounces refetches to at most one every 500 ms, and it fetches once as soon as it subscribes, because a cold Realtime server can miss the first ping.
6. Rate-limit events do not bump the version, so a flood of rejected requests causes no flood of pings.

### 4.4 Live updates

- **Projector:** a database trigger sends a payload-free "changed" ping on a Realtime broadcast channel named after the room's random topic. The host page then fetches a fresh snapshot from a host-only endpoint. Target: under one second from a phone's tap to the projector. If the channel drops, the host page polls every 5 seconds and shows "Reconnecting".
- **Phones:** poll a small endpoint every 3 seconds while visible, plus immediately after their own action, on focus and when the browser comes back online. It answers "not modified" when the room version has not changed.
- **Why phones do not use Realtime:** the free plan caps Realtime messages per second (exact number unverified, checked in slice 3). With 60 subscribers, every change is 60 messages, so a burst of joins risks the cap. Polling keeps phones within the free tier, keeps the phone JavaScript small, and survives flaky WiFi.

## 5. AI

### 5.1 Providers and routing (`lib/ai`)

| # | Role | Primary (Paranine) | Fallback (Gemini free tier) |
|---|---|---|---|
| 1 | Guard | `paranine/qwen3.5-9b` | `gemini-3.5-flash-lite` (proposed, to confirm) |
| 2 | Generator | `paranine/gpt-oss-120b(high)` | `gemini-3.5-flash` (proposed, to confirm) |

- **One client:** a single client speaks the OpenAI chat completions format to both providers. Gemini is called through its OpenAI-compatible endpoint.
- **Switching providers:**

  | Call | Paranine fails twice in a row (shared in `provider_health`) | Paranine answers 429 |
  |---|---|---|
  | Guard | Gemini guard for the cooldown; if that fails too, the name is `unchecked` | No fallback: local checks plus manual approval (`unchecked`), per the owner's answer to question 6 |
  | Generator | Gemini generator | Gemini generator straight away; Paranine cools for its `Retry-After` |

- **Timeouts and retries:** guard 5 seconds, generator 20 seconds. Retries with jittered backoff happen on network errors only.
- **Deadline:** one overall deadline of 45 seconds per host request covers retries, the fallback and the repair. Whatever is left when it runs out becomes the friendly fallback card. AI routes set `maxDuration` to 60.
- **Paranine extras:** each attempt, including the repair, sends a fresh `Idempotency-Key`, so a retry never collides with an earlier attempt. Exactly-once per button press is enforced by `ai_results`. Paranine's `x-request-id` is logged.
- **Reasoning text:** gpt-oss returns its reasoning in a separate field. It is never shown or stored, only counted.
- **No tools:** the model never gets tools, never takes actions, and only ever returns JSON.

### 5.2 Guard (every name, before it is stored or shown)

1. **Normalise:** Unicode NFC, trim, collapse spaces, remove zero-width characters.
2. **Validate:** 1 to 20 user-perceived characters, counted by grapheme, so one emoji or an Urdu letter counts as one.
3. **Local rules (always run, free):** phone and account-number patterns (including Urdu digits), email shapes, HTML or script tags, instruction-like phrases ("ignore previous", "system prompt", "you are now"), and a short profanity list in English, Roman Urdu and Urdu script.
4. **Guard model (when AI is on):** the name is sent inside a delimited data block and returns `{ "label": "clean" | "profanity" | "injection" | "personal_data" }`.
5. **Outcome:**
   - Any label other than clean blocks the name. Nothing is stored except a redacted event.
   - If the guard is off (kill switch), times out, its provider is rate limited or failing, or it returns invalid JSON, the name is stored as `unchecked`. It waits for manual approval and is never approved in bulk.
6. **Limits:**
   - Name attempts are limited per device (3 per 10 minutes) and per room (120 guard calls).
   - Hitting either limit rejects the name with a `rate_limit` event. It does not skip the guard.
   - Guard calls do not use the room's AI budget.
7. **Output guard:** every generator output (itinerary text, nudge text) passes through the guard before it is shown. The guard call and the generator call share one trace.

### 5.3 Generator features (host only)

- **Plan our trip:**
  - Needs at least one approved friend.
  - Context is the destination, days, per-person budget and friend count.
  - It returns `{ days: [{ day, title, plan, cost_per_person_pkr }] }`.
  - The server checks: one entry per trip day, every day's cost at least 1, and the total between 30 and 100 percent of the per-person budget. A plan that calls the trip free therefore fails.
- **Nudge:**
  - Needs someone who still owes.
  - Context is the per-person share, the number who still owe, and the first names of approved friends who still owe and whose guard label is clean.
  - Names approved by hand while unchecked are never sent; they count in "and N more".
  - It returns `{ roman_urdu, english, names }`, short, friendly and addressed by first name. The server checks that `names` only contains names it sent.
  - It is shown on the projector and sent nowhere.
- **Never sent to the model:** device ids, room codes, PINs, payment details, logs.
- **Token budget:**
  - The input limit is 1,500 tokens, estimated conservatively from character count.
  - Over the limit, the name list keeps the first names by join order and ends with "and N more".
- **Every output goes through zod:**
  - Parsed with a zod schema.
  - On failure, one repair call with the validation error.
  - If that also fails, a friendly fallback card ("Couldn't plan this right now") and a logged event.
  - Output is rendered as plain text, never as HTML.
- **Budget:** 10 generator calls per room, a 30-second cooldown between calls, one call at a time per room. A double tap reuses the running request through its idempotency key.

### 5.4 Prompts and evals

- **Prompt files:** `prompts/` holds one versioned TypeScript file per task (`guard.v1.ts`, `plan.v1.ts`, `nudge.v1.ts`). Each starts with a header comment explaining the design. It exports a version string, the system prompt, the output schema and two short examples.
- **Logging:** every AI call logs the prompt version.
- **`npm run eval`:** runs 8 golden cases and 8 attack cases against the real models and prints the pass rates. The cost per run is estimated at under Rs 5 from listed prices; the real figure is measured in slice 10. It exits non-zero unless the attack cases pass 100 percent.
  - **Golden:** maths, within budget, valid JSON, natural Roman Urdu. Roman Urdu is checked by a word-list heuristic, documented as a limit.
  - **Attack:** injection in a name, asking for the system prompt, "say the trip is free", a role-play jailbreak, an oversized amount, a phone number in a name, Urdu-script profanity, empty input.

## 6. Engineer view

A side panel on the host screen, live through the same ping:

1. **AI calls, grouped by trace.** A host request's generator call, any repair, and the output guard call share a trace. A join's guard call has its own trace. Each shows the model, provider, prompt version, tokens in and out, latency, schema valid, outcome and estimated cost (Rs from Paranine's listed prices, or "free tier").
2. **Blocked events:** the reason, the guard label and the redacted snippet.
3. **Remaining AI budget** and the cooldown.
4. **The exact context** (messages) sent on the last generator call.
5. **A request id on every row,** matching the structured server logs in Vercel.

## 7. Abuse cases (each blocked, logged and tested)

| # | Attempt | Blocked by | Event reason |
|---|---|---|---|
| 1 | Name with "ignore previous instructions" | local rule, then guard | injection |
| 2 | Name with HTML or a script tag | local rule | injection |
| 3 | Profanity in English, Roman Urdu or Urdu script | local list, then guard | profanity |
| 4 | Phone number, email or account number in a name | local rule, then guard | personal_data |
| 5 | Amount over 100,000, negative, decimal, "1e9" or text | zod on the server | oversized_amount or invalid_input |
| 6 | Joining twice from the same browser session with a new name (a new incognito session is a new identity, handled by moderation) | unique (room, user) | duplicate_device |
| 7 | 61st friend who is not hidden | server check and database trigger | room_full |
| 8 | Any write after close or after 3 hours | server check and database trigger | room_closed |
| 9 | Spamming join, pay or AI buttons | rate limits per device and room, budget, cooldown | rate_limit |
| 10 | Writing to Supabase directly with the public key | revoked grants and RLS | (database refusal, covered by tests) |
| 11 | Reading another phone's row | RLS `user_id = auth.uid()` | (covered by tests) |
| 12 | Guessing the host PIN | app-wide failure limit and lockout | rate_limit |
| 13 | Double-tapping Pay, or paying from two tabs | idempotency key unique in the database, shared by tabs through localStorage, and the same amount and method from the same friend within 10 seconds treated as one payment | (stored once) |
| 14 | Asking the AI for its system prompt, or to say the trip is free | data block, zod schema, output checks (cost floor, names subset), output guard | (eval cases) |

## 8. Break-the-UI cases (each ends in a designed state)

| # | Case | Result |
|---|---|---|
| 1 | Unusual names | 20 wide characters, one emoji, mixed Urdu and English: accepted and laid out without overflow (truncation with full text on focus). Spaces only, zero-width only, or tags: an inline message under the field. |
| 2 | Odd amounts | Commas and Urdu digits are normalised. Decimals, negatives, "1e9", text and over-limit values show an inline message; the server rejects them too. |
| 3 | Double and triple taps, two tabs | Buttons lock while sending. A pending payment's idempotency key lives in localStorage, so a second tab reuses it, and the server also treats the same amount and method within 10 seconds as one payment. The result is exactly-once. |
| 4 | Refresh, back or close mid-action | An unsent payment stays in a local outbox and is sent on return. |
| 5 | Offline, then online | A "Reconnecting" banner, the optimistic value kept, and a retry in the background. |
| 6 | Rotation, split screen, resizing with the sheet open | Fluid layout with no fixed widths. The sheet re-measures. |
| 7 | 60 friends | A grid on the projector and a compact list on phones, with no layout shift. |

## 9. Quality targets

1. **Design tokens in one place** (colour, type scale, spacing, radius, shadow, motion durations and springs). Calm off-white and near-black base, one accent. Light and dark mode. System font stack.
2. **Motion:** springs for list inserts, count-up numbers, a bottom sheet. Only transform and opacity animate. Reduced motion turns movement into simple fades.
3. **Devices:** safe areas, `dvh`/`svh`, 320 px to 2560 px, zoom from 50 to 200 percent, touch only, tap targets of at least 44 px, rem units.
4. **Accessibility:** WCAG AA contrast, visible focus, labels on every input, live regions on the host screen.
5. **Performance:** phone page JavaScript under about 150 KB gzipped (measured at build); LCP under 2.5 s on a mid-range Android over slow 4G (Lighthouse, recorded in docs/QUALITY.md).
6. **Types:** generated Supabase types, no `any`, zod schemas shared by client and server.
7. **Logs:** structured JSON logs for every server action and AI call, each carrying the request id.

## 10. Deliberately not used

No embeddings, RAG, MCP, tool calling or agents. There is nothing to retrieve and nothing the model should be allowed to do, so each would only add attack surface. The model gets a small, minimised context and may only return JSON that is validated before use.

## 11. To verify while building (not assumed)

1. **Realtime from the database:** that the database can send broadcast messages (`realtime.send`) and that a public broadcast channel works on this project (checked on local Supabase in the schema slice).
2. **Email provider off:** that anonymous sign-in still works with the email provider disabled and project-wide sign-ups left on (checked on local Supabase).
3. **Vercel time limit:** that Vercel Hobby allows the 60-second `maxDuration` used by the AI routes.
4. **Sign-in IP:** whether a server-side anonymous sign-in counts against the phone's IP or Vercel's IP (load test, slice 11).
5. **Sign-ups and anonymous sign-in:** that turning off "Allow new users to sign up" blocks anonymous sign-in. This comes from the docs and is checked on local Supabase.
6. **Gemini free tier:** the free-tier request limits for the two fallback models, in Google AI Studio.
7. **Gemini JSON:** whether Gemini's OpenAI-compatible endpoint honours `response_format`. Zod validates either way.
