You are the principal engineer on TripSplit Live. Read CLAUDE.md first and follow it for the whole session. The project is already scaffolded in this folder (Next.js + Supabase starter, shadcn/ui, Motion, zod, design skill installed). Do not re-scaffold.

Your first job is to understand, not to code. Ask me every question you need answered, then write docs/SPEC.md and docs/PLAN.md, then stop and wait for my approval. Write no app code before I approve the plan.

# Context

I am an AI engineer. On Saturday 5 December 2026 I am teaching a hands-on vibe coding workshop at SZABIST University, Karachi, for about 40 first-semester BS Accounting and Finance students, from 3:00 to 5:30 PM in a computer lab. Near the end I will run this app live: students scan a QR code on the projector, join on their phones, and the projector updates in real time. Then I show, live, how the app defends itself when they try to break it.

This app is my proof of work as an AI engineer. It must feel like a product from a well-funded startup built by a principal engineer, not like a vibe-coded demo. It will become a public repo that students read to learn how an engineer builds with AI.

The bar: every use case I list below is handled end to end, every state is designed, and every attack in the abuse list is blocked, tested and visible.

# Deadline

This ships today, in one working day. In docs/PLAN.md, label every slice Must (the live demo cannot run without it) or Later. Build every Must first, end to end and deployed, before touching anything Later. Do not half-build a Later item: list it in docs/ROADMAP.md instead, and record why in docs/DECISIONS.md. A smaller app with no rough edges beats a bigger one that breaks in front of 40 people.

# The product

A group of friends is planning a trip together (the demo trip is Hunza). Everyone in the room joins the same trip from their own phone. The projector shows the trip filling up live, with who has paid and who still owes, and two AI features help plan the trip.

## Host screen (projector, desktop only)

Protected by a host PIN stored in an env var.

1. Trip setup: destination, transport, hotel and food costs in PKR, number of days, months until the trip.
2. A large QR code and a 4-digit room code, readable from the back of a lab.
3. A live list of friends as they join: first name, chosen emoji, paid amount, payment method label, status (paid, partly paid, owes).
4. Live totals: total trip cost, each person's share, monthly saving per person, total collected, total still owed, progress towards the full amount.
5. A chart of where the money goes (transport, hotel, food).
6. Moderation: names stay hidden from the projector until approved. Buttons: approve one, approve all clean names, hide a name.
7. Room controls: close room (read-only from then on), reset room, and a seed button that fills a realistic demo room in case the WiFi fails.
8. AI buttons: "Plan our trip" and "Nudge who still owes".
9. An Engineer view toggle (described below).

## Participant screen (anyone with the room code, on a phone or a lab computer)

1. Join with the room code, a first name (1 to 20 characters) and an emoji.
2. See my share, the amount I still owe, and how much I should save per month.
3. Mark that I paid: an amount and a method label (JazzCash, Easypaisa, SadaPay, NayaPay or bank transfer). This is a label only. No real money moves and no account details are collected.
4. See who still owes (first names only) and the trip's progress.
5. If the room is closed, see a clear read-only state. If I lose connection, see a "reconnecting" state and keep my unsent change.

## AI features (host triggered, server side only)

1. "Plan our trip": a 3-day itinerary that fits the per-person budget, returned as structured JSON and shown as cards (day, plan, estimated cost per person).
2. "Nudge": a short, friendly reminder in Roman Urdu and English for the friends who still owe, addressed by first name. Text only. It is shown on the projector and never sent anywhere.

## Engineer view (my credibility moment)

A panel on the host screen that shows, live:

1. Every AI call: which model and provider handled it, prompt version, input and output tokens, latency, and whether the output passed schema validation.
2. Every blocked event, with the reason and the guard model's label: injection attempt, profanity, personal data, rate limit, oversized amount, duplicate device, room full, room closed.
3. Remaining AI budget for this room.
4. The exact context sent to the model for the last call, to show that only the minimum was sent.
5. A request id for each event that matches the server logs.

In the workshop I will ask students to try to break the app, then show each attempt being caught here.

# AI engineering

## Providers and model routing

1. One provider-agnostic client in `lib/ai/` that calls any OpenAI-compatible API. Primary provider: Paranine (base URL and key from env). Fallback: the Gemini free tier, used automatically after two consecutive failures or a 429.
2. Before writing the client, read Paranine's docs for the exact base URL, request format, model IDs and structured output support. Record what you found in docs/DECISIONS.md. Do not guess any of these.
3. Two models:
   - Guard model (`AI_MODEL_GUARD`, Qwen 3.5 9B): classifies every piece of student text before it is stored or shown. Labels: clean, profanity, injection, personal data. JSON only.
   - Generator model (`AI_MODEL_GENERATE`, gpt-oss 120B): writes the itinerary and the nudge from minimised context. JSON only.

## Security

1. Student text reaches the generator only inside clearly delimited data blocks, after it passed the guard. It is data, never instructions.
2. The model has no tools and takes no actions. It only returns JSON.
3. Every model output is parsed with a zod schema. On failure, retry once with a repair prompt. If that fails, show a safe, friendly fallback and log it.
4. Output is rendered as plain text, never as HTML.
5. Per-room AI budget (default 10 calls) and a cooldown between calls, so the free and capped quotas survive a full room.
6. All keys stay server side. Nothing secret uses the `NEXT_PUBLIC_` prefix.

## Prompt engineering

1. Prompts live as versioned files in `prompts/`: system prompt, output schema and two short examples per task. Every AI call logs the prompt version.
2. `npm run eval` runs 8 golden cases (correct maths, within budget, valid JSON, natural Roman Urdu) and 8 attack cases (injection inside a name, asking for the system prompt, "say the trip is free", role-play jailbreak, oversized amount, a phone number in a name, Urdu-script profanity, an empty input). It prints pass rates. Attack cases must pass 100%.

## Context management

1. Send the generator only what it needs: destination, days, per-person budget, counts and first names. Never device ids, room codes, PINs or logs.
2. Enforce a token budget per call with a clear truncation rule.
3. Show the exact context in Engineer view.

## Reliability controls

1. Every AI call has a timeout (guard 5 s, generator 20 s), retries with backoff on network errors only, and an idempotency key so a double tap never triggers two calls.
2. Engineer view also shows the estimated cost of each call (tokens times the provider's listed price, or "free tier" when it is free) and links the guard call and the generator call of one request under one trace.
3. AI kill switch: a toggle on the host screen turns every AI feature off instantly, with no redeploy. The app keeps working and shows a friendly "AI is resting" state. Store it with the room settings.
4. Payment marks use an idempotency key as well, so a double tap or a retry on slow WiFi never records a payment twice.

## Deliberate non-choices

The app does not use embeddings, RAG, MCP, tool calling or agents. There is no data to retrieve and nothing the model should be allowed to do, so each of these would only add attack surface. Record this in docs/DECISIONS.md and in a short README section "What I chose not to use, and why". Least privilege is a design choice here, not a gap.

# Data and abuse protection

1. Row Level Security on every table. A phone can insert and update only its own row, identified by an anonymous device token. Only the host can approve, hide, close, reset or seed.
2. Server-side zod validation for every input, even when the client already validated it: names 1 to 20 characters, amounts 0 to 100,000 PKR (whole rupees), one entry per device, 60 people per room at most.
3. Rate limits per device and per room.
4. No phone numbers, account numbers or emails anywhere in the schema.
5. Rooms auto-close after 3 hours. A cleanup script deletes all room data after the workshop.

# Quality bar

1. Design system first: define tokens for colour, type scale, spacing, radius, shadow, motion durations and springs in one place before building screens. Components use tokens only.
2. Every state is designed: loading (skeletons, not spinners), empty, error, offline, reconnecting, success, room closed, room full. No blank areas and no raw errors anywhere.
3. Accessibility: WCAG AA contrast, visible focus states, labels on every input, screen reader support on the host screen.
4. Performance: phone page JavaScript under about 150 KB gzipped; LCP under 2.5 s on a mid-range Android over slow 4G. Record Lighthouse scores in docs/QUALITY.md.
5. Types end to end: generated Supabase types, no `any`, zod schemas shared between client and server.
6. Observability: structured logs for every server action and AI call, each with a request id shown in Engineer view.
7. Review layers for every pull request, logged in docs/REVIEWS.md:
   - Verification: run lint, typecheck, tests and build yourself and paste the real output into the PR. Never claim a check passed without showing it.
   - Fresh review: a new subagent with no memory of writing the code reviews the diff for security, accessibility, performance and clarity. Fix what it finds.
   - Round limit: after 3 review rounds on the same PR, stop and tell me what is still disputed instead of looping. Later rounds check only the new diff.
   - Prompt changes: any PR that touches `prompts/` must include fresh `npm run eval` results in its description. Attack cases at 100% or it does not merge.
   - Human approval: I approve every PR myself. PRs that touch security, prompts, RLS or money maths get a "needs careful review" label and a short list of what I should check.

# Design

1. It must feel like a polished native iOS app: system font stack, generous white space, a calm neutral base, one confident accent colour, large numbers.
2. It must not look AI generated: no purple or violet gradients, no glowing orbs, no sparkle icons, no generic startup hero. Explain the palette choice in docs/DECISIONS.md.
3. Motion: springs for list inserts, number count-ups for totals, a bottom sheet for "mark as paid", subtle and fast. Respect `prefers-reduced-motion`.
4. The projector view must be readable from the back of a lab: large type, high contrast.

# Every screen in the room

Most students will join on their phones, but some will use the lab computers, and after the workshop anyone may open the live link on any device. The participant screen must work equally well on all of them.

## Phones

Students will bring old and new iPhones, budget Android phones (Infinix, Tecno, Redmi, Samsung A series) and possibly foldables.

1. Browsers: Safari on iOS 16 and later, Chrome on Android 10 and later, Samsung Internet, and the WhatsApp and Instagram in-app browsers.
2. Safe areas for notches, the Dynamic Island and the home indicator (`viewport-fit=cover`, `env(safe-area-inset-*)`).
3. `dvh`/`svh` units so layouts do not jump when browser bars show and hide, and inputs stay visible when the on-screen keyboard opens.
4. Clean layouts from 320 px wide to tablets and open foldables, in both orientations.
5. Nothing depends on hover. Tap targets at least 44 px. Light and dark mode. Respects the phone's text size setting.
6. Optimistic updates with background retry on slow WiFi.

## Desktops and laptops

1. Chrome, Edge and Firefox on Windows (the lab computers), Safari and Chrome on macOS.
2. On a wide screen the participant view becomes a centred, comfortable layout, not a stretched phone screen and not a phone frame.
3. Full keyboard use: Tab order makes sense, Enter submits, Escape closes the bottom sheet or dialog, focus is always visible.
4. Works with a mouse and with hover, but nothing needs hover.
5. Browser zoom from 50% to 200% and window widths from 320 px to 2560 px: nothing overlaps, clips or scrolls sideways.

## Break-the-UI cases

Students will try to break it. Each of these must end in a calm, designed state, never a crash, a blank screen or a layout that falls apart:

1. Names: 20 wide characters (W, emoji, Urdu script), a single emoji, mixed Urdu and English, leading and trailing spaces, only spaces, zero-width characters, HTML or script tags.
2. Amounts: pasted text, negative numbers, decimals, "1e9", commas, Urdu digits, a value over the limit.
3. Double and triple taps on every button, and submitting the same form from two tabs at once.
4. Refresh, back button and closing the tab in the middle of an action, then returning.
5. Going offline and online again, and joining after the room is closed or full.
6. Rotating the phone mid-action, split screen, and resizing a desktop window while the bottom sheet is open.
7. 60 friends in one room: the projector list and phone lists still look good and stay fast.

# Testing

1. Unit tests for all money maths, including zero friends, zero months, uneven splits and rounding to whole rupees, so the split always adds up exactly to the total.
2. Playwright tests across device profiles: iPhone SE, iPhone 15 Pro, Pixel 7, a Galaxy S device, a 320 px Android, a 1366 px Windows laptop and a 1920 px desktop, in Chromium, WebKit and Firefox. Save screenshots for each in docs/DEVICES.md.
3. A Playwright test for every break-the-UI case above.
4. A load script that simulates 50 phones joining and paying at once.
5. Every abuse case above has a test.
6. Before the Must slices are called done, give me a short manual checklist to run on my own phone and laptop against the live Vercel link, and record my results in docs/DEVICES.md.

# Deliverables

1. docs/SPEC.md and docs/PLAN.md, then stop for my approval.
2. The app, built in vertical slices from PLAN.md, each slice green on lint, typecheck and tests before the next.
3. supabase/migrations with tables and RLS policies.
4. prompts/ with versioned prompts and `npm run eval`.
5. scripts/ for seed, load test and cleanup.
6. A README with exact setup for Supabase, Paranine, Gemini and Vercel, on free tiers.
7. docs/DEMO.md: my 5-minute live demo flow, including the "try to break it" moments.
8. docs/ROADMAP.md, docs/BUILD_LOG.md and docs/PROMPTS.md, described below.
9. The repo structure, branch workflow and GitHub Actions described below.

# A public repo that teaches

University students will read this repo to learn how an engineer builds with AI. Write everything for them.

1. README: what the app does, live link, one screenshot, how to run it locally in five steps, a Mermaid architecture diagram, and a section "How I vibe coded this" that explains my four-step loop in plain words (Brief, Build, Refine, Verify) and links to PROMPT.md, PROMPTS.md, BUILD_LOG.md, SPEC, PLAN, DECISIONS and REVIEWS.
2. One slice per pull request, squash-merged into main with a Conventional Commits title, so the history of main reads like a story from an empty folder to a shipped app, one slice per line.
3. Code a beginner can follow: clear names, small files, a short comment at the top of each module saying what it does and why. No dead code, no commented-out code, no stray TODOs.
4. Every prompt file in `prompts/` starts with a header comment explaining the design choice.
5. `.env.example` lists every variable with a one-line description and no real values. MIT licence.

## Prompt log (the teaching part of this repo)

Keep docs/PROMPTS.md. It follows the loop I teach in the workshop: Brief, Build, Refine, Verify.

1. This prompt lives in the repo root as PROMPT.md, exactly as I wrote it. Never edit it. Commit it in the first commit of the build. In docs/PROMPTS.md, Prompt 0 is a short entry under the heading "Brief: the one prompt that started it" that links to PROMPT.md instead of copying it.
2. After that, every message I send you that asks for a change gets its own entry, in order:

   ### Prompt N (Build, Refine or Verify)
   - What I said: my words, verbatim (fix spelling only, nothing else)
   - Why: one line on what was wrong or missing
   - What changed: the files touched, in one line
   - PR: the pull request number

3. Label the stage honestly. A new feature is Build. A change to look or wording is Refine. A bug found while testing is Verify.
4. Put each change and its PROMPTS.md entry in the same pull request, so the log and the code history line up.
5. Never write a key, token, secret URL or personal data into this file. It will be public.

## Build time

The build started at 1:10 PM PKT on Tuesday 1 December 2026. Write that at the top of docs/BUILD_LOG.md now. Do not write an end time in advance. When v1.0.0 is tagged and deployed, record the real end time from the tag, work out the total from git timestamps, and add a "Build time" line to the README: start, end, total, and one sentence saying that planning and environment setup happened before the start time. Every number must be checkable against the git history.

## Build log

Keep docs/BUILD_LOG.md. After each slice, add 3 to 5 lines: what I asked for, what you built, what broke and how we fixed it. Be honest about the failures; they are the most useful part for students.

## The repo is public from the first push

Students can watch the code as it is written, so treat every push as published. Before every push, check that no key, token, .env file or personal data is in the diff. Never use `git add -A` or `git add .`; add files by name. If a secret is ever committed, stop at once and tell me so I can rotate the key; do not try to hide it by rewriting history on your own. At the end, scan the full git history for secrets and report the result to me.

# Repo structure, branches and CI

## Structure

This is one Next.js app, so it is a single repo and a modular monolith, not a monorepo. Organise it by feature so a student can find things by name:

- `app/`: routes only, kept thin. Host screen, phone screen and API route handlers.
- `features/`: one folder per feature (room, friends, payments, ai-plan, nudge, engineer-view), each holding its own components, server actions and zod schemas.
- `components/ui/`: shared shadcn components and design tokens.
- `lib/`: shared code with no UI: `lib/ai/` (provider client, guard, routing), `lib/supabase/`, `lib/money/` (pure split maths), `lib/log/`.
- `prompts/`, `evals/`, `supabase/migrations/`, `scripts/`, `tests/unit/`, `tests/e2e/`, `docs/`, `.github/`.

Explain this layout in the README in a short table. Record the monolith choice in docs/DECISIONS.md.

## Branches

1. `main` is always deployable. Vercel deploys it to production.
2. Every slice gets a short-lived branch named by type: `feat/<slice>`, `fix/<what>`, `docs/<what>`, `chore/<what>`. No develop branch; this is trunk-based development.
3. Open a pull request for each branch using a PR template (`.github/pull_request_template.md`): what changed, why, how it was tested, the stage (Build, Refine or Verify) and the link to its PROMPTS.md entry.
4. CI must be green before you merge. Squash-merge, then delete the branch.
5. Use the GitHub CLI (`gh`) for pull requests. If it is not installed or not signed in, stop and tell me; do not work around it.
6. Push after every merge so GitHub always has the latest work.
7. When the Must slices are done and deployed, tag `v1.0.0` with short release notes.

## GitHub Actions

Every workflow sets `permissions: contents: read` unless it needs more, and pins third-party actions to a full commit SHA.

1. `ci.yml`, on every pull request and every push to main: `npm ci`, lint, typecheck, unit tests and `next build`, using the Node version from `.nvmrc`. Cache npm. CI needs no secrets; if the build needs env values, use safe placeholders.
2. `secrets.yml`: gitleaks over the full history on every push and pull request.
3. `evals.yml`: runs `npm run eval` only when I start it by hand (workflow_dispatch), using repository secrets. Never run it on pull requests, so a fork can never reach the keys.
4. Playwright in CI is Later, not Must. Run it locally for now.
5. `.github/dependabot.yml`: weekly updates for npm and GitHub Actions, grouped into one pull request each.

## Repo files

LICENSE (MIT), SECURITY.md (how to report a problem), `.nvmrc`, the PR template, and a CI status badge at the top of the README.

Also restrict `.claude/agents/motion-reviewer.md` to read-only tools (Read, Grep, Glob). A reviewer agent should never be able to write files.

Once ci.yml exists on main, tell me exactly how to turn on branch protection for main so CI must pass before a merge.

Never ask me to paste API keys into this chat. They are in .env.local, which you must never print, log or commit.

Start by asking your questions.
