// Games with friends (Supabase): rooms, standings, limits and shared auctions.
"use strict";

// =====================================================================
// multiplayer: game rooms on Supabase. Everyone in a room plays the same 40 years (same seed and start),
// so they see the same history, life events and news, and their scores meet in one race.
// The tables and rules come from supabase-setup.sql, which is kept outside this repository. The project URL and the publishable (anon) key go in MULTI.
// =====================================================================
const MULTI = window.NLC_MULTI || { url: "https://ioopssnvtjdmaiuytzuy.supabase.co", key: "sb_publishable_uV_J3Bl4OEE3wIv6SRuVYw_e3T6yYOH" };   // publishable key: safe in the page, the database rules do the protecting
const multiOn = () => !!(MULTI.url && MULTI.key);
const MP = { players: [], room: null, sig: "", busy: false, v2: null, off: 0, rtt: null, claims: [], bids: [] };
async function sb(path, body) {
  const h = { apikey: MULTI.key, "Content-Type": "application/json" };
  if (/^eyJ/.test(MULTI.key)) h.Authorization = "Bearer " + MULTI.key;   // older anon keys are JWTs; new publishable keys go in apikey only
  let res;
  try { res = await fetch(MULTI.url.replace(/\/+$/, "") + "/rest/v1/" + path, { method: body ? "POST" : "GET", headers: h, body: body ? JSON.stringify(body) : undefined }); }
  catch (e) { throw Object.assign(new Error("offline"), { offline: true, detail: String(e && e.message || e) }); }
  const txt = await res.text(); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { }
  if (!res.ok) throw Object.assign(new Error((data && data.message) || "HTTP " + res.status), { code: data && data.code, status: res.status });
  return data;
}
function mpError(e) {
  console.warn("Game server:", e.detail || e.message, e.code || "");
  if (e.offline) return "Can't reach the game server. Check your internet connection, turn off any ad blocker for this page, and try again.";
  if (e.code === "23505") return "Someone in this game already has that name. Pick another one.";
  if (/no such room/i.test(e.message)) return "There's no game with that code. Check the letters and try again.";
  return "That didn't work. Wait a minute and try again.";
}
const roomCode = v => (v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
async function mpFetch(code) {
  const [rooms, players] = await Promise.all([
    sb("nlc_rooms?select=code,seed,start_idx,started_at&code=eq." + code),
    sb("nlc_players?select=id,name,month,net_worth,robo,finished&order=net_worth.desc&room=eq." + code),
  ]);
  if (!rooms || !rooms.length) throw new Error("no such room");
  MP.room = rooms[0]; MP.players = players || [];
}
async function mpCreate() {
  const name = (ui.mpName || "").trim(); if (!name) return mpFail("Type your name first.");
  mpBusy(true);
  try {
    const w = randomWindow(), r = (await sb("rpc/nlc_create", { p_seed: w.seed, p_start: w.start, p_name: name }))[0];
    ui.mp = { code: r.room_code, id: r.player_id, key: r.player_key, host: r.host_key, name };
    await mpLoad(r.room_code); ui.modal = { kind: "multi", step: "lobby" };
  } catch (e) { return mpFail(mpError(e)); }
  mpBusy(false);
}
async function mpJoin() {
  const name = (ui.mpName || "").trim(), code = roomCode(ui.mpCode), saved = G.room ? G : readSave(ROOM_KEY);
  if (!name) return mpFail("Type your name first."); if (code.length !== 5) return mpFail("Game codes are 5 letters and numbers.");
  if (saved && saved.room.code === code) return openSaved(ROOM_KEY);   // you're already in that one: go back to it, don't start it over
  mpBusy(true);
  try {
    await mpLoad(code);
    const r = (await sb("rpc/nlc_join", { p_room: code, p_name: name }))[0];
    ui.mp = { code, id: r.player_id, key: r.player_key, host: null, name };
    await mpLoad(code); ui.modal = { kind: "multi", step: "lobby" };
  } catch (e) { return mpFail(mpError(e)); }
  mpBusy(false);
  if (MP.room.started_at) mpBegin();
}
async function mpStart() {
  mpBusy(true);
  try { await sb("rpc/nlc_start", { p_room: ui.mp.code, p_host_key: ui.mp.host }); await mpLoad(ui.mp.code); }
  catch (e) { return mpFail(mpError(e)); }
  mpBusy(false); mpBegin();
}
function mpBusy(b) { MP.busy = b; if (ui.modal && ui.modal.kind === "multi") { ui.modal.err = ""; render(); } }
function mpFail(msg) { MP.busy = false; if (ui.modal && ui.modal.kind === "multi") { ui.modal.err = msg; render(); } }
// the host pressed start (or a late joiner arrived): build the room's game and go
function mpBegin() {
  const m = ui.mp, r = MP.room; if (!m || !r || G.room && G.room.code === m.code) return;
  save(); freshBoard();   // your own game stays saved
  newGame({ seed: +r.seed, start: +r.start_idx, room: { code: m.code, id: m.id, key: m.key, name: m.name, host: !!m.host, hostKey: m.host || null, sync: !!(MP.v2 && MP.room.month_ms) } });
  syncMode(); MP.ahead = null; G.started = true; ui.panel = "race"; save(); render(); window.scrollTo(0, 0); mpReport(true);
}
function mpReport(force) {
  if (!G.room || !multiOn()) return;
  const now = Date.now(); if (!force && now - (mpReport.at || 0) < 4000) return; mpReport.at = now;
  sb("rpc/nlc_report", { p_player: G.room.id, p_key: G.room.key, p_month: G.t, p_net: Math.round(netWorth() * 100) / 100, p_robo: Math.round(roboValue() * 100) / 100, p_finished: !!G.over }).catch(() => { });
}
// standings: other players as they last reported, you as you are right now
function standings() {
  const me = G.room && G.room.id, rows = MP.players.map(p => p.id === me ? { id: me, name: p.name, nw: netWorth(), month: G.t, done: G.over, you: true } : { id: p.id, name: p.name, nw: +p.net_worth, month: +p.month, done: p.finished });
  if (me && !rows.some(r => r.you)) rows.push({ name: G.room.name, nw: netWorth(), month: G.t, done: G.over, you: true });
  return rows.sort((a, b) => b.nw - a.nw);
}
// the server has cleared away an old game: drop the save, so it stops being offered
function roomGone(code) {
  if (!G.room || G.room.code !== code || G.over) return;
  try { localStorage.removeItem(ROOM_KEY); } catch (e) { }
  freshBoard(); if (!load(SAVE_KEY)) newGame();
  ui.modal = { kind: "intro", page: -1 }; render(); toast("Game " + code + " isn't on the server anymore.");
}
async function mpPoll() {
  if (!multiOn() || document.visibilityState !== "visible" || mpPoll.busy) return;
  const lobby = ui.modal && ui.modal.kind === "multi" && ui.modal.step === "lobby";
  const code = lobby ? ui.mp && ui.mp.code : G.room && G.room.code;
  if (!code) return;
  const wasPaused = MP.room && MP.room.paused_at != null;
  mpPoll.busy = true; mpPoll.at = Date.now();
  try { await mpLoad(code); } catch (e) { if (!lobby && /no such room/.test(e.message)) roomGone(code); return; } finally { mpPoll.busy = false; }
  if (lobby && MP.room.started_at) return mpBegin();
  let changed = false;
  if (!lobby && G.room && roomLive()) {
    if (wasPaused !== (MP.room.paused_at != null) && !G.room.hostKey) toast(MP.room.paused_at != null ? "The host paused the game for everyone." : "The host started the clock again.");
    relFlush(); changed = aucSync(); raceCheck();
  }
  const deals = JSON.stringify([MP.claims, MP.bids, MP.room.paused_at]), sig = JSON.stringify([MP.room.started_at, MP.players]) + deals;
  if (sig !== MP.sig || changed) { const all = changed || deals !== MP.dsig; MP.sig = sig; MP.dsig = deals; if (lobby || G.over || all) render(); else { renderSide(); if (phone()) { patch($("hud"), hud()); paintClock(); } } }
}
setInterval(() => { const lobby = ui.modal && ui.modal.kind === "multi"; if (lobby || (G && G.room && Date.now() - (mpPoll.at || 0) > (synced() ? 1900 : 6000))) mpPoll(); }, 2000);

// =====================================================================
// competitive rooms (Version 26): one clock for the whole room, live ranks, deals with a room-wide limit, auctions.
// It needs the Version 26 part of supabase-setup.sql; a server without it falls back to the older rooms above.
// =====================================================================
async function mpState(code) {
  const t0 = Date.now(), s = await sb("rpc/nlc_state", { p_room: code }), t1 = Date.now();
  if (!s || !s.room) throw new Error("no such room");
  // the server's clock as an offset from ours, taken from the quickest round trip (old readings slowly give way)
  const rtt = t1 - t0; MP.rtt = MP.rtt == null ? Infinity : MP.rtt * 1.05 + 10;
  if (rtt <= MP.rtt) { MP.rtt = rtt; MP.off = s.now - (t0 + t1) / 2; }
  MP.room = s.room; MP.players = s.players || []; MP.claims = s.claims || []; MP.bids = s.bids || []; MP.v2 = true;
}
async function mpLoad(code) {
  if (MP.v2 !== false) {
    try { await mpState(code); return logRivals(); }
    catch (e) { if (e.status !== 404) throw e; MP.v2 = false; }
  }
  await mpFetch(code); logRivals();
}
// The server keeps only everyone's latest score, so each browser writes down what it hears, month by month, for the race chart.
// It's saved with the game. A month nobody heard about (a closed laptop, a late join) is a straight line between the ones around it.
function logRivals() {
  if (!G || !G.room || !MP.room || MP.room.code !== G.room.code) return;
  const all = G.rivals || (G.rivals = []);
  for (const p of MP.players.slice().sort((a, b) => a.id < b.id ? -1 : 1)) {   // the same order for everyone, so colors hardly differ between screens
    const t = +p.month, v = +p.net_worth; if (p.id === G.room.id || !(t >= 0 && t <= gameLen()) || !isFinite(v)) continue;
    let r = all.find(x => x.id === p.id); if (!r) all.push(r = { id: p.id, name: p.name, h: [] });
    while (r.h.length < t) r.h.push(null);
    r.h[t] = Math.round(v);
  }
}
// the others' lines, as far as the month you're in: { name, h, from, to }
function rivals() {
  if (!G.room || !G.rivals) return [];
  return G.rivals.map((r, k) => { let to = Math.min(G.t, r.h.length - 1); while (to >= 0 && r.h[to] == null) to--; return { name: r.name, h: r.h, k, from: r.h.findIndex(v => v != null), to }; }).filter(r => r.to >= 0 && r.from <= r.to);
}
function rivalAt(r, t) {
  if (t < r.from || t > r.to) return null;
  let a = Math.floor(t), b = Math.ceil(t); while (r.h[a] == null) a--; while (r.h[b] == null) b++;
  return a === b ? r.h[a] : r.h[a] + (r.h[b] - r.h[a]) * (t - a) / (b - a);
}
const hue = k => k < 0 ? "" : k < 6 ? "p" + k : "p-more";   // six colors that stay apart for color-blind players too; anyone after that shares a gray
const synced = () => !!(G && G.room && G.room.sync);
const roomLive = () => synced() && MP.v2 === true && !!MP.room && MP.room.code === G.room.code && MP.room.started_at != null;
const monthMs = () => roomLive() ? +MP.room.month_ms : MONTH_MS;
function roomClock() {
  const r = MP.room, ms = +r.month_ms, el = (r.paused_at != null ? +r.paused_at : Date.now() + MP.off) - r.started_at - r.paused_ms;
  const month = Math.max(0, Math.min(+r.months, Math.floor(el / ms)));
  return { month, remain: Math.max(0, Math.min(ms, ms - (el - month * ms))) };
}
// the room's month comes from the server's clock, so everyone's months turn together. Lessons and life events
// don't stop it; anyone who falls behind (a closed laptop, a late join, the home screen) catches up in a few seconds.
function tickRoom() {
  if (!G.started || G.over || !roomLive() || (ui.modal && (ui.modal.kind === "intro" || ui.modal.kind === "multi"))) return paintClock();
  const c = roomClock(); ui.remain = c.remain;
  if (c.month <= G.t) return paintClock();
  for (let n = 0; n < 24 && G.t < c.month && !G.over; n++) { step(); settleEvents(); afterMonth(c.month); }
  relFlush(); aucSync(); render(); mpReport(true);
  if (G.t === c.month && G.lastPay && G.lastPay.t === G.t && G.lastPay.amount > 0) payday(G.lastPay.amount);
}
// the clock doesn't wait for anyone, so a life event left open for 3 months settles itself: a bill goes on the
// bills bar (paid when the month turns), a windfall goes to your cash
function settleEvents() {
  for (const e of G.events) if (e.t == null) e.t = G.t;
  while (G.events.length && G.t - G.events[0].t >= 3) resolveEvent(G.events[0].kind === "bill" ? "later" : "ok");
}
function afterMonth(target) {
  if (target != null && G.t !== target) return;
  const a = auctionNow();
  if (a && a.t0 === G.t && aucShown(a)) toast("Auction open: " + a.name + ". The top bid in " + AUC_LEN + " months wins.");
}
// the host can stop the clock for everyone (a fire drill, the bell)
async function mpPause() {
  if (!G.room || !G.room.hostKey || !roomLive()) return;
  const pause = MP.room.paused_at == null;
  try { await sb("rpc/nlc_pause", { p_room: G.room.code, p_host_key: G.room.hostKey, p_pause: pause }); await mpLoad(G.room.code); }
  catch (e) { return toast("Couldn't reach the game server. Try again."); }
  toast(pause ? "The game is paused for everyone." : "The clock is running again."); render();
}

// live ranks: where you stand, and an alert when someone passes you or you pass them
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
function raceLine() {
  const room = standings(), k = room.findIndex(r => r.you), n = room.length;
  if (n < 2) return "Waiting for other players";
  const me = room[k], o = k ? room[k - 1] : room[1];
  return `<b>${ordinal(k + 1)} of ${n}</b> · ${k ? money(o.nw - me.nw) + " behind " : money(me.nw - o.nw) + " ahead of "}${esc(o.name)}`;
}
function raceCheck() {
  if (!synced() || G.over || !G.started) return;
  const me = netWorth(), was = MP.ahead, now = {};
  for (const p of MP.players) {
    if (p.id === G.room.id) continue;
    const v = +p.net_worth, near = Math.abs(v - me) < 0.005 * Math.max(v, me, 1);
    // only compare players on the same month, and ignore near-ties, so the alerts don't flicker
    now[p.id] = was && p.id in was && (+p.month !== G.t || near) ? was[p.id] : v > me;
  }
  const flips = was ? MP.players.filter(p => p.id in now && p.id in was && now[p.id] !== was[p.id]) : [];
  if (flips.length && Date.now() - (raceCheck.at || 0) < 8000) return;   // at most one alert every 8 seconds
  MP.ahead = now;
  if (!flips.length) return;
  raceCheck.at = Date.now();
  const p = flips.find(x => now[x.id]) || flips[0];
  toast(now[p.id] ? p.name + " just passed you." : "You just passed " + p.name + "!");
  const el = $("raceNote"); if (el) { el.classList.remove("ping"); void el.offsetWidth; el.classList.add("ping"); }
}

// limited deals: the whole room shares one limit per deal, first come, first served. A buy asks the game server
// for a share first; if the buy then doesn't go through, the share goes back.
const LIMITS = { deal: k => deal(k).min * (4 + Math.abs(k * 7 + G.seed) % 9), list: id => listingOf(id).min * 8, fund: kind => FUNDS[kind].min * 8, firm: 2, home: 3 };
const claimed = item => MP.claims.reduce((a, c) => a + (c.item === item ? +c.amount : 0), 0);
const roomLeft = (item, cap) => roomLive() ? Math.max(0, cap - claimed(item)) : Infinity;
function leftRow(item, cap, unit) {
  if (!roomLive()) return "";
  const left = roomLeft(item, cap);
  return `<div class="left ${left < 1 ? "out" : ""}"><span>${unit ? unit + " left" : "Left for the room"}</span><span>${left < 1 ? "sold out" : unit ? left + " of " + cap : compact(left)}</span></div>`;
}
function addClaim(item, amt) {
  let c = MP.claims.find(x => x.item === item && x.player === G.room.id);
  if (!c) MP.claims.push(c = { item, player: G.room.id, amount: 0 });
  c.amount = Math.max(0, +c.amount + amt);
}
function roomGive(item, amt) {
  if (!roomLive() || !(amt > 0)) return;
  addClaim(item, -amt);
  sb("rpc/nlc_release", { p_player: G.room.id, p_key: G.room.key, p_item: item, p_amount: amt }).catch(() => (G.relq || (G.relq = [])).push([item, amt]));
}
function relFlush() { if (G.relq && G.relq.length && roomLive()) for (const [item, amt] of G.relq.splice(0)) roomGive(item, amt); }
function limited(b, item, cap, want, min, run) {
  if (MP.claiming) return true;
  const bKey = fkey(b), game = G, me = G.room;
  MP.claiming = true; b.disabled = true;
  sb("rpc/nlc_claim", { p_player: G.room.id, p_key: G.room.key, p_item: item, p_amount: want, p_min: min, p_cap: cap }).then(r => +r || 0, () => null).then(got => {
    MP.claiming = false;
    if (G !== game) {   // you went to your other game before the answer came: give the share back
      if (got > 0) sb("rpc/nlc_release", { p_player: me.id, p_key: me.key, p_item: item, p_amount: got }).catch(() => { });
      return;
    }
    if (got == null) { toast("Couldn't reach the game server. Try again."); return render(); }
    if (got <= 0) { toast("Sold out: other players got there first."); mpPoll(); return render(); }
    addClaim(item, got);
    const cash0 = G.cash; run(got);
    if (cash0 - G.cash < 0.5) roomGive(item, got);
    else if (got < want) toast("Only " + money(got) + " was left for the room, so that's what you got.");
    checkAch(); save(); render();
    if (Math.abs(G.cash - cash0) >= 1) moneyMoved(bKey, G.cash - cash0);
  });
  return true;
}
// in a room a private deal is bought in whole multiples of its minimum, up to what the room has left, so nobody is stuck with a scrap
const roomSize = (want, min, item, cap) => roomLive() ? Math.max(min, Math.min(roomLeft(item, cap), Math.floor(want / min) * min)) : want;
const dealSize = d => roomSize(bigSize("DEAL" + d.k, d.min), d.min, "deal:" + d.k, LIMITS.deal(d.k));
const listSize = d => roomSize(bigSize("LIST" + d.id, d.min), d.min, "list:" + d.id, LIMITS.list(d.id));
const commitSize = (kind, k) => roomSize(fundSize(kind, k), FUNDS[kind].min, "fund:" + kind + ":" + k, LIMITS.fund(kind));
// buttons that go through the game server in a synced room; returns true when it took the click
function roomAct(a, b) {
  const id = b.dataset.id;
  switch (a) {
    case "deal": { const k = +b.dataset.k, d = deal(k); return limited(b, "deal:" + k, LIMITS.deal(k), dealSize(d), d.min, g => investDeal(k, g)); }
    case "ldeal": { const d = listingOf(id); return !!d && limited(b, "list:" + id, LIMITS.list(id), listSize(d), d.min, g => investListing(id, g)); }
    case "fcommit": { const kind = b.dataset.kind, k = +b.dataset.k; return limited(b, "fund:" + kind + ":" + k, LIMITS.fund(kind), commitSize(kind, k), FUNDS[kind].min, g => commitFund(kind, k, g)); }
    case "fmbuy": { if (firmState(id).units) return false; const amt = bigSize("FM" + id, FIRM_MIN); return limited(b, "firm:" + id, LIMITS.firm, 1, 1, () => firmBuy(id, amt)); }
    case "prop": return limited(b, "home:" + id, LIMITS.home, 1, 1, () => buyProp(id, b.dataset.mode === "m"));
    case "aucbid": { const au = auctionNow(); if (au) roomBid(au, +b.dataset.amt, b); return true; }
  }
  return false;
}

// auctions in a room: everyone bids on one lot through the game server. Your bid is held from your cash while it
// leads and handed back when you're outbid; the lot is settled once the server's clock passes the close.
const pname = id => (MP.players.find(p => p.id === id) || {}).name || "Another player";
const ROOM_BIDS = { bids: a => {   // each player's best bid, best first
  const best = {}; for (const x of MP.bids) if (x.item === a.item && !(best[x.player] >= +x.amount)) best[x.player] = +x.amount;
  return Object.keys(best).map(id => id === G.room.id ? { who: "me", name: "You", amt: best[id] } : { who: id, name: pname(id), amt: best[id] }).sort((p, q) => q.amt - p.amt);
} };
function syncMode() { AUC_ROOM = synced() ? ROOM_BIDS : null; }
function aucSync() {
  if (!roomLive()) return false;
  let changed = false;
  const n0 = Math.floor((G.t - AUC_FIRST) / AUC_EVERY);
  for (let n = n0; n >= Math.max(0, n0 - 1); n--) {
    const a = auction(n); if (a.t0 > G.t || (G.auc[n] && G.auc[n].done)) continue;
    const st = aucStanding(a), held = aucMine(a).held;
    if (G.t >= a.close && +MP.room.month >= a.close) { aucSettle(a, st); changed = true; save(); }
    else if (aucHold(a, st)) { toast(st.lead.name + " outbid you for " + a.name + ". Your money is back in your pocket cash."); changed = true; }
    else if (held !== aucMine(a).held) changed = true;
  }
  return changed;
}
async function roomBid(a, amt, b) {
  if (!aucBid(a, amt)) return render();
  b.disabled = true;
  const game = G; let r = null;
  try { r = await sb("rpc/nlc_bid", { p_player: G.room.id, p_key: G.room.key, p_item: a.item, p_amount: amt, p_open: a.open, p_close: a.close }); } catch (e) { }
  if (G !== game) return;   // you went to your other game: the bid is on the server, and shows up when you come back
  if (!r) toast("Couldn't reach the game server. Try again.");
  else if (r.ok) { MP.bids.push({ item: a.item, player: G.room.id, amount: amt, at: Date.now() }); const st = aucStanding(a); aucHold(a, st); toast(st.lead.who === "me" ? "You have the top bid: " + money(amt) + "." : "Outside investors raised to " + money(st.lead.amt) + "."); }
  else toast(r.why === "closed" ? "Bidding has closed." : "Someone just bid higher. Have another look.");
  mpPoll(); save(); render();
}

// the auction card: shown while an auction runs (and for 6 months after) to anyone who has unlocked pre-IPO deals
const aucShown = a => isOpen("preipo") || !!(G.auc[a.n] && G.auc[a.n].bid);
function aucClockText() {
  const a = auctionNow(); if (!a) return "";
  if (!aucOpen(a)) return G.auc[a.n] && G.auc[a.n].done ? "Closed" : "Counting the bids…";
  const s = Math.max(0, Math.ceil(((a.close - G.t - 1) * monthMs() + ui.remain) / 1000));
  return "Closes in " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function cardAuction() {
  const a = auctionNow(); if (!a || !aucShown(a)) return "";
  const s = aucMine(a), st = aucStanding(a), open = aucOpen(a), ok = netWorth() >= a.need, lead = st.lead, mine = lead.who === "me", room = roomLive();
  const outIn = lead.who === "out", rows = (outIn ? [lead] : []).concat(st.bids).sort((p, q) => q.amt - p.amt).slice(0, 4)
    .map(x => `<li class="${x.who === "me" ? "me" : ""}"><span>${esc(x.name)}</span><span>${money(x.amt)}</span></li>`).join("")
    + (outIn ? "" : `<li class="gone"><span>Outside investors</span><span>dropped out</span></li>`);
  let act;
  if (!open) {
    const diff = s.won ? s.won / a.F - 1 : 0;
    act = !s.done ? `<p class="auc-msg">Bidding has closed. Counting the bids…</p>`
      : s.won ? `<p class="auc-msg"><span class="acc ok">✓ You won</span> You paid ${money(s.won)} for a stake worth about ${money(a.F)}${Math.abs(diff) < 0.005 ? "." : diff > 0 ? ", " + pct(diff, 0).slice(1) + " more than it's worth: the winner's curse." : ", " + pct(-diff, 0).slice(1) + " less than it's worth."}</p>`
      : `<p class="auc-msg">Sold to <b>${esc(lead.name)}</b> for ${money(lead.amt)}.</p>`;
  } else if (!ok) act = `<p class="auc-msg"><span class="acc">Not eligible</span> Bidding needs a net worth over ${compact(a.need)}.</p>`;
  else if (mine) act = `<p class="auc-msg"><span class="acc ok">✓ Top bid</span> You're winning. ${money(s.held)} is held from your pocket cash until the auction closes${room ? ", unless someone outbids you" : ""}.</p>`;
  else {
    const amts = [...new Set([st.next, roundBid(lead.amt * 1.1), roundBid(lead.amt * 1.25)])].filter(x => x >= st.next).sort((p, q) => p - q);
    act = `<div class="aucbtns">${amts.map((x, k) => `<button class="btn ${k ? "" : "dark"}" data-a="aucbid" data-amt="${x}" ${G.cash + s.held >= x ? "" : "disabled"}>${k ? "jump to " : "bid "}${money(x)}</button>`).join("")}</div>
      <p class="auc-msg small">You get your money back if you're outbid.</p>`;
  }
  if (open && RULES >= 5 && a.mood !== 1) act += `<p class="auc-msg small">${a.mood < 0.92 ? "Bidders are <b>nervous</b>: hardly anyone is doing deals, so they'll give up sooner than usual." : a.mood > 1.08 ? "Bidders are <b>eager</b>: deals are booming, so they'll go higher than usual." : "Bidders are in a normal mood."}</p>`;
  return `<section class="card auc" id="card-auction" aria-label="Auction">
    <div class="auc-top"><span class="w-tag major">Auction</span><span class="auc-clock" id="aucClock">${aucClockText()}</span></div>
    <h2>${esc(a.name)}</h2>
    ${open ? `<p class="cardnote">${esc(a.sub)}. ${(p => `Sales ${p.growth >= 0 ? "up" : "down"} ${Math.abs(p.growth)}% a year, ${p.cash} months of cash left, ${["first-time founder", "founder ran a company before", "founder sold a company before"][p.founder]}.`)(pitchOf(deal(a.k)))} Worth about <b>${money(a.F)}</b>. ${room ? "Everyone in this game is bidding, and so are outside investors." : "Outside investors are bidding too."}</p>` : ""}
    <div class="auc-grid"><div><div class="auc-lbl">${open ? "Top bid" : "Winning bid"}</div><div class="auc-big">${money(lead.amt)}</div><div class="auc-who">${mine ? "You" : esc(lead.name)}</div></div>
    <div><ol class="auc-bids">${rows}</ol></div></div>${act}</section>`;
}
function multiLayer(m) {
  const old = savedGames().room, endsOld = old ? "sure? game " + esc(old.room.code) + " ends" : "";
  const sure = (a, yes, no) => old && ui.confirmRoom === a ? yes : no;
  let body;
  if (!multiOn()) body = `<div class="tag">Play with friends</div><h2 id="mpH">Multiplayer isn't switched on yet</h2><p>It needs a game server. Once that's set up, you'll be able to host a game here and share a code.</p>
    <div class="btns c"><button class="btn dark" data-a="mpback">back</button></div>`;
  else if (m.step === "lobby") {
    const me = ui.mp, rows = MP.players.map(p => `<li><span>${esc(p.name)}</span><span>${p.id === me.id ? "you" : ""}</span></li>`).join("");
    body = `<div class="tag">Game code</div><div class="mp-code" id="mpH">${esc(me.code)}</div>
      <p>Share this code. Friends open The Long Game, choose <b>Play with friends</b>, and join with it. Everyone gets the same 40 years.</p>
      ${MP.v2 ? `<p>The clock is shared and doesn't stop for lessons. Some deals are limited: first come, first served.</p>` : ""}
      <h3>Players · ${MP.players.length}</h3><ul class="mp-list">${rows}</ul>
      ${me.host ? `<div class="btns c"><button class="btn" data-a="mpleave">leave</button><button class="btn dark" data-a="mpstart" ${MP.busy ? "disabled" : ""}>start the game</button></div>` : `<p class="mp-wait"><span class="w-dot"></span>Waiting for the host to start the game…</p><div class="btns c"><button class="btn" data-a="mpleave">leave</button></div>`}`;
  } else body = `<div class="tag">Play with friends</div><h2 id="mpH">Same 40 years, one winner</h2>
      <p>Everyone plays the same stretch of real history. Whoever ends with the most money wins.</p>
      <label class="fld"><span>Your name</span><input id="mpName" data-in="mpName" maxlength="20" autocomplete="nickname" value="${esc(ui.mpName || "")}"></label>
      <div class="mp-cols">
        <div><h3>Host a game</h3><p>Get a code to share with friends.</p><button class="btn dark" data-a="mpcreate" ${MP.busy ? "disabled" : ""} ${sure("mpcreate", "data-focus", "")}>${sure("mpcreate", endsOld, "create a game")}</button></div>
        <div><h3>Join a game</h3><label class="fld"><span>Game code</span><input id="mpCode" data-in="mpCode" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(ui.mpCode || "")}"></label><button class="btn dark" data-a="mpjoin" ${MP.busy ? "disabled" : ""} ${sure("mpjoin", "data-focus", "")}>${sure("mpjoin", endsOld, "join")}</button></div>
      </div>
      <div class="btns c"><button class="btn" data-a="mpback">back</button></div>`;
  return `<div class="lay full" role="dialog" aria-modal="true" aria-labelledby="mpH">${heroChart().replace('class="hero"', 'class="hero still"')}<div class="intro mpwrap"><div class="ev mp">${body}${m.err ? `<p class="err" role="alert">${esc(m.err)}</p>` : ""}</div></div></div>`;
}
document.addEventListener("input", e => { const k = e.target.dataset && e.target.dataset.in; if (k) ui[k] = k === "mpCode" ? (e.target.value = roomCode(e.target.value)) : e.target.value; });
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.dataset && e.target.dataset.in) { e.preventDefault(); if (e.repeat) return; const b = document.querySelector(e.target.id === "mpCode" ? '[data-a="mpjoin"]' : '[data-a="mpcreate"]'); if (b) b.click(); } });
