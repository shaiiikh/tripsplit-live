# TripSplit Live

[![CI](https://github.com/shaiiikh/tripsplit-live/actions/workflows/ci.yml/badge.svg)](https://github.com/shaiiikh/tripsplit-live/actions/workflows/ci.yml)

A group trip budget for a room full of people. Friends join from their phones with a 4-digit code, see their share and mark what they paid, while the projector updates live. Two guarded AI features help plan the trip, and an Engineer view shows every AI call and every blocked attack.

Built live for a vibe coding workshop at SZABIST University, Karachi, on 5 December 2026.

- Live: https://tripsplit-live.vercel.app/j (friends) and https://tripsplit-live.vercel.app/host (host, PIN)
- Build time: v1.0.0 was built in one day, 8 h 26 min from the first prompt (1:28 PM PKT, Tuesday 1 December 2026) to the v1.0.0 tag (9:54 PM), from git timestamps. Environment setup (Node, GitHub, Supabase, Vercel) happened before 1:28 PM, and short breaks are included. The mobile-app redesign (PR #18) was built the same evening, after the tag.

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

## How I vibe coded this

The whole app was built in one day with Claude Code, following the loop taught in the workshop:

1. **Brief:** one written brief, [PROMPT.md](PROMPT.md), kept exactly as written.
2. **Build:** one vertical slice per pull request, each with tests, a fresh review by a separate agent ([docs/REVIEWS.md](docs/REVIEWS.md)) and my approval.
3. **Refine:** every change I asked for is logged verbatim in [docs/PROMPTS.md](docs/PROMPTS.md).
4. **Verify:** every check is real output, and every failure is written down in [docs/BUILD_LOG.md](docs/BUILD_LOG.md).

Start with [docs/SPEC.md](docs/SPEC.md), [docs/PLAN.md](docs/PLAN.md) and [docs/DECISIONS.md](docs/DECISIONS.md).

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
