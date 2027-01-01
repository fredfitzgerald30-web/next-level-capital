// The investments you unlock, their lessons, and the cast of made-up company names.
"use strict";

// ---------- kinds of investment (unlocked one at a time, each with a lesson) ----------
const firstIdx = id => { const s = INSTR[id].series; for (let k = 0; k < s.length; k++) if (s[k] != null) return k; return 0; };
const idsIn = (...groups) => Object.keys(INSTR).filter(id => groups.includes(INSTR[id].group) && !INSTR[id].out);

// ---------- a new cast of companies and coins every game ----------
// The stocks are real price histories, so the same companies would win every game and players would learn which.
// Each new game draws 32 of the 44 (16 that trade from the start, 16 that join later), gives each a made-up name
// from its industry's pool and a made-up starting price (applyIdentity, coinScale). Every move after that is real.
// Coins get shuffled names too. All of it comes from the seed, so a multiplayer room shares one cast.
const INDUSTRY = {
  "Technology": ["Computer chips", "Gaming & AI chips", "Business software", "Database software", "Design software", "Software", "Phones & computers", "Business computing", "Internet equipment"],
  "Internet": ["Search & online ads", "Social media", "Web search & email", "Online shopping"],
  "Media & phone service": ["Streaming video", "Movies & theme parks", "Phone service"],
  "Stores & restaurants": ["Electronics stores", "Home improvement stores", "Discount stores", "Fast food", "Sportswear"],
  "Health care": ["Health products", "Medicines", "Medicines & vaccines", "Health insurance"],
  "Banks & insurance": ["Banking", "Credit cards", "Insurance", "Investment banking"],
  "Energy": ["Oil & gas", "Natural gas drilling"],
  "Machines & vehicles": ["Construction equipment", "Jet engines & power", "Elevators & jet parts", "Airplanes", "Industrial supplies", "Electric cars"],
  "Food & household goods": ["Soft drinks", "Snacks & drinks", "Household products"],
};
const INDUSTRY_OF = Object.fromEntries(Object.entries(INDUSTRY).flatMap(([k, v]) => v.map(x => [x, k])));
const NAME_POOL = {
  "Technology": ["Turbo Chips", "Chip Foundry", "Graphics Chip Co.", "Cloud Desk Inc.", "Data Vault Software", "Pixel Software", "Office Code Corp.", "Pocket Gadget Co.", "Mainframe Machines", "Net Router Inc.", "Bright Circuit Co.", "Silicon Mill", "Byte Forge", "Logic Lane Software", "Quantum Widget Co.", "Blue Screen Systems", "Code Harbor", "Circuit Street", "Megabyte Machines", "Spark Logic", "Wired Works", "Server Farm Inc."],
  "Internet": ["Find It Inc.", "Friend Feed Inc.", "Web Portal Co.", "Box Door Retail", "Click Cart", "Inbox Co.", "Page One Search", "Social Circle", "Link Up Inc.", "Doorstep Direct"],
  "Media & phone service": ["Couch Stream", "Castle Studios", "Signal Wireless", "Popcorn Pictures", "Tower Talk Wireless", "Binge Box", "Broadcast Bay", "Ringtone Telecom"],
  "Stores & restaurants": ["Gizmo Depot", "Hammer Hardware", "Mega Mart", "Burger Barn", "Swift Sneaker Co.", "Bargain Barn", "Taco Town", "Shelf Mart", "Fit Feet Co.", "Gadget Garage", "Noodle Nook", "Super Saver Stores"],
  "Health care": ["Bandage & Baby Co.", "Cure Labs", "Pill Works", "Remedy Labs", "Health Shield", "Vital Signs Co.", "Wellspring Pharma", "Care Plus Insurance", "Tonic Labs", "Pulse Medical", "Healwell Co."],
  "Banks & insurance": ["Main Street Bank", "Vault National Bank", "Gold Card Co.", "Safe Harbor Insurance", "Wall Street Partners", "Piggy Trust", "Ledger & Co.", "Swipe Card Co.", "Steady Rock Insurance", "Coin Counter Bank", "Granite Capital Group"],
  "Energy": ["Gusher Petroleum", "Pump Station Oil", "Shale Gas Co.", "Derrick Drilling", "Black Gold Oil", "Pipeline Partners", "Flare Gas Co."],
  "Machines & vehicles": ["Big Dig Machines", "General Gears", "Lift & Air Systems", "Sky Jet Works", "Tape & Glue Works", "Volt Motors", "Iron Tractor Co.", "Jetstream Aero", "Bolt & Beam Works", "Spark Plug Motors", "Steelworks United", "Turbine Power Co.", "Rivet Industries"],
  "Food & household goods": ["Fizzy Pop Co.", "Snack & Soda Co.", "Soap & Suds Co.", "Crunch Time Foods", "Sparkle Home Goods", "Cereal Bowl Co.", "Fresh Squeeze Drinks"],
};
const COIN_NAMES = ["Keystone Coin", "Ember Coin", "Lattice", "Meridian", "Courier", "Jester Coin", "Beacon", "Driftcoin", "Nimbus", "Quarry Coin", "Tally", "Pebble Coin"];
const CAST_EARLY = D.months.indexOf("2006-01"), CAST_KEEP = 16;
const CAST_BASE = Object.fromEntries(Object.keys(INSTR).filter(id => ["stocks", "crypto"].includes(INSTR[id].group)).map(id => [id, [INSTR[id].name, INSTR[id].sector]]));
function applyIdentity() {
  for (const id in CAST_BASE) { INSTR[id].name = CAST_BASE[id][0]; INSTR[id].sector = CAST_BASE[id][1]; INSTR[id].out = false; }
  if (!G.idv) return;   // games saved before Version 20 keep the old fixed names and prices
  const r = rng(G.seed * 17 + 5003); r(); r();
  const shuffle = a => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const stocks = Object.keys(CAST_BASE).filter(id => INSTR[id].group === "stocks"), early = stocks.filter(id => firstIdx(id) < CAST_EARLY);
  const keep = new Set(shuffle(early).slice(0, CAST_KEEP).concat(shuffle(stocks.filter(id => !early.includes(id))).slice(0, CAST_KEEP)));
  const pools = {};
  for (const id of stocks) {
    const kind = INDUSTRY_OF[CAST_BASE[id][1]] || "Machines & vehicles", pool = pools[kind] || (pools[kind] = shuffle(NAME_POOL[kind]));
    Object.assign(INSTR[id], { name: pool.pop(), sector: kind, out: !keep.has(id) });
  }
  const coins = shuffle(COIN_NAMES);
  for (const id of Object.keys(CAST_BASE).filter(id => INSTR[id].group === "crypto")) Object.assign(INSTR[id], { name: coins.pop(), sector: "Digital coin" });
}
const OPPS = [
  { id: "sav", name: "Savings", icon: "safe", at: 0 },
  { id: "cd", name: "CDs", icon: "term", at: 12 },
  { id: "index", name: "Index Fund", icon: "chart", at: 24 },
  { id: "bonds", name: "Treasury Bonds", icon: "shield", at: 36 },
  { id: "stocks", name: "Company Stocks", icon: "cert", at: 48, ready: () => idsIn("stocks").some(id => available(id)) },
  { id: "metals", name: "Gold & Metals", icon: "metal", at: 60 },
  { id: "crops", name: "Crops & Livestock", icon: "wheat", at: 72 },
  { id: "energy", name: "Energy", icon: "derrick", at: 84 },
  { id: "realestate", name: "Real Estate", icon: "house", at: 96 },
  { id: "leverage", name: "Leverage", icon: "lever", at: 108 },
  { id: "options", name: "Options", icon: "ticket", at: 120 },
  { id: "crypto", name: "Crypto", icon: "coin", at: 48, ready: () => available("C_BTC") },
  // bonuses, outside the 12: each opens the first time net worth passes its bar
  { id: "preipo", name: "Pre-IPO Companies", icon: "rocket", at: 0, bonus: true, ready: () => netWorth() >= ACCREDITED, bar: "You're an accredited investor: pre-IPO deals are open to you" },
  { id: "funds", name: "Venture Capital & Private Equity", icon: "briefcase", at: 0, bonus: true, ready: () => netWorth() >= ACCREDITED, bar: "Accredited investors can join venture capital and private equity funds" },
  { id: "wallst", name: "Hedge Funds & Wall Street Firms", icon: "algo", at: 0, bonus: true, ready: () => netWorth() >= QUALIFIED, bar: "You're a qualified client: hedge funds and Wall Street firms are open to you" },
];
const OPP = Object.fromEntries(OPPS.map(o => [o.id, o]));
const STOCK_PAGES = [
    "Companies raise money by selling <em>stock</em>. Each share is a claim on what the company earns, so its price moves with how much people expect it to make.",
    "Each game draws 32 real companies and gives them made-up names and starting prices, so you can't memorize the winners. Every move after that is the real company's real month-to-month move. One company can soar or collapse, so a single stock is much riskier than an index fund.",
    "Pick how much of your pocket cash to use, then buy. When you sell, it's how much of your shares. Each trade costs 0.1%. Some companies join the list partway through the game.",
  "Many companies pay <em>dividends</em>: a slice of their profit in cash, usually 4 times a year. They go to your pocket cash, or you can have them buy more shares. Tap any company to see its full history, its worst drop and how it compares with the index fund.",
];
const LESSONS = {
  sav: [
    "A savings account is the safest place for money you might need soon. It's insured, and you can take money out any time.",
    "It pays <em>interest</em>: a small reward for letting the bank use your money. The rate here follows real history, so it rises and falls with the economy.",
    "Keep some savings as an <em>emergency fund</em>. When a surprise bill shows up, you can pay it without selling investments at a bad time.",
  ],
  cd: [
    "CD is short for certificate of deposit: you leave money at a bank for 1 year or 5. In return the bank locks in one <em>interest rate</em>, usually better than its savings accounts pay.",
    "Need the money sooner? You can cash out early, but you pay a <em>penalty</em>: 3 months of interest on a 1-year CD, 12 months on a 5-year CD.",
    "Pick an amount, then buy a 1-year or 5-year CD. Each one you own has a bar showing how long is left. On its <em>maturity date</em> the money returns to your pocket cash by itself.",
  ],
  index: [
    "An <em>index fund</em> buys every company in a market index. This one tracks the S&amp;P 500: the 500 largest US companies in a single purchase.",
    "Because you own a little of everything, one company going bust barely hurts. That's <em>diversification</em>. The fees are tiny too.",
    "It still has terrible years. From October 2007 to March 2009 it lost 49%, and it took until August 2012 to get back. Anyone who sold at the bottom missed the recovery.",
  ],
  bonds: [
    "A <em>bond</em> is a loan. When you buy a Treasury bond, you're lending money to the US government, and it pays you interest.",
    "Bond prices move the opposite way to <em>interest rates</em>. When rates rise, older bonds that pay less are worth less, and the other way around.",
    "Bonds usually swing less than stocks and often rise when stocks crash, which makes them a cushion for the rest of your money.",
  ],
  get stocks() { return RULES >= 4 ? STOCK_PAGES : STOCK_PAGES.slice(0, 3); },   // older games' prices don't have separate dividends
  metals: [
    "Most metals are bought to be used. Copper goes into wiring, nickel into steel and batteries. When factories are busy their prices climb, and in a recession they can drop fast: copper fell 53% from October 2007 to March 2009.",
    "Gold goes its own way. Over those same months it gained more than 20% while stocks lost half their value. It isn't always a safe place, though: from September 2011 to December 2015 it lost 40%.",
    "Owning a metal pays you nothing along the way, so all your profit has to come from a higher price. Each trade costs 0.5%.",
    "You can also bet on a price going up <b>or down</b> over 3, 6 or 12 months. It works like a <em>futures contract</em>: the bet moves 3 times as fast as the price, so a 10% move your way gains about 30%, before a fee of 1% for each month. A move of a third the wrong way wipes it out. Tap a metal to try it.",
  ],
  crops: [
    "These are real monthly prices for 21 farm products, from corn and cocoa to beef and salmon. They're called <em>commodities</em>.",
    "Weather, disease and harvests drive the price. Corn rose 44% in three months in 2010, and lost nearly half its price in the year to July 1997.",
    "Like metals, food pays nothing while you hold it, and each trade costs 0.5%. Tap a crop to bet on its price going up or down.",
  ],
  energy: [
    "Oil, natural gas, coal and uranium power the world. Their prices react to wars, recessions and new supply.",
    "Energy is famous for wild swings. Oil has more than halved in a few months, and doubled almost as fast.",
    "Each trade costs 0.5%, and you can bet on prices going up or down here too. Stories to Watch, near the top of the board, sometimes hint at the next move.",
  ],
  realestate: [
    "Buy a rental house in one of 20 real US cities. Home prices follow each city's real Case-Shiller home price index.",
    "Tenants pay <em>rent</em> every month, about 0.4% of the home's value after expenses. Sometimes the house sits empty or the roof needs fixing.",
    "With a <em>mortgage</em> you put 20% down and borrow the rest. A 10% rise in the home's price is then a 50% gain on your money, and a 10% fall is a 50% loss. Buying costs 3% and selling costs 6%.",
    "A landlord has choices. When mortgage rates drop, <em>refinance</em> to a cheaper loan. <em>Renovate</em> to charge 20% more rent. Or ask for top rent, but the tenant may leave, and an empty house pays nothing while the mortgage is still due.",
    "You can pay extra on a mortgage any time, or pay off the whole thing early, with no fee. After that the rent is all yours. It's like earning your mortgage rate with no risk, but the money is then tied up in the house until you sell it.",
  ],
  leverage: [
    "A <em>margin loan</em> lets you borrow against your stocks, funds and commodities to buy more. Gains and losses both get bigger.",
    "Interest is added to the loan every month. If your investments fall until the loan is more than 70% of their value, the broker sells some for you. That's a <em>margin call</em>.",
    "<em>Leveraged funds</em> do the borrowing for you: 2× and 3× aim for double or triple the S&amp;P 500's move each day, and the inverse fund rises when the market falls. The daily reset costs money in choppy markets, so over the years they can fall behind the plain index.",
  ],
  options: [
    "A <em>call option</em> pays if the S&amp;P 500 ends next month above a level you pick, called the <em>strike</em>. A <em>put option</em> pays if it ends below.",
    "Each contract pays 10 × the difference. If the market goes the wrong way the option is worthless and you lose what you paid, but never more.",
    "Options cost more when the <em>VIX</em>, the market's fear gauge, is high. These options all settle next month.",
    "You can also buy insurance on your stocks and stock funds for 3, 6 or 12 months. If the S&amp;P 500 ends more than 10% lower, it pays for the rest of the fall. Like any insurance, it usually costs more than it pays back.",
  ],
  preipo: [
    "Your net worth just passed $1 million, which makes you an <em>accredited investor</em>. Only accredited investors may buy into private companies, because these deals are risky and hard to get out of.",
    "A <em>pre-IPO</em> deal buys a slice of a company before it sells shares to the public in an <em>IPO</em>. If it goes public or gets bought, early investors can make many times their money. Many never make it, and that money is gone.",
    "Your money is <em>locked</em> until the company exits, usually 1 to 4 years. Deals come through a fund that charges 2% a year and keeps 20% of any profit, and minimums start at $25,000. A new deal shows up every 2 months.",
    "Every founder tells a good story, so check the numbers: how fast sales are growing, how many months of cash are left, and whether the founder has built a company before. Strong numbers usually do better, but nothing is certain.",
    "Watch for companies you'll later see in Company Stocks. You can buy in before they list on the stock market, and when one lists, your stake turns into its shares. Most list above the private price, but not all.",
  ],
  funds: [
    "Wealthy investors called <em>limited partners</em> put money into <em>venture capital</em> and <em>private equity</em> funds. A venture fund backs young startups. A private equity fund buys whole companies, often with borrowed money, and tries to make them worth more.",
    "You <em>commit</em> an amount, and the fund asks for it in pieces called <em>capital calls</em> over the next year or two. Keep pocket cash ready: if you can't pay a call, your other investments get sold to cover it.",
    "Funds lose value at first while fees come out, then rise as their companies grow and get sold. That shape is the <em>J-curve</em>. Venture funds pay you back in years 6 to 10, private equity in years 5 to 8. Most venture funds lose to the stock market; a few win big.",
    "A <em>private credit</em> fund lends money to companies instead of buying them. It pays you back bit by bit over 5 years, starting after 6 months. The returns are steadier and smaller, unless borrowers can't pay.",
  ],
  wallst: [
    "Your net worth just passed $2.2 million, which makes you a <em>qualified client</em>. Hedge funds can now charge you a share of their profits, so they'll take your money.",
    "Four hedge funds will take your money. A <em>quant fund</em> trades by computer rules and follows <em>trends</em>. A long/short fund buys the strongest stocks and <em>shorts</em> the market against them. A <em>global macro</em> fund bets on rates, gold, oil and the whole market. The fourth sells market insurance: steady income until a crash.",
    "Each fund runs its rule on the game's real prices, charges 2% a year plus 20% of profits, and lets you cash out once a quarter. They don't always beat the index fund, but they tend to fall less in a crash.",
    "You can also become a <em>partner</em> in a firm and get a share of its profits every quarter. An <em>investment bank</em> earns fees on deals, an asset manager earns fees on the money it runs, a trading firm does best when markets are wild, and a private bank earns more when rates are high. Partners who leave get 90% of their stake.",
  ],
  crypto: [
    "A new kind of money trades on the internet. The coin names here are made up, and each coin starts at a made-up price, so you can't tell which real coin it is.",
    "Every move after that comes from a real coin's real history. When that history runs out, each coin replays its own real months in a new order. Crypto has no earnings, rent or interest; its price rides on belief, and it has fallen 80% more than once.",
    "Each trade costs 1%, and you can't borrow against it. Size any bet so that losing all of it wouldn't sink you.",
  ],
};
// short definitions for the underlined terms in the lessons (tap or hover a term to see it)
const GLOSSARY = {
  "interest": "Money paid for the use of money. A bank pays you interest on savings, and you pay interest when you borrow.",
  "emergency fund": "Enough for 3 to 6 months of spending, kept somewhere safe and easy to reach, like a savings account, so a surprise bill doesn't hurt.",
  "interest rate": "The yearly percentage a saver earns or a borrower pays. At 5%, $1,000 earns $50 in a year.",
  "interest rates": "The yearly percentage a saver earns or a borrower pays. At 5%, $1,000 earns $50 in a year.",
  "penalty": "A fee for breaking the deal. For a CD, it's interest you give up for cashing out before the term ends.",
  "maturity date": "The day a CD or bond ends and pays back your money plus the interest it earned.",
  "index fund": "A fund that buys every company in an index, like the S&P 500, so one purchase spreads your money over hundreds of companies.",
  "diversification": "Spreading money over many different investments so one bad one can't sink you. Don't put all your eggs in one basket.",
  "bond": "A loan you make to a government or company. It pays interest along the way and pays the loan back on its maturity date.",
  "stock": "A share of ownership in a company. Its price rises and falls with what investors think the company's future profits are worth.",
  "dividends": "Cash a company pays its shareholders out of its profits, usually every 3 months. Not every company pays one.",
  "futures contract": "A deal to buy or sell something later at a price set today. You put up only part of the money, so gains and losses are bigger than the price move.",
  "refinance": "To swap your mortgage for a new one, usually because interest rates have dropped. The bank charges a fee, so it has to save you more than it costs.",
  "renovate": "To fix up a house so it's worth more and rents for more. It rarely adds as much to the price as it costs.",
  "commodities": "Raw materials sold in bulk, like corn, oil, gold or cattle. One bushel of corn is as good as another, so each trades at one market price.",
  "rent": "What a tenant pays each month to live in a home they don't own. For the landlord, it's income.",
  "mortgage": "A loan to buy a home, paid back monthly over many years, often 30. If the payments stop, the lender can take the house.",
  "margin loan": "Money your broker lends you, with your investments as security. You pay interest on it, and you can lose more than you put in.",
  "margin call": "When your investments fall so far that the broker makes you pay down the loan, or sells your investments to cover it.",
  "leveraged funds": "Funds that use borrowed money to multiply the market's move, like 2× or 3×. Losses get multiplied too.",
  "call option": "A contract that pays if the price ends above the strike. It's a bet on a rise, and the most you can lose is what you paid.",
  "strike": "The price level an option is measured against. A call pays above it; a put pays below it.",
  "put option": "A contract that pays if the price ends below the strike. It's a bet on a fall, or insurance against one.",
  "vix": "The market's fear gauge: how much traders expect the S&P 500 to swing over the next month. Above 30 means very nervous.",
  "accredited investor": "Someone the law lets buy private, unregistered investments, mainly by having $1 million of net worth (not counting a home) or a high income.",
  "pre-ipo": "Shares in a private company, bought before it lists on the stock market.",
  "ipo": "Initial public offering: the first time a company sells shares to the public, so anyone can buy them on the stock market.",
  "locked": "Your money can't come out until a set event or date, no matter how badly you need it.",
  "limited partners": "The investors in a private fund. They put in the money and leave the decisions to the fund's managers.",
  "venture capital": "Money invested in young, fast-growing startups for a slice of the company. Most fail; a few return many times the money.",
  "private equity": "Funds that buy whole established companies, often with borrowed money, improve them, and sell them years later.",
  "commit": "To promise a fund a set amount. You don't pay it all at once; the fund asks for it as it needs it.",
  "capital calls": "A fund's requests for part of the money you committed. You have to pay each one when it comes.",
  "j-curve": "The shape of a private fund's value: a dip in the first years from fees and new deals, then a climb as its companies grow and get sold.",
  "qualified client": "A higher bar than accredited, about $2.2 million of net worth. Hedge funds may charge these investors a share of their profits.",
  "quant fund": "A fund run by computer models and math rules instead of people's hunches.",
  "trends": "Prices that keep moving the same way for months. Trend followers buy what's been rising and sell what's been falling.",
  "investment bank": "A bank that helps companies sell shares and bonds and buy other companies, and earns a fee on every deal.",
  "partner": "A part owner of a firm who shares in its profits.",
  "private credit": "Loans made by investment funds instead of banks, usually to mid-size companies. Investors earn the interest, and lose money if a borrower can't pay.",
  "shorts": "Short selling: selling something you've borrowed, hoping to buy it back cheaper later. It makes money when the price falls.",
  "global macro": "Investing on big-picture bets about the economy, such as interest rates, inflation, commodities and whole markets, instead of single companies.",
};
