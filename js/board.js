// The investment cards.
"use strict";

// =====================================================================
// small formatters
// =====================================================================
const m2 = x => money(Math.abs(x) < 0.005 ? 0 : x, 2);   // to the cent
function fmtUnits(u) { return Math.abs(u - Math.round(u)) < 1e-6 ? Math.round(u).toLocaleString("en-US") : u < 10 ? u.toFixed(3) : u.toFixed(1); }
const dirCls = v => v > 0.004 ? "up" : v < -0.004 ? "dn" : "";
// a price change as a colored chip; on a new month it rolls in from the direction of the move (see animateTicks)
function chip(x) { if (x == null || !isFinite(x)) return ""; return `<span class="chip ${x >= 0 ? "up" : "dn"}"><i class="ar">${x >= 0 ? "▲" : "▼"}</i><span class="cn">${Math.abs(x * 100).toFixed(2)}%</span></span>`; }
// a price line that animates when the month turns: data-v is the new price, data-r the change shown in the chip
function pxLine(id, v, r, fmt = "p", label) { return `<span class="px" data-pid="${id}" data-v="${v}" data-r="${r == null ? "" : r}" data-f="${fmt}">${fmt === "n" ? "" : `<span class="pv">${fmt === "m" ? money(v) : "$" + price(v)}</span>`}${chip(r)}${label ? `<span class="pl">${label}</span>` : ""}</span>`; }
function firstOf(s) { for (let k = 0; k < s.length; k++) if (s[k] != null) return k; return 0; }
// the last n months as a small chart, green if it ends higher than it starts and red if lower
function spark(series, w, h, n) {
  const a = Math.max(I() - n, firstOf(series)), pts = [];
  for (let k = a; k <= I(); k++) if (series[k] != null) pts.push(series[k]);
  if (pts.length < 2) return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"></svg>`;
  let lo = Math.min(...pts), hi = Math.max(...pts); if (hi === lo) hi = lo * 1.01 + 0.01; lo -= (hi - lo) * 0.18;
  let d = `M0 ${h}`; pts.forEach((v, k) => d += `L${(k / (pts.length - 1) * w).toFixed(1)} ${(h - (v - lo) / (hi - lo) * h).toFixed(1)}`);
  const top = d.slice(d.indexOf("L") + 1), color = pts[pts.length - 1] >= pts[0] ? "up" : "dn";
  return `<svg class="spk" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" width="${w}" height="${h}" aria-hidden="true"><path class="sf ${color}" d="${d}L${w} ${h}Z"/><path class="sl ${color}" d="M${top}"/></svg>`;
}

// =====================================================================
// cards
// =====================================================================
// ---------- trade sizes: a share of what you have, so they grow as you do ----------
const SIZES = [[0.1, "10%"], [0.25, "25%"], [0.5, "50%"], [1, "All"]];
const BIG_SIZES = [[0, "Min"], [0.1, "10%"], [0.25, "25%"], [0.5, "50%"]];   // private deals start at a minimum
const FUND_STEPS = [1, 2, 4], CONTRACTS = [1, 5, 10];                         // times the fund's minimum; options go by the contract
const picked = (key, list) => Math.min(ui.qty[list === SIZES && phone() ? "*" : key] || 0, list.length - 1);   // a phone has one size for every trade
function pickRow(key, labels, label) {
  const sel = Math.min(ui.qty[key] || 0, labels.length - 1);
  return `<div class="qty" role="group" aria-label="${esc(label)}">${labels.map((l, k) => `<button data-a="qty" data-key="${key}" data-k="${k}" aria-pressed="${k === sel}">${l}</button>`).join("")}</div>`;
}
const sizeRow = (key, label) => pickRow(phone() ? "*" : key, SIZES.map(x => x[1]), label), bigRow = (key, label) => pickRow(key, BIG_SIZES.map(x => x[1]), label);
// the chosen share of `have`, in whole dollars, and never under `least` while you have that much
function sizeOf(key, have, least = 1) { const f = SIZES[picked(key, SIZES)][0]; return f === 1 ? have : Math.min(have, Math.max(least, Math.floor(have * f))); }
const bigSize = (key, min) => Math.max(min, Math.floor(G.cash * BIG_SIZES[picked(key, BIG_SIZES)][0]));
const fundSize = (kind, k) => FUNDS[kind].min * FUND_STEPS[picked("FUND" + kind + k, FUND_STEPS)];
const isStock = id => INSTR[id].group === "stocks";   // stocks trade in whole shares, everything else in dollars
const shareCost = id => px(id) / (1 - spread(id));
function buySize(id) {   // what the buy button spends, and for a stock how many shares that is
  if (!available(id)) return { dollars: 0, n: 0 };
  if (!isStock(id)) return { dollars: sizeOf(id, G.cash) };
  const most = Math.floor(G.cash / shareCost(id) + 1e-9), n = Math.min(most, Math.max(1, Math.floor(sizeOf(id, G.cash) / shareCost(id) + 1e-9)));
  return { n, dollars: n * shareCost(id) };
}
function sellSize(id) {   // what the sell button sells: units of it, and what they're worth
  const u = units(id), f = SIZES[picked(id, SIZES)][0], v = posValue(id);
  if (!u || !v) return { u: 0, dollars: 0 };
  const part = f === 1 ? u : isStock(id) ? Math.min(u, Math.max(1, Math.round(u * f))) : u * Math.min(1, Math.max(1, Math.floor(v * f)) / v);
  return { u: part, dollars: part * px(id) };
}
// a button with its amount on it: "Buy $420"
const amtBtn = (word, dollars, attrs) => `<button class="btn amtb" ${attrs}><span>${word}</span>${dollars >= 1 ? ` <b>${money(dollars)}</b>` : ""}</button>`;
const tradeBtns = (id, sell = "Sell", buy = "Buy") => `<div class="btns">${amtBtn(sell, sellSize(id).dollars, `data-a="sell" data-id="${id}" ${units(id) ? "" : "disabled"}`)}${amtBtn(buy, buySize(id).dollars, `data-a="buy" data-id="${id}"`)}</div>`;
// what you have in an investment, and under it what it has made or lost
function worth(profit, value, key, word = "profit") {
  return `<div class="worthline"><span class="amt" data-tw="${key}" data-to="${value}">${m2(value)}</span><span class="gain ${dirCls(profit)}">${Math.abs(profit) < 0.005 ? value >= 0.005 ? "no change yet" : "nothing in it yet" : `${profit < 0 ? "−" : "+"}${m2(Math.abs(profit))} ${profit < 0 ? "loss" : word}`}</span></div>`;
}
// the same on a small card: two plain lines, always there, so buying never changes the card's height
function holding(id, u) {
  const v = posValue(id), p = profitOf(id), flat = Math.abs(p) < 0.005;
  return `<div class="facts hold"><div><span>${isStock(id) && u ? `${fmtUnits(u)} ${u === 1 ? "share" : "shares"}` : "You own"}</span><span data-tw="${id}" data-to="${v}">${m2(v)}</span></div><div><span>${p < 0 && !flat ? "Loss" : "Profit"}</span><span class="${flat ? "" : dirCls(p)}">${flat ? "—" : (p < 0 ? "−" : "+") + m2(Math.abs(p))}</span></div></div>`;
}
const lessonBtn = opp => `<button class="lessonbtn" data-a="q" data-opp="${opp}" aria-label="${esc(OPP[opp].name)} lesson">Lesson</button>`;

function cardSav() {
  return `<section class="card" id="card-sav">${lessonBtn("sav")}${newsFlag("SAV")}<h2>Savings</h2><div class="cin">
    <div class="art">${ic("safe", 46, 1.8)}</div>
    <p class="sub">Earning <b>${(savRate[I()] * 100).toFixed(2)}%</b> a year</p>
    ${worth(profitOf("SAV"), posValue("SAV"), "sav", "interest")}
    ${sizeRow("SAV", "How much to move")}
    ${tradeBtns("SAV", "Take out", "Put in")}</div></section>`;
}
function cardCD() {
  const amt = sizeOf("CD", G.cash, 100), off = amt < 100 ? "disabled" : "";
  const bal = G.cds.reduce((a, c) => a + cdValue(c), 0), prof = G.cds.reduce((a, c) => a + cdValue(c) - c.amount, 0);
  const held = G.cds.map((cd, k) => { const left = Math.max(1, cd.t0 + cd.term - G.t), f = Math.min(1, (G.t - cd.t0) / cd.term) * 100; return `<div class="cdr" title="${cd.term / 12}-year CD at ${(cd.rate * 100).toFixed(2)}%"><span>${cd.term / 12}-yr <b>${compact(cdValue(cd))}</b></span><i style="--f:${f.toFixed(1)}%"></i><span>${yrMo(left)} left</span><button data-a="cdbreak" data-k="${k}" aria-label="Cash out this CD early">cash out</button></div>`; }).join("");
  return `<section class="card" id="card-cd">${lessonBtn("cd")}${newsFlag("@cd")}<h2>CDs</h2><div class="cin">
    <div class="art">${held ? `<div class="cds">${held}</div>` : ic("term", 46, 1.8)}</div>
    <p class="rates">${off ? "A CD needs at least $100. " : ""}<span>1-yr <b>${(cdRate(12) * 100).toFixed(2)}%</b></span><span>5-yr <b>${(cdRate(60) * 100).toFixed(2)}%</b></span></p>
    ${worth(prof, bal, "cd", "interest")}
    ${sizeRow("CD", "How much of your pocket cash")}
    <div class="btns">${amtBtn("1-yr", amt, `data-a="cd" data-term="12" ${off}`)}${amtBtn("5-yr", amt, `data-a="cd" data-term="60" ${off}`)}</div></div></section>`;
}
function cardFund(opp, id, title, art, sub) {
  return `<section class="card" id="card-${opp}">${lessonBtn(opp)}${newsFlag(id)}<h2>${title}</h2><div class="cin">
    <div class="art">${art}</div><p class="sub">${sub}</p>
    ${worth(profitOf(id), posValue(id), opp)}
    ${sizeRow(id, "How much to trade")}
    ${tradeBtns(id)}</div></section>`;
}
// "In the news" on an investment's card while the latest headline is about it
const inNews = id => (G.news || []).find(n => G.t - n.t < 3 && n.ids && n.ids.includes(id));
const hasPage = id => INSTR[id].group === "stocks" || canBet(id);   // stocks, metals, crops and energy open their own page
const newsFlag = id => { const n = inNews(id); const s = !n && storyFor(id); return n ? `<span class="innews" title="${esc(n.h)}">In the news</span>` : s ? `<span class="innews" title="${esc(s.h)}">Story</span>` : ""; };
function mini(card, id) {
  if (phone()) return investLine(id);
  const ins = INSTR[id], p = px(id), p1 = px(id, I() - 1), r = p1 ? p / p1 - 1 : null, u = units(id);
  const page = hasPage(id), yld = ins.group === "stocks" ? yieldOf(id) : 0, bets = canBet(id) ? G.bets.filter(b => b.id === id).length : 0;
  return `<div class="mini ${u ? "own" : ""}" ${page ? `data-a="asset" data-id="${id}"` : ""}>${newsFlag(id)}<h3>${page ? `<button data-a="asset" data-id="${id}" aria-label="${esc(ins.name)}: history and details">${esc(ins.name)}</button>` : esc(ins.name)}</h3>${ins.ticker || ins.sector ? `<div class="tk">${esc(ins.sector || ins.ticker)}${yld ? ` · pays ${(yld * 100).toFixed(1)}%` : ""}</div>` : ""}
    <div class="spkw">${spark(ins.series, 180, 46, 24)}</div>
    ${pxLine(id, p, r)}
    ${holding(id, u)}
    ${sizeRow(id, "How much " + ins.name + " to trade")}
    ${tradeBtns(id)}${canBet(id) ? `<button class="lnk" data-a="asset" data-id="${id}" data-at="bet">${bets ? bets + " open bet" + (bets > 1 ? "s" : "") + " · bet again" : "bet up or down"}</button>` : ""}</div>`;
}
// a fixed order that never depends on what you own: alphabetical, with anything that joins later added at the end.
// A long list starts with its first few. From there you can open all of it, or fold it down to only what you own
function minisOf(card, ids) {
  const since = id => Math.max(firstIdx(id), G.start), draw = a => `<div class="minis">${a.map(id => mini(card, id)).join("")}</div>`;
  ids = ids.filter(id => available(id) || units(id)).sort((a, b) => since(a) - since(b) || INSTR[a].name.localeCompare(INSTR[b].name));
  const n = ids.length, cap = firstFew(), own = ids.filter(id => units(id) > 0).length; if (n <= cap) return draw(ids);
  const mine = foldedTo(card), folded = mine ? ids.filter(id => units(id) > 0 || mine.includes(id)) : [], open = ui.more[card] === true;
  const shown = folded.length ? folded : open ? ids : ids.slice(0, cap), rest = ids.filter(id => !shown.includes(id)), below = rest.filter(id => units(id) > 0).length, news = rest.find(id => inNews(id) || storyFor(id));
  const all = `<button class="more" data-a="more" data-card="${card}" data-v="${open ? "few" : "all"}" aria-expanded="${open}">${open ? "show fewer" : "show all " + n + (below ? ` · ${below} of your positions ${below > 1 ? "are" : "is"} below` : "") + (news ? ` · ${esc(INSTR[news].name)} is in the news` : "")}</button>`;
  const yours = !folded.length && own && own < n ? `<button class="more" data-a="more" data-card="${card}" data-v="own">show only ${own > 1 ? `the ${own} you own` : "the one you own"}</button>` : "";
  return draw(shown) + `<div class="mores">${folded.length || !open || !yours ? all : ""}${yours}</div>`;
}
// what a folded list keeps showing: everything owned when it was folded. Something you sell stays until you open the list again, so the
// next card never slides under a second tap. A new game starts unfolded
const foldedTo = card => { const f = ui.more[card]; return f && f.own && f.game === G.seed + "/" + G.start ? f.own : null; };
function foldList(card, v) {
  const own = Object.keys(G.pos).filter(id => units(id) > 0);
  ui.more[card] = v === "all" ? true : v === "own" ? { own, game: G.seed + "/" + G.start } : false;
}
const firstFew = () => 8;   // how many of a long list show before "show all"
function showMore(card, items, n, cap = firstFew(), extra = "") {
  const all = ui.more[card] || n <= cap;
  return `<div class="minis">${(all ? items : items.slice(0, cap)).join("")}</div>${n > cap ? `<button class="more" data-a="more" data-card="${card}" aria-expanded="${!!ui.more[card]}">${ui.more[card] ? "show fewer" : "show all " + n + extra}</button>` : ""}`;
}
function wide(opp, note, inner) { return `<section class="card" id="card-${opp}">${lessonBtn(opp)}${newsFlag("@" + opp)}<h2>${OPP[opp].name}</h2><p class="cardnote">${note}</p>${inner}</section>`; }

// dividends over the last 12 months, as a share of today's price
const yieldOf = (id, i = I()) => { let a = 0; if (RULES >= 4 && DIV[id]) for (let k = i - 11; k <= i; k++) a += (DIV[id][k] || 0) * S[id][k]; return a && S[id][i] ? a / S[id][i] : 0; };
function dripRow() {
  return RULES < 4 ? "" : `<div class="pick"><span>Dividends become</span><div class="qty" role="group" aria-label="What dividends do">${[["cash", "pocket cash"], ["drip", "more shares"]].map(([k, l]) => `<button data-a="drip" data-v="${k}" aria-pressed="${(k === "drip") === !!G.drip}">${l}</button>`).join("")}</div>${G.divs >= 1 ? `<span><b>${money(G.divs)}</b> paid to you so far</span>` : ""}</div>`;
}
function cardStocks() {
  const ids = idsIn("stocks"), live = ids.filter(id => available(id)).length, later = ids.filter(id => !available(id) && firstIdx(id) > I()).length;
  return wide("stocks", `${live} real companies under made-up names${later ? ", and " + later + " more to come" : ""}. Tap one for its history. Each trade costs 0.1%.`, dripRow() + minisOf("stocks", ids));
}
// a house you own: its rent, its mortgage and what you can do with it
function homeCard(p, k) {
  const v = propValue(p), eq = v - p.loan, dem = demandIn(p.city), left = leaseLeft(p);
  return `<div class="mini own">${newsFlag(p.city)}<h3>${esc(p.name)}</h3><div class="tk">bought in year ${gameYear(p.t0)}</div>
    ${pxLine("prop" + k, v, v / p.price - 1, "m", "since you bought")}
    ${worth(propProfit(p), eq, homeKey(p, k))}
    <div class="facts"><div><span>Rent a month</span><span>${p.vacant ? "empty, " + p.vacant + " mo" : money(rentOf(p))}</span></div>${p.loan > 0 ? `<div><span>Payment a month</span><span>${money(p.pay)}</span></div><div><span>Mortgage left</span><span>${money(p.loan)}</span></div><div><span>Your mortgage rate</span><span>${(p.rate * 100).toFixed(2)}%</span></div><div><span>Paid off in</span><span>${yrMo(monthsLeft(p))}</span></div>` : `<div><span>Mortgage</span><span class="say ${p.paid != null ? "up" : ""}">${p.paid != null ? "Paid off" : "None"}</span></div>`}<div><span>Renters looking</span><span class="say ${dem === "strong" ? "up" : dem === "weak" ? "dn" : ""}">${DEMAND[dem].say}</span></div></div>
    <div class="qty" role="group" aria-label="Rent for your ${esc(p.name)} house">${[[0, "Fair rent"], [1, "Top rent"]].map(([x, l]) => `<button data-a="rent" data-k="${k}" data-v="${x}" aria-pressed="${!!p.top === !!x}">${l}</button>`).join("")}</div>
    <p class="hint">${left ? `Lease: ${left} more month${left > 1 ? "s" : ""} at this rent.` : p.top ? "20% more rent, but the tenant may leave." : "Top rent is 20% more, but the tenant may leave."}</p>
    ${canRefi(p) ? `<div class="btns c" style="margin-top:10px"><button class="btn save" style="margin:0" data-a="refi" data-k="${k}" ${G.cash >= p.loan * REFI_FEE ? "" : "disabled"}>refinance at ${(mortRate() * 100).toFixed(2)}%</button></div><p class="hint">Saves ${money(refiSaves(p))} a month for a ${money(p.loan * REFI_FEE)} fee. The 30 years start over.</p>` : ""}
    ${p.loan > 0 ? `${sizeRow(mortKey(p), "Extra payment on your " + p.name + " mortgage")}<div class="btns fit" style="margin-top:10px">${amtBtn("Pay", Math.min(p.loan, sizeOf(mortKey(p), G.cash)), `data-a="payextra" data-k="${k}" aria-label="Pay extra on the mortgage" ${G.cash >= 0.01 ? "" : "disabled"}`)}<button class="btn" data-a="payoff" data-k="${k}" ${G.cash >= p.loan ? "" : "disabled"}>pay off</button></div><p class="hint">${G.cash >= p.loan ? `Pay off the last ${money(p.loan)} and you keep ${money(p.pay)} more a month.` : `Paying it off takes ${money(p.loan - G.cash)} more pocket cash. Extra payments end it sooner.`}</p>` : ""}
    <div class="btns fit" style="margin-top:10px"><button class="btn" data-a="propsell" data-k="${k}">sell</button><button class="btn" data-a="reno" data-k="${k}" ${canRenovate(p) && G.cash >= renoCost(p) ? "" : "disabled"}>renovate</button></div>
    <p class="hint">${canRenovate(p) ? `Renovating costs ${money(renoCost(p))}: rent goes up 20%.${RULES < 5 ? "" : " Wood and copper prices " + (buildCost() > 1.07 ? "add " + pct(buildCost() - 1, 0).slice(1) : buildCost() < 0.93 ? "save " + pct(buildCost() - 1, 0).slice(1) : "are about normal") + " right now."}` : "Renovated in year " + gameYear(p.reno) + "."}</p></div>`;
}
function cardRealEstate() {
  const own = G.props.map(homeCard);
  const cities = CITIES.filter(c => S[c.id][I()] != null).sort((a, b) => a.name.localeCompare(b.name)).map(c => {
    const v = S[c.id][I()], v12 = S[c.id][I() - 12], r = v12 ? v / v12 - 1 : null, dn = v * 0.23, all = v * 1.03;
    return `<div class="mini">${newsFlag(c.id)}<h3>${esc(c.name)}</h3><div class="tk">typical rental house</div>
      ${pxLine(c.id, v, r, "m", "past year")}
      <div class="spkw">${spark(S[c.id], 180, 54, 36)}</div>
      <div class="facts">${RULES >= 5 ? `<div><span>Rent a month</span><span class="say ${fairRent(c.id) / v > 0.0044 ? "up" : fairRent(c.id) / v < 0.0036 ? "dn" : ""}">${money(fairRent(c.id))}${fairRent(c.id) / v > 0.0044 ? ", high" : fairRent(c.id) / v < 0.0036 ? ", low" : ""}</span></div><div><span>Mortgage a month</span><span>${money(payFor(v * 0.8, mortRate()))}</span></div>` : ""}<div><span>20% down + fees</span><span>${compact(dn)}</span></div><div><span>All cash + fees</span><span>${compact(all)}</span></div>${leftRow("home:" + c.id, LIMITS.home, "Houses")}</div>
      <div class="btns"><button class="btn" data-a="prop" data-id="${c.id}" data-mode="m" ${G.cash >= dn && roomLeft("home:" + c.id, LIMITS.home) >= 1 ? "" : "disabled"}>mortgage</button><button class="btn" data-a="prop" data-id="${c.id}" data-mode="c" ${G.cash >= all && roomLeft("home:" + c.id, LIMITS.home) >= 1 ? "" : "disabled"}>all cash</button></div></div>`;
  });
  return wide("realestate", `30-year mortgages are at <b>${(mortRate() * 100).toFixed(2)}%</b> today. Buying costs 3% and selling costs 6%.`, showMore("realestate", own.concat(cities), own.length + cities.length, firstFew() + own.length));
}
function betCards(...groups) {
  const mine = G.bets.map((b, k) => [b, k]).filter(([b]) => groups.includes(INSTR[b.id].group)); if (!mine.length) return "";
  return `<h3 class="sub-h">Your bets</h3><div class="minis">${mine.map(([b, k]) => { const v = betValue(b), left = b.end - G.t; return `<div class="mini own"><h3><button data-a="asset" data-id="${b.id}">${esc(INSTR[b.id].name)} will ${b.dir > 0 ? "rise" : "fall"}</button></h3><div class="tk">${yrMo(left)} left</div>
    ${pxLine("bet" + b.id + b.t0 + k, v, v / b.cost - 1, "m", "after the fee")}
    <div class="facts" style="margin-top:8px"><div><span>You bet</span><span>${compact(b.cost)}</span></div><div><span>Price then</span><span>$${price(b.p0)}</span></div><div><span>Price now</span><span>$${price(px(b.id))}</span></div><div><span>Wiped out at</span><span>$${price(betBust(b))}</span></div></div>
    <div class="btns c"><button class="btn" data-a="betout" data-k="${k}">cash out</button></div></div>`; }).join("")}</div><h3 class="sub-h" style="margin-top:22px">Prices</h3>`;
}
function cardLeverage() {
  const mv = marginableValue(), ratio = mv ? G.margin / mv : 0, rate = S.Y10[I()] / 100 + 0.025;
  const m = `<div class="mini ${G.margin ? "own" : ""}"><h3>Margin Loan</h3><div class="tk">${(rate * 100).toFixed(2)}% a year</div>
    <div class="px ${G.margin ? "dn" : ""}">you owe</div><span class="amt ${G.margin ? "dn" : ""}">${m2(G.margin)}</span>
    <div class="meter" title="Loan compared with what you can borrow against. Margin call at 70%."><i class="${ratio > 0.6 ? "hot" : ""}" style="width:${Math.min(100, ratio * 100)}%"></i><b></b></div>
    <div class="facts"><div><span>Borrow against</span><span>${compact(mv)}</span></div><div><span>Still available</span><span>${compact(marginRoom())}</span></div></div>
    ${sizeRow("MARGIN", "How much to borrow or repay")}
    <div class="btns">${amtBtn("Repay", repaySize(), `data-a="repay" ${G.margin ? "" : "disabled"}`)}${amtBtn("Borrow", sizeOf("MARGIN", marginRoom()), `data-a="borrow" ${marginRoom() >= 1 ? "" : "disabled"}`)}</div></div>`;
  return wide("leverage", "If your loan passes 70% of what it's borrowed against, the broker sells some of it for you.", `<div class="minis">${m}${["L2X", "L3X", "INV"].map(id => mini("leverage", id)).join("")}</div>`);
}
function cardOptions() {
  const i = I(), Sx = S.SPXPX[i];
  const strikes = [0.9, 0.95, 1, 1.05, 1.1].map((k, n) => {
    const K = Math.round(Sx * k / 5) * 5, c = optQuote(K, "call"), p = optQuote(K, "put"), many = CONTRACTS[picked("OPT" + n, CONTRACTS)];
    const btn = (type, word, each) => amtBtn(word, each * many, `data-a="opt" data-type="${type}" data-k="${K}" data-n="${n}" ${G.cash >= each * many ? "" : "disabled"}`);
    return `<div class="mini"><h3>Strike ${K.toLocaleString("en-US")}</h3><div class="tk">${k === 1 ? "today's level" : (k > 1 ? "+" : "−") + Math.round(Math.abs(k - 1) * 100) + "% from today"}</div>
      <div class="facts"><div><span>Call costs</span><span>${money(c, 2)}</span></div><div><span>Put costs</span><span>${money(p, 2)}</span></div></div>
      ${pickRow("OPT" + n, CONTRACTS, "Contracts")}
      <div class="btns">${btn("call", "Call", c)}${btn("put", "Put", p)}</div></div>`;
  });
  const open = G.opts.length ? `<div class="mini own"><h3>Riding on next month</h3><div class="facts">${G.opts.map(o => `<div><span>${o.n} ${o.type}${o.n > 1 ? "s" : ""} at ${o.K.toLocaleString("en-US")}</span><span>${money(o.cost)}</span></div>`).join("")}</div><div class="tk">They settle when the month turns.</div>${worth(G.opts.reduce((a, o) => a + optQuote(o.K, o.type) * o.n - o.cost, 0), G.opts.reduce((a, o) => a + o.cost, 0), "options")}</div>` : "";
  const amt = toInsure(), all = stockMoney(), pols = G.ins.map((p, k) => { const left = p.end - G.t, now = S.SPXPX[i] / p.s0 - 1, v = insValue(p); return `<div class="mini own"><h3>${compact(p.amt)} insured</h3><div class="tk">${yrMo(left)} left</div>
      <div class="facts"><div><span>You paid</span><span>${money(p.cost)}</span></div><div><span>S&amp;P 500 since then</span><span class="${dirCls(now)}">${pct(now)}</span></div><div><span>Pays if it ends below</span><span>${price(p.K)}</span></div><div><span>Worth today</span><span>${money(v)}</span></div></div>
      <div class="btns c"><button class="btn" data-a="insout" data-k="${k}">cash in</button></div></div>`; }).join("");
  const offers = INS_TERMS.map(n => { const c = amt * insQuote(n); return `<div class="mini"><h3>${n} months</h3><div class="tk">${(insQuote(n) * 100).toFixed(1)}% of what you insure</div>
      <div class="facts"><div><span>Covers</span><span>${compact(amt)}</span></div><div><span>Costs</span><span>${money(c)}</span></div></div>
      <div class="btns c"><button class="btn dark" data-a="ins" data-n="${n}" ${amt >= 1000 && G.cash >= c ? "" : "disabled"}>insure for ${money(c)}</button></div></div>`; }).join("");
  const insure = `<h3 class="sub-h">Insure my investments</h3><p class="cardnote" style="margin-top:-6px">${all < 1000 ? "Once you own stocks or stock funds, you can insure them here." : amt < 1000 ? "All " + compact(all) + " of your stocks and stock funds is insured." : `You have ${compact(all)} in stocks and stock funds${amt < all - 1 ? ", and " + compact(all - amt) + " of it is insured" : ""}. If the S&amp;P 500 ends more than 10% lower, insurance pays for the rest of the fall.`}</p><div class="minis">${pols}${all >= 1000 && amt >= 1000 ? offers : ""}</div><h3 class="sub-h" style="margin-top:22px">Options for next month</h3>`;
  return wide("options", `The S&amp;P 500 is at <b>${price(Sx)}</b>. A contract pays 10 × how far it ends past the strike next month, or nothing.`, insure + `<div class="minis">${open}${strikes.join("")}</div>`);
}
// pre-IPO: open deals to join (accredited investors only) and the private stakes you hold
// what its driver has done since the deal closed, and how to protect the stake with a bet on it
function stakePush(d) {
  if (RULES < 5) return "";
  const [id, dir] = driverOf(d.sector), a = G.start + d.close, p = I() > a ? pushOn(d.sector, a, I()) : 0;
  return `<p class="hint"><b>${drvName(id)}</b>: ${drvMove(d.sector, a, I())} since the deal closed${Math.abs(p) < 0.05 ? "" : `, which <b class="${p > 0 ? "up" : "dn"}">${p > 0 ? "helps" : "hurts"}</b> it`}.${id === "Y10" ? "" : ` A bet on ${drvName(id).toLowerCase()} going ${dir > 0 ? "down" : "up"} would protect you.`}</p>${id !== "Y10" && isOpen(storyOpp({ id, kind: "" })) ? `<div class="btns c" style="margin:8px 0 12px"><button class="btn" data-a="asset" data-id="${id}" data-at="bet">see ${drvName(id).toLowerCase()}</button></div>` : ""}`;
}
function cardPreIPO() {
  const acc = accredited(), deals = openDeals();
  const dealCards = deals.map(d => {
    const mine = stakeOf(d.k), key = "DEAL" + d.k, amt = dealSize(d);
    const pt = pitchOf(d);
    return `<div class="mini ${mine ? "own" : ""}"><h3>${esc(d.name)}</h3><div class="tk">${d.sector} · ${d.stage}</div><p class="pitch">“${esc(pt.line)}”</p>
      <div class="facts"><div><span>Sales growth</span><span>${pt.growth >= 0 ? "+" : "−"}${Math.abs(pt.growth)}% a year</span></div><div><span>Cash left</span><span>${pt.cash} months</span></div><div><span>Founder</span><span class="say">${FOUNDER[pt.founder]}</span></div></div>
      ${RULES >= 5 ? `<p class="hint">${driverOf(d.sector)[2]}, so it does ${driverOf(d.sector)[1] > 0 ? "better" : "worse"} when <b>${drvName(driverOf(d.sector)[0]).toLowerCase()}</b> ${driverOf(d.sector)[0] === "Y10" ? "rise" : "gets expensive"}: ${drvMove(d.sector, I() - 12, I())} in a year.</p>` : ""}
      <div class="facts"><div><span>Company value</span><span>${compact(d.val)}</span></div><div><span>Minimum</span><span>${compact(d.min)}</span></div><div><span>Deal closes in</span><span>${yrMo(d.close - G.t)}</span></div>${leftRow("deal:" + d.k, LIMITS.deal(d.k))}${mine ? `<div><span>You put in</span><span>${compact(mine.paid != null ? mine.paid : mine.amt)}</span></div>` : ""}</div>
      ${bigRow(key, "How much for " + d.name)}<div class="btns c"><button class="btn dark" data-a="deal" data-k="${d.k}" ${acc && G.cash >= amt && roomLeft("deal:" + d.k, LIMITS.deal(d.k)) >= d.min ? "" : "disabled"}>invest ${money(amt)}</button></div></div>`;
  });
  const lists = openListings().map(d => {
    const mine = G.ipo.find(s => s.id === d.id), key = "LIST" + d.id, amt = listSize(d), ins = INSTR[d.id];
    return `<div class="mini ${mine ? "own" : ""}"><h3>${esc(ins.name)}</h3><div class="tk">${esc(ins.sector)} · going public</div>
      <div class="facts"><div><span>Private price</span><span>$${price(d.price)} a share</span></div><div><span>Lists on the market in</span><span>about ${yrMo(Math.max(3, Math.round((d.L - G.t) / 3) * 3))}</span></div><div><span>Deal closes in</span><span>${yrMo(d.close - G.t)}</span></div><div><span>Fee</span><span>3% up front</span></div>${leftRow("list:" + d.id, LIMITS.list(d.id))}${mine ? `<div><span>You put in</span><span>${compact(mine.amt)}</span></div>` : ""}</div>
      ${bigRow(key, "How much for " + ins.name)}<div class="btns c"><button class="btn dark" data-a="ldeal" data-id="${d.id}" ${acc && G.cash >= amt && roomLeft("list:" + d.id, LIMITS.list(d.id)) >= d.min ? "" : "disabled"}>invest ${money(amt)}</button></div></div>`;
  });
  const listStakes = (G.ipo || []).filter(s => G.t >= listingOf(s.id).close).map(s => {
    const d = listingOf(s.id), ins = INSTR[s.id];
    return `<div class="mini own"><h3>${esc(ins.name)}</h3><div class="tk">${esc(ins.sector)} · going public</div>
      ${pxLine("IPO" + s.id, listingValue(s), listingValue(s) / s.amt - 1, "m", "at the private price")}
      <div class="facts"><div><span>You put in</span><span>${compact(s.amt)}</span></div><div><span>Shares</span><span>${Math.floor(s.sh + 1e-9).toLocaleString("en-US")}</span></div><div><span>Lists in about</span><span>${yrMo(Math.max(1, d.L - G.t))}</span></div></div>
      <div class="lock">${ic("lock", 14, 2.4)}Locked until it lists, then the shares are yours to keep or sell</div></div>`;
  });
  const stakes = listStakes.concat((G.pvt || []).filter(s => G.t >= deal(s.k).close).map(s => {
    const d = deal(s.k), mark = s.mark || 1, put = s.paid != null ? s.paid : s.amt;
    return `<div class="mini own"><h3>${esc(d.name)}</h3><div class="tk">${d.sector} · ${d.stage}</div>
      ${pxLine("PV" + s.k, s.amt * mark, s.amt * mark / put - 1, "m", "on paper")}
      <div class="facts"><div><span>You put in</span><span>${compact(put)}</span></div><div><span>Fund fees so far</span><span>${money(stakeFees(s))}</span></div><div><span>Held</span><span>${yrMo(G.t - (s.t1 != null ? s.t1 : s.t))}</span></div><div><span>Last round</span><span>${mark === 1 ? "same price" : mark > 1 ? "higher value" : "lower value"}</span></div></div>
      ${stakePush(d)}
      <div class="lock">${ic("lock", 14, 2.4)}Locked until it goes public, gets bought or shuts down</div></div>`;
  }));
  dealCards.unshift(...lists);
  const status = acc ? `<span class="acc ok">✓ Accredited</span> Strong numbers do better more often, but plenty of these companies fail.` : `<span class="acc">Not accredited</span> New deals need a net worth over $1 million. You keep the stakes you have.`;
  const body = dealCards.length || stakes.length ? `${dealCards.length ? `<h3 class="sub-h">Open deals</h3><div class="minis">${dealCards.join("")}</div>` : ""}${stakes.length ? `<h3 class="sub-h">Your private stakes</h3><div class="minis">${stakes.join("")}</div>` : ""}` : `<p class="muted">No deals are open right now. A new one shows up every 2 months.</p>`;
  return wide("preipo", status, body);
}
// firms: VC and private equity funds, the quant hedge fund and investment bank
const statusChip = (ok, yes, no) => ok ? `<span class="acc ok">✓ ${yes}</span> ` : `<span class="acc">${no}</span> `;
function cardFunds() {
  const acc = accredited();
  const offers = openFunds().map(d => {
    const F = FUNDS[d.kind], mine = G.funds.some(f => f.kind === d.kind && f.k === d.k), amt = commitSize(d.kind, d.k);
    const first = amt * F.calls.slice(0, callsDue(d, G.t - d.t0)).reduce((a, c) => a + c, 0);
    return `<div class="mini ${mine ? "own" : ""}"><h3>${esc(d.name)}</h3><div class="tk">${F.label} · ${d.focus}</div>
      <div class="facts"><div><span>Fund size</span><span>${compact(d.size)}</span></div><div><span>Minimum</span><span>${compact(F.min)}</span></div><div><span>Called over</span><span>${yrMo((F.calls.length - 1) * 6)}</span></div><div><span>Pays back</span><span>years ${Math.floor(F.distFrom / 12) + 1}–${F.life / 12}</span></div><div><span>Taking money for</span><span>${yrMo(d.close - G.t)}</span></div>${leftRow("fund:" + d.kind + ":" + d.k, LIMITS.fund(d.kind))}</div>
      ${mine ? `<div class="lock">You're in this fund.</div>` : `${pickRow("FUND" + d.kind + d.k, FUND_STEPS.map(m => compact(F.min * m)), "Commitment to " + d.name)}<div class="btns c"><button class="btn dark" data-a="fcommit" data-kind="${d.kind}" data-k="${d.k}" ${acc && G.cash >= first && roomLeft("fund:" + d.kind + ":" + d.k, LIMITS.fund(d.kind)) >= F.min ? "" : "disabled"}>commit ${money(amt)}</button></div><div class="tk">${compact(first)} is called now</div>`}</div>`;
  });
  const mine = G.funds.map(f => {
    const d = fundOf(f), F = FUNDS[f.kind], nav = fundNav(f, d), age = G.t - d.t0;
    const next = f.n < F.calls.length ? `<div><span>Next call</span><span>${compact(f.commit * F.calls[f.n])} in ${6 * f.n - age} mo</span></div>` : age < F.distFrom ? `<div><span>Pays back in</span><span>${yrMo(F.distFrom - age)}</span></div>` : `<div><span>Next payback</span><span>in ${6 - (age - F.distFrom) % 6} mo</span></div>`;
    return `<div class="mini own"><h3>${esc(d.name)}</h3><div class="tk">${F.label} · year ${Math.min(F.life / 12, Math.floor(age / 12) + 1)} of ${F.life / 12}</div>
      ${pxLine("FD" + f.kind + f.k, nav, (nav + f.paid) / f.called - 1, "m", "on paper")}
      <div class="facts"><div><span>Committed</span><span>${compact(f.commit)}</span></div><div><span>Called</span><span>${compact(f.called)}</span></div><div><span>Paid back</span><span>${compact(f.paid)}</span></div>${next}</div>
      <div class="lock">${ic("lock", 14, 2.4)}Locked until the fund pays you back</div></div>`;
  });
  const body = (offers.length ? `<h3 class="sub-h">Raising money now</h3><div class="minis">${offers.join("")}</div>` : `<p class="muted">No fund is raising money right now. A new one opens every few months.</p>`) + (mine.length ? `<h3 class="sub-h">Your funds</h3>${showMore("funds", mine, mine.length)}` : "");
  return wide("funds", `${statusChip(acc, "Accredited", "Not accredited")}${acc ? "A fund asks for your money in pieces, so keep cash ready." : "New funds need a net worth over $1 million. You keep the ones you're in."}`, body);
}
function cardWallSt() {
  const q = qualified(), i = I(), s12 = S.SPX[i] / S.SPX[i - 12] - 1;
  const funds = Object.keys(HEDGE).map(id => {
    const st = hfState(id), nav = S[HEDGE[id].nav], h12 = nav[i] / nav[i - 12] - 1, amt = bigSize("HF" + id, HEDGE_MIN);
    return `<div class="mini ${st.units ? "own" : ""}"><h3>${esc(hfName(id))}</h3><div class="tk">${HEDGE[id].style}</div>
      <div class="spkw">${spark(nav, 170, 54, Math.min(60, G.t))}</div>
      ${pxLine("HF" + id, nav[i], nav[i] / nav[i - 1] - 1, "n", "this month")}
      <div class="facts"><div><span>Last 12 months</span><span class="${dirCls(h12)}">${pct(h12, 1)}</span></div><div><span>S&amp;P 500, same 12 months</span><span class="${dirCls(s12)}">${pct(s12, 1)}</span></div>${st.units ? `<div><span>Your stake</span><span>${money(hfValue(id))}</span></div><div><span>You put in</span><span>${compact(st.cost)}</span></div>` : ""}</div>
      ${st.redeem ? `<div class="lock">Cashing out when this quarter ends, in ${3 - G.t % 3} mo</div>` : `${bigRow("HF" + id, "How much for " + hfName(id))}<div class="btns"><button class="btn" data-a="hfsell" data-id="${id}" ${st.units ? "" : "disabled"}>cash out</button>${amtBtn("Invest", amt, `data-a="hfbuy" data-id="${id}" ${q && G.cash >= amt ? "" : "disabled"}`)}</div>`}</div>`;
  });
  const gauge = id => {
    if (id === "ib") { const f = dealFlow(); return [`Deal activity`, f >= 1.6 ? "Booming" : f >= 1.1 ? "Busy" : f >= 0.7 ? "Normal" : f >= 0.35 ? "Slow" : "Frozen", f >= 1 ? "up" : f < 0.7 ? "dn" : ""]; }
    if (id === "am") { const r = S.SPXPX[i] / S.SPXPX[i - 12] - 1; return ["Money it runs, past year", pct(r, 0), dirCls(r)]; }
    if (id === "tf") { const v = S.VIX[i]; return ["Market mood", v >= 30 ? "Wild" : v >= 22 ? "Jumpy" : v >= 15 ? "Normal" : "Calm", v >= 22 ? "up" : v < 15 ? "dn" : ""]; }
    return ["10-year rate", S.Y10[i].toFixed(2) + "%", ""];
  };
  const firms = Object.keys(FIRMS).map(id => {
    const st = firmState(id), [gl, gv, gc] = gauge(id), amt = bigSize("FM" + id, FIRM_MIN);
    return `<div class="mini ${st.units ? "own" : ""}"><h3>${esc(firmName(id))}</h3><div class="tk">${FIRMS[id].kind} · partner stake</div>
      <div class="facts"><div><span>${gl}</span><span class="${gc}">${gv}</span></div><div><span>Payout this quarter</span><span>${(FIRMS[id].pay(i) * 100).toFixed(1)}%</span></div>${st.units ? `<div><span>Your stake</span><span>${money(firmValue(id))}</span></div><div><span>You put in</span><span>${compact(st.cost)}</span></div><div><span>Paid to you so far</span><span>${compact(st.paid || 0)}</span></div>` : ""}${st.units ? "" : leftRow("firm:" + id, LIMITS.firm, "Partner seats")}</div>
      ${bigRow("FM" + id, "How much for the partner stake in " + firmName(id))}<div class="btns"><button class="btn" data-a="fmsell" data-id="${id}" ${st.units ? "" : "disabled"} title="Partners who leave get 90% of their stake">sell</button>${amtBtn("Buy", amt, `data-a="fmbuy" data-id="${id}" ${q && G.cash >= amt && (st.units || roomLeft("firm:" + id, LIMITS.firm) >= 1) ? "" : "disabled"}`)}</div></div>`;
  });
  return wide("wallst", `${statusChip(q, "Qualified client", "Not qualified")}${q ? "Hedge funds let you cash out once a quarter. Leaving a firm gets you 90% of your stake." : "Adding money needs a net worth over $2.2 million. You keep what you have."}`,
    `<h3 class="sub-h">Hedge funds</h3><div class="minis">${funds.join("")}</div><h3 class="sub-h">Partner stakes</h3><div class="minis">${firms.join("")}</div>`);
}

// the board, in groups. A group shows up once you've unlocked something in it, and always in this order
const goods = (id, groups) => wide(id, "Real monthly prices. Tap one for its history, or to bet on its price. Each trade costs 0.5%.", betCards(...groups) + minisOf(id, idsIn(...groups)));
const CARDS = {
  sav: cardSav, cd: cardCD,
  bonds: () => cardFund("bonds", "BOND", "Treasury Bonds", ic("shield", 46, 1.8), `10-year Treasury yield <b>${S.Y10[I()].toFixed(2)}%</b>`),
  index: () => cardFund("index", "SPX", "Index Fund", spark(S.SPX, 170, 64, 36), "S&amp;P 500 " + pxLine("SPX", px("SPX"), px("SPX") / px("SPX", I() - 1) - 1, "n", "this month")),
  stocks: cardStocks, leverage: cardLeverage, options: cardOptions,
  metals: () => goods("metals", ["metals"]), crops: () => goods("crops", ["crops", "livestock"]), energy: () => goods("energy", ["energy"]),
  realestate: cardRealEstate,
  crypto: () => wide("crypto", "Big swings, up and down. Each trade costs 1%, and you can't borrow against coins.", minisOf("crypto", idsIn("crypto"))),
  preipo: cardPreIPO, funds: cardFunds, wallst: cardWallSt,
};
const BOARD = [
  ["save", "Savings & funds", ["sav", "cd", "bonds", "index"]],
  ["stock", "Stocks", ["stocks", "leverage", "options"]],
  ["goods", "Commodities", ["metals", "crops", "energy"]],
  ["homes", "Real estate", ["realestate"]],
  ["coins", "Crypto", ["crypto"]],
  ["private", "Private deals", ["preipo", "funds", "wallst"]],
];
const SMALL = new Set(BOARD[0][2]);   // these sit side by side; the rest take the whole width
// what you have in each group
function groupValues() {
  const [, savings, bonds, funds, stocks, goods, homes, coins, options, private_] = allocation(), index = posValue("SPX");
  return { save: savings + bonds + index, stock: stocks + funds - index + options, goods, homes, coins, private: private_ };
}
function renderCards() {
  const groups = BOARD.map(([id, name, opps]) => [id, name, opps.filter(isOpen)]).filter(g => g[2].length), have = groupValues();
  patch.n++;   // stops numbers still counting toward last month's value
  if (phone()) return renderPhone();
  patch($("auction"), cardAuction());
  $("jump").hidden = groups.length < 2;
  patch($("jump"), `<div class="j-row">${groups.map(([id, name]) => `<button data-a="jump" data-g="${id}" aria-current="${ui.group === id}">${name}${have[id] >= 1 ? ` <b>${compact(have[id])}</b>` : ""}</button>`).join("")}</div>`);
  patch($("board"), groups.map(([id, name, opps]) => `<section class="grp" id="grp-${id}" tabindex="-1" aria-label="${name}">${opps.length > 1 || id === "save" ? `<h2 class="grp-h">${name}</h2>` : ""}<div class="${SMALL.has(opps[0]) ? "singles" : "wides"}">${opps.map(o => CARDS[o]()).join("")}</div></section>`).join(""));
}
