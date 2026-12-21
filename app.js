'use strict';
const $=id=>document.getElementById(id);
const storeKey='agri.india.stock.v1';
let lang=0, page=0, trades=[], stamp=null, storageOK=true, priceRows=[], priceSource='', skipped=0;
const drafts=[{}, {}, {}, {}];
const t=(hi,gu,en)=>[hi,gu,en][lang];
const text=s=>s.split('|')[lang] || s;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>n.toLocaleString('en-IN',{maximumFractionDigits:3});
const money=p=>(p<0?'−':'')+'₹'+(Math.abs(p)/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const kg=g=>num(g/1000)+' kg';
const dateIST=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
const cropNames=['मूंगफली|મગફળી|Groundnut','सरसों|રાયડો|Mustard','अरंडी|એરંડા|Castor','जीरा|જીરું|Cumin','इसबगोल|ઈસબગુલ|Psyllium','सौंफ|વરિયાળી|Fennel'];
const cropName=c=>text(cropNames[Agri.crops.indexOf(c)]);
const tabs=['कमीशन|કમિશન|Commission','मिल हिसाब|મિલ હિસાબ|Mill margin','स्टॉक|સ્ટોક|Stock book','मंडी भाव|બજાર ભાવ|Mandi prices'];
const icons=[
 'M5 19L19 5 M9 7a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0 M20 17a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0',
 'M3 21V10l6 3v-3l6 3V4h5l1 17z M7 17h2m4 0h2',
 'M2 7l10-5 10 5v10l-10 5-10-5z M2 7l10 5 10-5 M12 12v10 M7 5l10 5',
 'M3 3v18h18 M6 15l5-6 4 3 6-8'
];
const action=(id,label,primary=false)=>'<button type="button" id="'+id+'" class="'+(primary?'primary':'')+'">'+text(label)+'</button>';
const heading=(title,sub)=>'<h1>'+text(title)+'</h1><p>'+text(sub)+'</p>';
const field=(id,label,def,max=1e10,min=0,step=.01,wide=false)=>`<label class="${wide?'full':''}">${text(label)}<input required name="${id}" type="number" min="${min}" max="${max}" step="${step}" value="${esc(drafts[page][id]??def)}"></label>`;
const row=(label,value)=>'<div class="row"><span>'+text(label)+'</span><b>'+value+'</b></div>';
const hero=(label,p)=>'<small>'+text(label)+'</small><strong class="'+(p<0?'loss':'')+'">'+money(p)+'</strong>';
const table=(titles,rows)=>'<div class="table"><table><thead><tr>'+titles.map(x=>'<th>'+text(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
function notice(msg,error=false) {
  $('notice').className=error?'error':'';
  $('notice').textContent=msg;
}
function saveDraft(){
  const form=$('form');
  if(form) drafts[page]=Object.fromEntries(new FormData(form));
}
function render(next) {
  saveDraft();
  page=next;
  document.documentElement.lang=['hi','gu','en'][lang];
  $('print').textContent=t('प्रिंट करें','પ્રિન્ટ કરો','Print');
  $('nav').innerHTML=tabs.map((v,i)=>`<button ${i===page?'aria-current="page"':''}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[i]}"/></svg>${text(v)}</button>`).join('');
  [...$('nav').children].forEach((b,i)=>b.onclick=()=>render(i));
  [commission,mill,stock,prices][page]();
}
function calculator(head,fields,note,compute) {
  $('main').innerHTML=head+'<div class="grid"><form id="form" class="card"><div class="fields">'+fields+
    '</div><div class="actions">'+action('reset','उदाहरण भरें|ઉદાહરણ ભરો|Reset example')+
    '<p>'+text(note)+'</p></div></form><article id="out" aria-live="polite"></article></div>';
  const form=$('form');
  function update(){
    const args=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]));
    try {
      if(!form.checkValidity()) throw Error();
      $('out').innerHTML=compute(args);
    } catch {
      $('out').innerHTML='<span class="error">'+(page===1&&args.oil+args.cake>100?
        t('तेल और खली का योग 100% से अधिक है।','તેલ અને ખોળનો સરવાળો 100% થી વધારે છે.','Oil and cake yields exceed 100%.'):
        t('लाल फ़ील्ड में सही मान भरें।','લાલ ખાનામાં યોગ્ય આંકડા ભરો.','Check the highlighted fields.'))+'</span>';
    }
  }
  form.oninput=update;
  form.onsubmit=e=>e.preventDefault();
  $('reset').onclick=()=>{drafts[page]={};[commission,mill][page]();};
  update();
}

function commission(){
  calculator(heading('कमीशन में से कितना बचेगा?|કમિશનમાંથી કેટલું બચશે?|How much commission will you keep?',
    'किसान को भुगतान से खरीदार की रकम मिलने तक के दिन गिनें।|ખેડૂતને ચૂકવણીથી ખરીદદાર પાસેથી રકમ મળે ત્યાં સુધીના દિવસ ગણો.|Count the days between paying the farmer and receiving the buyer’s payment.'),
    field('sale','कुल बिक्री (₹)|કુલ વેચાણ (₹)|Sale value (₹)',1000000,1e10,.01,.01,true)+
    field('rate','कमीशन (%)|કમિશન (%)|Commission (%)',1.5,100,0,.001)+
    field('interest','मासिक ब्याज (%)|માસિક વ્યાજ (%)|Monthly interest (%)',1,100,0,.001)+
    field('funds','ब्याज वाली रकम (₹)|વ્યાજવાળી રકમ (₹)|Financed principal (₹)',1000000,1e10,0,.01,true)+
    field('days','दिन|દિવસ|Days',10,3650,0,1)+field('cost','अन्य खर्च (₹)|અન્ય ખર્ચ (₹)|Other costs (₹)',0),
    'बिक्री और ब्याज वाली रकम अलग भरें। साधारण ब्याज में महीना 30 दिन का है। केवल दर्ज खर्च कटते हैं।|વેચાણ અને વ્યાજવાળી રકમ અલગ ભરો. સાદું વ્યાજ 30 દિવસના મહિને ગણાય છે. ફક્ત દાખલ કરેલા ખર્ચ કપાય છે.|Enter sales and principal separately. Simple interest uses a 30-day month. Only entered costs are deducted.',
    a=>{
      const r=Agri.estimate(a);
      return hero('ब्याज और खर्च के बाद|વ્યાજ અને ખર્ચ પછી|After interest and costs',r.net)+
        row('कुल कमीशन|કુલ કમિશન|Gross commission',money(r.gross))+
        row('ब्याज खर्च|વ્યાજ ખર્ચ|Interest cost',money(r.charge))+
        row('अन्य खर्च|અન્ય ખર્ચ|Other costs',money(r.other))+
        row('बिक्री पर शेष|વેચાણ પર બાકી|Share of sale',(r.net/a.sale).toFixed(3)+'%')+
        '<aside>'+t('5 दिन की और देरी','વધુ 5 દિવસ મોડું','5 more days of delay')+
        row('अतिरिक्त ब्याज|વધારાનું વ્યાજ|Extra interest',money(r.extra))+
        row('तब बचेगा|ત્યારે બચશે|Remaining amount',money(r.late))+'</aside>';
    });
}

function mill(){
  calculator(heading('तेल मिल का हिसाब|તેલ મિલનો હિસાબ|Oil mill margin',
    'उदाहरण के भाव बदलकर अपने बैच का खर्च और कमाई देखें।|ઉદાહરણના ભાવ બદલી તમારા જથ્થાનો ખર્ચ અને આવક જુઓ.|Replace the example rates with your own batch costs and yields.'),
    field('kg','बीज (kg)|બીજ (kg)|Seed input (kg)',1000,1e6,.01)+field('seed','बीज भाव (₹/kg)|બીજ ભાવ (₹/kg)|Seed price (₹/kg)',60,1e5)+
    field('oil','तेल की उपज (%)|તેલની ઉપજ (%)|Oil yield (%)',38,100)+field('cake','खली की उपज (%)|ખોળની ઉપજ (%)|Cake yield (%)',59,100)+
    field('oilPrice','तेल (₹/kg)|તેલ (₹/kg)|Oil (₹/kg)',135,1e5)+field('cakePrice','खली (₹/kg)|ખોળ (₹/kg)|Cake (₹/kg)',25,1e5)+
    field('expense','पेराई, भाड़ा व अन्य खर्च (₹/kg बीज)|પિલાણ, ભાડું અને બીજો ખર્ચ (₹/kg બીજ)|Crushing, freight and overhead (₹/kg seed)',3,1e5,0,.01,true),
    'बची मात्रा को बिना बिक्री मूल्य का नुकसान माना है। भाव केवल उदाहरण हैं।|બાકીના વજનનું વેચાણ મૂલ્ય શૂન્ય ગણ્યું છે. ભાવ ઉદાહરણ માટે છે.|Residual weight has zero salvage value. Rates are illustrative.',
    a=>{
      const r=Agri.crush(a);
      return hero('बैच का अनुमानित मार्जिन|જથ્થાનું અંદાજિત માર્જિન|Estimated batch margin',r.net)+
        row('तेल|તેલ|Oil',num(a.kg*a.oil/100)+' kg · '+money(r.oilValue))+
        row('खली|ખોળ|Cake',num(a.kg*a.cake/100)+' kg · '+money(r.cakeValue))+
        row('वजन घटत|વજન ઘટ|Weight loss',num(r.lossKg)+' kg')+
        row('कुल आमदनी|કુલ આવક|Revenue',money(r.revenue))+
        row('कुल लागत|કુલ ખર્ચ|Total cost',money(r.outlay))+
        '<aside>'+row('शून्य मार्जिन पर बीज भाव|શૂન્ય માર્જિન પર બીજ ભાવ|Break-even seed price',money(r.ceiling)+'/kg')+'</aside>';
    });
}

function download(name,body,type) {
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([body],{type}));
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function cleanBook(data){
  if(data?.version!==1 || !Array.isArray(data.trades)) throw Error();
  return Agri.ledger(data.trades).history.map(({date,crop,side,bags,weight,price,fees})=>
    ({date,crop,side,bags,weight,price,fees}));
}
function loadBook(){
  try{
    stamp=localStorage.getItem(storeKey);
    if(stamp!==null) trades=cleanBook(JSON.parse(stamp));
    storageOK=true;
  }catch{storageOK=false;}
}
const storageError=()=>t('स्टॉक सिर्फ इस टैब में है। बंद करने से पहले बैकअप लें।','સ્ટોક ફક્ત આ ટૅબમાં છે. બંધ કરતા પહેલા બૅકઅપ લો.','Session only. Download a backup before closing this tab.');
function commit(next){
  const cleaned=cleanBook({version:1,trades:next});
  if(storageOK){
    try{
      if(localStorage.getItem(storeKey)!==stamp){
        notice(t('दूसरे टैब में स्टॉक बदला है। पेज फिर खोलें।','બીજા ટૅબમાં સ્ટોક બદલાયો છે. પાનું ફરી ખોલો.','Another tab changed the ledger. Reload before editing.'),true);
        return;
      }
      const payload=JSON.stringify({version:1,trades:cleaned});
      localStorage.setItem(storeKey,payload);
      stamp=payload;
    }catch{storageOK=false;}
  }
  trades=cleaned;
  saveDraft();
  drafts[2].bags='';
  drafts[2].price='';
  drafts[2].fees=0;
  stock();
  if(storageOK) notice(t('स्टॉक अपडेट हुआ।','સ્ટોક અપડેટ થયો.','Stock updated.'));
}
function stock(){
  const {items,summary:s,history}=Agri.ledger(trades);
  const buy='खरीद|ખરીદી|Buy', sell='बिक्री|વેચાણ|Sell', crop='फसल|પાક|Crop', date='तारीख|તારીખ|Date';
  const pnl='बिक्री पर लाभ/हानि|વેચાણ પર નફો/નુકસાન|Realized P&L';
  const amount='लागत|પડતર|Book cost';
  const side='लेनदेन|વ્યવહાર|Entry';
  const options=(name,label,keys,labels)=>'<label>'+text(label)+'<select name="'+name+'">'+keys.map((k,i)=>
    '<option value="'+k+'" '+(drafts[2][name]===k?'selected':'')+'>'+text(labels[i])+'</option>').join('')+'</select></label>';
  const byCrop=Agri.crops.filter(c=>history.some(r=>r.crop===c)).map(c=>{
    const x=items[c];
    return [cropName(c),kg(x.grams),x.grams?money(Math.round(x.basis*1000/x.grams)):'—',money(x.basis),money(x.pnl)];
  });
  $('main').innerHTML=heading('स्टॉक बही|સ્ટોક ખાતું|Stock book',
    'एक ही फसल की सभी किस्मों का औसत साथ गिना जाता है। एंट्री तारीख के क्रम में करें।|એક પાકની બધી જાતોની સરેરાશ સાથે ગણાય છે. તારીખના ક્રમમાં નોંધ કરો.|All grades of one crop share a weighted average cost. Enter transactions in date order.')+
    '<div class="grid"><form id="form" class="card"><div class="fields">'+
    options('crop',crop,Agri.crops,cropNames)+options('side',side,['buy','sell'],[buy,sell])+
    '<label class="full">'+text(date)+'<input type="date" required min="'+(trades.at(-1)?.date||'2000-01-01')+'" max="'+dateIST()+'" name="date" value="'+esc(drafts[2].date||dateIST())+'"></label>'+
    field('bags','बोरियाँ|બોરી|Bags','',100000,1,1)+field('weight','प्रति बोरी (kg)|બોરી દીઠ (kg)|kg per bag',35,1000,.001,.001)+
    field('price','भाव (₹/बोरी)|ભાવ (₹/બોરી)|Price (₹/bag)','',1e6)+field('fees','कुल खर्च (₹)|કુલ ખર્ચ (₹)|Total costs (₹)',0,1e9)+
    '</div><div class="actions"><button class="primary">'+t('एंट्री जोड़ें','નોંધ ઉમેરો','Record trade')+'</button></div>'+
    '<p id="notice" role="status"></p></form><article>'+hero(amount,s.basis)+
    row('बचा वजन|બાકી વજન|On hand',kg(s.grams))+row(pnl,money(s.pnl))+
    row('कुल एंट्री|કુલ નોંધ|Entries',num(history.length))+
    '<aside>'+t('डेटा इसी ब्राउज़र में रहता है। नियमित बैकअप लें।','ડેટા આ જ બ્રાઉઝરમાં રહે છે. નિયમિત બૅકઅપ લો.','Stored in this browser only. Download backups regularly.')+'</aside></article></div>'+
    '<div class="card spaced"><h2>'+t('फसलवार स्टॉक','પાક પ્રમાણે સ્ટોક','Inventory by crop')+'</h2>'+
    (byCrop.length?table([crop,'kg','औसत ₹/kg|સરેરાશ ₹/kg|Avg ₹/kg',amount,pnl],byCrop):'<p>'+t('अभी कोई एंट्री नहीं है।','હજી કોઈ નોંધ નથી.','No entries yet.')+'</p>')+
    '<div class="actions">'+action('backup','बैकअप लें|બૅકઅપ લો|Backup JSON')+
    '<label class="button">'+t('बैकअप खोलें','બૅકઅપ ખોલો','Restore JSON')+'<input class="sr" type="file" id="restore" accept=".json"></label>'+
    (history.length?action('csv','CSV')+action('undo','पिछली एंट्री हटाएँ|છેલ્લી નોંધ દૂર કરો|Undo last'):'')+'</div></div>'+
    (history.length?'<div class="card"><h2>'+t('हाल की 100 एंट्री','છેલ્લી 100 નોંધ','Latest 100 entries')+'</h2>'+
    table([date,crop,side,'बोरी × kg|બોરી × kg|Bags × kg','₹/बोरी|₹/બોરી|₹/bag','खर्च|ખર્ચ|Costs','रकम|રકમ|Amount',pnl],
    history.slice(-100).reverse().map(r=>[r.date,cropName(r.crop),text(r.side==='sell'?sell:buy),r.bags+' × '+r.weight,money(Math.round(r.price*100)),money(Math.round(r.fees*100)),money(r.total),r.side==='sell'?money(r.pnl):'—']))+'</div>':'');
  if(!storageOK) notice(storageError(),true);
  const f=$('form');
  f.onsubmit=e=>{
    e.preventDefault();
    const r=Object.fromEntries(new FormData(f));
    for(const k of ['bags','price','fees','weight']) r[k]=Number(r[k]);
    try{commit([...trades,r]);}
    catch{notice(t('स्टॉक, तारीख और मात्रा जाँचें। उपलब्ध वजन से अधिक बिक्री संभव नहीं है।','સ્ટોક, તારીખ અને જથ્થો તપાસો. ઉપલબ્ધ વજનથી વધારે વેચાણ ન થઈ શકે.','Check the date and quantities. Sales cannot exceed available stock.'),true);}
  };
  $('backup').onclick=()=>download('stock-'+dateIST()+'.json',JSON.stringify({version:1,trades},null,2),'application/json');
  $('restore').onchange=async e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(!file) return;
    try{
      if(file.size>5000000) throw Error();
      const data=cleanBook(JSON.parse(await file.text()));
      if(page!==2)return;
      if(data.some(r=>r.date>dateIST())) throw Error();
      if(confirm(t('मौजूदा बही की जगह बैकअप खोलें? एंट्री ','હાલનું ખાતું બદલી બૅકઅપ ખોલવું છે? નોંધ ','Replace current book with backup? Entries ')+data.length)) commit(data);
    }catch{if(page===2)notice(t('बैकअप सही नहीं है।','બૅકઅપ માન્ય નથી.','Invalid backup.'),true);}
  };
  if(!history.length) return;
  $('undo').onclick=()=>{if(confirm(t('आखिरी एंट्री हटाएँ?','છેલ્લી નોંધ દૂર કરવી છે?','Remove the last entry?'))) commit(trades.slice(0,-1));};
  $('csv').onclick=()=>download('trades-'+dateIST()+'.csv','date,crop,type,bags,kg_per_bag,price_per_bag_INR,fees_INR,total_INR,realized_INR\r\n'+
    history.map(r=>[r.date,r.crop,r.side,r.bags,r.weight,r.price,r.fees,(r.total/100).toFixed(2),(r.pnl/100).toFixed(2)].join(',')).join('\r\n'),'text/csv');
}

function prices(){
  const market='मंडी|માર્કેટ|Market', state='राज्य|રાજ્ય|State';
  $('main').innerHTML=heading('मंडी भाव|બજાર ભાવ|Mandi prices',
    'रोज़ प्रकाशित थोक भाव, ₹ प्रति क्विंटल (100 kg)। सौदा करने से पहले तारीख और किस्म मिलाएँ।|રોજ પ્રકાશિત જથ્થાબંધ ભાવ, ₹ પ્રતિ ક્વિન્ટલ (100 kg). તારીખ અને જાત તપાસો.|Published daily wholesale rates in ₹ per quintal (100 kg). Check the reporting date and grade.')+
    '<div class="card"><div class="fields"><label>'+text(state)+'<input id="state" value="Gujarat"></label><label>'+text(market)+
    '<input id="market" value="Tharad"></label><label class="full private">data.gov.in API key<input id="key" type="password" autocomplete="off"></label></div>'+
    '<div class="actions">'+action('fetchPrices','भाव मँगाएँ|ભાવ મેળવો|Fetch prices',true)+
    '<label class="button">'+t('CSV या JSON खोलें','CSV અથવા JSON ખોલો','Open CSV or JSON')+'<input class="sr" type="file" id="file" accept=".csv,.json"></label>'+
    '<a href="https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi" target="_blank" rel="noreferrer">data.gov.in ↗</a>'+
    '<a href="https://www.enam.gov.in/web/dashboard/live_price" target="_blank" rel="noreferrer">eNAM ↗</a></div>'+
    '<p class="hint">'+t('अपनी API key से अंग्रेज़ी नाम पर 500 तक रिकॉर्ड मँगाएँ। key सेव नहीं होती। बिना key के सरकारी फ़ाइल खोलें।',
      'પોતાની API key અને અંગ્રેજી નામથી 500 સુધીની નોંધ મેળવો. key સંગ્રહિત થતી નથી. key વિના સરકારી ફાઇલ ખોલો.',
      'Fetch up to 500 records using English names and your API key. The key is not saved. A government data file works offline.')+'</p>'+
    '<p id="notice" role="status"></p></div><div class="card"><div class="fields"><label>'+
    t('लोड हुए भाव में खोजें','લોડ કરેલા ભાવમાં શોધો','Search loaded rows')+
    '<input type="search" id="query" placeholder="Tharad, Groundnut…"></label>'+
    field('bag','बोरी का वजन (kg)|બોરીનું વજન (kg)|Bag weight (kg)',35,1000,.001,.001)+
    '</div><div id="results" aria-live="polite"></div></div>';
  const box=$('results'), bag=box.parentElement.querySelector('[name=bag]');
  function display(){
    const q=$('query').value.toLowerCase().trim().split(/\s+/);
    const rows=priceRows.filter(r=>q.every(w=>[r.market,r.state,r.commodity,r.variety,r.date].join(' ').toLowerCase().includes(w)));
    const note=priceSource?priceSource+' · '+t('मेल खाती पंक्तियाँ ','મળતી નોંધ ','Matches ')+rows.length+' / '+priceRows.length+
      (skipped?' · '+t('छोड़ी गईं ','છોડેલી ','Skipped ')+skipped:'')+
      (rows.length>200?' · '+t('पहली 200','પહેલી 200','First 200'):''):
      t('अभी कोई भाव लोड नहीं हुआ।','કોઈ ભાવ લોડ થયો નથી.','No rates loaded yet.');
    box.innerHTML='<p class="hint">'+esc(note)+'</p>'+(rows.length?table([
      'तारीख|તારીખ|Reported',state,market,'फसल|પાક|Crop','किस्म / ग्रेड|જાત / ગ્રેડ|Variety / grade',
      'न्यूनतम|લઘુત્તમ|Min','अधिकतम|મહત્તમ|Max','मोडल|મોડલ|Modal','मोडल ₹/बोरी|મોડલ ₹/બોરી|Modal ₹/bag'
    ],rows.slice(0,200).map(r=>[r.date,r.state,r.market,r.commodity,r.variety,num(r.min),num(r.max),num(r.modal),
      bag.checkValidity()?money(Math.round(r.modal*Number(bag.value))):'—'])):'');
  }
  function apply(raw,src,filter){
    const parsed=Agri.parsePrices(raw);
    priceRows=filter?parsed.rows.filter(filter):parsed.rows;
    skipped=parsed.skipped;
    priceSource=src;
    $('query').value='';
    display();
    notice(priceRows.length?'':t('इस मंडी का डेटा नहीं मिला। नाम और स्रोत जाँचें।','આ માર્કેટનો ડેટા મળ્યો નથી. નામ અને સ્રોત તપાસો.','No matching records. Check market spelling and source.'),!priceRows.length);
  }
  const fail=()=>{
    priceRows=[];priceSource='';skipped=0;display();
    notice(t('भाव नहीं मिले। key, इंटरनेट या फ़ाइल के कॉलम जाँचें। सरकारी CSV भी खोल सकते हैं।',
      'ભાવ મળ્યા નથી. key, ઇન્ટરનેટ અથવા ફાઇલના કૉલમ તપાસો. સરકારી CSV પણ ખોલી શકો છો.',
      'Could not load prices. Check the key, network or file headers. Try a downloaded government CSV.'),true);
  };
  $('query').oninput=bag.oninput=display;
  let request=0;
  const active=n=>n===request && box===$('results');
  $('file').onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    const id=++request;
    $('fetchPrices').disabled=false;
    e.target.value='';
    try{
      if(file.size>15000000)throw Error();
      const raw=await file.text();
      if(active(id))apply(raw,t('फ़ाइल ','ફાઇલ ','File ')+file.name);
    }catch{if(active(id))fail();}
  };
  $('fetchPrices').onclick=async()=>{
    const state=$('state').value.trim(), market=$('market').value.trim(), key=$('key').value.trim();
    if(!state||!market||!key){
      notice(t('राज्य, मंडी और API key भरें।','રાજ્ય, માર્કેટ અને API key ભરો.','Enter a state, market and API key.'),true);
      return;
    }
    const id=++request;
    $('key').value='';
    $('fetchPrices').disabled=true;
    notice(t('भाव आ रहे हैं…','ભાવ મેળવી રહ્યા છીએ…','Loading prices…'));
    const url=new URL('https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070');
    url.search=new URLSearchParams({'api-key':key,format:'json',limit:500,'filters[state]':state,'filters[market]':market});
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),18000);
    try{
      const response=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
      if(!response.ok)throw Error();
      const raw=await response.text();
      if(active(id))apply(raw,'data.gov.in · '+state+' / '+market,
        r=>r.state.toLowerCase()===state.toLowerCase() && r.market.toLowerCase()===market.toLowerCase());
    }catch{if(active(id))fail();}
    finally{clearTimeout(timer);if(active(id))$('fetchPrices').disabled=false;}
  };
  display();
}
$('language').onchange=e=>{lang=Number(e.target.value);render(page);};
$('print').onclick=()=>window.print();
loadBook();
render(0);
