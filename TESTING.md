# Testing

Run `node tests/test.js`. The latest raw output is in `tests/results.txt`.
**Re-run the tests yourself before submitting and paste your own output.** AI-written tests only count as results once you have run them.

## Test table

| # | Type | What we tested | Expected | What happened |
|---|---|---|---|---|
| T1 | Normal | June deposit, checked by hand: 130 mm × 2500 ha × 0.10 × 0.01 | 325 ML | 325 ML ✅ |
| T2 | Normal | Drinking water a month: 3000 × 55 L × 30.4 days | 5.016 ML | 5.016 ML ✅ |
| T3 | Normal | Current sample plan, normal rain | Overdraft within 10 years | May of year 4 ✅ |
| T4 | Normal | Two drought years | Overdraft earlier than in normal years | Month 31 vs month 47 ✅ |
| T5 | **After a fix** | Early warning comes before the overdraft | ≥ 6 months' notice | **Version 1: 0 months (FAILED).** After the fix: 28 months ✅ |
| T6 | Normal | Optimised plan with max 40% per crop and ≥30% food | Within budget, follows both rules, never overdraws | 1785 / 1817 ML, max 40%, food 95%, no overdraft ✅ |
| T7 | Comparison | Full search vs greedy "₹ per drop" | Full search ≥ greedy | ₹2.52 cr vs ₹2.10 cr (no cap). With a 40% cap, in the app: ₹2.14 cr vs ₹1.82 cr ✅ |
| T8 | Independent check | Optimiser vs a separate brute force at 50% steps | Same answer | ₹2.10 cr = ₹2.10 cr ✅ |
| T9 | Edge / error | Population −5, a blank rainfall box, plan adds up to 172% | 3 clear error messages, no crash | All 3 shown ✅ |
| T10 | Edge | Zero rain all year | "No plan fits" message, no crash | feasible = false, budget −60 ML ✅ |
| T11 | Edge | No people and no crops in a drought | Never overdraws | No overdraft ✅ |
| T13 | Uncertainty | Recharge factor −30% / +30% | Less recharge → earlier overdraft | Month 32 ≤ 47 ≤ 106 ✅ (Feb yr 3 … Apr yr 9) |
| T14 | Normal | Real calendar dates | Month 0 = June 2026; Day Zero = May 2030 | June 2026 / May 2030 ✅ |
| T15 | Edge | Clear-looking water with arsenic 0.05 mg/L | UNSAFE; a clean sample is SAFE | unsafe / safe ✅ |
| T16 | Edge | Flood scenario (Aug 2026 gets 3× rain) | Exactly 1 flood alert, none in normal years | 1 (August 2026) / 0 ✅ |
| T12 | Speed | Full search, 6 crops, 5% steps | Under 1 second | A few milliseconds ✅ |

## Bugs we found and fixed (real)
1. **The early warning gave no warning (T5).**
   - In version 1 the "warning" fired when storage fell below the drinking-water reserve (6 months ≈ 30 ML). Each month the village overdraws about 86 ML, so it crossed that line in the *same month* as the overdraft: May of year 4 for both.
   - Fix: warn when less than **one year of current use** is left above the reserve.
   - Result: the warning now comes in Jan of year 2, 28 months ahead.
2. **The comparison with greedy was unfair.**
   - The optimiser followed the 40% max-per-crop rule, but greedy did not. Greedy planted 100% tur, which looked "safe" but is a monoculture.
   - Fix: greedy now follows the same rule.
   - Result: with fair rules the full search beats greedy by 17%.
3. **The passbook said "1007 months of water".**
   - It divided storage by *drinking water only*, so the number was huge and misleading.
   - Fix: it now shows months left at **today's total use if no more rain came**. Only up to 36 drops are drawn.

## Manual UI test (headless Chrome)
- The page loads with no JavaScript errors.
- The Optimise button fills the comparison table.
- The Marathi passbook renders.
- Typing population −5 shows the red error box, and the chart stops updating until it's fixed.
