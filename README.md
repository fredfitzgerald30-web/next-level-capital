# The Long Game

A 40-year investing game that runs in the browser. You start with a little cash, unlock a new kind of investment about once a year, and try to finish with more money than Robo, who puts every dollar in an S&P 500 index fund.

There is nothing to install or build. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

## Where the numbers come from

Prices are real, monthly, and run through September 2025. They are in `js/data.js`.

| What | Source |
| --- | --- |
| Company stocks | Yahoo Finance, downloaded with [yfinance](https://github.com/ranaroussi/yfinance) |
| Commodities | [International Monetary Fund commodity prices](https://www.imf.org/en/Research/commodity-prices) |
| Home prices | S&P Case-Shiller city indexes |
| Growth after September 2025 | [J.P. Morgan 2026 long-term capital market assumptions](https://am.jpmorgan.com/content/dam/jpm-am-aem/global/en/insights/ltcma-2026-us-matrix_usd.pdf) |

The S&P 500 (with and without dividends), the 10-year Treasury yield, inflation, the VIX and the coins are real monthly numbers too, but where they were downloaded from wasn't written down.

**The estimated years.** A 40-year game can run past the real data. Each game replays the real years in a new order, shifted so the long-run growth matches the forecasts above. Coins have no published forecast, so they replay their own real months with the average growth taken out.

**What is made up.** The company and coin names (the end of a game shows who the ones you owned really were), the news, the private companies, the funds and the auctions. News is written to fit the prices. It never changes a real one.

## The files

| File | What it does |
| --- | --- |
| `index.html`, `css/game.css` | The page and how it looks |
| `js/data.js` | The real prices |
| `js/market.js` | Prices after the real data ends, and the list of things you can own |
| `js/investments.js` | What unlocks, the lessons, and the company names |
| `js/game.js` | One game: trading, loans, rentals, and what happens each month |
| `js/companies.js` | What each made-up company does and what sets it apart |
| `js/news.js` | World news, and the stories that come out before a price moves |
| `js/world.js` | Wars, standoffs and trade fights: real ones in their real months, with their names hidden until the end |
| `js/deals.js` | Private companies, funds, firms, auctions, life events, goals |
| `js/board.js`, `js/sidebar.js`, `js/windows.js`, `js/art.js` | The cards, the side of the screen, the windows, the drawings |
| `js/phone.js` | The layout for phones: money on top, tabs at the bottom, one line per investment |
| `js/render.js`, `js/motion.js` | Updating the page without losing clicks or your place |
| `js/friends.js` | Games with friends |
| `js/ads.js` | Ads, off until an AdSense ID is filled in |
| `js/main.js` | Clicks, keys and the clock |

The scripts are plain `<script>` tags that share one set of names, so their order in `index.html` matters.

## Tests

```bash
node tests/run.js
```

They play whole games and check that no money appears or disappears, real prices never change, old saves still open and end the same way, and every button does something.

**Changing the rules.** Saved games remember which rules they started with. If a change would alter prices or results, raise `NEW_RULES` in `js/market.js` and keep the old behaviour for lower numbers. `tests/saves.test.js` fails if an old game would end differently.

## Games with friends

These use a [Supabase](https://supabase.com) project. Its address and public key are in `MULTI` at the top of `js/friends.js`. The database setup (`supabase-setup.sql`) isn't in this repository. Without a connection, solo games still work.

## Ads

Put the AdSense ID in the `google-adsense-account` tag in `index.html`, and add an `ads.txt` file with the line Google gives you.
