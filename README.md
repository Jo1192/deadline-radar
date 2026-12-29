# Deadline Radar

Paste any contest, hackathon, or giveaway announcement and instantly see whether it is
really free to enter.

## What it does
- Flags hidden costs: deposit, entry/gas fee, KYC, trading-volume and purchase
  requirements, credit-card and auto-renewing-subscription traps, referral
  requirements, and instant-withdrawal scam markers. Negated mentions
  ("no deposit", "no credit card required") are not flagged.
- Extracts the deadline from the announcement text, converts named timezones
  (EST, WIB, UTC, …) to UTC, and shows days left.
- Copies a one-line summary (score, verdict, deadline, hidden costs) to paste anywhere.
- Scores entry safety 0–100 with a plain verdict (FREE / CHECK / SKIP / CLOSED).
- Exports a calendar reminder (.ics) with a 1-day-before alarm.
- 100% local: no uploads, no accounts, no dependencies.

## Run it
Open `index.html` in any browser. That is the whole setup.

## Test it
```bash
node tests/radar.test.js   # ALL TESTS PASS (10 groups)
```

## Built with
Vanilla HTML/CSS/JavaScript. `radar.js` is pure logic shared by the page and the tests.
AI tools were used to help write the code during Syntax Hacks 2026 (disclosed per rules).
