// Updates the page in place, so clicks are never lost and the cards you are looking at stay still.
"use strict";

// =====================================================================
// updating the page in place: only what changed is touched, so a button you're pressing, a card you're pointing at and the row you
// scrolled are all still there after a month turns
// =====================================================================
const nodeKey = n => n.nodeType !== 1 ? "" : n.id ? "#" + n.id : n.dataset.a ? "a" + fkey(n) : n.matches(".mini, .line, .st") ? "h" + ((n.querySelector("h3") || n).textContent) : "";
// the keys of a list of nodes; a repeated key gets a number
function keysOf(nodes) { const seen = {}; return nodes.map(n => { const k = nodeKey(n); if (!k) return ""; seen[k] = (seen[k] || 0) + 1; return k + "~" + seen[k]; }); }
function patch(el, html) {
  const had = el.firstElementChild != null, box = document.createElement("template"); box.innerHTML = html;
  patchKids(el, box.content, had);
}
patch.n = 0;
function patchNode(a, b, mark) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.isEqualNode(b)) return;
  const x = a.attributes, y = b.attributes;
  for (let i = x.length - 1; i >= 0; i--) if (!b.hasAttribute(x[i].name)) a.removeAttribute(x[i].name);
  for (let i = 0; i < y.length; i++) if (a.getAttribute(y[i].name) !== y[i].value) a.setAttribute(y[i].name, y[i].value);
  const p = a.firstChild, q = b.firstChild;
  if (p && q && !p.nextSibling && !q.nextSibling && p.nodeType === 3 && q.nodeType === 3) { p.data = q.data; return; }
  patchKids(a, b, mark);
}
function patchKids(a, b, mark) {
  const next = [...b.childNodes], nk = keysOf(next), olds = [...a.childNodes], ok = keysOf(olds), keep = new Set(nk), keyOf = new Map(), byKey = new Map();
  olds.forEach((n, i) => { keyOf.set(n, ok[i]); if (ok[i]) byKey.set(ok[i], n); });
  let cur = a.firstChild;
  const drop = () => { const n = cur; cur = cur.nextSibling; n.remove(); };
  next.forEach((n, i) => {
    const k = nk[i]; let m = null;
    if (k) {
      m = byKey.get(k); if (m && m.nodeName !== n.nodeName) m = null;
      if (m) { while (cur && cur !== m && !(keyOf.get(cur) && keep.has(keyOf.get(cur)))) drop(); if (cur === m) cur = cur.nextSibling; else a.insertBefore(m, cur); }
    } else {
      while (cur && keyOf.get(cur) && !keep.has(keyOf.get(cur))) drop();
      if (cur && !keyOf.get(cur) && cur.nodeType === n.nodeType && cur.nodeName === n.nodeName) { m = cur; cur = cur.nextSibling; }
    }
    if (m) patchNode(m, n, mark);
    else { a.insertBefore(n, cur); if (mark && n.nodeType === 1) n.classList.add("new"); }
  });
  while (cur) drop();
}
// what you're looking at stays where it is on the screen when something opens or closes above it: the thing you clicked, else the card
// under the mouse, else (once you've scrolled) the card in the middle of the screen
let mouseAt = null;
document.addEventListener("pointermove", e => { mouseAt = e.pointerType === "mouse" ? [e.clientX, e.clientY] : null; }, { passive: true });
document.documentElement.addEventListener("pointerleave", () => { mouseAt = null; });
function holdSpot() {
  const main = $("main"), box = main.getBoundingClientRect(), at = p => [...document.querySelectorAll("#main .newsbox, #main .card, #main .line, #main .mini, #main .st, #panels")].filter(e => { const r = e.getBoundingClientRect(); return r.height && r.left <= p[0] && r.right >= p[0] && r.top <= p[1] && r.bottom >= p[1]; }).pop();
  let el = ui.clicked && ui.clicked.isConnected && ($("app").contains(ui.clicked)) ? ui.clicked : null;
  if (!el && mouseAt) el = at(mouseAt);
  if (!el && window.scrollY > 40) for (const f of [0.45, 0.6, 0.3]) if (el = at([box.left + box.width / 4, window.innerHeight * f])) break;
  const chain = []; for (let e = el; e && e.id !== "app"; e = e.parentElement) chain.push([e, e.getBoundingClientRect().top]);
  const low = (ui.still ? [] : [$("board")]).map(e => [e, e.getBoundingClientRect().top]);
  return () => {
    const c = chain.find(([e]) => e.isConnected && e.getClientRects().length);
    if (c) { const d = c[0].getBoundingClientRect().top - c[1]; if (Math.abs(d) >= 1) window.scrollBy({ top: d, behavior: "instant" }); }
    // whatever still moved (at the very top of the page) slides there instead of jumping
    if (!reduceMotion()) for (const [e, y] of low) { const d = y - e.getBoundingClientRect().top; if (Math.abs(d) > 2 && Math.abs(d) < 900 && !c) e.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.2,.7,.2,1)" }); }
  };
}
