# AgriMarket India

Open-source agricultural toolkit for Indian farmers, traders and APMC commission agents. Features mandi prices, commission and interest calculators, oil mill profitability analysis, inventory management and multilingual support in Hindi, Gujarati and English.

The calculators and stock book work offline. Choose Hindi, Gujarati or English in the header. No account, package install or build step is required for the calculators.

**हिन्दी** — ZIP निकालें और इसी फ़ोल्डर की `index.html` फ़ाइल Chrome या Edge में खोलें। कमीशन, मिल और स्टॉक के लिए इंटरनेट की ज़रूरत नहीं है। रोज़ स्टॉक का बैकअप अलग सुरक्षित फ़ोल्डर में रखें। उदाहरण के भाव बदलना न भूलें।

**ગુજરાતી** — ZIP કાઢીને આ જ ફોલ્ડરની `index.html` ફાઇલ ખોલો. ઉપરની યાદીમાંથી ગુજરાતી પસંદ કરો. કમિશન, મિલ અને સ્ટોક માટે ઇન્ટરનેટ જરૂરી નથી. રોજ સ્ટોકનો બૅકઅપ અલગ સુરક્ષિત ફોલ્ડરમાં રાખો. ઉદાહરણના ભાવ બદલીને પોતાના આંકડા ભરો.

## Start

Extract all files together. Open `index.html` in a recent Chrome, Edge or Firefox browser. For more predictable storage, serve the project from a consistent local origin with the following optional command, then visit http://127.0.0.1:8080 in your browser.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

### Commission

Enter sale value and financed principal independently. Measure the funding gap from farmer payout to buyer settlement. Commission = sales × commission rate / 100. Interest = principal × monthly percentage × days / 3000. The tool rounds both to paise before deducting interest and other costs. It also tests a five-day delay.

For a ₹10,00,000 sale fully financed at 1% monthly with 1.5% commission and no other costs, 10 days leaves ₹11,666.67 and 15 days leaves ₹10,000. This assumes simple interest, constant principal and a 30-day month. Only entered costs are included.

### Mill margin

Use kg throughout. Enter seed price and processing costs per kg of incoming seed, then enter separate oil and cake yields as percentages of input weight and prices per kg of each output. Combined yield cannot exceed 100%. The residual receives no revenue. Break-even seed price = (output revenue − non-seed costs) / input kg, rounded to ₹0.01/kg. The example is hypothetical. This calculation is for crushing, separate from an agent's commission.

### Stock book

1. Enter a purchase with bag count, kg per bag, price per bag and total expenses. Add a sale using the same units. Dates must be chronological.
2. Purchases add expenses to the cost basis. A sale removes the corresponding share of weighted average cost and subtracts selling expenses from proceeds. A sale larger than the remaining weight is rejected.
3. Use Undo for the last entry. Export CSV for a spreadsheet, or JSON for a restorable backup. Restoring replaces the current ledger after confirmation. The screen shows the latest 100 transactions. Export includes the whole book.

All grades of each crop are pooled. Do not rely on this for lot traceability or separate customer ownership. Up to 10,000 entries are supported. Stock data stays in the current browser's local storage, unencrypted. A different browser, address, file path, private window, or clearing browsing data may hide or remove the ledger. Use one tab and keep backups outside this project directory. No synchronization or account recovery is provided. Calculator drafts are temporary.

### Daily prices

The source is the Directorate of Marketing and Inspection's [AGMARKNET daily wholesale price dataset on data.gov.in](https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi). This project is independent. Rates are reported observations, not real-time quotes. No market data or credentials are bundled.

- Open **Mandi prices**, enter exact English state and market names as published and enter your own data.gov.in API key. Fetch requests up to 500 matching records from the daily resource. A market may not report each day. Check dates, grades, units and spelling. The key is sent directly to api.data.gov.in in the request URL. It is not written to the ledger. Avoid sharing network logs.
- If API access or browser cross-origin restrictions block retrieval, download the CSV or JSON from the source and use **Open CSV or JSON**. File imports are independent of the API filters. Use the search box to narrow records. The [eNAM price dashboard](https://www.enam.gov.in/web/dashboard/live_price) is available for a separate cross-check.
- Use UTF-8 comma-delimited CSV or a JSON array / object with a records array. Required fields are state, market, commodity, arrival_date (DD/MM/YYYY, DD-MM-YYYY or YYYY-MM-DD), min_price, modal_price and max_price in rupees per quintal. Optional fields are variety and grade. Price columns must contain plain numbers. Invalid rows are excluded. Up to 15 MB and 100,000 rows per file. The newest 200 matches are displayed.
- Modal bag value = modal price per 100 kg × bag kg / 100. Do not compare unlike grades or assume a modal rate is a guaranteed sale. Imported records remain in memory only.

## Development and feedback

The browser uses plain HTML, CSS and JavaScript. Run `node test.cjs` with Node.js 18+ for the calculation and input tests. The optional browser smoke test is documented in TESTING.md.

For bug reports, describe the steps, language, units, expected and actual results. Use invented figures. Never post a buyer's name, invoices, bank details, backups or API keys. When proposing a formula change, add a reproducible test case.

## License

[MIT](LICENSE). The license covers the project code. Data from third-party providers is subject to the source terms.
