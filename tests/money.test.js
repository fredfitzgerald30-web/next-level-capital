// Every dollar is accounted for: whatever leaves your cash shows up in an investment, and the other way around.
const { run } = require("./harness");
module.exports = run(function () {
  save = () => {};
  let moved = 0, worst = 0, checks = 0;
  const realFlow = flow; flow = (key, dollars) => { moved += dollars; realFlow(key, dollars); };
  let duringStep = -1, cardAtInterest = 0;
  const realRaise = raiseCash; raiseCash = (amount, why) => { realRaise(amount, why); if (duringStep === G.t) cardAtInterest = G.card; };
  const held = () => G.cash - G.card - (G.bill ? G.bill.amount : 0) + Object.values(G.auc).reduce((a, x) => a + (x.held || 0), 0);
  // does something, then checks that cash changed by exactly what moved, plus pay, plus anything known to be free money or a loss
  const track = act => {
    const before = held(), paidIn = G.contributed; moved = 0;
    const other = act() || 0, gap = Math.abs((held() - before) + moved - (G.contributed - paidIn) - other);
    checks++; worst = isFinite(gap) ? Math.max(worst, gap) : Infinity;
  };
  let edgesAddUp = true;
  for (let g = 1; g <= 20; g++) {
    newGame({ seed: g * 9176 + 5, start: idxOf("1991-01") + (g * 7) % 170 }); G.started = true;
    const r = rng(g * 31 + 7), any = list => list[Math.floor(r() * list.length)];
    while (!G.over) {
      while (G.avail.length) unlockOpp(G.avail[0]);
      if (G.t === 60 && g % 2) { G.cash += 5e6; G.contributed += 5e6; G.robo.cash += 5e6; }   // half the games get rich early, so private deals open
      for (let n = 0; n < 6; n++) {
        const some = G.cash * r() * 0.5, ids = Object.keys(INSTR).filter(id => available(id) && !INSTR[id].out), mine = Object.keys(G.pos), house = Math.floor(r() * G.props.length);
        track(any([
          () => { buy(any(ids), some, true); }, () => { buy(any(ids), some, true); },
          () => { if (mine.length) sellDollars(any(mine), r() < 0.5 ? Infinity : some, true); },
          () => { openCD(r() < 0.5 ? 12 : 60, some); }, () => { breakCD(0); },
          () => { buyProp(any(CITIES.filter(c => S[c.id][I()] != null)).id, r() < 0.7); }, () => { if (r() < 0.3) sellProp(0); },
          () => { refinance(house); }, () => { renovate(house); }, () => { setRent(house, r() < 0.5); }, () => { if (G.props.length) payMortgage(house, r() < 0.3 ? Infinity : some); },
          () => { borrow(marginRoom() * r()); }, () => { repay(G.margin * r()); },
          () => { buyOption(r() < 0.5 ? "call" : "put", Math.round(S.SPXPX[I()]), 1); }, () => { buyInsurance(any(INS_TERMS)); }, () => { if (r() < 0.3) cashInsurance(0); },
          () => { placeBet(any(ids.filter(canBet)), r() < 0.5 ? 1 : -1, any(BET_TERMS), some); }, () => { if (r() < 0.4) closeBet(Math.floor(r() * G.bets.length)); },
          () => { const d = openDeals()[0]; if (d) investDeal(d.k, d.min); }, () => { const d = openListings()[0]; if (d) investListing(d.id, d.min); },
          () => { const d = openFunds()[0]; if (d) commitFund(d.kind, d.k, FUNDS[d.kind].min); },
          () => { const h = any(Object.keys(HEDGE)); r() < 0.7 ? hfBuy(h, HEDGE_MIN) : hfRedeem(h); }, () => { const f = any(Object.keys(FIRMS)); r() < 0.7 ? firmBuy(f, FIRM_MIN) : firmSell(f); },
          () => { const a = auctionNow(); if (a && aucOpen(a) && aucBid(a, aucStanding(a).next)) aucHold(a, aucStanding(a)); },
          () => { G.drip = r() < 0.5; },
        ]));
      }
      track(() => {
        duringStep = G.t; cardAtInterest = G.card; const n = G.events.length; step(); duringStep = -1;
        return -cardAtInterest * 0.02 + G.events.slice(n).filter(e => e.title === "Storm Damage").reduce((a, e) => a + e.amount, 0);
      });
      while (G.events.length) { const e = G.events[0]; track(() => { resolveEvent(e.kind === "bill" ? (G.cash >= e.amount ? "pay" : "find") : "ok"); return e.kind === "bill" ? -e.amount : 0; }); }
    }
    edgesAddUp = edgesAddUp && isFinite(netWorth()) && isFinite(Object.keys(G.vs).reduce((a, k) => a + edgeOf(k), 0));
  }
  ok(worst < 0.5, `no money appears or disappears (${checks.toLocaleString("en-US")} moves in 20 random games, largest gap $${worst.toFixed(2)})`);
  ok(edgesAddUp, "every ending has real numbers in it");

  newGame({ seed: 3, start: idxOf("1995-01") }); G.cash = 1000; buy("SPX", 1000, true); G.t += 50;
  ok(Math.abs(edgeOf("SPX") + 0.001 * 1000 * S.SPX[I()] / S.SPX[G.start]) < 1e-6, "holding the index fund ties the index fund, less its 0.1% trading cost");
});
