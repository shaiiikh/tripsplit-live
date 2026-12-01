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

## Results

| # | Date (PKT) | Device | Browser | Checks run | Result | Notes |
|---|---|---|---|---|---|---|
| 1 | 1 Dec 2026, about 5:47 PM | iPhone 17 Pro Max | Safari | Join, approval, mark paid (JazzCash and Raast), double tap, tabs, light and dark mode, room closed (PR #12 preview) | Pass, as reported by the owner | Prompt 15 |
| 2 | 1 Dec 2026, about 5:47 PM | Laptop (projector) | Not stated | Host side of the same run; then the host screen layout | Phone flow pass. Host layout: 7 issues (overflow, wrapping amounts, near-identical donut greens, empty left area, duplicate text, Rs 0 with no friends, "Approve 0 clean") | Prompt 16; fixed in PR #12, to be rechecked |
| 3 | | Budget Android (before Saturday) | Chrome | | | |
