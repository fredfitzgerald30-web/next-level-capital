// Pocket cash is always in sight: by name, with the real amount, in the sidebar, on a phone and in Holdings.
const fs = require("fs"), path = require("path"), { run } = require("./harness");
const page = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
module.exports = run(function () {
  save = () => {}; newGame({ seed: 5, start: idxOf("1995-02") }); G.started = true; G.cash = 1234.56;
  ok(PANEL.own().includes("Pocket cash</span><span>" + money(G.cash)), "Holdings lists your pocket cash in dollars");
  ok(/Pocket cash<\/span><b class="h-v" id="hudCash">/.test(hud()), "the bar at the top of a phone names it"); ok(hud().includes(money(G.cash)), "and shows the real amount");
}).concat([{ passed: /Pocket cash<\/div><div class="big" id="cashV">/.test(page), what: "the sidebar names it" }]);
