# Prompt log

Every message that asked for a change, in order, following the workshop loop: **Brief, Build, Refine, Verify**.

- **Brief**: what to build and why.
- **Build**: a new feature.
- **Refine**: a change to look, wording or a value.
- **Verify**: a bug found while testing.

## Brief: the one prompt that started it

The whole build started from one written brief: [PROMPT.md](../PROMPT.md). It is kept exactly as written and never edited. Claude read it, asked twelve questions, and wrote [SPEC.md](SPEC.md) and [PLAN.md](PLAN.md) from the answers before writing any code.

### Prompt 1 (Brief: answers to Claude's questions)

Claude's twelve questions, one line each:

1. Device identity: use Supabase anonymous sign-in so RLS checks `auth.uid()`, given that the whole lab shares one public IP and the default limit is 30 anonymous sign-ins per hour per IP?
2. AI budget: should the 10-call room budget count only the host's generator calls, with guard calls limited per device instead?
3. Guard off, timed out or rate limited: do local checks still run, with the name waiting for manual approval?
4. Split: do only approved names count in the split?
5. Costs: are transport, hotel and food group totals, divided by the number of friends?
6. Paranine: is the key funded, can the rate limit go up, and may Claude probe the models and JSON support?
7. Gemini fallback: may Claude list the models the key can call and propose two?
8. Supabase: does the project exist, and who applies migrations to production?
9. Vercel: is the repo connected, and what is the production URL?
10. Host PIN: set by the host in `.env.local` and Vercel, never in chat?
11. Pull requests: approval given in chat as "approved #N", then Claude squash-merges?
12. Pace: when must the Must slices be live, and how fast are approvals?

- What I said:

  > Log this reply in docs/PROMPTS.md as Prompt 1, stage "Brief (answers to your questions)". Record your 12 questions in one line each, then my answers. From now on, log every message I send that asks for a change, as PROMPT.md describes.
  >
  > Defaults on 1, 2, 3, 4, 5, 7, 10 and 11. Changes and answers:
  >
  > Start time: the build actually started at 1:30 PM PKT, when I sent you PROMPT.md. Change BUILD_LOG.md to 1:30. Every time must match reality.
  >
  > 6. Paranine: funded, this key is capped at Rs 500 of credit, rate limit raised to 120 per minute. Yes, run GET /v1/models and one tiny JSON test per model. Never print the key. If response_format is not honoured, use strict prompting plus zod validation and record it in DECISIONS.md. If Paranine is rate limited, names fall back to local checks plus manual approval, as in your answer to 3.
  >
  > 8. Supabase: the project exists in Mumbai and .env.local is filled (Gemini model names left empty for you to propose). Supabase's GitHub integration is enabled on this repo: migrations in supabase/migrations are applied to production automatically when merged to main. Never run supabase link, db push or any other command against production. Local Docker for development, tests and type generation is fine. Put every schema change in its own small PR and merge it before the PR that uses it. Anonymous sign-ins are enabled and the anonymous rate limit is 300 per hour per IP.
  > Anonymous users get the authenticated role in Supabase. Every RLS policy must check auth.uid() against the row owner, and no policy may grant access just for being authenticated. Hosts are not anonymous users; host actions go through server-side code that checks the HOST_PIN. Add captcha for anonymous sign-ins to ROADMAP.md as Later. The email provider is not used by this app: tell me if I should disable it, and check that anonymous sign-in still works with it off.
  >
  > 9. Vercel: imported and connected to main, function region Mumbai. Production URL: https://tripsplit-live.vercel.app. I will add env vars in Vercel myself.
  >
  > 12. Pace: Must slices live by 8 PM PKT today. I approve within a few minutes. Keep PRs small.
  >
  > Defaults list: all agreed.
  >
  > Go ahead with SPEC.md and PLAN.md.

- Why: the brief left open choices that only the product owner can make (identity, budgets, money rules, accounts and deploy targets).
- What changed: docs/SPEC.md, docs/PLAN.md, docs/DECISIONS.md, docs/ROADMAP.md, docs/PROMPTS.md, docs/BUILD_LOG.md
- PR: #1

### Prompt 2 (Refine)

- What I said: "Correction: my PROMPT.md message was sent at 1:28 PM PKT (see its timestamp). Use 1:28 PM as the build start in BUILD_LOG.md."
- Why: the recorded start time did not match the message timestamp.
- What changed: docs/BUILD_LOG.md
- PR: #1

### Prompt 3 (Refine)

The owner called this "Prompt 2". It is numbered 3 here because the start-time correction was already logged as Prompt 2.

- What I said:

  > approved #1
  >
  > Gemini fallback models confirmed: gemini-3.5-flash-lite (guard), gemini-3.5-flash (generator). I'll add them to .env.local and Vercel myself.
  >
  > Two follow-ups, put them in the first slice that touches them and log this as Prompt 2:
  > 1. Add to SPEC 4.3 exactly how phones see other friends' first names and status, and how the projector gets live updates, given phones can only read their own rows. Whatever path it is, it must expose only first name, emoji, status and amounts, never device ids or auth ids.
  > 2. If Playwright gets cut, keep a minimal Must version: iPhone SE and a 1366 px laptop, covering join, mark paid, room closed and the long-name and double-tap cases.

- Why: the spec did not say how other friends' data reaches phones and the projector without leaking ids, and the Playwright cut had no floor.
- What changed:
  - .env.example: fallback model IDs documented (#2).
  - SPEC 4.3.1 read path, with the `room_public_state` and `room_pending_friends` database functions (#4).
  - PLAN minimal Playwright: lands in the join-and-pay slice.
- PR: #2 and #4. The join-and-pay PR number is added when it merges.

### Prompt 4 (Verify)

The owner called this "Prompt 3". It is numbered 4 here because Prompt 3 was already logged; the order must match the real message order.

- What I said:

  > approved #2
  >
  > GitHub Actions is blocked by a billing lock on my account, which I am fixing now. Until it is cleared, I allow this exception: merge when local lint, typecheck, test and build pass (real output in the PR) and the Vercel preview builds. Log the exception in DECISIONS.md and BUILD_LOG.md. Once Actions is unlocked, re-run CI on main and on every PR merged under this exception, and tell me the results. If any fail, fixing them comes before the next slice.
  >
  > Motion reviewer: allow Read, Grep, Glob and the read-only MCP resource tool, nothing that writes.
  >
  > Log this as Prompt 3.

- Why: CI could not start because of an account billing lock, and the read-only reviewer could not read Motion's guide.
- What changed: docs/DECISIONS.md, docs/BUILD_LOG.md, .claude/agents/motion-reviewer.md
- PR: #4

### Prompt 5 (Refine)

- What I said:

  > Dependabot: yes. Close PR #3 with a short comment explaining why, and in this PR set dependabot.yml to ignore major version updates until after 6 December. Minor and patch updates stay on. Add "upgrade Tailwind 4, TypeScript 7, ESLint 10, lucide 1.x" to ROADMAP.md as Later.
  >
  > Email provider: I will turn it off in production myself.
  >
  > Open PR #4 when the security review findings are fixed. Log this as Prompt 5.

- Why: Dependabot's first grouped PR bundled breaking major upgrades days before the workshop.
- What changed: .github/dependabot.yml, docs/ROADMAP.md (PR #3 closed with a comment)
- PR: #4

### Prompt 6 (Refine)

- What I said: "Add to the CI exception in DECISIONS.md: GitHub Support ticket #5083746 opened at 2:57 PM PKT to remove the billing lock."
- Why: the exception should record how the lock is being removed.
- What changed: docs/DECISIONS.md
- PR: #4

### Prompt 7 (Verify)

The owner called this "Prompt 6". It is numbered 7 because Prompt 6 was already logged.

- What I said: "approved #4. Log this as Prompt 6. Schedule: at 5:00 PM PKT, give me a short status (slices done, slices left, time per slice so far) and propose what to cut to keep 8 PM, following the plan's cut order. Do not cut anything before asking me."
- Why: the build was running about 30 minutes behind plan, and cuts must be the owner's decision.
- What changed: no files; a 5:00 PM status check was scheduled in the session.
- PR: none (process only)

### Prompt 8 (Verify)

The owner called this "Prompt 7". It is numbered 8 because Prompt 7 was already logged.

- What I said:

  > approved #6
  > Tested /design on my phone: [phone model, e.g. iPhone 13 / Redmi Note 12], light and dark mode, the sheet keyboard and the swipe all work. Log my device test result in docs/DEVICES.md.
  >
  > After #6 merges, merge Dependabot PR #5 once its CI is green on the updated main. Then open PR #7.
  > Log this as Prompt 7.

- Why: the bottom sheet's keyboard and swipe behaviour could only be confirmed on a real phone.
- What changed: docs/DEVICES.md (new). The device model was left as a template placeholder in the message, so it is recorded as "not stated" until the owner fills it in.
- PR: #7

### Prompt 9 (Verify)

- What I said:

  > approved #7
  >
  > Correction to Prompt 8: I did not actually test /design on a phone. The preview was returning Internal Server Error at the time because Vercel had no env vars, and I sent the message with the template text by mistake. Remove that row from docs/DEVICES.md and log this correction honestly in BUILD_LOG.md. Env vars are now in Vercel (Production and Preview) and I am redeploying. I will do the real device test on the next preview and give you the real phone model then.
  >
  > Good catch on .env.development.local. Keep it.
  >
  > Log this as Prompt 9.

- Why: the device result logged under Prompt 8 never happened; the preview was failing at runtime.
- What changed: docs/DEVICES.md (row removed), docs/BUILD_LOG.md (correction)
- PR: #10

### Prompt 10 (Refine)

- What I said:

  > Refine (log as the next prompt, stage Refine). I reviewed /design on production. The visual design is not at the bar in PROMPT.md: it reads as a generic dark dashboard, not an Apple app. Rework the design system to follow Apple's Human Interface Guidelines (iOS 26), then show me /design before slice 6 merges. Tokens and components only; screens inherit.
  >
  > Reference apps to match in feel: Apple Wallet and Apple Cash (money), Settings (grouped lists), Fitness (big numbers), Find My (bottom sheets).
  >
  > 1. Backgrounds, grouped like iOS:
  >    - Light: page #F2F2F7 (systemGroupedBackground), cards and rows #FFFFFF, tertiary #F2F2F7.
  >    - Dark: page #000000, cards and rows #1C1C1E, raised and sheets #2C2C2E, tertiary #3A3A3C.
  >    - Hairline separators (0.5 px on retina) between rows inside a card, never heavy borders around everything.
  >    - Light mode is the default when the phone is in light mode. The host projector view stays dark.
  >
  > 2. Colour: one tint, plus Apple system colours for meaning only.
  >    - Tint: #19B37B (my workshop green); use #0B7A53 for green text on light backgrounds. Buttons, links, toggles, focus and progress use the tint. Nothing else is coloured.
  >    - Paid: system green #34C759 light / #30D158 dark. Partly paid: system orange #FF9500 / #FF9F0A. Owes and destructive: system red #FF3B30 / #FF453A.
  >    - Text: label, secondaryLabel (60%), tertiaryLabel (30%) as iOS does. No teal, no salmon, no purple, no gradients on content.
  >    - Record WCAG AA ratios for every pair in docs/DECISIONS.md.
  >
  > 3. Type, iOS Dynamic Type scale in px, using the system stack (-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", Inter, system-ui, sans-serif):
  >    Large Title 34/41 bold, Title 1 28/34, Title 2 22/28, Title 3 20/25, Headline 17/22 semibold, Body 17/22, Callout 16/21, Subhead 15/20, Footnote 13/18, Caption 12/16. Money numbers use tabular figures and SF Pro Rounded where available (fall back cleanly). Tight tracking on titles. Respect the phone's text size.
  >
  > 4. Layout: spacing only from 4, 8, 12, 16, 20, 24, 32. Screen margins 16 on phones, 20 on larger. Max four groups per screen. Inset grouped lists (rounded cards with rows inside) for friends and settings, like the Settings app.
  >
  > 5. Shape: rounder corners. Cards and grouped lists 16 px, buttons 12 px or full capsule for the main action, chips capsule, sheets 24 px top corners.
  >
  > 6. Controls:
  >    - Primary button: filled tint, white label, 50 px tall, full width on phones.
  >    - Secondary: tinted fill (tint at 12 to 15 percent) with tint label, not grey.
  >    - Destructive: red label on a plain row or red tinted fill.
  >    - Inputs: filled rows inside a grouped card (no outlined boxes), placeholder in tertiaryLabel, error text in red below with an icon.
  >    - Every tap target at least 44 x 44.
  >    - "Sending": keep full colour with an inline spinner and a short label, never a faded disabled look.
  >
  > 7. Status chips: capsules at least 28 px tall, 15 px semibold text, an icon plus text (check, half circle, clock), tinted fill with full-colour label. Readable from the back of a lab on the projector.
  >
  > 8. Liquid Glass only where Apple uses it: the bottom action bar and the sheet header. Translucent background with backdrop blur and a subtle highlight, with a solid fallback when backdrop-filter is unsupported or prefers-reduced-transparency is set. Never glass on content cards.
  >
  > 9. Loading: skeletons in the fill colour, clearly visible in both modes, with a gentle shimmer that stops under reduced motion.
  >
  > 10. Motion: iOS-like springs (stiffness about 300, damping about 30), sheets slide up with a slight overshoot, list rows insert with fade and scale from 0.98. Nothing over 400 ms.
  >
  > Show me /design in light and dark mode on the preview. Write the reasoning, with links to the HIG pages you used, in docs/DECISIONS.md.
- Why: v1 met the token rules but did not look or feel like an iOS app.
- What changed: lib/design/tokens.ts, tailwind.config.ts, app/globals.css, components/ui/*, app/design/preview.tsx, tests/unit/contrast.test.ts, docs/DECISIONS.md
- PR: #9

### Prompt 11 (Verify)

- What I said: "VS Code reports: "Unable to resolve action actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1" in .github/workflows/secrets.yml line 23. Verify with gh api that this SHA is a commit in the official actions/checkout repository and matches the release tag in the comment next to it, not a commit from a fork. Check every pinned SHA in all workflows the same way and use the same verified checkout SHA in ci.yml and secrets.yml. Report the result, fix anything that does not match, and log it in REVIEWS.md."
- Why: an editor warning raised the question of whether a pinned action could be an imposter commit from a fork.
- What changed: docs/REVIEWS.md (verification log; no workflow change was needed)
- PR: #9

### Prompt 12 (Refine)

- What I said:

  > Design direction for the real screens (log as the next prompt, stage Refine). Keep PR #9's iOS foundation. Build the screens with the patterns used by Splittr, Split Calculator, Splitwise and Splid, never their branding, logos, colours or exact layouts.
  >
  > Phone screen:
  > 1. Trip header: a hero area with the destination name over a scenic background (an SVG mountain silhouette in our tint with a soft gradient; no stock photos), and the trip dates and member count below it.
  > 2. Summary card right under it, the biggest numbers on screen: "Your share Rs 50,000", then "Paid" and "Still to pay", then "Save Rs 10,000 a month" with a small progress ring.
  > 3. Three tabs: People, Trip, Summary.
  > 4. People tab: inset grouped rows, each with a round avatar (their emoji on a soft colour picked from their name), first name, a thin bar showing how much of their share is paid, and a right-aligned chip: green "Paid", orange "Owes Rs 12,000", grey "Waiting". My row is pinned at the top and marked "You". A "Who still owes" order puts the largest amount first.
  > 5. Trip tab: category rows for Transport, Hotel and Food, each with a round tinted icon (bus, bed, fork), the amount, the percentage and a thin progress bar.
  > 6. Summary tab: the money chart and the AI trip plan cards once generated.
  > 7. One full-width primary button fixed at the bottom with the Liquid Glass bar: "Mark as paid".
  > 8. Friendly empty states with one line and an emoji.
  >
  > Projector (host):
  > 1. A large trip header with the destination, total, collected, still owed and a large progress bar with count-up numbers.
  > 2. Friends as a grid of large avatar cards with a status chip.
  > 3. A donut chart of where the money goes, with the same category colours and icons.
  > 4. A "Fun facts" strip with positive facts only: "First to pay", "Most generous", "Fastest to join". Never show who owes the most; that shames students in front of their class.
  > 5. The QR code and room code always visible in one corner.
  >
  > Apply this in slice 6 (host) and slice 7 (phone), not as a separate PR, and stay inside the 5 PM cut discussion. Put light and dark mode screenshots of each screen in the PR description.

- Why: the screens needed a clear visual direction from proven split-bill apps, on top of the new iOS foundation.
- What changed (slice 6): features/room/* (projector layout, avatar cards, donut, fun facts, always-visible QR), components/ui/avatar.tsx, avatar tokens. The phone part lands in slice 7.
- PR: #10 (projector). The phone PR number is added when slice 7 merges.

### Prompt 13 (Refine)

- What I said:

  > approve cuts 1-4 and A. Not B: Plan our trip, Nudge and the evals all ship today. This is the only build day; there is no work tomorrow.
  >
  > Go-live target 9:30 PM, hard stop 10:30 PM, tag v1.0.0 tonight.
  >
  > Priority order, because anything unfinished at 10:30 is dropped:
  > 1. Approve #9, host room (#10), join and pay.
  > 2. AI client, guard and moderation.
  > 3. Engineer view and kill switch.
  > 4. Seed, cleanup and DEMO.md (I rehearse from it tomorrow).
  > 5. Plan our trip and Nudge with evals.
  > 6. README and release docs.
  >
  > Safety rule: an AI feature merges only with attack evals at 100% and its fresh review done. If Plan or Nudge is not there by 10:00 PM, it ships with the kill switch OFF and hidden from the host screen, the README says so honestly, and it goes to ROADMAP.md. Never rush an AI PR past its review.
  >
  > Build time in the README, all from git, nothing estimated: build start 1:28 PM PKT (first prompt), end time (v1.0.0 tag), total elapsed. One honest line: environment setup (Node, GitHub, Supabase, Vercel) happened before 1:28 PM, and short breaks are included in the elapsed time.
  >
  > Playwright: my global hook blocks it. Tell me exactly which hook and what to change so it runs in this repo only. Do not edit my global settings yourself.
  >
  > Log this as the next prompt.

- Why: the 5:00 PM status showed about 4h15m of work against 3h left.
- What changed: docs/PLAN.md (new go-live, priority order, cuts), docs/DECISIONS.md, docs/ROADMAP.md
- PR: #10

### Prompt 14 (Refine)

- What I said:

  > This message covers the rest of the build. Log it as the next prompt.
  >
  > APPROVAL RULE (strict): only a message from me containing the exact text "approved #N" approves PR #N. A list item, a plan step or anything else is not approval. Log honestly in BUILD_LOG.md that #9 was merged on a misread instruction before my device test.
  >
  > approved #10
  >
  > KEEP GOING WITHOUT ME: work through the remaining slices in this order, opening one PR per slice. Only stop to ask me for "approved #N". For every PR, give me the exact preview URLs (host page and phone page) and a 30-second checklist of what to look at on my iPhone 17 Pro Max and laptop.
  >
  > ORDER (anything unfinished at the 10:30 PM hard stop is dropped):
  > 1. Join and pay (phone).
  > 2. AI client, guard and moderation wired into the join flow.
  > 3. Engineer view and kill switch.
  > 4. Seed, cleanup script and docs/DEMO.md (I rehearse from it tomorrow; include the WiFi-failure backup using the seed button).
  > 5. Plan our trip and Nudge with evals.
  > 6. README, release, tag v1.0.0. Target 9:30 PM.
  >
  > PAYMENT METHODS in the "Mark as paid" sheet, in this order: JazzCash, Easypaisa, SadaPay, NayaPay, Raast, Bank transfer, Cash. A grid of tappable chips with simple generic icons and names, one selected at a time. No real brand logos or brand colours; it is a label only and no money moves. Never ask for or store account numbers, phone numbers or IBANs. Show the chosen method next to each friend on the projector.
  >
  > DESIGN: apply the Prompt 12 direction on the phone and the projector. Fun facts are positive only; never show who owes the most.
  >
  > AI SAFETY: an AI feature merges only with attack evals at 100% and its fresh review done. If Plan or Nudge is not ready by 10:00 PM, it ships with the kill switch OFF and hidden from the host screen, the README says so honestly, and it goes to ROADMAP.md.
  >
  > PLAYWRIGHT is dropped completely. I am not changing my hook. Remove it from PLAN.md, record the decision in DECISIONS.md, and do not install or run it. Instead, write a manual device checklist in docs/DEVICES.md that I run on my iPhone and laptop against the live URL: join, mark paid, double tap, two tabs, offline and back, room closed, long Urdu or emoji name, injection name, projector readable from the back. Leave a row for a budget Android that I will test before Saturday.
  >
  > Bundle at 181 KB: accepted.
  >
  > RELEASE (final PR):
  > - README build time from git only: start 1:28 PM PKT, end at the v1.0.0 tag, total elapsed. One honest line: environment setup (Node, GitHub, Supabase, Vercel) happened before 1:28 PM, and short breaks are included.
  > - README "How I vibe coded this" linking PROMPT.md, docs/PROMPTS.md and BUILD_LOG.md.
  > - After-workshop checklist in README: run cleanup, rotate the Paranine, Gemini and Supabase secret keys.
  > - Final full-history secret scan; report the result to me.
  > - Then give me the production URLs for the host page and the phone join page, and one line saying it's ready.

- Why: one standing instruction for the rest of the build, with a strict approval rule after PR #9 was merged on a misread.
- What changed: docs (this entry, the approval-rule and Playwright decisions, PLAN), the payment method migration (#11); the remaining items land in their own slices.
- PR: #11 onwards

### Prompt 15 (Verify)

- What I said:

  > approved #12
  >
  > Tested on iPhone 17 Pro Max (Safari) and laptop: join, approval, mark paid with JazzCash and Raast, double tap recorded once, tabs, light and dark mode, room closed. All worked. Log this in docs/DEVICES.md.

- Why: the first real device test of the phone flow.
- What changed: docs/DEVICES.md (results rows for the iPhone and the laptop). The approval of #12 was withdrawn in Prompt 16 before merging.
- PR: #12

### Prompt 16 (Verify)

- What I said:

  > Not approved yet. Refine for #12 (log as a Verify prompt). Tested the host screen on my laptop:
  > 1. A horizontal scrollbar appears at the bottom of the host page; something overflows the viewport. Nothing may overflow at 1366 or 1920 px.
  > 2. "Where the money goes": amounts wrap onto two lines ("Rs" above "90,000"). Keep each amount on one line; give the list enough width.
  > 3. The donut uses three near-identical greens. Use three clearly different colours (for example green, blue, orange) that match the icons, with AA contrast.
  > 4. Layout is unbalanced: a large empty area bottom left while the right column is cramped. With 0 friends, use the left side for a large "Scan to join" panel; with friends, the friends grid fills it.
  > 5. "Waiting for friends" appears twice. Show it once.
  > 6. With 0 friends, "Each person" and "Still owed" show Rs 0. Show "—" with "Waits for friends" instead.
  > 7. "Approve 0 clean" shows with nobody waiting. Hide the button when there is nothing to approve.
  > Phone test results: [write what happened on your iPhone].

- Why: the owner's laptop test of the projector found layout, chart and empty-state problems.
- What changed: features/room/host-dashboard.tsx, room-totals.tsx, money-donut.tsx, categories.tsx, join-qr.tsx, moderation-tray.tsx, features/friends/trip-tab.tsx, lib/design/tokens.ts (category colours). The "Phone test results" line was an unfilled template, so no phone result is logged from it; the phone results come from Prompt 15.
- PR: #12

### Prompt 17 (Verify)

- What I said:

  > approved #12
  >
  > I have NOT tested #12 on a device yet. Record that honestly in docs/DEVICES.md. Remind me to run the DEVICES.md checklist on my iPhone and laptop against production before tagging the release.
  >
  > Priority now: get the app live. No design passes yet. Fix only these host bugs inside the next PR: horizontal scrollbar on the host page, amounts wrapping in "Where the money goes", donut needs three clearly different colours, "Waiting for friends" shown twice, show "—" instead of Rs 0 with 0 friends, hide "Approve 0 clean" when nobody is waiting.
  >
  > Then in order: guard in the join flow, Engineer view and kill switch, seed and cleanup and docs/DEMO.md, Plan our trip and Nudge only if ready with evals by 9 PM (otherwise OFF and hidden, listed in ROADMAP.md), then README, final secret scan, tag v1.0.0, and give me the production host and join URLs.
  >
  > Keep PR messages short: what changed, preview link, 3-step check. Log this as the next prompt.

- Why: the device result logged under Prompt 15 had not happened, and the remaining order and the Plan and Nudge deadline (9 PM) were restated.
- What changed: docs/DEVICES.md (phone result withdrawn; run the checklist before the tag). The six host bugs listed were already fixed in PR #12 (merged).
- PR: #13

### Prompt 18 (Verify)

- What I said:

  > approved #13
  > approved #14
  > approved #15
  > approved #16
  >
  > I approved these after reading the PR summaries, without testing each preview on a device. Log that honestly. Merge them in order, then deploy to production. I will run the DEVICES.md checklist on my iPhone and laptop against production before I approve the release PR. Then open the release PR.

- Why: approval of the four stacked PRs, given from the PR summaries only.
- What changed: #13 to #16 merged in order and deployed to production; README for the release; this log.
- PR: release PR (v1.0.0)

### Prompt 19 (Refine)

- What I said (during the production device test):

  > bro this si so shit id ont even know how to use it

  > i scanned the qr code and i have it inmy phone iadded in my name now waht

  > it says thats ov er 100000 oe payment at  ttat time soemthign like thath

- Why: on the first real run, the owner could not tell what to do after joining, a full-share payment was refused with no hint beforehand, and the AI and room buttons were below the fold on the laptop.
- What changed: the phone's waiting banner says the host taps Approve on the big screen; the pay sheet shows "Up to Rs 100,000 per payment" under the amount; "Where the money goes" moved to the bottom of the projector's side column so the controls fit without scrolling. Device results logged in DEVICES.md (rows 4 and 5).
- PR: #17

### Prompt 20 (Brief)

- What I said:

  > i wont show on proehctor nad on prject also i want ot show the mbile view sicne it is mbiel aapp id ont want that iw ant one thign both for phone and this and if users scan it it open doriectly and no code or anythign thafirsst they cshuld sign up and ll prorper auth then ther are tw plan trip like the plana dmin does this and then there is code genrated there that i will haev on my scnreen i wiltheyc an cop adn join my thign adn etc

  Answers to the follow-up questions: sign-up is "Name + emoji, no password"; only the owner creates trips (admin by PIN); start tonight.

  > approved #17
  > go

- Why: the owner wants one mobile app on every screen instead of a projector dashboard, with the admin planning the trip and sharing a code.
- What changed: #17 merged and v1.0.0 tagged; the rebuild planned as visuals only (no server, database or security changes).
- PR: #17, #18

### Prompt 21 (Refine)

- What I said:

  > we can say that it took me 1 day to build it etc also the emojis should eb from apple use apple emojis ios 27

- Why: the README build-time line, and the emoji style.
- What changed: the README says v1.0.0 was built in one day (from git times). Apple's emoji artwork is not licensed for use outside Apple devices, so the 24 avatar emojis use Microsoft Fluent 3D (MIT).
- PR: #18

### Prompt 22 (Build)

- What I said:

  > go plan
  > no tdo verthign tonight so i can say ivibe coded this app in first hsow me frotnend how ti tlooks thten ai pprove thne we mve on backendmainly would looks ame i belive ine ther are not goign to be any relasuers so itis sup to you bu i need rela ajxzzcash nayapay dapdayd lgoos and the way they anem it like SadaPay not Sadapay

  > so i can pthc like i took out 1 day and i cosecutly give it 5-6 hours in ttoal and it built me this app blah blah

  > rmemebe frotnend wisn their heears and mtoivata tehtm toelarn soemthign fromthe workshiop
  > theyd ont car aebout the abckend thye cacre abforntned

- Why: build the frontend tonight, show it first, with the real payment logos and brand spellings.
- What changed: PR #18. The official app icons for JazzCash, Easypaisa, SadaPay, NayaPay and the Raast logo from the State Bank of Pakistan site, as 96 px WebP files.
- PR: #18

### Prompt 23 (Refine)

- What I said:

  > use this also
  >
  > https://github.com/keyuchen1735-boop/amoeba-releases/releases/download/v0.1.53/Amoeba-0.1.53-win32-x64-system-setup.exe
  >
  > all skills that help us land a better frontend

  > bro waht the point of host pin i dont undertasddn baseless

  > isn;t there a phoen can bee here i can naiaget or anythigother way i cans hwocase the adn etc and why stick greena dn maek ti bright o with wihtie mode ofr thisd dmeo we nca keep the otehr on as an opionor it auotamically amtches the system default like for me it matches dark mode

  > use blacjish and whitish them just like apranine or oaymatri type thing would look good cahrcoally blacka nd white type interfave

- Why: polish the frontend with the design skills, show the app in a phone frame on the big screen, make it bright by default, and use a charcoal black-and-white look.
- What changed: the design-polish review applied (press feedback, gentle entrances, reduced motion); a bug where every tab showed at once was fixed; light by default with an Appearance setting; the phone frame; the charcoal accent. Amoeba was not installed (see DECISIONS.md). The host PIN stays: it is the only thing that makes the owner the admin of a public link.
- PR: #18

### Prompt 24 (Verify)

- What I said:

  > where is the app name adn all ta loog you can decide aesthetic

  > approved #18

  > now whatis elft we need ot finalize it bro

- Why: the brand on every screen, then approval of the redesign and the list of what is left.
- What changed: the logo and name in every app bar, app icons and a home-screen manifest; #18 merged and live; DEMO.md and DEVICES.md rewritten for the one-app flow.
- PR: #18, #19

### Prompt 25 (Refine)

- What I said:

  > when i click on ai on off button it takes a time but shwo nothginthere hsould be laoding dots or cirlcuar movemetnof loading aait the tsxt it so big anf abd maiek ti minislmatliticc and itneractive bro wwhat ar eyou doing maek it user friendly

  > approved #20

- Why: the AI switch gave no feedback while saving, and the type was a size too big.
- What changed: the switch flips at once with a spinner in its knob until the save lands; Approve, Hide and "Approve N clean" spin on the tapped button only; text one step smaller everywhere.
- PR: #20

### Prompt 26 (Refine)

- What I said:

  > make the host pin presntnablea dn i am setting it to soemthig set it to [PIN redacted]

  > can you fix this red and aslo the the proo file for stu
  >
  > Add a section near the top of README.md called "For students: how I vibe coded this". Log this as the next prompt (stage Refine). Write it in plain, simple English for first-semester students who are not programmers. It must:
  >
  > 1. Explain in two lines that this app was built with the same four-step loop from my SZABIST workshop slides: Brief, Build, Refine, Verify.
  > 2. Give a short reading path, in this order, with links:
  >    - PROMPT.md: the Brief. The one detailed prompt that started everything. Compare it with a one-line prompt like "make a trip app".
  >    - docs/PROMPTS.md: every message I sent after that, in order, each labelled Build, Refine or Verify. Read it to see how the app changed step by step.
  >    - docs/BUILD_LOG.md: what broke and how it was fixed, including my own mistakes.
  >    - docs/DECISIONS.md: why I chose one option over another.
  >    - The pull requests tab: every change was checked by tests and a review before it went live.
  > 3. Map each loop step to one real example from PROMPTS.md: one Brief, one Build, one Refine (for example the design changes) and one Verify (for example a bug I found while testing). Link each example.
  > 4. End with three takeaways in one line each: write a detailed brief, refine in small steps, always check the result yourself.
  >
  > Keep the section under 40 lines, no jargon, no claims that are not in the repo. Put the build time line right under it, from git as before.

- Why: a presentable host sign-in, and a reading guide for first-semester students.
- What changed: an iPhone-style passcode screen (PR #22; the PIN itself lives only in env vars, never in the repo). README "For students: how I vibe coded this", replacing the shorter "How I vibe coded this", with the build time under it. The red mark in VS Code is the GitHub Actions extension failing to look up a pinned action version that GitHub resolves fine (CI runs it on every PR), so the workflow was not changed.
- PR: #22, #23
