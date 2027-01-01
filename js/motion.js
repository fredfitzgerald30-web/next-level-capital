// Counting numbers and price flashes.
"use strict";

// =====================================================================
// motion: what moves when you trade, get paid or a month turns
// =====================================================================
const reduceMotion = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
function bump(el) { if (!el || reduceMotion()) return; el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
function floatText(rect, text) {
  if (!rect || reduceMotion()) return;
  const el = document.createElement("div"); el.className = "plus"; el.textContent = text; document.body.appendChild(el);
  el.style.left = (rect.left + Math.min(rect.width, 240) - 10) + "px"; el.style.top = (rect.top - 6) + "px";
  el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(-6px)", offset: 0.25 }, { opacity: 0, transform: "translateY(-34px)" }], { duration: 1300, easing: "ease-out", fill: "both" }).onfinish = () => el.remove();
}
// after a trade: cash counts down, the bar of where your money is slides, and the card it bought takes a bump
function moneyMoved(key, delta, b) {
  const seen = e => e && e.isConnected && e.getClientRects().length && !$("layer").contains(e), nb = seen(b) ? b : [...document.querySelectorAll("[data-a]")].find(e => fkey(e) === key && seen(e));
  const card = nb && nb.closest(".card"), spot = nb && (nb.closest(".line, .st, .mini") || card), cash = cashSpot();
  if (delta < 0) setTimeout(() => bump(spot), 420);
  else setTimeout(() => { bump(cash); floatText(underCash(cash), "+" + money(delta)); }, 300);
}
// cash as you see it now: the big number, or the one at the top of a phone
// where "+$500" starts: on a phone just under the number, which is too close to the top to rise from
const underCash = el => { const r = el.getBoundingClientRect(); return el === $("cashV") ? r : { left: r.left, top: r.bottom + 30, width: r.width }; };
const cashSpot = () => phone() && $("hudCash") || $("cashV");
function payday(amount) {
  if ($("layer").firstElementChild) return;
  const cash = cashSpot(); bump(cash); floatText(underCash(cash), "+" + money(amount) + " paycheck");
}
// price moves: when the month turns, each price counts to its new level, the change chip rolls in from the
// direction of the move with its arrow, the row flashes green or red, and the sparkline draws its new point.
// Amounts (profit, balance) count to their new value on every render.
ui.lastPx = {}; ui.lastAmt = {};
function countUp(el, from, to, fmt, dur = 700) {
  const t0 = performance.now(), mine = patch.n;
  const f = now => { if (!el.isConnected || patch.n !== mine) return; const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function animateTicks(newMonth) {
  const rm = reduceMotion();
  document.querySelectorAll("#main [data-pid]").forEach(el => {
    const id = el.dataset.pid, v = +el.dataset.v, o = ui.lastPx[id], r = el.dataset.r === "" ? NaN : +el.dataset.r;
    ui.lastPx[id] = v;
    if (!newMonth || rm || o == null || !isFinite(o) || o === v) return;
    const up = isFinite(r) ? r >= 0 : v >= o;
    el.classList.add("tick", up ? "t-up" : "t-dn");
    const pv = el.querySelector(".pv"), cn = el.querySelector(".cn"), fmt = el.dataset.f === "m" ? x => money(x) : x => "$" + price(x);
    if (pv) countUp(pv, o, v, fmt);
    if (cn && isFinite(r)) countUp(cn, 0, Math.abs(r * 100), x => x.toFixed(2) + "%");
    const box = el.closest(".line, .mini") || el.closest(".card"), sp = box && box.querySelector("svg.spk");
    if (sp) sp.classList.add("grow");
  });
  document.querySelectorAll("#main [data-tw]").forEach(el => {
    const k = el.dataset.tw, to = +el.dataset.to, from = ui.lastAmt[k];
    ui.lastAmt[k] = to;
    if (rm || from == null || Math.abs(to - from) < 0.005) return;
    countUp(el, from, to, m2, 650);
  });
}
// a number that just went up fades to green while it counts, and one that fell fades to red, then back to white. key says what it counts,
// so starting a new game is neither
function glowMove(el, to, key) {
  const d = el._gk === key ? to - el._gv : 0; el._gk = key; el._gv = to;
  if (Math.abs(d) <= 0.5 || reduceMotion()) return;
  if (el._glow) el._glow.cancel();
  const color = d > 0 ? "#72cc9f" : "#f2958b";   // --up-l and --down-l
  el._glow = el.animate([{ color: "#fff", easing: "ease-out" }, { color, offset: 0.14 }, { color, offset: 0.5, easing: "ease-in-out" }, { color: "#fff" }], { duration: 2200 });
}
// counts to a number. Asked again for the same number it keeps counting, and asked for a new one it carries on from what it shows now
function tweenNum(el, to, fmt = m2, dur = 650) {
  if (el._raf && el._v === to && el._fmt === fmt) return;
  const from = el._raf ? el._at : el._v == null ? to : el._v; el._v = to; el._fmt = fmt;
  cancelAnimationFrame(el._raf); el._raf = 0;
  if (reduceMotion() || Math.abs(to - from) < 0.005) { el.textContent = fmt(to); return; }
  const t0 = performance.now(); el._at = from;
  const f = now => { const k = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - k, 3); el._at = from + (to - from) * e; el.textContent = fmt(el._at); el._raf = k < 1 ? requestAnimationFrame(f) : 0; };
  el._raf = requestAnimationFrame(f);
}
