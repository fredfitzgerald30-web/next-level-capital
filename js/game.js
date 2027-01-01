// The state of one game, trading, loans, rentals, bets, insurance, and the monthly step.
"use strict";

// ---------- game state ----------
let G, ui = { modal: null, qty: {}, more: {}, panel: "own", cdTerm: 12 };
// a multiplayer room passes its own seed and start, so every player gets the same 40 years, events and news.
// Games start between Jan 1991 and Dec 2005, so 20 to 35 of the 40 years are real history and the rest estimates.
function randomWindow() { const lo = idxOf("1991-01"), hi = idxOf("2005-12"); return { seed: (Math.random() * 1e9) | 0, start: lo + Math.floor(Math.random() * (hi - lo + 1)) }; }
function newGame(w) {
  const { seed, start, room } = w || randomWindow();
  G = {
    v: 8, idv: 1, rules: NEW_RULES, len: GAME_MONTHS, seed, start, t: 0, cash: START_CASH, pocket: START_PAY, pos: {}, cds: [], props: [], opts: [],
    margin: 0, card: 0, layoff: 0, flags: {}, unlocked: { sav: 0 }, avail: [], events: [], bill: null, real: {}, ach: {},
    contributed: START_CASH, robo: { units: 0, cash: START_CASH }, hist: [], log: [], news: [], newsMem: {}, pvt: [], ipo: [], funds: [], bets: [], ins: [], drip: false, heads: {}, leads: {}, told: {}, src: {}, checks: CHECKS, qf: { units: 0, cost: 0, redeem: false }, hf: {}, ib: { units: 0, cost: 0, paid: 0 }, firms: {}, auc: {}, vs: {}, over: false, started: false,
  };
  if (room) G.room = room;   // before anything is saved, so it goes in the right place
  buildFuture(seed, NEW_RULES);
  applyIdentity();
  roboInvest();
  checkUnlocks();
  log("market", "You start with " + money(START_CASH) + ". Robo puts everything in the S&P 500 index fund.");
  worldNews(I()); worldEvents(I());
  record();
  save();
}
const I = () => G.start + G.t;
const R = () => { if (!G._r) G._r = rng(G.seed + G.t * 7919); return G._r; };
const scaled = id => INSTR[id].group === "crypto" || (G.idv && INSTR[id].group === "stocks");
const px = (id, i = I()) => { const s = INSTR[id].series; if (!s) return null; const v = s[i]; return v != null && scaled(id) ? v * coinScale(id) : v; };
// each coin lists at a made-up price between $6 and $60 in this game, and each stock starts at a made-up price
// between $12 and $160; units and all math use the scaled price
function coinScale(id) {
  const c = G._cs || (G._cs = {});
  if (c[id] == null) {
    let h = G.seed; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const s = INSTR[id].series, f = Math.max(firstIdx(id), G.start), g = rng(h);
    if (INSTR[id].group === "crypto") c[id] = (6 + Math.round(g() * 54)) / s[f];
    else { g(); g(); c[id] = Math.round(12 * Math.pow(160 / 12, g()) * 100) / 100 / s[f]; }
  }
  return c[id];
}
function available(id, i = I()) { const v = px(id, i); return v != null && isFinite(v); }
function units(id) { return (G.pos[id] && G.pos[id].units) || 0; }
function posValue(id) { const u = units(id); if (!u) return 0; const p = px(id); return p == null ? 0 : u * p; }
function cdValue(cd) { return cd.amount * Math.pow(1 + cd.rate / 12, G.t - cd.t0); }
function propValue(p) { return S[p.city][I()] / p.basePx * p.price * (p.plus || 1); }   // plus: what renovating has added
function marginableValue() { let v = 0; for (const id in G.pos) if (INSTR[id].marginable && id !== "SAV") v += posValue(id); return v; }
function netWorth() {
  let v = G.cash - G.margin - G.card - (G.bill ? G.bill.amount : 0);
  for (const id in G.pos) v += posValue(id);
  for (const cd of G.cds) v += cdValue(cd);
  for (const p of G.props) v += propValue(p) - p.loan;
  for (const o of G.opts) v += o.cost;   // valued at cost until it settles next month
  for (const b of G.bets || []) v += betValue(b);
  for (const p of G.ins || []) v += insValue(p);
  for (const s of G.pvt || []) v += stakeValue(s);
  for (const s of G.ipo || []) v += listingValue(s);
  for (const n in G.auc || {}) v += G.auc[n].held || 0;   // a winning auction bid is held out of your cash
  if (G.funds) v += firmsValue();
  return v;
}
function roboValue() { return G.robo.cash + G.robo.units * S.SPX[I()]; }
function roboInvest() { if (G.robo.cash > 0) { G.robo.units += G.robo.cash * (1 - 0.001) / S.SPX[I()]; G.robo.cash = 0; } }
function roboPay(amount) {
  G.robo.cash -= amount;
  if (G.robo.cash < 0) { const need = -G.robo.cash; const sell = Math.min(G.robo.units, need / S.SPX[I()]); G.robo.units -= sell; G.robo.cash += sell * S.SPX[I()]; }
}
function record() {
  const cpi0 = S.CPI[G.start];
  G.hist.push({ t: G.t, you: netWorth(), robo: roboValue(), real: netWorth() * cpi0 / S.CPI[I()] });
}
const tidy = text => text.replace(/([a-z])\.\.(?!\.)/g, "$1.");   // "Swift Sneaker Co." at the end of a sentence needs one period, not two
function log(kind, text) { G.log.unshift({ i: I(), kind, text: tidy(text) }); if (G.log.length > 160) G.log.length = 160; }
// your own game and a game with friends are saved apart, so joining one never replaces the other
const SAVE_KEY = "nextlevelcapital.game", ROOM_KEY = "nextlevelcapital.room", BOARD_KEY = "nextlevelcapital.board";
function save() { try { const c = Object.assign({}, G, { at: Date.now() }); delete c._r; delete c._cs; localStorage.setItem(G.room ? ROOM_KEY : SAVE_KEY, JSON.stringify(c)); } catch (e) { } }
// a saved game as it was written, or null
function readSave(key) {
  try { const g = JSON.parse(localStorage.getItem(key) || "null"); return g && g.v === 8 && g.hist && g.start != null ? g : null; } catch (e) { return null; }
}
// older versions kept a game with friends where your own game goes: move it to its own place
function splitSaves() {
  const g = readSave(SAVE_KEY); if (!g || !g.room) return;
  try { if (!readSave(ROOM_KEY)) localStorage.setItem(ROOM_KEY, JSON.stringify(g)); localStorage.removeItem(SAVE_KEY); } catch (e) { }
}
// the games you can go back to: { own, room }, each null if there isn't one still going
function savedGames() {
  const live = g => g && g.started && !g.over ? g : null, own = G.room ? readSave(SAVE_KEY) : G;
  return { own: live(own && own.room ? null : own), room: live(G.room ? G : readSave(ROOM_KEY)) };
}
// Sports teams left the game in Dec 2026. A save that still owns a stake gets its full value back as cash, once, and a bid held for one is returned.
function settleTeams() {
  if (!G.teams) return;
  for (const s of G.teams) {
    const r = rng(G.seed * 3 + s.j * 7753 + 11); r(); r();
    let v = Math.round((0.6 + r() * r() * 4) * 20) / 20 * 1e9;
    for (let y = 0; y < Math.floor(G.t / 12); y++) { const q = rng(G.seed * 5 + s.j * 1013 + y * 7919 + 3); q(); q(); const u = q(); v *= 1 + (u < 0.08 ? 0.25 + q() * 0.15 : u < 0.14 ? 0.12 + q() * 0.1 : u < 0.22 ? -0.08 - q() * 0.1 : 0.02 + q() * 0.16); }
    const pay = s.share * v; G.cash += pay; flow("TEAM", -pay); G.real.TEAM = (G.real.TEAM || 0) + pay - s.cost;
    log("market", "Sports teams have left the game, so your stake was sold for its full value: " + money(pay) + ".");
  }
  for (const n in G.auc) if (n % 2) { if (!G.auc[n].done) G.cash += G.auc[n].held || 0; delete G.auc[n]; }   // every second auction used to be a team
  delete G.teams; delete G.unlocked.team; delete G.ach.owner; G.avail = G.avail.filter(x => x !== "team");
}
// opens one saved game, or the one you played last
function load(key) {
  splitSaves();
  const own = readSave(SAVE_KEY), room = readSave(ROOM_KEY), g = key ? readSave(key) : room && (!own || own.room || (room.at || 0) >= (own.at || 0)) ? room : own;
  if (!g) return false;
  try {
    G = g;
    // things added since the save was made
    const add = { pvt: [], funds: [], qf: { units: 0, cost: 0, redeem: false }, ib: { units: 0, cost: 0, paid: 0 }, ipo: [], hf: {}, firms: {}, auc: {}, bets: [], ins: [], heads: {}, leads: {}, told: {}, src: {}, checks: CHECKS };
    for (const k in add) if (G[k] == null) G[k] = add[k];
    G.len = G.len || 240;
    buildFuture(G.seed, G.rules || 1); applyIdentity();
    G.events = (G.events || []).filter(e => e.title !== "Crypto Trading Ends"); settleTeams();
    return true;
  } catch (e) { return false; }
}

function oppReady(o) { return G.t >= o.at && (!o.ready || o.ready()); }
// one new opportunity at a time, at least OFFER_GAP months after the last, so they don't pile up
const OFFER_GAP = 6;
function checkUnlocks() {
  const due = G.lastOffer == null || G.t - G.lastOffer >= OFFER_GAP;
  const o = due && OPPS.find(o => G.unlocked[o.id] == null && !G.avail.includes(o.id) && oppReady(o));
  if (o) {
    G.avail.push(o.id); G.lastOffer = G.t;
    if (G.t > 0) log("good", "You can now buy " + o.name + ".");
  }
  if (G.unlocked.crypto != null) for (const id of idsIn("crypto")) {
    if (!G.flags["seen_" + id] && available(id)) {
      G.flags["seen_" + id] = true;
      if (G.t > G.unlocked.crypto) log("market", "A new coin, " + INSTR[id].name + ", starts trading at $" + price(px(id)) + ".");
    }
  }
}
function unlockOpp(id) {
  G.avail = G.avail.filter(x => x !== id);
  if (G.unlocked[id] == null) { G.unlocked[id] = G.t; log("good", "Unlocked " + OPP[id].name + "."); }
  checkUnlocks(); checkAch(); save();
}
const isOpen = id => G.unlocked[id] != null;

// ---------- every investment against the index ----------
// Whenever money goes into an investment or comes back out, the same dollars are noted as index fund units. An
// investment's edge is what it's worth now minus what those dollars would be worth in the index fund, so all the edges
// plus idle cash add up to the gap between you and Robo. Games saved before Dec 2026 have no G.vs and skip this.
function flow(key, dollars) {   // more than 0: money put in, less than 0: money back
  if (!G.vs || !dollars) return;
  const f = G.vs[key] || (G.vs[key] = { u: 0, t0: G.t });
  f.u += dollars / S.SPX[I()];
}
const sumOf = (a, f) => (a || []).reduce((x, y) => x + f(y), 0);
function heldValue(key) {
  if (INSTR[key]) return posValue(key) + sumOf((G.ipo || []).filter(s => s.id === key), listingValue);
  if (key === "CD") return sumOf(G.cds, cdValue);
  if (key === "RE") return sumOf(G.props, p => propValue(p) - p.loan);
  if (key === "OPT") return sumOf(G.opts, o => o.cost);
  if (key === "MARGIN") return -G.margin;
  if (key === "BET") return sumOf(G.bets, b => betValue(b));
  if (key === "INS") return sumOf(G.ins, insValue);
  if (key === "PVT") return sumOf(G.pvt, stakeValue);
  if (key === "TEAM") return 0;   // only in saves from before sports teams left the game
  const id = key.slice(key.indexOf("_") + 1);
  return key.startsWith("FUND_") ? sumOf(G.funds.filter(f => f.kind === id), f => fundNav(f)) : key.startsWith("H_") ? hfValue(id) : firmValue(id);
}
const edgeOf = key => heldValue(key) - G.vs[key].u * S.SPX[I()];

// ---------- trading ----------
function raiseCash(amount, why) {
  // pay `amount` from cash, selling liquid holdings if needed; anything left goes on a credit card
  if (G.cash >= amount) { G.cash -= amount; return; }
  let need = amount - G.cash; G.cash = 0;
  const order = ["SAV", "BOND", "SPX"].concat(Object.keys(G.pos).filter(id => !["SAV", "BOND", "SPX"].includes(id)).sort((a, b) => posValue(b) - posValue(a)));
  const sold = [];
  for (const id of order) {
    if (need <= 0.005) break;
    const v = posValue(id); if (v <= 0 || !available(id)) continue;
    const net = v * (1 - spread(id));
    sellUnits(id, units(id) * Math.min(1, need / net), true);
    G.cash -= Math.min(net, need); need -= Math.min(net, need);
    sold.push(INSTR[id].name);
  }
  if (G.cash < 0) G.cash = 0;
  if (need > 0.005) { G.card += need; log("bad", "Not enough money for " + why + ": " + money(need) + " went on a credit card at 24% interest."); }
  if (sold.length) log("bad", "To pay for " + why + " you had to sell " + sold.slice(0, 4).join(", ") + (sold.length > 4 ? " and more" : "") + ". An emergency fund in savings avoids forced sales.");
}
function spread(id) { return GROUPS[INSTR[id].group].spread; }
function buy(id, dollars, quiet) {
  dollars = Math.min(dollars, G.cash);
  if (!(dollars > 0.5)) { toast("Not enough pocket cash. Sell something first."); return false; }
  if (!available(id)) { toast("Not trading this month."); return false; }
  const u = dollars * (1 - spread(id)) / px(id);
  const p = G.pos[id] || (G.pos[id] = { units: 0, cost: 0 });
  p.units += u; p.cost += dollars; G.cash -= dollars; flow(id, dollars);
  if (!quiet) toast("Bought " + money(dollars) + " of " + INSTR[id].name + ".");
  checkAch();
  return true;
}
function buyShares(id, n) {
  const per = px(id) / (1 - spread(id));
  n = Math.min(n, Math.floor(G.cash / per + 1e-9));
  if (n < 1) { toast("Not enough pocket cash for a share of " + INSTR[id].name + "."); return; }
  buy(id, n * per, true);
  toast("Bought " + n.toLocaleString("en-US") + " share" + (n > 1 ? "s" : "") + " of " + INSTR[id].name + " for " + money(n * per) + ".");
}
function sellUnits(id, u, silent) {
  const p = G.pos[id]; if (!p || u <= 0) return 0;
  u = Math.min(u, p.units);
  const proceeds = u * px(id) * (1 - spread(id)), basis = p.cost * u / p.units;
  G.real[id] = (G.real[id] || 0) + proceeds - basis;
  p.real = (p.real || 0) + proceeds - basis;   // profit shown on the card belongs to this position and resets once it's closed
  p.cost -= basis; p.units -= u;
  if (p.units < 1e-9) delete G.pos[id];
  G.cash += proceeds; flow(id, -proceeds);
  if (!silent) toast("Sold " + money(proceeds) + " of " + INSTR[id].name + ".");
  return proceeds;
}
function sellDollars(id, dollars, silent) { const v = posValue(id); if (!v) return 0; return sellUnits(id, dollars >= v * 0.999 ? units(id) : units(id) * dollars / v, silent); }
function profitOf(id) { const p = G.pos[id]; return p ? posValue(id) - p.cost + (p.real || 0) : 0; }

const cdRate = term => term === 12 ? savRate[I()] + 0.006 : Math.max(0.005, S.Y10[I()] / 100 - 0.003);
function openCD(term, amt) {
  amt = Math.min(amt, G.cash);
  if (amt < 100) return toast("A CD needs at least $100 of pocket cash.");
  const rate = cdRate(term);
  G.cash -= amt; flow("CD", amt); G.cds.push({ amount: amt, rate, term, t0: G.t });
  toast("Bought a " + term / 12 + "-year CD: " + money(amt) + " at " + (rate * 100).toFixed(2) + "%.");
  checkAch();
}
function breakCD(k) {
  const cd = G.cds[k]; if (!cd) return;
  const v = cdValue(cd), pen = cd.amount * cd.rate * (cd.term === 12 ? 3 : 12) / 12, net = Math.max(0, v - pen);
  G.cash += net; flow("CD", -net); G.cds.splice(k, 1); G.real.CD = (G.real.CD || 0) + net - cd.amount;
  log("bad", "Cashed out a CD early and paid a " + money(pen) + " penalty.");
  toast("Cashed out early: " + money(net) + " back after a " + money(pen) + " penalty.");
}
const mortRate = () => S.Y10[I()] / 100 + 0.018;
function buyProp(cityId, mortgage) {
  const c = CITIES.find(x => x.id === cityId), v = S[cityId][I()];
  const cashNeed = mortgage ? v * 0.23 : v * 1.03;
  if (G.cash < cashNeed) return toast("You need " + money(cashNeed) + " of pocket cash for that.");
  const loan = mortgage ? v * 0.8 : 0, rate = mortRate(), mr = rate / 12;
  const pay = loan ? loan * mr / (1 - Math.pow(1 + mr, -360)) : 0;
  G.cash -= cashNeed; flow("RE", cashNeed);
  G.props.push({ city: cityId, name: c.name, price: v, basePx: v, loan, rate, pay, vacant: 0, t0: G.t, cashIn: cashNeed, income: 0 });
  log("good", "You bought a rental in " + c.name + " for " + money(v) + (loan ? " with a " + money(loan) + " mortgage at " + (rate * 100).toFixed(2) + "%." : " in cash."));
  toast("You're a landlord in " + c.name + ".");
  checkAch();
}
function propProfit(p) { return propValue(p) - p.loan - p.cashIn + p.income; }
function sellProp(k) {
  const p = G.props[k]; if (!p) return;
  const v = propValue(p), net = v * 0.94 - p.loan;
  G.props.splice(k, 1);
  G.real.RE = (G.real.RE || 0) + net - p.cashIn + p.income;
  flow("RE", -net);
  if (net >= 0) G.cash += net; else raiseCash(-net, "the shortfall on your home sale");
  log(net > 0 ? "good" : "bad", "Sold your " + p.name + " rental for " + money(v) + ". After the 6% selling cost and the mortgage you kept " + money(net) + ".");
  toast("Sold the " + p.name + " rental.");
}

// ---------- the economy: how prices push on each other ----------
// No real price is ever changed. Real prices already moved each other, and LINKS lists pairs that did so in the game's own real data in
// both halves of it (many "obvious" pairs didn't, such as oil and airplane makers, so they aren't here). The parts the game makes up
// (rents, renovations, bills, private companies, auction bidders) used to ignore prices; from rules 5 on they react to them.
// All of it comes from prices and the month, never from what a player owns, so a room shares one economy.
const LINKS = [
  ["CORN", "SORG", 1, "Farm animals eat both, so buyers switch to the cheaper one."], ["CORN", "WHEAT", 1, "Farmers can plant either one on the same land."], ["CORN", "SOY", 1, "They compete for the same fields."],
  ["CORN", "BARLEY", 1, "Farm animals eat both."], ["CORN", "OATS", 1, "Farm animals eat both."], ["WHEAT", "SORG", 1, "When wheat costs too much, buyers switch."], ["SOY", "PALM", 1, "Food makers can cook with either oil."],
  ["CORN", "PORK", 1, "Corn is pig feed."], ["CORN", "CHICKEN", 1, "Corn is chicken feed."], ["CORN", "MILK", 1, "Corn is cow feed."], ["BEEF", "PORK", 1, "Shoppers switch when one meat gets expensive."],
  ["OIL", "NATGAS", 1, "Both heat homes and run factories."], ["OIL", "COAL", 1, "They are rival fuels."], ["OIL", "S_PUMP", 1, "It sells oil."], ["OIL", "S_GUSH", 1, "It sells oil."], ["NATGAS", "S_SHLE", 1, "It sells natural gas."],
  ["OIL", "S_MEGA", -1, "Shoppers who pay more for gas have less left to spend."],
  ["COPPER", "ALUM", 1, "Builders use both, and one can replace the other."], ["COPPER", "ZINC", 1, "The same factories buy both."], ["COPPER", "NICKEL", 1, "The same factories buy both."], ["NICKEL", "COBALT", 1, "They are often dug up together."],
  ["GOLD", "SILVER", 1, "People buy both to feel safe."], ["GOLD", "PLAT", 1, "Both are used in jewelry."], ["PLAT", "PALLA", 1, "Car makers can use either one."],
  ["C_BTC", "C_ETH", 1, "Coins tend to rise and fall together."], ["C_BTC", "C_LTC", 1, "Coins tend to rise and fall together."], ["C_BTC", "C_ADA", 1, "Coins tend to rise and fall together."],
  ["RE_CASANDIE", "RE_AZPHOENI", 1, "Buyers who can't afford one city look in the other."], ["RE_CALOSANG", "RE_NVLASVEG", 1, "Buyers who can't afford one city look in the other."], ["RE_CASANFRA", "RE_WASEATTL", 1, "Tech workers move between them."],
  ["RE_FLMIAMI", "RE_FLTAMPA", 1, "Buyers who can't afford one city look in the other."], ["RE_MABOSTON", "RE_NYNEWYOR", 1, "They are close enough to share buyers."],
];
const chgOver = (id, n, i = I()) => S[id] && S[id][i - n] > 0 && S[id][i] > 0 ? S[id][i] / S[id][i - n] - 1 : null;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const usual = (id, i = I()) => { let a = 0, n = 0; for (let k = Math.max(0, i - 59); k <= i; k++) if (S[id][k] > 0) { a += S[id][k]; n++; } return a / n; };   // its average over 5 years
const linkName = id => id.startsWith("RE_") ? CITIES.find(c => c.id === id).name.split(",")[0] : STORY_NAME[id] || INSTR[id].name;
// what each kind of private company pays for or sells against. dir -1: it suffers when this gets more expensive
const DRIVERS = {
  "Logistics": ["OIL", -1, "Its trucks burn fuel"], "Food delivery": ["BEEF", -1, "It buys a lot of meat"], "Electric cars": ["OIL", 1, "Drivers switch when gas is expensive"],
  "Clean energy": ["NATGAS", 1, "It competes with gas power"], "Robots": ["COPPER", -1, "Its robots are full of copper wire"], "Space": ["ALUM", -1, "Its rockets are mostly aluminum"],
};
const driverOf = sector => DRIVERS[sector] || ["Y10", -1, "It runs on borrowed money"];
const drvName = id => id === "Y10" ? "Interest rates" : linkName(id);
// how hard its driver has pushed a company between two months, after inflation: more than 0 helped, less than 0 hurt
function pushOn(sector, a, b) {
  if (RULES < 5) return 0;
  const [id, dir] = driverOf(sector), x = id === "Y10" ? (S.Y10[b] - S.Y10[a]) * 0.2 : Math.log(S[id][b] / S[id][a]) - Math.log(S.CPI[b] / S.CPI[a]);
  return dir * clamp(x, -0.6, 0.6);
}
const drvMove = (sector, a, b) => { const [id] = driverOf(sector); if (id === "Y10") { const x = S.Y10[b] - S.Y10[a]; return (x >= 0 ? "up " : "down ") + Math.abs(x).toFixed(1) + " points"; } const x = S[id][b] / S[id][a] - 1; return (x >= 0 ? "up " : "down ") + Math.abs(x * 100).toFixed(0) + "%"; };
// the push changes a company's fate (0.3 of push is about 10 points of odds) and how much its sale brings in
function dealEnd(d, i) {
  const p = pushOn(d.sector, G.start + d.close, i); if (RULES < 5) return { kind: d.kind, mult: d.mult, push: 0 };
  const u = d.u + 0.35 * p, kind = u < DEAL_ODDS[0] ? "fail" : u < DEAL_ODDS[1] ? "acq" : u < DEAL_ODDS[2] ? "ipo" : "big";
  const r = rng(G.seed * 37 + d.k * 5003 + 3); r(); r(); r();
  return { kind, push: p, mult: (kind === d.kind ? d.mult : kind === "fail" ? 0 : kind === "acq" ? 0.8 + r() * 1.2 : kind === "ipo" ? 1.5 + r() * 2 : 4 + r() * 4) * clamp(0.88 * Math.exp(p), 0.5, 1.5) };
}
// renovating uses wood and copper pipe and wire, so it costs more when they do
const buildCost = (i = I()) => RULES < 5 ? 1 : clamp((S.LUMBER[i] / usual("LUMBER", i) + S.COPPER[i] / usual("COPPER", i)) / 2, 0.7, 1.6);
const renoCost = p => propValue(p) * RENO.cost * buildCost();
// rent follows what homes there have cost over 5 years, plus inflation, so it doesn't jump or crash with the price
function fairRent(city, i = I()) {
  const v = S[city][i]; if (RULES < 5) return v * 0.004;
  let a = 0, n = 0; for (let k = Math.max(0, i - 59); k <= i; k++) if (S[city][k] > 0) { a += S[city][k] * S.CPI[i] / S.CPI[k]; n++; }
  return v * 0.0042 * clamp(a / n / v, 0.7, 1.4);
}
// how keen outside bidders are, from the deal market: fewer deals, lower bids
const bidMood = i => RULES < 5 ? 1 : clamp(0.78 + 0.2 * dealFlow(i), 0.8, 1.15);
// bills grow with real inflation
const billNow = cost => RULES < 5 ? cost : Math.round(cost * S.CPI[I()] / S.CPI[G.start] / 50) * 50;
// links worth a story right now: the first price has moved enough to push on the second
const livePushes = (min, ok) => LINKS.filter(([a, b]) => ok(b) && Math.abs(chgOver(a, 6) || 0) >= min);

// ---------- being a landlord: rent, refinancing, renovating ----------
// Fair rent keeps the tenants the game always had. Top rent brings in 20% more, but the tenant may leave, and the house then sits
// empty for 3 months. How likely that is depends on the city: with home prices up over 5% in a year, renters have few other
// choices; with prices falling, they have plenty. A lease lasts a year, so that's how often the rent can change.
// Refinancing swaps the mortgage for a new 30-year one at today's rate, for 3% of what's left, and like a real lender the bank
// wants you to own at least 20% of the house. Renovating costs 10% of the home's value; the price goes up 7% and the rent 20%.
const TOP_RENT = 1.2, LEASE = 12, REFI_FEE = 0.03, REFI_OWN = 0.2, RENO = { cost: 0.10, plus: 1.07, rent: 1.20, every: 120 };
const DEMAND = { strong: { leave: 0.02, say: "Many" }, normal: { leave: 0.06, say: "Some" }, weak: { leave: 0.12, say: "Few" } };
const demandIn = (city, i = I()) => { const a = S[city][i - 12], r = a == null ? 0.03 : S[city][i] / a - 1;
  let q = r > 0.05 ? 2 : r < 0 ? 0 : 1; if (RULES >= 5) { const dy = S.Y10[i] - S.Y10[i - 12]; q = clamp(q + (dy > 0.75 ? 1 : dy < -0.75 ? -1 : 0) - (inRecession(i) ? 1 : 0), 0, 2); }   // dear mortgages keep people renting; layoffs empty houses
  return ["weak", "normal", "strong"][q]; };
const rentOf = p => fairRent(p.city) * (p.rx || 1) * (p.top ? TOP_RENT : 1);
const payFor = (loan, rate) => loan * rate / 12 / (1 - Math.pow(1 + rate / 12, -360));
const canRefi = p => p.loan > 1 && mortRate() < p.rate - 0.0025 && p.loan <= propValue(p) * (1 - REFI_OWN);
const refiSaves = p => p.pay - payFor(p.loan, mortRate());
function refinance(k) {
  const p = G.props[k]; if (!p || !canRefi(p)) return;
  const fee = p.loan * REFI_FEE, rate = mortRate(), saves = refiSaves(p);
  if (G.cash < fee) return toast("Refinancing costs " + money(fee) + " of pocket cash.");
  G.cash -= fee; flow("RE", fee); p.income -= fee;
  log("good", "Refinanced your " + p.name + " rental from " + (p.rate * 100).toFixed(2) + "% to " + (rate * 100).toFixed(2) + "%. The payment drops by " + money(saves) + " a month.");
  p.pay = payFor(p.loan, rate); p.rate = rate;
  toast("Refinanced: you pay " + money(saves) + " less every month.");
}
// Extra payments come straight off what's left of the loan, with no fee. The monthly payment stays the same, so the loan ends sooner.
const monthsLeft = p => { const r = p.rate / 12; return p.loan > 0.01 ? Math.ceil(-Math.log(1 - p.loan * r / p.pay) / Math.log(1 + r) - 1e-6) : 0; };
function mortgageDone(p) { p.loan = 0; p.paid = G.t; G.flags.paidOff = true; }
function payMortgage(k, amount) {
  const p = G.props[k]; if (!p || !(p.loan > 0)) return;
  const a = Math.min(amount, p.loan, G.cash); if (a < 0.01) return toast("You have no pocket cash to pay with.");
  const before = monthsLeft(p), all = p.loan - a < 0.01;
  G.cash -= a; flow("RE", a); p.income -= a; p.loan -= a;
  if (all) {
    mortgageDone(p);
    log("good", "Paid off the mortgage on your " + p.name + " rental with " + money(a) + ". No more payments of " + money(p.pay) + " a month.");
    toast("Mortgage paid off. The " + p.name + " house is all yours.");
  } else {
    const cut = before - monthsLeft(p);
    log("good", "Paid " + money(a) + " extra on your " + p.name + " mortgage." + (cut > 0 ? " It ends " + yrMo(cut) + " sooner." : ""));
    toast("Paid " + money(a) + " extra." + (cut > 0 ? " Your mortgage ends " + yrMo(cut) + " sooner." : ""));
  }
  checkAch();
}
const yrMo = n => { const y = Math.floor(n / 12), m = n % 12; return [y ? y + " yr" : "", m || !y ? m + " mo" : ""].filter(Boolean).join(" "); };
const mortKey = p => "MORT" + p.city + p.t0;
const canRenovate = p => p.reno == null || G.t - p.reno >= RENO.every;
function renovate(k) {
  const p = G.props[k]; if (!p || !canRenovate(p)) return;
  const cost = renoCost(p);
  if (G.cash < cost) return toast("Renovating costs " + money(cost) + " of pocket cash.");
  G.cash -= cost; flow("RE", cost); p.income -= cost;
  p.plus = (p.plus || 1) * RENO.plus; p.rx = (p.rx || 1) * RENO.rent; p.reno = G.t; p.vacant = Math.max(p.vacant || 0, 2);
  log("good", "Renovated your " + p.name + " rental for " + money(cost) + ". It sits empty for 2 months, then rents for 20% more.");
  toast("Renovating " + p.name + ". Rent goes up 20% when it's done.");
}
const leaseLeft = p => p.lease == null ? 0 : Math.max(0, p.lease + LEASE - G.t);
function setRent(k, top) {
  const p = G.props[k]; if (!p || !!p.top === !!top) return;
  if (leaseLeft(p)) return toast("The lease runs for another " + leaseLeft(p) + " month" + (leaseLeft(p) > 1 ? "s" : "") + ", so the rent can't change yet.");
  p.top = !!top; p.lease = G.t;
}

// ---------- commodity bets: up or down, for 3, 6 or 12 months ----------
// Like a futures contract, a bet moves 3 times as fast as the price and is wiped out if the price goes a third the wrong
// way, so you can never lose more than you put in. The fee, 1% of the bet for each month, stands in for the interest on
// the borrowed part. Without it, always betting on a rise would beat the index fund.
const BET_X = 3, BET_FEE = 0.01, BET_TERMS = [3, 6, 12], BET_GROUPS = ["metals", "crops", "livestock", "energy"];
const canBet = id => !!INSTR[id] && BET_GROUPS.includes(INSTR[id].group);
const betValue = b => Math.max(0, b.amt * (1 + BET_X * b.dir * (px(b.id) / b.p0 - 1)));
const betBust = b => b.p0 * (1 - b.dir / BET_X);   // the price that wipes it out
function placeBet(id, dir, term, stake) {
  stake = Math.min(stake, G.cash);
  if (!canBet(id) || !available(id)) return;
  if (stake < 100) return toast("A bet needs at least $100 of pocket cash.");
  G.cash -= stake; flow("BET", stake);
  G.bets.push({ id, dir, amt: stake * (1 - BET_FEE * term), cost: stake, p0: px(id), t0: G.t, end: G.t + term });
  log("market", "Bet " + money(stake) + " that " + INSTR[id].name + " " + (dir > 0 ? "rises" : "falls") + " over the next " + term + " months.");
  toast("Bet " + money(stake) + " that " + INSTR[id].name + (dir > 0 ? " rises." : " falls."));
  checkAch();
}
function endBet(b) { const v = betValue(b); G.bets.splice(G.bets.indexOf(b), 1); G.cash += v; flow("BET", -v); G.real.BET = (G.real.BET || 0) + v - b.cost; return v; }
function closeBet(k) {
  const b = G.bets[k]; if (!b) return;
  const v = endBet(b);
  log(v >= b.cost ? "good" : "bad", "Cashed out your " + INSTR[b.id].name + " bet early: " + money(b.cost) + " came back as " + money(v) + ".");
  toast("Cashed out: " + money(b.cost) + " came back as " + money(v) + ".");
}
function stepBets() {
  const done = [];
  for (const b of G.bets.slice()) {
    if (betValue(b) > 0 && G.t < b.end) continue;
    const mv = px(b.id) / b.p0 - 1, v = endBet(b), nm = INSTR[b.id].name, n = G.t - b.t0;
    const text = nm + (Math.abs(mv) < 0.005 ? " hardly moved" : (mv > 0 ? " rose " : " fell ") + Math.abs(mv * 100).toFixed(0) + "%") + " in " + n + " month" + (n > 1 ? "s" : "") + ", " + (v > 0 ? "so the " + money(b.cost) + " you bet on a " + (b.dir > 0 ? "rise" : "fall") + " came back as " + money(v) + "." : "which wiped out the " + money(b.cost) + " you bet on a " + (b.dir > 0 ? "rise" : "fall") + ".");
    log(v >= b.cost ? "good" : "bad", text); done.push([b, v, text, nm]);
  }
  // only results that matter stop the clock
  if (sumOf(done, d => Math.max(d[0].cost, d[1])) > 0.03 * Math.max(1, netWorth())) {
    const [b, v, , nm] = done[0];
    G.events.push({ kind: "info", tag: "Commodity bet", title: done.length > 1 ? "Your Bets Are In" : v >= b.cost ? "Your " + nm + " Bet Paid Off" : v > 0 ? "Your " + nm + " Bet Lost Money" : "Your " + nm + " Bet Was Wiped Out", text: done.slice(0, 4).map(d => d[2]).join(" ") + (done.length > 4 ? " The rest are in Activity." : "") });
  }
}

// ---------- market insurance: a longer put option on the S&P 500, sized to what you own ----------
// It pays for any fall past the first 10%, measured when it ends. The price is the usual option formula with the real VIX, which
// looks one month ahead, so for longer terms it's blended toward its long-run level of about 20, plus the 3 points that
// crash protection really costs extra. The insurer adds 5%, and cashing in early gives up 3%.
const INS_FROM = 0.9, INS_TERMS = [3, 6, 12], INS_LOAD = 1.05, INS_CUT = 0.97;
const insVol = (i, T) => { const v = S.VIX[i] / 100, a = 0.2, k = 3; return Math.sqrt(a * a + (v * v - a * a) * (1 - Math.exp(-k * T)) / (k * T)) + 0.03; };
const insFair = (K, s0, T, i = I()) => T <= 0 ? Math.max(0, K - S.SPXPX[i]) / s0 : bs(S.SPXPX[i], K, T, S.Y10[i] / 100, insVol(i, T), "put") / s0;   // for each $1 insured
const insQuote = term => insFair(S.SPXPX[I()] * INS_FROM, S.SPXPX[I()], term / 12) * INS_LOAD;
const insValue = p => p.amt * insFair(p.K, p.s0, (p.end - G.t) / 12) * (G.t < p.end ? INS_CUT : 1);
const stockMoney = () => sumOf(Object.keys(G.pos).filter(id => INSTR[id].group === "stocks" || ["SPX", "L2X", "L3X"].includes(id)), posValue);
const toInsure = () => Math.max(0, stockMoney() - sumOf(G.ins, p => p.amt));
function buyInsurance(term) {
  const amt = toInsure(), cost = amt * insQuote(term), s0 = S.SPXPX[I()];
  if (amt < 1000) return toast(stockMoney() < 1000 ? "Buy some stocks or stock funds first." : "Everything you own in stocks is already insured.");
  if (G.cash < cost) return toast("That costs " + money(cost) + " and you have " + money(G.cash) + ".");
  G.cash -= cost; flow("INS", cost); G.ins.push({ amt, s0, K: s0 * INS_FROM, cost, t0: G.t, end: G.t + term });
  log("good", "Insured " + money(amt) + " of stocks and funds for " + term + " months, for " + money(cost) + ".");
  toast("Insured " + money(amt) + " for " + term + " months.");
}
function endInsurance(p) { const v = insValue(p); G.ins.splice(G.ins.indexOf(p), 1); G.cash += v; flow("INS", -v); G.real.INS = (G.real.INS || 0) + v - p.cost; if (v > p.cost) G.flags.optWin = true; return v; }
function cashInsurance(k) {
  const p = G.ins[k]; if (!p) return;
  const v = endInsurance(p);
  log(v >= p.cost ? "good" : "market", "Cashed in your market insurance early for " + money(v) + ". It cost " + money(p.cost) + ".");
  toast("Cashed in your insurance for " + money(v) + ".");
}
function stepInsurance() {
  for (const p of G.ins.slice()) {
    if (G.t < p.end) continue;
    const fall = 1 - S.SPXPX[I()] / p.s0, v = endInsurance(p);
    if (v > 0) {
      log("good", "Your market insurance paid out " + money(v) + ".");
      G.events.push({ kind: "info", tag: "Insurance", title: "Your Insurance Paid Out", text: "The S&P 500 is " + (fall * 100).toFixed(0) + "% lower than when you bought it, so the " + money(p.cost) + " you spent came back as " + money(v) + "." });
    } else log("market", "Your market insurance ended without paying. " + (fall > 0 ? "The S&P 500 fell less than 10%." : "The S&P 500 didn't fall.") + " It cost " + money(p.cost) + ".");
  }
}
const marginRoom = () => Math.max(0, marginableValue() * 0.5 - G.margin);
function borrow(a) { a = Math.min(a, marginRoom()); if (a < 1) return toast("Nothing left to borrow against. Buy stocks, funds or commodities first."); G.margin += a; G.cash += a; flow("MARGIN", -a); toast("Borrowed " + money(a) + " on margin."); }
const repaySize = () => sizeOf("MARGIN", Math.min(G.margin, G.cash));
function repay(a) { a = Math.min(a, G.margin, G.cash); if (a < 0.01) return toast(G.margin ? "No pocket cash to repay with." : "You don't owe anything."); G.margin -= a; G.cash -= a; flow("MARGIN", a); if (G.margin < 0.01) G.margin = 0; toast("Paid back " + money(a) + "."); }
function optQuote(K, type) { const i = I(); return bs(S.SPXPX[i], K, 1 / 12, S.Y10[i] / 100, S.VIX[i] / 100, type) * 10; }
function buyOption(type, K, n) {
  const cost = optQuote(K, type) * n;
  if (cost > G.cash) return toast("That costs " + money(cost) + " and you have " + money(G.cash) + ".");
  G.cash -= cost; flow("OPT", cost); G.opts.push({ type, K, n, cost });
  toast("Bought " + n + " S&P " + type + (n > 1 ? "s" : "") + " for " + money(cost) + ".");
  checkAch();
}
function payBill() {
  if (!G.bill) return;
  if (G.cash < G.bill.amount) return toast("You need " + money(G.bill.amount) + " of pocket cash. Sell or withdraw something first.");
  G.cash -= G.bill.amount; log("life", "Paid " + money(G.bill.amount) + " for " + G.bill.title + "."); toast("Bill paid."); G.bill = null; G.flags.paidBill = true; checkAch();
}

// ---------- monthly step ----------
function step() {
  if (G.over) return;
  const i0 = I();
  // an unpaid bill gets paid now, selling investments if it must
  if (G.bill) { raiseCash(G.bill.amount, G.bill.title); log("life", "Your " + money(G.bill.amount) + " bill came due and was paid."); G.bill = null; }
  // anything whose prices end next month is cashed out at the last real price
  for (const id of Object.keys(G.pos)) {
    if (!available(id, i0 + 1)) {
      const pr = sellUnits(id, units(id), true);
      log("market", "Price data for " + INSTR[id].name + " ends here, so you were paid its last real price: " + money(pr) + ".");
    }
  }
  G.t++; G._r = null;
  const i = I(), rnd = R();

  // options settle on this month's S&P level
  for (const o of G.opts) {
    const Sx = S.SPXPX[i], pay = Math.max(0, o.type === "call" ? Sx - o.K : o.K - Sx) * 10 * o.n;
    G.cash += pay; flow("OPT", -pay); G.real.OPT = (G.real.OPT || 0) + pay - o.cost;
    if (pay > o.cost) G.flags.optWin = true;
    log(pay > o.cost ? "good" : "bad", "Your S&P " + o.type + " at " + price(o.K) + " settled with the index at " + price(Sx) + ": it paid " + money(pay) + " on a " + money(o.cost) + " cost.");
  }
  G.opts = [];
  stepBets(); stepInsurance();

  // real dividends, in the months each company paid them: to your cash, or back into the same stock
  if (RULES >= 4) for (const id of Object.keys(G.pos)) {
    const d = DIV[id] && DIV[id][i]; if (!d) continue;
    const p = G.pos[id], pay = posValue(id) * d;
    p.divs = (p.divs || 0) + pay; p.real = (p.real || 0) + pay; G.real[id] = (G.real[id] || 0) + pay; G.divQ = (G.divQ || 0) + pay; G.divs = (G.divs || 0) + pay;
    if (G.drip) { p.units += pay / px(id); p.cost += pay; } else { G.cash += pay; flow(id, -pay); }
  }
  if (G.t % 3 === 0 && G.divQ) { if (G.divQ >= 1) log("good", "Your stocks paid " + money(G.divQ) + " in dividends over the past 3 months" + (G.drip ? ", and it bought more shares." : ".")); G.divQ = 0; }

  const y = S.Y10[i - 1] / 100;
  if (G.margin > 0) G.margin *= 1 + (y + 0.025) / 12;
  if (G.card > 0) G.card *= 1 + 0.24 / 12;

  for (const cd of G.cds.slice()) {
    if (G.t - cd.t0 >= cd.term) {
      const v = cdValue(cd); G.cash += v; flow("CD", -v); G.cds.splice(G.cds.indexOf(cd), 1); G.real.CD = (G.real.CD || 0) + v - cd.amount;
      log("good", "Your " + cd.term / 12 + "-year CD matured: " + money(v) + " went back to your pocket cash.");
    }
  }
  G.props.forEach((p, k) => {
    const rent = p.vacant > 0 ? 0 : rentOf(p);
    if (p.vacant > 0) p.vacant--;
    else if (p.top) {
      const q = rng(G.seed * 53 + G.t * 6151 + k * 977 + 17); q(); q(); q();
      if (q() < DEMAND[demandIn(p.city, i)].leave) { p.vacant = 3; p.lease = null; log("life", "Your " + p.name + " tenant left over the high rent. The house is empty for 3 months."); }
    }
    G.cash += rent; p.income += rent; flow("RE", -rent);
    if (p.loan > 0) {
      const interest = p.loan * p.rate / 12, pay = Math.min(p.pay, p.loan + interest);   // the last payment is only what's left
      p.loan -= pay - interest; p.income -= pay;
      flow("RE", pay); raiseCash(pay, "your mortgage payment");
      if (p.loan < 0.01) { mortgageDone(p); log("good", "You made the last mortgage payment on your " + p.name + " rental. The house is all yours."); }
    }
  });
  const saver = !G.flags.refi && G.props.find(p => p.loan > 5000 && canRefi(p) && mortRate() <= p.rate - 0.01);
  if (saver) {
    G.flags.refi = true;
    G.events.push({ kind: "info", tag: "Real estate", title: "Mortgage Rates Have Dropped", text: "You pay " + (saver.rate * 100).toFixed(2) + "% on your " + saver.name + " rental, and new mortgages cost " + (mortRate() * 100).toFixed(2) + "%. Refinancing on the Real Estate card would save you " + money(refiSaves(saver)) + " a month, for a fee of " + money(saver.loan * REFI_FEE) + ". It's a new 30-year loan, so the 30 years start over." });
  }
  if (G.t % 12 === 0) G.pocket = Math.round(G.pocket * (RULES < 5 ? 1.03 : clamp(S.CPI[i] / S.CPI[i - 12] + 0.005, 1.01, 1.06)));   // pay keeps up with prices
  const payday = G.t % PAY_EVERY === 0, working = G.layoff === 0;
  let income = payday && working ? G.pocket : 0;
  if (payday && !working) log("bad", "No paycheck this time: you're still out of work.");
  if (G.layoff > 0) { G.layoff--; if (!G.layoff) log("good", "You're back at work, so your paychecks start again."); }
  G.contributed += income;
  if (income) G.robo.cash += income;
  G.lastPay = { t: G.t, amount: income };
  if (G.card > 0 && income > 0) { const pay = Math.min(G.card, income); G.card -= pay; income -= pay; }
  G.cash += income;

  lifeEvent(rnd);
  stepDeals(); stepListings(); stepAuctions();
  stepFirms();
  worldNews(i); worldEvents(i); stepStories();

  if (G.margin > 0) {
    const mv = marginableValue();
    if (G.margin > mv * 0.7) {
      const toRepay = G.margin - mv * 0.5;
      const ids = Object.keys(G.pos).filter(id => INSTR[id].marginable && id !== "SAV");
      for (const id of ids) sellDollars(id, Math.min(posValue(id), toRepay * posValue(id) / mv / (1 - spread(id))), true);
      const rp = Math.min(G.cash, G.margin); G.margin -= rp; G.cash -= rp; flow("MARGIN", rp);
      log("bad", "Margin call! Your investments fell too far, so the broker sold some of them and repaid " + money(rp) + " of your loan.");
      G.events.push({ kind: "info", title: "Margin Call", text: "Your investments fell so far that your loan passed 70% of their value. The broker sold " + money(rp) + " of them to pay the loan down." });
    }
  }
  if (G.margin < 0.01) G.margin = 0;
  for (const id in G.pos) { const r = px(id, i0) ? px(id) / px(id, i0) - 1 : null; if (r != null && posValue(id) > 250 && Math.abs(r) > 0.25) log(r > 0 ? "good" : "bad", INSTR[id].name + " moved " + pct(r, 0) + " this month."); }

  roboInvest();
  checkUnlocks();
  record();
  checkAch();
  if (G.t >= gameLen()) endGame();
  save();
}
