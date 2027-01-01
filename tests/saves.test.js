// Games saved by earlier versions still open, and end exactly as they would have back then. The saves and the final numbers
// were made with the code of that time. The rules 4 and 5 ones hold stocks, rentals, private deals, a bet and a CD.
const fs = require("fs"), path = require("path"), { run } = require("./harness");
const read = name => fs.readFileSync(path.join(__dirname, "old-saves", name + ".json"), "utf8");
const FINAL = { "rules-none-11": 1927408633, "rules-none-222": 408067843839, "rules-2-11": 30373364, "rules-2-222": 3870262, "rules-3-11": 30373364, "rules-3-222": 3870262,
  "rules-4-66": 8861120, "rules-4-777": 10543975, "rules-5-66": 8664943, "rules-5-777": 12238430 };
module.exports = run(function () {
  const realSave = save;
  const month = trade => {
    while (G.avail.length) unlockOpp(G.avail[0]);
    const open = { SPX: "index", L3X: "leverage" }, want = ["SPX", "L3X", ...Object.keys(COINS)].filter(id => available(id) && isOpen(open[id] || "crypto"));
    if (trade && G.cash > 500 && want.length) { const each = G.cash / want.length; for (const id of want) buy(id, each, true); }
    step(); while (G.events.length) { const e = G.events[0]; resolveEvent(e.kind === "bill" ? (G.cash >= e.amount ? "pay" : "find") : "ok"); }
  };
  for (const name in FINAL) {
    newGame({ seed: 12, start: idxOf("1999-01") });   // a new game first, so the prices have to switch back
    stored[SAVE_KEY] = saves[name]; const opened = load(SAVE_KEY);
    save = () => {}; while (opened && !G.over) month(!/rules-[45]/.test(name)); save = realSave;
    const got = opened && Math.round(G.hist[G.hist.length - 1].you); ok(got === FINAL[name], `${name} ends with ${money(FINAL[name])}${got === FINAL[name] ? "" : ", but this time " + got}`);
  }
  newGame({ seed: 77, start: idxOf("1995-02") }); G.started = true; save(); load(); ok(G.rules === NEW_RULES && G.seed === 77, "a new game saves and opens again");

  // your own game and a game with friends
  newGame({ seed: 88, start: idxOf("1996-02"), room: { code: "ABCDE", id: "x", key: "y", name: "Me" } }); G.started = true; save();
  ok(readSave(SAVE_KEY).seed === 77, "joining friends leaves your own game alone"); ok(savedGames().own.seed === 77 && savedGames().room.seed === 88, "and you can go back to either");
  load(SAVE_KEY); ok(G.seed === 77 && !G.room, "opening your own game"); load(ROOM_KEY); ok(G.seed === 88 && G.room.code === "ABCDE", "opening the one with friends");
  // versions before Dec 2026 kept a game with friends in the main place
  delete stored[ROOM_KEY]; stored[SAVE_KEY] = JSON.stringify(G); load(); ok(G.room && !stored[SAVE_KEY] && stored[ROOM_KEY], "an old save of a game with friends moves to its own place");
  stored[SAVE_KEY] = "not a save"; delete stored[ROOM_KEY]; ok(load() === false, "a damaged save is skipped");
}, { FINAL, saves: Object.fromEntries(Object.keys(FINAL).map(n => [n, read(n)])) });
