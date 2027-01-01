// Drawings: the icons, the chart of you against Robo, and the home screen chart.
"use strict";

// =====================================================================
// look: line art and charts (all drawn here, no image files)
// =====================================================================
function starPath(cx, cy, R, r) { let d = ""; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r : R; d += (k ? "L" : "M") + (cx + q * Math.cos(a)).toFixed(1) + " " + (cy + q * Math.sin(a)).toFixed(1); } return d + "Z"; }
const ICONS = {
  safe: '<rect x="7" y="9" width="50" height="42" rx="3"/><rect x="12" y="14" width="40" height="32" rx="1.5" stroke-width="1.2"/><circle cx="29" cy="30" r="9.5"/><circle cx="29" cy="30" r="2.6"/><path d="M29 17.5v6M29 36.5v6M16.5 30h6M35.5 30h6M46 24v12M15 51v6M49 51v6"/>',
  term: '<rect x="8" y="13" width="48" height="43" rx="3"/><path d="M8 25h48M20 7v10M44 7v10M42 32L22 50"/><circle cx="24" cy="35" r="3.4"/><circle cx="40" cy="47" r="3.4"/>',
  chart: '<path d="M8 54h48"/><path d="M10 48l10-12 8 6 10-16 8 6 8-12"/><path d="M48 20h6v6"/>',
  shield: '<path d="M32 5l22 7v18c0 14-9 23-22 29C19 53 10 44 10 30V12z"/><path d="M10 26h44"/><path d="M21 26v24.5M32 26v33M43 26v24.5" stroke-width="1.5"/>' + `<path d="${starPath(32, 16, 5.4, 2.3)}" stroke-width="1.4"/>`,
  cert: '<path d="M8 12h48v32H8z"/><path d="M12.5 16.5h39v23h-39z" stroke-width="1.2"/><path d="M19 23h26M19 28h18M19 33h22" stroke-width="1.6"/><circle cx="47" cy="44" r="7"/><path d="M43 50l-3 9 4.5-2.5 2 4.5 1-10M51 50l3 9-4.5-2.5-2 4.5"/>',
  metal: '<rect x="9" y="9" width="46" height="46" rx="3"/><text x="32" y="44" text-anchor="middle" font-family="STIX Two Text, Times New Roman, serif" font-size="27" fill="currentColor" stroke="none">Au</text><path d="M15 17h9" stroke-width="1.8"/>',
  wheat: '<path d="M32 60V14"/><path d="M32 16c-3-3-3-8 0-12 3 4 3 9 0 12z"/>' + [20, 29, 38, 47].map(y => `<path d="M32 ${y + 6}c-7-1-11-6-11-12 6 1 10 5 11 12zM32 ${y + 6}c7-1 11-6 11-12-6 1-10 5-11 12z"/>`).join(""),
  derrick: '<path d="M19 58L29.5 8h5L45 58"/><path d="M23.5 40h17M26 28h12M28 18h8"/><path d="M23.5 40L38 28M40.5 40L26 28M26 28l10-10M38 28l-10-10" stroke-width="1.3"/><path d="M9 58h46"/><path d="M53 24c-3 5-5 8-5 10.5a5 5 0 0010 0c0-2.5-2-5.5-5-10.5z"/>',
  house: '<path d="M7 32L32 11l25 21"/><path d="M14 27v29h36V27"/><path d="M27 56V42h10v14"/><path d="M18 33h7v7h-7zM39 33h7v7h-7z"/><path d="M42 20v-8h6v13"/>',
  lever: '<path d="M6 36l52 13" stroke-width="3.4"/><path d="M32 44l-8 14h16z"/><path d="M14 58h36"/><rect x="6" y="20" width="14" height="13" transform="rotate(14 13 26)"/><path d="M53 20v18M48 33l5 5 5-5"/>',
  ticket: '<path d="M6 18h52v9a5 5 0 000 10v9H6v-9a5 5 0 000-10z"/><path d="M42 18v28" stroke-dasharray="3 3"/><path d="M13 27h22M13 33h16M13 39h19" stroke-width="1.6"/>',
  lock: '<rect x="14" y="28" width="36" height="28" rx="3"/><path d="M21 28v-8a11 11 0 0122 0v8"/>',
  rocket: '<path d="M32 5c9 7 13 17 13 28v11H19V33c0-11 4-21 13-28z"/><circle cx="32" cy="25" r="5"/><path d="M19 37l-8 8v9l8-4M45 37l8 8v9l-8-4"/><path d="M27 48v6M32 48v10M37 48v6"/>',
  briefcase: '<rect x="7" y="20" width="50" height="34" rx="3"/><path d="M24 20v-6a3 3 0 013-3h10a3 3 0 013 3v6"/><path d="M7 34h50"/><path d="M28 31h8v7h-8z"/>',
  algo: '<path d="M7 56h50"/><path d="M7 8v48"/><circle cx="17" cy="42" r="4"/><circle cx="29" cy="28" r="4"/><circle cx="41" cy="35" r="4"/><circle cx="53" cy="15" r="4"/><path d="M20 39l6-8M33 30l4 3M44 32l7-13"/>',
  coin: '<circle cx="32" cy="32" r="25"/><circle cx="32" cy="32" r="20" stroke-width="1.2"/><path d="M32 18l12 7v14l-12 7-12-7V25z"/><path d="M32 18v28M20 25l24 14M44 25L20 39" stroke-width="1.3"/>',
};
const ic = (name, size = 64, sw = 2.2) => `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICONS[name]}</svg>`;
// You against Robo so far. The chart always fills with the time you've played, and glides to its new shape when a month turns.
// The curve is monotone: it passes through the real values and never swings past them.
const PERF = { W: 264, H: 96, pad: 6 };
let perf = null;
function smoothPath(p) {
  const n = p.length, f = v => v.toFixed(2); if (n < 2) return n ? `M${f(p[0][0])} ${f(p[0][1])}h.01` : "";
  const d = [], m = []; for (let k = 0; k < n - 1; k++) d.push((p[k + 1][1] - p[k][1]) / (p[k + 1][0] - p[k][0]));
  for (let k = 0; k < n; k++) m.push(k === 0 ? d[0] : k === n - 1 ? d[n - 2] : d[k - 1] * d[k] <= 0 ? 0 : 2 * d[k - 1] * d[k] / (d[k - 1] + d[k]));
  let s = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let k = 0; k < n - 1; k++) { const w = (p[k + 1][0] - p[k][0]) / 3; s += `C${f(p[k][0] + w)} ${f(p[k][1] + m[k] * w)} ${f(p[k + 1][0] - w)} ${f(p[k + 1][1] - m[k + 1] * w)} ${f(p[k + 1][0])} ${f(p[k + 1][1])}`; }
  return s;
}
const perfX = (t, now) => 2 + t / Math.max(12, now.t) * (PERF.W - PERF.pad - 2), perfY = (v, now) => PERF.H - 1 - Math.max(0, v) / now.hi * (PERF.H - 8);
// one line up to the moment being shown, through every month's real value
function perfPts(key, now) {
  const h = G.hist, p = []; for (let k = 0; k < now.t - 0.02; k++) p.push([perfX(k, now), perfY(h[k][key], now)]);
  p.push([perfX(now.t, now), perfY(now[key], now)]); return p;
}
function renderPerf() {
  const box = $("raceArt"), h = G.hist, last = h.length - 1; if (last < 0) { box.innerHTML = ""; perf = null; return; }
  if (!box.firstElementChild) {
    box.innerHTML = `<div class="pc-h"><span id="pcT"></span><span class="pc-k"><i></i>You<b id="pcY"></b><i class="r"></i>Robo<b id="pcR"></b></span></div>
    <svg class="pc" viewBox="0 0 ${PERF.W} ${PERF.H}" role="img"><defs><linearGradient id="pcFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4a46c" stop-opacity=".32"/><stop offset="1" stop-color="#c4a46c" stop-opacity="0"/></linearGradient></defs>
      <path class="pc-grid" d="M0 ${PERF.H - .5}H${PERF.W}"/><path class="pc-a"/><path class="pc-r"/><path class="pc-y"/><line class="pc-cross" y1="0" y2="${PERF.H}"/><circle class="pc-halo" r="7"/><circle class="pc-dot r" r="3"/><circle class="pc-dot" r="3.2"/></svg>
    <div class="pc-x"><span>Year 1</span><span id="pcE"></span></div>`;
    perf = null;
  }
  const to = { t: last, you: h[last].you, robo: h[last].robo, hi: Math.max(1, ...h.map(x => Math.max(x.you, x.robo))) * 1.06 };
  box.querySelector(".pc").setAttribute("aria-label", `Net worth since the game started: you have ${money(to.you)} and Robo has ${money(to.robo)}`);
  const glide = perf && perf.hist === h && last >= perf.to.t && last - perf.to.t <= 2 && !reduceMotion();
  if (glide && perf.to.t === to.t && perf.to.you === to.you && perf.to.robo === to.robo) return;
  if (perf) cancelAnimationFrame(perf.raf);
  if (!glide) { perf = { hist: h, to, now: to, at: null }; paintPerf(); return; }
  const from = perf.now, t0 = performance.now(); perf.to = to;
  const frame = ts => {
    const k = Math.max(0, Math.min(1, (ts - t0) / 1100)), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2, now = {};
    for (const x in to) now[x] = from[x] + (to[x] - from[x]) * e;
    perf.now = k < 1 ? now : to; paintPerf(); if (k < 1) perf.raf = requestAnimationFrame(frame);
  };
  perf.raf = requestAnimationFrame(frame);
}
// draws the chart as it stands, with the month under the pointer if there is one
function paintPerf() {
  const box = $("raceArt"), now = perf.now, h = G.hist, el = q => box.querySelector(q), you = perfPts("you", now), end = you[you.length - 1], line = smoothPath(you);
  el(".pc-y").setAttribute("d", line); el(".pc-r").setAttribute("d", smoothPath(perfPts("robo", now)));
  el(".pc-a").setAttribute("d", you.length < 2 ? "" : `${line}L${end[0].toFixed(2)} ${PERF.H}L${you[0][0].toFixed(2)} ${PERF.H}Z`);
  const on = perf.at != null, q = on ? h[Math.min(perf.at, h.length - 1)] : null, x = on ? perfX(Math.min(perf.at, now.t), now) : end[0], put = (e, y) => { e.setAttribute("cx", x.toFixed(2)); e.setAttribute("cy", y.toFixed(2)); };
  const yy = on ? perfY(q.you, now) : end[1]; put(el(".pc-dot:not(.r)"), yy); put(el(".pc-halo"), yy); put(el(".pc-dot.r"), on ? perfY(q.robo, now) : 0);
  el(".pc-dot.r").style.display = el(".pc-cross").style.display = on ? "" : "none"; el(".pc-cross").setAttribute("x1", x); el(".pc-cross").setAttribute("x2", x);
  el(".pc-h").classList.toggle("at", on);
  const say = { pcT: on ? gmDate(G.start + perf.at) : "The race so far", pcY: on ? compact(q.you) : "", pcR: on ? compact(q.robo) : "", pcE: G.hist.length > 12 ? "Now" : "Year 2" };
  for (const id in say) if ($(id).textContent !== say[id]) $(id).textContent = say[id];
}
function perfProbe(e) {
  const s = perf && e.target.closest && e.target.closest("#raceArt .pc");
  if (!s) { if (perf && perf.at != null) { perf.at = null; paintPerf(); } return; }
  const r = s.getBoundingClientRect(), t = ((e.clientX - r.left) / r.width * PERF.W - 2) / (PERF.W - PERF.pad - 2) * Math.max(12, perf.now.t), at = Math.max(0, Math.min(perf.to.t, Math.round(t)));
  if (at !== perf.at) { perf.at = at; paintPerf(); }
}
document.addEventListener("pointermove", perfProbe, { passive: true });
document.addEventListener("pointerdown", perfProbe, { passive: true });
document.documentElement.addEventListener("pointerleave", () => { if (perf && perf.at != null) { perf.at = null; paintPerf(); } });
function heroChart() {
  const s = S.SPX, pts = [];
  for (let k = 0; k <= REAL_END; k++) if (s[k] != null && s[k] > 0) pts.push([k, Math.log(s[k])]);
  const W = 1000, H = 300, k0 = pts[0][0], k1 = pts[pts.length - 1][0], lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1]));
  const X = k => (k - k0) / (k1 - k0) * W, Y = v => H - 4 - (v - lo) / (hi - lo) * (H - 12);
  const d = pts.map(([k, v], j) => (j ? "L" : "M") + X(k).toFixed(1) + " " + Y(v).toFixed(1)).join("");
  const years = [];
  for (let y = 1990; y <= 2025; y += 5) { const k = D.months.indexOf(y + "-01"); if (k >= k0 && k <= k1) years.push(`<span style="left:${(X(k) / W * 100).toFixed(2)}%">${y}</span>`); }
  return `<div class="hero" aria-hidden="true"><div class="hero-cap">S&amp;P 500 with dividends reinvested, ${D.months[k0].slice(0, 4)} to ${D.months[k1].slice(0, 4)}, log scale</div>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="heroFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4a46c" stop-opacity=".16"/><stop offset="1" stop-color="#c4a46c" stop-opacity="0"/></linearGradient></defs><path class="hero-a" d="${d}L${W} ${H}L0 ${H}Z"/><path class="hero-l" pathLength="1" d="${d}"/></svg><div class="hero-x">${years.join("")}</div></div>`;
}
