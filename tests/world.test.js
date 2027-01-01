// Wars and world trouble: real months, no real prices touched, and nothing that gives the year away.
const { run } = require("./harness");
module.exports = run(function () {
  save = () => {};
  const text = CONFLICTS.flatMap(c => [...c.names, ...(c.early || []), ...c.steps.flatMap(s => s.slice(2))]).concat(Object.values(WORLD).flatMap(k => Object.values(k).filter(x => typeof x === "string").concat(k.watch.map(w => w[2])))).join("\n");
  ok(CONFLICTS.every(c => WORLD[c.kind] && c.names.length === 2 && c.steps.every(s => D.months.indexOf(s[0]) >= 0 && idxOf(s[0]) <= REAL_END && s.length === 4 && WORLD[c.kind][s[1]])), "every step has a real month, two headlines and a line about it");
  ok(CONFLICTS.every(c => c.steps.every((s, k) => !k || idxOf(s[0]) > idxOf(c.steps[k - 1][0]))), "every conflict's steps are in order");
  ok(Object.values(WORLD).every(k => k.watch.every(([id]) => S[id])), "every watched price exists");
  ok(!/\b(19|20)\d\d\b|Iraq|Iran|Kuwait|Russia|Soviet|Ukrain|Crimea|Israel|Hamas|Gaza|Lebanon|Libya|Syria|Korea|Taiwan|China|Chinese|America|Britain|Brexit|Europe|Saudi|Afghan|Kosovo|Bosnia|NATO/i.test(text), "no headline names a real place or year");

  const say = CONFLICTS.flatMap(c => c.names.concat(c.early || []));
  ok(CONFLICTS.every(c => !!c.early === (c.steps[0][1] === "warn" && c.steps.some(s => s[1] === "start"))) && new Set(say).size === say.length && say.every(n => n.split(" ").length >= 3 && n.length <= 36), "every war has its own clear name, and another while it's only a warning");

  const before = JSON.stringify([S.SPX, S.OIL, S.GOLD, S.WHEAT].map(s => s.slice(0, REAL_END + 1)));
  const tell = () => JSON.stringify(worldOf().map(w => [w.name, w.from, w.end, w.steps]));
  let holes = 0, early = 0, wrong = 0, popups = 0, open = 0;
  for (const [seed, start] of [[5, "1995-02"], [901, "1991-01"], [7, "2005-10"]]) {
    newGame({ seed, start: idxOf(start) }); G.started = true; const plan = tell(); let shown = 0;
    while (!G.over) {
      step(); popups += G.events.filter(e => e.title === "Trouble in the World").length; G.events = []; G.bill = null; const i = I();
      for (const w of worldNow()) if (w.from > i) early++;
      shown += worldOf().flatMap(w => w.steps.map(e => [w, e])).filter(([w, e]) => e.j === i && !(w.faded && e.s === "end")).length;
      if (worldNow().length || G.t % 24 === 0) if (/undefined|NaN|null|\[object|[{}]/.test(worldLayer())) holes++;
    }
    for (const w of worldOf()) for (const e of w.steps) { const src = e.j > REAL_END ? FUT_SRC[e.j] : e.j; if (e.h !== FADED && !w.c.steps.some(s => s[0] === D.months[src] && s[1] === e.s)) wrong++; }
    open += worldOf().filter(w => w.end == null && w.from < I() - 12 && w.replay).length;
    if (tell() !== plan || !shown || /undefined|NaN/.test(endWorld())) holes++;
  }
  ok(!wrong, "every headline lands in its real month, or a replay of it"); ok(!early, "nothing shows before it starts"); ok(!holes, "no window or ending has a hole in its text");
  ok(popups === 3, "the explanation comes up once a game"); ok(!open, "a replayed conflict ends with its year");
  ok(before === JSON.stringify([S.SPX, S.OIL, S.GOLD, S.WHEAT].map(s => s.slice(0, REAL_END + 1))), "no real price changed");
});
