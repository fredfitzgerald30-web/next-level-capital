// Loads the game's own files into Node with a stand-in for the browser, so the tests run the real rules and not a copy.
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
// the page's own scripts in the page's own order, up to the two that start drawing it
const SCRIPTS = [...fs.readFileSync(path.join(ROOT, "index.html"), "utf8").matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
const LOADED = SCRIPTS.filter(f => !/\/(render|main)\.js$/.test(f));

function loadGame() {
  const nothing = () => {};
  const element = () => ({ addEventListener: nothing, style: { setProperty: nothing }, dataset: {}, children: [], classList: { add: nothing, remove: nothing, toggle: nothing, contains: () => false }, appendChild: nothing, setAttribute: nothing });
  const stored = {};
  const sandbox = {
    console, stored, setTimeout: nothing, clearTimeout: nothing, setInterval: nothing, requestAnimationFrame: nothing, matchMedia: () => ({ matches: false, addEventListener: nothing }), performance: { now: () => 0 },
    localStorage: { getItem: k => stored[k] ?? null, setItem: (k, v) => { stored[k] = v; }, removeItem: k => { delete stored[k]; } },
    document: { getElementById: () => null, addEventListener: nothing, querySelector: () => null, querySelectorAll: () => [], createElement: element, documentElement: element(), body: element(), head: element() },
    addEventListener: nothing, location: { search: "", hostname: "localhost", protocol: "http:" }, navigator: {},
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const f of LOADED) vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), sandbox, { filename: f });
  // the few things the rest expects from render.js and main.js
  vm.runInContext("const MONTH_MS = 5000; ui.remain = MONTH_MS; toast = () => {}; function render() {} function paused() { return false; } function canPause() { return false; } function pauseBtn() { return ''; } function fkey() { return ''; }", sandbox);
  return sandbox;
}

// Runs a test in the same scope as the game, so it can use the game's names directly.
function run(test, extras = {}) {
  const game = loadGame(), results = [];
  Object.assign(game, extras, { ok: (passed, what) => { results.push({ passed: !!passed, what }); } });
  vm.runInContext(`(${test})()`, game, { filename: "test" });
  return results;
}
module.exports = { run, SCRIPTS, ROOT };
