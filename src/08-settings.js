/* ===== Settings ===== */
const SQL_SETUP=`create table if not exists fp_records (
  id text primary key,
  coll text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists fp_records_updated on fp_records(updated_at);
create or replace function fp_touch() returns trigger as $$
begin new.updated_at = clock_timestamp(); return new; end $$ language plpgsql;
drop trigger if exists fp_touch on fp_records;
create trigger fp_touch before insert or update on fp_records
for each row execute function fp_touch();
alter table fp_records enable row level security;
drop policy if exists fp_team on fp_records;
create policy fp_team on fp_records for all using (true) with check (true);`;
const Sett={tab:'company',
  tabs:[['company','Company & branding'],['me','Your name'],['lists','Lists'],['cur','Currencies'],['calc','Calculation'],['texts','Quotation texts'],['loc','Locations'],['team','Team sharing'],['ai','AI reading'],['backup','Backup']],
  render(m){const S=App.S;const t=Sett.tab;const f=(path,lab,type='text',extra='')=>{const v=path.split('.').reduce((o,k)=>o&&o[k],S);return `<label class="f">${tr(lab)}<input type="${type}" data-s="${path}" value="${esc(v??'')}" ${extra}></label>`};
    const ta=(path,lab,rows=5)=>{const v=path.split('.').reduce((o,k)=>o&&o[k],S);return `<label class="f">${esc(lab)}<textarea data-s="${path}" rows="${rows}">${esc(Array.isArray(v)?v.join('\n'):v||'')}</textarea></label>`};
    let body='';
    if(t==='company')body=`<div class="fg">${f('company.name','Company')}${f('company.app','App name')}${f('company.address','Address (last part = home country)')}${f('company.phone','Phone')}${f('company.email','Email')}${f('company.website','Website')}${f('company.signName','Signatory name')}${f('company.signTitle','Signatory title')}${f('colors.pri','Main color','color')}${f('colors.acc','Accent color','color')}</div>
      <h3>Logo</h3><div class="bar">${S.company.logo?`<img src="${S.company.logo}" style="max-height:60px;border:1px solid var(--line);border-radius:6px;padding:4px">`:'<span class="mut">No logo</span>'}<button class="btn" onclick="Sett.logo()">📂 Upload logo</button>${S.company.logo?`<button class="btn d" onclick="const s=App.S;s.company.logo='';App.saveSettings(s);UI.route()">Remove</button>`:''}</div>`;
    if(t==='me')body=`<div class="fg"><label class="f">${tr('Your name')}<input id="meName" value="${esc(App.user)}"></label><label class="f">${tr('Language')}<select id="meLang">${opts([['en','English'],['ar','العربية']],LANG)}</select></label></div><p class="mut sm">Your name is stored on this device and printed as "created by / updated by" on every record.</p>`;
    if(t==='lists')body=`<p class="mut sm">One item per line. These feed every dropdown and auto-complete in the app.</p><div class="grid g3">${[['sources','Request sources (Sales / Agent / House client)'],['salespeople','Salespeople'],['pricers','Pricing team'],['incoterms','Incoterms'],['containers','Container types'],['services','Services'],['lostReasons','Lost reasons'],['networks','Agent networks'],['carriers','Carriers (airlines "MS – EgyptAir" / shipping lines)'],['chargeNames','Charge names']].map(([k,l])=>ta('lists.'+k,l,8)).join('')}</div>`;
    if(t==='cur')body=`<p class="mut sm">Units of each currency per 1 USD. All dashboards convert to USD.</p><div class="tw"><table class="t" style="max-width:420px"><thead><tr><th>Code</th><th>per 1 USD</th><th></th></tr></thead><tbody>${Object.entries(S.currencies).map(([c,v])=>`<tr><td><input value="${esc(c)}" data-cc="${esc(c)}" class="curC" style="width:80px" ${c==='USD'?'readonly':''}></td><td><input type="number" step="any" class="curV" value="${v}" ${c==='USD'?'readonly':''}></td><td>${c==='USD'?'':`<button class="btn sm d" onclick="this.closest('tr').remove()">✕</button>`}</td></tr>`).join('')}</tbody></table></div><button class="btn sm" onclick="$('#main tbody').insertAdjacentHTML('beforeend','<tr><td><input class=curC style=width:80px></td><td><input type=number step=any class=curV></td><td></td></tr>')">+ currency</button>`;
    if(t==='calc')body=`<div class="fg">${f('airDivisor','Air volumetric divisor (cm³ per kg)','number')}${f('lclKgPerCbm','LCL: kg per 1 W/M','number')}<label class="f">Weight brackets (kg, comma separated)<input data-s="brackets" data-arr="num" value="${esc(S.brackets.join(', '))}"></label>${f('defaultMargin','Default margin %','number')}${f('defaultValidity','Default validity (days)','number')}${f('refPrefix','Reference prefix')}<label class="f chk"><input type="checkbox" data-s="showCarrierOnQuote" ${S.showCarrierOnQuote?'checked':''}> Show carrier name on quotation</label></div>
      <p class="mut sm">Example brackets 45,100,300,500,1000 give: -45, +45, +100, +300, +500, +1000.</p>`;
    if(t==='texts')body=`<div class="grid g2">${MODES.map(([k,l])=>ta('remarks.'+k,'Default remarks – '+l,5)).join('')}${ta('terms','Default terms',5)}${ta('waTemplate','WhatsApp message (placeholders {customer} {ref} {mode} {origin} {destination} {total} {validity} {company})',6)}</div><div class="fg" style="margin-top:10px"><label class="f w2">Quotation email subject<input data-s="mailSubject" value="${esc(S.mailSubject)}"></label><label class="f w2">Agent rate-request subject<input data-s="agentMailSubject" value="${esc(S.agentMailSubject)}"></label></div>`;
    if(t==='loc')body=`<p class="mut sm">Built in: ${LOC.countries.length} countries, ${LOC.airports.length} airports, ${LOC.ports.length} seaports. Add your own (inland depots, small airports, cities) one per line: <code>CODE | Name | Country code | A (air) / S (sea) / C (city)</code></p>${ta('customLocations','Custom locations',12)}<p class="mut sm">Example: <code>EGCAI | Cairo Dry Port | EG | S</code></p>`;
    if(t==='team'){const c=Store.cloud||{};const link=c.url?location.href.split('#')[0]+'#cfg='+btoa(JSON.stringify({url:c.url,key:c.key})):'';
      body=`<div class="info">Right now data is stored ${c.url?'<b>in the shared cloud database</b> and synced every 15 seconds.':'<b>only on this device</b>. To let the whole team (PC + mobile) work on the same live data, connect a free Supabase database once:'}</div>
      <ol class="sm" style="line-height:1.8"><li>Create a free project at <b>supabase.com</b> (any email).</li><li>Open <b>SQL Editor</b>, paste the script below and press <b>Run</b>.</li><li>Open <b>Project Settings → API</b>, copy the <b>Project URL</b> and the <b>anon public key</b> and paste them here, then press Connect.</li><li>Put this HTML file on any web host (e.g. Netlify Drop, GitHub Pages, your company server) and share the <b>team link</b> below – whoever opens it is connected automatically, no account needed.</li></ol>
      <textarea readonly rows="8" style="font-family:monospace;font-size:12px">${esc(SQL_SETUP)}</textarea><button class="btn sm" onclick="copyText(SQL_SETUP)">📋 Copy SQL</button>
      <div class="fg" style="margin-top:12px"><label class="f w2">Supabase project URL<input id="cUrl" value="${esc(c.url||'')}" placeholder="https://xxxx.supabase.co"></label><label class="f w2">anon public key<input id="cKey" value="${esc(c.key||'')}"></label></div>
      <div class="bar" style="margin-top:8px"><button class="btn p" onclick="Sett.connect()">☁ Connect</button>${c.url?`<button class="btn d" onclick="Sett.disconnect()">Disconnect this device</button>`:''}</div>
      ${link?`<h3>Team link</h3><div class="bar"><input readonly value="${esc(link)}"><button class="btn n" onclick="copyText('${link}')">📋 Copy</button></div><p class="warn">Anyone who has this link can read and edit the pricing data – share it only with your team.</p>`:''}`}
    if(t==='ai')body=`<p class="mut sm">"Read text" works without AI. For better reading of messy emails, add a Claude API key from console.anthropic.com. The key is stored <b>only on this device</b> (never synced).</p><div class="fg"><label class="f w2">Claude API key<input type="password" id="aiKey" value="${esc(localStorage.getItem('fp_aikey')||'')}" placeholder="sk-ant-…"></label>${f('aiModel','Model')}</div>`;
    if(t==='backup')body=`<div class="bar"><button class="btn n" onclick="XL.backup()">⬇ Excel backup (all data)</button><button class="btn" onclick="Sett.exportJson()">⬇ Full backup (.json)</button><button class="btn" onclick="Sett.importJson()">⬆ Restore from .json</button></div>
      <h3>Demo data</h3><div class="bar"><button class="btn" onclick="Demo.load()">${tr('Load demo data')}</button><button class="btn d" onclick="Demo.clear()">Remove demo data</button></div>
      <p class="mut sm">Records: ${Store.list('rfqs').length} requests · ${Store.list('agents').length} agents · ${Store.list('customers').length} customers.</p>`;
    m.innerHTML=`<h1>⚙️ ${tr('Settings')}</h1><div class="pill-tabs">${Sett.tabs.map(([k,l])=>`<button class="${t===k?'on':''}" onclick="Sett.tab='${k}';UI.route()">${tr(l)}</button>`).join('')}</div><div class="card" id="settBody">${body}
      ${['team','backup'].includes(t)?'':`<div class="bar" style="margin-top:14px"><div class="sp"></div><button class="btn p" onclick="Sett.save()">💾 ${tr('Save')}</button></div>`}</div>`},
  save(){const S=App.S;const t=Sett.tab;
    if(t==='me'){const n=$('#meName').value.trim();if(n){App.user=n;localStorage.setItem('fp_user',n)}LANG=$('#meLang').value;localStorage.setItem('fp_lang',LANG);applyLang();UI.route();toast(tr('Saved'));return}
    if(t==='ai'){localStorage.setItem('fp_aikey',$('#aiKey').value.trim())}
    if(t==='cur'){const c={USD:1};$$('#main tbody tr').forEach(tr_=>{const k=($('.curC',tr_).value||'').toUpperCase().trim(),v=num($('.curV',tr_).value);if(k&&v)c[k]=v});S.currencies=c}
    $$('#settBody [data-s]').forEach(el=>{const path=el.dataset.s.split('.');let o=S;path.slice(0,-1).forEach(k=>o=o[k]=o[k]||{});const k=path[path.length-1];
      let v=el.type==='checkbox'?el.checked:el.value;if(el.dataset.arr==='num')v=v.split(/[,\s]+/).map(Number).filter(x=>x>0).sort((a,b)=>a-b);
      else if(el.tagName==='TEXTAREA'&&Array.isArray(DEFAULT_SETTINGS.lists[k])&&path[0]==='lists')v=v.split('\n').map(x=>x.trim()).filter(Boolean);else if(el.type==='number')v=num(v);o[k]=v});
    App.saveSettings(S);UI.route();toast(tr('Saved'))},
  logo(){const f=$('#filePick');f.accept='image/*';f.onchange=()=>{const file=f.files[0];f.value='';if(!file)return;const rd=new FileReader();rd.onload=()=>{const img=new Image();img.onload=()=>{const sc=Math.min(1,400/img.width,200/img.height);const c=document.createElement('canvas');c.width=img.width*sc;c.height=img.height*sc;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      const S=App.S;S.company.logo=c.toDataURL('image/png');App.saveSettings(S);UI.route()};img.src=rd.result};rd.readAsDataURL(file)};f.click()},
  async connect(){const url=$('#cUrl').value.trim().replace(/\/$/,''),key=$('#cKey').value.trim();if(!url||!key){toast('URL and key required');return}
    try{const r=await fetch(url+'/rest/v1/fp_records?select=id&limit=1',{headers:{apikey:key,Authorization:'Bearer '+key}});if(!r.ok)throw new Error(r.status+' '+(await r.text()).slice(0,150))}catch(e){alert('Could not connect: '+e.message+'\n\nCheck the URL/key and that you ran the SQL script.');return}
    const first=!Store.cloud;Store.cloud={url,key};localStorage.setItem('fp_cloud',JSON.stringify(Store.cloud));Store.since='';
    if(first&&Store.list('rfqs').length&&confirm('Upload the data already on this device to the shared database?')){COLLS.forEach(c=>Object.keys(Store.data[c]).forEach(id=>Store.queue.push({coll:c,id})))}
    Store.startSync();toast('☁ Connected');setTimeout(()=>UI.route(),1500)},
  disconnect(){if(!confirm('Stop syncing on this device? (Data already downloaded stays here.)'))return;localStorage.removeItem('fp_cloud');Store.cloud=null;clearInterval(Store._t);Store.startSync();UI.route()},
  exportJson(){const d={app:'pricingdesk',v:1,at:new Date().toISOString(),data:Store.data};download(`Pricing backup ${today()}.json`,new Blob([JSON.stringify(d)],{type:'application/json'}))},
  importJson(){const f=$('#filePick');f.accept='.json';f.onchange=async()=>{const file=f.files[0];f.value='';if(!file)return;try{const d=JSON.parse(await file.text());if(!d.data)throw new Error('Not a backup file');if(!confirm('Merge this backup into the current data?'))return;
    COLLS.forEach(c=>Object.values(d.data[c]||{}).forEach(r=>{Store.data[c][r.id]=r;Store.queue.push({coll:c,id:r.id})}));Store.persist();Store.pushSoon();applyBrand();UI.route();toast('Restored')}catch(e){alert(e.message)}};f.click()}
};
function askName(){Modal.open(mhead('👋 Welcome / أهلًا بك')+`<p>Please type your name – it is shown on every request you create or edit.<br><span class="mut">من فضلك اكتب اسمك ليظهر على الطلبات التي تنشئها أو تعدّلها.</span></p><input id="nmIn" value="${esc(App.user)}" placeholder="${tr('Your name')}"><div class="bar" style="margin-top:12px"><div class="sp"></div><button class="btn p" id="nmOk">OK</button></div>`);
  setTimeout(()=>$('#nmIn').focus(),50);const ok=()=>{const v=$('#nmIn').value.trim();if(!v)return;App.user=v;localStorage.setItem('fp_user',v);Modal.close();UI.route()};$('#nmOk').onclick=ok;$('#nmIn').onkeydown=e=>{if(e.key==='Enter')ok()}}

/* ===== Demo data ===== */
const Demo={
  load(){if(Store.list('rfqs').some(r=>r.demo)&&!confirm('Demo data already loaded. Add more?'))return;
    const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],S=App.S;
    const agents=[['Orient Express Logistics','CN','China, Hong Kong','WCA'],['Siam Cargo Partners','TH','Thailand, Vietnam','JCtrans'],['Hanse Freight GmbH','DE','Germany, Netherlands, Belgium','WCA'],['Gulf Bridge Shipping','AE','UAE, Saudi Arabia, Oman','GLA'],['Atlantic Forwarding Inc','US','USA, Canada','PPL'],['Indus Global Cargo','IN','India, Pakistan','WCA'],['Anatolia Lojistik','TR','Turkey','JCtrans']].map(([n,c,cov,net])=>Store.put('agents',{name:n,country:c,coverage:cov,network:net,email:n.split(' ')[0].toLowerCase()+'@example.com',modes:['AIR','FCL','LCL'],demo:true},true));
    const custs=['Nile Textiles','Delta Foods','Pharma Plus','Cairo Electronics','Global Freight Partner (agent)','Red Sea Auto Parts','Sinai Chemicals','Alex Furniture'].map((n,i)=>Store.put('customers',{name:n,type:i===4?'Agent':pick(['Sales','House client']),sales:pick(S.lists.salespeople),demo:true},true));
    const lanes=[['CN','CNSHA','PVG'],['CN','CNNGB','CAN'],['TH','THLCH','BKK'],['DE','DEHAM','FRA'],['AE','AEJEA','DXB'],['US','USNYC','JFK'],['IN','INNSA','BOM'],['TR','TRAMR','IST']];
    const recs=[];const now=new Date();
    for(let i=0;i<90;i++){const d=new Date(now-rnd(0,170)*864e5);const mode=pick(['AIR','AIR','AIR','FCL','FCL','LCL']);const L=pick(lanes);const imp=Math.random()<0.6;const ag=agents.find(a=>a.country===L[0])||pick(agents);const ag2=pick(agents.filter(a=>a!==ag));
      const r=blankRfq();Object.assign(r,{demo:true,ref:'DEMO-'+String(i+1).padStart(3,'0'),receivedAt:d.toISOString().slice(0,16),customer:pick(custs).name,source:pick(S.lists.sources),sales:pick(S.lists.salespeople),mode,dir:imp?'IMP':'EXP',incoterm:pick(['FOB','EXW','FCA','CIF','DAP','DDP']),
        originCountry:imp?L[0]:'EG',destCountry:imp?'EG':L[0],originPort:imp?(mode==='AIR'?L[2]:L[1]):(mode==='AIR'?'CAI':'EGALY'),destPort:imp?(mode==='AIR'?'CAI':pick(['EGALY','EGSOK','EGDAM'])):(mode==='AIR'?L[2]:L[1]),commodity:pick(['Garments','Spare parts','Food stuff','Electronics','Machinery','Chemicals (non DG)','Furniture']),agentsReq:[ag.id,ag2.id]});
      const sh0={};if(mode==='AIR'){const w=Math.round(pick([rnd(10,44),rnd(45,99),rnd(100,299),rnd(300,499),rnd(500,999),rnd(1000,3000)]));r.pieces=[{qty:Math.max(1,Math.round(w/150)),l:120,w:80,h:Math.round(rnd(60,150)),wt:r2(w/Math.max(1,Math.round(w/150)))}]}
      else if(mode==='FCL'){r.containers=[{type:pick(['20GP','40HC','40GP']),qty:Math.ceil(rnd(0,3))}];if(Math.random()<0.3)r.containers.push({type:'20GP',qty:1})}else{r.pieces=[{qty:Math.ceil(rnd(1,8)),l:120,w:100,h:120,wt:300}]}
      const sh=calcShipment(r);const mk=(a,f)=>{const cur='USD';let lines;if(mode==='AIR')lines=[{desc:'Air freight',basis:'kg',price:r2(rnd(1.6,4.2)*f),cur},{desc:'AWB fee',basis:'shipment',qty:1,price:35,cur}];
        else if(mode==='FCL')lines=Object.keys(sh.cont).map(t=>({desc:'Ocean freight',basis:'cont',ctype:t,price:Math.round((/^20/.test(t)?rnd(700,1800):rnd(1100,3200))*f),cur,ft:pick(['14','21'])})).concat([{desc:'THC origin',basis:'cont',ctype:'',price:150,cur}]);
        else lines=[{desc:'Ocean freight',basis:'wm',price:r2(rnd(25,70)*f),min:r2(60*f),cur},{desc:'Documentation / B/L fee',basis:'shipment',qty:1,price:50,cur}];
        return {id:uid(),agentId:a.id,carrier:mode==='AIR'?pick(['MS – EgyptAir','TK – Turkish Cargo','EK – Emirates SkyCargo','QR – Qatar Airways','SV – Saudia']):pick(['MSC','Maersk','CMA CGM','Hapag-Lloyd','COSCO']),routing:pick(['Direct','via DXB','via IST','Transshipment']),transit:String(Math.round(mode==='AIR'?rnd(1,5):rnd(14,40))),freeTime:mode==='FCL'?pick(['14','21']):'',validity:new Date(+d+14*864e5).toISOString().slice(0,10),cur:'USD',receivedAt:new Date(+d+rnd(2,30)*36e5).toISOString(),lines}};
      const st=Math.random();if(st<0.06){r.status='New'}else{r.sentAt=new Date(+d+rnd(0.2,3)*36e5).toISOString();r.rates=[mk(ag,1),mk(ag2,rnd(0.92,1.15))];if(Math.random()<0.4)r.rates.push(mk(ag,rnd(0.95,1.1)));
        if(st<0.1)r.status='Rates';else{const best=r.rates.slice().sort((a,b)=>rateTotalUSD(a,sh)-rateTotalUSD(b,sh))[0];const m=rnd(8,25);
          r.options=[{id:uid(),rateId:best.id,label:'Option 1',carrier:best.carrier,routing:best.routing,transit:best.transit,freeTime:best.freeTime,lines:best.lines.map(l=>({desc:l.desc,basis:l.basis,ctype:l.ctype||'',qty:l.qty||'',ft:l.ft||'',cost:l.price,cmin:l.min||0,ccur:'USD',sell:r2(l.price*(1+m/100)),smin:l.min?r2(l.min*(1+m/100)):0}))}];
          r.quotedAt=new Date(+d+rnd(3,40)*36e5).toISOString();r.validTill=best.validity;const o=Math.random();
          if(+d>now-10*864e5&&o<0.6)r.status='Quoted';else if(o<0.45){r.status='Won';r.wonOption=r.options[0].id}else if(o<0.85){r.status='Lost';r.lostReason=pick(['Price high','Price high','Price high','Lost to competitor','No feedback from sales','Transit time too long','Shipment postponed'])}else r.status=pick(['Quoted','Cancelled'])}}
      recs.push(r)}
    Store.putMany('rfqs',recs);Store.emit('agents');F.period='all';toast('Demo data loaded');location.hash='#dash';UI.route()},
  clear(){if(!confirm('Remove all demo records?'))return;COLLS.forEach(c=>{const ids=Store.list(c).filter(r=>r.demo).map(r=>r.id);if(ids.length)Store.removeMany(c,ids)});UI.route()}
};

/* Customer / agent documents are always English & left-to-right, whatever the UI language */
function inEnglish(fn){return function(...a){const L=LANG;LANG='en';try{return fn.apply(this,a)}finally{LANG=L}}}
Quote.text=inEnglish(Quote.text);Ed.agentText=inEnglish(Ed.agentText);Ed.shipText=inEnglish(Ed.shipText);Ed.fill=inEnglish(Ed.fill);Pdf.quote=inEnglish(Pdf.quote);
/* ===== Boot ===== */
(async function boot(){
  await Store.init();
  if(location.hash.startsWith('#cfg=')){try{const c=JSON.parse(atob(location.hash.slice(5)));if(c.url&&c.key){Store.cloud=c;localStorage.setItem('fp_cloud',JSON.stringify(c));Store.since=''}}catch(e){}history.replaceState(null,'','#dash')}
  /* one-time branding update: replace only the old placeholder values, never user data */
  (function(){const s=Store.get('settings','main');if(!s||s.brandV>=1)return;const D=DEFAULT_SETTINGS,old={name:'Your Company Logistics',app:'Pricing Desk',address:'Cairo, Egypt',phone:'+20 000 000 0000',email:'pricing@yourcompany.com',website:'www.yourcompany.com',signTitle:'Pricing Department'};
    s.company=s.company||{};Object.keys(old).forEach(k=>{if(s.company[k]==null||s.company[k]===old[k])s.company[k]=D.company[k]});if(!s.company.logo)s.company.logo=D.company.logo;
    s.colors=s.colors||{};if(!s.colors.pri||s.colors.pri==='#0a2463')s.colors.pri=D.colors.pri;if(!s.colors.acc||s.colors.acc==='#0e9046')s.colors.acc=D.colors.acc;s.brandV=1;Store.put('settings',s,true)})();
  applyBrand();applyLang();
  Store.on(c=>{if(c==='settings')applyBrand();UI.refreshIfShowing(c)});
  Store.startSync();UI.route();if(!App.user)askName();
})();
</script>
</body>
</html>
