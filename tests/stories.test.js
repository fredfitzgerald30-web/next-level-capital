// Stories to watch: the same for everyone in a game, and always finished on time.
const { run } = require("./harness");
module.exports = run(function () {
  save = () => {}; lifeEvent = () => {};
  const quiet = () => { G.events = []; G.bill = null; };
  const read = () => SLOTS.map(k => G.leads[k] ? [G.leads[k].h, G.leads[k].src, G.leads[k].t0, G.leads[k].t1].join("~") : "-").join("|");
  const play = (seed, start, busy) => {
    newGame({ seed, start: idxOf(start) }); G.started = true; const out = [];
    while (!G.over) {
      if (busy) { while (G.avail.length) unlockOpp(G.avail[0]); if (G.cash > 1000 && isOpen("stocks")) buy(idsIn("stocks").filter(id => available(id))[0], G.cash / 2, true); for (const k of SLOTS) checkStory(k); }
      step(); quiet(); out.push(read());
    }
    return out.join("\n") + JSON.stringify(G.src);
  };
  for (const [seed, start] of [[5, "1995-02"], [901, "1991-01"]]) ok(play(seed, start, false) === play(seed, start, true), `game ${seed}: a busy player and an idle one read the same stories`);

  let late = 0, broken = 0, checks = true;
  newGame({ seed: 42, start: idxOf("1996-03") }); G.started = true;
  while (!G.over) {
    step(); quiet();
    for (const k of SLOTS) { const s = G.leads[k]; if (!s) continue; if (s.t1 > gameLen() || s.t1 < G.t) late++; if (/undefined|NaN|[{}]/.test(s.h + s.d + s.yes + s.no)) broken++; }
    for (let n = 0; n < 5; n++) for (const k of SLOTS) checkStory(k);
    checks = checks && G.checks >= 0 && G.checks <= CHECKS;
  }
  ok(!late, "no story outlives its date or the game"); ok(!broken, "no story has a hole in its text"); ok(checks, "checks stay between 0 and " + CHECKS);
});
