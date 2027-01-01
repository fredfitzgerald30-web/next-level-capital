// Private companies, funds, Wall Street firms, auctions, life events, goals and the end of a game.
"use strict";

// ---------- pre-IPO deals: private companies, only for accredited investors ----------
// Modeled, not real data: the companies are made up, and each deal's fate (shut down, bought, IPO or big IPO)
// follows rough odds for late-stage private deals. Payouts scale with how the real S&P 500 did while the money
// was locked, since IPOs pay best in strong markets. Deals come from the game's seed, so everyone in a
// multiplayer room sees the same deals and the same outcomes.
const ACCREDITED = 1e6;                 // the real SEC test: $1 million net worth (we have no home to leave out)
const DEAL_EVERY = 2, DEAL_OPEN = 6;    // a new deal every 2 months, each open for 6
const DEAL_FEE = 0.02, DEAL_CARRY = 0.2;
const DEAL_A = ["Lumen", "Harbor", "Quanta", "Bramble", "Northstar", "Cobalt", "Tidewater", "Atlas", "Juniper", "Ember", "Copperline", "Skylark", "Mosaic", "Fernway", "Pinecrest", "Arcadia", "Vela", "Orchid", "Summit", "Driftwood", "Halcyon", "Marble", "Sparrow", "Keystone"];
const DEAL_B = [["Robotics", "Robots"], ["Health", "Health tech"], ["Pay", "Payments"], ["Bio", "Biotech"], ["Power", "Clean energy"], ["Orbital", "Space"], ["Labs", "AI software"], ["Kitchens", "Food delivery"], ["Shield", "Cybersecurity"], ["Studios", "Video games"], ["Freight", "Logistics"], ["Learning", "Online school"], ["Motors", "Electric cars"]];
const STAGES = ["Series B", "Series C", "Series D", "Late stage"];
// Every company pitches itself in glowing words, so the words tell you nothing. The numbers do: strong companies tend to have faster
// sales growth, more months of cash and a founder who has done it before. None of them is a sure thing.
const DEAL_ODDS = [0.45, 0.75, 0.95];   // shut down 45%, bought 30%, IPO 20%, big IPO 5%
const PITCH = { "Robots": "Our robots pack boxes all night and never call in sick.", "Health tech": "We turn your phone into a doctor's visit.", "Payments": "Splitting a bill should take one tap, so we made it one.", "Biotech": "One shot a year could replace a pill a day.", "Clean energy": "Our panels make power even when it's cloudy.", "Space": "We launch satellites the size of a shoebox.", "AI software": "Our software reads the paperwork so your team doesn't have to.", "Food delivery": "Hot dinner at your door in 15 minutes, every time.", "Cybersecurity": "We stop hackers before they find the door.", "Video games": "Our next game is a whole world you can live in.", "Logistics": "We fill the trucks that drive home empty.", "Online school": "A great teacher for every kid, on any screen.", "Electric cars": "An electric car that costs less than a gas one." };
const FOUNDER = ["first company", "ran one before", "sold one before"];
function pitchOf(d) {
  const r = rng(G.seed * 19 + d.k * 8191 + 7); r(); r(); r();
  const q = { fail: 0, acq: 1, ipo: 2, big: 3 }[d.kind], about = () => (r() + r() + r() - 1.5) * 2;   // usually within 1 of 0, never past 3
  const growth = Math.max(-20, Math.round(([45, 60, 80, 110][q] + about() * 40) / 5) * 5), cash = Math.max(3, Math.round([12, 14, 17, 20][q] + about() * 7)), u = r(), p = [0.2, 0.3, 0.4, 0.5][q];
  return { line: PITCH[d.sector], growth, cash, founder: u < p ? 2 : u < p + 0.35 ? 1 : 0 };
}
function deal(k) {
  const r = rng(G.seed * 7 + k * 104729 + 99); r(); r();
  const a = (k * 7 + (G.seed % 24)) % DEAL_A.length, b = (k * 5 + (G.seed % 13)) % DEAL_B.length;
  const u = r(), [a1, a2, a3] = RULES >= 4 ? DEAL_ODDS : [0.2, 0.45, 0.85], kind = u < a1 ? "fail" : u < a2 ? "acq" : u < a3 ? "ipo" : "big";
  const mult = kind === "fail" ? 0 : kind === "acq" ? 0.8 + r() * 1.2 : kind === "ipo" ? 1.5 + r() * 2 : 4 + r() * 8;
  const hold = 12 + Math.floor(r() * 37);                   // 1 to 4 years after the deal closes
  const roundAt = 6 + Math.floor(r() * Math.max(1, hold - 9)), roundF = kind === "fail" ? 0.4 + r() * 0.4 : r() < 0.75 ? 1.2 + r() * 1.3 : 0.6 + r() * 0.3;
  const t0 = DEAL_EVERY * (k + 1);
  return { k, t0, close: t0 + DEAL_OPEN, name: DEAL_A[a] + " " + DEAL_B[b][0], sector: DEAL_B[b][1], stage: STAGES[Math.floor(r() * STAGES.length)], u,
    val: Math.round((0.15 + r() * r() * 6) * 20) / 20 * 1e9, min: [25000, 50000, 100000][Math.floor(r() * 3)], kind, mult, hold, roundAt, roundF };
}
const openDeals = () => { const out = []; for (let k = Math.max(0, Math.floor((G.t - DEAL_OPEN) / DEAL_EVERY)); DEAL_EVERY * (k + 1) <= G.t; k++) { const d = deal(k); if (G.t >= d.t0 && G.t < d.close) out.push(d); } return out; };
const stakeOf = k => (G.pvt || []).find(s => s.k === k);
const accredited = () => netWorth() >= ACCREDITED;
// a stake is carried at its last round's price, less the fund's 2% a year fee (taken when the company exits)
const stakeFees = s => (s.fee0 || 0) + s.amt * DEAL_FEE * Math.max(0, G.t - s.t) / 12;
function stakeValue(s) { return Math.max(0, s.amt * (s.mark || 1) - stakeFees(s)); }
function investDeal(k, amount) {
  const d = deal(k);
  if (!(G.t >= d.t0 && G.t < d.close)) return toast("That deal has closed.");
  if (!accredited()) return toast("You need a net worth over $1 million to join private deals.");
  if (G.cash < amount) return toast("Not enough pocket cash. The minimum here is " + money(d.min) + ".");
  G.cash -= amount; flow("PVT", amount);
  const s = stakeOf(k);
  if (s) { s.fee0 = (s.fee0 || 0) + s.amt * DEAL_FEE * (G.t - s.t) / 12; s.amt += amount; if (s.paid != null) s.paid += amount; s.t = G.t; } else G.pvt.push({ k, amt: amount, t: G.t, t1: G.t, mark: 1 });
  log("good", "Invested " + money(amount) + " in " + d.name + ", a private company (" + d.sector + ").");
  toast("Invested " + money(amount) + " in " + d.name + ". It's locked until the company exits.");
}
function stepDeals() {
  for (const s of (G.pvt || []).slice()) {
    const d = deal(s.k), since = G.t - d.close;
    if (since === d.roundAt) {
      s.mark = d.roundF * Math.exp(pushOn(d.sector, G.start + d.close, I()));
      log(s.mark >= 1 ? "good" : "bad", d.name + (s.mark >= 1 ? " raised money at a higher value: your stake is marked up " : " raised money at a lower value: your stake is marked down ") + pct(s.mark - 1, 0) + ".");
    }
    if (since === d.hold) {
      const e = dealEnd(d, I()), f = Math.min(3, Math.max(0.35, Math.pow(S.SPX[I()] / S.SPX[G.start + d.close], 1.2)));
      const gross = s.amt * e.mult * (e.kind === "fail" ? 0 : f), fees = stakeFees(s);
      const pay = Math.max(0, gross - DEAL_CARRY * Math.max(0, gross - s.amt) - fees), put = s.paid != null ? s.paid : s.amt;   // paid: what you bid, for a stake won at auction
      G.pvt.splice(G.pvt.indexOf(s), 1);
      G.cash += pay; flow("PVT", -pay); G.real.PVT = (G.real.PVT || 0) + pay - put;
      if (pay >= put * 5) G.flags.unicorn = true;
      const why = Math.abs(e.push) < 0.1 ? "" : " " + drvName(driverOf(d.sector)[0]) + " went " + drvMove(d.sector, G.start + d.close, I()) + " in that time, which " + (e.push > 0 ? e.kind === "fail" ? "helped, but not enough." : "helped it." : "hurt it.");
      const title = e.kind === "fail" ? d.name + " Shut Down" : e.kind === "acq" ? d.name + " Got Bought" : d.name + " Went Public";
      const text = e.kind === "fail" ? "The company ran out of money." + why + " The " + money(put) + " you put in is gone. When it was raising money it had " + pitchOf(d).cash + " months of cash left and sales growing " + pitchOf(d).growth + "% a year. Many private companies never make it, which is why these deals are only for investors who can afford the loss."
        : (e.kind === "acq" ? "A bigger company bought it." : "It sold shares to the public in an IPO.") + why + " After the fund's fees and its 20% share of the profit, your " + money(put) + " came back as " + money(pay) + " in pocket cash.";
      log(pay > put ? "good" : "bad", title + ": " + money(put) + " became " + money(pay) + ".");
      G.events.push({ kind: "info", tag: "Pre-IPO", title, text });
    }
  }
}

// companies that join the stock list later in this game are offered here first, before they list. When one lists,
// your stake turns into its shares at the listing price. Up to 4 per game, from the seed. The private price is the
// listing price divided by a seeded markup: most list well above it, about 1 in 7 lists below it.
const LIST_MAX = 4, LIST_FEE = 0.03;
function listings() {
  const r = rng(G.seed * 29 + 77); r(); r();
  const ids = idsIn("stocks").filter(id => { const L = firstIdx(id) - G.start; return L >= 36 && L < gameLen(); });
  for (let k = ids.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [ids[k], ids[j]] = [ids[j], ids[k]]; }
  return ids.slice(0, LIST_MAX).map(id => {
    const L = firstIdx(id) - G.start, t0 = Math.max(3, L - 12 - Math.floor(r() * 13)), u = r(), up = u < 0.15 ? 0.75 + r() * 0.25 : 1.3 + r() * 1.2;
    return { id, L, t0, close: Math.min(t0 + 6, L - 3), up, price: px(id, firstIdx(id)) / up, min: [25000, 50000][Math.floor(r() * 2)] };
  });
}
const listingOf = id => listings().find(d => d.id === id);
const openListings = () => listings().filter(d => G.t >= d.t0 && G.t < d.close);
const listingValue = s => s.sh * listingOf(s.id).price;
function investListing(id, amount) {
  const d = listingOf(id);
  if (!d || !(G.t >= d.t0 && G.t < d.close)) return toast("That deal has closed.");
  if (!accredited()) return toast("You need a net worth over $1 million to join private deals.");
  if (G.cash < amount) return toast("Not enough pocket cash. The minimum here is " + money(d.min) + ".");
  G.cash -= amount; flow(id, amount);
  const s = G.ipo.find(x => x.id === id) || (G.ipo.push({ id, amt: 0, sh: 0, t: G.t }), G.ipo[G.ipo.length - 1]);
  s.amt += amount; s.sh += amount * (1 - LIST_FEE) / d.price;
  log("good", "Invested " + money(amount) + " in " + INSTR[id].name + " before it lists on the stock market.");
  toast("Invested " + money(amount) + " in " + INSTR[id].name + ". Your stake turns into shares when it lists.");
}
function stepListings() {
  for (const s of (G.ipo || []).slice()) {
    const d = listingOf(s.id); if (!d || G.t < d.L || !available(s.id)) continue;
    G.ipo.splice(G.ipo.indexOf(s), 1);
    // whole shares go into the stock; the leftover fraction of a share is paid out in cash
    const n = Math.floor(s.sh + 1e-9), frac = (s.sh - n) * px(s.id), p = G.pos[s.id] || (G.pos[s.id] = { units: 0, cost: 0 });
    p.units += n; p.cost += s.amt * n / s.sh; G.cash += frac; flow(s.id, -frac);
    const v = s.sh * px(s.id), x = v / s.amt, nm = INSTR[s.id].name;
    if (x >= 5) G.flags.unicorn = true;
    log(x >= 1 ? "good" : "bad", nm + " listed on the stock market. Your " + money(s.amt) + " stake became " + n.toLocaleString("en-US") + " shares worth " + money(v) + ".");
    G.events.push({ kind: "info", tag: "Pre-IPO", title: nm + " Went Public", text: "It listed on the stock market at $" + price(px(s.id)) + " a share, " + (d.up >= 1 ? d.up.toFixed(1) + "× the private price you paid. " : "below the private price you paid. ") + "Your " + money(s.amt) + " is now " + n.toLocaleString("en-US") + " shares worth " + money(v) + ", and they're in Individual Stocks, where you can hold them or sell." });
  }
}

// ---------- firms: VC and private equity funds, a quant hedge fund, an investment bank ----------
// More bonus opportunities, each opening the first time net worth passes its bar. Like the pre-IPO deals, every
// made-up fund and bank comes from the game's seed, so a multiplayer room shares them.
const QUALIFIED = 2.2e6;   // the SEC's "qualified client" test: hedge funds may charge these investors a share of profits
const ROMAN = ["II", "III", "IV", "V", "VI", "VII"];

// VC and PE funds: you commit an amount, the fund calls it in pieces, invests it, and pays it back years later.
// Each fund's skill (its multiple before the market's part) comes from the seed; the market's part is the real S&P 500.
const FUNDS = {
  vc: { label: "Venture capital", offset: 0, min: 100000, calls: [0.25, 0.25, 0.25, 0.25], life: 120, distFrom: 60, beta: 1.2, dip: 0.15, suffix: "Ventures",
    names: ["Lantern", "Foxglove", "Wildflower", "Kestrel", "Seedling", "Northpoint", "Bluebird", "Sparkhill"],
    focus: ["early-stage software", "health startups", "climate tech", "consumer apps", "robotics startups", "money apps"] },
  pe: { label: "Private equity", offset: 6, min: 200000, calls: [0.4, 0.3, 0.3], life: 96, distFrom: 48, beta: 1.3, dip: 0.08, suffix: "Capital Partners",
    names: ["Oakhaven", "Hollis Park", "Redcliff", "Bellwether", "Tamarack", "Westmoor", "Cobblestone", "Larchmont"],
    focus: ["factories and suppliers", "restaurant chains", "software companies", "healthcare services", "consumer brands", "trucking and warehouses"] },
  pc: { label: "Private credit", offset: 3, min: 100000, calls: [0.5, 0.5], life: 60, distFrom: 6, beta: 0.3, dip: 0.02, suffix: "Credit Fund",
    names: ["Stonebridge", "Ironwood", "Harbor Light", "Cedar Point", "Fairhaven", "Silverline", "Riverbend", "Crestview"],
    focus: ["loans to mid-size companies", "loans to software companies", "real estate loans", "equipment loans", "loans to restaurant chains", "loans to hospitals"] },
};
const FUND_EVERY = 12, FUND_OPEN = 9;   // each kind raises a new fund every year and takes money for 9 months
function fundOffer(kind, k) {
  const F = FUNDS[kind], r = rng(G.seed * 13 + k * 7919 + { vc: 31, pe: 57, pc: 83 }[kind] * 104729); r(); r();
  const u = r();
  const A = kind === "vc"
    ? (u < 0.35 ? 0.25 + r() * 0.45 : u < 0.65 ? 0.7 + r() * 0.4 : u < 0.85 ? 1.1 + r() * 0.7 : u < 0.97 ? 1.8 + r() * 1.4 : 4 + r() * 4)
    : kind === "pe" ? (u < 0.2 ? 0.5 + r() * 0.3 : u < 0.7 ? 0.8 + r() * 0.3 : u < 0.95 ? 1.1 + r() * 0.3 : 1.4 + r() * 0.6)
    : (u < 0.12 ? 1.0 + r() * 0.2 : u < 0.8 ? 1.4 + r() * 0.2 : 1.6 + r() * 0.2);   // private credit: steady unless borrowers default
  const t0 = F.offset + FUND_EVERY * k, n = (k + G.seed) % F.names.length;
  return { kind, k, t0, close: t0 + FUND_OPEN, A, name: F.names[n] + " " + F.suffix + " " + ROMAN[Math.floor(r() * ROMAN.length)],
    focus: F.focus[Math.floor(r() * F.focus.length)], size: Math.round((kind === "vc" ? 0.15 + r() * 0.6 : kind === "pe" ? 0.5 + r() * 3.5 : 0.3 + r() * 1.5) * 20) / 20 * 1e9 };
}
function openFunds() {
  const out = [];
  for (const kind in FUNDS) for (let k = Math.max(0, Math.floor((G.t - FUNDS[kind].offset - FUND_OPEN) / FUND_EVERY)); FUNDS[kind].offset + FUND_EVERY * k <= G.t; k++) {
    const f = fundOffer(kind, k); if (G.t >= f.t0 && G.t < f.close) out.push(f);
  }
  return out;
}
const fundOf = f => fundOffer(f.kind, f.k);
// the J-curve: fees and early write-downs first, then the fund's skill shows up as its companies grow and sell
function jcurve(d, age) {
  const F = FUNDS[d.kind], a = Math.max(0, age);
  const early = F.dip * Math.min(1, a / 24) * Math.max(0, 1 - Math.max(0, a - 24) / 36);
  const x = Math.min(1, Math.max(0, (a - 24) / (F.life - 36))), rise = (d.A - 1) * x * x * (3 - 2 * x);
  return Math.max(0.05, 1 - early + rise);
}
function fundNav(f, d = fundOf(f)) { return f.called ? f.scale * f.called * jcurve(d, G.t - d.t0) * Math.pow(S.SPX[I()] / f.basis, FUNDS[f.kind].beta) : 0; }
function callCapital(f, amt) { f.basis = Math.exp(((f.called ? Math.log(f.basis) * f.called : 0) + Math.log(S.SPX[I()]) * amt) / (f.called + amt)); f.called += amt; }
const callsDue = (d, age) => FUNDS[d.kind].calls.filter((c, j) => j === 0 || 6 * j <= age).length;
function commitFund(kind, k, amount) {
  const d = fundOffer(kind, k), F = FUNDS[kind];
  if (!(G.t >= d.t0 && G.t < d.close)) return toast("That fund has stopped taking money.");
  if (!accredited()) return toast("You need a net worth over $1 million to join private funds.");
  if (G.funds.some(f => f.kind === kind && f.k === k)) return toast("You're already in this fund.");
  const n = callsDue(d, G.t - d.t0), due = amount * F.calls.slice(0, n).reduce((a, c) => a + c, 0);
  if (G.cash < due) return toast("The first capital call is " + money(due) + ". You need that much pocket cash.");
  const f = { kind, k, commit: amount, called: 0, basis: 1, scale: 1, paid: 0, n };
  G.cash -= due; flow("FUND_" + kind, due); callCapital(f, due); G.funds.push(f);
  log("good", "Committed " + money(amount) + " to " + d.name + ". It called " + money(due) + " now" + (n < F.calls.length ? " and will call the rest over the next " + compactYears(6 * (F.calls.length - 1) - (G.t - d.t0)) : "") + ".");
  toast("Committed " + money(amount) + " to " + d.name + ". " + money(due) + " was called now.");
  checkAch();
}
function stepFunds() {
  for (const f of G.funds.slice()) {
    const d = fundOf(f), F = FUNDS[f.kind], age = G.t - d.t0;
    if (f.n < F.calls.length && age >= 6 * f.n) {
      const amt = f.commit * F.calls[f.n]; f.n++;
      flow("FUND_" + f.kind, amt); raiseCash(amt, "a capital call from " + d.name); callCapital(f, amt);
      log("market", d.name + " made a capital call: " + money(amt) + " of your commitment came out of your pocket cash.");
    }
    if (age >= F.distFrom && (age - F.distFrom) % 6 === 0) {
      const q = 1 / ((F.life - age) / 6 + 1), pay = fundNav(f, d) * Math.min(1, q);
      G.cash += pay; flow("FUND_" + f.kind, -pay); f.paid += pay; f.scale *= 1 - Math.min(1, q);
      if (q < 1) { log("good", d.name + " sold some companies and paid you back " + money(pay) + "."); continue; }
      G.funds.splice(G.funds.indexOf(f), 1);
      const x = f.paid / f.called; G.real.FUND = (G.real.FUND || 0) + f.paid - f.called;
      if (x >= 2) G.flags.topq = true;
      G.events.push({ kind: "info", tag: F.label, title: d.name + " Wrapped Up", text: "Over " + F.life / 12 + " years the fund turned the " + money(f.called) + " you paid in into " + money(f.paid) + ", " + x.toFixed(2) + "× after its fees. "
        + (f.kind === "pc" ? (x >= 1.2 ? "Lending paid steady interest, and the borrowers paid it back." : "Some of the fund's borrowers couldn't pay back their loans.") : x >= 2 ? "That's a top fund: most never double their money." : x >= 1 ? "A profit, but compare it with what the index fund would have done with the same money." : f.kind === "vc" ? "Most venture funds lose to the stock market. A few great ones make up for the rest, and nobody knows in advance which." : "Even professional buyers of companies have bad years.") });
      log(x >= 1 ? "good" : "bad", d.name + " wrapped up: " + money(f.called) + " became " + money(f.paid) + ".");
    }
  }
}

// a quant hedge fund: trend-following on the game's real monthly prices (stocks, bonds, metals, energy, crops).
// Each month it holds whatever has been rising over the last 3, 6 and 12 months and shorts whatever has been falling,
// sized so that wild markets get smaller bets. Fees: 2% a year and 20% of new profits.
const QF_ASSETS = ["SPX", "BOND", "GOLD", "SILVER", "COPPER", "OIL", "NATGAS", "CORN", "WHEAT", "SOY", "SUGAR", "COFFEE"];
function quantSeries() {
  const nav = new Array(M).fill(null); let n = 100, hwm = 100;
  for (let i = 14; i < M; i++) {
    let r = 0, k = 0;
    for (const id of QF_ASSETS) {
      const s = S[id]; if (s[i] == null || s[i - 14] == null) continue;
      const sig = (Math.sign(s[i - 1] / s[i - 13] - 1) + Math.sign(s[i - 1] / s[i - 7] - 1) + Math.sign(s[i - 1] / s[i - 4] - 1)) / 3;
      const rr = []; for (let j = i - 12; j < i; j++) rr.push(s[j] / s[j - 1] - 1);
      const m = rr.reduce((a, b) => a + b, 0) / 12, vol = Math.sqrt(rr.reduce((a, b) => a + (b - m) * (b - m), 0) / 11);
      r += sig * Math.min(3, 0.03 / Math.max(vol, 0.005)) * (s[i] / s[i - 1] - 1); k++;
    }
    let g = n * (1 + 2 * r / k + savRate[i - 1] / 12 - 0.02 / 12);
    if (g > hwm) { g -= 0.2 * (g - hwm); hwm = g; }
    n = g; nav[i] = n;
  }
  setSeries("QNT", nav);
}
quantSeries(); REDERIVE.push(quantSeries);
const QF_NAMES = ["Vector Point Systematic", "Lambda Ridge Partners", "Signal Grove Capital", "Quartz Hill Systematic"];
const qfName = () => QF_NAMES[G.seed % QF_NAMES.length];
const qualified = () => netWorth() >= QUALIFIED;

// three more hedge funds, each a fixed rule run on the game's real monthly data, with the same 2% and 20% fees
function hedgeNav(ret) {
  const nav = new Array(M).fill(null); let n = 100, hwm = 100;
  for (let i = 14; i < M; i++) { let g = n * (1 + ret(i) - 0.02 / 12); if (g > hwm) { g -= 0.2 * (g - hwm); hwm = g; } n = g; nav[i] = n; }
  return nav;
}
const ALL_STOCKS = Object.keys(INSTR).filter(id => INSTR[id].group === "stocks");
const mret = (id, i) => withDivs(id)[i] / withDivs(id)[i - 1] - 1;
// long/short: puts 80% in the 8 stocks that rose most over the past year (not counting last month) and shorts the same amount of the S&P 500
function hedgeSeries() {
setSeries("HLS", hedgeNav(i => {
  const c = ALL_STOCKS.filter(id => S[id][i] != null && S[id][i - 13] != null).map(id => [withDivs(id)[i - 1] / withDivs(id)[i - 13], mret(id, i)]).sort((a, b) => b[0] - a[0]).slice(0, 8);
  return 0.8 * (c.length ? c.reduce((a, x) => a + x[1], 0) / c.length : 0) - 0.8 * mret("SPX", i) + 0.8 * savRate[i - 1] / 12;
}));
// global macro: stocks while the S&P is above its 10-month average, bonds while rates are falling, gold when prices or fear run hot, oil with its trend
setSeries("HMAC", hedgeNav(i => {
  let avg = 0; for (let j = i - 10; j < i; j++) avg += S.SPXPX[j] / 10;
  const eq = S.SPXPX[i - 1] > avg ? 0.5 : -0.3, bd = S.Y10[i - 1] < S.Y10[i - 7] ? 0.6 : -0.3;
  const gd = S.CPI[i - 1] / S.CPI[i - 13] - 1 > 0.03 || S.VIX[i - 1] > 25 ? 0.3 : 0, ol = Math.sign(S.OIL[i - 1] / S.OIL[i - 7] - 1) * 0.2;
  return eq * mret("SPX", i) + bd * mret("BOND", i) + gd * mret("GOLD", i) + ol * mret("OIL", i) + savRate[i - 1] / 12;
}));
// selling insurance: every month it sells S&P 500 put options 5% below the market, priced off the real VIX, at 2x its money.
// Steady income in calm years; a crash hands it the bill.
setSeries("HVOL", hedgeNav(i => {
  const S0 = S.SPXPX[i - 1], K = S0 * 0.95, prem = bs(S0, K, 1 / 12, S.Y10[i - 1] / 100, S.VIX[i - 1] / 100, "put");
  return 2 * (prem - Math.max(0, K - S.SPXPX[i])) / S0 + savRate[i - 1] / 12;
}));
}
hedgeSeries(); REDERIVE.push(hedgeSeries);
const HEDGE = {
  qf: { nav: "QNT", style: "Quant · follows trends", names: QF_NAMES },
  ls: { nav: "HLS", style: "Long/short stocks", names: ["Bramwell Long/Short", "Kingsfold Equity Partners", "Ashcombe Capital", "Ridgeway Equity Fund"] },
  mac: { nav: "HMAC", style: "Global macro · rates, gold, oil", names: ["Meridian Macro", "Tidemark Global", "Compass Rose Macro", "Northgate Global"] },
  vol: { nav: "HVOL", style: "Sells market insurance", names: ["Steady Harbor Income", "Calm Water Partners", "Premium Point Capital", "Low Tide Volatility"] },
};
const hfState = id => id === "qf" ? G.qf : ((G.hf || (G.hf = {}))[id] || (G.hf[id] = { units: 0, cost: 0, redeem: false }));
const hfName = id => id === "qf" ? qfName() : HEDGE[id].names[(G.seed >> 2) % HEDGE[id].names.length];
const hfNav = (id, i = I()) => S[HEDGE[id].nav][i];
const hfValue = id => hfState(id).units * hfNav(id);
const HEDGE_MIN = 100000, FIRM_MIN = 250000;   // the least a hedge fund or a partnership takes
function hfBuy(id, amount) {
  if (!qualified()) return toast("You need a net worth over $2.2 million to join a hedge fund.");
  if (G.cash < amount) return toast("Not enough pocket cash.");
  const st = hfState(id); if (st.redeem) return toast("You've asked to cash out. Wait until that's paid.");
  G.cash -= amount; flow("H_" + id, amount); st.units += amount / hfNav(id); st.cost += amount;
  log("good", "Invested " + money(amount) + " in " + hfName(id) + ", a hedge fund."); toast("Invested " + money(amount) + " in " + hfName(id) + ".");
}
function hfRedeem(id) { const st = hfState(id); if (!st.units) return; st.redeem = true; toast("You'll be paid out when this quarter ends."); log("market", "Asked " + hfName(id) + " to cash out your stake at the end of the quarter."); }

// an investment bank: its value swings harder than the stock market, and every quarter the partners split
// the deal fees, which run hot when markets are calm and rising and dry up in a panic
const IBV = [];
REDERIVE.push(() => refill(IBV, S.SPXPX.map((p, i) => 100 * Math.pow(p / S.SPXPX[0], 1.3) * Math.exp(-0.02 * i / 12))));
const IB_NAMES = ["Ashford & Lane", "Corbel Hart & Co.", "Whitcombe Brothers", "Halden Rowe & Co."];
const ibName = () => IB_NAMES[(G.seed >> 3) % IB_NAMES.length];
function dealFlow(i = I()) { const r12 = S.SPXPX[i] / S.SPXPX[i - 12] - 1; return Math.min(2.5, Math.max(0.1, 1 + 2 * r12 - (S.VIX[i] - 20) / 30)); }
// more firms that take partners: an asset manager (fees on the money it runs, so it follows the market), a trading firm
// (makes the most when markets are wild) and a private bank (earns more on its loans when rates are high)
const AMV = [], TFV = [], PBV = [];
REDERIVE.push(() => {
  refill(AMV, S.SPXPX.map((p, i) => 100 * (p / S.SPXPX[0]) * Math.exp(-0.01 * i / 12)));
  let v = 100; refill(TFV, S.VIX.map((x, i) => i ? (v *= 1 + Math.min(0.03, Math.max(-0.02, 0.001 + 0.006 * (x - 18) / 10))) : v));
  refill(PBV, S.SPXPX.map((p, i) => 100 * Math.pow(p / S.SPXPX[0], 0.8) * Math.exp(-0.005 * i / 12)));
});
const FIRMS = {
  ib: { kind: "Investment bank", val: IBV, names: IB_NAMES, pay: i => 0.015 * dealFlow(i) },
  am: { kind: "Asset manager", val: AMV, names: ["Larkspur Asset Management", "Pemberton Investors", "Granary Hill Advisors", "Clearwater Asset Partners"], pay: () => 0.011 },
  tf: { kind: "Trading firm", val: TFV, names: ["Quickline Trading", "Ticker & Tape Markets", "Bellhop Securities", "Fastlane Market Makers"], pay: i => 0.004 + 0.006 * Math.min(2.5, S.VIX[i] / 20) },
  pb: { kind: "Private bank", val: PBV, names: ["Ravensworth Private Bank", "Hollingsworth & Pyle", "Old Mill Trust Co.", "Kensal Private Bank"], pay: i => 0.002 + S.Y10[i] / 100 / 8 },
};
const firmState = id => id === "ib" ? G.ib : ((G.firms || (G.firms = {}))[id] || (G.firms[id] = { units: 0, cost: 0, paid: 0 }));
const firmName = id => id === "ib" ? ibName() : FIRMS[id].names[(G.seed >> 4) % FIRMS[id].names.length];
const firmValue = id => firmState(id).units * FIRMS[id].val[I()];
function firmBuy(id, amount) {
  if (!qualified()) return toast("You need a net worth over $2.2 million to become a partner.");
  if (G.cash < amount) return toast("Not enough pocket cash.");
  const st = firmState(id); G.cash -= amount; flow("F_" + id, amount); st.units += amount / FIRMS[id].val[I()]; st.cost += amount;
  log("good", "Bought a " + money(amount) + " partner stake in " + firmName(id) + ", " + (/^[AEIOU]/.test(FIRMS[id].kind) ? "an " : "a ") + FIRMS[id].kind.toLowerCase() + "."); toast("You're a partner at " + firmName(id) + ".");
}
function firmSell(id) {
  const st = firmState(id); if (!st.units) return; const pay = firmValue(id) * 0.9;
  G.cash += pay; flow("F_" + id, -pay); G.real["F_" + id] = (G.real["F_" + id] || 0) + pay - st.cost; st.units = 0; st.cost = 0;
  log("market", "Left the " + firmName(id) + " partnership. Leaving partners are bought out at 90%: " + money(pay) + "."); toast("Sold your partner stake for " + money(pay) + ".");
}

// the month turns: hedge fund cash-outs and bank payouts at quarter end
function stepFirms() {
  stepFunds();
  if (G.t % 3 === 0) {
    for (const id in HEDGE) {
      const st = hfState(id); if (!st.redeem || !st.units) continue;
      const pay = hfValue(id); G.cash += pay; flow("H_" + id, -pay); G.real["H_" + id] = (G.real["H_" + id] || 0) + pay - st.cost;
      log(pay >= st.cost ? "good" : "bad", hfName(id) + " paid out your stake at quarter end: " + money(pay) + " on " + money(st.cost) + " put in.");
      Object.assign(st, { units: 0, cost: 0, redeem: false });
    }
    for (const id in FIRMS) {
      const st = firmState(id); if (!st.units) continue;
      const pay = firmValue(id) * FIRMS[id].pay(I()); G.cash += pay; flow("F_" + id, -pay); st.paid = (st.paid || 0) + pay;
      const f = id === "ib" ? dealFlow() : 1;
      log(f >= 1 ? "good" : "market", "Partner payout from " + firmName(id) + ": " + money(pay) + (id === "ib" && f >= 1.6 ? ". Deals are booming." : id === "ib" && f < 0.5 ? ". Hardly anyone is doing deals right now." : "."));
    }
  }
}
// ---------- auctions: a big stake goes to the highest bidder ----------
// Every 18 months from month 30, an auction runs for 6 months (30 seconds of play). The lot is a large allocation in a pre-IPO
// deal, for accredited investors only. Outside investors bid too,
// up to a secret limit between 85% and 125% of what the lot is worth, and they always go 5% over the best player
// until they hit it. Beat their limit and the lot is yours at your bid, even if that's more than it's worth: the
// winner's curse. Your bid is held out of your cash while you lead and handed back when someone outbids you.
// In a multiplayer room the bids live on the game server (AUC_ROOM, set in friends.js), so everyone sees one auction.
const AUC_FIRST = 30, AUC_EVERY = 18, AUC_LEN = 6, AUC_STEP = 1.05;
let AUC_ROOM = null;   // multiplayer: { bids(a) -> [{ who: "me" | player id, name, amt }] best first }
const roundBid = v => Math.ceil(v / 1000 - 1e-9) * 1000;
function auction(n) {
  const r = rng(G.seed * 13 + n * 3571 + 41); r(); r();
  const t0 = AUC_FIRST + n * AUC_EVERY, d = deal(t0 / DEAL_EVERY - 1);   // the deal that opens the month the auction does
  const a = { n, t0, close: t0 + AUC_LEN, item: "auc:" + n, k: d.k, F: d.min * 8, name: compact(d.min * 8) + " stake in " + d.name, sub: d.sector + " · " + d.stage + " · pre-IPO", need: ACCREDITED };
  a.mood = bidMood(G.start + t0); a.open = roundBid(a.F * 0.8 * a.mood); a.limit = a.F * (0.85 + 0.4 * r()) * a.mood;
  return a;
}
// the auction running now, or the one that just closed (for 6 months after, so its result stays on the board)
function auctionNow() {
  const n = Math.floor((G.t - AUC_FIRST) / AUC_EVERY);
  if (n < 0) return null;
  const a = auction(n); return a.t0 + AUC_LEN + 6 > G.t && a.close <= gameLen() ? a : null;
}
const aucOpen = a => G.t >= a.t0 && G.t < a.close;
const aucMine = a => G.auc[a.n] || (G.auc[a.n] = { bid: 0, held: 0 });
function aucStanding(a) {
  const bids = AUC_ROOM ? AUC_ROOM.bids(a) : aucMine(a).bid ? [{ who: "me", name: "You", amt: aucMine(a).bid }] : [];
  const top = bids[0] || null, ph = top ? top.amt : 0;
  const out = ph < a.limit ? Math.min(a.limit, Math.max(a.open, roundBid(ph * AUC_STEP))) : null;   // null: the outside investors dropped out
  const lead = out != null ? { who: "out", name: "Outside investors", amt: out } : top;
  return { bids, lead, next: Math.max(a.open, roundBid(lead.amt * AUC_STEP)) };
}
// hold the leader's bid out of your cash; give it back when someone else leads. Returns true if you were just outbid.
function aucHold(a, st) {
  const s = aucMine(a); if (s.done) return false;
  const want = st.lead.who === "me" ? st.lead.amt : 0, was = s.held;
  if (want !== s.held) { G.cash -= want - s.held; s.held = want; }
  return was > 0 && want === 0;
}
function aucBid(a, amount) {
  const s = aucMine(a), st = aucStanding(a);
  if (!aucOpen(a)) return toast("This auction has closed."), false;
  if (netWorth() < a.need) return toast("You need a net worth over " + compact(a.need) + " to bid."), false;
  if (amount < st.next) return toast("The next bid has to be at least " + money(st.next) + "."), false;
  if (G.cash + s.held < amount) return toast("Not enough pocket cash to back that bid."), false;
  s.bid = amount;
  return true;
}
function aucSettle(a, st) {
  const s = aucMine(a); if (s.done) return; s.done = true;
  if (st.lead.who === "me") {
    const paid = st.lead.amt; G.cash -= paid - s.held; s.held = 0; s.won = paid; flow("PVT", paid);
    const x = stakeOf(a.k);
    if (x) { x.fee0 = (x.fee0 || 0) + x.amt * DEAL_FEE * (G.t - x.t) / 12; x.paid = (x.paid != null ? x.paid : x.amt) + paid; x.amt += a.F; x.t = G.t; }
    else G.pvt.push({ k: a.k, amt: a.F, paid, t: G.t, t1: G.t, mark: 1 });
    const diff = paid / a.F - 1;
    log(diff > 0 ? "market" : "good", "You won the auction for " + a.name + " with a bid of " + money(paid) + ".");
    G.events.push({ kind: "info", tag: "Auction", title: "You Won the Auction", text: "The " + a.name + " is yours for " + money(paid) + ". It was worth about " + money(a.F) + ", so you paid "
      + (Math.abs(diff) < 0.005 ? "about what it's worth." : diff > 0 ? pct(diff, 0).slice(1) + " more than it's worth. Winning by overpaying is called the winner's curse." : pct(-diff, 0).slice(1) + " less than it's worth. A bargain.") });
    G.flags.auction = true;
  } else {
    if (s.held) { G.cash += s.held; s.held = 0; }
    if (s.bid) log("market", st.lead.name + " won the auction for " + a.name + " at " + money(st.lead.amt) + ". Your money is back in your pocket cash.");
  }
}
// single player: the outside investors answer each bid at once, and the auction settles when the month turns past its close
function stepAuctions() {
  if (AUC_ROOM) return;   // a room settles from the game server (aucSync, in friends.js)
  for (let n = Math.floor((G.t - AUC_FIRST) / AUC_EVERY); n >= Math.max(0, Math.floor((G.t - AUC_FIRST) / AUC_EVERY) - 1); n--) {
    const a = auction(n); if (a.t0 > G.t || aucMine(a).done) continue;
    const st = aucStanding(a); if (G.t >= a.close) aucSettle(a, st); else aucHold(a, st);
  }
}

const firmsValue = () => G.funds.reduce((a, f) => a + fundNav(f), 0) + Object.keys(HEDGE).reduce((a, id) => a + hfValue(id), 0) + Object.keys(FIRMS).reduce((a, id) => a + firmValue(id), 0);

const EVENTS = [
  { p: 0.010, title: "Car Trouble", text: "Your car needs a new transmission.", cost: 1800 },
  { p: 0.008, title: "Hospital Bill", text: "A trip to the emergency room leaves you with a medical bill.", cost: 2500 },
  { p: 0.010, title: "Laptop Crash", text: "Your laptop dies the night before a deadline.", cost: 1100 },
  { p: 0.008, title: "Lost Luggage", text: "The airline lost your suitcase, and you have a week of meetings ahead. You need clothes today.", cost: 600 },
  { p: 0.008, title: "Vet Visit", text: "Your dog ate a sock. The vet got it out, and the bill is not small.", cost: 900 },
  { p: 0.006, title: "Destination Wedding", text: "Your best friend is getting married on a beach. Flights, hotel and a gift add up.", cost: 1600 },
  { p: 0.006, title: "Moving Day", text: "Your landlord sells the building, so you have to move: deposit, truck and boxes.", cost: 2200 },
  { p: 0.006, title: "You Got a Raise", text: "Your boss noticed your hard work. Every paycheck goes up 10%.", raise: 0.10, boom: 0.006, notInRecession: true,
    news: { boom: "Business is booming, so your boss can finally pay you more. Every paycheck goes up 10%." } },
  { p: 0.008, title: "Year-End Bonus", text: "The company had a great year and shares it with you.", gain: 3000, boom: 0.012, notInRecession: true,
    news: { boom: "The booming economy gave your company a record year, and it shares some with you." } },
  { p: 0.006, title: "Tax Refund", text: "You overpaid your taxes last year, so the government sends some back.", gain: 1200 },
  { p: 0.006, title: "Garage Sale", text: "You clear out the garage. An old guitar sells for far more than you expected.", gain: 800 },
  { p: 0.004, title: "Fuel Prices Bite", text: "Filling the car and heating your home cost more than you planned for.", cost: 700, fuel: 0.03, rules: 5,
    news: { fuel: "Oil and gas prices have jumped, and so have the bills for your car and your heating." } },
  { p: 0.0015, title: "Inheritance", text: "A great-aunt you barely knew left you something in her will.", gain: 15000, once: "inherit" },
  { p: 0.006, title: "You're Engaged", text: "You set a date and start booking. The hall, the food and the band all want a deposit.", cost: 9000, once: "wedding", minT: 24 },
  { p: 0.005, title: "New Baby", text: "A new baby joins the family. Diapers aren't cheap: every paycheck drops by $500.", baby: 500, once: "baby", minT: 36 },
  { p: 0.004, title: "Laid Off", text: "Your company cuts jobs and yours is one of them. You'll miss your next paycheck.", layoff: 6, recession: 0.03,
    news: { recession: "The recession in the news reaches your office. Your company cuts jobs and yours is one of them. You'll miss your next paycheck." } },
  { p: 0.010, title: "Storm Damage", text: "A storm tears the roof off your rental house.", cost: 7000, needsProp: true, storm: 0.08,
    news: { storm: "The disaster in the news hits close to home: it tears the roof off your rental house." } },
  { p: 0.015, title: "Empty Rental", text: "Your tenant moves out. No rent comes in for 2 months while you find a new one.", vacancy: 2, needsProp: true, homesDown: 0.02,
    news: { homesDown: "With the housing market slumping, your tenant moves out and nobody is looking to rent. No rent comes in for 2 months." } },
];
// what an unpaid bill is for, as it reads in "Bill due: $1,100 for ..."
const BILL_FOR = { "Car Trouble": "your car repair", "Hospital Bill": "your hospital visit", "Laptop Crash": "a new laptop", "Lost Luggage": "clothes for your trip", "Vet Visit": "the vet", "Destination Wedding": "your friend's wedding", "Moving Day": "your move", "Fuel Prices Bite": "higher fuel prices", "You're Engaged": "your wedding", "Storm Damage": "your roof repair" };
const EVENT_RATE = 0.6;   // a life event roughly every game year and a half
// the economy in the news changes the odds: layoffs in a recession, raises and bonuses in a boom (never in a recession),
// storm damage after a disaster story and empty rentals while home prices fall
function lifeEvent(rnd) {
  const r = rnd(), i = I(); let acc = 0;
  let hy = 0, hn = 0; for (const c0 of CITIES) { const s = S[c0.id]; if (s[i] != null && s[i - 12]) { hy += s[i] / s[i - 12] - 1; hn++; } }
  const now = { recession: inRecession(i), boom: S.SPX[i] / S.SPX[Math.max(0, i - 12)] - 1 > 0.2, storm: G.newsMem && G.newsMem.storm != null && G.t - G.newsMem.storm <= 6, homesDown: hn > 0 && hy / hn < -0.05, fuel: chgOver("OIL", 12) > 0.25 || chgOver("NATGAS", 12) > 0.4 };
  for (let e of EVENTS) {
    if (e.once && G.flags[e.once] || e.rules > RULES) continue;
    if (e.minT && G.t < e.minT) continue;
    if (e.needsProp && !G.props.length) continue;
    if (e.layoff && G.layoff) continue;
    if (e.notInRecession && now.recession) continue;
    const why = ["recession", "boom", "storm", "homesDown", "fuel"].find(k => e[k] && now[k]);
    acc += EVENT_RATE * (e.p + (why ? e[why] : 0));
    if (r >= acc) continue;
    if (why && e.news && e.news[why]) e = Object.assign({}, e, { text: e.news[why] });
    if (e.once) G.flags[e.once] = true;
    if (e.cost) {
      if (RULES >= 5) e = Object.assign({}, e, { cost: billNow(e.cost) });
      if (!e.needsProp) roboPay(e.cost); else flow("RE", e.cost);
      G.events.push({ kind: "bill", title: e.title, text: e.text, amount: e.cost });
      log("life", e.title + ": " + e.text + " Cost: " + money(e.cost) + ".");
    } else if (e.gain) {
      G.robo.cash += e.gain;
      G.events.push({ kind: "gain", title: e.title, text: e.text, amount: e.gain });
      log("life", e.title + ": " + e.text + " +" + money(e.gain) + ".");
    } else {
      if (e.raise) G.pocket = Math.round(G.pocket * (1 + e.raise));
      if (e.baby) G.pocket = Math.max(1000, G.pocket - e.baby);
      if (e.layoff) G.layoff = e.layoff;
      if (e.vacancy) G.props[Math.floor(rnd() * G.props.length)].vacant = e.vacancy;
      G.events.push({ kind: "info", title: e.title, text: e.text });
      log("life", e.title + ": " + e.text);
    }
    return;
  }
}
function resolveEvent(how) {
  const e = G.events[0]; if (!e) return;
  if (e.kind === "bill") {
    if (how === "pay") { if (G.cash < e.amount) return toast("Not enough pocket cash."); G.cash -= e.amount; G.flags.paidBill = true; toast("Paid " + money(e.amount) + " from your pocket cash."); }
    else G.bill = G.bill ? { amount: G.bill.amount + e.amount, title: "your bills" } : { amount: e.amount, title: BILL_FOR[e.title] || "a surprise cost" };
  }
  if (e.kind === "gain") { G.cash += e.amount; G.contributed += e.amount; toast("+" + money(e.amount) + " to your pocket cash."); }
  G.events.shift();
  checkAch(); save();
}

// ---------- goals ----------
const ACH = [
  { id: "first", name: "First Investment", text: "Put money into anything besides pocket cash.", test: () => Object.keys(G.pos).length + G.cds.length + G.props.length + G.opts.length + (G.bets || []).length > 0 },
  { id: "rainy", name: "Rainy-Day Fund", text: "Have $5,000 put away in savings.", test: () => posValue("SAV") >= 5000 },
  { id: "bill", name: "Ready for Anything", text: "Pay a surprise bill straight from your pocket cash.", test: () => !!G.flags.paidBill },
  { id: "diverse", name: "Diversified", text: "Own 6 different investments at once.", test: () => Object.keys(G.pos).length + (G.cds.length ? 1 : 0) + (G.props.length ? 1 : 0) >= 6 },
  { id: "landlord", name: "Landlord", text: "Own a rental house.", test: () => G.props.length > 0 },
  { id: "facts", name: "Fact Checker", text: "Check 20 stories before you act on them.", test: () => G.flags.checked >= 20 },
  { id: "paidoff", name: "Paid in Full", text: "Pay off a mortgage.", test: () => !!G.flags.paidOff },
  { id: "early", name: "Early Adopter", text: "Own some crypto.", test: () => idsIn("crypto").some(id => units(id) > 0) },
  { id: "inmoney", name: "In the Money", text: "Have an option or market insurance pay back more than it cost.", test: () => !!G.flags.optWin },
  { id: "sixfig", name: "Six Figures", text: "Reach a $100,000 net worth.", test: () => netWorth() >= 1e5 },
  { id: "ahead", name: "Robo Who?", text: "Be ahead of Robo after year 5.", test: () => G.t >= 60 && netWorth() > roboValue() },
  { id: "million", name: "Millionaire", text: "Reach a $1,000,000 net worth and become an accredited investor.", test: () => netWorth() >= 1e6 },
  { id: "unicorn", name: "Unicorn Hunter", text: "Get 5× your money back from a pre-IPO company.", test: () => !!G.flags.unicorn },
  { id: "topq", name: "Top Quartile", text: "Have a venture capital or private equity fund double your money.", test: () => !!G.flags.topq },
  { id: "auction", name: "Sold!", text: "Win an auction.", test: () => !!G.flags.auction },
];
function checkAch() {
  if (!G || !G.ach) return;
  for (const a of ACH) if (!G.ach[a.id] && a.test()) { G.ach[a.id] = G.t; log("good", "Goal reached: " + a.name + "."); if (G.started) toast("Goal reached: " + a.name); }
}

// ---------- end ----------
function endGame() {
  G.over = true;
  const h = G.hist[G.hist.length - 1];
  let board = [];
  try { board = JSON.parse(localStorage.getItem(BOARD_KEY) || "[]"); } catch (e) { }
  board.push({ you: h.you, robo: h.robo, from: D.months[G.start], to: D.months[I()], when: Date.now() });
  board.sort((a, b) => (b.you / b.robo) - (a.you / a.robo)); board = board.slice(0, 10);
  try { localStorage.setItem(BOARD_KEY, JSON.stringify(board)); } catch (e) { }
  G.board = board;
}
