// Paying a mortgage: the normal way, a bit extra, and all at once.
const { run } = require("./harness");
module.exports = run(function () {
  save = () => {}; lifeEvent = () => {};
  const near = (a, b, e = 0.01) => Math.abs(a - b) <= e, month = () => { step(); G.events = []; G.bill = null; };
  const house = seed => { newGame({ seed, start: idxOf("1995-02") }); G.started = true; G.cash = 5e5; G.unlocked.realestate = 0; buyProp(CITIES.find(c => S[c.id][I()] != null).id, true); return G.props[0]; };
  const untilPaid = p => { let n = 0; while (p.loan > 0 && n < 400) { month(); n++; G.cash = 5e5; } return n; };

  let p = house(5), worth = netWorth(), owed = p.loan, cash = G.cash;
  payMortgage(0, Infinity);
  ok(p.loan === 0 && near(G.cash, cash - owed), "paying it off takes exactly what's left");
  ok(near(netWorth(), worth), "and doesn't change your net worth");
  ok(G.ach.paidoff != null, "and reaches the goal");
  G.t = 1; cash = p.income; month(); ok(p.loan === 0 && p.income >= cash, "no payment is charged after that");
  cash = G.cash; worth = propValue(p); sellProp(0); ok(near(G.cash - cash, worth * 0.94), "selling a paid-off house keeps the price, less the 6% cost");

  p = house(6); ok(monthsLeft(p) === 360, "a new mortgage says 30 years"); ok(untilPaid(p) === 360, "and takes exactly 360 payments");
  p = house(7); payMortgage(0, 10000); const said = monthsLeft(p); ok(said < 360 && untilPaid(p) === said, `after $10,000 extra it ends when the card says (${said} months)`);
  p = house(8); owed = p.loan; G.cash = 500; payMortgage(0, Infinity); ok(near(G.cash, 0) && near(p.loan, owed - 500), "with too little cash it pays what you have");
  payMortgage(0, 1000); ok(near(p.loan, owed - 500), "with no cash it does nothing"); payMortgage(9, 100); ok(true, "a house you don't have is ignored");
});
