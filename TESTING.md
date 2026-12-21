# Release checks

Run the calculation tests with `node test.cjs`. For the optional browser check, serve this directory locally as described in README.md and open `http://127.0.0.1:8080/smoke.html`. Use an isolated browser profile for testing. The smoke page only edits temporary calculator fields and changes languages. It does not write trades or fetch prices.

## Manual checks before use

- At a phone width and desktop width, open all four sections. Switch between Hindi, Gujarati and English. Confirm the entered values survive tab changes.
- In Commission, change 10 days to 15. Expect ₹10,000.00. Enter a negative day count. The total should disappear until corrected. Reset the example.
- In Mill margin, the example yields ₹3,050.00 and a break-even buying price of ₹63.05/kg. Increase cake yield to 63% and check that the combined yield warning appears.
- Use an empty test book. Buy 10 bags of 35 kg at ₹1,500/bag with total expenses of ₹500. Sell 4 bags at ₹1,700/bag with total expenses of ₹100. Expect 210 kg, ₹9,300 basis, ₹500 realized gain. Try selling seven more bags and expect rejection. Back up JSON, undo, then restore and check the totals again.
- Save the following synthetic CSV as a UTF-8 file and open it in Mandi prices. At 35 kg per bag, ₹5,200 per quintal converts to ₹1,820.00 per bag. Search for a different market and check that no unrelated price is shown.

```csv
state,market,commodity,variety,arrival_date,min_price,modal_price,max_price
Gujarat,Example,Castor,Test,01/01/2026,5000,5200,5500
```

- For an online check use your own key and compare the exact date, mandi, commodity, variety and reported prices to the source. No key is required for file imports.
