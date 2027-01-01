// Trade sizes: 10%, 25%, 50% or all of what you have.
const { run } = require("./harness");
module.exports = run(function () {
  save = () => {}; newGame({ seed: 5, start: idxOf("1995-02") }); G.started = true;
  const near = (a, b) => Math.abs(a - b) < 0.01, pick = (key, k) => { ui.qty[key] = k; };
  G.cash = 10000;
  pick("SPX", 0); ok(buySize("SPX").dollars === 1000, "10% of $10,000 is $1,000");
  pick("SPX", 1); buy("SPX", buySize("SPX").dollars, true); ok(near(G.cash, 7500), "buying 25% leaves 75% of your cash");
  const had = units("SPX"); pick("SPX", 2); sellUnits("SPX", sellSize("SPX").u, true); ok(Math.abs(units("SPX") / had - 0.5) < 0.001, "selling 50% leaves half");
  pick("SPX", 3); sellUnits("SPX", sellSize("SPX").u, true); ok(!G.pos.SPX, "selling all leaves nothing behind");
  buy("SPX", buySize("SPX").dollars, true); ok(G.cash === 0, "buying with all of it leaves $0"); sellUnits("SPX", units("SPX"), true);
  ok(buySize("SPX").dollars === G.cash, "all means all, cents included");

  const id = idsIn("stocks").find(x => available(x)), each = shareCost(id);
  G.cash = each * 40.5; pick(id, 1); ok(buySize(id).n === 10, "stocks come in whole shares: 25% of enough for 40 is 10");
  G.cash = each * 3; pick(id, 0); ok(buySize(id).n === 1, "at least one share, if you can afford one");
  G.cash = each * 0.9; pick(id, 3); ok(buySize(id).n === 0, "and none if you can't");
  G.cash = each * 40.5; pick(id, 3); buyShares(id, buySize(id).n); ok(Math.round(units(id)) === 40 && G.cash >= 0, "all buys as many whole shares as fit");
  pick(id, 0); sellUnits(id, sellSize(id).u, true); ok(Math.round(units(id)) === 36, "selling 10% of 40 shares sells 4");

  G.cash = 500; pick("CD", 0); ok(sizeOf("CD", G.cash, 100) === 100, "a CD never goes under its $100 minimum while you have it");
  G.cash = 60; ok(sizeOf("CD", G.cash, 100) === 60, "and never asks for more than you have");
  G.cash = 1e7; pick("HFqf", 0); ok(bigSize("HFqf", HEDGE_MIN) === HEDGE_MIN, "private deals start at their minimum"); pick("HFqf", 1); ok(bigSize("HFqf", HEDGE_MIN) === 1e6, "and grow with your cash");
  G.cash = 0; ok([0, 1, 2, 3].every(k => { pick("SPX", k); return !(buySize("SPX").dollars > 0); }), "no cash, nothing to spend");
});
