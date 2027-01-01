// Google ads. Off until the AdSense ID at the top of index.html is filled in.
"use strict";

// =====================================================================
// ads: off until the google-adsense-account tag at the top of the page has an ID in it
// =====================================================================
// Full-screen ads (Google's Ad Placement API, which needs its own approval) come only when the player clicks to move on: at the start of
// every game, and after every 10 years. In a game with friends the ad comes before the lobby, never while the shared clock runs.
// If no ad is ready, or a blocker stopped it, the game carries on without one.
// Add ?adtest to the address to see Google's fake ads before you have an ID.
const ADS = {
  id: ((document.querySelector('meta[name="google-adsense-account"]') || {}).content || "").trim(),
  slot: "",       // the ad unit number for the box on the ending page; empty means no box
  age: "1",       // tells Google who plays: 1 children, 2 teens, 0 not set. With 1, ads aren't picked from what a player does online
  test: /[?&]adtest\b/.test(location.search),
  ready: false, failed: false, busy: false, showing: false,
};
const AD_YEARS = 10;
if (ADS.test && !ADS.id) ADS.id = "ca-pub-0000000000000000";
const adsOn = () => /^ca-pub-\d{16}$/.test(ADS.id);
const adPush = o => (window.adsbygoogle = window.adsbygoogle || []).push(o);
function loadAds() {
  if (!adsOn()) return;
  const s = document.createElement("script");
  s.async = true; s.crossOrigin = "anonymous"; s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + ADS.id;
  s.setAttribute("data-ad-frequency-hint", "30s");
  if (ADS.age !== "0") s.setAttribute("data-tag-for-age-treatment", ADS.age);
  if (ADS.test) s.setAttribute("data-adbreak-test", "on");
  s.onerror = () => { ADS.failed = true; };   // blocked, or offline
  document.head.appendChild(s);
  adPush({ preloadAdBreaks: "on", sound: "off", onReady: () => { ADS.ready = true; } });
}
// show an ad if there is one, then go on. go() always runs, and only once
function adThen(type, name, go) {
  if (ADS.busy) return;
  if (!adsOn() || ADS.failed) return go();
  if (!ADS.ready) {   // someone who starts right after the page opens: give Google 2 seconds to load
    ADS.busy = true; const t0 = performance.now(), h = setInterval(() => {
      if (!ADS.ready && !ADS.failed && performance.now() - t0 < 2000) return;
      clearInterval(h); ADS.busy = false; ADS.ready ? adThen(type, name, go) : go();
    }, 100);
    return;
  }
  let done = false, wait = 0;
  const finish = () => { if (done) return; done = true; clearTimeout(wait); ADS.busy = false; go(); };
  ADS.busy = true; wait = setTimeout(finish, 3000);   // Google never answered
  try { adPush({ type, name, beforeAd: () => { clearTimeout(wait); ADS.showing = true; }, afterAd: () => { ADS.showing = false; }, adBreakDone: () => { ADS.showing = false; finish(); } }); } catch (e) { finish(); }
}
const adBreakDue = () => adsOn() && ADS.ready && !G.room && !G.over && !ui.modal && G.t > 0 && G.t % (AD_YEARS * 12) === 0;
function breakLayer() {
  const you = netWorth(), robo = roboValue(), y = G.t / 12;
  return `<div class="lay" role="dialog" aria-modal="true" aria-labelledby="brkH"><div class="ev"><div class="tag">Year ${y} of ${gameLen() / 12} is done</div>
    <h2 id="brkH">${y} Years Down</h2>
    <p>You're ${money(Math.abs(you - robo))} ${you >= robo ? "ahead of" : "behind"} Robo. The clock is stopped until you go on.</p>
    <div class="endgrid"><div><label>You</label><b>${money(you)}</b></div><div><label>Robo</label><b>${money(robo)}</b></div></div>
    <div class="btns"><button class="btn dark" data-a="brkgo">start year ${y + 1}</button></div>
    <p class="note">A short ad may play first.</p></div></div>`;
}
const adBox = () => adsOn() && ADS.slot ? `<div class="adbox"><span>Advertisement</span><ins class="adsbygoogle" data-ad-client="${ADS.id}" data-ad-slot="${ADS.slot}" data-ad-format="auto" data-full-width-responsive="true"${ADS.age !== "0" ? ` data-tag-for-age-treatment="${ADS.age}"` : ""}${ADS.test ? ' data-adtest="on"' : ""}></ins></div>` : "";
function fillAdBox() { const el = document.querySelector("#layer .adbox .adsbygoogle:not([data-asked])"); if (el) { el.setAttribute("data-asked", ""); try { adPush({}); } catch (e) { } } }
