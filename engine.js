/* WaterLedger engine: pure functions, no DOM. Works in the browser and in Node (for tests).
   Units: ML = megalitre = 1,000,000 litres. 1 mm of water over 1 hectare = 10 m3 = 0.01 ML. */
(function (root) {
  'use strict';

  var MM_HA_TO_ML = 0.01;
  var MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May'];

  // Crop table. waterNeed = FAO typical seasonal crop water need (mm), midpoint of the range in
  // Brouwer & Heibloem, FAO Irrigation Water Management Training Manual 3 (1986), Table 3.
  // rainUsed = how much of that the crop gets straight from rain on the field (ASSUMPTION).
  // groundwater per hectare = waterNeed - rainUsed. profit = ASSUMPTION placeholder in Rs per ha.
  var CROPS = {
    sugarcane: { name: 'Sugarcane', icon: '🎋', waterNeed: 2000, rainUsed: 300, profit: 100000, food: false },
    cotton:    { name: 'Cotton',    icon: '☁️', waterNeed: 1000, rainUsed: 300, profit: 45000,  food: false },
    soybean:   { name: 'Soybean',   icon: '🫘', waterNeed: 575,  rainUsed: 300, profit: 30000,  food: true  },
    wheat:     { name: 'Wheat',     icon: '🌾', waterNeed: 550,  rainUsed: 50,  profit: 35000,  food: true  },
    jowar:     { name: 'Jowar (sorghum)', icon: '🌿', waterNeed: 550, rainUsed: 300, profit: 22000, food: true },
    tur:       { name: 'Tur (pulses)', icon: '🟡', waterNeed: 400, rainUsed: 300, profit: 35000, food: true }
  };
  var CROP_KEYS = Object.keys(CROPS);

  // Sample village. Every number here is a labelled ASSUMPTION for the demo, not measured data.
  var SAMPLE_VILLAGE = {
    name: 'Sample village (simulated numbers)',
    catchmentHa: 2500,        // land whose rain can soak into this aquifer
    croplandHa: 600,
    population: 3000,
    litresPerPersonDay: 55,   // India Jal Jeevan Mission rural supply norm (55 L per person per day)
    rechargeFactor: 0.10,     // share of rain that reaches groundwater (ASSUMPTION; varies by rock type)
    startStorageML: 4000,     // usable groundwater in storage at the start (ASSUMPTION)
    reserveMonths: 6,         // keep at least 6 months of drinking water untouched
    rainfallMm: [130, 180, 170, 150, 60, 15, 5, 3, 5, 8, 10, 15], // Jun..May, total 751 mm
    plan: { sugarcane: 8, cotton: 15, soybean: 45, wheat: 12, jowar: 20, tur: 0 } // % of cropland
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function round(x, d) { var f = Math.pow(10, d || 0); return Math.round(x * f) / f; }

  // ---------- validation ----------
  function validate(v) {
    var errors = [];
    function num(field, label, min, max) {
      var x = v[field];
      if (typeof x !== 'number' || !isFinite(x)) errors.push(label + ' must be a number.');
      else if (x < min) errors.push(label + ' cannot be below ' + min + '.');
      else if (max !== undefined && x > max) errors.push(label + ' cannot be above ' + max + '.');
    }
    num('catchmentHa', 'Catchment area', 1);
    num('croplandHa', 'Cropland', 0);
    num('population', 'Population', 0);
    num('litresPerPersonDay', 'Litres per person per day', 0, 1000);
    num('rechargeFactor', 'Recharge factor', 0, 1);
    num('startStorageML', 'Starting storage', 0);
    num('reserveMonths', 'Reserve months', 0, 60);
    if (!Array.isArray(v.rainfallMm) || v.rainfallMm.length !== 12) errors.push('Rainfall needs 12 monthly values.');
    else v.rainfallMm.forEach(function (r, i) {
      if (typeof r !== 'number' || !isFinite(r) || r < 0) errors.push('Rainfall for ' + MONTHS[i] + ' must be 0 or more.');
    });
    if (v.croplandHa > v.catchmentHa) errors.push('Cropland cannot be bigger than the catchment.');
    var total = 0;
    CROP_KEYS.forEach(function (k) {
      var p = v.plan[k] || 0;
      if (typeof p !== 'number' || !isFinite(p) || p < 0) errors.push(CROPS[k].name + ' % must be 0 or more.');
      total += p;
    });
    if (total > 100.0001) errors.push('Crop plan adds up to ' + round(total, 1) + '%; it cannot be more than 100%.');
    return errors;
  }

  // ---------- ledger maths ----------
  function cropGroundwaterMm(k) { var c = CROPS[k]; return Math.max(0, c.waterNeed - c.rainUsed); }

  function drinkingPerMonthML(v) { return v.population * v.litresPerPersonDay * 30.4 / 1e6; }

  function cropUsePerYearML(v, plan) {
    var total = 0;
    CROP_KEYS.forEach(function (k) {
      var ha = v.croplandHa * (plan[k] || 0) / 100;
      total += ha * cropGroundwaterMm(k) * MM_HA_TO_ML;
    });
    return total;
  }

  function profitPerYear(v, plan) {
    var t = 0;
    CROP_KEYS.forEach(function (k) { t += v.croplandHa * (plan[k] || 0) / 100 * CROPS[k].profit; });
    return t;
  }

  function rechargeML(v, rainMm) { return rainMm * v.catchmentHa * v.rechargeFactor * MM_HA_TO_ML; }

  // Rain multiplier for each simulated year. 'normal' = 1 every year; 'drought' = two years at 50%.
  function scenarioMultipliers(scenario, years) {
    var m = [];
    for (var y = 0; y < years; y++) {
      if (scenario === 'drought') m.push(y < 2 ? 0.5 : 1);
      else if (scenario === 'dry') m.push(0.75);
      else if (scenario === 'flood') m.push(1); // handled per month in simulate
      else m.push(1);
    }
    return m;
  }

  // Month-by-month passbook. Crop use is spread evenly over 12 months (a simplification, see README).
  function simulate(v, plan, scenario, years) {
    years = years || 10;
    var mult = scenarioMultipliers(scenario, years);
    var drink = drinkingPerMonthML(v);
    var cropMonth = cropUsePerYearML(v, plan) / 12;
    var reserve = drink * v.reserveMonths;
    var balance = v.startStorageML;
    var rows = [], dangerMonth = null, overdraftMonth = null;
    for (var y = 0; y < years; y++) {
      for (var m = 0; m < 12; m++) {
        var i = y * 12 + m;
        var rain = v.rainfallMm[m] * mult[y] * (scenario === 'flood' && y === 0 && m === 2 ? 3 : 1); // flood: August 2026 gets 3x rain
        var dep = rechargeML(v, rain);
        var wd = drink + cropMonth;
        balance = balance + dep - wd;
        var monthsLeft = wd > 0 ? balance / wd : Infinity; // if no more rain came, months of water at today's use
        // Early warning: less than one year of current use left. Overdraft: the drinking-water reserve is touched.
        if (dangerMonth === null && balance < wd * 12 + reserve) dangerMonth = i;
        if (overdraftMonth === null && balance < reserve) overdraftMonth = i;
        rows.push({ index: i, year: y + 1, month: MONTHS[m], rainMm: rain,
          deposit: dep, withdrawal: wd, balance: balance, drinkingMonthsLeft: monthsLeft });
      }
    }
    return { rows: rows, dangerMonth: dangerMonth, overdraftMonth: overdraftMonth, reserveML: reserve,
      drinkPerMonth: drink, cropPerYear: cropMonth * 12 };
  }

  function describeMonth(i) {
    if (i === null || i === undefined) return null;
    return MONTHS[i % 12] + ' of year ' + (Math.floor(i / 12) + 1);
  }

  // ---------- crop optimiser ----------
  // Exhaustive search: every crop mix in steps of `step`% (fallow allowed) is checked.
  // Constraint: average yearly groundwater use (crops + drinking) <= average yearly recharge
  // for the chosen scenario, so storage never trends down. Optional: minimum % in food crops.
  function waterBudgetPerYear(v, scenario) {
    var years = 10, mult = scenarioMultipliers(scenario, years), rain = 0;
    v.rainfallMm.forEach(function (r) { rain += r; });
    var avg = 0; mult.forEach(function (x) { avg += x; }); avg /= years;
    return rechargeML(v, rain * avg) - drinkingPerMonthML(v) * 12;
  }

  function optimise(v, opts) {
    opts = opts || {};
    var step = opts.step || 5, minFood = opts.minFoodPct || 0, scenario = opts.scenario || 'normal';
    var maxCrop = opts.maxCropPct === undefined ? 100 : opts.maxCropPct; // portfolio rule: no single crop above this %
    var budget = waterBudgetPerYear(v, scenario);
    var n = CROP_KEYS.length, units = Math.round(100 / step);
    var best = null, checked = 0, alloc = new Array(n);
    var gw = CROP_KEYS.map(function (k) { return v.croplandHa * step / 100 * cropGroundwaterMm(k) * MM_HA_TO_ML; });
    var pr = CROP_KEYS.map(function (k) { return v.croplandHa * step / 100 * CROPS[k].profit; });
    var food = CROP_KEYS.map(function (k) { return CROPS[k].food; });
    function rec(i, left, water, profit, foodU) {
      if (water > budget + 1e-9) return;           // prune: already over budget
      if (i === n) {
        checked++;
        if (foodU * step < minFood) return;
        if (!best || profit > best.profit + 1e-9 || (Math.abs(profit - best.profit) < 1e-9 && water < best.water)) {
          best = { profit: profit, water: water, alloc: alloc.slice() };
        }
        return;
      }
      var cap = Math.min(left, Math.floor(maxCrop / step + 1e-9));
      for (var u = 0; u <= cap; u++) {
        alloc[i] = u;
        rec(i + 1, left - u, water + u * gw[i], profit + u * pr[i], foodU + (food[i] ? u : 0));
      }
    }
    if (budget >= 0) rec(0, units, 0, 0, 0);
    if (!best) return { feasible: false, budget: budget, checked: checked };
    var plan = {};
    CROP_KEYS.forEach(function (k, i) { plan[k] = best.alloc[i] * step; });
    return { feasible: true, plan: plan, profit: best.profit, water: best.water, budget: budget, checked: checked };
  }

  // The "obvious" alternative we compare against: fill land with the crop that earns most per drop.
  function greedy(v, opts) {
    opts = opts || {};
    var step = opts.step || 5, scenario = opts.scenario || 'normal';
    var maxCrop = opts.maxCropPct === undefined ? 100 : opts.maxCropPct; // same portfolio rule as optimise()
    var budget = waterBudgetPerYear(v, scenario), left = budget, land = 100, plan = {};
    CROP_KEYS.forEach(function (k) { plan[k] = 0; });
    var order = CROP_KEYS.slice().sort(function (a, b) {
      var ra = CROPS[a].profit / Math.max(1, cropGroundwaterMm(a)), rb = CROPS[b].profit / Math.max(1, cropGroundwaterMm(b));
      return rb - ra;
    });
    order.forEach(function (k) {
      var perStep = v.croplandHa * step / 100 * cropGroundwaterMm(k) * MM_HA_TO_ML;
      while (land >= step && plan[k] + step <= maxCrop + 1e-9 && left - perStep >= -1e-9) { plan[k] += step; land -= step; left -= perStep; }
    });
    return { plan: plan, profit: profitPerYear(v, plan), water: cropUsePerYearML(v, plan), budget: budget };
  }

  // ---------- uncertainty check ----------
  // The recharge factor is the most uncertain input. Re-run with it 30% lower and 30% higher
  // and report the range of overdraft months, so nobody trusts one number too much.
  function sensitivity(v, plan, scenario, spread) {
    spread = spread === undefined ? 0.3 : spread;
    function run(f) { var c = clone(v); c.rechargeFactor = v.rechargeFactor * f; return simulate(c, plan, scenario, 10).overdraftMonth; }
    return { low: run(1 - spread), mid: run(1), high: run(1 + spread), spread: spread };
  }

  // ---------- calendar dates ----------
  // Month 0 of the simulation = June 2026 (start of the 2026 monsoon season).
  var START_YEAR = 2026, CAL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  function calendar(i) {
    if (i === null || i === undefined) return null;
    var m = (5 + i) % 12, y = START_YEAR + Math.floor((5 + i) / 12);
    return CAL[m] + ' ' + y;
  }

  // ---------- water purity check (SDG 6.1: water that looks clean but isn't) ----------
  // Limits: Bureau of Indian Standards IS 10500:2012 drinking water (acceptable / permissible),
  // in line with WHO Guidelines for Drinking-water Quality. Values in mg/L unless stated.
  var QUALITY = [
    { key: 'ecoli',    name: 'E. coli (per 100 mL)', ok: 0,    max: 0,    unit: '', why: 'Faeces in the water: boil or chlorinate before drinking.' },
    { key: 'arsenic',  name: 'Arsenic',   ok: 0.01, max: 0.01, unit: 'mg/L', why: 'Long-term poisoning risk: use another source.' },
    { key: 'fluoride', name: 'Fluoride',  ok: 1.0,  max: 1.5,  unit: 'mg/L', why: 'Damages teeth and bones: use another source or a defluoridation filter.' },
    { key: 'nitrate',  name: 'Nitrate',   ok: 45,   max: 45,   unit: 'mg/L', why: 'Often from fertiliser; dangerous for babies.' },
    { key: 'tds',      name: 'Total dissolved solids', ok: 500, max: 2000, unit: 'mg/L', why: 'Salty water; above 2000 mg/L it is unfit to drink.' }
  ];
  function waterQuality(r) {
    var out = [], worst = 'safe';
    QUALITY.forEach(function (q) {
      var x = r[q.key];
      if (x === undefined || x === null || x === '' || isNaN(x)) { out.push({ q: q, status: 'not tested' }); return; }
      var st = x > q.max ? 'unsafe' : (x > q.ok ? 'caution' : 'safe');
      if (st === 'unsafe') worst = 'unsafe'; else if (st === 'caution' && worst === 'safe') worst = 'caution';
      out.push({ q: q, value: x, status: st });
    });
    if (r.ph !== undefined && r.ph !== '' && !isNaN(r.ph)) {
      var ps = (r.ph < 6.5 || r.ph > 8.5) ? 'caution' : 'safe';
      if (ps === 'caution' && worst === 'safe') worst = 'caution';
      out.push({ q: { key: 'ph', name: 'pH', ok: '6.5–8.5', unit: '', why: 'Outside 6.5–8.5 the water can corrode pipes or taste bad.' }, value: r.ph, status: ps });
    }
    return { overall: worst, items: out };
  }

  // ---------- alerts for registered villages ----------
  // Drought: early warning + Day Zero. Flood: a month with more than double its normal rain AND over 250 mm.
  // Crop: thirsty crops planned beyond the water budget (yield at risk). Quality: any unsafe reading.
  function alerts(v, plan, scenario, quality) {
    var sim = simulate(v, plan, scenario, 10), list = [];
    if (sim.dangerMonth !== null) list.push({ type: 'drought', level: 'warning', when: calendar(sim.dangerMonth),
      text: 'Less than one year of water left at today\'s use. Change the crop plan now.' });
    if (sim.overdraftMonth !== null) list.push({ type: 'drought', level: 'severe', when: calendar(sim.overdraftMonth),
      text: 'Day Zero: wells reach the drinking-water reserve.' });
    sim.rows.forEach(function (r, i) {
      var normal = v.rainfallMm[i % 12];
      if (r.rainMm > 2 * normal && r.rainMm > 250) list.push({ type: 'flood', level: 'severe', when: calendar(i),
        text: 'Flood risk: ' + round(r.rainMm) + ' mm of rain, more than double the normal ' + normal + ' mm. Move stored grain and animals to high ground.' });
    });
    var budget = waterBudgetPerYear(v, scenario), use = cropUsePerYearML(v, plan);
    if (use > budget) list.push({ type: 'crop', level: 'warning', when: calendar(0),
      text: 'Crop plan needs ' + round(use) + ' ML a year but the rain only refills ' + round(Math.max(0, budget)) + ' ML. Expect lower yields of thirsty crops in dry years.' });
    if (quality && quality.overall === 'unsafe') list.push({ type: 'quality', level: 'severe', when: 'Now',
      text: 'Drinking water failed a safety test. Do not drink it untreated.' });
    return list;
  }

  // ---------- passbook voice text ----------
  var LANG = {
    en: {
      title: 'Water passbook', balance: 'Balance', deposit: 'Rain soaked in', withdrawal: 'Used', months: "months of water left at today's use",
      say: function (r, ok) { return 'Water passbook for ' + r.month + ', year ' + r.year + '. Rain soaked in ' + round(r.deposit) +
        ' megalitres. Farms and homes used ' + round(r.withdrawal) + ' megalitres. If no more rain came, the water would last ' +
        Math.max(0, round(r.drinkingMonthsLeft)) + ' months of water left at today\'s use. ' + (ok ? 'The account is healthy.' : 'Warning: the account is running out.'); }
    },
    hi: {
      title: 'पानी की पासबुक', balance: 'बचा पानी', deposit: 'बारिश से जमा', withdrawal: 'खर्च', months: 'महीने का पानी बचा (आज के खर्च पर)',
      say: function (r, ok) { return r.month + ', साल ' + r.year + ' की पानी की पासबुक। बारिश से ' + round(r.deposit) +
        ' मेगालीटर पानी ज़मीन में जमा हुआ। खेतों और घरों ने ' + round(r.withdrawal) + ' मेगालीटर खर्च किया। अगर और बारिश न हो, तो आज के खर्च पर पानी ' +
        Math.max(0, round(r.drinkingMonthsLeft)) + ' महीने चलेगा। ' + (ok ? 'खाता ठीक है।' : 'चेतावनी: पानी खत्म हो रहा है।'); }
    },
    mr: {
      title: 'पाण्याचे पासबुक', balance: 'शिल्लक पाणी', deposit: 'पावसाने जमा', withdrawal: 'वापर', months: 'महिन्यांचे पाणी शिल्लक (आजच्या वापराने)',
      say: function (r, ok) { return r.month + ', वर्ष ' + r.year + ' चे पाण्याचे पासबुक. पावसाने ' + round(r.deposit) +
        ' मेगालिटर पाणी जमिनीत जमा झाले. शेती आणि घरांनी ' + round(r.withdrawal) + ' मेगालिटर वापरले. आणखी पाऊस न पडल्यास, आजच्या वापराने पाणी ' +
        Math.max(0, round(r.drinkingMonthsLeft)) + ' महिने पुरेल. ' + (ok ? 'खाते सुरक्षित आहे.' : 'इशारा: पाणी संपत आहे.'); }
    }
  };

  var api = { CROPS: CROPS, CROP_KEYS: CROP_KEYS, MONTHS: MONTHS, SAMPLE_VILLAGE: SAMPLE_VILLAGE, LANG: LANG,
    clone: clone, round: round, validate: validate, cropGroundwaterMm: cropGroundwaterMm,
    drinkingPerMonthML: drinkingPerMonthML, cropUsePerYearML: cropUsePerYearML, profitPerYear: profitPerYear,
    rechargeML: rechargeML, simulate: simulate, describeMonth: describeMonth, waterBudgetPerYear: waterBudgetPerYear,
    optimise: optimise, greedy: greedy, sensitivity: sensitivity,
    calendar: calendar, waterQuality: waterQuality, alerts: alerts, QUALITY: QUALITY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WL = api;
})(this);
