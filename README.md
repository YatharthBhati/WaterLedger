![WaterLedger](title_card.png)

# WaterLedger: a bank statement for groundwater

**The logo:** a water drop cut by ledger lines. The lines are both an account book and the rock layers that hold groundwater. The wave is today's balance, and the dashed line above it is where the water used to be.

**DAIS HackED · Junior section · SDG 6 · Prompt 6.2 "Day Zero"**

**User:** the village water committee and farmers in drought-prone, groundwater-dependent areas (e.g. Marathwada, India).
**Problem:** they choose crops every season without seeing the aquifer, so Day Zero (wells dry, taps stop) arrives with no warning.

## The problem
- 71% of 1,693 aquifers studied are falling, and in 30% the fall is accelerating (Jasechko et al., *Nature* 625, 2024).
- About half the world's domestic water comes from groundwater (UN World Water Development Report 2022).
- Nobody can see an aquifer. A village sees money in a passbook, but it only finds out about its water when the wells go dry.
- In 2016, Latur in India had its tap supply stop in February; the Jaldoot water train ran 111 trips (PTI, 9 Aug 2016).

## The idea
WaterLedger keeps groundwater like a bank account:

- **Deposits**: rain that soaks into the ground (rain × catchment area × recharge factor).
- **Withdrawals**: drinking water (people × 55 L/day, the Jal Jeevan Mission norm) plus crops (hectares × groundwater need per hectare).
- **Balance → overdraft date**: a month-by-month simulation over 10 years. You choose normal rain, every year 25% drier, or two drought years.
- **Early warning**: when less than one year of current use is left above the drinking-water reserve.
- **Crop optimiser**: tries **every** crop mix in 5% steps and picks the one with the most income whose yearly water use stays inside yearly recharge. It follows two rules: no single crop above X% (spreads risk, like an investment portfolio), and at least Y% food crops.
- **"How sure are we?"**: the overdraft date is recalculated with the recharge factor 30% lower and 30% higher, so the uncertainty is visible (sample village: Feb of year 3 to Apr of year 9).
- **Water purity check (SDG 6.1)**: test-strip or lab readings (E. coli, arsenic, fluoride, nitrate, TDS, pH) are checked against BIS IS 10500:2012 / WHO limits, giving safe / caution / unsafe and what to do.
- **Alerts**: a village registers (village name only, no personal data) and gets drought (early warning + Day Zero), flood (month > 2× normal and > 250 mm), crop-yield and unsafe-water alerts. SMS delivery is *planned*.
- **Real dates**: the simulation starts June 2026, so the sample Day Zero is **May 2030** and the early warning comes in **January 2028**.
- **Passbook**: picture-based, in English, Hindi and Marathi, read aloud with the browser's built-in voice for people who can't read well.

## How to run
Open `index.html` in any browser. No installs, no internet, no accounts.
Tests: `node tests/test.js` (needs Node.js).

## Files
| File | What it does |
|---|---|
| `engine.js` | All the maths: validation, ledger simulation, optimiser, greedy comparison, passbook text. Pure functions, no web page needed, so it can be tested. |
| `index.html` | The web app (inputs, chart, optimiser table, passbook, one-month trace). |
| `tests/test.js` | 16 automatic tests (normal, edge and after-fix cases). |
| `TESTING.md` | Test table: expected result vs what actually happened. |
| `DECISION_LOG.md` | What AI suggested, what we decided, what we checked. |

## Technical choices (and why)
- **Plain HTML and JavaScript, no libraries.** It runs offline on a cheap phone, which matters in a village with weak internet.
- **Exhaustive search instead of a "smart" shortcut.**
  - With 6 crops plus fallow in 5% steps, there are about 230,000 possible plans.
  - The search skips any branch that is already over budget, so it finishes in milliseconds and is **guaranteed** to find the best plan.
  - A linear-programming solver would also work, but it needs a library and is harder to explain.
  - We compared against the obvious "most rupees per drop first" (greedy) method. On the sample village greedy earns **₹1.82 crore**; the full search earns **₹2.14 crore** under the same rules (+17%).
- **Spreading crop water evenly over 12 months** is a simplification. Real crops use water in their own season.

## Data and assumptions (honest list)
| Item | Source / status |
|---|---|
| Crop water needs | Midpoints of FAO typical ranges (Brouwer & Heibloem, *Irrigation Water Management Training Manual 3*, FAO 1986) |
| 55 L/person/day | Government of India, Jal Jeevan Mission rural norm |
| Rain used by crops, profit per hectare | **Assumptions** (placeholders); to be replaced with local data |
| Catchment, recharge factor, storage, rainfall | **Sample values** for the demo village, **not measurements** |

## Limits and next steps
- **Simulated, not measured:** the village is a sample.
  - Next step: add free satellite rainfall and evapotranspiration data, plus real well-level data. The plan is to test on Latur 2010–16 and ask: would it have warned before the water trains?
- It treats the aquifer as one "bucket" with no water flowing in from or out to neighbouring areas.
- The Hindi and Marathi text should be checked by a native speaker.

## SDGs
- **SDG 6 (main)**: prompt 6.2 "Day Zero", plus 6.1 "water that looks clean but isn't".
- **SDG 12**: more food and income per drop.
- **SDG 15**: protecting aquifers and land.
- Co-benefits: SDG 2 and SDG 13.

## Data and models
- **Model**: a physics-based water balance plus a full-search optimiser. There is **no machine learning**: one village has no training data, and a model people can check line by line is more trustworthy.
- **Verified sources**: UN WWDR 2022, *Nature* 2024, FAO, Jal Jeevan Mission, BIS IS 10500:2012 / WHO, PIB.
- **Real-world data collection (planned)**: IMD rainfall, well readings by trained volunteers (the MyWell method), crop areas from the village meeting, and test strips.

## Competitors and USP
Water budgeting already exists, and we say so. What we add is what those tools can't do:

| Competitor | What it does | What WaterLedger adds |
|---|---|---|
| Atal Bhujal Yojana (Govt. of India) | Yearly water budgets in 8,203 village councils | Multi-year overdraft forecast, drought scenarios, ±30% uncertainty |
| WOTR Water Stewardship (NGO) | Seasonal budgets with trained staff, ~270 villages | Self-serve on any phone; early warning 28 months ahead |
| MyWell / MARVI (Western Sydney Univ.) | Volunteers record real well levels | Forecast + crop plan; MyWell is a future **data source** |
| PoCRA Water Budget app (Maharashtra) | Science-grade budgets for officers | Built for farmers: voice passbook in local languages |
| OpenET (NASA/USGS) | Satellite crop water use, western USA | Turns data into a decision (crop mix) |
| Well sensors (IoT) | Real-time levels | ₹0, no hardware |

**USP:** other tools tell a village how much water it has. WaterLedger tells it **when the water will run out, how sure we are, and the cheapest crop change that stops it**, in a passbook anyone can hear.

## Alternatives, weaknesses, reflection
All three are shown inside the app (sections *Alternatives*, *Weaknesses*, *How the idea changed*, *Rubric map*).

## Privacy
No personal data is collected. Nothing leaves the browser.

## AI use
- AI tools: Claude (main), ChatGPT (second opinion), Adobe Acrobat (reading sources, reviewing the report), Scroll Tide (design inspiration). DECISION_LOG.md lists each tool and how its output was checked.
- Every formula was checked by hand (see T1, T2 and T8 in `TESTING.md`). Every test was run by us.
- See `DECISION_LOG.md` for what we accepted, changed or rejected.

## Credits (clause 3.3)
- Fonts: Poppins (SIL Open Font License) and DejaVu Sans (free licence), used in the report, slides and title card.
- Logo, title card, charts and diagrams: made for this project; no third-party images.
- Code: no outside libraries. The report was made with ReportLab and the slides with python-pptx (both open source).

## Sources
- UN World Water Development Report 2022, *Groundwater: Making the invisible visible*
- Jasechko et al., "Rapid groundwater decline and some cases of recovery in aquifers globally", *Nature* 625 (2024)
- PTI and IANS via Business Standard, Jaldoot train to Latur, 9 Aug 2016
- PIB / Lok Sabha answers on Atal Bhujal Yojana (8,203 Gram Panchayats)
- IDR / Mongabay 2023 commentary on Atal Jal water budgets
- Eos (2022) and Eco-Business: WOTR water budgeting and MyWell
- Western Sydney University and ACIAR: MyWell / MARVI
- NASA / USGS: OpenET
- FAO Irrigation Water Management Training Manual 3 (1986), crop water needs
