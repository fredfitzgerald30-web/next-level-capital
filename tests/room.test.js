// Games with friends: what a button offers is what the room has left.
const { run } = require("./harness");
module.exports = run(function () {
  save = () => {}; newGame({ seed: 5, start: idxOf("1995-02"), room: { code: "ABCDE", id: "me", key: "k", name: "Me", sync: true } }); G.started = true;
  MP.v2 = true; MP.room = { code: "ABCDE", started_at: "now", month_ms: 5000 }; ok(roomLive(), "a room that has started is live");
  const min = 100000, cap = 600000, size = (want, taken) => { MP.claims = taken ? [{ item: "x", player: "p2", amount: taken }] : []; return roomSize(want, min, "x", cap); };
  ok(size(5e6, 0) === 600000, "never more than the room has left"); ok(size(5e6, 400000) === 200000, "even when others got there first");
  ok(size(250000, 0) === 200000, "only whole multiples of the minimum, so no scrap is left over"); ok(size(1000, 0) === 100000, "and never under the minimum");
  MP.v2 = false; ok(size(250000, 0) === 250000, "without a limit you can use any amount");
});
