// Runs every test: node tests/run.js
const fs = require("fs"), path = require("path");
let failed = 0, passed = 0;
for (const file of fs.readdirSync(__dirname).filter(f => f.endsWith(".test.js")).sort()) {
  console.log("\n" + file.replace(".test.js", ""));
  for (const r of require(path.join(__dirname, file))) {
    r.passed ? passed++ : failed++;
    console.log((r.passed ? "  ok    " : "  FAIL  ") + r.what);
  }
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
