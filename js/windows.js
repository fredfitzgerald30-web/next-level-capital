// Everything that opens over the board: tutorial, lessons, events, company pages, about, and the ending.
"use strict";

// =====================================================================
// bottom bars, toast
// =====================================================================
function renderBars() {
  let h = "";
  if (G.bill && !G.over) h += `<div class="bar bill"><span class="t">Bill due: ${money(G.bill.amount)} for ${esc(G.bill.title)}. Unpaid bills are paid when the month turns, selling investments if needed.</span><button class="btn" data-a="billpay" ${G.cash >= G.bill.amount ? "" : "disabled"}>pay now</button></div>`;
  if (G.card > 0 && !G.over) h += `<div class="bar bill"><span class="t">Credit card debt: ${money(G.card)} at 24% a year. Your next paycheck pays it off first.</span></div>`;
  if (phone() && !G.over && G.margin && G.margin > marginableValue() * 0.6) h += `<div class="bar bill"><span class="t">Your margin loan is close to a margin call.</span><button class="btn" data-a="sub" data-g="stock" data-o="leverage">repay</button></div>`;   // a computer says so beside the chart
  if (G.avail.length && G.started && !G.over) h += `<div class="bar"><span class="t">${barText(G.avail[0])}</span><button class="btn dark" data-a="unlock">take a look</button></div>`;
  patch($("bars"), h);
}
function barText(id) {
  if (OPP[id] && OPP[id].bonus) { const [a, b] = OPP[id].bar.split(": "); return a + (b ? `<span class="hide-sm">: ${b}</span>` : ""); }
  return `You can now buy: <b>${OPP[id].name}</b>`;
}
const compactYears = m => { const y = Math.floor(m / 12), r = m % 12; return (y ? y + (y === 1 ? " year" : " years") : "") + (y && r ? " and " : "") + (r ? r + (r === 1 ? " month" : " months") : ""); };
function toast(msg) { const el = $("toast"); el.textContent = tidy(msg); el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => el.hidden = true, 2800); }

// =====================================================================
// layers: intro, lessons, life events, info, end
// =====================================================================
const INTRO = [
  [() => `<div class="box pair"><span>You</span><b>${money(START_CASH)}</b><span>Robo</span><b>${money(START_CASH)}</b></div>`,
    `You and Robo each start with ${money(START_CASH)}, and every 6 months a paycheck adds ${money(START_PAY)} to your pocket cash. It earns nothing until you invest it.`],
  [() => `<div class="box"><div class="ruler">${Array.from({ length: 40 }, (_, k) => `<i class="${k < 17 ? "on" : k === 17 ? "cur" : ""}" style="--f:60%"></i>`).join("")}</div><div class="d-y">Year 18</div></div>`,
    "The game is 40 years long, one mark for each. A year takes about a minute, and you can pause whenever you like."],
  [() => `<div class="box list">${OPPS.filter(o => !o.bonus).slice(0, 4).map(o => `<span>Year ${gameYear(o.at)}</span><b>${o.name}</b>`).join("")}</div>`,
    "You begin with a savings account, and about once a year there's something new to buy. Each one comes with a short lesson. " + (phone() ? "To read it again, tap Lesson, or a name under Savings." : "Its card has a Lesson button if you want to read it again.")],
  [() => `<div class="box"><svg viewBox="0 0 220 76" width="220" height="76" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 70C40 66 66 58 96 52s44 4 62-14 36-16 60-24" stroke="var(--mist)" stroke-width="1.6"/><path d="M2 70c30-1 50-4 78-14s34 8 58-8 44-40 80-44" stroke="var(--brass)" stroke-width="2.6"/></svg><div class="d-k"><span><i></i>You</span><span><i class="r"></i>Robo</span></div></div>`,
    "Robo puts every dollar in an S&amp;P 500 index fund and only sells to pay surprise bills. Finish with more money than Robo."],
];
// carousels: every page sits on one track that slides sideways
const track = (pages, page) => `<div class="slides"><div class="track" style="transform:translateX(${-page * 100}%)">${pages.map((h, k) => `<div class="slide" aria-hidden="${k !== page}" ${k === page ? "" : "inert"}>${h}</div>`).join("")}</div></div>`;
const pageOf = (k, n) => `${k + 1} of ${n}`;
function pagesOf(m) { return !m ? 0 : m.kind === "lesson" ? LESSONS[m.opp].length : m.kind === "intro" && m.page >= 0 ? INTRO.length : 0; }
function turnPage(to) { const m = ui.modal, n = pagesOf(m); if (!n) return; hideDef(); m.page = Math.max(0, Math.min(n - 1, to)); render(); }
function syncCarousel(el, m) {
  const n = pagesOf(m), last = m.page === n - 1, tr = el.querySelector(".track");
  if (!tr) return;
  tr.style.transform = `translateX(${-m.page * 100}%)`;
  const lost = tr.contains(document.activeElement);
  tr.querySelectorAll(".slide").forEach((s, k) => { s.setAttribute("aria-hidden", k !== m.page); s.inert = k !== m.page; });
  const of = el.querySelector(".pg-n"), pv = el.querySelector('[data-a="lprev"]'), nx = el.querySelector('[data-a="lnext"]'), done = el.querySelector('[data-a="ldone"]'), ib = $("introBtn");
  if (of) of.textContent = pageOf(m.page, n);
  const on = document.activeElement, box = el.querySelector(".slides"); if (box.scrollLeft) box.scrollLeft = 0;   // a button that goes away hands the keyboard to the one that takes its place
  if (pv) pv.disabled = m.page === 0;
  if (nx) { nx.hidden = last; done.hidden = !last; if ((on === nx && last) || (on === done && !last) || (on === pv && pv.disabled) || lost) (last ? done : nx).focus({ preventScroll: true }); }
  if (ib) { ib.dataset.a = last ? "ready" : "inext"; ib.textContent = last ? "start the clock" : "next"; $("introSkip").style.visibility = last ? "hidden" : ""; }
}
// underlined lesson terms are buttons: hover, focus or tap one to see its definition in a small popover
const gloss = t => t.replace(/<em>(.*?)<\/em>/g, (_, w) => { const d = GLOSSARY[w.toLowerCase()]; return d ? `<button type="button" class="term" data-def="${esc(d)}" aria-label="${esc(w.replace(/&amp;/g, "&"))}: ${esc(d)}">${w}</button>` : `<em>${w}</em>`; });
const defPop = () => { let d = $("defpop"); if (!d) { d = document.createElement("div"); d.id = "defpop"; d.setAttribute("role", "tooltip"); d.hidden = true; document.body.appendChild(d); } return d; };
let defFor = null, defPinned = false;
function showDef(b, pin) {
  const d = defPop(); defFor = b; defPinned = !!pin;
  d.innerHTML = `<b>${b.innerHTML}</b>${esc(b.dataset.def)}`; d.hidden = false;
  const r = b.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight, vw = document.documentElement.clientWidth;
  const left = Math.max(12, Math.min(vw - w - 12, r.left + r.width / 2 - w / 2)), up = r.top - h - 10 > 8;
  d.style.left = left + "px"; d.style.top = (up ? r.top - h - 10 : r.bottom + 10) + "px";
  d.style.setProperty("--ax", (r.left + r.width / 2 - left) + "px"); d.classList.toggle("below", !up);
  document.querySelectorAll(".term[aria-expanded]").forEach(x => x.removeAttribute("aria-expanded")); b.setAttribute("aria-expanded", "true");
}
function hideDef() { const d = $("defpop"); if (d) d.hidden = true; if (defFor) defFor.removeAttribute("aria-expanded"); defFor = null; defPinned = false; }
document.addEventListener("click", e => { const b = e.target.closest(".term"); if (b) { e.preventDefault(); defFor === b && defPinned ? hideDef() : showDef(b, true); } else if (defFor) hideDef(); }, true);
document.addEventListener("mouseover", e => { const b = e.target.closest(".term"); if (b && b !== defFor && matchMedia("(hover: hover)").matches) showDef(b, false); else if (!b && defFor && !defPinned) hideDef(); });
document.addEventListener("focusin", e => { const b = e.target.closest(".term"); if (b) showDef(b, false); else if (defFor) hideDef(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && defFor) { hideDef(); e.stopPropagation(); } }, true);
window.addEventListener("scroll", () => { if (defFor) hideDef(); }, { passive: true, capture: true });
window.addEventListener("resize", () => { if (defFor) hideDef(); });
function lessonLayer(m) {
  const o = OPP[m.opp], pages = LESSONS[m.opp], last = m.page >= pages.length - 1;
  return `<div class="lay learn" role="dialog" aria-modal="true" aria-labelledby="lh"><div class="lesson">
    <div class="l-top">${ic(o.icon, 44, 2)}<h2 id="lh">${o.name}</h2></div>
    ${track(pages.map(t => `<p>${gloss(t)}</p>`), m.page)}
    <div class="pg"><button class="btn ghost" data-a="lprev" ${m.page ? "" : "disabled"}>back</button><button class="btn dark" data-a="lnext" ${last ? "hidden" : ""}>next</button><button class="btn dark" data-a="ldone" ${last ? "" : "hidden"}>${m.unlocking ? "add to my board" : "back to the game"}</button><span class="pg-n">${pageOf(m.page, pages.length)}</span></div></div></div>`;
}
// the home screen's buttons: the games you can go back to first, then a new one
function homeButtons() {
  const { own, room } = savedGames(), at = g => `<b>Year ${Math.min((g.len || 240) / 12, Math.floor(g.t / 12) + 1)} of ${(g.len || 240) / 12}</b>, net worth <b>${compact(g === G ? netWorth() : g.hist[g.hist.length - 1].you)}</b>`;
  const back = (g, v, label, main) => `<button class="btn ${main ? "dark" : "ghost"}" ${g === G ? 'data-a="close"' : `data-a="swap" data-v="${v}"`}>${label}</button>`;
  return `${own || room ? `<p class="saved">${own ? "Your game is saved: " + at(own) + "." : ""}${own && room ? "<br>" : ""}${room ? "Game with friends, " + esc(room.room.code) + ": " + at(room) + "." : ""}</p>` : ""}
      <div class="btns">${own ? back(own, "own", "continue", true) : ""}${room ? back(room, "room", "rejoin friends", !own) : ""}<button class="btn ${own || room ? "ghost" : "dark"}" data-a="${own ? "new" : "play"}">${own ? ui.confirmNew ? "sure? this ends your game" : "new game" : "start the fund"}</button><button class="btn ghost" data-a="mp">play with friends</button></div>`;
}
function introLayer(m) {
  if (m.page < 0) return `<div class="lay full" role="dialog" aria-modal="true" aria-labelledby="logoH">${heroChart()}<div class="intro"><div class="inner">
      <p class="eyebrow">A 40-year fund on real market history</p>
      <h1 class="logo" id="logoH">The Long <span>Game</span></h1>
      <p class="lede">You run the fund. Your benchmark is Robo, who puts every dollar into the S&amp;P 500 and holds it. Finish the 40 years with more money than Robo.</p>
      ${homeButtons()}</div></div><a class="privlink" href="privacy.html">Privacy</a></div>`;
  const last = m.page === INTRO.length - 1;
  return `<div class="lay full" role="dialog" aria-modal="true" aria-label="How to play">${heroChart().replace('class="hero"', 'class="hero still"')}<div class="intro steps"><div class="inner">
      ${track(INTRO.map(([demo, text]) => `<div class="demo">${demo()}</div><p>${text}</p>`), m.page)}
      <div class="pg"><button class="btn dark" id="introBtn" data-focus data-a="${last ? "ready" : "inext"}">${last ? "start the clock" : "next"}</button><button class="btn ghost" id="introSkip" data-a="ready">skip this</button><span class="pg-n">${pageOf(m.page, INTRO.length)}</span></div>
      </div></div></div>`;
}
function eventLayer(e) {
  const tag = e.tag || (e.kind === "bill" ? "Life event" : e.kind === "gain" ? "Good news" : "Heads up");
  let mid = "";
  const can = G.cash >= e.amount;
  if (e.kind === "bill") mid = `<div class="due"><span class="amt">${m2(e.amount)}</span><span>${can ? "You have" : "You only have"} ${m2(G.cash)} in pocket cash</span></div>
      <div class="btns">${can ? `<button class="btn" data-a="evlater">pay it later</button><button class="btn" data-a="evpay" data-focus>pay it now</button>` : `<button class="btn" data-a="evpay" disabled>pay it now</button><button class="btn" data-a="evlater" data-focus>sell something first</button>`}</div>
      <p class="note">${can && e.title !== "Storm Damage" ? "Robo paid the same bill from its index fund. " : ""}If you wait, it comes out of your pocket cash when the month turns, and out of your investments if that runs short.</p>`;
  else if (e.kind === "gain") mid = `<div class="due"><span class="amt">${m2(e.amount)}</span><span>goes to your pocket cash</span></div><div class="btns"><button class="btn dark" data-a="evok">take it</button></div>`;
  else mid = `<div class="btns"><button class="btn dark" data-a="evok">okay</button></div>`;
  return `<div class="lay evl" role="dialog" aria-modal="true" aria-labelledby="evh"><div class="ev"><div class="tag">${tag}</div><h2 id="evh">${esc(e.title)}</h2><p>${esc(e.text)}</p>${mid}</div></div>`;
}
function infoLayer() {
  return `<div class="lay" role="dialog" aria-modal="true" aria-labelledby="infoH"><div class="ev info"><h2 id="infoH">About The Long Game</h2>
    <h3>What's real</h3>
    <p>Prices are real monthly history up to ${fmtDate(REAL_END)}: the S&amp;P 500, 37 commodities, home prices in 20 cities, 44 companies and 6 coins. The company and coin names are made up, and at the end you find out who the ones you owned really were, plus the biggest ones you missed. The wars, standoffs and trade fights are real too, in the months they happened. Their names are hidden until the end, so they don't give away the year.</p>
    <h3>What's estimated</h3>
    <p>After ${fmtDate(REAL_END)}, each game replays the real years in a new order, shifted to match <a href="https://am.jpmorgan.com/content/dam/jpm-am-aem/global/en/insights/ltcma-2026-us-matrix_usd.pdf" target="_blank" rel="noopener">J.P. Morgan's long-term forecasts</a>. Nobody publishes one for crypto, so coins get no growth added.</p>
    <h3>What's made up</h3>
    <p>The other news, private companies, funds and auctions. A story to watch never changes a real price. Some outlets are right more often than others, and which ones changes every game.${RULES >= 5 ? "" : " This game started before private companies, rents and bills reacted to prices. A new one has that."}</p>
    <p><a href="privacy.html">Privacy: what the game saves and shares</a></p>
    <div class="btns c" style="margin-top:20px"><button class="btn" data-a="new" ${G.room ? "hidden" : ""}>${ui.confirmNew ? "sure? this ends your game" : "start a new game"}</button><button class="btn dark" data-a="close" data-focus>back to the game</button></div></div></div>`;
}
// ---------- a page for one stock or commodity: its history against the index fund, the numbers, its news, and trading ----------
const RANGES = [[12, "1 year"], [60, "5 years"], [0, "All"]];
function assetView(m) {
  const i = I(), n = RANGES[m.rng == null ? 2 : m.rng][0], s = withDivs(m.id), a = Math.max(G.start, firstIdx(m.id), n ? i - n : 0), pts = [];
  for (let k = a; k <= i; k++) if (s[k] != null) pts.push([k, 100 * s[k] / s[a], 100 * S.SPX[k] / S.SPX[a]]);
  const top = Math.max(...pts.map(p => Math.max(p[1], p[2]))), step = [10, 20, 25, 50].flatMap(x => [x, x * 10, x * 100, x * 1000]).sort((p, q) => p - q).find(x => top / x <= 4.5) || top, hi = Math.ceil(top / step - 0.001) * step;
  return { a, i, pts, step, hi, x: k => (k - a) / Math.max(1, i - a) * 100, y: v => 100 - v / hi * 100 };
}
const usd0 = v => "$" + Math.round(v).toLocaleString("en-US");
function assetChart(m) {
  const z = assetView(m), nm = INSTR[m.id].name; if (z.pts.length < 3) return `<p class="end-sub">It only just started trading, so there's no history to show yet.</p>`;
  const line = j => z.pts.map((p, k) => (k ? "L" : "M") + z.x(p[0]).toFixed(2) + " " + z.y(p[j]).toFixed(2)).join(""), ticks = []; for (let v = 0; v <= z.hi + 1e-6; v += z.step) ticks.push(v);
  const yrs = [], span = (z.i - z.a) / 12, every = [1, 2, 5, 10].find(x => span / x <= 6) || 10; for (let k = z.a; k <= z.i; k++) if ((k - G.start) % 12 === 0 && (gameYear(k - G.start) - 1) % every === 0 && z.x(k) > 3 && z.x(k) < 97) yrs.push(k);
  const last = z.pts[z.pts.length - 1];
  return `<div class="ec-k"><span><i></i>${esc(nm)}<b id="asA"></b></span><span><i class="r"></i>Index fund<b id="asB"></b></span><time id="asW"></time></div>
    <div class="ec"><div class="ec-plot as-plot" tabindex="0" role="img" aria-label="$100 in ${esc(nm)} became ${usd0(last[1])}, and $100 in the index fund became ${usd0(last[2])}. Use the left and right arrow keys to read each month.">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="ec-g" d="${ticks.map(v => `M0 ${z.y(v).toFixed(2)}H100`).join("")}"/><path class="ec-r" d="${line(2)}"/><path class="ec-u" d="${line(1)}"/></svg>
      ${ticks.map(v => `<span class="ec-y" style="top:${z.y(v)}%">${usd0(v)}</span>`).join("")}${yrs.map(k => `<span class="ec-x" style="left:${z.x(k)}%">Yr ${gameYear(k - G.start)}</span>`).join("")}
      <div class="ec-cross" hidden></div><div class="ec-dot r" hidden></div><div class="ec-dot" hidden></div></div></div>`;
}
function assetProbe(f) {
  const p = document.querySelector("#layer .as-plot"), m = ui.modal; if (!p || !m || m.kind !== "asset") return;
  const z = assetView(m), n = z.pts.length - 1, k = f == null ? n : Math.max(0, Math.min(n, Math.round(f * n))), q = z.pts[k];
  p.dataset.t = k; $("asA").textContent = usd0(q[1]); $("asB").textContent = usd0(q[2]);
  $("asW").textContent = f == null ? "from $100" : gmDate(q[0]);
  const [cross, dr, du] = p.querySelectorAll(".ec-cross, .ec-dot");
  for (const [el, v] of [[cross, null], [dr, q[2]], [du, q[1]]]) { el.hidden = f == null; el.style.left = z.x(q[0]) + "%"; if (v != null) el.style.top = z.y(v) + "%"; }
}
document.addEventListener("pointermove", e => { const p = e.target.closest && e.target.closest("#layer .as-plot"); if (p) { const r = p.getBoundingClientRect(); assetProbe((e.clientX - r.left) / r.width); } else if (document.querySelector("#layer .as-plot .ec-cross:not([hidden])")) assetProbe(); });
document.addEventListener("keydown", e => { const p = e.target.closest && e.target.closest("#layer .as-plot"), d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (p && d) { e.preventDefault(); assetProbe((+p.dataset.t + d) / Math.max(1, assetView(ui.modal).pts.length - 1)); } });
function assetTable(m) {
  const z = assetView(m), id = m.id, stock = INSTR[id].group === "stocks", s = withDivs(id), yrs = (z.i - z.a) / 12; if (z.pts.length < 3) return "";
  const drop = s => { let pk = 0, d = 0; for (let k = z.a; k <= z.i; k++) { pk = Math.max(pk, s[k]); d = Math.min(d, s[k] / pk - 1); } return d; };
  const worst = s => { let w = 0; for (let k = z.a + 1; k <= z.i; k++) w = Math.min(w, s[k] / s[k - 1] - 1); return w; }, last = z.pts[z.pts.length - 1], ann = v => pct(Math.pow(v / 100, 1 / yrs) - 1);
  const rows = [["$100 became", usd0(last[1]), usd0(last[2]), last[1] - last[2]]];
  if (yrs >= 1) rows.push(["Growth a year", ann(last[1]), ann(last[2]), last[1] - last[2]]);
  rows.push(["Worst drop", pct(drop(s), 0), pct(drop(S.SPX), 0), drop(s) - drop(S.SPX)], ["Worst month", pct(worst(s), 0), pct(worst(S.SPX), 0), worst(s) - worst(S.SPX)]);
  if (stock && RULES >= 4) { const i = z.i, iy = (S.SPX[i] / S.SPX[i - 12]) / (S.SPXPX[i] / S.SPXPX[i - 12]) - 1; rows.push(["Dividends a year", (yieldOf(id) * 100).toFixed(1) + "%", (iy * 100).toFixed(1) + "%", 0]); }
  return `<table class="as-t"><tr><th>${RANGES[m.rng == null ? 2 : m.rng][0] ? "Past " + RANGES[m.rng][1] : z.a === G.start ? "Since the game began" : "Since it began trading"}</th><th>${esc(INSTR[id].name.length > 16 ? "This one" : INSTR[id].name)}</th><th>Index fund</th></tr>${rows.map(([l, a, b, d]) => `<tr><td>${l}</td><td class="${dirCls(d)}">${a}</td><td>${b}</td></tr>`).join("")}</table>
    <p class="note" style="margin-top:10px">${stock ? RULES >= 4 ? "Both count dividends as if they bought more shares." : "The index fund counts dividends." : "Commodities pay nothing while you hold them. The index fund counts dividends."} What happened before doesn't tell you what happens next.</p>`;
}
const betTerm = () => BET_TERMS[Math.min(ui.qty.BETT == null ? 1 : ui.qty.BETT, 2)];
function betPanel(id) {
  const nm = INSTR[id].name, term = betTerm(), amt = sizeOf("BETA", G.cash, 100), back = (dir, mv) => money(Math.max(0, amt * (1 - BET_FEE * term) * (1 + BET_X * dir * mv))), p = px(id), ok = amt >= 100 && G.cash >= amt;
  const mine = G.bets.map((b, k) => [b, k]).filter(([b]) => b.id === id);
  return `<h3 class="end-h" id="asBet">Bet on the price</h3><p class="end-sub">It moves ${BET_X} times as fast as the price, and you can't lose more than you bet. The fee is 1% for each month, taken when you bet.</p>
    ${mine.map(([b, k]) => `<div class="ln"><span>${money(b.cost)} that it ${b.dir > 0 ? "rises" : "falls"}, ${yrMo(b.end - G.t)} left: now worth ${money(betValue(b))}</span><button class="btn" data-a="betout" data-k="${k}">cash out</button></div>`).join("")}
    <div class="qty" role="group" aria-label="How long" ${mine.length ? 'style="margin-top:12px"' : ""}>${BET_TERMS.map((n, k) => `<button data-a="qty" data-key="BETT" data-k="${k}" aria-pressed="${n === term}">${n} months</button>`).join("")}</div>
    ${sizeRow("BETA", "How much of your pocket cash to bet")}
    <table class="as-t" style="margin:4px 0 12px"><tr><th>In ${term} months</th><th>Bet on a rise</th><th>Bet on a fall</th></tr>${[["Price up 10%", 0.1], ["No change", 0], ["Price down 10%", -0.1]].map(([l, mv]) => `<tr><td>${l}</td><td>${back(1, mv)}</td><td>${back(-1, mv)}</td></tr>`).join("")}<tr><td>Wiped out at</td><td>$${price(p * (1 - 1 / BET_X))}</td><td>$${price(p * (1 + 1 / BET_X))}</td></tr></table>
    <div class="btns">${amtBtn("Bet it falls", amt, `data-a="bet" data-id="${id}" data-dir="-1" ${ok ? "" : "disabled"}`)}${amtBtn("Bet it rises", amt, `data-a="bet" data-id="${id}" data-dir="1" ${ok ? "" : "disabled"}`)}</div>${ok ? "" : `<p class="note" style="margin-top:8px">You have ${money(G.cash)} of pocket cash.</p>`}`;
}
// the prices that push on this one, and the ones it pushes on, with their real moves
function pushList(id) {
  const mv = x => { const c = chgOver(x, 6); return c == null ? "" : `<span class="${c >= 0 ? "up" : "dn"}">${c >= 0 ? "▲" : "▼"} ${Math.abs(c * 100).toFixed(0)}%</span>`; }, ok = x => S[x][I()] > 0 && !INSTR[x]?.out;
  const rows = LINKS.filter(L => (L[0] === id || L[1] === id) && ok(L[0]) && ok(L[1])).map(L => { const o = L[0] === id ? L[1] : L[0]; return `<div class="ln"><span>${INSTR[o] && hasPage(o) ? `<button class="lk" data-a="asset" data-id="${o}">${esc(linkName(o))}</button>` : esc(linkName(o))} <small>${L[2] < 0 ? "Usually goes the other way. " : ""}${esc(L[3])}</small></span>${mv(o)}</div>`; });
  if (RULES >= 5) for (const k in DRIVERS) if (DRIVERS[k][0] === id) rows.push(`<div class="ln"><span>${k} <small>Private companies. ${esc(DRIVERS[k][2])}.</small></span><span class="${DRIVERS[k][1] > 0 ? "up" : "dn"}">${DRIVERS[k][1] > 0 ? "do better when it rises" : "do worse when it rises"}</span></div>`);
  if (RULES >= 5 && (id === "LUMBER" || id === "COPPER")) rows.push(`<div class="ln"><span>Renovating a rental</span><span class="dn">costs more when it rises</span></div>`);
  return rows.length ? `<h3 class="end-h">What it moves with</h3><p class="end-sub">Often, but not always. The numbers are the last 6 months.</p>${rows.join("")}` : "";
}
function assetBody(m) {
  const id = m.id, ins = INSTR[id], stock = ins.group === "stocks", u = units(id), p = px(id), p1 = px(id, I() - 1), pos = G.pos[id], lead = storyFor(id), heads = ((G.heads || {})[id] || []).filter(n => !(lead && n.t === lead.t0 && n.h === lead.h));
  const trade = p == null ? "" : `<div>${sizeRow(id, "How much " + ins.name + " to trade")}</div>${tradeBtns(id)}`;   // a phone keeps these at the bottom of the screen
  const where = { metals: "Metals", crops: "Crops", livestock: "Livestock and fish", energy: "Energy" }[ins.group];
  return `<button class="ax" data-a="close" aria-label="Close">×</button><div class="tag">${esc(stock ? ins.sector || "Company" : where)}</div><h2 id="asH" tabindex="-1">${esc(ins.name)}</h2>
    ${p == null ? `<p class="end-sub">It has stopped trading.</p>` : `<div class="px">$${price(p)}${stock ? " a share" : ""} ${p1 ? chip(p / p1 - 1) : ""}<span class="pl">this month</span></div>`}${stock ? aboutCompany(id) : ""}${p == null ? "" : storyStrip(id)}
    <div class="qty rng" role="group" aria-label="How far back">${RANGES.map(([, l], k) => `<button data-a="arng" data-k="${k}" aria-pressed="${k === (m.rng == null ? 2 : m.rng)}">${l}</button>`).join("")}</div>
    ${assetChart(m)}${assetTable(m)}
    ${p == null ? "" : `${u || !phone() ? `<h3 class="end-h">${u ? "What you own" : "Buy some"}</h3>` : ""}
    ${u ? `<div class="ln"><span>${stock ? fmtUnits(u) + " shares" : "Worth"}</span><span>${money(posValue(id))}</span></div><div class="ln"><span>Your profit${pos.divs ? ", with " + money(pos.divs) + " of dividends" : ""}</span><span class="${dirCls(profitOf(id))}">${money(profitOf(id))}</span></div>` : ""}
    ${phone() ? "" : `<div style="margin-top:12px"></div>` + trade}
    ${canBet(id) ? betPanel(id) : ""}`}
    ${p == null ? "" : pushList(id)}
    <h3 class="end-h">In the news</h3>${heads.length ? `<ul class="as-n">${heads.map(n => `<li><time>Year ${gameYear(n.t)}</time><span>${esc(n.h)}</span></li>`).join("")}</ul>` : `<p class="end-sub">No headlines about it yet.</p>`}
    <div class="btns c" style="margin-top:22px"><button class="btn" data-a="close">back to the board</button></div>${phone() && trade ? `<div class="as-bar">${trade}</div>` : ""}`;
}
const assetLayer = m => `<div class="lay evl" role="dialog" aria-modal="true" aria-labelledby="asH"><div class="ev asset">${assetBody(m)}</div></div>`;
// who the made-up companies really are, matched on their price histories and industries: only the ending tells
const REAL_NAMES = {
  S_BDIG: "Caterpillar", S_BNDG: "Johnson & Johnson", S_BOXD: "Amazon", S_BRGR: "McDonald's", S_CHPF: "Intel", S_CLDK: "Salesforce", S_COUCH: "Netflix", S_CSTL: "Disney", S_CURE: "Eli Lilly",
  S_DTVT: "Oracle", S_FNDT: "Google", S_FRND: "Facebook (Meta)", S_FZPP: "Coca-Cola", S_GCRD: "American Express", S_GFXC: "Nvidia", S_GGRS: "General Electric", S_GUSH: "ExxonMobil", S_GZMO: "Best Buy",
  S_HMMR: "Home Depot", S_HRBR: "Travelers", S_LIFT: "United Technologies (now RTX)", S_MAIN: "Bank of America", S_MEGA: "Walmart", S_MFRM: "IBM", S_NRTR: "Cisco", S_OFCD: "Microsoft", S_PGAD: "Apple",
  S_PILL: "Merck", S_PIXL: "Adobe", S_PUMP: "Chevron", S_RMDY: "Pfizer", S_SGNL: "Verizon", S_SHLD: "UnitedHealth", S_SHLE: "Range Resources", S_SKYJ: "Boeing", S_SNAK: "PepsiCo", S_SNKR: "Nike",
  S_SUDS: "Procter & Gamble", S_TAPE: "3M", S_TRBO: "AMD", S_VLTB: "JPMorgan Chase", S_VOLT: "Tesla", S_WEBP: "Yahoo", S_WSTP: "Goldman Sachs",
};
const realName = id => REAL_NAMES[id] || (COINS[id] ? D.meta[id].name : "");
const KEY_NAMES = { CD: "Certificates of deposit", RE: "Rental houses", OPT: "Options", MARGIN: "Margin loan", PVT: "Pre-IPO companies", BET: "Commodity bets", INS: "Market insurance", TEAM: "Sports teams (no longer in the game)" };
const keyName = k => INSTR[k] ? INSTR[k].name : KEY_NAMES[k] || (k.startsWith("FUND_") ? FUNDS[k.slice(5)].label + " funds" : k.startsWith("H_") ? hfName(k.slice(2)) : firmName(k.slice(2)));
const signed = v => (v >= 0 ? "+" : "") + money(v);

// the whole game on a log scale, where equal steps up are equal percentage gains, so the early crashes still show
const RECESSION_NAMES = ["Dot-com", "2008", "Covid"];
function endScale() {
  const h = G.hist, n = h[h.length - 1].t, v = h.flatMap(x => [x.you, x.robo]).concat(...rivals().map(r => r.h.slice(0, r.to + 1))).filter(x => x > 500);
  const lo = Math.log10(Math.min(...v) * 0.8), hi = Math.log10(Math.max(...v) * 2);
  return { n, lo, hi, x: t => t / n * 100, y: a => 100 - (Math.log10(Math.max(a, 10 ** lo)) - lo) / (hi - lo) * 100 };
}
function endChart() {
  const h = G.hist, last = h[h.length - 1], z = endScale(), line = k => h.map((p, j) => (j ? "L" : "M") + z.x(p.t).toFixed(2) + " " + z.y(p[k]).toFixed(2)).join("");
  const ticks = []; for (let e = Math.ceil(z.lo); e <= z.hi; e += z.hi - z.lo > 6 ? 2 : 1) ticks.push(e);
  const years = []; for (let y = 2000; y <= 2050; y += 10) { const t = idxOf(y + "-01") - G.start; if (t > z.n * 0.03 && t < z.n * 0.97) years.push([y, t]); }
  const bands = RECESSIONS.map(([a, b], j) => [idxOf(a) - G.start, idxOf(b) - G.start, RECESSION_NAMES[j]]).filter(([a]) => a >= 0), est = REAL_END - G.start;
  const five = h.filter(p => p.t % 60 === 0 && p.t > 0 || p === last), others = rivals(), bot = G.room ? "S&amp;P 500" : "Robo";
  const path = r => { let s = ""; for (let t = r.from; t <= r.to; t++) if (r.h[t] != null) s += (s ? "L" : "M") + z.x(t).toFixed(2) + " " + z.y(r.h[t]).toFixed(2); return s; };
  return `<div class="ec-k"><span><i></i>You<b id="ecYou"></b></span><span><i class="r"></i>${bot}<b id="ecRobo"></b></span>${others.map(r => `<span><i class="${hue(r.k)}"></i>${esc(r.name)}<b data-r="${r.k}"></b></span>`).join("")}<time id="ecWhen"></time></div>
    <div class="ec"><div class="ec-plot" tabindex="0" role="img" aria-label="Net worth over ${gameLen() / 12} years. You finished with ${money(last.you)}${others.map(r => `, ${esc(r.name)} with ${money(r.h[r.to])}`).join("")} and ${bot} with ${money(last.robo)}. Use the left and right arrow keys to read each year.">
      ${est < z.n ? `<div class="ec-est" style="left:${z.x(est)}%;right:0"><span>Estimated</span></div>` : ""}
      ${bands.map(([a, b, name], j) => `<div class="ec-band${j % 2 ? " low" : ""}" style="left:${z.x(a)}%;width:${Math.max(0.6, z.x(b - a))}%"><span>${name}</span></div>`).join("")}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="ec-g" d="${ticks.map(e => `M0 ${z.y(10 ** e).toFixed(2)}H100`).join("")}M0 100H100"/><path class="ec-r" d="${line("robo")}"/>${others.map(r => `<path class="ec-p ${hue(r.k)}" d="${path(r)}"/>`).join("")}<path class="ec-u" d="${line("you")}"/></svg>
      ${ticks.map(e => `<span class="ec-y" style="top:${z.y(10 ** e)}%">${10 ** e >= 1e9 ? "$" + 10 ** (e - 9) + "B" : 10 ** e >= 1e6 ? "$" + 10 ** (e - 6) + "M" : "$" + 10 ** (e - 3) + "k"}</span>`).join("")}
      ${years.map(([y, t]) => `<span class="ec-x" style="left:${z.x(t)}%">${y}</span>`).join("")}
      <div class="ec-cross" hidden></div><div class="ec-dot r" hidden></div><div class="ec-dot" hidden></div></div></div>
    <p class="note" style="margin:0">Each line is 10 times the one below it. Shaded strips are recessions.</p>
    <details><summary>See the numbers every 5 years</summary><div class="ec-w"><table class="ec-t"><tr><th>Date</th><th>You</th><th>${bot}</th>${others.map(r => `<th>${esc(r.name)}</th>`).join("")}</tr>${five.map(p => `<tr><td>${fmtDate(G.start + p.t)}</td><td>${money(p.you)}</td><td>${money(p.robo)}</td>${others.map(r => { const v = rivalAt(r, p.t); return `<td>${v == null ? "–" : money(v)}</td>`; }).join("")}</tr>`).join("")}</table></div></details>`;
}
// read one month off the chart into the legend above it; no month means the final one
function endProbe(t) {
  const p = document.querySelector("#layer .ec-plot:not(.as-plot)"); if (!p) return;
  const k = t == null ? G.hist.length - 1 : Math.max(0, Math.min(G.hist.length - 1, Math.round(t))), h = G.hist[k], z = endScale(), i = G.start + h.t;
  p.dataset.t = k; $("ecYou").textContent = money(h.you); $("ecRobo").textContent = money(h.robo);
  for (const r of rivals()) { const b = document.querySelector(`#layer .ec-k [data-r="${r.k}"]`), v = rivalAt(r, t == null ? r.to : h.t); if (b) b.textContent = v == null ? "–" : money(v); }
  $("ecWhen").textContent = fmtDate(i) + " · year " + gameYear(h.t) + (isEstimate(i) ? ", estimated" : "");
  const [cross, dr, du] = p.querySelectorAll(".ec-cross, .ec-dot");
  for (const [el, v] of [[cross, null], [dr, h.robo], [du, h.you]]) { el.hidden = t == null; el.style.left = z.x(h.t) + "%"; if (v != null) el.style.top = z.y(v) + "%"; }
}
document.addEventListener("pointermove", e => { const p = e.target.closest && e.target.closest("#layer .ec-plot:not(.as-plot)"); if (p) { const r = p.getBoundingClientRect(); endProbe((e.clientX - r.left) / r.width * (G.hist.length - 1)); } else if (document.querySelector("#layer .ec-plot:not(.as-plot) .ec-cross:not([hidden])")) endProbe(); });
document.addEventListener("keydown", e => { const p = e.target.closest && e.target.closest("#layer .ec-plot:not(.as-plot)"), d = { ArrowLeft: -12, ArrowRight: 12 }[e.key]; if (p && d) { e.preventDefault(); endProbe(+p.dataset.t + d); } });

// what beat the index and what didn't: the three biggest each way, and the rest as one line so it adds up to the gap
function endDecisions() {
  if (!G.vs) return `<h3 class="end-h">Your best and worst decisions</h3><p class="end-sub">This game started before the game kept track of these. They'll show up at the end of your next one.</p>`;
  const h = G.hist[G.hist.length - 1], gap = h.you - h.robo;
  const rows = Object.keys(G.vs).map(k => ({ name: keyName(k), edge: edgeOf(k), sub: (realName(k) ? "really " + realName(k) + ", " : "") + "first " + (k === "MARGIN" ? "borrowed" : "bought") + " " + fmtDate(G.start + G.vs[k].t0) }));
  const cash = gap - sumOf(rows, r => r.edge);
  rows.push({ name: "Pocket cash", edge: cash, sub: cash < 0 ? "money that sat uninvested while Robo's was growing" : "money you kept out of the market" });
  const small = 0.005 * Math.max(h.you, h.robo), best = rows.filter(r => r.edge >= small).sort((a, b) => b.edge - a.edge).slice(0, 3), worst = rows.filter(r => r.edge <= -small).sort((a, b) => a.edge - b.edge).slice(0, 3);
  const top = Math.max(1, ...best.concat(worst).map(r => Math.abs(r.edge))), rest = gap - sumOf(best.concat(worst), r => r.edge);
  const row = r => `<div class="dec"><div><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></div><div class="bar-t"><i class="${r.edge < 0 ? "dn" : ""}" style="width:${Math.abs(r.edge) / top * 100}%"></i></div><span>${signed(r.edge)}</span></div>`;
  return `<h3 class="end-h">Your best and worst decisions</h3><p class="end-sub">Compared with putting the same money in the index fund at the same time.</p>
    ${best.length ? `<div class="dec-h">Beat the index</div>${best.map(row).join("")}` : ""}${worst.length ? `<div class="dec-h">Lost to the index</div>${worst.map(row).join("")}` : ""}
    ${Math.abs(rest) >= 1 ? `<div class="dec rest"><div>Everything else</div><div class="bar-t"></div><span>${signed(rest)}</span></div>` : ""}<div class="dec sum"><div>You compared with Robo</div><div class="bar-t"></div><span>${signed(gap)}</span></div>`;
}
// the real companies and coins behind the made-up names, with their real growth from when this player could first buy them
function endTruth() {
  const a = Object.keys(OUTLETS).map(k => [k, ...((G.src || {})[k] || [0, 0])]).filter(x => x[2] >= 5).sort((x, y) => y[1] / y[2] - x[1] / x[2]); if (!a.length) return "";
  const n = (G.flags.checked || 0);
  return `<h3 class="end-h">Who told the truth</h3><p class="end-sub">How often each outlet's stories to watch came true. You checked ${n} of them.</p>${a.map(([k, r, t]) => `<div class="ln"><span>${esc(OUTLETS[k])}</span><span>right ${r} of ${t} (${Math.round(r / t * 100)}%)</span></div>`).join("")}`;
}
function endNames() {
  const look = id => {
    const o = COINS[id] ? "crypto" : "stocks", f = Math.max(firstIdx(id), G.start + (G.unlocked[o] != null ? G.unlocked[o] : OPP[o].at)), l = Math.min(REAL_LAST[id], I());
    return { id, f, l, x: l - f >= 12 ? withDivs(id)[l] / withDivs(id)[f] : null };
  };
  const all = Object.keys(INSTR).filter(id => realName(id) && !INSTR[id].out).map(look), had = id => G.vs ? !!G.vs[id] : G.real[id] != null || !!G.pos[id];
  const mine = all.filter(a => had(a.id)).sort((a, b) => G.vs ? Math.abs(edgeOf(b.id)) - Math.abs(edgeOf(a.id)) : (b.x || 0) - (a.x || 0)), missed = all.filter(a => !had(a.id) && a.x > 1).sort((a, b) => b.x - a.x).slice(0, 3);
  const row = a => `<div class="nm"><span><b>${esc(INSTR[a.id].name)}</b> was <b>${esc(realName(a.id))}</b></span>${a.x == null ? "" : `<span>$1 became $${a.x >= 100 ? Math.round(a.x).toLocaleString("en-US") : a.x.toFixed(2)}<small>${fmtDate(a.f)} to ${fmtDate(a.l)}</small></span>`}</div>`;
  return (mine.length ? `<h3 class="end-h">What you really owned</h3><p class="end-sub">Their real growth${RULES >= 4 ? ", dividends included," : ""} from when you could first buy them.</p>${mine.slice(0, 6).map(row).join("")}${mine.length > 6 ? `<details><summary>Show ${mine.length - 6} more</summary>${mine.slice(6).map(row).join("")}</details>` : ""}` : "")
    + (missed.length ? `<h3 class="end-h">The big ones you never bought</h3>${missed.map(row).join("")}` : "");
}
// a room's final standings, or your best finished games
function endBoard() {
  if (G.room) return `<h3 class="end-h">Game ${esc(G.room.code)}</h3>` + standings().map((r, k) => `<div class="ln"><span>${k + 1}. ${esc(r.name)}${r.you ? " (you)" : ""}${r.done ? "" : ` · still playing, year ${gameYear(r.month)}`}</span><span>${money(r.nw)}</span></div>`).join("");
  const b = (G.board || []).slice(0, 5);
  return b.length ? `<h3 class="end-h">Your best finished games</h3>` + b.map((b, k) => `<div class="ln"><span>${k + 1}. ${b.from.slice(0, 4)} to ${b.to.slice(0, 4)}</span><span>${money(b.you)} vs ${money(b.robo)}</span></div>`).join("") : "";
}
function endLayer() {
  const still = savedGames();
  const h = G.hist[G.hist.length - 1], won = h.you >= h.robo;
  let peak = 0, dd = 0, low = 0; for (const x of G.hist) { peak = Math.max(peak, x.you); if (peak > 0 && x.you / peak - 1 < dd) { dd = x.you / peak - 1; low = x.t; } }
  return `<div class="lay" role="dialog" aria-modal="true" aria-labelledby="endH"><div class="ev endev"><div class="tag">Your ${gameLen() / 12} years: ${fmtDate(G.start)} to ${fmtDate(I())}</div>
    <h2 id="endH" tabindex="-1">${won ? "You Beat Robo" : "Robo Wins This Time"}</h2>
    <p>You finished with ${money(h.you)}, ${money(Math.abs(h.you - h.robo))} ${won ? "more" : "less"} than Robo. ${won ? "Few people beat an index fund for this long." : "Most professional fund managers lose to an index fund too."}</p>
    <div id="endChart">${endChart()}</div>
    <div class="endgrid" style="margin-top:18px"><div><label>You put in</label><b>${money(G.contributed)}</b></div><div><label>In ${fmtDate(G.start).slice(4)} dollars</label><b>${money(h.real)}</b></div><div><label>Worst drop${dd < 0 ? ", " + fmtDate(G.start + low) : ""}</label><b>${dd < 0 ? pct(dd, 0) : "none"}</b></div><div><label>Goals</label><b>${Object.keys(G.ach).length} / ${ACH.length}</b></div></div>
    ${endDecisions()}
    ${endNames()}
    ${endWorld()}
    ${endTruth()}
    ${I() > REAL_END ? `<p class="note">Real prices ran from ${fmtDate(G.start)} to ${fmtDate(REAL_END)}${RULES < 3 ? ", and some companies' ended sooner" : INSTR.S_WEBP.out ? "" : `, except Yahoo's, which ended in ${fmtDate(REAL_LAST.S_WEBP)}`}. The last ${compactYears(I() - REAL_END)} were estimates.</p>` : ""}
    ${adBox()}
    <div id="endBoard">${endBoard()}</div>
    <div class="btns">${G.room && still.own ? "" : `<button class="btn dark" data-a="again">play again</button>`}${G.room ? still.own ? `<button class="btn dark" data-a="swap" data-v="own">back to your own game</button>` : "" : still.room ? `<button class="btn dark" data-a="swap" data-v="room">rejoin friends</button>` : ""}</div></div></div>`;
}
// a closing layer is copied out and animated away (it fades) while the game re-renders underneath
function leave(old) {
  if (reduceMotion()) return;
  const c = old.cloneNode(true);
  c.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"));
  c.querySelectorAll("[data-a]").forEach(n => n.removeAttribute("data-a"));
  c.removeAttribute("role"); c.setAttribute("aria-hidden", "true"); c.inert = true; c.classList.add("out");
  $("leaving").appendChild(c);
  setTimeout(() => c.remove(), 700);
}
function renderLayer() {
  const m = ui.modal;
  let html = "", key = "";
  if (m && m.kind === "intro") { html = introLayer(m); key = "intro" + (m.page < 0 ? "title" + !!ui.confirmNew + Object.values(savedGames()).map(g => g && g.seed + "/" + g.t) : "steps"); }
  else if (m && m.kind === "multi") { html = multiLayer(m); key = "multi" + m.step + (m.err || "") + (ui.confirmRoom || "") + MP.busy + (m.step === "lobby" ? JSON.stringify(MP.players.map(p => p.id)) : ""); }
  else if (G.over) { html = endLayer(); key = "end" + (G.room ? MP.sig : ""); }
  else if (m && m.kind === "lesson") { html = lessonLayer(m); key = "lesson" + m.opp; }
  else if (m && m.kind === "asset") { html = assetLayer(m); key = "asset" + m.id; }
  else if (m && m.kind === "world") { html = worldLayer(); key = "world"; }
  else if (m && m.kind === "info") { html = infoLayer(); key = "info" + !!ui.confirmNew; }
  else if (m && m.kind === "break") { html = breakLayer(); key = "break" + G.t; }
  else if (G.events.length) { html = eventLayer(G.events[0]); key = "ev" + (G.events[0].t != null ? G.events[0].t : G.t) + G.events.length; }
  const el = $("layer");
  // other players' scores keep coming in after a room's game ends: only the standings and the chart change, so the page stays where you're reading
  if (key !== ui.layerKey && key.startsWith("end") && (ui.layerKey || "").startsWith("end") && $("endBoard")) {
    $("endBoard").innerHTML = endBoard(); ui.layerKey = key;
    const d = $("endChart").querySelector("details"), open = d && d.open; patch($("endChart"), endChart()); if (open) $("endChart").querySelector("details").open = true; endProbe();
  }
  else if (key !== ui.layerKey) {
    const old = el.firstElementChild;
    if (old && !html) leave(old);
    el.innerHTML = html; ui.layerKey = key; if (html) { const nm = el.querySelector("#mpName"), b = nm && !nm.value ? nm : el.querySelector("[data-focus]") || el.querySelector("#endH, #asH, button.btn:not([disabled]):not([hidden])"); if (b) b.focus({ preventScroll: true }); endProbe(); assetProbe(); fillAdBox(); if (m && m.at === "bet" && $("asBet")) { $("asBet").scrollIntoView({ block: "start" }); m.at = null; } } }
  else if (key.startsWith("asset")) {   // redraw the page where you're reading, and keep the keyboard on the same button
    const box = el.querySelector(".asset"), act = document.activeElement, fk = box.contains(act) && act.dataset.a ? fkey(act) : null, plot = box.contains(act) && act.classList.contains("as-plot");
    patch(box, assetBody(m)); assetProbe();
    const b = plot ? box.querySelector(".as-plot") : fk && [...box.querySelectorAll("[data-a]")].find(x => fkey(x) === fk); if (b) b.focus({ preventScroll: true });
  }
  else if (key.startsWith("ev") && html) patch(el, html);
  else if (m && pagesOf(m)) syncCarousel(el, m);
}
