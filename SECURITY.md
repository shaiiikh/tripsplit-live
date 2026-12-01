# Security

TripSplit Live is a classroom demo, but its defences are real and we want to hear about any hole in them.

## Reporting a problem

Please report privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. Do not open a public issue for a security problem.

Include what you found, how to reproduce it, and what an attacker could do with it. You will get a reply within a few days.

## What is in scope

- Bypassing the name guard, validation, rate limits or idempotency.
- Reading or changing another participant's data.
- Getting the AI to return anything other than validated JSON, or to reveal its prompt.
- Any way to see a key, a token or the host PIN.

## What the app never stores

No phone numbers, account numbers or emails. Payment methods are labels only, and no real money moves.
