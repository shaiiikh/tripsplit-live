# Roadmap (Later)

Work that is deliberately not in v1.0.0. Each item says why it waits. Cuts made during the build are added here with a matching line in [DECISIONS.md](DECISIONS.md).

| # | Item | Why it waits |
|---|---|---|
| 1 | CAPTCHA on anonymous sign-ins (Supabase supports Turnstile and hCaptcha) | The 300-per-hour limit is enough for one workshop; a CAPTCHA would slow 40 people joining at once. |
| 2 | Playwright in CI | Runs locally for now; CI time and browser installs are not worth it before the workshop. |
| 3 | Firefox engine in the automated device matrix | Chromium and WebKit cover the phones in the room. Firefox on the lab PCs is checked by hand in the DEVICES.md checklist for v1.0.0. |
| 4 | Break-the-UI e2e tests for rotation, split screen, 50 to 200 percent zoom and window resizing | These are covered by fluid-layout rules and a manual check; automating them takes longer than the build day allows. |
| 5 | Undo or edit a payment | Payments are append-only in v1 to keep idempotency and the audit trail simple. |
| 6 | A host dashboard listing past rooms | One room per session is all the workshop needs. |
| 7 | Push or WhatsApp nudges | The nudge is deliberately text only, and sending messages would need personal data. |
| 8 | Upgrade Tailwind 4, TypeScript 7, ESLint 10 and lucide 1.x, then remove the major-version ignore in `.github/dependabot.yml` (after 6 December) | Each has breaking changes; not worth the risk before the live workshop. |
| 9 | Opt in to iOS Dynamic Type (`font: -apple-system-body`) and re-check every screen at the largest text sizes | rem sizes already follow Safari's text-size setting; the system setting needs testing on real iPhones. |
| 10 | Lighthouse scores in docs/QUALITY.md | Cut at the 5:00 PM status (Prompt 13) to hold the go-live; the phone bundle-size check stays. |
| 11 | Load test against production | Cut at the 5:00 PM status; the load script runs against local Supabase. |
| 12 | Engineer view: estimated cost per call and grouping guard and generator calls by trace | Cut at the 5:00 PM status; calls, blocked events, budget and the exact context stay. |
| 13 | The full Playwright device matrix (7 profiles, Chromium and WebKit) | Cut at the 5:00 PM status to the minimal set (iPhone SE and a 1366 px laptop). |
| 14 | Automated Playwright device and break-the-UI tests | Dropped for the build (Prompt 14): the owner's global hook blocks Playwright. The manual DEVICES.md checklist covers the same cases. |
| 15 | Load test: 50 simulated phones joining and paying at once | Not in the owner's slice order for the build day (Prompt 14); 40 phones are covered by the real class plus the database race tests. |
