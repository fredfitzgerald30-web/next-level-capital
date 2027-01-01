// Real price data, the made-up years after it ends, and the list of things you can own.
"use strict";

const D = window.NLC_DATA;
const S = D.series;
// the real data ends in Sep 2025; the timeline runs on to Dec 2050 with estimated months (buildFuture, below)
const REAL_END = D.months.length - 1;
(function extendMonths() { let [y, m] = D.months[REAL_END].split("-").map(Number); while (y < 2050 || m < 12) { if (++m > 12) { m = 1; y++; } D.months.push(y + "-" + String(m).padStart(2, "0")); } })();
const M = D.months.length;
const REAL_LAST = {};   // each series' last month of real data
for (const id in S) { let l = S[id].length - 1; while (l >= 0 && S[id][l] == null) l--; REAL_LAST[id] = l; while (S[id].length < M) S[id].push(null); }
const GAME_MONTHS = 480;   // 40 years (games saved before Oct 2026 keep their 20: G.len)
const REDERIVE = [];       // series built from others, rebuilt once a game's future is filled in
const refill = (arr, src) => { arr.length = 0; for (const v of src) arr.push(v); return arr; };
const setSeries = (k, a) => S[k] ? refill(S[k], a) : (S[k] = a);
const START_CASH = 4000, START_PAY = 4000, PAY_EVERY = 6;   // a paycheck every 6 months

// ---------- balance rules ----------
// Rules 2 (Dec 2026) list coins later, once most of their first run-up is behind them, and give the 2× and 3× funds the cost of resetting every day. A game saved before
// then has no G.rules and keeps the prices it started with, so nobody's game in progress changes under them.
// Rules 3 (Dec 2026) carry every company's real prices, dividends included, on to Sep 2025 (D.more), instead of estimates from 2017 to 2023.
// Rules 4 (Dec 2026) split each company's history into its price and the real dividends it paid (D.tr), and make pre-IPO companies fail more often.
// Rules 5 (Dec 2026) connect the economy: energy and shop companies follow fuel prices after the real data ends, and private companies, rents, renovations and bills react to prices.
const NEW_RULES = 5;
let RULES = NEW_RULES;     // the rules the price series are built for right now (set by buildFuture)

// ---------- derived series ----------
const savRate = [];     // annual
// A fund that resets to 2× or 3× every day loses a little to every swing: (L² − L) / 2 × the index's daily variance. The
// S&P 500 here is monthly, which hides those swings, so they come from the VIX (it runs a bit above what really happens).
const dayVar = i => Math.pow(0.85 * S.VIX[i] / 100, 2) / 12;
// It also borrows at more than a saver earns: FUND_LOAN a year on top of the savings rate.
const FUND_LOAN = 0.0125;
const levMove = (L, i, r, c, fee) => RULES >= 2 ? Math.exp(L * Math.log(1 + r) - (L * L - L) / 2 * dayVar(i) - (L - 1) * (c + FUND_LOAN / 12) - fee) : 1 + L * r - (L - 1) * c - fee;
function deriveSeries() {
  refill(savRate, S.Y10.map(y => Math.max(0.1, y - 1.75) / 100));
  const sav = [100], l2 = [100], l3 = [100], inv = [100];
  for (let i = 1; i < M; i++) {
    const r = S.SPX[i] / S.SPX[i - 1] - 1, c = savRate[i - 1] / 12, fee = 0.009 / 12;
    sav.push(sav[i - 1] * (1 + c));
    l2.push(Math.max(0.01, l2[i - 1] * levMove(2, i, r, c, fee)));
    l3.push(Math.max(0.01, l3[i - 1] * levMove(3, i, r, c, fee)));
    inv.push(Math.max(0.01, inv[i - 1] * (1 - r + c - fee)));
  }
  setSeries("SAV", sav); setSeries("L2X", l2); setSeries("L3X", l3); setSeries("INV", inv);
}
deriveSeries(); REDERIVE.push(deriveSeries);

// ---------- instrument registry ----------
const GROUPS = {
  cash:   { tab: "cash",   label: "Savings & bonds", spread: 0 },
  funds:  { tab: "funds",  label: "Index funds", spread: 0.001 },
  stocks: { tab: "stocks", label: "Stocks", spread: 0.001 },
  crops:  { tab: "commod", label: "Crops", spread: 0.005 },
  livestock: { tab: "commod", label: "Livestock & food", spread: 0.005 },
  energy: { tab: "commod", label: "Energy", spread: 0.005 },
  metals: { tab: "commod", label: "Metals & materials", spread: 0.005 },
  crypto: { tab: "crypto", label: "Crypto", spread: 0.01 },
};
const INSTR = {};
function reg(id, name, group, extra) { INSTR[id] = Object.assign({ id, name, group, series: S[id], marginable: true }, extra || {}); }
reg("SAV", "Savings", "cash", { marginable: false });
reg("BOND", "10-Year Treasury Bond Fund", "cash");
reg("SPX", "S&P 500 Index Fund", "funds");
reg("L2X", "2× Leveraged S&P 500 Fund", "funds", { lev: true });
reg("L3X", "3× Leveraged S&P 500 Fund", "funds", { lev: true });
reg("INV", "Inverse S&P 500 Fund (−1×)", "funds", { lev: true });
// coins get made-up names too, and their early prices are dropped: early trading was tiny and in pennies, so anyone
// holding a coin from the start won the game. Each coin lists once most of that first run-up is behind it.
const COINS = { C_BTC: ["Keystone Coin", "Digital coin"], C_LTC: ["Ember Coin", "Digital coin"], C_ETH: ["Lattice", "App platform coin"], C_ADA: ["Meridian", "App platform coin"], C_XRP: ["Courier", "Payments coin"], C_DOGE: ["Jester Coin", "Community coin"] };
const COIN_FROM = D.months.indexOf("2014-01");      // every coin, under the old rules
const COIN_LISTS = { C_BTC: "2018-01", C_LTC: "2018-01", C_ETH: "2018-01", C_ADA: "2018-01", C_XRP: "2018-01", C_DOGE: "2021-06" };
const COIN_REAL = {};      // each coin's full price history, before any months are dropped
function listCoins() {
  for (const id in COIN_REAL) { const from = RULES >= 2 ? D.months.indexOf(COIN_LISTS[id]) : COIN_FROM; for (let k = 0; k <= REAL_END; k++) S[id][k] = k < from ? null : COIN_REAL[id][k]; }
}
for (const [id, m] of Object.entries(D.meta)) {
  if (["SPX", "CPI", "Y10", "VIX", "SPXPX", "BOND"].includes(id) || m.group === "realestate") continue;
  if (m.group === "crypto") {
    COIN_REAL[id] = S[id].slice();
    const [name, sector] = COINS[id] || [m.name, "Digital coin"];
    reg(id, name, "crypto", { sector, marginable: false });
    continue;
  }
  reg(id, m.name, m.group, { ticker: m.ticker, sector: m.sector, marginable: true });
}
listCoins();
const CITIES = Object.entries(D.meta).filter(([, m]) => m.group === "realestate").map(([id, m]) => ({ id, name: m.name }));

const RECESSIONS = [["2001-03", "2001-11"], ["2007-12", "2009-06"], ["2020-02", "2020-04"]];

// ---------- the future: estimated months after the real data ends ----------
// A 40-year game runs past Sep 2025, so each game builds its own estimated future from its seed (a multiplayer room
// shares one). It replays the real years in a shuffled order, 12 months at a time and all assets together, so crashes, booms and how
// things move with each other stay realistic. Then it shifts each asset's average growth to J.P. Morgan's 2026
// Long-Term Capital Market Assumptions: US large-cap stocks 6.7% a year, inflation 2.4%, commodities 3.8%, gold 4.0%.
// Home prices grow 3.5% (core real estate's 8.1% minus its rent), the 10-year yield drifts toward 4.2% and bonds earn
// their yield. Coins replay their own real months with the trend taken out (futureCoins, below), because nobody publishes a long-term
// forecast for them: wild swings, no growth added. Games on the oldest rules still use 8% a year. A company whose real prices stop early carries
// on with the market's moves times its own beta, plus its own kind of noise.
const FUT = { mkt: Math.log(1.067) / 12, infl: Math.log(1.024) / 12, cmd: Math.log(1.038) / 12, gold: Math.log(1.04) / 12, home: Math.log(1.035) / 12, coin: Math.log(1.08) / 12, coins: Math.log(1.00) / 12, div: Math.log(1.015) / 12, y10: 4.2 };
const lnr = (s, i) => i > 0 && s[i] > 0 && s[i - 1] > 0 ? Math.log(s[i] / s[i - 1]) : null;
const HIST_MU = {};
function histMu(id) {   // average monthly log move over the series' real history
  if (HIST_MU[id] == null) { let a = 0, n = 0; for (let i = 1; i <= REAL_LAST[id]; i++) { const v = lnr(S[id], i); if (v != null) { a += v; n++; } } HIST_MU[id] = n ? a / n : 0; }
  return HIST_MU[id];
}
const STOCK_FIT = {};
function fitStock(id) {   // beta to the S&P 500 and leftover monthly swing, from real history
  const s = withDivs(id);
  const xs = [], ys = []; for (let i = 1; i <= REAL_LAST[id]; i++) { const y = lnr(s, i), x = lnr(S.SPX, i); if (y != null && x != null) { xs.push(x); ys.push(y); } }
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let cv = 0, vx = 0; for (let k = 0; k < xs.length; k++) { cv += (xs[k] - mx) * (ys[k] - my); vx += (xs[k] - mx) ** 2; }
  const beta = Math.min(2, Math.max(0.4, cv / vx));
  let e = 0; for (let k = 0; k < xs.length; k++) e += (ys[k] - my - beta * (xs[k] - mx)) ** 2;
  STOCK_FIT[id] = { mx, my, beta, sig: Math.min(0.15, Math.max(0.03, Math.sqrt(e / Math.max(1, xs.length - 2)))) };
}
const STOCK_OLD = {};      // each company's prices as older games knew them
for (const id in D.more) STOCK_OLD[id] = { s: S[id].slice(), last: REAL_LAST[id] };
// DIV: the dividend paid each month, as a share of that month's price. TR: the price with every dividend put back in.
const DIV = {}, TR = {};
const withDivs = id => RULES >= 4 && TR[id] ? TR[id] : S[id];
function addDivs(id, from) { let c = from > 0 && S[id][from - 1] ? TR[id][from - 1] / S[id][from - 1] : 1; for (let k = from; k < M; k++) { c *= 1 + (DIV[id][k] || 0); TR[id][k] = S[id][k] == null ? null : S[id][k] * c; } }
function listStocks() {
  for (const id in STOCK_OLD) {
    const { s, last } = STOCK_OLD[id], x = RULES >= 4 ? D.tr[id] : RULES >= 3 ? D.more[id] : null, f = x ? D.months.indexOf(x.from) : 0;
    for (let k = 0; k < M; k++) S[id][k] = x && k >= f && k < f + x.p.length ? x.p[k - f] : RULES >= 4 ? null : s[k];
    REAL_LAST[id] = x ? f + x.p.length - 1 : last;
    DIV[id] = new Array(M).fill(0); TR[id] = new Array(M).fill(null);
    if (RULES >= 4) { for (const k in x.d) DIV[id][f + +k] = x.d[k]; addDivs(id, 0); }
    fitStock(id);
  }
}
for (const id in S) if ((D.meta[id] || {}).group === "stocks") fitStock(id);
listStocks();
let FUTURE_SEED = null, FUT_SRC = null;   // FUT_SRC: which real month each estimated month replays
function buildFuture(seed, rules) {
  if (FUTURE_SEED === seed && RULES === rules) return; FUTURE_SEED = seed;
  if (RULES !== rules) { RULES = rules; listCoins(); listStocks(); for (const id in COIN_REAL) delete HIST_MU[id]; }
  const r = rng(seed * 41 + 2027); r(); r();
  const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const src = new Array(M).fill(0);
  // the real years are dealt like a shuffled deck, so each real year comes back at most once before any repeats
  const off = Math.floor(r() * 12), deck = [];
  for (let j = REAL_END + 1; j < M; j += 12) {
    if (!deck.length) { for (let b = 13 + off; b + 11 <= REAL_END; b += 12) deck.push(b); for (let k = deck.length - 1; k > 0; k--) { const x = Math.floor(r() * (k + 1)); [deck[k], deck[x]] = [deck[x], deck[k]]; } }
    const b = deck.pop(); for (let k = 0; k < 12 && j + k < M; k++) src[j + k] = b + k;
  }
  FUT_SRC = src;
  const anyMonth = id => { for (let t = 0; t < 60; t++) { const v = lnr(S[id], 1 + Math.floor(r() * REAL_LAST[id])); if (v != null) return v; } return 0; };
  const dy = (S.Y10[REAL_END] - S.Y10[0]) / REAL_END;   // rates fell for most of the real history, so take that trend out of the replayed moves
  for (let j = REAL_END + 1; j < M; j++) {
    const i = src[j], m = lnr(S.SPX, i) - histMu("SPX") + FUT.mkt;
    S.SPX[j] = S.SPX[j - 1] * Math.exp(m);
    S.SPXPX[j] = S.SPXPX[j - 1] * Math.exp(m - FUT.div);
    S.VIX[j] = S.VIX[i];
    S.Y10[j] = Math.max(0.5, S.Y10[j - 1] + (S.Y10[i] - S.Y10[i - 1] - dy) + 0.03 * (FUT.y10 - S.Y10[j - 1]));
    S.BOND[j] = S.BOND[j - 1] * (1 + S.Y10[j - 1] / 1200 - 7.5 * (S.Y10[j] - S.Y10[j - 1]) / 100);
    S.CPI[j] = S.CPI[j - 1] * Math.exp(lnr(S.CPI, i) - histMu("CPI") + FUT.infl);
  }
  for (const id in S) {
    const g = (D.meta[id] || {}).group;
    if (g === "crypto" && RULES >= 2) continue;   // coins have their own part, below
    if (["crops", "livestock", "energy", "metals", "realestate", "crypto"].includes(g)) {
      const target = g === "realestate" ? FUT.home : g === "crypto" ? FUT.coin : id === "GOLD" ? FUT.gold : FUT.cmd, mu = histMu(id);
      for (let j = REAL_LAST[id] + 1; j < M; j++) { const v = j > REAL_END ? lnr(S[id], src[j]) : null; S[id][j] = S[id][j - 1] * Math.exp((v != null ? v : anyMonth(id)) - mu + target); }
    } else if (g === "stocks") {
      const f = STOCK_FIT[id], real = withDivs(id).slice(0, REAL_LAST[id] + 1);
      // rules 5: what's left after the market is the company's own real move from the replayed month, so an oil company still moves with oil
      const own = j => { const a = RULES >= 5 && j > REAL_END ? lnr(real, src[j]) : null, x = a == null ? null : lnr(S.SPX, src[j]); return x == null ? f.sig * gauss() : Math.max(-0.5, Math.min(0.5, a - f.my - f.beta * (x - f.mx))); };
      for (let j = REAL_LAST[id] + 1; j < M; j++) {
        const rf = Math.max(0.1, S.Y10[j - 1] - 1.75) / 1200, lm = lnr(S.SPX, j);
        // a company that pays dividends keeps paying them in the same months, and its price grows by what's left
        if (RULES >= 4 && DIV[id]) DIV[id][j] = Math.min(0.02, DIV[id][j - 12]);
        S[id][j] = S[id][j - 1] * Math.exp(rf + f.beta * (lm - rf) - f.sig * f.sig / 2 + own(j)) / (RULES >= 4 && DIV[id] ? 1 + DIV[id][j] : 1);
      }
      if (RULES >= 4 && DIV[id]) addDivs(id, REAL_LAST[id] + 1);
    }
  }
  if (RULES >= 2) futureCoins(seed, src);
  for (const f of REDERIVE) f();
}
// Coins after the real data (they used to stop there, and players missed them). They have only been around for a few of the real years, so a replayed year from before them borrows one
// of their own real years instead, the same one for every coin, so they still boom and crash together. It has its own dice, so nothing
// else in a saved game changes. Their average growth is FUT.coins: none.
function futureCoins(seed, src) {
  const r = rng(seed * 67 + 4099), first = firstIdx("C_BTC") + 1, n = REAL_END - first + 1; r(); r(); r();
  const off = Math.floor(r() * n), deck = [], use = new Array(M).fill(0), lent = [];
  for (let j = REAL_END + 1; j < M; j += 12) {
    const own = src[j] >= first;
    if (!own && !deck.length) { for (let x = 0; x + 12 <= n; x += 12) deck.push(off + x); for (let k = deck.length - 1; k > 0; k--) { const x = Math.floor(r() * (k + 1)); [deck[k], deck[x]] = [deck[x], deck[k]]; } }
    const b = own ? 0 : deck.pop();
    for (let k = 0; k < 12 && j + k < M; k++) { use[j + k] = own ? src[j + k] : first + (b + k) % n; lent[j + k] = !own; }
  }
  // what the replayed years average on their own: those start partway through the coins' history, so it isn't quite the coins' own average
  const years = []; for (let b = 13 + (src[REAL_END + 1] - 13) % 12; b + 11 <= REAL_END; b += 12) if (b >= first) for (let k = 0; k < 12; k++) years.push(b + k);
  for (const id in COIN_REAL) {
    const mu = histMu(id), f = firstIdx(id) + 1, a = years.map(i => lnr(S[id], i)).filter(v => v != null), muY = a.reduce((x, v) => x + v, 0) / Math.max(1, a.length);
    for (let j = REAL_END + 1; j < M; j++) {
      const any = lnr(S[id], f + Math.floor(r() * (REAL_END - f + 1))), v = lnr(S[id], use[j]);   // a coin that hadn't started yet uses any month of its own
      S[id][j] = S[id][j - 1] * Math.exp((v == null ? any - mu : v - (lent[j] ? mu : muY)) + FUT.coins);
    }
  }
}
const isEstimate = i => i > REAL_END;

// ---------- helpers ----------
const $ = id => document.getElementById(id);
const idxOf = ym => D.months.indexOf(ym);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtDate = i => { const [y, m] = D.months[i].split("-"); return MON[+m - 1] + " " + y; };   // real dates: only shown once the game is over
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthOf = i => +D.months[i].slice(5) - 1;
const gameLen = () => (G && G.len) || GAME_MONTHS;
const gameYear = t => Math.min(gameLen() / 12, Math.floor(t / 12) + 1);
const gmDate = i => "Yr " + gameYear(i - G.start) + " · " + MON[monthOf(i)];   // what the player sees: game year and month, never the real year
// money, one way everywhere: money() where there's room ($1,234, $1.42M), compact() where there isn't ($1.2k, $1.4M)
const BIG_UNITS = [[1e12, "T"], [1e9, "B"], [1e6, "M"]];
const minus = x => x < 0 ? "−" : "";
function money(x, dp = 0) {
  const a = Math.abs(x), u = BIG_UNITS.find(([n]) => a >= n * 0.999995);
  return minus(x) + "$" + (u ? (a / u[0]).toFixed(2) + u[1] : a.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp }));
}
function compact(x) {
  const a = Math.abs(x); if (a < 999.5) return minus(x) + "$" + Math.round(a);
  const [n, l] = [...BIG_UNITS, [1e3, "k"]].find(([n]) => a >= n * 0.9995), v = a / n;
  return minus(x) + "$" + (v < 99.95 ? v.toFixed(1).replace(/\.0$/, "") : Math.round(v)) + l;
}
function price(x) {
  if (x == null) return "—";
  if (x >= 1000) return x.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (x >= 1) return x.toFixed(2);
  return x.toPrecision(3);
}
function pct(x, dp = 1) { if (x == null || !isFinite(x)) return "—"; return (x >= 0 ? "+" : "−") + Math.abs(x * 100).toFixed(dp) + "%"; }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function ncdf(x) { const t = 1 / (1 + 0.2316419 * Math.abs(x)); const d = 0.3989423 * Math.exp(-x * x / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; }
function bs(Sx, K, T, r, sig, type) {
  const d1 = (Math.log(Sx / K) + (r + sig * sig / 2) * T) / (sig * Math.sqrt(T)), d2 = d1 - sig * Math.sqrt(T);
  return type === "call" ? Sx * ncdf(d1) - K * Math.exp(-r * T) * ncdf(d2) : K * Math.exp(-r * T) * ncdf(-d2) - Sx * ncdf(-d1);
}
// an estimated month is in a recession when the real month it replays was
function inRecession(i) { const ym = D.months[i > REAL_END && FUT_SRC ? FUT_SRC[i] : i]; return RECESSIONS.some(([a, b]) => ym >= a && ym <= b); }
