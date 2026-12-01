# TripSplit Live

[![CI](https://github.com/shaiiikh/tripsplit-live/actions/workflows/ci.yml/badge.svg)](https://github.com/shaiiikh/tripsplit-live/actions/workflows/ci.yml)

A group trip budget for a room full of people. Friends join from their phones with a 4-digit code, see their share and mark what they paid, while the projector updates live. Two guarded AI features help plan the trip, and an Engineer view shows every AI call and every blocked attack.

Built live for a vibe coding workshop at SZABIST University, Karachi, on 5 December 2026. This README grows with the build. Start with the brief in [PROMPT.md](PROMPT.md), then [docs/SPEC.md](docs/SPEC.md) and [docs/PLAN.md](docs/PLAN.md).

## Repo layout

One Next.js app, organised by feature (a modular monolith, see [docs/DECISIONS.md](docs/DECISIONS.md)).

| Folder | What lives there |
|---|---|
| `app/` | Routes only, kept thin: host screen, phone screen, API route handlers |
| `features/` | One folder per feature (room, friends, payments, ai-plan, nudge, engineer-view), each with its components, server actions and zod schemas |
| `components/ui/` | Shared UI components and design tokens |
| `lib/` | Shared code with no UI: `ai/`, `supabase/`, `money/`, `log/` |
| `prompts/` | Versioned prompts, each with a header explaining its design |
| `evals/` | Golden and attack cases for `npm run eval` |
| `supabase/migrations/` | Tables and Row Level Security policies |
| `scripts/` | Seed, load test and cleanup |
| `tests/unit/`, `tests/e2e/` | Vitest unit tests and Playwright device tests |
| `docs/` | Spec, plan, decisions, reviews, prompt log and build log |

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Licence

MIT, see [LICENSE](LICENSE).
