// The left side of the screen, the news panel and the bar that sticks to the top.
"use strict";

// =====================================================================
// sidebar
// =====================================================================
const ALLOC = [["Pocket cash", "#b9c4d1"], ["Savings & CDs", "#8fb1c9"], ["Bonds", "#5a83a6"], ["Index funds", "#c4a46c"], ["Stocks", "#e3c993"], ["Commodities", "#9a8a63"], ["Real estate", "#b97a6a"], ["Crypto", "#7fb0a5"], ["Options", "#a58fc4"], ["Private & alternatives", "#d98f6f"]];
function allocation() {
  const v = [G.cash, posValue("SAV") + G.cds.reduce((a, c) => a + cdValue(c), 0), posValue("BOND"), 0, 0, 0, G.props.reduce((a, p) => a + Math.max(0, propValue(p) - p.loan), 0), 0, G.opts.reduce((a, o) => a + o.cost, 0) + sumOf(G.ins, insValue), (G.pvt || []).reduce((a, s) => a + stakeValue(s), 0) + (G.ipo || []).reduce((a, s) => a + listingValue(s), 0) + firmsValue()];
  for (const id in G.pos) { const g = INSTR[id].group; if (id === "SAV" || id === "BOND") continue; v[g === "funds" ? 3 : g === "stocks" ? 4 : g === "crypto" ? 7 : 5] += posValue(id); }
  v[5] += sumOf(G.bets, b => betValue(b));
  return v;
}
// the desk note at the foot of the sidebar: only when something needs doing
function tip() {
  if (G.bill) return "You owe " + money(G.bill.amount) + ". Pay it this month, or investments get sold to cover it.";
  if (G.card > 0) return "You owe " + money(G.card) + " on a credit card at 24% a year. Your next paycheck pays it first.";
  if (G.margin && G.margin > marginableValue() * 0.6) return "Your margin loan is close to a margin call. Repay some of it.";
  if (G.t >= 1 && G.cash > 1000 && G.cash > netWorth() * 0.5) return "More than half your money is sitting in pocket cash.";
  return "";
}
// one mark for each year of the game; paintClock fills them
const rulerTicks = years => "<i></i>".repeat(years);
// the sidebar's four pages, one open at a time
const PANELS = [["own", "Holdings"], ["race", "Race"], ["goals", "Goals"], ["log", "History"]];
const row = (name, value, cls = "") => `<div class="ln ${cls}"><span>${name}</span><span>${value}</span></div>`;
// a row that is also the key to the race chart: it has its line's color, and pointing at it brings that line forward
const keyRow = (who, a, b, cls = "") => `<div class="ln ${cls}" data-who="${who}"><span><i class="sw ${who === "you" ? "" : who === "robo" ? "r" : hue(who)}"></i>${a}</span><span>${b}</span></div>`;
const PANEL = {
  own() {
    const v = allocation(), tot = sumOf(v, x => Math.max(0, x)) || 1, hold = [];
    for (const id of Object.keys(G.pos).sort((a, b) => posValue(b) - posValue(a))) hold.push([esc(INSTR[id].name), posValue(id)]);
    for (const c of G.cds) hold.push([c.term / 12 + "-yr CD", cdValue(c)]);
    for (const p of G.props) hold.push([esc(p.name) + " rental (your share)", propValue(p) - p.loan]);
    for (const b of G.bets) hold.push([`${esc(INSTR[b.id].name)} bet, ${b.dir > 0 ? "up" : "down"}`, betValue(b)]);
    for (const p of G.ins) hold.push(["Market insurance", insValue(p)]);
    for (const s of G.pvt || []) hold.push([esc(deal(s.k).name) + " (private)", stakeValue(s)]);
    for (const f of G.funds) hold.push([esc(fundOf(f).name), fundNav(f)]);
    for (const s of G.ipo || []) hold.push([esc(INSTR[s.id].name) + " (before it lists)", listingValue(s)]);
    for (const id in HEDGE) if (hfState(id).units) hold.push([esc(hfName(id)) + " (hedge fund)", hfValue(id)]);
    for (const id in FIRMS) if (firmState(id).units) hold.push([esc(firmName(id)) + " (partner)", firmValue(id)]);
    const kinds = ALLOC.map(([name, color], k) => v[k] > 0.5 ? `<div class="ln kind"><span><i style="background:${color}"></i>${name}</span><span>${Math.round(v[k] / tot * 100)}%</span></div>` : "").join("");
    const owed = (G.margin ? row("Margin loan", "−" + money(G.margin), "owed") : "") + (G.card ? row("Credit card", "−" + money(G.card), "owed") : "");
    return kinds + `<h2>What you own</h2>` + row("Pocket cash", money(G.cash)) + (hold.map(([name, x]) => row(name, money(x))).join("") || `<p class="muted">Everything you buy is listed here too.</p>`) + owed;
  },
  race(nw, rv) {
    if (G.room) return standings().map((r, k) => { const c = r.you ? -1 : (G.rivals || []).findIndex(x => x.id === r.id); return keyRow(r.you ? "you" : c, `<span class="who-n">${ordinal(k + 1)} · ${esc(r.name)}${r.you ? " (you)" : ""}</span> <small>${r.done ? "done" : "Yr " + gameYear(r.month)}</small>`, money(r.nw), r.you ? "me" : ""); }).join("")
      + keyRow("robo", "S&amp;P 500 <small>Robo</small>", money(rv)) + `<p class="muted">Game code ${esc(G.room.code)}. ${synced() ? "Everyone's months tick together. Scores update every few seconds." : "Friends' numbers update every few seconds."}</p>`
      + (canPause() ? `<button class="railbtn" data-a="pause">${MP.room.paused_at != null ? "start the clock again" : "pause the game for everyone"}</button>` : "");
    let best = []; try { best = JSON.parse(localStorage.getItem(BOARD_KEY) || "[]").slice(0, 3); } catch (e) { }
    // how far ahead you were at the end of each year
    const years = G.hist.filter((h, k) => k && k % 12 === 0), ahead = years.filter(h => h.you >= h.robo).length, gap = nw - rv;
    return row("You", money(nw), "me") + row("Robo · S&amp;P 500 only", money(rv)) + row(gap >= 0 ? "Your lead" : "You're behind by", money(Math.abs(gap)), gap >= 0 ? "y" : "n")
      + (years.length ? row("Years you finished ahead", `${ahead} of ${years.length}`) : "")
      + (best.length ? `<h2>Your best finished games</h2>` + best.map(b => row(`${b.from.slice(0, 4)} to ${b.to.slice(0, 4)}`, pct(b.you / b.robo - 1, 0) + " vs Robo")).join("") : "");
  },
  goals: () => `<p class="muted">${Object.keys(G.ach).length} of ${ACH.length} done</p>` + ACH.map(a => `<div class="goal ${G.ach[a.id] != null ? "got" : ""}"><b>${a.name}</b><span>${a.text}</span>${G.ach[a.id] != null ? `<small>Done in year ${gameYear(G.ach[a.id])}</small>` : ""}</div>`).join(""),
  log: () => `<ul class="news">${G.log.slice(0, 40).map(e => `<li><time>${gmDate(e.i)}</time><span class="k-${e.kind}">${esc(e.text)}</span></li>`).join("")}</ul>`,
};
const nwKey = () => [G.seed, G.start].join();   // whose game the big number belongs to
function renderSide() {
  const nw = netWorth(), rv = roboValue();
  tweenNum($("nwV"), nw, m2, 1100); glowMove($("nwV"), nw, nwKey());
  $("roboNote").innerHTML = G.t === 0 ? "Robo starts with the same" : `<b class="${nw >= rv ? "y" : "n"}">${money(Math.abs(nw - rv))}</b> ${nw >= rv ? "ahead of" : "behind"} Robo`;
  const rn = $("raceNote"); rn.hidden = !G.room; if (G.room) rn.innerHTML = raceLine();
  renderPerf();
  tweenNum($("cashV"), G.cash);
  const pay = PAY_EVERY - G.t % PAY_EVERY, off = G.layoff >= pay;
  $("payNote").innerHTML = `<span class="lbl">Paycheck in ${pay} mo</span><b>${off ? "laid off" : "+" + money(G.pocket)}</b>`;
  // one bar for all your money, colored by where it is. The widths slide when you trade
  const v = allocation(), tot = sumOf(v, x => Math.max(0, x)) || 1, mix = $("mix"), say = [];
  if (mix.children.length !== ALLOC.length) mix.innerHTML = ALLOC.map(([, c]) => `<i style="background:${c}"></i>`).join("");
  let before = false;   // a thin gap between two colors, and none at either end
  ALLOC.forEach(([name], k) => { const part = Math.max(0, v[k]) / tot * 100, el = mix.children[k]; el.style.flexGrow = part.toFixed(2); el.classList.toggle("sep", before && part > 0); before = before || part > 0; el.title = `${name}: ${Math.round(part)}%`; if (part >= 0.5) say.push(el.title); });
  mix.setAttribute("aria-label", "Where your money is. " + say.join(", "));
  const t = tip(), memo = $("memo"); memo.hidden = !t; if (t && memo.textContent !== t) memo.textContent = t;
  patch($("panels"), `<div class="p-tabs" role="group" aria-label="Your game">${PANELS.map(([id, name]) => `<button data-a="panel" data-d="${id}" aria-pressed="${ui.panel === id}">${name}</button>`).join("")}</div><div class="p-body" id="panel-${ui.panel}" tabindex="0" role="region" aria-label="${PANELS.find(([id]) => id === ui.panel)[1]}">${PANEL[ui.panel](nw, rv)}</div>`);
}

// =====================================================================
// world news wire: made-up stories (see worldNews in news.js), dated only "this month", "3 months ago"
// =====================================================================
const ago = t => { const d = G.t - t; return d <= 0 ? "This month" : d === 1 ? "Last month" : d + " months ago"; };
function renderWire() {
  const n = G.news || [], top = n[0], w = $("wire"), tk = $("ticker");
  if (!$("tkNews")) tk.innerHTML = '<div class="tk-news" id="tkNews" hidden></div>';
  if (!top) { w.hidden = true; $("tkNews").hidden = true; return syncTicker(); }
  w.hidden = false;
  $("tkNews").hidden = false;
  const key = top.t + top.h, fresh = ui.wireKey != null && ui.wireKey !== key; ui.wireKey = key;
  patch(w, `<article class="w-lead ${top.major ? "major" : ""} ${ui.why ? "why" : ""}"><div class="w-meta"><span class="w-lab"><span class="w-dot"></span>News</span><span class="w-tag ${top.major ? "major" : top.tone}">${top.tag}</span><time>${ago(top.t)}</time>${phone() ? `<button class="w-why" data-a="why" aria-expanded="${!!ui.why}">${ui.why ? "less" : "why?"}</button>` : ""}</div><h2>${esc(top.h)}</h2><p>${esc(top.d)}</p></article>`);
  // the slim bar that stays at the top of a computer screen once the news scrolls away
  patch($("tkNews"), `<span class="w-lab"><span class="w-dot"></span>News</span><span class="w-tag ${top.major ? "major" : top.tone}">${top.tag}</span><span class="tk-h">${esc(top.h)}</span><time>${ago(top.t)}</time>`);
  syncTicker();
  if (fresh && !reduceMotion()) {
    for (const el of [w, tk]) { el.classList.remove("fresh", "breaking"); void el.offsetWidth; el.classList.add("fresh"); if (top.major) el.classList.add("breaking"); }
    clearTimeout(renderWire.h); renderWire.h = setTimeout(() => { w.classList.remove("breaking"); tk.classList.remove("breaking"); }, 6000);
  }
}
const recordOf = src => { const a = G.src[src]; return a && a[1] ? "right " + a[0] + " of " + a[1] : "no record yet"; };
const sayOf = s => s.chk ? `<b>${s.chk > 0 ? "Backs it up." : "Casts doubt."}</b> ${esc(s.say)}` : "";
// news that comes out before the price moves (see stepStories in news.js)
function renderStories() {
  const el = $("stories"), slots = SLOTS.filter(k => G.leads[k] || G.told[k]);
  if (!slots.length) { el.hidden = true; el.innerHTML = ""; return; }
  el.hidden = false;
  const pay = PAY_EVERY - G.t % PAY_EVERY;
  patch(el, `<div class="st-top"><span class="w-lab">Stories to watch</span><span class="st-chk" title="You get ${CHECKS} every payday, and unused ones don't carry over."><b>${G.checks}</b> check${G.checks === 1 ? "" : "s"} left${G.checks < CHECKS ? `, ${CHECKS} again in ${yrMo(pay)}` : ""}</span></div>
    <div class="st-row${slots.length === 1 ? " one" : ""}">${slots.map(k => {
      const s = G.leads[k], l = G.told[k];
      if (!s) return `<article class="st"><div class="w-meta"><span class="w-tag">No story yet</span></div><h3>${esc(OUTLETS[l.src])} was <b class="${l.won ? "y" : "n"}">${l.won ? "right" : "wrong"}</b> about ${esc(l.about)}: ${l.move}.</h3></article>`;
      const open = isOpen(storyOpp(s)), tag = `${s.dir > 0 ? "▲" : "▼"} ${esc(storyAbout(s))}`;
      return `<article class="st"><div class="w-meta"><span class="w-tag ${s.dir > 0 ? "up" : "dn"}">${tag}</span><time>${yrMo(Math.max(1, s.t1 - G.t))} left</time></div>
        <h3 title="${esc(s.d)}">${open ? `<button data-a="sgo" data-k="${k}">${esc(s.h)}</button>` : esc(s.h)}</h3>
        <p class="st-src"><b>${esc(OUTLETS[s.src])}</b><i> · </i>${recordOf(s.src)}</p>
        <div class="st-f">${s.chk ? `<p class="st-say ${s.chk > 0 ? "ok" : "no"}" title="${esc(s.say)}">${sayOf(s)}</p>` : `<button class="btn" data-a="chk" data-k="${k}" ${G.checks > 0 ? "" : "disabled"}>check it</button>${open ? "" : `<span class="st-lock">${esc(OPP[storyOpp(s)].name)} is still locked</span>`}`}${phone() ? storyTrade(s) : ""}</div></article>`;
    }).join("")}</div>`);
}
// from a story to the investment it's about: its own page if it has one, or its card on the board
function goToStory(k) {
  const s = G.leads[k]; if (!s) return;
  if (INSTR[s.id] && hasPage(s.id)) { ui.modal = { kind: "asset", id: s.id }; render(); return; }
  if (phone()) return goLine(storyOpp(s), s.kind === "home" || s.kind === "coin" ? s.id : "");
  const o = storyOpp(s); if (s.kind === "home" || s.kind === "coin") ui.more[o] = true; render();
  const card = $("card-" + o), b = card && card.querySelector(`[data-id="${s.id}"]`), x = (s.kind === "home" || s.kind === "coin") && b && b.closest(".mini") || card;
  if (x) { x.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "center" }); x.classList.add("flash"); }
}
function storyStrip(id) {
  const k = SLOTS.find(k => G.leads[k] && G.leads[k].id === id), s = k && G.leads[k]; if (!s) return "";
  return `<div class="as-st"><div class="tag">Story to watch · ${yrMo(Math.max(1, s.t1 - G.t))} left</div><h3>${esc(s.h)}</h3><p><b>${esc(OUTLETS[s.src])}</b> · ${recordOf(s.src)}. ${s.chk ? sayOf(s) : esc(s.d)}</p>${s.chk ? "" : `<button class="btn" data-a="chk" data-k="${k}" ${G.checks > 0 ? "" : "disabled"}>${G.checks > 0 ? "check it (" + G.checks + " left)" : "no checks left"}</button>`}</div>`;
}
// the bar at the top of a computer screen: headlines once the news has scrolled away.
// The jump row sticks just under it, and marks the group you're reading
function syncTicker() {
  const w = $("wire"), tk = $("ticker"), jump = $("jump");
  const on = !phone() && !w.hidden && w.getBoundingClientRect().bottom < 0;
  tk.classList.toggle("on", on);
  const top = on ? tk.offsetHeight : 0; if (syncTicker.top !== top) { syncTicker.top = top; document.documentElement.style.setProperty("--tk", top + "px"); }
  if (jump.hidden) return;
  const line = top + jump.offsetHeight + 40, here = [...document.querySelectorAll("#board .grp")].filter(g => g.getBoundingClientRect().top <= line).pop(), id = here ? here.id.slice(4) : null;
  if (id === ui.group) return;
  ui.group = id;
  for (const b of jump.querySelectorAll("[data-g]")) b.setAttribute("aria-current", b.dataset.g === id);
  const row = jump.querySelector(".j-row"), b = id && row.querySelector(`[data-g="${id}"]`); if (b) row.scrollTo({ left: b.offsetLeft - 40, behavior: reduceMotion() ? "auto" : "smooth" });
}
window.addEventListener("scroll", () => requestAnimationFrame(syncTicker), { passive: true });
window.addEventListener("resize", () => requestAnimationFrame(syncTicker));
