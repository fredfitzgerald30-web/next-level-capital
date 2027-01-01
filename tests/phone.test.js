// The phone layout: every investment is on a tab, with its buttons, and one trade size works everywhere.
const { run } = require("./harness");
module.exports = run(() => {
  newGame({ seed: 5, start: 120 }); G.started = true;
  ok(phone(), "a 390-pixel screen gets the phone layout"); window.innerWidth = 1280; ok(!phone(), "and a computer doesn't"); window.innerWidth = 390;
  ok(/Start here/.test(yourLines()) && /data-id="SAV"/.test(yourLines()), "a new game opens on something to buy");
  while (G.t < 260) { while (G.avail.length) unlockOpp(G.avail[0]); step(); G.events = []; G.bill = null; }
  for (const o of OPPS) if (!isOpen(o.id)) unlockOpp(o.id);
  G.cash = 5e6;
  const has = (html, id) => html.includes(`data-a="buy" data-id="${id}"`) && html.includes(`data-a="sell" data-id="${id}"`), at = (tab, sub) => { ui.tab = tab; ui.sub[tab] = sub; return tabBody(); };
  const missing = [];
  for (const [id, , opps] of BOARD) for (const o of opps) { ui.tab = id; ui.sub[id] = o; const html = tabBody(); if (!html || /undefined|NaN/.test(html)) missing.push(o); }
  ok(!missing.length, "every part of the board has a tab" + (missing.length ? ": not " + missing : ""));
  const stocks = at("stock", "stocks"), gone = idsIn("stocks").filter(id => available(id) && !has(stocks, id));
  ok(!gone.length, "every stock has a Buy and a Sell without opening a longer list");
  const goods = [["metals", "metals"], ["crops", "crops", "livestock"], ["energy", "energy"]].flatMap(([sub, ...g]) => { const h = at("goods", sub); return idsIn(...g).filter(id => available(id) && !has(h, id)); });
  ok(!goods.length, "and so does every metal, crop and fuel");
  ui.qty = { "*": 2 };
  ok(buySize("SPX").dollars === 2.5e6 && buySize("GOLD").dollars === 2.5e6 && sizeOf("CD", G.cash, 100) === 2.5e6, "one size works for every trade");
  ok(tradePair("SPX").includes(money(2.5e6)), "and the button says what it will spend");
  const id = idsIn("stocks").find(x => available(x)); buy("SPX", 1000, true); buyShares(id, 3);
  ui.tab = "now"; const mine = yourLines(); ok(has(mine, "SPX") && has(mine, id), "what you own is on the first tab, ready to sell");
  const c = CITIES.find(c => S[c.id][I()] != null); buyProp(c.id, true); const p = G.props[0];
  ok(!homeLines().includes('data-a="propsell"'), "a house you own is one line"); ui.more[homeKey(p, 0)] = true;
  ok(["propsell", "reno", "rent", "payextra"].every(a => homeLines().includes(`data-a="${a}"`)), "and opens to its rent, mortgage and repairs");
  buyProp(c.id, true); ok(G.props.length === 2 && homeKey(G.props[0], 0) !== homeKey(G.props[1], 1), "two houses bought together open one at a time");
  // the bar at the top, the tabs at the bottom, and moving between them
  ui.tab = "now"; ok(hud().includes(money(G.cash)) && hud().includes(money(netWorth())), "cash and net worth are always at the top");
  const tabs = dock(openGroups()); ok(["now", ...BOARD.map(g => g[0])].every(t => tabs.includes(`data-g="${t}"`)), "every open group has a tab");
  ok([10, 25, 50].every(n => tabs.includes(n + "%")), "with the trade sizes above them");
  goTab("goods", "energy"); ok(ui.tab === "goods" && ui.sub.goods === "energy", "a link opens the right part of the right tab");
  openCD(1, 1000); placeBet("GOLD", 1, betTerm(), 1000); ui.tab = "now"; const all = yourLines();
  ok(/data-a="cdbreak"/.test(all) && /2 houses/.test(all) && /Price bets/.test(all) && !/Start here/.test(all), "CDs, houses and bets are listed with what you own");
  ui.tab = "now"; ui.kept = {}; yourLines(); sellUnits("SPX", units("SPX"), true); ok(!units("SPX") && has(yourLines(), "SPX"), "a line you just sold out of stays, so the next one doesn't slide under your thumb");
  window.innerWidth = 1280; ui.qty = { SPX: 1 }; ok(buySize("SPX").dollars === Math.floor(G.cash * 0.25), "a computer still has a size on each card");
}, { innerWidth: 390, scrollY: 0, scrollTo() { } });
