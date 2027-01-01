// Draws every card, window and page all through a few games, and looks for holes in the text.
const { run } = require("./harness");
module.exports = run(function () {
  save = () => {};
  const bad = {}, drawn = {};
  const draw = (name, make) => {
    let html; try { html = make(); } catch (e) { bad[name] = String(e.message); return; }
    drawn[name] = true; const hole = String(html).replace(/<svg[\s\S]*?<\/svg>/g, "").match(/.{0,30}(undefined|NaN|\[object|\$\{|Infinity).{0,20}/); if (hole) bad[name] = hole[0];
  };
  const all = () => {
    for (const id in CARDS) if (isOpen(id)) draw("card " + id, CARDS[id]);
    draw("auction card", cardAuction); draw("portfolio values", () => Object.values(groupValues()).join()); draw("desk note", tip); for (const [id] of PANELS) draw("the sidebar's " + id + " page", () => PANEL[id](netWorth(), roboValue()));
    for (const id of ["SPX", ...idsIn("stocks"), "GOLD", "OIL"]) if (INSTR[id] && hasPage(id) && firstIdx(id) <= I()) draw("page " + id, () => assetBody({ kind: "asset", id }));
  };
  for (const [seed, start] of [[5, "1995-02"], [901, "2001-06"]]) {
    newGame({ seed, start: idxOf(start) }); G.started = true; const r = rng(seed);
    for (let page = 0; page < INTRO.length; page++) draw("tutorial", () => introLayer({ kind: "intro", page }));
    draw("home", () => introLayer({ kind: "intro", page: -1 })); draw("about", infoLayer); draw("friends", () => multiLayer({ kind: "multi", step: "menu" }));
    while (!G.over) {
      while (G.avail.length) unlockOpp(G.avail[0]);
      if (G.t === 60) { G.cash += 5e6; G.contributed += 5e6; }
      if (G.t % 5 === 0) {
        const ids = Object.keys(INSTR).filter(id => available(id) && !INSTR[id].out), pickId = ids[Math.floor(r() * ids.length)];
        buy(pickId, G.cash * 0.1, true); openCD(12, 1000); borrow(100); buyProp(CITIES[Math.floor(r() * CITIES.length)].id, true); buyOption("call", Math.round(S.SPXPX[I()]), 1); buyInsurance(12);
        const d = openDeals()[0], l = openListings()[0], f = openFunds()[0]; if (d) investDeal(d.k, d.min); if (l) investListing(l.id, l.min); if (f) commitFund(f.kind, f.k, FUNDS[f.kind].min);
        for (const h in HEDGE) hfBuy(h, HEDGE_MIN); for (const m in FIRMS) firmBuy(m, FIRM_MIN); placeBet("GOLD", 1, 6, 1000);
        all();
      }
      step(); while (G.events.length) { const e = G.events[0]; draw("event", () => eventLayer(e)); resolveEvent(e.kind === "bill" ? "find" : "ok"); }
    }
    draw("ending", endLayer);
    for (const l of G.log) if (/undefined|NaN|\.\.(?!\.)|\[object/.test(l.text)) bad["activity"] = l.text;
  }
  const never = Object.keys(CARDS).filter(id => !drawn["card " + id]); ok(!never.length, "every card came up" + (never.length ? ", except " + never : ""));
  ok(!Object.keys(bad).length, `${Object.keys(drawn).length} cards, windows and pages draw without an error or a hole` + (Object.keys(bad).length ? ": " + JSON.stringify(bad) : ""));
});
