// Real prices are never changed, by a new rule or by a new game.
const crypto = require("crypto"), known = require("./real-prices.json"), { run } = require("./harness");
const print = list => crypto.createHash("md5").update(JSON.stringify(list)).digest("hex").slice(0, 12);
module.exports = run(function () {
  save = () => {};
  const OWN_RULES = /^(QNT|HLS|HMAC|HVOL)$/;   // hedge funds follow made-up trading rules, so they aren't history
  const real = rules => { buildFuture(77, rules); const o = {}; for (const k in S) if (S[k] && !OWN_RULES.test(k) && (REAL_LAST[k] == null || REAL_LAST[k] >= REAL_END)) o[k] = JSON.stringify(S[k].slice(0, REAL_END + 1)); return o; };
  const a = real(4), b = real(5); ok(Object.keys(a).length > 60 && Object.keys(a).every(k => a[k] === b[k]), `${Object.keys(a).length} real price histories are the same under every rule`);
  // real-prices.json holds a fingerprint of each real history, made from the version of Dec 2026
  buildFuture(77, 5);
  const moved = Object.keys(known).filter(k => print(S[k].slice(0, Math.min(REAL_LAST[k] == null ? REAL_END : REAL_LAST[k], REAL_END) + 1).map(x => x == null ? null : +x.toPrecision(10))) !== known[k]);
  ok(!moved.length, Object.keys(known).length + " of them match their fingerprints" + (moved.length ? ", except " + moved : ""));
  const whole = seed => { newGame({ seed, start: idxOf("1995-02") }); return JSON.stringify(Object.values(S)); };
  const first = whole(77); whole(78); ok(whole(77) === first, "the same game number always gives the same 40 years");

  lifeEvent = () => {}; newGame({ seed: 31, start: idxOf("2004-03") }); G.started = true;
  while (I() < REAL_END - 2) { while (G.avail.length) unlockOpp(G.avail[0]); step(); G.events = []; G.bill = null; }
  G.cash = 60000; for (const id of idsIn("crypto")) buy(id, 10000, true);
  const had = idsIn("crypto").map(units); let gaps = 0;
  while (!G.over) { step(); G.events = []; G.bill = null; for (const id of idsIn("crypto")) if (!(px(id) > 0)) gaps++; }
  ok(had.length === 6 && !gaps && idsIn("crypto").every((id, k) => units(id) === had[k]), "coins have a price every month to the end, and stay yours");
}, { known, print });
