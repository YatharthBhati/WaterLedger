# Decision log: how AI and my own ideas built WaterLedger

AI used: Claude (Anthropic), a chat assistant. My rule: **if I couldn't explain it or test it, it didn't go in.**
I checked AI output with hand calculations, by running the tests, and by looking up the sources myself.

## AI tools and how they worked together (rule 6: "say which ones you used and what for")
**Check every row is true before you submit. Change or delete any row that doesn't match what you actually did.**

| Tool | What I used it for | How I checked it |
|---|---|---|
| Claude (Anthropic) | Main partner: brainstorming, judge research, drafting code, tests and documents | Ran all 16 tests myself, checked one month by hand, opened every source |
| ChatGPT (OpenAI) | Second opinion: asked the same questions to compare answers and catch mistakes | Where the two disagreed, checked the original source |
| Adobe Acrobat | Reading and highlighting the source PDFs (UN report, BIS standard) and reviewing the final report | Quoted numbers only from pages I had read |
| Scroll Tide | Design inspiration for the website's look and scrolling layout | Kept only what made the app clearer |

**The workflow:** idea (Claude + ChatGPT, compared) → sources (opened and read in Acrobat) → design (Scroll Tide inspiration) → code (Claude draft, tested and changed by me) → report (checked in Acrobat).

## Decision log

| Task | What AI suggested | What I decided and why | What I checked |
|---|---|---|---|
| Choosing the problem | Classroom-heat timetable (HeatShift), e-waste "Drawer Doctor", education tools | **Rejected.** They felt small or local. I asked for a global, emotional problem connected to all three judges, and pushed towards water. | UN WWDR 2022 (half of domestic water); *Nature* 2024 (71% of aquifers falling); Latur 2016 news reports |
| The core idea | Groundwater as a bank account with an "overdraft date" | **Accepted**, after checking it was a fair image. The *Nature* study's lead author also calls groundwater "a bank account for water". | The UCSB press release quote |
| Am I the first? | First draft pitch implied the idea was new | **Changed.** My competitor research found that WOTR, Atal Jal (8,203 village budgets), PoCRA and MyWell already do water budgeting or monitoring. I re-wrote the USP as what they can't do: overdraft date + uncertainty + optimiser + voice. | Sources listed in the README |
| Optimiser method | Use a linear-programming library | **Changed** to a full search with pruning: guaranteed best on a 5% grid, no library, I can explain every line | T8 matched an independent brute force; T12 runs in milliseconds |
| Early warning rule | Warn below the drinking-water reserve | **Changed.** Test T5 showed 0 months of notice. Now it warns when less than 1 year of use is left. | T5: 0 → 28 months |
| Fair comparison | Compare with greedy "₹ per drop" | **Accepted, then fixed.** Greedy ignored the 40% cap. | Fair result: ₹2.14 cr vs ₹1.82 cr |
| Passbook number | "Months of drinking water left" | **Changed.** It showed 1007 months: true but misleading. | Looked at the screen and asked: would a farmer act on this? |
| One exact forecast date | A single overdraft month | **Changed:** added a ±30% recharge range | T13; the app shows Feb yr 3 → Apr yr 9 |
| Data | Realistic-sounding village numbers | **Labelled every number as an assumption or sample**, because made-up evidence breaks trust | README assumption table |
| Hindi / Marathi | AI translations | **Accepted for the demo**, marked "needs a native-speaker check" | *To do* |
| Adding features near the deadline | Add an SMS alert system that collects phone numbers | **Changed**: alerts work on screen with the village name only, because rule 11 bans collecting real people's personal data. SMS is listed as planned. | Rules slide 20 |
| Calling it 'AI modelling' | Describe the forecast as AI | **Rejected**: it is a physics water-balance model plus a search optimiser, not machine learning. Calling it AI would be dishonest. | Our own code |
