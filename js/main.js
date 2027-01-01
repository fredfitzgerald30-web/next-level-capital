// Clicks, keys, the clock, and starting up.
"use strict";

// =====================================================================
// render + input
// =====================================================================
function paused() { return synced() ? !G.started || G.over || !roomLive() || MP.room.paused_at != null : !G.started || G.over || !!ui.modal || G.events.length > 0 || ADS.showing || !!ui.paused; }
// the pause button: your own game stops for you alone, and the host of a game with friends stops it for everyone
const canPause = () => G.started && !G.over && (!G.room || !!G.room.hostKey && roomLive());
function pauseBtn() {
  if (!canPause()) return "";
  const off = G.room ? MP.room.paused_at != null : !!ui.paused;
  const busy = !G.room && (!!ui.modal || G.events.length > 0);   // a window already stopped the clock, and closing it starts it again
  return `<button class="pausebtn" data-a="pause" ${busy ? "disabled" : ""} aria-label="${off ? "Start the clock" : "Pause the clock"}" title="${off ? "Start the clock" : "Pause the clock"}${G.room ? " for everyone" : ""} (P)"><svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="${off ? "M4 2.5v11l9-5.5z" : "M4 2.5h3v11H4zM9 2.5h3v11H9z"}"/></svg></button>`;
}
function togglePause() { if (!canPause()) return; if (G.room) return mpPause(); ui.paused = !ui.paused; render(); }
function fkey(el) { return Object.entries(el.dataset).sort().map(e => e.join("=")).join(";"); }
function render() {
  syncMode();
  const act = document.activeElement, k = act && act.dataset && act.dataset.a && !$("layer").contains(act) ? fkey(act) : null;
  const yrs = gameLen() / 12; if ($("ruler").children.length !== yrs) $("ruler").innerHTML = rulerTicks(yrs);
  $("dateTxt").textContent = MONTH_NAMES[monthOf(I())];
  const newMonth = ui.tickI != null && ui.tickI !== I(); ui.tickI = I();
  const hold = holdSpot(); ui.clicked = null;
  renderSide(); renderWire(); renderWorld(); renderStories(); renderCards(); hold(); animateTicks(newMonth); renderBars(); renderLayer();
  paintClock(); patch($("pauseBox"), pauseBtn());
  if (k && !(act.isConnected && document.activeElement === act)) { const el = [...document.querySelectorAll("[data-a]")].find(e => fkey(e) === k) || act.dataset.a === "more" && document.querySelector(`.more[data-card="${act.dataset.card}"]`); if (el && !$("layer").innerHTML) el.focus({ preventScroll: true }); }
}
function closeLesson() {
  const m = ui.modal; ui.modal = null;
  if (m && m.unlocking) {
    unlockOpp(m.opp); if (phone()) return goLine(m.opp, ""); render();
    const c = $("card-" + m.opp);
    if (c) { c.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "center" }); c.classList.add("enter"); }
    return;
  }
  render();
}
// a clean board for another game
function freshBoard() { Object.assign(ui, { qty: {}, more: {}, confirmNew: false, confirmRoom: null, paused: false, tab: "now", sub: {}, spot: {}, kept: {}, why: false, remain: MONTH_MS, modal: null, layerKey: null, lastPx: {}, lastAmt: {} }); }
function newRun() { freshBoard(); newGame(); G.started = true; save(); render(); window.scrollTo(0, 0); }
// go to the other saved game: your own, or the one with friends
function openSaved(key) {
  const current = G.room ? ROOM_KEY : SAVE_KEY;
  save(); freshBoard();
  if (load(key)) save();   // now it's the last one played, so a reload opens it again
  else { load(current); ui.modal = { kind: "intro", page: -1 }; toast("That game couldn't be opened."); }
  render(); window.scrollTo(0, 0); if (G.room) mpPoll();
}
const MONEY_ACTS = new Set(["aucbid", "deal", "ldeal", "fcommit", "hfbuy", "fmbuy", "fmsell", "buy", "sell", "cd", "cdbreak", "prop", "propsell", "borrow", "repay", "opt", "bet", "betout", "ins", "insout", "refi", "payoff", "payextra", "reno", "billpay", "evpay", "evok"]);
// a quick second tap in the same spot doesn't spend or sell anything if a different button has moved under it
let lastTap = { at: -1e4 };
const NEXT_UP = new Set(["cdbreak", "betout", "insout", "propsell"]);   // the next one in the list takes the button of the one you just closed
function strayTap(e, a, key) {
  const was = lastTap, now = performance.now(), near = e.detail > 0 && Math.hypot(e.clientX - was.x, e.clientY - was.y) < 24;
  if (MONEY_ACTS.has(a) && now - was.at < 600 && near && (key !== was.key || NEXT_UP.has(a))) return true;
  lastTap = { at: now, key, x: e.clientX, y: e.clientY };
  return false;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-a]"); if (!b || b.disabled) return;
  const a = b.dataset.a, id = b.dataset.id, m = ui.modal, cash0 = G.cash, bKey = fkey(b);
  if (strayTap(e, a, bKey)) return;
  ui.clicked = b;
  if (synced() && !roomLive() && ["deal", "ldeal", "fcommit", "fmbuy", "prop", "aucbid"].includes(a)) return toast("Reaching the game server. Try again in a moment.");
  if (roomLive() && roomAct(a, b)) return;
  switch (a) {
    case "buy": case "sell": {
      if (a === "sell") sellUnits(id, sellSize(id).u); else isStock(id) ? buyShares(id, buySize(id).n) : buy(id, buySize(id).dollars);
      break;
    }
    case "qty": ui.qty[b.dataset.key] = +b.dataset.k; break;
    case "world": ui.modal = { kind: "world" }; break;
    case "why": ui.why = !ui.why; break;
    case "more": if (b.dataset.v) {
        foldList(b.dataset.card, b.dataset.v);
        if (b.dataset.v === "all") ui.clicked = document.querySelector(`#card-${b.dataset.card} .minis`);   // the list opens downward: its top stays put, not the button under it
      } else ui.more[b.dataset.card] = !ui.more[b.dataset.card]; break;
    case "panel": ui.panel = b.dataset.d; break;
    case "cd": openCD(+b.dataset.term, sizeOf("CD", G.cash, 100)); break;
    case "cdbreak": breakCD(+b.dataset.k); break;
    case "prop": buyProp(id, b.dataset.mode === "m"); break;
    case "propsell": { const p = G.props[+b.dataset.k]; sellProp(+b.dataset.k); if (p && !G.props.includes(p)) roomGive("home:" + p.city, 1); break; }
    case "borrow": borrow(sizeOf("MARGIN", marginRoom())); break;
    case "repay": repay(repaySize()); break;
    case "opt": buyOption(b.dataset.type, +b.dataset.k, CONTRACTS[picked("OPT" + b.dataset.n, CONTRACTS)]); break;
    case "asset": ui.modal = { kind: "asset", id, at: b.dataset.at || null }; break;
    case "arng": if (m && m.kind === "asset") m.rng = +b.dataset.k; break;
    case "bet": placeBet(id, +b.dataset.dir, betTerm(), sizeOf("BETA", G.cash, 100)); break;
    case "betout": closeBet(+b.dataset.k); break;
    case "drip": G.drip = b.dataset.v === "drip"; break;
    case "rent": setRent(+b.dataset.k, b.dataset.v === "1"); break;
    case "refi": refinance(+b.dataset.k); break;
    case "chk": checkStory(b.dataset.k); break;
    case "sgo": goToStory(b.dataset.k); return;
    case "payoff": payMortgage(+b.dataset.k, Infinity); break;
    case "payextra": { const p = G.props[+b.dataset.k]; if (p) payMortgage(+b.dataset.k, sizeOf(mortKey(p), G.cash)); break; }
    case "reno": renovate(+b.dataset.k); break;
    case "ins": buyInsurance(+b.dataset.n); break;
    case "insout": cashInsurance(+b.dataset.k); break;
    case "billpay": payBill(); break;
    case "deal": { const k = +b.dataset.k, dd = deal(k); investDeal(k, bigSize("DEAL" + k, dd.min)); break; }
    case "fcommit": { const kind = b.dataset.kind, k = +b.dataset.k; commitFund(kind, k, fundSize(kind, k)); break; }
    case "hfbuy": hfBuy(id, bigSize("HF" + id, HEDGE_MIN)); break;
    case "hfsell": hfRedeem(id); break;
    case "fmbuy": firmBuy(id, bigSize("FM" + id, FIRM_MIN)); break;
    case "fmsell": { const had = firmState(id).units; firmSell(id); if (had && !firmState(id).units) roomGive("firm:" + id, 1); break; }
    case "ldeal": { const d = listingOf(id); if (d) investListing(id, bigSize("LIST" + id, d.min)); break; }
    case "aucbid": { const au = auctionNow(), x = +b.dataset.amt; if (au && aucBid(au, x)) { const st = aucStanding(au); aucHold(au, st); toast(st.lead.who === "me" ? "You have the top bid: " + money(x) + ". It's held from your pocket cash until the auction closes." : "Outside investors raised to " + money(st.lead.amt) + "."); } break; }
    case "tab": goTab(b.dataset.g); return;
    case "sub": goTab(b.dataset.g, b.dataset.o); return;
    case "pause": togglePause(); return;
    case "jump": { const g = $("grp-" + b.dataset.g); if (g) g.focus({ preventScroll: true }); if (g) g.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }); return; }
    case "unlock": if (G.avail.length) ui.modal = { kind: "lesson", opp: G.avail[0], page: 0, unlocking: true }; break;
    case "q": ui.modal = { kind: "lesson", opp: b.dataset.opp, page: 0 }; break;
    case "lnext": turnPage(m.page + 1); return;
    case "lprev": turnPage(m.page - 1); return;
    case "ldone": closeLesson(); return;
    case "info": ui.modal = { kind: "info" }; ui.confirmNew = false; break;
    case "close": ui.modal = null; ui.confirmNew = false; break;
    case "new": if (!ui.confirmNew && (savedGames().own || {}).t > 0) { ui.confirmNew = true; break; } adThen("start", "new-game", newRun); return;
    case "swap": openSaved(b.dataset.v === "room" ? ROOM_KEY : SAVE_KEY); return;
    case "again": adThen("start", "new-game", newRun); return;
    case "brkgo": adThen("next", "ten-years", () => { if (ui.modal && ui.modal.kind === "break") ui.modal = null; render(); }); return;
    case "evpay": resolveEvent("pay"); break;
    case "evlater": resolveEvent("later"); break;
    case "evok": resolveEvent("ok"); break;
    case "play": if (G.over || G.room) newRun(); ui.modal = { kind: "intro", page: 0 }; break;
    case "home": ui.modal = { kind: "intro", page: -1 }; ui.confirmNew = false; save(); break;
    case "mp": ui.confirmNew = false; ui.confirmRoom = null; ui.modal = { kind: "multi", step: "menu" }; break;
    case "mpback": ui.modal = { kind: "intro", page: -1 }; break;
    case "mpleave": ui.mp = null; ui.modal = { kind: "multi", step: "menu" }; break;
    case "mpcreate": case "mpjoin": {
      const join = a === "mpjoin", go = join ? mpJoin : mpCreate, code = roomCode(ui.mpCode), old = savedGames().room;
      if (!(ui.mpName || "").trim() || join && code.length !== 5) { go(); return; }   // a missing name or code gets its message, not an ad
      if (old && !(join && old.room.code === code) && ui.confirmRoom !== a) { ui.confirmRoom = a; render(); return; }   // only one game with friends is kept
      ui.confirmRoom = null; adThen("start", "friends", go); return;
    }
    case "mpstart": mpStart(); return;
    case "inext": turnPage(m.page + 1); return;
    case "ready": adThen("start", "new-game", () => { ui.modal = null; G.started = true; ui.remain = MONTH_MS; checkAch(); save(); render(); }); return;
  }
  checkAch(); save(); render();
  if (MONEY_ACTS.has(a) && Math.abs(G.cash - cash0) >= 1) moneyMoved(bKey, G.cash - cash0, b);
});
document.addEventListener("keydown", e => {
  const m = ui.modal;
  if (!m) { if (e.key.toLowerCase() === "p" && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !G.events.length) togglePause(); return; }
  if (m.kind === "lesson") {
    if (e.key === "ArrowRight") turnPage(m.page + 1);
    else if (e.key === "ArrowLeft") turnPage(m.page - 1);
    else if (e.key === "Escape") closeLesson();
  } else if (m.kind === "intro" && m.page >= 0) {
    if (e.key === "ArrowRight") turnPage(m.page + 1); else if (e.key === "ArrowLeft") turnPage(m.page - 1);
  } else if ((m.kind === "info" || m.kind === "world" || m.kind === "asset") && e.key === "Escape") { ui.modal = null; render(); }
});
// a click beside a stock or commodity page closes it
document.addEventListener("click", e => { if (ui.modal && ui.modal.kind === "asset" && e.target.classList.contains("lay")) { ui.modal = null; render(); } });
// swipe the lesson and intro pages on touch screens
let swipeX = null;
document.addEventListener("touchstart", e => { swipeX = e.target.closest(".slides") ? e.touches[0].clientX : null; }, { passive: true });
document.addEventListener("touchend", e => { if (swipeX == null || !ui.modal) return; const dx = e.changedTouches[0].clientX - swipeX; swipeX = null; if (Math.abs(dx) > 40) turnPage(ui.modal.page + (dx < 0 ? 1 : -1)); });

// =====================================================================
// the clock: a month every 5 seconds, stopped while anything is open
// =====================================================================
const MONTH_MS = 5000;   // 40 years x 12 months x 5 s = 40 minutes
ui.remain = MONTH_MS;
function tickClock(dt) {
  syncMode();
  if (synced()) return tickRoom();
  if (!paused() && dt) {
    ui.remain -= dt;
    if (ui.remain <= 0) {
      ui.remain += MONTH_MS; step(); afterMonth(); if (ui.remain <= 0) ui.remain = MONTH_MS; if (adBreakDue()) ui.modal = { kind: "break" }; render(); mpReport(G.over);
      if (!ui.modal && G.lastPay && G.lastPay.t === G.t && G.lastPay.amount > 0) payday(G.lastPay.amount);
      return;
    }
  }
  paintClock();
}
function paintClock() {
  // the ruler has a mark for every year: the years behind you are filled, and this one fills as it goes by
  const f = 1 - Math.max(0, Math.min(1, ui.remain / monthMs())), year = Math.floor(G.t / 12), part = ((G.t % 12 + f) / 12 * 100).toFixed(1) + "%";
  for (const bar of [$("ruler"), phone() && $("hud").querySelector(".ruler")]) for (let k = 0; bar && k < bar.children.length; k++) {
    const el = bar.children[k], c = G.over || k < year ? "on" : k === year ? "cur" : ""; if (el.className !== c) el.className = c;
    if (c === "cur") el.style.setProperty("--f", part);
  }
  // and the ring around the pause button fills once a month
  for (const el of [$("pauseBox"), $("hud")]) el.style.setProperty("--m", (f * 100).toFixed(1) + "%");
  const p = paused() && G.started && !G.over;
  const wait = p && synced() && !roomLive(), title = "Year " + gameYear(G.t);
  if ($("yearTitle").textContent !== title) { $("yearTitle").textContent = title; $("ruler").setAttribute("aria-label", `${title} of ${gameLen() / 12}`); }
  const hy = phone() && $("hudYear"), word = wait ? "Connecting" : title + (p && !ui.modal ? ", paused" : ""); if (hy && hy.textContent !== word) hy.textContent = word;
  const ac = $("aucClock"); if (ac) { const t = aucClockText(); if (ac.textContent !== t) ac.textContent = t; }
  const say = G.over ? gameLen() / 12 + " years done" : wait ? "reaching the server…" : p && synced() ? "paused by the host" : ui.paused ? "paused" : ""; if ($("clockTxt").textContent !== say) { $("clockTxt").textContent = say; $("dateTxt").hidden = say.length > 8; }   // a longer word takes the month's place
}
let lastTick = performance.now();
setInterval(() => {
  const now = performance.now(), dt = now - lastTick; lastTick = now;
  if (document.visibilityState === "visible" && G) tickClock(Math.min(dt, 1000));
}, 250);

loadAds();
if (load()) { if (!G.started) ui.modal = { kind: "intro", page: -1 }; }
else { newGame(); ui.modal = { kind: "intro", page: -1 }; }
render();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => render());
