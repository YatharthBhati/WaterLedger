// Run with:  node tests/test.js
// Each test prints PASS or FAIL with what was expected and what actually happened.
const W = require('../engine.js');
let pass = 0, fail = 0;
function check(id, name, expected, actual, ok) {
  if (ok) pass++; else fail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + id + '  ' + name + '\n       expected: ' + expected + '\n       actual:   ' + actual);
}
const base = () => W.clone(W.SAMPLE_VILLAGE);

// T1 normal case: hand-checked deposit for June (130 mm x 2500 ha x 0.10 x 0.01 = 325 ML)
{
  const v = base(), s = W.simulate(v, v.plan, 'normal', 10);
  check('T1', 'June deposit matches hand calculation', '325 ML', W.round(s.rows[0].deposit, 2) + ' ML', Math.abs(s.rows[0].deposit - 325) < 1e-9);
}
// T2 normal case: drinking water = 3000 x 55 x 30.4 / 1e6 = 5.016 ML a month
{
  const v = base();
  const d = W.drinkingPerMonthML(v);
  check('T2', 'Drinking water per month', '5.016 ML', W.round(d, 3) + ' ML', Math.abs(d - 5.016) < 1e-9);
}
// T3 normal case: current sample plan runs into overdraft within 10 years
{
  const v = base(), s = W.simulate(v, v.plan, 'normal', 10);
  check('T3', 'Current plan overdraft month (normal rain)', 'some month before year 10', W.describeMonth(s.overdraftMonth), s.overdraftMonth !== null);
}
// T4 drought makes the overdraft come earlier
{
  const v = base(), n = W.simulate(v, v.plan, 'normal', 10), d = W.simulate(v, v.plan, 'drought', 10);
  check('T4', 'Drought overdraft is earlier than normal', 'drought < normal', d.overdraftMonth + ' < ' + n.overdraftMonth, d.overdraftMonth < n.overdraftMonth);
}
// T5 the early warning must come BEFORE the overdraft (this test failed in version 1, see TESTING.md)
{
  const v = base(), s = W.simulate(v, v.plan, 'normal', 10);
  check('T5', 'Early warning comes at least 6 months before overdraft', '>= 6 months gap', (s.overdraftMonth - s.dangerMonth) + ' months', s.overdraftMonth - s.dangerMonth >= 6);
}
// T6 optimiser plan stays inside the budget, respects the caps, and never overdraws in 10 years
{
  const v = base(), o = W.optimise(v, { maxCropPct: 40, minFoodPct: 30, scenario: 'normal' });
  const s = W.simulate(v, o.plan, 'normal', 10);
  const maxShare = Math.max(...W.CROP_KEYS.map(k => o.plan[k]));
  const foodShare = W.CROP_KEYS.filter(k => W.CROPS[k].food).reduce((a, k) => a + o.plan[k], 0);
  const ok = o.feasible && o.water <= o.budget && maxShare <= 40 && foodShare >= 30 && s.overdraftMonth === null;
  check('T6', 'Optimised plan is safe and follows the rules', 'water <= budget, max crop <= 40%, food >= 30%, no overdraft',
    'water ' + W.round(o.water) + ' / budget ' + W.round(o.budget) + ', max ' + maxShare + '%, food ' + foodShare + '%, overdraft ' + s.overdraftMonth, ok);
}
// T7 optimiser beats (or ties) the greedy "most rupees per drop" alternative
{
  const v = base(), o = W.optimise(v, { maxCropPct: 100 }), g = W.greedy(v, {});
  check('T7', 'Exhaustive search >= greedy income', 'opt >= greedy', W.round(o.profit) + ' vs ' + W.round(g.profit), o.profit >= g.profit);
}
// T8 brute-force check: a tiny problem small enough to verify by listing all answers another way
{
  const v = base();
  const o = W.optimise(v, { step: 50, maxCropPct: 100 });
  let best = -1;
  const ks = W.CROP_KEYS, budget = W.waterBudgetPerYear(v, 'normal');
  for (const a of ks) for (const b of ks.concat([null])) {           // two 50% blocks, each a crop or fallow
    const plan = {}; ks.forEach(k => plan[k] = 0); plan[a] += 50; if (b) plan[b] += 50;
    if (W.cropUsePerYearML(v, plan) <= budget + 1e-9) best = Math.max(best, W.profitPerYear(v, plan));
  }
  check('T8', 'Optimiser matches an independent brute-force (50% steps)', W.round(best), W.round(o.profit), Math.abs(best - o.profit) < 1e-6);
}
// T9 edge case: bad inputs are rejected with clear messages
{
  const v = base(); v.population = -5; v.rainfallMm[2] = NaN; v.plan.sugarcane = 80; // plan now 172%
  const e = W.validate(v);
  const ok = e.some(x => /Population/.test(x)) && e.some(x => /Aug/.test(x)) && e.some(x => /100%/.test(x));
  check('T9', 'Invalid inputs give 3 clear errors', 'population, Aug rainfall, plan > 100%', e.join(' | '), ok);
}
// T10 edge case: no rain at all, so no crop plan can fit (homes alone overdraw)
{
  const v = base(); v.rainfallMm = new Array(12).fill(0);
  const o = W.optimise(v, {});
  check('T10', 'Zero rain gives "no feasible plan" instead of crashing', 'feasible = false', 'feasible = ' + o.feasible + ', budget ' + W.round(o.budget, 1), o.feasible === false);
}
// T11 edge case: empty village (no people, no crops) never overdraws
{
  const v = base(); v.population = 0; W.CROP_KEYS.forEach(k => v.plan[k] = 0);
  const s = W.simulate(v, v.plan, 'drought', 10);
  check('T11', 'No people and no crops never overdraws', 'overdraft = null', String(s.overdraftMonth), s.overdraftMonth === null);
}
// T12 speed: the full search must be fast enough to feel instant
{
  const v = base(), t = Date.now(); W.optimise(v, { maxCropPct: 100 }); const ms = Date.now() - t;
  check('T12', 'Full search (5% steps, 6 crops) runs under 1 second', '< 1000 ms', ms + ' ms', ms < 1000);
}
// T13 uncertainty: less recharge must never make the overdraft LATER (sanity of the model)
{
  const v = base(), r = W.sensitivity(v, v.plan, 'normal');
  const ok = r.low !== null && r.low <= r.mid && (r.high === null || r.mid <= r.high);
  check('T13', 'Recharge -30% / +30% gives earlier / later overdraft', 'low <= mid <= high', r.low + ' <= ' + r.mid + ' <= ' + r.high, ok);
}
// T14 fixed dates: month 0 = June 2026, current plan Day Zero = May 2030
{
  const v = base(), s = W.simulate(v, v.plan, 'normal', 10);
  check('T14', 'Calendar dates', 'June 2026 / May 2030', W.calendar(0) + ' / ' + W.calendar(s.overdraftMonth), W.calendar(0) === 'June 2026' && W.calendar(s.overdraftMonth) === 'May 2030');
}
// T15 water purity: clear-looking water with arsenic 0.05 mg/L must be UNSAFE; clean sample must be SAFE
{
  const bad = W.waterQuality({ ecoli: 0, arsenic: 0.05, fluoride: 0.5, nitrate: 10, tds: 300, ph: 7.2 });
  const good = W.waterQuality({ ecoli: 0, arsenic: 0.002, fluoride: 0.5, nitrate: 10, tds: 300, ph: 7.2 });
  check('T15', 'Arsenic above 0.01 mg/L flagged, clean sample passes', 'unsafe / safe', bad.overall + ' / ' + good.overall, bad.overall === 'unsafe' && good.overall === 'safe');
}
// T16 alerts: flood scenario must create a flood alert for August 2026; normal must not
{
  const v = base();
  const f = W.alerts(v, v.plan, 'flood').filter(a => a.type === 'flood'), n = W.alerts(v, v.plan, 'normal').filter(a => a.type === 'flood');
  check('T16', 'Flood alert only in the flood scenario', '1 flood alert (August 2026) / 0', f.length + ' (' + (f[0] && f[0].when) + ') / ' + n.length, f.length === 1 && f[0].when === 'August 2026' && n.length === 0);
}
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
