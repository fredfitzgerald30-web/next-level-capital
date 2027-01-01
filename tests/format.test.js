// Money is written one way everywhere.
const { run } = require("./harness");
module.exports = run(function () {
  const is = (got, want) => ok(got === want, `${want}${got === want ? "" : "  but it said " + got}`);
  is(compact(0), "$0"); is(compact(420), "$420"); is(compact(999.7), "$1k"); is(compact(1500), "$1.5k"); is(compact(12500), "$12.5k"); is(compact(125400), "$125k");
  is(compact(999700), "$1M"); is(compact(1.42e6), "$1.4M"); is(compact(-2.06e6), "−$2.1M"); is(compact(3.2e9), "$3.2B");
  is(money(1234.4), "$1,234"); is(money(12.5, 2), "$12.50"); is(money(999999.6), "$1.00M"); is(money(1.42e6), "$1.42M"); is(money(-1.42e6), "−$1.42M"); is(money(2.5e9), "$2.50B");
  is(m2(-0.001), "$0.00"); is(yrMo(1), "1 mo"); is(yrMo(12), "1 yr"); is(yrMo(27), "2 yr 3 mo");
});
