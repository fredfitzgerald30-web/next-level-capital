// The game on a phone: your money at the top, tabs under your thumb, and a Buy and Sell button on every line.
"use strict";

const phone = () => window.innerWidth <= 900;   // the same width as the phone styles in game.css
ui.tab = "now"; ui.sub = {}; ui.spot = {}; ui.kept = {};       // the open tab, the part of it that's open, and how far down each one was

// what the tabs are called: the board's groups with names short enough to fit
const TAB_NAMES = { save: ["Savings", "safe"], stock: ["Stocks", "cert"], goods: ["Goods", "metal"], homes: ["Homes", "house"], coins: ["Crypto", "coin"], private: ["Deals", "briefcase"] };
const SUB_NAMES = { stocks: "Stocks", leverage: "Borrow", options: "Options", metals: "Metals", crops: "Farm", energy: "Energy", preipo: "Startups", funds: "Funds", wallst: "Wall St." };
const BOLT = '<svg width="22" height="22" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" aria-hidden="true"><path d="M36 5L13 36h16l-3 23 25-33H34z"/></svg>';
const PERSON = '<svg width="20" height="20" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" aria-hidden="true"><circle cx="32" cy="21" r="12"/><path d="M10 57c2-14 11-20 22-20s20 6 22 20"/></svg>';
const openGroups = () => BOARD.map(([id, name, opps]) => [id, name, opps.filter(isOpen)]).filter(g => g[2].length);
const groupOf = opp => BOARD.find(g => g[2].includes(opp))[0];

// ---------- one line per investment ----------
// name and price on the left, what you have in the middle, the buttons on the right
function line({ key, name, act = "", flag = "", under, mid, btns, own }) {
  return `<div class="line ${own ? "own" : ""}" id="ln-${key}"><div class="l-n"><h3>${act ? `<button ${act}>${name}</button>` : name}</h3><div class="l-p">${under}</div></div><div class="l-m">${flag}${mid}</div><div class="btns">${btns}</div></div>`;
}
const flagDot = id => { const n = inNews(id), s = storyFor(id); return n || s ? `<span class="l-f" title="${esc((n || s).h)}">News</span>` : ""; };
const haveNow = (value, profit) => `<b>${compact(value)}</b><span class="${dirCls(profit)}">${profit < 0 ? "−" : "+"}${compact(Math.abs(profit))}</span>`;
function investLine(id) {
  const ins = INSTR[id], p = px(id), p1 = px(id, I() - 1), fund = { SAV: "sav", BOND: "bonds", SPX: "index" }[id], own = units(id) > 0;
  const under = id === "SAV" ? `<span class="px">${(savRate[I()] * 100).toFixed(2)}% a year</span>` : pxLine(id, p, p1 ? p / p1 - 1 : null, id === "SPX" || id === "BOND" ? "n" : "p", id === "BOND" ? "pays " + S.Y10[I()].toFixed(2) + "%" : id === "SPX" ? "this month" : "");
  return line({ key: id, own, name: esc(fund ? OPP[fund].name : ins.name), act: fund ? `data-a="q" data-opp="${fund}"` : hasPage(id) ? `data-a="asset" data-id="${id}"` : "", flag: flagDot(id), under,
    mid: own ? haveNow(posValue(id), profitOf(id)) : id === "SAV" ? "" : spark(ins.series, 52, 26, 24), btns: id === "SAV" ? tradePair(id, "Take out", "Put in") : tradePair(id) });
}
const tradePair = (id, sell = "Sell", buy = "Buy") => amtBtn(sell, sellSize(id).dollars, `data-a="sell" data-id="${id}" ${units(id) ? "" : "disabled"}`) + amtBtn(buy, buySize(id).dollars, `data-a="buy" data-id="${id}" ${available(id) && G.cash >= (isStock(id) ? shareCost(id) : 1) ? "" : "disabled"}`);
function cdLines() {
  const amt = sizeOf("CD", G.cash, 100), off = amt < 100 ? "disabled" : "", worth = sumOf(G.cds, cdValue);
  return line({ key: "cd", own: G.cds.length, name: "CDs", act: 'data-a="q" data-opp="cd"', flag: flagDot("@cd"), under: `<span class="px">${(cdRate(12) * 100).toFixed(2)}% or ${(cdRate(60) * 100).toFixed(2)}%</span>`, mid: worth ? haveNow(worth, worth - sumOf(G.cds, c => c.amount)) : "",
    btns: amtBtn("1-yr", amt, `data-a="cd" data-term="12" ${off}`) + amtBtn("5-yr", amt, `data-a="cd" data-term="60" ${off}`) }) + ownCds();
}
const ownCds = () => G.cds.map((c, k) => line({ key: "cd" + k, own: 1, name: `${c.term / 12}-year CD`, under: `<span class="px">${yrMo(Math.max(1, c.t0 + c.term - G.t))} left</span>`, mid: haveNow(cdValue(c), cdValue(c) - c.amount), btns: `<button class="btn" data-a="cdbreak" data-k="${k}">cash out</button>` })).join("");
// two houses bought in one city in the same month still open one at a time
const homeKey = (p, k) => mortKey(p) + "." + G.props.slice(0, k).filter(q => mortKey(q) === mortKey(p)).length;
// a house you own is one line too, and "manage" opens its rent, mortgage and repairs
function homeLines() {
  const own = G.props.map((p, k) => { const key = homeKey(p, k), open = !!ui.more[key];
    return line({ key: "prop" + k, own: 1, name: esc(p.name.split(",")[0]), flag: flagDot(p.city), under: `<span class="px">${p.vacant ? "empty" : money(rentOf(p)) + " rent"}</span>`, mid: haveNow(propValue(p) - p.loan, propProfit(p)), btns: `<button class="btn" data-a="more" data-card="${key}" aria-expanded="${open}">${open ? "close" : "manage"}</button>` }) + (open ? `<div class="minis one">${homeCard(p, k)}</div>` : ""); }).join("");
  const sale = CITIES.filter(c => S[c.id][I()] != null).sort((a, b) => a.name.localeCompare(b.name)).map(c => {
    const v = S[c.id][I()], v12 = S[c.id][I() - 12], left = roomLeft("home:" + c.id, LIMITS.home) >= 1, dn = v * 0.23, all = v * 1.03;
    return line({ key: c.id, name: esc(c.name.split(",")[0]), flag: flagDot(c.id), under: pxLine(c.id, v, v12 ? v / v12 - 1 : null, "m"), mid: !left ? "none left" : RULES < 5 ? "" : `<b class="${fairRent(c.id) / v > 0.0044 ? "up" : fairRent(c.id) / v < 0.0036 ? "dn" : ""}">${money(fairRent(c.id))}</b><span>pay ${money(payFor(v * 0.8, mortRate()))}</span>`,
      btns: homeBtn("Loan", dn, `data-a="prop" data-id="${c.id}" data-mode="m" ${left && G.cash >= dn ? "" : "disabled"}`) + homeBtn("Cash", all, `data-a="prop" data-id="${c.id}" data-mode="c" ${left && G.cash >= all ? "" : "disabled"}`) }); }).join("");
  return (own ? `<h2 class="l-h">Your houses</h2><div class="lines one" id="lines-own">${own}</div>` : "") + `<h2 class="l-h">For sale <span>Loan: 20% down, ${(mortRate() * 100).toFixed(2)}% a year</span></h2><div class="lines" id="lines-sale">${sale}</div>` + tabNote(`${RULES < 5 ? "" : "The big number is the rent each month, green if it's high for the price and red if it's low. Under it is the loan payment. "}Buying costs 3% and selling costs 6%.`);
}
const homeBtn = (word, cost, attrs) => `<button class="btn amtb" ${attrs}><span>${word}</span> <b>${compact(cost)}</b></button>`;

// ---------- the tabs ----------
const listed = ids => ids.filter(id => available(id) || units(id)).sort((a, b) => Math.max(firstIdx(a), G.start) - Math.max(firstIdx(b), G.start) || INSTR[a].name.localeCompare(INSTR[b].name));
const lines = (...groups) => `<div class="lines" id="lines-${groups[0]}">${listed(idsIn(...groups)).map(investLine).join("")}</div>`;
const tabNote = text => `<p class="l-note">${text}</p>`, GOODS_NOTE = "Tap a name to bet on its price. Each trade costs 0.5%.";
const LINES = {   // the parts of the board that are lines on a phone; the rest keep their cards
  stocks: () => lines("stocks") + tabNote("Tap a name for its history. Each trade costs 0.1%.") + dripRow(),
  metals: () => betCards("metals") + lines("metals") + tabNote(GOODS_NOTE), crops: () => betCards("crops", "livestock") + lines("crops", "livestock") + tabNote(GOODS_NOTE), energy: () => betCards("energy") + lines("energy") + tabNote(GOODS_NOTE),
  realestate: homeLines, crypto: () => lines("crypto") + tabNote("Each trade costs 1%, and you can't borrow against coins."),
};
const SAVE_KEYS = { sav: "SAV", cd: "cd", bonds: "BOND", index: "SPX" };
const saveLines = opps => `<div class="lines">${opps.map(o => o === "cd" ? cdLines() : investLine(SAVE_KEYS[o])).join("")}</div>`;
// things you own that are sold on their own tab
function otherLines() {
  const have = groupValues(), b = G.bets[0], go = (key, name, value, act) => value >= 1 ? line({ key, own: 1, name, under: "", mid: `<b>${compact(value)}</b>`, btns: `<button class="btn" ${act}>see</button>` }) : "";
  return go("homes", G.props.length > 1 ? G.props.length + " houses" : "House", have.homes, 'data-a="tab" data-g="homes"')
    + go("bets", "Price bets", sumOf(G.bets, betValue), `data-a="sub" data-g="goods" data-o="${b ? { metals: "metals", energy: "energy" }[INSTR[b.id].group] || "crops" : ""}"`)
    + go("options", "Options and insurance", sumOf(G.opts, o => o.cost) + sumOf(G.ins, insValue), 'data-a="sub" data-g="stock" data-o="options"')
    + go("private", "Private deals", have.private, 'data-a="tab" data-g="private"');
}
// what you own, in the board's order, so a line never moves because its price did
function yourLines() {
  const all = ["SAV", "BOND", "SPX", ...listed(idsIn("stocks")), "L2X", "L3X", "INV", ...listed(idsIn("metals", "crops", "livestock", "energy", "crypto"))].filter(id => INSTR[id]);
  const ids = all.filter(id => units(id) > 0 || ui.kept[id] && available(id)), own = ids.map(investLine).join("") + ownCds() + otherLines();
  for (const id of ids) ui.kept[id] = 1;   // sell all of something and its line stays until you leave, so a second tap can't land on the next one
  if (!openGroups().length) return "";
  return own ? `<h2 class="l-h">You own${G.cash > 1000 && G.cash > netWorth() * 0.5 ? " <span>Over half your money is in pocket cash</span>" : ""}</h2><div class="lines">${own}</div>` : `<h2 class="l-h">Start here</h2>${saveLines(openGroups()[0][2])}`;
}
const subOf = (id, opps) => opps.includes(ui.sub[id]) ? ui.sub[id] : opps[0];
function tabBody() {
  if (ui.tab === "now") return yourLines();
  if (ui.tab === "you") return "";
  const [id, name, opps] = openGroups().find(g => g[0] === ui.tab), sub = subOf(id, opps);
  if (id === "save") return `<h2 class="sr">${name}</h2>` + saveLines(opps);
  const top = `<div class="subs">${opps.length < 2 ? `<h2>${name}</h2>` : opps.map(o => `<button data-a="sub" data-g="${id}" data-o="${o}" aria-pressed="${o === sub}">${SUB_NAMES[o] || OPP[o].name}</button>`).join("")}${lessonBtn(sub)}</div>`;
  return top + (LINES[sub] ? `<section id="card-${sub}" aria-label="${esc(OPP[sub].name)}">${LINES[sub]()}</section>` : CARDS[sub]());
}
function renderPhone() {
  const groups = openGroups();
  if (ui.tab !== "now" && ui.tab !== "you" && !groups.some(g => g[0] === ui.tab)) ui.tab = "now";
  document.body.dataset.tab = ui.tab;
  $("jump").hidden = true;
  patch($("auction"), ui.tab === "now" ? cardAuction() : "");
  patch($("board"), tabBody());
  patch($("hud"), hud()); { const v = netWorth(); tweenNum($("hudNw"), v, hudNum, 1100); glowMove($("hudNw"), v, nwKey()); } patch($("dock"), dock(groups));
  fitDock();
}
const fitDock = () => document.documentElement.style.setProperty("--dock", $("dock").offsetHeight + "px");   // the bars and messages sit on top of it
const hudNum = v => Math.abs(v) >= 1e7 ? compact(v) : money(v);
function hud() {
  const nw = netWorth(), lead = nw - roboValue(), pay = PAY_EVERY - G.t % PAY_EVERY, room = G.room && standings(), rank = room ? room.findIndex(r => r.you) + 1 : 0;
  return `<div class="h-row"><div class="h-c"><span class="h-l">Pocket cash</span><b class="h-v" id="hudCash">${money(G.cash)}</b><span class="h-n">${G.layoff >= pay ? "no pay" : "+" + compact(G.pocket)} in ${pay} mo</span></div>
    <div class="h-c"><span class="h-l">Net worth</span><b class="h-v" id="hudNw">${hudNum(nw)}</b><span class="h-n">${room && room.length > 1 ? `<b>${ordinal(rank)} of ${room.length}</b>` : !G.t ? "even with Robo" : `<b class="${lead >= 0 ? "y" : "n"}">${lead >= 0 ? "+" : "−"}${compact(Math.abs(lead))}</b> vs Robo`}</span></div>
    <button class="pausebtn" data-a="tab" data-g="you" aria-label="You: the race, what you own and your goals" aria-current="${ui.tab === "you"}">${PERSON}</button>${pauseBtn()}</div>
    <div class="h-t"><span id="hudYear"></span><div class="ruler" aria-hidden="true">${rulerTicks(gameLen() / 12)}</div><span>${MONTH_NAMES[monthOf(I())].slice(0, 3)}</span></div>`;
}
const bidding = () => { const a = auctionNow(); return !!a && !!aucShown(a) && aucOpen(a); };
// how much each trade uses: one choice for every line, so it's never more than a tap away
function dock(groups) {
  const sub = ui.tab === "now" ? "now" : ui.tab === "you" ? "" : subOf(ui.tab, groups.find(g => g[0] === ui.tab)[2]);
  const sizes = sub && !["options", "preipo", "funds", "wallst"].includes(sub) && (sub !== "realestate" || G.props.some((p, k) => p.loan > 0 && ui.more[homeKey(p, k)]));
  const tab = (id, name, icon, dot) => `<button class="d-t" data-a="tab" data-g="${id}" aria-current="${ui.tab === id}">${icon}<span>${name}</span>${dot ? '<i role="img" aria-label="Auction open"></i>' : ""}</button>`;
  return `${sizes ? `<div class="d-s"><span>Trade</span>${pickRow("*", SIZES.map(x => x[1]), "How much each trade uses")}</div>` : ""}<nav class="d-n" aria-label="Investments">${tab("now", "Now", BOLT, ui.tab !== "now" && bidding())}${groups.map(([id]) => tab(id, TAB_NAMES[id][0], ic(TAB_NAMES[id][1], 22, 4))).join("")}</nav>`;
}
// a story's own buttons, so you can act on it without looking for the investment
function storyTrade(s) {
  if (!isOpen(storyOpp(s))) return "";
  const id = INSTR[s.id] ? s.id : (BIG[s.kind] || {}).id;
  return s.kind !== "home" && id && INSTR[id] ? tradePair(id) : s.kind === "home" ? `<button class="btn" data-a="tab" data-g="homes">see homes</button>` : "";
}

// ---------- moving around ----------
const spotKey = () => ui.tab + (ui.sub[ui.tab] || "");
function goTab(tab, sub) {
  const same = tab === ui.tab && (!sub || sub === ui.sub[tab]);
  const on = document.activeElement;   // someone using a keyboard keeps their place when the button they pressed is gone
  ui.spot[spotKey()] = window.scrollY;
  ui.tab = tab; if (sub) ui.sub[tab] = sub; if (!same) ui.kept = {};
  ui.clicked = null; ui.still = true; render(); ui.still = false;   // a new tab is just there: nothing slides into place under your thumb
  if (on && on !== document.body && !on.getClientRects().length) { const b = document.querySelector('#dock [aria-current="true"], #hud [aria-current="true"]'); if (b) b.focus({ preventScroll: true }); }
  window.scrollTo({ top: same ? 0 : ui.spot[spotKey()] || 0, behavior: "instant" });   // tapping the open tab goes back to its top
}
// to one investment's line, wherever you are
function goLine(opp, key) {
  goTab(groupOf(opp), opp);
  const el = $("ln-" + (key || SAVE_KEYS[opp])); if (!el) return window.scrollTo({ top: 0, behavior: "instant" });   // no line of its own: the top of its tab
  el.scrollIntoView({ behavior: "instant", block: "center" }); el.classList.add("flash");
}
// swipe sideways to the next tab
let swipeAt = null;
document.addEventListener("touchstart", e => { const t = e.touches[0]; swipeAt = phone() && e.touches.length === 1 && e.target.closest("#main") && t.clientX > 28 && t.clientX < window.innerWidth - 28 ? [t.clientX, t.clientY] : null; }, { passive: true });
document.addEventListener("touchend", e => {
  if (!swipeAt || ui.modal) return;
  const t = e.changedTouches[0], dx = t.clientX - swipeAt[0], dy = t.clientY - swipeAt[1]; swipeAt = null;
  if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2.5) return;
  const tabs = ["now", ...openGroups().map(g => g[0])], to = tabs[tabs.indexOf(ui.tab) + (dx < 0 ? 1 : -1)]; if (to) goTab(to);
});
// turning a tablet, or a window made narrower, switches between the two layouts
let wasPhone = phone();
window.addEventListener("resize", () => { if (phone() !== wasPhone) { wasPhone = phone(); render(); } if (wasPhone) fitDock(); });
