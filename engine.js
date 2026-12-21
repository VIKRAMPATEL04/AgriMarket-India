'use strict';
// Monetary results are integer paise. Keep inputs in rupees and percentage points.
const Agri = (() => {
  const scaled = (n, k) => BigInt(Math.round(n * k));
  const divide = (n, d) => Number((n + d/2n) / d);
  function check(ok) {
    if (!ok) throw new RangeError('Invalid input');
  }
  function valid(n, max, scale=100, min=0) {
    return Number.isFinite(n) && n>=min && n<=max &&
      Math.abs(n*scale - Math.round(n*scale)) < 0.0001;
  }

  function estimate({sale,rate,interest,funds,days,cost}) {
    check(valid(sale,1e10,100,0.01) && valid(funds,1e10) && valid(cost,1e10) &&
      valid(rate,100,1000) && valid(interest,100,1000) && valid(days,3650,1));
    const gross = divide(scaled(sale,100)*scaled(rate,1000),100000n);
    const finance = d => divide(scaled(funds,100)*scaled(interest,1000)*BigInt(d),3000000n);
    const charge=finance(days), other=Math.round(cost*100), net=gross-charge-other;
    const extra=finance(days+5)-charge;
    return {gross,charge,other,net,extra,late:net-extra};
  }

  function crush({kg,seed,oil,cake,oilPrice,cakePrice,expense}) {
    check(valid(kg,1e6,100,0.01) && valid(oil,100) && valid(cake,100) &&
      oil+cake<=100 && [seed,oilPrice,cakePrice,expense].every(v=>valid(v,1e5)));
    const weight=scaled(kg,100);
    const value=(percent, price)=>divide(weight*scaled(percent,100)*scaled(price,100),1000000n);
    const oilValue=value(oil,oilPrice), cakeValue=value(cake,cakePrice);
    const outlay=value(100,seed)+value(100,expense);
    const revenue=oilValue+cakeValue;
    return {oilValue,cakeValue,outlay,revenue,net:revenue-outlay,
      ceiling:Math.round((oilValue+cakeValue-value(100,expense))/kg),
      lossKg:kg*(100-oil-cake)/100};
  }

  const crops=['groundnut','mustard','castor','cumin','psyllium','fennel'];
  function isDate(s) {
    if (typeof s!=='string' || !/^20\d\d-\d\d-\d\d$/.test(s)) return false;
    const date=new Date(s+'T00:00:00Z');
    return Number.isFinite(+date) && date.toISOString().slice(0,10)===s;
  }
  // Quantities in grams; partial sales allocate the weighted average book cost.
  function ledger(rows) {
    check(Array.isArray(rows) && rows.length<=10000);
    const items=Object.fromEntries(crops.map(c=>[c,{grams:0,basis:0,pnl:0}]));
    let last='';
    const history=rows.map(row=>{
      const {date,crop,side,bags,weight,price,fees}=row;
      check(isDate(date) && date>=last && crops.includes(crop) &&
        ['buy','sell'].includes(side) && valid(bags,100000,1,1) &&
        valid(weight,1000,1000,0.001) && valid(price,1000000) && valid(fees,1e9));
      last=date;
      const grams=bags*Math.round(weight*1000), item=items[crop];
      const total=bags*Math.round(price*100)+(side==='buy'?1:-1)*Math.round(fees*100);
      let pnl=0;
      if (side==='buy') {
        item.grams+=grams;
        item.basis+=total;
      } else {
        check(grams<=item.grams);
        const removed=divide(BigInt(item.basis)*BigInt(grams), BigInt(item.grams));
        item.grams-=grams;
        item.basis-=removed;
        pnl=total-removed;
        item.pnl+=pnl;
      }
      check(Number.isSafeInteger(item.basis) && Number.isSafeInteger(item.pnl));
      return {date,crop,side,bags,weight,price,fees,grams,total,pnl};
    });
    const summary=Object.values(items).reduce((s,r)=>({
      grams:s.grams+r.grams,basis:s.basis+r.basis,pnl:s.pnl+r.pnl
    }),{grams:0,basis:0,pnl:0});
    check(Number.isSafeInteger(summary.basis) && Number.isSafeInteger(summary.pnl));
    return {history,items,summary};
  }
  function csv(text) {
    const rows=[];
    let row=[], value='', quote=false;
    for(let i=0;i<=text.length;i++) {
      const c=i===text.length?'\n':text[i];
      if(c==='"') {
        if(quote && text[i+1]==='"') {value+='"';i++;}
        else quote=!quote;
      } else if(!quote && (c===',' || c==='\n')) {
        row.push(value.trim()); value='';
        if(c==='\n') {if(row.some(Boolean)) rows.push(row); row=[];}
      } else value+=c;
    }
    check(!quote && rows.length>0);
    const keys=rows.shift();
    return rows.map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]])));
  }
  function parsePrices(text) {
    const src=text.replace(/^\uFEFF/,'').trim();
    const body=/^[\[{]/.test(src)?JSON.parse(src):csv(src);
    const rows=Array.isArray(body)?body:body.records;
    check(Array.isArray(rows) && rows.length<=100000);
    if(body.status) check(String(body.status).toLowerCase()==='ok' || body.status===200);
    const clean=rows.flatMap(row=>{
      if(!row || typeof row!=='object') return [];
      const r=Object.fromEntries(Object.entries(row).map(([k,v])=>[
        k.toLowerCase().replace(/_x0020_|[^a-z0-9]/g,''),String(v??'').trim()
      ]));
      const date=(r.arrivaldate||'').replace(/^(\d\d)[\/-](\d\d)[\/-](\d{4})$/,'$3-$2-$1');
      const prices=[r.minprice,r.modalprice,r.maxprice];
      if(!isDate(date)||!r.commodity||!r.market||!r.state||
        !prices.every(x=>/^\d+(\.\d+)?$/.test(x) && +x>0 && +x<1e8)) return [];
      const [min,modal,max]=prices.map(Number);
      if(min>modal||modal>max) return [];
      return [{date,market:r.market,state:r.state,commodity:r.commodity,
        variety:[r.variety,r.grade].filter(Boolean).join(' · '),min,modal,max}];
    });
    check(!rows.length || clean.length);
    return {rows:clean.sort((a,b)=>b.date.localeCompare(a.date)),skipped:rows.length-clean.length};
  }
  return {estimate,crush,crops,ledger,parsePrices};
})();
if(typeof module!=='undefined') module.exports=Agri;
