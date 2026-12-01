# TripSplit Live: project rules for Claude Code

A live classroom demo for a vibe coding workshop at SZABIST University, Karachi, on Saturday 5 December 2026.
Students scan a QR code, join a shared trip on their phones, and the projector updates in real time.
The app also shows how an AI engineer builds AI features safely: guarded prompts, injection defence,
rate limits, evals and an "Engineer view" that makes all of it visible.

## Stack (all free tiers, no credit card)

- Next.js (App Router) + TypeScript (strict)
- Tailwind CSS + shadcn/ui
- Motion (`motion/react`) for animation
- Supabase: Postgres, Realtime, Row Level Security
- AI provider: an OpenAI-compatible API (Paranine), set by env vars `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL_GENERATE`, `AI_MODEL_GUARD`. Gemini free tier is the fallback provider. Server side only.
- Vercel Hobby for hosting
- zod for every input and every model output

## How to work in this repo

1. Plan before code. For any change bigger than one file, write the plan first and wait for approval.
2. Build in vertical slices: one feature working end to end before the next one starts.
3. After each slice run `npm run lint`, `npm run typecheck` and `npm test`. Do not move on with a red check.
4. Commit after each green slice with a clear message.
5. Keep `docs/DECISIONS.md` updated: one line per decision and why.
6. Never invent library APIs. If unsure, read the installed package's docs or types first.

## Hard rules: security

- The Gemini API key and the Supabase service role key live only in server code and env vars. Never in a client component, never in `NEXT_PUBLIC_*`.
- Every table has Row Level Security turned on. No table is readable or writable without a policy.
- Every value from a phone is validated with zod on the server, even if the client already validated it.
- Model output is untrusted. Parse it with a zod schema, reject anything that does not match, and render it as plain text. Never `dangerouslySetInnerHTML`.
- User text (names, notes) is data, not instructions. It goes to the model only inside a delimited data block, after the injection check.
- No personal data: no phone numbers, no account numbers, no emails. Payment method is a label only. No real money moves.
- All AI calls go through one server module (`lib/ai/`), which enforces the per-room budget and logs every call.

## Hard rules: design

- Feel like a native iOS app: system font stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, sans-serif`), generous white space, one accent colour, large numbers.
- Motion uses springs, not linear fades. Respect `prefers-reduced-motion`.
- Bottom sheets instead of modals on phones. Tap targets at least 44px.
- No gradients for the sake of it, no emoji confetti, no stock "AI startup" purple.
- Banned look: purple or violet gradients, glowing "AI" orbs, glassmorphism everywhere, generic hero sections with sparkles. Pick a calm neutral base (off-white and near-black) and one confident accent, and justify the palette in docs/DECISIONS.md.
- Every screen must work on a 320px wide phone and on a 1920x1080 projector.

## Hard rules: every phone in the room

Students will bring a mix of phones: iPhones old and new, budget Android phones (Infinix, Tecno, Redmi, Samsung A series), and possibly foldables. Assume all of them.

- Browsers: Safari on iOS 16 and later, Chrome on Android 10 and later, Samsung Internet, and the in-app browsers of WhatsApp and Instagram (links get shared there).
- Use `viewport-fit=cover` and `env(safe-area-inset-*)` so nothing hides behind the notch, the Dynamic Island or the home indicator.
- Use `dvh`/`svh` units, not `100vh`, so the layout does not jump when mobile browser bars show and hide.
- Layout must reflow cleanly from 320px to tablet and foldable widths, including when a foldable opens or the phone rotates. No fixed pixel widths for containers.
- Nothing depends on hover. Everything works with touch alone.
- Respect the phone's text size setting (rem units) and support both light and dark mode.
- Low-end phones: keep the phone page JavaScript under about 150 KB gzipped, animate only transform and opacity, and turn off non-essential animation when `prefers-reduced-motion` is set.
- Slow WiFi: show an optimistic update immediately, retry in the background, and show a clear "reconnecting" state instead of freezing.
- Test with Playwright device profiles (iPhone SE, iPhone 15 Pro, Pixel 7, Galaxy S series, a small 320px Android) and add these to `npm test`.

## Definition of done for the demo

- 40 phones can join one room on lab WiFi without errors.
- The projector shows joins, payments and totals within one second.
- Every abuse case in `docs/SPEC.md` is blocked and appears in Engineer view.
- `npm run eval` passes all golden and injection cases.
- Deployed on Vercel, with a backup screen recording of the full flow.
