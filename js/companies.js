// What each made-up company does, and what sets it apart.
"use strict";

// The names are made up and dealt out by industry, so these go with the name: what it sells, to whom, and how that differs from the
// others in its industry. They never say anything about its price. The price behind a name is a real company's, so apartLine reads
// what sets that apart from the months already played.
const ABOUT = {
  // technology
  "Turbo Chips": "Makes the main processor chips inside laptops and game consoles. It competes on raw speed, so a rival's faster chip is always a threat.",
  "Chip Foundry": "Runs the giant factories where computer chips are made. Other tech companies design things; this one owns the buildings and machines that build them.",
  "Graphics Chip Co.": "Makes the chips that draw pictures on a screen, for games, movies and design work. It sells to people who need one job done extremely fast.",
  "Cloud Desk Inc.": "Rents out office software over the internet. Businesses pay every month instead of buying it once, so it has to keep them happy.",
  "Data Vault Software": "Makes the software big companies use to store and search their records. Moving all that data somewhere else is hard, so customers rarely switch.",
  "Pixel Software": "Makes software for editing photos, video and page designs. Its customers are artists and designers, not whole offices.",
  "Office Code Corp.": "Makes the everyday programs offices run on, like documents, spreadsheets and email. It sells to nearly every kind of business.",
  "Pocket Gadget Co.": "Designs phones, tablets and music players. It sells straight to shoppers, so it depends on people wanting the newest one.",
  "Mainframe Machines": "Builds the huge computers that banks and airlines run on, and sends people to keep them going. It has few customers, but each one is big.",
  "Net Router Inc.": "Makes the boxes that move internet traffic from place to place. Most people never see them, but every office network needs some.",
  "Bright Circuit Co.": "Makes small circuit boards that go inside other companies' products. You'd never see its name on the box.",
  "Silicon Mill": "Makes the thin silicon discs that computer chips are cut from. It sells to chip makers, one step earlier than everyone else.",
  "Byte Forge": "Makes memory chips and storage drives. They work much the same whoever makes them, so it competes on price.",
  "Logic Lane Software": "Makes software that plans deliveries and tracks what's in a warehouse. It sticks to one kind of customer: companies that ship things.",
  "Quantum Widget Co.": "Makes lab sensors and measuring tools for scientists and engineers. It sells small numbers of very precise, expensive gadgets.",
  "Blue Screen Systems": "Sells computers to schools and offices, and repairs them too. Fixing old machines is as much its business as selling new ones.",
  "Code Harbor": "Makes the tools programmers use to write and store their code. Its customers are the people who build software for everyone else.",
  "Circuit Street": "Makes chips for cars, washing machines and thermostats. Its chips are simple and cheap, and it sells enormous numbers of them.",
  "Megabyte Machines": "Builds desktop computers to order. It waits until you buy one before it makes it, so few machines sit unsold.",
  "Spark Logic": "Designs chips but owns no factories. It draws up the plans, then pays another company to make them.",
  "Wired Works": "Makes cables, plugs and antennas for phone and internet networks. Its customers are the companies that build the networks, not the people who use them.",
  "Server Farm Inc.": "Runs warehouses full of computers and rents out space on them. It pays for the buildings and power so its customers don't have to.",
  // internet
  "Find It Inc.": "Runs a search engine that's free to use. It makes its money from the ads next to the results.",
  "Friend Feed Inc.": "Runs a site where people share photos and news with friends. It's free, and companies pay to show ads to exactly the people they want.",
  "Web Portal Co.": "Runs a home page with news, weather, email and games in one place. It tries to do a little of everything instead of one thing best.",
  "Box Door Retail": "Sells almost everything online and ships it from its own warehouses. It earns only a little on each sale, so it needs a huge number of them.",
  "Click Cart": "Runs an online market where other people sell their things. It has no goods of its own to sell, and takes a small cut of each sale.",
  "Inbox Co.": "Gives away email accounts and charges businesses for bigger ones. A lot of its users have never paid it anything.",
  "Page One Search": "Runs a search engine for finding shops and services nearby. Local businesses pay to show up first.",
  "Social Circle": "Runs group chats and clubs for people who share a hobby. It has smaller groups than its rivals, but they talk every day.",
  "Link Up Inc.": "Runs a site for finding jobs and work contacts. It's free for people looking for work, and employers pay to reach them.",
  "Doorstep Direct": "Delivers groceries and meals ordered on the internet. It pays for drivers and vans, which most internet companies never have to do.",
  // media and phone service
  "Couch Stream": "Streams movies and shows for a monthly fee. It spends heavily on new shows to stop people from canceling.",
  "Castle Studios": "Makes family movies and runs theme parks. A hit movie also sells rides, toys and hotel rooms.",
  "Signal Wireless": "Runs a cell phone network. It has to keep paying for new towers, but customers pay their bill every month.",
  "Popcorn Pictures": "Makes big movies for theaters. A few hits have to pay for all the flops.",
  "Tower Talk Wireless": "Owns cell towers and sells phone plans in small towns. It goes where the bigger networks have weak signals.",
  "Binge Box": "Rents and streams whole seasons of old TV shows. It buys reruns instead of paying to make new ones.",
  "Broadcast Bay": "Owns TV and radio stations. Watching is free, so nearly all its money comes from ads.",
  "Ringtone Telecom": "Sells home phone lines and internet service. It owns the wires that run into people's houses.",
  // stores and restaurants
  "Gizmo Depot": "Runs big stores that sell TVs, computers and appliances. People buy these once in a while, not every week.",
  "Hammer Hardware": "Sells wood, paint and tools for fixing up homes. Builders shop there as much as families do.",
  "Mega Mart": "Runs giant stores that sell food, clothes and nearly everything else. It keeps prices low and makes a little on each item.",
  "Burger Barn": "Runs a fast food chain. Most of the restaurants belong to local owners who pay to use its name.",
  "Swift Sneaker Co.": "Designs running shoes and sports clothes. It spends more on ads and star athletes than on stores.",
  "Bargain Barn": "Buys leftover clothes and housewares from other stores and sells them cheap. You never know what will be there.",
  "Taco Town": "Runs taco restaurants and owns nearly all of them itself. It keeps all the profit, and pays all the bills.",
  "Shelf Mart": "Runs small corner stores that are open late. People pay a bit more because it's close by.",
  "Fit Feet Co.": "Runs mall stores that sell many brands of sneakers. It doesn't make shoes, so it needs the brands to keep selling to it.",
  "Gadget Garage": "Buys used phones and game consoles, fixes them and sells them again. It needs people to trade in their old ones.",
  "Noodle Nook": "Runs small noodle shops, mostly in downtowns. Its busiest hour by far is the office lunch rush.",
  "Super Saver Stores": "Charges a yearly fee to shop at its warehouse stores. The food is sold in bulk at close to what it cost.",
  // health care
  "Bandage & Baby Co.": "Makes bandages, baby shampoo and hospital supplies. It sells both to drugstores and to surgeons.",
  "Cure Labs": "Looks for new medicines for serious diseases. Most ideas fail, so a few winners have to pay for all of them.",
  "Pill Works": "Makes everyday pills for things like blood pressure. It sells huge numbers of them all over the world.",
  "Remedy Labs": "Makes vaccines and prescription drugs. Governments are some of its biggest customers.",
  "Health Shield": "Sells health insurance, mostly through people's jobs. It has to guess a year ahead what everyone's care will cost.",
  "Vital Signs Co.": "Makes the monitors that beep beside hospital beds. It also gets paid to check and repair them.",
  "Wellspring Pharma": "Makes insulin and other medicines people take for life. Its customers come back every month.",
  "Care Plus Insurance": "Sells health plans to retired people. The government pays for much of it, so new rules matter a lot.",
  "Tonic Labs": "Makes cough syrup, vitamins and pain relievers. You can buy them without a prescription.",
  "Pulse Medical": "Makes pacemakers and artificial joints. Doctors choose them, so it has to win over surgeons and not shoppers.",
  "Healwell Co.": "Makes cheap copies of medicines once their patents run out. It doesn't spend much looking for new ones.",
  // banks and insurance
  "Main Street Bank": "Takes savings from ordinary people and lends the money for homes, cars and small shops. It has branches in towns everywhere, so it lives on everyday customers and not on Wall Street deals.",
  "Vault National Bank": "One giant bank that does it all: savings accounts, credit cards, and loans to huge companies. If one part has a bad year, another may not.",
  "Gold Card Co.": "Runs a credit card for people who spend a lot. Shops pay it a fee each time, and members pay a yearly fee too.",
  "Safe Harbor Insurance": "Insures homes, cars and businesses. It collects money every month and hopes for a year without big storms.",
  "Wall Street Partners": "Helps big companies sell shares and buy each other. It also trades for itself. It has no branches for ordinary people.",
  "Piggy Trust": "A savings bank for families, with accounts for kids. Most of its loans are for houses.",
  "Ledger & Co.": "Looks after money for wealthy families and gets paid a fee to manage it. It makes few loans.",
  "Swipe Card Co.": "Runs the network that moves money when you swipe a card. It takes a tiny fee each time and leaves the lending to banks.",
  "Steady Rock Insurance": "Sells life insurance. People pay for decades before it has to pay out, so it has a mountain of money to invest.",
  "Coin Counter Bank": "Lends to small businesses and counts the cash their stores bring in. Its loans are small, and there are a lot of them.",
  "Granite Capital Group": "Lends to builders of offices, malls and apartments. It makes fewer loans than other banks, and each one is much bigger.",
  // energy: any of these names can sit on a price that follows oil or one that follows gas, so each sells both
  "Gusher Petroleum": "Finds oil and gas, pumps it, turns it into fuel and sells it. It owns every step from the well to the tank.",
  "Pump Station Oil": "Pumps oil and gas and runs a big chain of gas stations. It's the one drivers actually see.",
  "Shale Gas Co.": "Cracks open rock deep underground to get gas and oil out. Its wells start strong and fade fast, so it always has to drill more.",
  "Derrick Drilling": "Drills for oil and gas far out at sea. Each well costs a fortune, so it drills only a few.",
  "Black Gold Oil": "Buys old oil and gas fields that bigger companies are done with, and squeezes out what's left.",
  "Pipeline Partners": "Owns oil and gas wells and the pipelines that carry the fuel away. It also charges others to use its pipes.",
  "Flare Gas Co.": "Collects gas that some oil wells would just burn off and sells it, along with some oil. It makes money from what others waste.",
  // machines and vehicles
  "Big Dig Machines": "Makes diggers, bulldozers and dump trucks. It sells to builders and mines all over the world.",
  "General Gears": "Makes a bit of everything: engines, power equipment, even light bulbs. It's many businesses under one name.",
  "Lift & Air Systems": "Makes elevators and air conditioners for big buildings. It then gets paid for years to look after them.",
  "Sky Jet Works": "Builds passenger jets. Airlines order years ahead, and one plane can cost more than a small town spends in a year.",
  "Tape & Glue Works": "Makes tape, sandpaper, glue and thousands of other small supplies. No single product matters much on its own.",
  "Volt Motors": "Makes electric cars and the batteries inside them. It sells straight to drivers, without car dealers.",
  "Iron Tractor Co.": "Makes tractors and harvesters. It sells to farmers, not builders.",
  "Jetstream Aero": "Makes wings, landing gear and other plane parts. It sells to plane builders and doesn't make whole planes.",
  "Bolt & Beam Works": "Makes the steel beams and bolts that hold up bridges and tall buildings. It also makes the cranes that lift them into place.",
  "Spark Plug Motors": "Makes parts for car engines and sells them to car makers and repair shops. Old cars need its parts most.",
  "Steelworks United": "Melts down scrap metal and makes new steel. It sells to car makers, builders and shipyards.",
  "Turbine Power Co.": "Makes the giant spinning machines inside power plants. It sells only a few a year, mostly to electric companies.",
  "Rivet Industries": "Makes hand tools, drills and factory robots. Other factories are its main customers.",
  // food and household goods
  "Fizzy Pop Co.": "Makes soda and sells it in nearly every country. Most of what it sells is one very famous brand.",
  "Snack & Soda Co.": "Sells chips and soda together. If people drink less soda, it still has the snacks.",
  "Soap & Suds Co.": "Makes soap, diapers, razors and laundry detergent. It owns dozens of brands, and many homes have a few of them.",
  "Crunch Time Foods": "Makes crackers, cookies and granola bars. A lot of them are sold in schools and vending machines.",
  "Sparkle Home Goods": "Makes sponges, trash bags and cleaning sprays. It also makes the cheaper store-brand versions.",
  "Cereal Bowl Co.": "Makes breakfast cereal and oatmeal. It buys grain by the truckload and sells it by the box.",
  "Fresh Squeeze Drinks": "Makes juice and bottled water. Juice spoils quickly, so it has to move it to stores fast.",
};
// how much a price swings: the usual size of its monthly moves
function swingOf(s, a, b) {
  const r = []; for (let k = a + 1; k <= b; k++) if (s[k] > 0 && s[k - 1] > 0) r.push(s[k] / s[k - 1] - 1);
  if (r.length < 12) return null;
  const m = r.reduce((x, y) => x + y, 0) / r.length; return Math.sqrt(r.reduce((x, y) => x + (y - m) ** 2, 0) / r.length);
}
// what sets it apart from the others in its industry, going only by the last 5 years the player has seen, or since it began trading
function apartLine(id) {
  const i = I(), born = firstIdx(id), a = Math.max(G.start, i - 60, born), mates = idsIn("stocks").filter(x => INSTR[x].sector === INSTR[id].sector && S[x][i] > 0), out = [];
  const mine = swingOf(S[id], a, i), mkt = swingOf(S.SPXPX, a, i);
  if (!mine && i - born < 12) out.push("It started trading less than a year ago, so its price has no track record yet.");
  if (mine && mkt) {
    const x = mine / mkt, size = x < 0.85 ? "less than the index fund's" : x < 1.25 ? "about as much as the index fund's" : `about ${x < 1.75 ? "1.5" : Math.round(x)} times as much as the index fund's`;
    const same = mates.filter(m => firstIdx(m) <= a), all = same.map(m => swingOf(S[m], a, i)), n = same.length;   // only fair against ones that traded the whole time
    const place = n < 3 ? "" : mine === Math.max(...all) ? "most" : mine === Math.min(...all) ? "least" : "";
    out.push(`${i - a >= 60 ? "Over the last 5 years, its" : a === born && born > G.start ? "Since it began trading, its" : "So far, its"} price has swung ${size}${place ? `, the ${place} of the ${n} companies like it ${n === mates.length ? "here" : "that have traded that long"}` : ""}.`);
  }
  if (RULES >= 4 && i - born >= 12) {   // a new company may not have reached its first dividend yet
    const y = yieldOf(id), others = mates.filter(x => x !== id && i - firstIdx(x) >= 12).map(x => yieldOf(x)), many = others.length > 1;
    if (!y) out.push(many && others.every(v => v) ? "It's the only one like it here that pays no dividend." : "It pays no dividend.");
    else if (many && others.every(v => v < y)) out.push(`For its price, it pays the biggest dividend of the ${others.length + 1} companies like it.`);
  }
  return out.join(" ");
}
function aboutCompany(id) {
  const say = ABOUT[INSTR[id].name], apart = S[id][I()] > 0 ? apartLine(id) : "";
  return (say ? `<p class="about">${esc(say)}</p>` : "") + (apart ? `<p class="about">${esc(apart)}</p>` : "");
}
