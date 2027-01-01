// Company descriptions: every name has one, they fit the game's facts, and nothing looks ahead or gives a real company away.
const { run } = require("./harness");
module.exports = run(function () {
  save = () => {};
  const names = Object.values(NAME_POOL).flat().concat(Object.keys(CAST_BASE).filter(id => INSTR[id].group === "stocks").map(id => CAST_BASE[id][0]));
  ok(names.every(n => ABOUT[n]), "every company name has a description"); ok(Object.keys(ABOUT).every(n => names.includes(n)), "no description is left over");
  ok(new Set(Object.values(ABOUT)).size === Object.keys(ABOUT).length, "no two companies share a description");
  const real = Object.values(REAL_NAMES).flatMap(n => n.replace(/\(.*?\)/g, "").split(/[&]/)).map(n => n.trim()).filter(n => n.length > 3), all = Object.values(ABOUT).join("\n");
  ok(!real.some(n => all.includes(n)) && !/\b(19|20)\d\d\b/.test(all), "no description names a real company or year");
  ok(NAME_POOL.Energy.every(n => /oil/i.test(ABOUT[n]) && /gas/i.test(ABOUT[n])), "every energy company sells oil and gas, like the price behind its name might");
  let holes = 0, ahead = 0, seen = 0, young = 0;
  for (const [seed, start] of [[5, "1995-02"], [901, "2006-01"]]) {
    newGame({ seed, start: idxOf(start) }); G.started = true;
    for (let k = 0; k < 200; k++) {
      step(); G.events = []; G.bill = null; if (k % 20) continue;
      for (const id of idsIn("stocks").filter(x => S[x][I()] > 0)) {
        const was = aboutCompany(id), i = I(), later = S[id].splice(i + 1); seen++;
        if (aboutCompany(id) !== was) ahead++; S[id].push(...later);
        if (was.includes("last 5 years") && i - firstIdx(id) < 60 || was.includes("pays no dividend") && i - firstIdx(id) < 12) young++;
        if (/undefined|NaN|null|Infinity/.test(was) || !was.includes("about")) holes++;
      }
    }
  }
  ok(seen > 200 && !holes, "every description reads right all game long"); ok(!young, "a new company isn't given a longer record than it has");
  ok(!ahead, "nothing in a description comes from months still to come");
});
