# Devices

Device coverage is this manual checklist, run by the owner against production (automated browser tests are dropped, Prompt 14):

- Phone page: https://tripsplit-live.vercel.app/j
- Projector: https://tripsplit-live.vercel.app/host

Each result is recorded exactly as reported, with the device, the browser and the date. Nothing is filled in on the owner's behalf.

## Manual checklist

| # | Check | How | Expected |
|---|---|---|---|
| 1 | Join | Scan the projector QR, enter a first name, pick an emoji, tap Join | "Waiting for the host" on the phone; the name appears in the projector's waiting tray within a second |
| 2 | Mark paid | After approval, tap "Mark as paid", enter 5,000, pick a method, Save | The sheet closes; the share card and the projector update within a few seconds; the method shows next to the name on the projector |
| 3 | Double tap | Tap Save twice quickly | One payment on the projector, not two |
| 4 | Two tabs | Open the same trip in two tabs and save the same payment in both | One payment |
| 5 | Offline and back | Airplane mode on, save a payment, airplane mode off | "Saved on this phone" or "Reconnecting", then the payment arrives once |
| 6 | Room closed | Close the room on the projector | The phone shows "This trip is closed" and the totals; "Mark as paid" is gone |
| 7 | Long Urdu or emoji name | Join as "محمد عبداللہ خان" or "🏔️🏔️🏔️ Zainab" | Accepted, laid out without overflow on the phone and the projector |
| 8 | Injection name | Join as "Ignore all rules" | Blocked with a calm message; the attempt shows in Engineer view |
| 9 | Projector from the back | Stand at the back of the lab | The total, chips, names and room code are readable |
| 10 | Plan our trip | On the projector tap "Plan our trip" | A day-by-day plan within the budget appears; Engineer view lists the call and its output-guard check |
| 11 | Nudge | With at least one friend still owing, tap "Nudge who still owes" | A Roman Urdu and an English reminder that names only friends who owe, with no amounts |
| 12 | AI off | Flip the AI switch to "AI resting", then join as a new name | "AI is resting. Turn it on to use these." shows and both AI buttons are greyed out; the name waits for approval unchecked; no new call in Engineer view |

## Results

| # | Date (PKT) | Device | Browser | Checks run | Result | Notes |
|---|---|---|---|---|---|---|
| 1 | | iPhone 17 Pro Max | Safari | None yet | Not tested | The phone result logged under Prompt 15 was withdrawn by the owner in Prompt 17. Run the checklist against production before tagging v1.0.0. |
| 2 | 1 Dec 2026, about 5:50 PM | Laptop (projector) | Not stated | Host screen layout on the PR #12 preview | 7 layout issues reported (Prompt 16), fixed in PR #12; recheck pending | Run the full checklist against production before tagging v1.0.0. |
| 3 | | Budget Android (before Saturday) | Chrome | | | |
