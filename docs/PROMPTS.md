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
