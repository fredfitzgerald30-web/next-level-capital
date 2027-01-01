// The long lists: open all, the first few, or folded down to what you own.
const { run } = require("./harness");
module.exports = run(function () {
  save = () => {};
  newGame({ seed: 9, start: idxOf("1996-01") }); G.started = true; ui.more = {}; G.cash = 1e6;
  const ids = idsIn("stocks"), live = ids.filter(id => available(id)).sort((a, b) => INSTR[a].name.localeCompare(INSTR[b].name)), n = live.length;
  const html = () => minisOf("stocks", ids), cards = h => [...h.matchAll(/class="mini[^"]*"[^>]*data-id="([^"]+)"/g)].map(m => m[1]);
  ok(n > firstFew() && cards(html()).length === firstFew(), "a long list starts with its first few");
  ok(!html().includes('data-v="own"'), "with nothing owned there is nothing to fold down to");
  foldList("stocks", "all"); ok(cards(html()).length === n && html().includes("show fewer"), "all of them can be opened, and closed again with nothing owned");
  const mine = [live[1], live[n - 1]]; mine.forEach(id => buyShares(id, 5));
  ok(html().includes("show only the 2 you own") && !html().includes("show fewer"), "once you own some, closing the list offers only those");
  foldList("stocks", "own"); const h = cards(html());
  ok(h.length === 2 && mine.every(id => h.includes(id)), "folded, it shows just the stocks you own"); ok(html().includes("show all " + n), "and a way back to all of them");
  sellUnits(mine[0], units(mine[0])); ok(cards(html()).join() === h.join(), "selling one doesn't move the next card under your finger");
  buyShares(live[4], 3); ok(cards(html()).includes(live[4]), "one you buy while it's folded joins the list");
  foldList("stocks", "all"); foldList("stocks", "own"); ok(!cards(html()).includes(mine[0]), "folding again drops what you sold");
  newGame({ seed: 10, start: idxOf("1996-01") }); G.started = true; ok(cards(html()).length === firstFew(), "a new game starts unfolded");
});
