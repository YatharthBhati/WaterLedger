# WaterLedger: video script (target 4:50, hard limit 5:00)

**Open on `title_card.png` for 3 seconds.** Speak in your own words, slowly. Practise once with a timer.

## 0:00–0:35 · Problem and evidence (I1)
- **Show:** the title card, then the app header and "Why this problem?"
- **Say:** "I chose Junior prompt 6.2, Day Zero, the day the taps stop. My user is a village water committee and its farmers.
  - In February 2016, the taps in Latur, India, stopped. A water train made 111 trips to keep people alive.
  - Half the water the world uses at home comes from groundwater (UN World Water Report 2022).
  - A 2024 *Nature* study of 170,000 wells found it falling in 71% of aquifers.
  - The real problem is that groundwater is **invisible**.
  - Using Vidur's design frame: *today*, wells are falling; *what if* nobody notices; by *2036*, Day Zero; and *the fix* is a passbook that shows it coming."

## 0:35–1:10 · Competitors and USP (I2)
- **Show:** the competitor table, then the USP box.
- **Say:** "Water budgets already exist. India's Atal Bhujal Yojana has made over 8,000 of them, and the NGO WOTR and the MyWell app work on this too. But they show **this season's** water. My USP: WaterLedger shows **when the water runs out, how sure we are, and the cheapest crop change that stops it**, in a passbook a farmer can **hear**. It also plugs into what exists: MyWell's data goes in, and Atal Jal's village councils carry it to farmers."

## 1:10–2:25 · Demo, start to finish (E1)
- **Steps 1–3, say:** "The forecast starts in June 2026, and the village numbers are labelled samples. This village takes out 1.5 times what the rain puts back. **Day Zero is May 2030**, and the early warning comes in **January 2028**."
- **Point at "How sure are we?":** "If my recharge number is 30% off, Day Zero could be anywhere from 2029 to 2035. I show that range so nobody trusts a single date too much."
- **Step 4, click Optimise:** "It checks about 26,000 crop plans. With a no-crop-above-40% rule, the village gives up 3.4% of its income and never runs dry."
- **Step 5:** Marathi, Read aloud. "A farmer can listen to it."
- **Step 7, click 'Try a looks clean sample':** "Prompt 6.1: this water looks clear, but arsenic is five times the safe limit under India's BIS standard, so the app says unsafe."
- **Step 8:** switch the rain to Flood, type the village name and click Register. "A registered village gets drought, flood, crop and unsafe-water alerts. Here is a flood warning for August 2026. For the hackathon only the village name is stored, no personal data. SMS is the next step."

## 2:25–3:05 · Data, models and the trace (E2)
- **Show:** "Data, models and AI", then step 6.
- **Say:**
  - "Every fact comes from sources I opened myself: the UN, *Nature*, FAO, Jal Jeevan Mission, India's BIS water standard and WHO.
  - My model is a physics-based water balance plus a search optimiser. It's **not machine learning**, on purpose: one village has no training data, and a committee can check every line.
  - One month traced: 60 mm of rain × 2,500 hectares × 0.1 × 0.01 = 150 megalitres in. Drinking water and crops come out, and the new balance follows.
  - In real use, rain comes from IMD, well readings from volunteers, and water tests from strips."

## 3:05–3:35 · Testing (E3)
- **Show:** the terminal (16 passed), then TESTING.md.
- **Say:** "Normal: the numbers match my hand calculation. Edge: zero rain, or a negative population, gives a clear message. After a fix: in version 1, my early warning came the same month as Day Zero, which is zero notice. Test T5 caught it, and now it's 28 months."

## 3:35–4:15 · How I used AI and my own ideas (I3)
- **Show:** DECISION_LOG.md.
- **Say:** "I joined four tools into one workflow:
  - Claude was my main partner for ideas and code.
  - ChatGPT was a second opinion: when they disagreed, I checked the source.
  - Adobe Acrobat was for reading the UN and BIS PDFs, so every number is one I actually read.
  - Scroll Tide was design inspiration for the website.
  - And I made the decisions:
  1. I rejected its first small ideas and pushed for a global problem.
  2. I swapped its suggested library for a search I can explain, and checked it against a brute force.
  3. It suggested SMS alerts that collect phone numbers. I changed that because the rules ban collecting personal data.
  - My rule: if I couldn't explain it or test it, it didn't go in."

## 4:15–4:50 · Feasibility, self-evaluation, why it matters
- **Show:** "Why it is feasible", "Self-evaluation", then "Why it matters to our judges".
- **Say:** "It costs nothing, runs offline on any phone, and was built and tested in one weekend. Its weakest point is that it hasn't been tested in a real village. So the next step isn't more features: it's one pilot village in Marathwada over the 2027 monsoon.
  - For a designer, it's a passbook people already understand.
  - For finance, it's a balance sheet with a stress test.
  - For computer science, it's tested, explainable code.
  - Groundwater has always had a balance. WaterLedger finally shows the statement."

---
**Checklist:** run `node tests/test.js` on camera · push to GitHub in 3 commits · YouTube (unlisted) · **submit the form by 11:45**
