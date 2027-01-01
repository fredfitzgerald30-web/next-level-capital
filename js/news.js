// World news that reacts to real prices, and the stories that come out before a price moves.
"use strict";

// ---------- world news: made-up stories that react to what the real data did ----------
// No real events, people, places or dates here (real conflicts are in world.js). One headline every 3 months, picked from the biggest real move in
// that month's prices (the market, a commodity, a coin or one company), so the headline lands on the same tick
// as the move and the investments it names show "In the news". Every 6 to 8 months a major event, picked from
// the biggest move of the last 3 months. These headlines never look ahead: they say what just happened. News that comes out before a
// price moves is separate (stories to watch, below).
const NEWS = {
  crash: { tag: "Markets", tone: "dn", v: [
    ["Stocks plunge as worried investors rush for the exits", "Prices fell across the board. Selling in a panic locks in the loss; patient investors have usually recovered."],
    ["Panic grips trading floors as shares tumble", "Big drops are scary, but every past crash has eventually been made back. Robo isn't selling."],
    ["A big bank reports heavy losses, and stocks tumble", "Trouble at one lender made investors fear for the rest, so they sold almost everything."],
  ] },
  drop: { tag: "Markets", tone: "dn", v: [
    ["Stocks slip as factory orders fall", "Fewer orders can mean smaller profits ahead, so investors paid less for shares."],
    ["Shares fall after a run of weak jobs reports", "Fewer new jobs hints that the economy is slowing down."],
    ["Investors turn cautious and stocks lose ground", "Nothing dramatic happened; buyers simply got more careful. Many down stretches are like this."],
    ["Stocks dip as new taxes on imports start a trade fight", "Trade fights make goods cost more and can squeeze company profits."],
  ] },
  rally: { tag: "Markets", tone: "up", v: [
    ["Stocks surge as buyers rush back in", "Some of the best days come right after the worst ones. Investors who sold missed this."],
    ["A huge rally lifts nearly every corner of the market", "When stocks jump this fast, only the investors who stayed in get the whole gain."],
  ] },
  rise: { tag: "Markets", tone: "up", v: [
    ["Strong company profits push stocks higher", "Over long stretches, share prices follow profits."],
    ["Hiring picks up and shares climb", "More jobs means more spending, which helps companies sell more."],
    ["Stocks rise on hopes for cheaper borrowing", "Lower interest rates make it cheaper for companies to grow."],
  ] },
  high: { tag: "Markets", tone: "up", v: [
    ["Stocks close at an all-time high", "Highs can feel risky, but over long stretches the market has set new ones again and again."],
    ["The stock market climbs to a new record", "Investors who held through the rough patches are now ahead."],
  ] },
  fear: { tag: "Markets", tone: "dn", v: [
    ["The market's fear gauge spikes", "The VIX measures how jumpy traders are. When it's high, prices swing harder and options cost more."],
    ["Traders brace for wild swings", "Nervous markets move fast in both directions. Options are expensive right now."],
  ] },
  oilUp: { tag: "Energy", tone: "up", v: [
    ["Oil jumps after a pipeline fire overseas", "Less oil reaching buyers means higher prices for gas and heating."],
    ["Oil climbs as big producers agree to pump less", "When the biggest producers cut back, every barrel costs more."],
    ["A busy driving season pushes oil higher", "More travel means more demand for fuel."],
  ] },
  oilDn: { tag: "Energy", tone: "dn", v: [
    ["Oil slides as new wells flood the market", "More supply than buyers want pushes prices down. Cheaper gas is good news for shoppers."],
    ["Oil drops as producers pump at full speed", "A price war between producers can drive oil down fast."],
    ["Oil sinks on fears that factories will slow", "Factories and trucks burn fuel; when they slow, demand falls."],
  ] },
  gasUp: { tag: "Energy", tone: "up", v: [["Natural gas spikes in a bitter cold snap", "Gas heats homes and runs power plants, so cold weather sends it soaring."], ["Natural gas jumps as storage tanks run low", "Less gas in reserve means buyers pay up for every delivery."]] },
  gasDn: { tag: "Energy", tone: "dn", v: [["A mild winter sends natural gas prices down", "Warm weather means less heating and full storage tanks."], ["Natural gas slides as new wells come online", "More supply pushes prices down, and power bills follow."]] },
  goldUp: { tag: "Metals", tone: "up", v: [["Nervous investors pile into gold", "Gold pays nothing, but people trust it when everything else feels shaky."], ["Gold shines as worries about the economy grow", "Gold often rises when investors are scared."]] },
  goldDn: { tag: "Metals", tone: "dn", v: [["Gold slumps as investors chase riskier bets", "When people feel confident, they swap gold for stocks."], ["Gold loses its shine as the economy looks steadier", "Gold tends to fall when fear fades."]] },
  cuUp: { tag: "Metals", tone: "up", v: [["Copper rises as factories run flat out", "Copper goes into wires, motors and buildings, so it tracks how busy the world is."], ["Copper climbs on a wave of new building projects", "Big building projects soak up metal."]] },
  cuDn: { tag: "Metals", tone: "dn", v: [["Copper slides as building slows", "Fewer new buildings and cars means less demand for metal."], ["Copper slips as car factories cut back", "When factories slow, the metals they use get cheaper."]] },
  cropUp: { tag: "Farms", tone: "up", v: [
    ["{X} prices jump after a drought in farm country", "A small harvest means buyers compete for what's left."],
    ["{X} prices soar as a disease spreads through farms", "Sick crops and herds mean less to sell, so prices rise."],
    ["Storms batter farms, and {x} prices climb", "Weather is the biggest driver of food prices."],
  ] },
  cropDn: { tag: "Farms", tone: "dn", v: [
    ["{X} prices fall as farms produce more than buyers need", "A big harvest or a bigger herd means extra supply, and prices drop."],
    ["{X} prices slump as farmers expand", "High prices last season convinced farmers to produce more. Now there's too much."],
  ] },
  ratesUp: { tag: "Rates", tone: "up", v: [
    ["Interest rates climb as the central bank gets tougher on prices", "Savings accounts and CDs pay more now, but older bonds lose value."],
    ["Borrowing gets more expensive", "Higher rates cost borrowers and reward savers. Bond prices fall when rates rise."],
  ] },
  ratesDn: { tag: "Rates", tone: "dn", v: [
    ["The central bank cuts interest rates to help the economy", "Cheaper loans help companies and homebuyers. Savers earn less, and bond prices rise."],
    ["Interest rates fall to make borrowing cheaper", "Bond prices go up when rates go down."],
  ] },
  infl: { tag: "Prices", tone: "dn", v: [
    ["Shoppers feel the pinch as prices keep climbing", "Inflation means each dollar buys less. Cash that sits still loses value."],
    ["Grocery and gas bills climb again", "When prices rise fast, your money has to grow faster just to keep up."],
  ] },
  defl: { tag: "Prices", tone: "", v: [["Store prices are falling", "Falling prices sound nice, but they often mean shoppers are holding back."]] },
  homesUp: { tag: "Housing", tone: "up", v: [["Home prices boom as buyers line up at open houses", "Prices that rise this fast can also fall. Ask whether rents keep up."], ["Bidding wars break out over houses for sale", "When buyers outnumber sellers, prices climb fast."]] },
  homesDn: { tag: "Housing", tone: "dn", v: [["Home prices fall as more owners try to sell", "Owners with big mortgages feel falling prices the most."], ["Houses sit unsold for months", "When buyers disappear, sellers have to cut their prices."]] },
  slump: { tag: "Economy", tone: "dn", v: [["Economists warn the economy is shrinking", "Companies are cutting jobs. An emergency fund matters most at times like this."]] },
  growth: { tag: "Economy", tone: "up", v: [["The economy is growing again", "Recoveries often start before anyone is sure they have."]] },
  coinUp: { tag: "Crypto", tone: "up", v: [["Digital coins soar in a buying frenzy", "Crypto can double in weeks and halve just as fast."], ["A big payments company says it will accept digital coins", "News like this can send coin prices flying, for a while."]] },
  coinDn: { tag: "Crypto", tone: "dn", v: [["Crypto crashes as buyers rush to cash out", "Coins have no profits behind them, so prices can fall a long way."], ["Regulators crack down on crypto trading", "Rules can change overnight, and coin prices react hard."]] },
  coUp: { tag: "Companies", tone: "up", v: [
    ["{X} beats its sales forecast", "Its shares jumped {p} this month. Prices react to news fast, often before most people have read it."],
    ["{X} lands a giant new contract", "The stock rose {p}. Surprises move prices; news everyone expected is usually already in the price."],
    ["{X} raises its profit outlook", "The company expects to earn more than it said before, and the shares climbed {p}."],
    ["{X} gets a buyout offer", "Another company wants to buy it at a higher price, so the stock jumped {p}."],
    ["Profits at {X} beat every estimate", "The company earned far more than expected, and its stock rose {p}."],
  ] },
  coDn: { tag: "Companies", tone: "dn", v: [
    ["{X} misses its profit target", "Its shares fell {p} this month. When profits disappoint, prices drop fast."],
    ["{X} cuts its sales forecast", "Lower sales ahead means a lower price today. The stock dropped {p}."],
    ["The boss of {X} quits without warning", "Investors hate surprises at the top. The shares slid {p}."],
    ["{X} loses its biggest customer", "Losing that much business hurts future profits. The stock fell {p}."],
    ["{X} is hit with a huge lawsuit", "Lawsuits can drag on for years and cost a fortune. The shares fell {p}."],
  ] },
  metalUp: { tag: "Metals", tone: "up", v: [["{X} prices jump as supplies run short", "When supply can't keep up with demand, prices climb fast."], ["{X} climbs as factories and builders order more", "Raw materials rise and fall with how busy factories and builders are."]] },
  metalDn: { tag: "Metals", tone: "dn", v: [["{X} prices slide as orders dry up", "Less building and manufacturing means less demand for raw materials."], ["{X} slumps as new supply floods the market", "When new mines and mills open, prices often fall."]] },
  fuelUp: { tag: "Energy", tone: "up", v: [["{X} prices jump as power plants scramble for fuel", "Power plants need a steady supply, and a shortage sends prices up fast."]] },
  fuelDn: { tag: "Energy", tone: "dn", v: [["{X} prices fall as power plants burn less", "Less demand for electricity means less fuel burned."]] },
  ipo: { tag: "Companies", tone: "up", v: [
    ["{X} goes public", "A company going public sells shares to anyone for the first time. It now trades in Company Stocks."],
    ["Shares of {X} start trading on the stock market", "Before a listing, only insiders and private investors could own it. Now anyone can buy it in Company Stocks."],
  ] },
  dealsUp: { tag: "Wall Street", tone: "up", v: [
    ["Wall Street's deal-making machine is roaring", "Hot markets bring more listings and mergers. Investment banks earn fat fees, and pre-IPO deals and private funds pay out best in markets like this."],
    ["Companies line up to go public as stocks climb", "Rising prices tempt companies to sell shares. Banks that arrange the deals have their best years."],
  ] },
  dealsDn: { tag: "Wall Street", tone: "dn", v: [
    ["Deal-making freezes on Wall Street", "Nervous markets mean fewer listings and mergers. Investment banks earn less, and private deals pay out less."],
    ["Companies put off going public until markets calm down", "Nobody wants to sell shares into a falling market, so bankers sit idle."],
  ] },
  hqUp: { tag: "Hedge funds", tone: "up", v: [["Computer-driven funds that follow trends cash in", "Trend followers ride whatever is moving. They often do best when markets make big, steady moves, up or down."]] },
  hqDn: { tag: "Hedge funds", tone: "dn", v: [["Trend-following funds get whipsawed", "When markets reverse suddenly, funds that follow trends get caught on the wrong side."]] },
  hlUp: { tag: "Hedge funds", tone: "up", v: [["Stock-picking hedge funds have a banner month", "Long/short funds own the strongest stocks and bet against the market. This month their picks won big."]] },
  hlDn: { tag: "Hedge funds", tone: "dn", v: [["A crowded hedge fund bet on hot stocks goes wrong", "When the market's favorite stocks fall together, the funds that all own them get hurt."]] },
  hmUp: { tag: "Hedge funds", tone: "up", v: [["Global macro funds win big on rates, gold and oil", "Macro funds bet on the big picture: interest rates, commodities and whole markets."]] },
  hmDn: { tag: "Hedge funds", tone: "dn", v: [["Macro funds stumble as rates and oil change direction", "Big-picture bets can go wrong fast when the economy turns."]] },
  hvDn: { tag: "Hedge funds", tone: "dn", v: [["Funds that sell crash insurance take a beating", "Selling insurance pays a little every month, until the market drops and the bill comes due."]] },
  world: { tag: "World", tone: "", v: [
    ["Two big trading partners sign a shipping deal", "Cheaper shipping can mean lower prices on imported goods."],
    ["A new phone launches to lines around the block", "One hit product can make a company's whole year."],
    ["Lawmakers debate a bigger tax break for retirement savings", "Retirement accounts let investments grow without a tax bill every year."],
    ["The longest bridge ever built opens to traffic", "Big building projects use a lot of steel, copper and concrete."],
    ["Electric buses take over city streets", "New technology creates winners and losers among companies."],
    ["A streaming show breaks viewing records", "Entertainment companies live on their hits."],
    ["Several states raise their minimum wage", "Higher pay means more spending, but higher costs for businesses."],
    ["Scientists unveil a battery that charges in minutes", "Breakthroughs can take years to show up in profits, if they ever do."],
    ["An airline strike strands travelers", "A strike can dent a company's profits for a few months."],
    ["Beach towns report a record tourist season", "Travel spending is a sign that people feel good about money."],
    ["Hackers knock a big online store offline for a day", "Companies spend more every year protecting themselves online."],
    ["Self-driving trucks begin road tests", "New tech can shake up whole industries."],
    ["A sports final draws the biggest audience ever", "Advertisers pay a lot to reach that many people at once."],
    ["Robots join the night shift at a giant warehouse", "Machines that do more of the work can raise company profits."],
    ["An election comes and goes, and markets shrug", "Elections make headlines, but they rarely change the market's long-term path."],
    ["A heat wave strains the power grid", "Power companies sell more electricity when everyone runs the air conditioning."],
    ["A new medicine wins approval after years of trials", "Drug makers spend billions on research; one approval can pay for it all."],
    ["Fast-food chains add plant-based burgers to their menus", "Shifts in what people eat show up in crop and livestock prices over time."],
    ["A toy maker celebrates 100 years in business", "Old companies survive by changing with the times."],
  ] },
};
// major events: bigger stories, every 6 to 8 months
const MAJOR = {
  crash: { tone: "dn", v: [
    ["Markets in turmoil as a financial panic spreads", "Banks and investors are scrambling, and prices have fallen hard. Nobody knows where the bottom is."],
    ["A global sell-off wipes trillions off stock values", "Markets have always recovered from crashes, but it can take years. How much risk can you stomach?"],
  ] },
  boom: { tone: "up", v: [
    ["Stocks soar in a roaring bull market", "Everyone seems to be getting rich in the market. Booms like this don't last forever."],
    ["A new technology boom sends stocks flying", "Exciting new industries can create big winners, and big bubbles."],
  ] },
  slump: { tone: "dn", v: [["The economy falls into a recession", "Businesses are cutting jobs and spending. Layoffs are more likely, so keep an emergency fund."]] },
  growth: { tone: "up", v: [["The recession is officially over", "The economy is growing again. Markets often recover before the headlines do."]] },
  oilUp: { tone: "up", v: [["Energy shock: oil prices soar", "Fuel costs ripple through everything from airline tickets to groceries."]] },
  oilDn: { tone: "dn", v: [["Oil prices collapse as the world is flooded with supply", "Cheap energy helps drivers and factories, but energy companies suffer."]] },
  ratesUp: { tone: "up", v: [["The central bank hikes rates hard to fight rising prices", "Borrowing gets expensive fast. Bonds and home prices feel it first."]] },
  ratesDn: { tone: "dn", v: [["The central bank slashes interest rates in an emergency move", "Cheap money is meant to keep the economy going. Savings accounts will pay almost nothing."]] },
  infl: { tone: "dn", v: [["Inflation surges to levels few people have seen", "Prices are rising fast. Money sitting in cash loses value every month."]] },
  homesUp: { tone: "up", v: [["A housing frenzy grips the country", "Buyers are paying record prices. Booms built on borrowed money can end badly."]] },
  homesDn: { tone: "dn", v: [["The housing market cracks", "Home prices are falling, and many owners now owe more than their homes are worth."]] },
  cropUp: { tone: "up", v: [["A massive drought scorches farm country", "{X} and other farm prices jump as harvests shrink."]] },
  cropDn: { tone: "dn", v: [["Bumper harvests crush farm prices", "{X} prices plunge as farmers produce far more than the world needs."]] },
  goldUp: { tone: "up", v: [["Gold rush: investors stampede into gold", "When fear runs high, gold is where people hide."]] },
  goldDn: { tone: "dn", v: [["Gold crashes as fear fades", "Investors are dumping gold for things that pay interest or grow."]] },
  coinUp: { tone: "up", v: [["Crypto mania: digital coins explode in price", "Some coins have multiplied in months. Manias can reverse just as fast."]] },
  coinDn: { tone: "dn", v: [["A crypto crash wipes out coin investors", "Coins have lost most of their value. Only invest what you can afford to lose."]] },
  world: { tone: "", v: [
    ["A powerful earthquake shakes a major port city", "Rebuilding will take years. Builders and insurers are busy."],
    ["A global internet outage knocks banks offline for a day", "Nobody could pay with a card for hours. Keep a little cash handy."],
    ["World leaders sign a sweeping climate agreement", "New rules could shift money from old energy toward clean power."],
    ["A record hurricane season batters the coast", "Storms destroy homes and crops, and insurance costs climb."],
    ["Two giant airlines agree to merge", "Fewer competitors can mean higher ticket prices."],
    ["A huge solar storm knocks out satellites", "GPS and phone networks stumble for a week."],
    ["Scientists announce a breakthrough cancer treatment", "Medical breakthroughs can lift drug makers for years."],
    ["A cyberattack shuts down the power grid in several cities", "Utilities promise upgrades, and that costs money."],
    ["A sweeping trade deal cuts taxes on imports", "Cheaper imports help shoppers; some factories face more competition."],
  ] },
};
// which investments a story is about: their cards show "In the news" while it's the latest headline
// ids starting with @ are whole cards (@realestate is the Real Estate card)
const MKT_IDS = ["SPX", "L2X", "L3X", "INV", "@options"], RATE_IDS = ["BOND", "SAV", "@cd", "@realestate", "@leverage"], DEAL_IDS = ["@preipo", "@funds", "@wallst"];
const NEWS_IDS = { crash: MKT_IDS, drop: MKT_IDS, rally: MKT_IDS, rise: MKT_IDS, high: MKT_IDS, boom: MKT_IDS,
  fear: ["@options", "INV", "@wallst"], slump: ["SPX", "INV", "@realestate"], growth: ["SPX", "@realestate"],
  oilUp: ["OIL"], oilDn: ["OIL"], gasUp: ["NATGAS"], gasDn: ["NATGAS"], goldUp: ["GOLD"], goldDn: ["GOLD"], cuUp: ["COPPER"], cuDn: ["COPPER"],
  ratesUp: RATE_IDS, ratesDn: RATE_IDS, infl: ["SAV", "@cd", "GOLD"], defl: ["SAV"], homesUp: ["@realestate"], homesDn: ["@realestate"],
  ipo: ["@preipo"], dealsUp: DEAL_IDS, dealsDn: DEAL_IDS, hqUp: ["@wallst"], hqDn: ["@wallst"], hlUp: ["@wallst"], hlDn: ["@wallst"], hmUp: ["@wallst"], hmDn: ["@wallst"], hvDn: ["@wallst", "@options"] };
function newsIds(key, fill) {
  if (/^coin/.test(key)) return idsIn("crypto");
  return (fill.id ? [fill.id] : []).concat(NEWS_IDS[key] || []);
}
const NEWS_CROPS = { CORN: "Corn", WHEAT: "Wheat", SOY: "Soybean", RICE: "Rice", OATS: "Oat", BARLEY: "Barley", SORG: "Sorghum", PEANUT: "Peanut", COFFEE: "Coffee", COCOA: "Cocoa", SUGAR: "Sugar", COTTON: "Cotton", OJ: "Orange juice", TEA: "Tea", PALM: "Palm oil", BEEF: "Beef", PORK: "Hog", CHICKEN: "Chicken", LAMB: "Lamb", MILK: "Milk" };
const NEWS_METALS = { SILVER: "Silver", PLAT: "Platinum", PALLA: "Palladium", ALUM: "Aluminum", NICKEL: "Nickel", ZINC: "Zinc", TIN: "Tin", IRON: "Iron ore", COBALT: "Cobalt", LUMBER: "Lumber" };
const NEWS_FUELS = { COAL: "Coal", URAN: "Uranium" };
const HEDGE_NEWS = [["QNT", "hq"], ["HLS", "hl"], ["HMAC", "hm"], ["HVOL", "hv"]];
// how things moved over the last w months, ending at month i (never looks ahead)
function newsSignals(i, w) {
  const ch = id => { const s = S[id], a = Math.max(0, i - w); return s && s[i] != null && s[a] ? s[i] / s[a] - 1 : 0; };
  let top = 0; for (let k = 0; k < i; k++) if (S.SPX[k] > top) top = S.SPX[k];
  let peak = 0; for (let k = Math.max(0, i - 24); k <= i; k++) peak = Math.max(peak, S.SPX[k]);
  let vix = 0, enter = false, exit = false;
  for (let k = Math.max(1, i - w + 1); k <= i; k++) { vix = Math.max(vix, S.VIX[k]); if (inRecession(k) && !inRecession(k - 1)) enter = true; if (!inRecession(k) && inRecession(k - 1)) exit = true; }
  const biggest = set => { let b = null; for (const id in set) { const r = ch(id); if (!b || Math.abs(r) > Math.abs(b[1])) b = [id, r]; } return b; };
  const crop = biggest(NEWS_CROPS), metal = biggest(NEWS_METALS), fuel = biggest(NEWS_FUELS);
  let hy = 0, hn = 0; for (const c0 of CITIES) { const s = S[c0.id]; if (s[i] != null && s[i - 12]) { hy += s[i] / s[i - 12] - 1; hn++; } }
  return {
    spx: ch("SPX"), dd: S.SPX[i] / peak - 1, high: S.SPX[i] > top, vix, enter, exit, crop, metal, fuel,
    hedge: HEDGE_NEWS.map(([nav, k]) => [k, ch(nav)]), deals: i >= 12 ? dealFlow(i) : 1,
    oil: ch("OIL"), gas: ch("NATGAS"), gold: ch("GOLD"), cu: ch("COPPER"), dy: S.Y10[i] - S.Y10[Math.max(0, i - w)],
    infl: S.CPI[i - 12] ? S.CPI[i] / S.CPI[i - 12] - 1 : 0, homes: hn ? hy / hn : 0,
    coin: available("C_BTC", Math.max(0, i - w)) ? ch("C_BTC") : 0,   // from the data alone, so everyone in a room gets the same news
  };
}
function worldNews(i) {
  const mem = G.newsMem || (G.newsMem = {}), rnd = rng(G.seed * 31 + G.t * 977 + 13);
  rnd(); rnd();   // the first values of this generator move little between neighbouring months
  if (mem.nextMajor == null) mem.nextMajor = 6 + Math.floor(rnd() * 3);
  const major = G.t > 0 && G.t >= mem.nextMajor;
  if (!major && G.t % 3) return;
  const c = [], since = key => G.t - (mem["at_" + key] == null ? -999 : mem["at_" + key]);
  let pick;
  if (major) {
    const x = newsSignals(i, 3), add = (score, key, fill) => { if (score >= 1 && since("M" + key) >= 18) c.push([score, key, fill || {}]); };
    add(Math.max(-x.spx / 0.10, x.dd <= -0.2 ? 1.5 : 0), "crash"); add(x.spx / 0.10, "boom");
    if (x.enter) add(2.5, "slump"); if (x.exit) add(1.6, "growth");
    add(x.oil / 0.25, "oilUp"); add(-x.oil / 0.25, "oilDn");
    add(x.dy / 0.6, "ratesUp"); add(-x.dy / 0.6, "ratesDn");
    add(x.infl / 0.05, "infl"); add(x.homes / 0.15, "homesUp"); add(-x.homes / 0.1, "homesDn");
    if (x.crop) add(Math.abs(x.crop[1]) / 0.4 * 0.9, x.crop[1] > 0 ? "cropUp" : "cropDn", { X: NEWS_CROPS[x.crop[0]], id: x.crop[0] });
    add(x.gold / 0.12, "goldUp"); add(-x.gold / 0.12, "goldDn");
    add(x.coin / 0.6, "coinUp"); add(-x.coin / 0.4, "coinDn");
    c.sort((a, b) => b[0] - a[0]);
    pick = c[0] || [1, "world", {}];
    mem.lastMajor = G.t; mem.nextMajor = G.t + 6 + Math.floor(rnd() * 3);
  } else {
    // the same kind of story waits a while before running again; big market swings wait less
    const gap = key => /^(crash|rally|slump|growth)$/.test(key) ? 3 : /^(co[UD]|ipo)/.test(key) ? 0 : /^(h[qlmv]|deals)/.test(key) ? 12 : 9;
    const add = (score, key, fill) => { if (score >= 1 && since(key) >= gap(key)) c.push([score, key, fill || {}]); };
    // prices: this month's move, so the headline and the price change land together; rates and the economy: the last 3 months
    const x = newsSignals(i, 1), q = newsSignals(i, 3);
    add(-x.spx / 0.07 * 1.3, "crash"); add(x.spx > -0.07 ? -x.spx / 0.025 : 0, "drop");
    add(x.spx / 0.06 * 1.2, "rally"); add(x.spx < 0.06 ? x.spx / 0.025 : 0, "rise");
    if (x.high && x.spx > 0) add(1.1, "high");
    if (x.vix >= 35) add(1.4, "fear");
    add(x.oil / 0.12, "oilUp"); add(-x.oil / 0.12, "oilDn"); add(x.gas / 0.18, "gasUp"); add(-x.gas / 0.18, "gasDn");
    add(x.gold / 0.05, "goldUp"); add(-x.gold / 0.05, "goldDn"); add(x.cu / 0.07, "cuUp"); add(-x.cu / 0.07, "cuDn");
    if (x.crop) { const nm = NEWS_CROPS[x.crop[0]]; add(Math.abs(x.crop[1]) / 0.1 * 0.9, x.crop[1] > 0 ? "cropUp" : "cropDn", { X: nm, x: nm.toLowerCase(), id: x.crop[0] }); }
    add(q.dy / 0.4, "ratesUp"); add(-q.dy / 0.4, "ratesDn");
    add(q.infl / 0.04, "infl"); if (q.infl < 0) add(1.1, "defl");
    add(q.homes / 0.12, "homesUp"); add(-q.homes / 0.07, "homesDn");
    if (q.enter) add(2.6, "slump"); if (q.exit) add(1.3, "growth");
    add(x.coin / 0.3, "coinUp"); add(-x.coin / 0.25, "coinDn");
    if (x.metal) { const nm = NEWS_METALS[x.metal[0]]; add(Math.abs(x.metal[1]) / 0.12 * 0.9, x.metal[1] > 0 ? "metalUp" : "metalDn", { X: nm, id: x.metal[0] }); }
    if (x.fuel) { const nm = NEWS_FUELS[x.fuel[0]]; add(Math.abs(x.fuel[1]) / 0.15 * 0.9, x.fuel[1] > 0 ? "fuelUp" : "fuelDn", { X: nm, id: x.fuel[0] }); }
    // Wall Street: the deal climate (what the investment bank stake pays on) and the hedge funds' biggest month
    add(q.deals >= 1.6 ? 1.4 : 0, "dealsUp"); add(q.deals < 0.5 ? 1.5 : 0, "dealsDn");   // "Booming" on the investment bank's tile starts at the same 1.6
    for (const [k, r] of x.hedge) { if (k !== "hv") add(r / 0.045 * 0.9, k + "Up"); add(-r / 0.045 * 0.9, k + "Dn"); }   // the insurance seller's good months are too small to be news
    // a company in this game's cast that started trading since the last headline
    if (G.t >= OPP.stocks.at) for (const id of idsIn("stocks")) { const f = firstIdx(id); if (f > G.start && f > i - 3 && f <= i) add(2, "ipo", { X: INSTR[id].name, id }); }
    // one company: the stock with the biggest move this month, at most every 6 months, and a different company each time for 2 years
    if (G.t >= OPP.stocks.at && since("co") >= 6) {
      let best = null;
      for (const id of idsIn("stocks")) { const a = px(id, i - 1), b = px(id, i); if (a && b && since("co_" + id) >= 24 && (!best || Math.abs(b / a - 1) > Math.abs(best[1]))) best = [id, b / a - 1]; }
      if (best) add(Math.abs(best[1]) / 0.15, best[1] > 0 ? "coUp" : "coDn", { X: INSTR[best[0]].name, p: Math.round(Math.abs(best[1]) * 100) + "%", id: best[0] });
    }
    c.sort((a, b) => b[0] - a[0]);
    pick = c[0] || [1, "world", {}];
  }
  const [, key, fill] = pick, set = (major ? MAJOR : NEWS)[key], ukey = (major ? "M" : "") + key;
  // never repeat a story until the others in its set have run
  const used = mem["used_" + ukey] || [];
  let pool = set.v.map((_, k) => k).filter(k => !used.includes(k));
  if (!pool.length) { used.length = 0; pool = set.v.map((_, k) => k); }
  const k = pool[Math.floor(rnd() * pool.length)]; used.push(k); mem["used_" + ukey] = used;
  const fillIn = t => t.replace(/\{X\}/g, fill.X || "").replace(/\{x\}/g, fill.x || "").replace(/\{p\}/g, fill.p || "");
  const h = fillIn(set.v[k][0]), storm = major && key === "world" && /hurricane|earthquake/i.test(h);
  if (storm) mem.storm = G.t;   // rental houses get storm damage more often for the next 6 months (lifeEvent)
  G.news.unshift({ t: G.t, i, tag: major ? "Major event" : set.tag, tone: set.tone, major, h, d: fillIn(set.v[k][1]), ids: storm ? ["@realestate"] : newsIds(key, fill) });
  if (G.news.length > 24) G.news.length = 24;
  if (key !== "world") for (const id of newsIds(key, fill)) if (INSTR[id] && (canBet(id) || INSTR[id].group === "stocks")) { const a = G.heads[id] || (G.heads[id] = []); a.unshift({ t: G.t, h, tone: set.tone }); if (a.length > 8) a.length = 8; }
  mem["at_" + ukey] = G.t; if (/^co[UD]/.test(key)) mem.at_co = mem["at_co_" + fill.id] = G.t;
}

// ---------- stories to watch: news that comes out before the price moves ----------
// Three slots: a company, a commodity or coin, and one big-picture story (the market, interest rates or a city's homes). The words are
// made up, but every price move is the one the game already had: a story never changes a price. Each is written by looking ahead at the
// real move and then getting it right or wrong on purpose. How often it's right depends on who wrote it, and which outlet to trust is
// shuffled every game. All of it comes from the seed and the month, never from what a player owns, so a room reads the same stories.
const OUTLETS = { post: "The Penny Post", whis: "Street Whispers", tv: "Big Board Tonight", firm: "Company statement" };
const TRUST = [0.62, 0.54, 0.42], TRUST_FIRM = 0.5;   // one outlet is right the most, one is a little better than a coin flip, one is wrong more often than right
const CHECK_RIGHT = 0.58, CHECKS = 3;   // a check is a second opinion, not the answer; 3 every payday, and they don't pile up
const SLOTS = ["co", "cmd", "big"];
const BIG = { mkt: { len: 6, min: 0.03, opp: "index", id: "SPX" }, rate: { len: 6, min: 0.25, opp: "bonds", id: "BOND" }, home: { len: 12, min: 0.03, opp: "realestate" } };
const SHORT_LEN = 3, SHORT_MIN = { co: 0.05, cmd: 0.04, coin: 0.12 };
function trustOf(src) {
  if (src === "firm") return TRUST_FIRM;
  const r = rng(G.seed * 71 + 909), a = ["post", "whis", "tv"]; r(); r(); r();
  for (let k = 2; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; }
  return TRUST[a.indexOf(src)];
}
const STORY_NAME = { ...NEWS_CROPS, ...NEWS_METALS, ...NEWS_FUELS, PORK: "Pork", OJ: "Orange", SALMON: "Salmon", OIL: "Oil", NATGAS: "Natural gas", GOLD: "Gold", COPPER: "Copper" };
const storyKind = id => { const g = INSTR[id].group; return g === "stocks" ? "co" : g === "crypto" ? "coin" : g === "crops" ? "farm" : g === "livestock" ? "herd" : id === "OIL" ? "oil" : id === "NATGAS" ? "gas" : g === "energy" ? "fuel" : ["GOLD", "SILVER", "PLAT", "PALLA"].includes(id) ? "gold" : "metal"; };
// each story: the headline, one line on why it could matter, what happened if it was right, and if it was wrong
const STORIES = {
  co: { tag: "Companies", up: [
    ["Early sales of {X}'s new product look strong", "Better sales can mean bigger profits, and a higher share price.", "The sales were as good as they looked.", "The early rush didn't last."],
    ["{X} is said to be close to a huge new contract", "One big customer can mean years of steady sales.", "The contract was signed.", "The customer picked someone else."],
    ["The bosses at {X} are buying its shares", "The people who run a company often know it best.", "They could see good news coming.", "Even bosses guess wrong."],
    ["{X} is hiring fast, workers say", "Companies usually hire when they expect more business.", "Business really was growing.", "The new hires cost more than they brought in."],
    ["Rumor: a bigger company wants to buy {X}", "Buyers usually pay more than today's price.", "The talk kept investors interested.", "No offer came."],
    ["{X} may be about to raise its prices", "Charging more lifts profits, if customers stay.", "Customers paid up.", "Customers went elsewhere."],
    ["A rival of {X} is falling behind", "When one company slips, another can win its customers.", "It won over the rival's customers.", "The rival bounced back."],
    ["Analysts expect a strong report from {X}", "Its next profit report is due soon.", "Profits beat what people expected.", "Profits came in below what people expected."],
  ], down: [
    ["{X}'s big launch may be running late", "A delay can cost a company months of sales.", "The launch was pushed back.", "It launched right on time."],
    ["The bosses at {X} are selling their shares", "They may know something, or they may just need the cash.", "Bad news followed.", "They just needed the cash."],
    ["{X} could lose its biggest customer", "Losing one big buyer can wipe out a year of growth.", "The customer left.", "The customer stayed."],
    ["Workers at {X} are talking about a strike", "A strike can shut a company down for weeks.", "The strike went ahead.", "They reached a deal."],
    ["Customers are complaining about {X}", "Unhappy customers can take their money elsewhere.", "Sales slipped.", "It fixed the problem fast."],
    ["A new rival is coming after {X}", "More competition can mean lower prices and smaller profits.", "The rival took customers away.", "Hardly anyone switched."],
    ["{X} is under investigation, a source says", "An investigation can end in a big fine, or in nothing.", "The investigation got bigger.", "It was cleared."],
    ["Analysts expect a weak report from {X}", "Its next profit report is due soon.", "Profits came in below what people expected.", "Profits beat what people expected."],
  ] },
  firm: { tag: "Companies", up: [
    ["“Our best year yet is ahead,” says {X}", "Companies rarely say anything bad about themselves.", "This time it was right.", "It spoke too soon."],
    ["{X} says it's “more excited than ever”", "Excitement isn't a number. Look for sales and profits.", "There was something to be excited about.", "Investors weren't as excited."],
    ["{X} promises “record growth” this season", "A promise isn't a result.", "It kept the promise.", "The growth didn't show up."],
    ["{X} calls its new plan “a game changer”", "Every company thinks its own plan is great.", "The plan is working.", "The plan got off to a bad start."],
    ["{X} tells investors to “expect good things”", "The people selling a story aren't always the ones to ask.", "Good things came.", "Good things didn't come."],
  ] },
  farm: { tag: "Farms", up: [
    ["Dry fields worry {x} farmers", "A small harvest means buyers compete for what's left.", "The drought spread.", "Rain came in time."],
    ["Bad weather could be heading for {x} farms", "Weather is the biggest driver of food prices.", "The storms hit the harvest.", "The storms missed the farms."],
    ["A plant disease turns up on {x} farms", "Sick crops mean less to sell.", "The disease spread.", "Farmers stopped it early."],
    ["A dock strike could hold up {x} shipments", "If ships can't unload, buyers pay more for what's already here.", "The ships sat in port.", "The dock workers reached a deal."],
  ], down: [
    ["It's perfect weather for {x} farmers", "A big harvest means more to sell, and lower prices.", "The harvest was huge.", "A late storm cut the harvest."],
    ["{X} farmers say they planted more this year", "More supply than buyers need pushes prices down.", "The extra crop flooded the market.", "Buyers wanted even more."],
    ["{X} warehouses are said to be nearly full", "Full warehouses mean buyers can wait for a better price.", "Sellers had to cut their prices.", "The warehouses emptied fast."],
  ] },
  herd: { tag: "Farms", up: [
    ["Sickness is reported on {x} farms", "Fewer healthy animals means less to sell.", "The disease spread.", "Vets stopped it early."],
    ["Feed is getting expensive for {x} farmers", "When feed costs more, farmers raise fewer animals.", "Farmers cut back.", "Feed got cheap again.", "feedUp"],
    ["Shoppers are buying more {x}, stores say", "More buyers means higher prices.", "Stores couldn't keep up.", "The rush didn't last."],
  ], down: [
    ["{X} farmers are raising more animals", "More supply means lower prices.", "The extra supply arrived.", "It wasn't enough to keep up with buyers."],
    ["Shoppers are switching away from {x}", "Fewer buyers means lower prices.", "Stores ordered less.", "The shoppers came back."],
    ["Feed is getting cheaper for {x} farmers", "Cheap feed lets farmers raise more animals.", "Farmers raised more.", "Farmers didn't raise any more.", "feedDown"],
  ] },
  oil: { tag: "Energy", up: [
    ["Big oil producers may agree to pump less", "When the biggest producers cut back, every barrel costs more.", "They agreed to cut back.", "The talks fell apart."],
    ["A storm is heading for the oil platforms", "Platforms shut down in a bad storm, and supply drops.", "The storm shut them down.", "The storm turned away."],
    ["Tension grows near a key oil shipping route", "If tankers can't get through, oil gets scarce.", "Tankers were held up.", "Things calmed down."],
  ], down: [
    ["New oil wells are about to open", "More supply than buyers want pushes prices down.", "The extra oil flooded the market.", "The wells opened late."],
    ["Oil producers hint they may pump more", "A race to pump the most can sink the price.", "They opened the taps.", "They left the taps where they were."],
    ["Drivers are cutting back, gas stations say", "Less driving means less demand for fuel.", "Demand dropped.", "The drivers came back within weeks."],
  ] },
  gas: { tag: "Energy", up: [
    ["Forecasters see extreme weather ahead", "Heating and air conditioning both burn natural gas.", "It arrived, and demand jumped.", "The weather stayed mild."],
    ["Natural gas storage is running low", "Less in reserve means buyers pay up for every delivery.", "Buyers rushed to fill up.", "New supply arrived in time."],
  ], down: [
    ["Mild weather is on the way, forecasters say", "Mild weather means less heating and cooling, so less gas gets burned.", "Less gas was needed.", "The forecast was wrong."],
    ["A big new natural gas field is starting up", "More supply pushes prices down.", "The new gas poured in.", "The field hit delays."],
  ] },
  fuel: { tag: "Energy", up: [
    ["Power plants are said to be short of {x}", "Plants need a steady supply, and a shortage sends prices up fast.", "The shortage was real.", "They had plenty."],
    ["A big {x} mine may have to close", "One closed mine can leave buyers scrambling.", "The mine closed.", "The mine stayed open."],
  ], down: [
    ["Power plants have more {x} than they need", "Full stockpiles mean fewer orders.", "They stopped buying.", "They burned through it."],
    ["A new {x} mine is about to open", "More supply pushes prices down.", "The mine opened.", "The opening was delayed."],
  ] },
  gold: { tag: "Metals", up: [
    ["Nervous investors are asking about {x}", "People often buy precious metals when they're scared.", "The worry grew.", "The worry passed."],
    ["Jewelers are stocking up on {x}", "More buyers for the same amount of metal lifts the price.", "They kept buying.", "They already had enough."],
    ["{X} mines are digging up less than planned", "Less metal to go around means higher prices.", "Supplies ran short.", "The mines caught up."],
  ], down: [
    ["Investors are losing interest in {x}", "It pays no interest, so people sell when they feel confident.", "They sold.", "They changed their minds."],
    ["Big owners may be ready to sell their {x}", "A lot of metal for sale at once pushes the price down.", "They sold.", "They held on."],
  ] },
  metal: { tag: "Metals", up: [
    ["Factories are ordering more {x}", "Raw materials get pricier when factories are busy.", "The orders kept coming.", "The orders were cancelled.", "busy"],
    ["{X} workers are threatening to strike", "No workers means no supply.", "They walked out.", "They reached a deal."],
    ["Big building projects could soak up {x}", "More building means more demand for raw materials.", "Building took off.", "The projects stalled.", "busy"],
  ], down: [
    ["Factories are cutting their {x} orders", "When factories slow, the materials they use get cheaper.", "The orders dried up.", "The orders came back.", "slow"],
    ["A big new supply of {x} is on the way", "More supply than buyers need pushes prices down.", "The new supply arrived.", "The new supply was delayed."],
    ["Builders are putting big projects on hold", "Fewer new buildings means less demand for {x}.", "Building slowed.", "Building picked up again.", "slow"],
  ] },
  coin: { tag: "Crypto", up: [
    ["A big store chain may start taking {X}", "Being able to spend a coin makes more people want it.", "Buyers loved the idea.", "The store decided against it."],
    ["Everyone online is talking about {X}", "Hype can send a coin flying, until it fades.", "The hype kept growing.", "The hype faded."],
    ["A famous investor is said to be buying {X}", "Crowds often copy famous investors, right or wrong.", "The crowd followed.", "Nobody followed."],
  ], down: [
    ["Lawmakers are talking about rules for {X}", "New rules can scare buyers off overnight.", "The rules scared buyers away.", "The rules turned out to be mild."],
    ["Rumor: a big owner of {X} is about to sell", "One huge sale can sink a coin.", "The owner sold.", "The owner kept every coin."],
    ["Users report problems with the {X} network", "If people can't trust a coin, they sell it.", "The problems got worse.", "The problems were fixed in a day."],
  ] },
  mkt: { tag: "Markets", up: [
    ["Shoppers are spending more, stores say", "More spending can mean bigger profits for nearly every company.", "Profits grew.", "The spending didn't last."],
    ["Some experts say stocks look cheap", "Experts disagree about this all the time.", "Buyers agreed.", "They got cheaper still."],
    ["Companies are planning to hire more people", "More jobs means more spending, which helps companies sell more.", "The hiring came through.", "The hiring plans were dropped."],
  ], down: [
    ["Some experts warn that stocks are too high", "Experts disagree about this all the time.", "Buyers backed off.", "Stocks kept climbing."],
    ["Companies are quietly cutting back", "Smaller plans today can mean smaller profits later.", "Profits slipped.", "Business held up.", "slow"],
    ["Shoppers are holding on to their money", "Less spending can shrink profits for nearly every company.", "Sales slowed.", "The shoppers came back.", "slow"],
  ] },
  rate: { tag: "Rates", up: [
    ["The central bank may raise interest rates", "If rates rise, savings pay more and bond prices usually fall.", "Rates went up.", "Rates went down instead."],
    ["Store prices are climbing, and rates could follow", "If rates rise, savings pay more and bond prices usually fall.", "Rates went up.", "Rates went down instead.", "infl"],
  ], down: [
    ["The central bank may cut interest rates", "If rates fall, bond prices usually rise and mortgages get cheaper.", "Rates went down.", "Rates went up instead."],
    ["The economy looks shaky, and rates could fall", "If rates fall, bond prices usually rise and mortgages get cheaper.", "Rates went down.", "Rates went up instead.", "shaky"],
  ] },
  home: { tag: "Housing", up: [
    ["A big employer may be moving to {X}", "New jobs bring new buyers, so home prices tend to rise.", "The jobs came.", "It chose another city."],
    ["{X} is running out of houses for sale", "When buyers outnumber sellers, prices climb.", "Buyers fought over what was left.", "New houses filled the gap."],
  ], down: [
    ["A big employer in {X} may be leaving", "Fewer jobs means fewer buyers, so home prices tend to fall.", "It left.", "It stayed."],
    ["Builders are putting up thousands of homes in {X}", "More houses than buyers pushes prices down.", "There were more homes than buyers.", "Buyers snapped them all up."],
  ] },
};
// what a check turns up: someone who agrees with the story, or someone who doesn't
const CHECKED = {
  co: [["Two of its suppliers say the same thing.", "A former worker there backs it up."], ["Two of its suppliers don't see it.", "A former worker there doesn't believe it."]],
  farm: [["A farmer you called is seeing it too."], ["A farmer you called says it's overblown."]],
  cmd: [["A trader who buys it every day agrees."], ["A trader who buys it every day doesn't see it."]],
  coin: [["The activity on its network fits the story."], ["The activity on its network doesn't fit the story."]],
  mkt: [["An economist you asked agrees."], ["An economist you asked disagrees."]],
  rate: [["A retired banker you asked thinks it's likely."], ["A retired banker you asked thinks it's unlikely."]],
  home: [["A real estate agent there says it's true."], ["A real estate agent there has heard nothing about it."]],
};
const storyAbout = s => s.kind === "mkt" ? "Stock market" : s.kind === "rate" ? "Interest rates" : s.kind === "home" ? CITIES.find(c => c.id === s.id).name.split(",")[0] + " homes" : s.kind === "co" || s.kind === "coin" ? INSTR[s.id].name : STORY_NAME[s.id] || INSTR[s.id].name;
const storyOpp = s => BIG[s.kind] ? BIG[s.kind].opp : ({ stocks: "stocks", crypto: "crypto", energy: "energy", metals: "metals" })[INSTR[s.id].group] || "crops";
// how far the thing a story is about moved between two months: a share of its price, or points for interest rates
const storyMove = (kind, id, a, b) => kind === "rate" ? S.Y10[b] - S.Y10[a] : S[id][b] / S[id][a] - 1;
// which way it goes. It has to be a move worth writing about, measured from a month after the story comes out, so there's time to read and trade
function storyTruth(kind, id, a, b, min) {
  if (kind !== "rate" && !(S[id][a] > 0 && S[id][a + 1] > 0 && S[id][b] > 0)) return 0;
  const m = storyMove(kind, id, a + 1, b), whole = storyMove(kind, id, a, b);
  return Math.abs(m) >= min && m * whole > 0 && Math.abs(whole) >= min ? Math.sign(m) : 0;
}
function newStory(slot) {
  const r = rng(G.seed * 61 + G.t * 3571 + SLOTS.indexOf(slot) * 911 + 23), i = I(), mem = G.newsMem, seen = mem.told || (mem.told = []); r(); r(); r();
  const from = id => G.t >= OPP[id].at + 3, pick = a => a[Math.floor(r() * a.length)];
  let src = pick(["post", "whis", "tv"]), kind, id, dir, chain = null;
  if (slot === "co" && r() < 0.2) src = "firm";
  const right = r() < trustOf(src);
  if (slot === "big") {
    const kinds = Object.keys(BIG).filter(k => from(BIG[k].opp));
    for (let k = kinds.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [kinds[k], kinds[j]] = [kinds[j], kinds[k]]; }
    if (kinds.includes(mem.bigKind)) kinds.push(kinds.splice(kinds.indexOf(mem.bigKind), 1)[0]);   // something new, if there is something
    for (const k of kinds) {
      const B = BIG[k]; if (G.t + B.len > gameLen()) continue;
      const cs = (k === "home" ? CITIES.map(c => c.id).filter(c => !seen.includes(c)) : [B.id]).map(c => [c, storyTruth(k, c, i, i + B.len, B.min)]).filter(x => x[1]);
      const hot = k === "home" ? livePushes(0.02, b => cs.some(x => x[0] === b)).map(L => [L, cs.find(x => x[0] === L[1])]).filter(([L, c]) => Math.sign(chgOver(L[0], 6)) * L[2] === (right ? c[1] : -c[1])) : [];
      if (hot.length) { chain = pick(hot)[0]; kind = k; id = chain[1]; dir = Math.sign(chgOver(chain[0], 6)) * chain[2]; break; }
      if (cs.length) { const c = pick(cs); kind = k; id = c[0]; dir = right ? c[1] : -c[1]; break; }
    }
    if (!kind) return null;
    mem.bigKind = kind;
  } else {
    if (G.t + SHORT_LEN > gameLen()) return null;
    const live = x => available(x) && !INSTR[x].out && !seen.includes(x);
    let ids;
    if (slot === "co") ids = from("stocks") ? idsIn("stocks").filter(live) : [];
    else {
      const coins = from("crypto") && available("C_BTC", i - 9) && r() < 0.25 ? idsIn("crypto").filter(live) : [];
      ids = coins.length ? coins : [["metals", ["metals"]], ["crops", ["crops", "livestock"]], ["energy", ["energy"]]].flatMap(([o, g]) => from(o) ? idsIn(...g).filter(live) : []);
    }
    // a chain: one real price has jumped, and the story is about what it could push next
    const minOf = x => SHORT_MIN[slot === "co" ? "co" : INSTR[x].group === "crypto" ? "coin" : "cmd"];
    if (src !== "firm" && r() < 0.6) {
      const hot = livePushes(0.08, b => ids.includes(b)).filter(([a, b, s]) => { const d = Math.sign(chgOver(a, 6)) * s; return storyTruth("", b, i, i + SHORT_LEN, minOf(b)) === (right ? d : -d); });
      if (hot.length) chain = pick(hot);
    }
    dir = src === "firm" || r() < 0.5 ? 1 : -1;
    if (chain) { id = chain[1]; kind = storyKind(id); dir = Math.sign(chgOver(chain[0], 6)) * chain[2]; }
    const want = right ? dir : -dir, c = chain ? [id] : ids.filter(x => storyTruth("", x, i, i + SHORT_LEN, SHORT_MIN[slot === "co" ? "co" : INSTR[x].group === "crypto" ? "coin" : "cmd"]) === want);
    if (!c.length) return null;
    id = pick(c); kind = storyKind(id);
  }
  // a reason only runs when the real numbers fit it
  const chg = (x, n) => chgOver(x, n) || 0, WHEN = { feedUp: chg("CORN", 6) > 0.03, feedDown: chg("CORN", 6) < -0.03, shaky: inRecession(i) || chg("SPX", 6) < 0, infl: chg("CPI", 12) > 0.025, busy: !inRecession(i) && chg("SPX", 6) > 0, slow: inRecession(i) || chg("SPX", 6) < 0.03 };
  // no story again until the others of its kind have run
  const set = STORIES[src === "firm" ? "firm" : kind], side = dir > 0 ? "up" : "down", key = "st_" + (src === "firm" ? "firm" : kind) + side, used = mem[key] || (mem[key] = []);
  const fits = set[side].map((_, k) => k).filter(k => !set[side][k][4] || WHEN[set[side][k][4]]);
  let pool = fits.filter(k => !used.includes(k)); if (!pool.length) { used.length = 0; pool = fits; }
  const k = pick(pool), len = BIG[kind] ? BIG[kind].len : SHORT_LEN; used.push(k);
  if (!["mkt", "rate"].includes(kind)) { seen.unshift(id); if (seen.length > 12) seen.length = 12; }
  const s = { kind, id, src, dir, k, t0: G.t, t1: G.t + len }, nm = kind === "home" ? CITIES.find(c => c.id === id).name.split(",")[0] : storyAbout(s);
  if (chain) {
    const x = chgOver(chain[0], 6), a = linkName(chain[0]), up = x > 0;
    s.tag = set.tag; s.from = chain[0]; s.h = a + (kind === "home" ? " home prices are " : " is ") + (up ? "up " : "down ") + Math.abs(x * 100).toFixed(0) + "%. " + (dir > 0 ? "Will " + nm + " rise " + (up ? "too?" : "now?") : "Will " + nm + " " + (up ? "suffer?" : "fall too?"));
    s.d = chain[3]; s.yes = a + " pushed it " + (dir > 0 ? "up." : "down."); s.no = "This time the link didn't hold.";
    return s;
  }
  s.tag = set.tag; [s.h, s.d, s.yes, s.no] = set[side][k].slice(0, 4).map(x => x.replace(/\{X\}/g, nm).replace(/\{x\}/g, nm.toLowerCase()));
  return s;
}
const storyFor = id => SLOTS.map(k => G.leads[k]).find(s => s && s.id === id);
function endStory(slot, s) {
  const i = I(), m = storyMove(s.kind, s.id, G.start + s.t0, i), won = m * s.dir > 0, tr = G.src[s.src] || (G.src[s.src] = [0, 0]), p = (Math.abs(m) * 100).toFixed(0) + "%";
  tr[1]++; if (won) tr[0]++;
  const what = s.kind === "rate" ? "The 10-year rate went from " + S.Y10[G.start + s.t0].toFixed(1) + "% to " + S.Y10[i].toFixed(1) + "%."
    : (s.kind === "mkt" ? "The S&P 500 fund" : s.kind === "home" ? "Home prices there" : s.kind === "co" ? "The shares" : s.kind === "coin" ? "The coin" : "The price") + (m > 0 ? " rose " : " fell ") + p + ".";
  G.told[slot] = { about: storyAbout(s), src: s.src, won, up: m > 0, move: s.kind === "rate" ? (m > 0 ? "up " : "down ") + Math.abs(m).toFixed(1) + " points" : (m > 0 ? "up " : "down ") + p, t: G.t };
  log("market", OUTLETS[s.src] + " was " + (won ? "right" : "wrong") + " about " + storyAbout(s) + ". " + (won ? s.yes : s.no) + " " + what);
  if (INSTR[s.id] && hasHeads(s.id)) addHead(s.id, (won ? s.yes : s.no) + " " + what, m > 0 ? "up" : "dn");
  delete G.leads[slot];
}
const hasHeads = id => canBet(id) || INSTR[id].group === "stocks";
function addHead(id, h, tone) { const a = G.heads[id] || (G.heads[id] = []); a.unshift({ t: G.t, h, tone }); if (a.length > 8) a.length = 8; }
// a new edition every 3 months: the old stories end, then new ones take their place
function stepStories() {
  if (G.t % PAY_EVERY === 0) G.checks = CHECKS;
  if (G.t % 3) return;
  for (const k of SLOTS) { const s = G.leads[k]; if (s && G.t >= s.t1) endStory(k, s); }
  for (const k of SLOTS) if (!G.leads[k]) {
    const s = newStory(k); if (!s) continue;
    G.leads[k] = s; if (INSTR[s.id] && hasHeads(s.id)) addHead(s.id, s.h, s.dir > 0 ? "up" : "dn");
  }
  if (!G.flags.leads && SLOTS.some(k => G.leads[k])) {
    G.flags.leads = true;
    G.events.push({ kind: "info", tag: "News", title: "News Before the Price Moves", text: "“Stories to Watch” come out before prices move, so you can act on them first. Not all of them are true. One outlet is right the most and one is wrong more often than it's right, and that changes every game, so watch their records. You also get 3 checks every payday to ask for a second opinion." });
  }
}
function checkStory(slot) {
  const s = G.leads[slot]; if (!s || s.chk) return;
  if (!(G.checks > 0)) return toast("You're out of checks. You get 3 more on payday.");
  const true_ = storyMove(s.kind, s.id, G.start + s.t0, G.start + s.t1) * s.dir > 0, r = rng(G.seed * 83 + s.t0 * 4421 + SLOTS.indexOf(slot) * 677 + 5); r(); r(); r();
  const back = r() < CHECK_RIGHT ? true_ : !true_, set = CHECKED[s.kind === "herd" ? "farm" : s.kind] || CHECKED.cmd, a = set[back ? 0 : 1];
  s.chk = back ? 1 : -1; s.say = a[Math.floor(r() * a.length)];
  G.checks--; G.flags.checked = (G.flags.checked || 0) + 1; checkAch();
}
