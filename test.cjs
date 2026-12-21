const strict = require('node:assert/strict');
const {estimate}=require("./engine.js");
const example = {sale:1000000,rate:1.5,interest:1,funds:1000000,days:10,cost:0};
function check(change, expected) {
  const result = estimate({...example,...change});
  for(const key in expected) strict.equal(result[key],expected[key],key);
}
// All expected amounts in paise.
check({}, {gross:1500000,charge:333333,net:1166667,extra:166667,late:1000000});
check({days:0},{charge:0,net:1500000});
check({funds:0,cost:200},{net:1480000,extra:0});
check({interest:0},{charge:0,extra:0});
check({days:45},{net:0});
check({days:60},{net:-500000});
check({funds:500000,days:12,cost:300.50},{charge:200000,net:1269950});
check({sale:1,rate:0.5,funds:0},{gross:1});
console.log('8 scenarios passed');

const {crush,ledger,parsePrices}=require('./engine.js');
const batch={kg:1000,seed:60,oil:38,cake:59,oilPrice:135,cakePrice:25,expense:3};
strict.deepEqual(crush(batch),{oilValue:5130000,cakeValue:1475000,revenue:6605000,
  net:305000,lossKg:30,outlay:6300000,ceiling:6305});
strict.throws(()=>crush({...batch,cake:63}));
strict.equal(crush({...batch,seed:63.05}).net,0);
strict.throws(()=>estimate({...example,days:-1}));
strict.throws(()=>estimate({...example,rate:101}));
strict.throws(()=>estimate({...example,sale:NaN}));
strict.throws(()=>estimate({...example,days:1.5}));
const a={date:'2026-01-01',crop:'groundnut',side:'buy',bags:10,weight:35,price:1500,fees:500};
const b={...a,price:1600,fees:0};
const c={...a,side:'sell',price:1700,fees:200};
strict.deepEqual(ledger([a,b,c]).summary,{grams:350000,basis:1575000,pnl:105000});
strict.equal(ledger([a,b,c,c]).summary.basis,0);
strict.equal(ledger([a,b,c,c]).summary.pnl,210000);
strict.equal(ledger([a,{...c,weight:25}]).summary.grams,100000);
strict.throws(()=>ledger([a,{...c,bags:11}]));
strict.throws(()=>ledger([a,{...c,crop:'castor'}]));
strict.throws(()=>ledger([{...a,date:'2026-02-29'}]));
strict.throws(()=>ledger([a,{...b,date:'2025-12-01'}]));
strict.throws(()=>ledger([{...a,bags:-1}]));
strict.throws(()=>ledger([{...a,side:'refund'}]));
strict.throws(()=>ledger([{...a,crop:'<script>'}]));
const row={state:'Gujarat',market:'Tharad',commodity:'Castor',arrival_date:'02/03/2026',
  min_price:5000, max_price:5500,modal_price:5200,variety:'A, B'};
const prices=parsePrices(JSON.stringify({records:[row,{...row,min_price:5300}]}));
strict.equal(prices.skipped,1);
strict.equal(prices.rows[0].date,'2026-03-02');
const csv='\uFEFFState,Market,Commodity,Arrival_Date,Min Price,Max_x0020_Price,Modal_Price,Variety\r\nGujarat,Tharad,Castor,02/03/2026,5000,5500,5200,"A, B"\r\n';
strict.deepEqual(parsePrices(csv).rows,prices.rows);
strict.throws(()=>parsePrices('a,b\n1,2'));
strict.throws(()=>parsePrices('{"status":"error","records":[]}'));
strict.throws(()=>parsePrices(JSON.stringify([{...row,arrival_date:'30/02/2026'}])));
strict.deepEqual(parsePrices('{"records":[]}').rows,[]);
console.log('Mill, input validation, stock and market import tests passed.');
