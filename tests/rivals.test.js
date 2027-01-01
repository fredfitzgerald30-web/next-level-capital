// Games with friends: everyone's line on the race chart, built from the scores this browser has heard.
const { run } = require("./harness");
module.exports = run(function () {
  save = () => {}; newGame({ seed: 5, start: idxOf("1995-02"), room: { code: "ABCDE", id: "me", key: "k", name: "Me", sync: true } }); G.started = true;
  MP.room = { code: "ABCDE" };
  const hear = (t, ...v) => { G.t = t; MP.players = [{ id: "me", name: "Me", month: t, net_worth: 1 }].concat(v.map(([id, month, net_worth]) => ({ id, name: "N" + id, month, net_worth }))); logRivals(); };
  hear(0, ["b", 0, 4000], ["a", 0, 4000]); hear(1, ["a", 1, 4100.4], ["b", 1, 3900]); hear(4, ["b", 4, 4500], ["a", 4, 4400]);
  const [a, b] = rivals();
  ok(rivals().length === 2, "every other player has a line, and you aren't in it twice"); ok(a.name === "Na" && b.name === "Nb", "lines are in the same order on every screen");
  ok(a.h[1] === 4100 && b.h[1] === 3900, "each line goes through the scores that were reported"); ok(a.h[2] === null, "a month nobody reported is left empty");
  ok(rivalAt(a, 4) === 4400 && Math.round(rivalAt(a, 2.5)) === 4250, "and is read as a straight line between its neighbors"); ok(rivalAt(a, 5) === null, "nothing is made up past the last report");
  hear(4, ["a", 9, 9999], ["b", 4, 4500]); ok(rivals()[0].to === 4, "someone ahead of you is drawn only up to your month");
  hear(5, ["b", 5, 1], ["c", 5, 7000], ["a", 9, 9999]); ok(rivals().map(r => r.k).join() === "0,1,2", "a late joiner gets a new color and nobody else's changes"); ok(rivals()[2].from === 5, "and their line starts when they're first heard from");
  const was = JSON.stringify(G.rivals); MP.room = { code: "OTHER" }; logRivals(); ok(JSON.stringify(G.rivals) === was, "another game's scores never get in");
  ok(JSON.parse(JSON.stringify(G)).rivals.length === 3, "the lines are saved with the game");
  newGame({ seed: 5, start: idxOf("1995-02") }); ok(rivals().length === 0, "a game on your own has none");
});
