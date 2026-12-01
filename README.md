# TripSplit Live

[![CI](https://github.com/shaiiikh/tripsplit-live/actions/workflows/ci.yml/badge.svg)](https://github.com/shaiiikh/tripsplit-live/actions/workflows/ci.yml)

A group trip budget for a room full of people. Friends join from their phones with a 4-digit code, see their share and mark what they paid, while the projector updates live. Two guarded AI features help plan the trip, and an Engineer view shows every AI call and every blocked attack.

Built live for a vibe coding workshop at SZABIST University, Karachi, on 5 December 2026.

- Live: https://tripsplit-live.vercel.app/j (friends) and https://tripsplit-live.vercel.app/host (host, PIN)

## For students: how I vibe coded this

I built this app by talking to an AI coding assistant (Claude Code), using the same four-step loop from my SZABIST workshop slides: **Brief, Build, Refine, Verify**.
You can follow every step yourself, because everything I typed and everything that went wrong is saved in this repo.

**Reading path, in this order:**

1. [PROMPT.md](PROMPT.md): the **Brief**. The one detailed prompt that started everything. Compare it with a one-line prompt like "make a trip app" and notice how much more the AI knows.
2. [docs/PROMPTS.md](docs/PROMPTS.md): every message I sent after that, in order, each labelled Build, Refine or Verify. Read it to see how the app changed step by step.
3. [docs/BUILD_LOG.md](docs/BUILD_LOG.md): what broke and how it was fixed, including my own mistakes.
4. [docs/DECISIONS.md](docs/DECISIONS.md): why I chose one option over another.
5. The [pull requests tab](https://github.com/shaiiikh/tripsplit-live/pulls?q=is%3Apr): every change was checked by automatic tests and approved by me before it went live. Changes to security and AI also got a separate review ([docs/REVIEWS.md](docs/REVIEWS.md)).

**One real example of each step:**

| Step | Example | What happened |
|---|---|---|
| Brief | [Prompt 20](docs/PROMPTS.md#prompt-20-brief) | A new brief halfway through: turn the projector screen and the phone screen into one mobile app |
| Build | [Prompt 22](docs/PROMPTS.md#prompt-22-build) | "Show me the frontend first": the new screens, real payment logos and the correct brand names |
| Refine | [Prompt 10](docs/PROMPTS.md#prompt-10-refine) | The first design looked like a generic dark dashboard, so I asked for an Apple-style redesign |
| Verify | [Prompt 16](docs/PROMPTS.md#prompt-16-verify) | I tested the host screen on my laptop and found 7 problems, such as a sideways scrollbar and amounts breaking onto two lines |

**Three takeaways:**

1. Write a detailed brief: the AI can only build what you describe.
2. Refine in small steps: one change at a time, checked before the next.
3. Always check the result yourself: test it on a real phone and a real laptop, not only in the AI's summary.

**Build time (from git):** v1.0.0 was built in one day, 8 h 26 min from the first prompt (1:28 PM PKT, Tuesday 1 December 2026) to the v1.0.0 tag (9:54 PM). The mobile-app redesign (PR #18) followed the same evening, from 10:04 PM to 11:11 PM. Environment setup (Node, GitHub, Supabase, Vercel) happened before 1:28 PM, and short breaks are included.

## What it does

| # | Screen | What you can do |
|---|---|---|
| 1 | Phone (`/j`) | Join with a first name and an emoji; see your share, what you still owe and what to save each month; mark a payment with a method label (no real money moves); see who still owes and the trip plan |
| 2 | Host (`/host`) | The same mobile app: plan a trip, share the code, QR or link, approve names, watch the trip fill up, ask the AI to plan the trip or remind everyone who owes, open Engineer view, switch AI off, close or reset the room, seed a demo room |

## Run it locally in five steps

1. Install Node 26 and Docker, then:
   ```
   npm ci
   ```
2. Start a local Supabase and apply the migrations:
   ```
   npx supabase@3.4.0 start
   ```
3. Copy `.env.example` to `.env.local` and fill in the AI keys and a `HOST_PIN`. For local work, put the local Supabase URL and keys (from `npx supabase@3.4.0 status`) in `.env.development.local`.
4. Optional, a demo room with 18 friends:
   ```
   npm run seed
   ```
5. Start the app and open http://localhost:3000/host:
   ```
   npm run dev
   ```

## Setup on free tiers

| # | Service | What to do |
|---|---|---|
| 1 | Supabase (free) | Create a project (Mumbai region). Authentication: enable anonymous sign-ins, set the anonymous rate limit to 300 per hour, keep "Allow new users to sign up" on, turn the email provider off. Connect the GitHub integration so migrations in `supabase/migrations` deploy on merge to `main`. |
| 2 | Paranine (prepaid credit) | Create a key with a credit cap (Rs 500 is plenty) and a rate limit of 120 per minute. Base URL `https://sovereign.paranine.com/v1`; models `paranine/qwen3.5-9b` (guard) and `paranine/gpt-oss-120b(high)` (generator). |
| 3 | Gemini (free tier, fallback) | Create a key in Google AI Studio; models `gemini-3.5-flash-lite` (guard) and `gemini-3.5-flash` (generator). |
| 4 | Vercel (Hobby) | Import the repo, set every variable from `.env.example` for Production and Preview, function region Mumbai. |

## Architecture

```mermaid
flowchart LR
  Phone["Phone /j"] -- "server actions (zod, limits)" --> Next["Next.js on Vercel"]
  Phone -- "poll state every 3 s (ETag, 304)" --> Next
  Host["Projector /host"] -- "host session (PIN)" --> Next
  Next -- "service role after checks" --> DB[("Supabase Postgres, RLS on every table")]
  DB -- "payload-free ping" --> RT["Supabase Realtime"] --> Host
  Next -- "lib/ai: guard and generator" --> Paranine["Paranine (Qwen guard, gpt-oss generator)"]
  Next -. "fallback" .-> Gemini["Gemini free tier"]
```

## Repo layout

One Next.js app, organised by feature (a modular monolith, see [docs/DECISIONS.md](docs/DECISIONS.md)).

| Folder | What lives there |
|---|---|
| `app/` | Routes only, kept thin: `/host`, `/j`, `/j/<code>`, API route handlers |
| `features/` | `room` (projector), `friends` (phone), `host`, `engineer-view`, `ai-plan`, `nudge` |
| `components/ui/` | Shared iOS-style components built only from design tokens |
| `lib/` | `ai/` (client, guard, generator), `guard/` (local rules), `supabase/`, `money/`, `log/`, `design/` |
| `prompts/` | Versioned prompts, each with a header explaining its design |
| `evals/` | Golden and attack cases for `npm run eval` |
| `supabase/migrations/` | Tables, Row Level Security, room rules |
| `scripts/` | Seed and cleanup |
| `tests/unit/`, `tests/db/` | Unit tests and database security tests (local Supabase) |
| `docs/` | Spec, plan, decisions, reviews, devices, demo, prompt log and build log |

## What I chose not to use, and why

No embeddings, no RAG, no MCP, no tool calling and no agents. There is nothing to retrieve and nothing the model should be allowed to do: it gets a small, minimised context and may only return JSON that is validated before use. Each of those would only add attack surface. Least privilege is a design choice here, not a gap.

## Checks

```
npm run lint
```
```
npm run typecheck
```
```
npm test
```
```
npm run test:db
```
```
npm run eval
```

## After the workshop

1. Close the room on the projector.
2. Delete every room, payment, log and anonymous user (without the flag it only counts):
   ```
   node --env-file=.env.local --conditions=react-server --import tsx scripts/cleanup.ts --yes-delete-everything
   ```
3. Rotate the secret keys: Paranine, Gemini and the Supabase service role (then update Vercel).

## Licence

MIT, see [LICENSE](LICENSE).
