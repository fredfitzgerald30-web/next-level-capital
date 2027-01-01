// Wars, standoffs and trade fights: real ones, in the months they really happened, told without their real names.
"use strict";

// Every conflict below is real, and its steps land in the month they happened, so the prices the game already has moved with them. Nothing
// here changes a price. The names and places are left out, because the game hides which years you're playing and a real name would give it
// away; the ending tells what each one was. After the real prices end, the game replays real months in a new order (buildFuture), so a
// conflict that falls in a replayed month comes back with it.
// Steps: "warn" is trouble that may come to nothing, "start" is when it turns serious, "calm" ends a warning, "end" ends a conflict, and
// the rest are turns along the way. "names" say what is going on; one that opens with a warning and then turns serious also has "early"
// names for the warning, so its name never says it happened before it does. Each has two headlines: a conflict that comes back in a replayed year uses the other one.
const CONFLICTS = [
  { id: "gulf", kind: "oil", real: "The Gulf War", names: ["The Desert Oil War", "The Fight to Free an Oil Country"], steps: [
    ["1991-01", "start", "Many countries attack an army that took over a small oil country", "Bombing begins to free a small oil country from its neighbor"], ["1991-03", "end", "The desert war ends after a ground attack of just days", "The small oil country is free again"]] },
  { id: "ussr", kind: "breakup", real: "The end of the Soviet Union", names: ["The Superpower Breakup", "The Fall of a Superpower"], early: ["The Fight to Run a Superpower", "Tanks in a Superpower's Capital"], steps: [
    ["1991-08", "warn", "A group of officials tries to take over a superpower", "Tanks roll into a superpower's capital"], ["1991-12", "start", "A superpower splits into many countries", "A superpower's flag comes down for the last time"], ["1992-02", "end", "Two old rivals say they are no longer enemies", "Leaders of two old rivals agree to be friends"]] },
  { id: "korea94", kind: "standoff", real: "The North Korea nuclear crisis of 1994", names: ["The Nuclear Weapons Standoff", "The Secret Reactor Standoff"], steps: [
    ["1994-06", "warn", "A closed-off country may be building nuclear weapons", "Inspectors are shut out of a secretive country's reactor"], ["1994-10", "calm", "A closed-off country agrees to freeze its nuclear program", "A deal cools the fight over a secretive country's reactor"]] },
  { id: "bosnia", kind: "far", real: "NATO's bombing in the Bosnian War", names: ["The Mountain Civil War", "The Long War in the Hills"], steps: [
    ["1995-08", "start", "Outside countries bomb one side in a long civil war", "Jets from many countries join a bloody mountain war"], ["1995-11", "end", "Leaders agree on a peace deal for the mountain war", "After weeks of talks, a long civil war ends"]] },
  { id: "strait", kind: "island", real: "The Taiwan Strait crisis", names: ["The Island Missile Standoff", "The Showdown Over an Island"], steps: [
    ["1996-03", "warn", "A giant country fires test missiles near an island", "Warships head for an island as missile tests begin"], ["1996-04", "calm", "The missile tests stop, and the warships go home", "The island standoff cools after a tense month"]] },
  { id: "kosovo", kind: "far", real: "The Kosovo War", names: ["The Breakaway Province War", "The Air War Over a Province"], steps: [
    ["1999-03", "start", "An air war begins over a small breakaway province", "Outside countries start bombing to stop a crackdown"], ["1999-06", "end", "The bombing stops as an army leaves the province", "An air war ends after 11 weeks"]] },
  { id: "sept11", kind: "attack", real: "The September 11 attacks and the start of the war in Afghanistan", names: ["The Attack That Shocked the World", "The Attack on a Powerful Country"], steps: [
    ["2001-09", "start", "A terrible attack shocks the world", "Thousands die in a terrible attack"], ["2001-10", "troops", "The attacked country goes to war", "Bombing begins against the group behind the attack"], ["2001-12", "end", "The government that sheltered the attackers falls, but troops stay", "The first part of the war ends, but not the war"]] },
  { id: "iraq", kind: "oil", real: "The Iraq War", names: ["The Invasion of an Oil Country", "The War to Remove a Ruler"], early: ["Invasion Threats in Oil Country", "The Showdown With an Oil Country"], steps: [
    ["2002-09", "warn", "Leaders push for action against a big oil country", "A powerful country threatens to invade an oil country"], ["2003-03", "start", "An invasion of a big oil country begins", "Troops cross the desert into an oil country"], ["2003-05", "end", "The main battles end in oil country, but the troops stay", "The invasion is over, but the trouble isn't"]] },
  { id: "lebanon", kind: "far", real: "The 2006 Lebanon War", names: ["The Border Rocket War", "The War on a Tense Border"], steps: [
    ["2006-07", "start", "A border raid turns into a war", "Rockets and jets cross a tense border"], ["2006-08", "end", "A ceasefire ends a war of about a month", "The guns go quiet on a tense border"]] },
  { id: "libya", kind: "oil", real: "The civil war in Libya", names: ["The Oil Country Uprising", "The Oil Country Civil War"], steps: [
    ["2011-02", "start", "Protests in an oil country turn into a civil war", "An uprising shuts down much of a country's oil"], ["2011-03", "wider", "Outside countries send jets into an oil country's civil war", "A no-fly zone begins over an oil country"], ["2011-10", "end", "An oil country's ruler is gone, and the fighting ends", "The civil war in an oil country is declared over"]] },
  { id: "iran12", kind: "embargo", real: "The oil embargo on Iran", names: ["The Ban on One Country's Oil", "The Great Oil Ban"], early: ["The Threat to Block Oil Ships", "Talk of an Oil Ban"], steps: [
    ["2012-01", "warn", "An oil country talks of blocking a key shipping lane", "Countries agree to stop buying one nation's oil soon"], ["2012-07", "start", "Many countries stop buying one nation's oil", "A ban on one nation's oil begins"], ["2015-07", "end", "A nuclear deal will let a banned oil seller back in", "Years of talks end with a deal on oil and nuclear power"]] },
  { id: "syria", kind: "oil", real: "The threat of US strikes on Syria", names: ["The Airstrike Threat", "The Chemical Weapons Showdown"], steps: [
    ["2013-08", "warn", "Leaders threaten airstrikes near the world's big oil fields", "A chemical attack brings threats of a bigger war"], ["2013-09", "calm", "A deal over chemical weapons heads off the airstrikes", "The airstrikes are called off"]] },
  { id: "crimea", kind: "grain", real: "Russia's takeover of Crimea and the war in eastern Ukraine", names: ["The Takeover of a Neighbor's Land", "The Seized Peninsula"], steps: [
    ["2014-03", "start", "A big country takes over part of its neighbor", "A powerful country seizes its neighbor's peninsula"], ["2014-07", "sanctions", "Countries cut trade with the one that took its neighbor's land", "New trade bans hit a powerful country's oil and banks"], ["2015-02", "end", "A ceasefire is signed in the neighbor's war", "Four leaders talk all night and agree on a ceasefire"]] },
  { id: "brexit", kind: "vote", real: "Brexit", names: ["The Trade Club Exit", "The Vote to Quit a Trade Club"], early: ["The Vote on Leaving a Trade Club", "The Big Trade Club Vote"], steps: [
    ["2016-02", "warn", "A country will vote on leaving its trade partners", "A date is set for a vote on leaving a big trade club"], ["2016-06", "start", "Surprise: voters choose to leave their trade partners", "A shock vote sends a country out of a big trade club"], ["2017-03", "end", "The country formally starts its long exit talks", "The exit letter is sent, and the slow part begins"]] },
  { id: "korea17", kind: "standoff", real: "The North Korea missile crisis of 2017", names: ["The Long-Range Missile Standoff", "The Missile Threats"], steps: [
    ["2017-08", "warn", "Two leaders trade threats over long-range missiles", "A secretive country fires a missile over its neighbor"], ["2018-06", "calm", "Two leaders who traded threats shake hands", "A handshake cools the missile standoff"]] },
  { id: "tariff18", kind: "trade", real: "The US and China trade war", names: ["The Trade War Between Two Giants", "The Two Giants' Tariff Fight"], early: ["Trade War Threats", "Tariff Threats Between Two Giants"], steps: [
    ["2018-03", "warn", "A big country plans new taxes on metal and other imports", "Two giant economies trade threats"], ["2018-07", "start", "Two giant economies start taxing each other's goods", "A trade fight begins between two giants"], ["2019-05", "wider", "Talks fail, and both sides raise their tariffs", "The trade fight between two giants gets bigger"], ["2020-01", "end", "Two giant economies sign a first trade deal", "A truce is signed in the trade fight"]] },
  { id: "saudi", kind: "plant", real: "The drone attack on Saudi Arabia's biggest oil plant", names: ["The Oil Plant Drone Attack", "The Attack on a Giant Oil Plant"], steps: [
    ["2019-09", "start", "Drones hit one of the world's biggest oil plants", "A surprise attack cuts a giant oil seller's output in half"], ["2019-10", "end", "The damaged oil plant is back up and running", "The oil that was lost in the attack is flowing again"]] },
  { id: "ukraine", kind: "grain", real: "Russia's invasion of Ukraine", names: ["The Invasion of Wheat Country", "The War in Wheat Country"], early: ["Troops at a Farming Country's Border", "The Wheat Country Border Standoff"], steps: [
    ["2021-12", "warn", "Troops gather on the border of a farming country", "Spies warn that an army may be about to invade"], ["2022-02", "start", "An army invades the farming country next door", "A huge invasion begins in wheat country"], ["2022-03", "sanctions", "Countries cut trade with the invader", "Big buyers turn away the invader's oil"], ["2022-07", "ships", "A deal lets grain ships sail out of the war zone", "Grain ships get a safe path through a war"], ["2023-07", "noships", "The grain ship deal falls apart", "The invader pulls out of the grain ship deal"]] },
  { id: "gaza", kind: "far", real: "The war between Israel and Hamas and the attacks on Red Sea ships", names: ["The War After a Surprise Attack", "The War After a Deadly Raid"], steps: [
    ["2023-10", "start", "A surprise attack starts a new war", "A deadly raid across a border starts a war"], ["2023-12", "sea", "Ships are attacked on a major trade route", "Cargo ships steer away from a dangerous sea"], ["2025-01", "end", "A ceasefire begins after 15 months of war", "Both sides agree to stop fighting, at least for now"]] },
  { id: "tariff25", kind: "trade", real: "The US tariffs of 2025", names: ["The Worldwide Tariff Shock", "The Tariffs on Almost Everyone"], early: ["The Big Tariff Threat", "Tariff Threats to Trade Partners"], steps: [
    ["2025-02", "warn", "A big country orders tariffs on its biggest trade partners", "A leader promises tariffs on nearly everyone"], ["2025-04", "start", "Sweeping tariffs shock the world", "Tariffs hit goods from almost every country"], ["2025-05", "end", "Two giants cut their tariffs while they talk", "A 90-day truce cools the tariff fight"]] },
  { id: "iran25", kind: "oil", real: "The 12-day war between Israel and Iran", names: ["The Missile War Near the Oil Fields", "The War Between Two Rivals"], steps: [
    ["2025-06", "start", "Two rivals start firing at each other near the world's oil", "Jets strike a big oil country's nuclear sites"], ["2025-07", "end", "A war of less than two weeks is over", "A ceasefire holds between two rivals"]] },
];
// Each kind: which prices people watch, which way they expect them to go and why, and one line on what each step could mean.
const SCARED = "Scared people buy it to feel safe.", SELL = "Nervous investors sell first and ask later.";
const WORLD = {
  oil: { watch: [["OIL", 1, "Buyers fear the oil will stop flowing."], ["S_GUSH", 1, "It sells oil."], ["GOLD", 1, SCARED], ["SPX", -1, SELL]],
    warn: "Oil often rises on fear alone, and can fall back if nothing happens.", start: "Everyone watches the oil. Some of the fear may already be in the price.", wider: "More countries in the fight could mean a longer war.", calm: "Prices that rose on fear alone often give it back.", end: "One big worry is gone, and oil can move again." },
  plant: { watch: [["OIL", 1, "A big part of the supply is gone overnight."], ["S_PUMP", 1, "It sells oil."], ["GOLD", 1, SCARED], ["SPX", -1, "Expensive fuel hurts most companies."]],
    start: "The big question is how fast it can be fixed.", end: "Repairs went faster than many people feared." },
  embargo: { watch: [["OIL", 1, "One big seller is shut out of the market."], ["NATGAS", 1, "Some buyers switch fuels."], ["S_GUSH", 1, "It sells oil."], ["GOLD", 1, SCARED]],
    warn: "Less oil for sale would push the price up, if it really happens.", start: "Buyers have to find that oil somewhere else.", end: "More oil for sale usually means a lower price." },
  grain: { watch: [["WHEAT", 1, "This part of the world sells a lot of it."], ["NATGAS", 1, "One side heats homes in other countries."], ["OIL", 1, "One side is a huge oil seller."], ["NICKEL", 1, "One side digs up a lot of it."], ["GOLD", 1, SCARED], ["SPX", -1, SELL]],
    warn: "Wheat and fuel both come from here. It may still come to nothing.", start: "Wheat, gas and oil all come from here, so buyers get nervous.", sanctions: "Less trade can make fuel and metal harder to get.", ships: "More grain can reach buyers, which can push food prices down.", noships: "Food could get scarcer, unless other farms fill the gap.", end: "Trade may start to flow again, if it holds." },
  far: { watch: [["GOLD", 1, SCARED], ["OIL", 1, "Buyers fear the fighting could spread to oil countries."], ["SPX", -1, SELL]],
    start: "It's terrible for the people there. Prices mostly move if it spreads.", sea: "Ships take the long way around, which costs time and fuel.", end: "One worry leaves the market." },
  attack: { watch: [["SPX", -1, "Nobody knows what comes next."], ["S_HRBR", -1, "Insurance claims pile up, and people spend and invest less."], ["S_SKYJ", -1, "Worried customers put off buying things."], ["GOLD", 1, SCARED], ["OIL", -1, "Less flying means less fuel."]],
    start: "Planes are grounded, and the stock market closes for days.", troops: "Investors start guessing how long the war will last.", end: "Investors are thinking about the economy again." },
  standoff: { watch: [["GOLD", 1, SCARED], ["SPX", -1, SELL]], warn: "A war here would be huge. Most standoffs end without one.", calm: "Anyone who sold in a panic now has to decide when to buy back." },
  island: { watch: [["S_CHPF", -1, "Many of the world's chips and gadgets are made nearby."], ["GOLD", 1, SCARED], ["SPX", -1, SELL]], warn: "A war here would be huge. Most standoffs end without one.", calm: "Anyone who sold in a panic now has to decide when to buy back." },
  trade: { watch: [["SPX", -1, "Taxes on imports raise costs for many companies."], ["SOY", -1, "The other side can stop buying these crops."], ["COPPER", -1, "Factories slow down when trade does."], ["S_BDIG", -1, "It sells what it makes all over the world."], ["S_PGAD", -1, "Tech companies buy a lot of parts overseas."], ["GOLD", 1, SCARED]],
    warn: "Taxes on imports are called tariffs. Threats can be real, or a way to bargain.", start: "Shoppers and companies end up paying more.", wider: "The longer it lasts, the more companies change their plans.", end: "The worst fears about trade ease, at least for now." },
  vote: { watch: [["SPX", -1, "Companies hate not knowing the rules."], ["GOLD", 1, SCARED], ["BOND", 1, "Nervous money moves to safe bonds."]],
    warn: "Most people expect it to stay. Surprises move prices the most.", start: "Markets hate surprises, but they often calm down after a while.", end: "The rules won't change for years." },
  breakup: { watch: [["NICKEL", -1, "Its mines start selling to the whole world."], ["ALUM", -1, "Its smelters start selling to the whole world."], ["GOLD", 1, SCARED], ["SPX", -1, "Nobody knows who will control its army."]],
    warn: "It could fail in days, or change the world.", start: "Its mines and factories need cash, so they sell metal to anyone.", end: "The world gets used to a new map." },
};
const CLOSES = { calm: 1, end: 1 };
// when a replayed year stops partway through a conflict, this ends it
const FADED = "The world turns to other news";

// every conflict in this game, worked out from its start month and its replayed years alone: the same for everyone in a room, and never saved
function worldOf() {
  const key = [G.seed, G.start, RULES, G.len].join(); if (worldOf.key === key) return worldOf.list;
  const list = [], on = [], ran = {}, at = {}, last = Math.min(M - 1, G.start + gameLen()), srcOf = j => j > REAL_END ? FUT_SRC[j] : j;
  for (const c of CONFLICTS) for (const st of c.steps) (at[st[0]] || (at[st[0]] = [])).push([c, st]);
  for (let j = G.start; j <= last; j++) {
    if (j > G.start && srcOf(j) !== srcOf(j - 1) + 1) while (on.length) { const w = on.pop(); w.end = j; w.faded = true; w.steps.push({ j, s: "end", h: FADED }); }
    for (const [c, [, s, ...say]] of at[D.months[srcOf(j)]] || []) {
      let w = on.find(w => w.c === c);
      if (!w) {   // joining halfway through one, only its start is worth telling
        if (s !== "warn" && s !== "start") continue;
        const n = ran[c.id] = (ran[c.id] == null ? G.seed & 1 : ran[c.id] + 1); w = { c, n, watch: WORLD[c.kind].watch, name: c.names[n % 2], early: c.early && c.early[n % 2], from: j, hot: null, end: null, steps: [], replay: j > REAL_END }; list.push(w); on.push(w);
      }
      if (s === "start") w.hot = j;
      w.steps.push({ j, s, h: say[w.n % 2], d: WORLD[c.kind][s] });
      if (CLOSES[s]) { w.end = j; on.splice(on.indexOf(w), 1); }
    }
  }
  worldOf.key = key; return worldOf.list = list;
}
const worldNow = (i = I()) => worldOf().filter(w => w.from <= i && (w.end == null || w.end > i));
const isHot = (w, i = I()) => w.hot != null && w.hot <= i;
// what it's called in a month: while it's only a warning, its name says so
const nameOf = (w, i = I()) => w.early && !isHot(w, i) ? w.early : w.name;
// the prices people watch, if they exist in this month and the player could have heard of them
const watched = (w, i = I()) => w.watch.filter(([id]) => S[id][i] > 0 && !(INSTR[id] && INSTR[id].out));
// how far one has moved since the month before it began (or before it turned serious)
function moveSince(w, id, i = I()) { const a = Math.max(0, (isHot(w, i) ? w.hot : w.from) - 1), s = withDivs(id); return s[a] > 0 && s[i] > 0 ? s[i] / s[a] - 1 : null; }
const flat = x => Math.abs(x) < 0.005 ? "0%" : pct(x, 0);
const watchName = id => id === "SPX" ? "Stocks" : id === "BOND" ? "Bonds" : linkName(id);

// the headlines, in the month they happen
function worldEvents(i) {
  for (const w of worldOf()) for (const e of w.steps) {
    if (e.j !== i || w.faded && e.s === "end") continue;
    const tone = CLOSES[e.s] || e.s === "ships" ? "up" : "dn", ids = watched(w, i).map(x => x[0]);
    G.news.unshift({ t: G.t, i, tag: e.s === "warn" ? "World tension" : "World", tone, major: e.s === "start", h: e.h, d: e.d, ids });
    if (G.news.length > 24) G.news.length = 24;
    log("market", e.h + ".");
    for (const id of ids) if (hasHeads(id)) addHead(id, e.h, tone);
    if (!G.flags.world && G.t > 0) {   // a game that opens in the middle of one explains it at the next headline
      G.flags.world = true;
      G.events.push({ kind: "info", tag: "World", title: "Trouble in the World", text: "Wars, standoffs and trade fights can move prices, and warnings often come first. Some warnings lead to nothing, and prices don't always do what people expect. The World line under the news shows what each one has done so far. Every one of them really happened, and you find out which at the end." });
    }
  }
}

// ---------- the World line under the news, and its window ----------
const worldMove = x => x == null ? "" : `<b class="${Math.abs(x) < 0.005 ? "" : x > 0 ? "y" : "n"}">${Math.abs(x) < 0.005 ? "no change" : (x > 0 ? "▲" : "▼") + Math.abs(x * 100).toFixed(0) + "%"}</b>`;
function renderWorld() {
  const el = $("world"), now = worldNow().sort((a, b) => isHot(b) - isHot(a) || b.from - a.from), w = now[0], any = worldOf().some(w => w.from <= I());
  if (!any) { el.hidden = true; el.innerHTML = ""; return; }
  el.hidden = false;
  patch(el, `<span class="w-lab">World</span>${w ? `<span class="w-tag ${isHot(w) ? "dn" : ""}">${isHot(w) ? "Now" : "Warning"}</span><span class="wo-n">${esc(nameOf(w))}</span><span class="wo-m">${watched(w).slice(0, 3).map(([id]) => `<span>${esc(watchName(id))} ${worldMove(moveSince(w, id))}</span>`).join("")}</span>` : `<span class="wo-n">No wars or standoffs right now</span>`}<button class="wo-b" data-a="world">${now.length > 1 ? `see all ${now.length}` : w ? "what's going on" : "look back"}</button>`);
}
function worldRows(w) {
  return watched(w).map(([id, dir, why]) => {
    const x = moveSince(w, id), name = esc(watchName(id));
    return `<tr><td>${INSTR[id] && hasPage(id) ? `<button class="lk" data-a="asset" data-id="${id}">${name}</button>` : name}<small>${esc(why)}</small></td><td>${dir > 0 ? "up" : "down"}</td><td class="${x > 0 ? "up" : "dn"}">${x == null ? "" : flat(x)}</td></tr>`;
  }).join("");
}
// what the watched prices do to the parts of the game that have no price of their own
function worldReach(now) {
  if (RULES < 5) return "";
  const ids = new Set(now.flatMap(w => watched(w).map(x => x[0]))), rows = [];
  for (const k in DRIVERS) if (ids.has(DRIVERS[k][0])) rows.push(`<div class="ln"><span>${k} <small>Private companies. ${esc(DRIVERS[k][2])}.</small></span><span>${DRIVERS[k][1] > 0 ? "better" : "worse"} off if ${esc(drvName(DRIVERS[k][0]).toLowerCase())} rises</span></div>`);
  if (ids.has("COPPER")) rows.push(`<div class="ln"><span>Renovating a rental</span><span>costs more if copper rises</span></div>`);
  const inf = chgOver("CPI", 12); if (inf != null) rows.push(`<div class="ln"><span>Your bills <small>They grow with store prices, and fuel and food are part of those.</small></span><span>store prices ${inf >= 0 ? "up" : "down"} ${Math.abs(inf * 100).toFixed(1)}% in a year</span></div>`);
  return `<h3 class="end-h">How it reaches you</h3>${rows.join("")}`;
}
function worldLayer() {
  const i = I(), now = worldNow().sort((a, b) => isHot(b) - isHot(a) || b.from - a.from), past = worldOf().filter(w => w.end != null && w.end <= i).reverse(), warned = past.concat(now).filter(w => w.steps[0].s === "warn"), became = warned.filter(w => isHot(w)).length;
  const yr = j => "year " + gameYear(j - G.start);
  return `<div class="lay" role="dialog" aria-modal="true" aria-labelledby="woH"><div class="ev info asset"><button class="ax" data-a="close" aria-label="Close">×</button><div class="tag">World</div><h2 id="woH" tabindex="-1">Wars, Standoffs and Trade Fights</h2>
    <p class="end-sub">Prices often move on the warning, before anything happens. Other things move them too, so a war doesn't always do what people expect.</p>
    ${now.map(w => { const a = isHot(w) ? w.hot : w.from; return `<h3 class="end-h">${esc(nameOf(w))}, ${isHot(w) ? "since " + yr(a) : "a warning so far"}</h3>
      <ul class="as-n">${w.steps.filter(e => e.j <= i).slice(-3).reverse().map(e => `<li><time>${yr(e.j)[0].toUpperCase() + yr(e.j).slice(1)}</time><span>${esc(e.h)}</span></li>`).join("")}</ul>
      <table class="as-t wo-t"><tr><th>Price</th><th>People expect</th><th>So far</th></tr>${worldRows(w)}</table>`; }).join("") || `<p>There are no wars or standoffs right now.</p>`}
    ${now.length ? worldReach(now) : ""}
    ${past.length ? `<h3 class="end-h">Earlier in this game</h3>${warned.length ? `<p class="end-sub">${warned.length === 1 ? "One started" : warned.length + " started"} with a warning, and ${became === 0 ? "none" : became === warned.length ? (became === 1 ? "it" : "all of them") : became} turned serious.</p>` : ""}${past.map(w => { const m = id => watched(w, w.end).some(x => x[0] === id) ? `${watchName(id).toLowerCase()} ${flat(moveSince(w, id, w.end))}` : ""; return `<div class="ln"><span>${esc(nameOf(w, w.end))} <small>${yr(w.from)[0].toUpperCase() + yr(w.from).slice(1)}${gameYear(w.end - G.start) !== gameYear(w.from - G.start) ? " to " + gameYear(w.end - G.start) : ""}${isHot(w, w.end) ? "" : ". It came to nothing"}</small></span><span>${["SPX", "OIL", "GOLD"].map(m).filter(Boolean).join(", ")}</span></div>`; }).join("")}` : ""}
    <div class="btns c" style="margin-top:22px"><button class="btn dark" data-a="close" data-focus>back to the game</button></div></div></div>`;
}
// the ending: what each one really was
function endWorld() {
  const seen = new Set(), a = worldOf().filter(w => w.from <= I() && !seen.has(w.c.id) && seen.add(w.c.id)); if (!a.length) return "";
  const row = w => `<div class="nm"><span><b>${esc(nameOf(w))}</b>, really <b>${esc(w.c.real.replace(/^The /, "the "))}</b></span><span><small>${w.replay ? "replayed in year " + gameYear(w.from - G.start) : fmtDate(w.from)}</small></span></div>`;
  return `<h3 class="end-h">The real conflicts behind the news</h3><p class="end-sub">Each one came in the month it really happened, or in a replay of that month.</p>${a.slice(0, 6).map(row).join("")}${a.length > 6 ? `<details><summary>Show ${a.length - 6} more</summary>${a.slice(6).map(row).join("")}</details>` : ""}`;
}
