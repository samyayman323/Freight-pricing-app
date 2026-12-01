# Pricing Desk – Air & Ocean freight pricing app

**The app is the single file `index.html`.** Open it in Chrome/Edge (PC or Android). Everything can be customised in ⚙️ Settings, so you don't need to edit any code.

## What it does
- **Requests (RFQs):** source (Sales / Agent / House client), Air / FCL / LCL / Land, import/export/cross-trade, Incoterm, AOL/AOD or POL/POD with type-ahead search (type "ban" and you get Bangkok BKK…), optional cities, commodity, HS code, DG, services (trucking, customs clearance, insurance…), pieces with L×W×H, chargeable weight and weight bracket (-45/+45/+100/+300/+500/+1000) calculated automatically, and containers (20GP/40HC/40FR…) in any mix.
- **Paste an email or WhatsApp message** and the app fills in the form ("Read text" works offline; "Read with AI" needs a Claude API key).
- **Agents:** pick the agents, email them all in one go (BCC), paste each agent's reply and it pulls out the airline or shipping line, rate, transit time, free time and validity. Each agent can send several options.
- **Comparison:** all options sorted from cheapest, with the gap to the best rate. Add one or more options to the quotation.
- **Quotation:** margin %, a sell price per line, a warning if you sell below cost, free time per container type, validity, remarks. You can download a PDF, send it on WhatsApp or by email, or copy the text.
- **Outcome:** Won / Lost (with the reason) / Cancelled, plus the sales feedback. Response time is measured automatically.
- **Dashboard (for the GM):** filter by period, customer (e.g. GEODIS), agent, mode, direction, country, salesperson or weight bracket. Shows requests, won, lost, conversion, revenue, cost, profit, margin, lost profit, response time and charts. You can download it as a PDF or Excel file.
- **Excel import:** upload any daily report. Columns are matched automatically, and you can save the mapping. Importing the same report again updates the rows instead of duplicating them.
- **Reports:** group by any field (customer × mode, agent × lane, lost reasons, monthly, weekly…) and export to Excel.
- **Agent feedback:** one click writes a performance message for each agent (sent / replied / times cheapest / won / lost / reasons).
- **Arabic / English** button in the header (Arabic is right-to-left, formal Arabic). Customer documents stay in English.

## Sharing with the team
By default, data is stored only on the device where the app is opened. To give everyone the same live data: Settings → Team sharing (free Supabase database, about 5 minutes). Put `index.html` on any web host and share the team link it gives you. No Claude account is needed.

## Editing the code
The code is in `src/`. Run `sh build.sh` to rebuild `index.html`.
