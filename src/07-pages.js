/* ===== Excel export ===== */
const XL={
  need(){if(!window.XLSX){toast('Excel library not loaded – check internet connection');return false}return true},
  flat(r){const sh=calcShipment(r),f=fin(r);const o=(r.options||[]).find(x=>x.id===r.wonOption)||(r.options||[])[0]||{};
    return {Ref:r.ref,Received:dOnly(r.receivedAt),Customer:r.customer,Source:r.source,Salesperson:r.sales,'Pricing person':r.pricer,Mode:modeL(r.mode),Direction:dirL(r.dir),Incoterm:r.incoterm,
      'Origin country':countryName(r.originCountry),'POL/AOL':r.originPort,'Origin city':r.originCity,'Destination country':countryName(r.destCountry),'POD/AOD':r.destPort,'Destination city':r.destCity,
      Commodity:r.commodity,'HS code':r.hs,DG:r.dg?'Yes':'No',Pieces:sh.pcs,'Gross kg':sh.gw,CBM:sh.cbm,Chargeable:sh.ch,'Weight bracket':brk(r),Containers:Object.entries(sh.cont).map(([t,q])=>q+'x'+t).join(' '),TEU:sh.teu,
      'Agents contacted':rfqAgentsAll(r).join(', '),Agent:rfqAgent(r),Carrier:o.carrier||r.carrier||'',Status:stL(r.status),'Lost reason':r.lostReason||'',Feedback:r.feedback||'','Quoted at':r.quotedAt?r.quotedAt.slice(0,16).replace('T',' '):'',
      'Response hours':responseHours(r)!=null?r2(responseHours(r)):'', 'Sell USD':f.has?f.sell:'','Cost USD':f.has?f.cost:'','Profit USD':f.has?f.profit:'','Margin %':f.has&&f.sell?r2(f.profit/f.sell*100):'',Imported:r.imported?'Yes':'','Created by':r.createdBy,'Updated by':r.updatedBy}},
  exportRows(list,name){if(!XL.need())return;const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(list.map(XL.flat)),name.slice(0,30));XLSX.writeFile(wb,`${name} ${today()}.xlsx`)},
  exportTable(rows,name){if(!XL.need())return;const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),name.slice(0,30));XLSX.writeFile(wb,`${name} ${today()}.xlsx`)},
  backup(){if(!XL.need())return;const wb=XLSX.utils.book_new();const L=Store.list('rfqs');const sh=r=>calcShipment(r);
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(L.map(XL.flat)),'Requests');
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(L.flatMap(r=>(r.rates||[]).map(rt=>({Ref:r.ref,Customer:r.customer,Mode:modeL(r.mode),Lane:laneOf(r),Agent:agentName(rt.agentId),Carrier:rt.carrier,Routing:rt.routing,Transit:rt.transit,'Free time':rt.freeTime,Validity:rt.validity,'Total USD':rateTotalUSD(rt,sh(r)),Charges:(rt.lines||[]).map(l=>l.desc+' '+(l.cur||rt.cur)+' '+l.price+basisShort(l)).join('; ')})))),'Agent rates');
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(Store.list('agents').map(a=>({Name:a.name,Company:a.company,Country:countryName(a.country),Coverage:a.coverage,Network:a.network,Email:a.email,Phone:a.phone,Modes:(a.modes||[]).join(','),Notes:a.notes}))),'Agents');
    XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(Store.list('customers').map(c=>({Name:c.name,Type:c.type,Salesperson:c.sales,Contact:c.contact,Email:c.email,Phone:c.phone,Notes:c.notes}))),'Customers');
    XLSX.writeFile(wb,`Pricing backup ${today()}.xlsx`)}
};

/* ===== Excel import (daily reports / history) ===== */
const IMP_FIELDS=[
 ['date','Date received',['date','request date','received','received date','rcvd','rfq date','inquiry date','day']],
 ['ref','Reference',['ref','reference','ref no','rfq','rfq no','request no','inquiry no','file no','no','#']],
 ['sales','Salesperson',['sales','salesman','sales person','salesperson','sales rep','sales name','requested by','sales man']],
 ['pricer','Pricing person',['pricing','pricer','handled by','pic','pricing person','priced by']],
 ['customer','Customer',['customer','client','account','customer name','client name','company','shipper','consignee']],
 ['source','Source (Sales/Agent/House)',['source','request type','classification','client type','customer type','inquiry type']],
 ['mode','Mode (Air/FCL/LCL)',['mode','service','shipment type','air/sea','transport','freight type','product','mode of transport','type']],
 ['dir','Direction (Import/Export)',['direction','imp/exp','import/export','exp/imp','trade','bound','im/ex']],
 ['incoterm','Incoterm',['incoterm','incoterms','terms','term','shipping terms']],
 ['originCountry','Origin country',['origin country','from country','country of origin','pol country','aol country','origin']],
 ['originPort','POL / AOL',['pol','aol','origin port','port of loading','airport of loading','from','loading port','departure','origin airport']],
 ['destCountry','Destination country',['destination country','to country','pod country','aod country','dest country','destination']],
 ['destPort','POD / AOD',['pod','aod','destination port','port of discharge','airport of destination','to','discharge port','arrival','destination airport']],
 ['commodity','Commodity',['commodity','cargo','goods','description','cargo description']],
 ['weight','Gross weight (kg)',['weight','gross weight','gw','g.w','kg','kgs','weight (kg)','actual weight','weight kg','g.w.']],
 ['chargeable','Chargeable weight',['chargeable','ch.w','cw','c.w','chargeable weight','ch. weight']],
 ['cbm','Volume (CBM)',['cbm','volume','m3','vol']],
 ['pcs','Pieces',['pcs','pieces','packages','pkgs','no of pcs','qty']],
 ['containers','Containers',['containers','equipment','container','cntr','cont','container type','cntr type','20/40']],
 ['agent','Agent (selected)',['agent','agent name','selected agent','partner','overseas agent','vendor','supplier','nominated agent']],
 ['agentsSent','Agents contacted',['agents sent','sent to','agents','agents contacted','sent to agents']],
 ['network','Network',['network','networks']],
 ['carrier','Carrier / airline / line',['carrier','airline','line','shipping line','liner']],
 ['cost','Cost / buying',['cost','buy','buying','net','cost price','buying rate','buy rate','total cost']],
 ['sell','Selling',['sell','selling','sale','revenue','quoted','selling price','offer','selling rate','sell rate','total sell']],
 ['profit','Profit',['profit','gp','gross profit','margin','profit usd']],
 ['currency','Currency',['currency','cur','curr','ccy']],
 ['status','Status (Gained/Lost/Waiting)',['status','result','gained/lost','won/lost','outcome','feedback','gained / lost','g/l','sales feedback']],
 ['lostReason','Lost reason',['reason','lost reason','reason of lost','loss reason','lost because']],
 ['quotedDate','Quoted date',['quoted date','quote date','sent date','reply date','quotation date','date quoted']],
 ['notes','Notes',['notes','remarks','comment','comments']]
];
const Imp={wb:null,file:'',sheet:'',rows:[],hdr:0,map:{},update:true,
  render(m){const S=App.S;const batches=Store.list('batches').sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));
    m.innerHTML=`<h1>📑 ${tr('Excel import')}</h1>
    <div class="card"><p class="mut">Drop any daily report / history sheet (.xlsx, .xls, .csv). Columns are matched automatically – you can correct the mapping before importing. Weight brackets (-45, +45, +100 …) are calculated automatically from the weight. Rows with the same reference (or same date + customer + lane + weight) update the existing record, so you can re-import the same report after updating statuses.</p>
      <div class="bar"><button class="btn p" onclick="Imp.pick()">📂 ${tr('Choose file')}</button><span class="mut">${esc(Imp.file)}</span>
      ${Imp.wb?`<label class="f" style="flex-direction:row;align-items:center">${tr('Sheet')}&nbsp;<select onchange="Imp.loadSheet(this.value)">${opts(Imp.wb.SheetNames,Imp.sheet)}</select></label>
      <label class="f" style="flex-direction:row;align-items:center">Header row&nbsp;<input type="number" min="1" style="width:70px" value="${Imp.hdr+1}" onchange="Imp.hdr=Math.max(0,this.value-1);Imp.guess();Imp.render($('#main'))"></label>`:''}</div></div>
    ${Imp.wb?Imp.mapHtml():''}
    <div class="card"><h2>${tr('Import batches')}</h2>${batches.length?`<div class="tw"><table class="t"><thead><tr><th>File</th><th>Sheet</th><th>Rows</th><th>Date</th><th>By</th><th></th></tr></thead><tbody>${batches.map(b=>`<tr><td>${esc(b.name)}</td><td>${esc(b.sheet)}</td><td>${b.count}</td><td>${esc((b.createdAt||'').slice(0,16).replace('T',' '))}</td><td>${esc(b.createdBy||'')}</td><td><button class="btn sm d" onclick="Imp.delBatch('${b.id}')">🗑 Delete rows</button></td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${tr('No data yet')}</div>`}</div>`},
  pick(){if(!XL.need())return;const f=$('#filePick');f.accept='.xlsx,.xls,.xlsm,.csv';f.onchange=async()=>{const file=f.files[0];f.value='';if(!file)return;Imp.file=file.name;
    const buf=await file.arrayBuffer();Imp.wb=XLSX.read(buf,{type:'array',cellDates:true});Imp.loadSheet(Imp.wb.SheetNames[0])};f.click()},
  loadSheet(n){Imp.sheet=n;Imp.rows=XLSX.utils.sheet_to_json(Imp.wb.Sheets[n],{header:1,defval:'',raw:true});
    Imp.hdr=Math.max(0,Imp.rows.findIndex(r=>r.filter(c=>String(c).trim()&&isNaN(c)).length>=3));Imp.guess();Imp.render($('#main'))},
  headers(){return (Imp.rows[Imp.hdr]||[]).map((h,i)=>String(h||'').trim()||('Column '+(i+1)))},
  guess(){const H=Imp.headers();const sig=H.join('|').toLowerCase();const saved=App.S.importMaps[sig];if(saved){Imp.map=Object.assign({},saved);return}
    const norm=s=>s.toLowerCase().replace(/[_\-.:()]+/g,' ').replace(/\s+/g,' ').trim();const N=H.map(norm);const used=new Set();Imp.map={};
    [0,1].forEach(pass=>IMP_FIELDS.forEach(([k,,syn])=>{if(Imp.map[k]!=null)return;const i=N.findIndex((h,i)=>!used.has(i)&&syn.some(s=>pass===0?h===s:(s.length>2&&(h.includes(s)||(h.length>3&&s.includes(h))))));if(i>=0){Imp.map[k]=i;used.add(i)}}))},
  mapHtml(){const H=Imp.headers();const prev=Imp.build(Imp.rows.slice(Imp.hdr+1,Imp.hdr+9));const total=Imp.rows.length-Imp.hdr-1;
    return `<div class="card"><h2>${tr('Column mapping')}</h2><div class="fg">${IMP_FIELDS.map(([k,l])=>`<label class="f">${esc(l)}<select onchange="Imp.map['${k}']=this.value===''?null:+this.value;Imp.render($('#main'))">${opts(H.map((h,i)=>[i,h]),Imp.map[k]??'','— not in file —')}</select></label>`).join('')}</div>
      <label class="f chk" style="margin-top:10px"><input type="checkbox" ${Imp.update?'checked':''} onchange="Imp.update=this.checked"> Update existing records with the same key (recommended for daily reports)</label></div>
    <div class="card"><h2>${tr('Preview')} <span class="mut sm">(${total} rows)</span></h2><div class="tw"><table class="t"><thead><tr><th>Date</th><th>Customer</th><th>Mode</th><th>Dir</th><th>From</th><th>To</th><th>kg / cbm / cont</th><th>Bracket</th><th>Agent</th><th>Status</th><th class="n">Profit</th></tr></thead><tbody>
      ${prev.map(r=>{const sh=calcShipment(r),f=fin(r);return `<tr><td>${esc(dOnly(r.receivedAt))}</td><td>${esc(r.customer)}</td><td>${modeL(r.mode)}</td><td>${dirL(r.dir)}</td><td>${esc(shortPlace(r,'origin'))}</td><td>${esc(shortPlace(r,'dest'))}</td><td>${r.mode==='FCL'?Object.entries(sh.cont).map(([t,q])=>q+'×'+t).join(' '):fmt(sh.ch,1)}</td><td>${brk(r)}</td><td>${esc(r.agentName||'')}</td><td><span class="tag ${r.status}">${stL(r.status)}</span></td><td class="n">${f.has?'$'+fmt(f.profit):''}</td></tr>`}).join('')}</tbody></table></div>
      <div class="bar" style="margin-top:10px"><div class="sp"></div><button class="btn p" onclick="Imp.go()">⬆ ${tr('Import rows')} (${total})</button></div></div>`},
  normStatus(v,hasSell){const s=String(v||'').toLowerCase();if(/gain|won|win|confirm|book|approv|accept|success|^ok|done|nominated|execut/.test(s))return 'Won';if(/lost|lose|declin|reject|expens|high|not\s*(approved|accepted)|failed/.test(s))return 'Lost';if(/cancel/.test(s))return 'Cancelled';
    if(/wait|pending|follow|feedback|quoted|sent|offer/.test(s))return 'Quoted';if(/new|open|under|pricing|progress/.test(s))return 'New';return hasSell?'Quoted':(s?'Quoted':'New')},
  normMode(v,cont){const s=String(v||'').toLowerCase();if(/air/.test(s))return 'AIR';if(/fcl|full/.test(s))return 'FCL';if(/lcl|consol|groupage/.test(s))return 'LCL';if(/truck|land|road|inland|ftl|ltl/.test(s))return 'LAND';if(/sea|ocean|marine/.test(s))return cont?'FCL':'LCL';if(cont)return 'FCL';if(/custom|clear/.test(s))return 'OTHER';return s?'OTHER':'AIR'},
  normDir(v){const s=String(v||'').toLowerCase();if(/imp|inbound|^in$|^i$/.test(s))return 'IMP';if(/exp|outbound|^out$|^e$/.test(s))return 'EXP';if(/cross|third|transit/.test(s))return 'CROSS';return ''},
  place(v){const s=String(v||'').trim();if(!s)return {};const up=s.toUpperCase();const p=findPlace(up)||findPlace((up.match(/\b([A-Z]{5}|[A-Z]{3})\b/)||[])[1]);if(p)return {port:p.code,cc:p.cc};
    const sl=s.toLowerCase();const q=allPlaces('').find(x=>x.name.toLowerCase()===sl)||allPlaces('').find(x=>x.name.toLowerCase().startsWith(sl));if(q)return {port:q.code,cc:q.cc,city:s};const cc=countryCodeByName(s);return cc?{cc}:{city:s}},
  build(rows){const g=(row,k)=>Imp.map[k]!=null?row[Imp.map[k]]:'';const S=App.S;
    return rows.filter(row=>row.some(c=>String(c).trim()!=='')).map(row=>{const mRaw=String(g(row,'mode')||'');const cRaw=String(g(row,'containers')||'')||(/(20|40|45)\s*('|’|ft)?\s*(GP|DV|DC|HC|HQ|RF|FR|OT|TK)/i.test(mRaw)?mRaw:'');const cs={};let m;const cre=/(\d+)?\s*[x×*]?\s*(20|40|45)\s*(?:'|’|ft)?\s*(GP|DV|DC|HC|HQ|RF|RH|FR|OT|TK|STD)?/gi;
      while(m=cre.exec(cRaw)){let t=(m[3]||'GP').toUpperCase();t={DV:'GP',DC:'GP',STD:'GP',HQ:'HC',RH:'HR'}[t]||t;if(m[2]==='45')t='HC';cs[m[2]+t]=(cs[m[2]+t]||0)+(+m[1]||1)}
      const containers=Object.entries(cs).map(([type,qty])=>({type,qty}));
      const o=Imp.place(g(row,'originPort')),d=Imp.place(g(row,'destPort'));const oc=countryCodeByName(g(row,'originCountry'))||o.cc||'',dc=countryCodeByName(g(row,'destCountry'))||d.cc||'';
      const sell=num(g(row,'sell')),cost=num(g(row,'cost')),profit=num(g(row,'profit'));const mode=Imp.normMode(g(row,'mode'),containers.length);
      let dir=Imp.normDir(g(row,'dir'));if(!dir){const home=countryCodeByName((S.company.address||'').split(',').pop())||'EG';dir=oc===home?'EXP':dc===home?'IMP':(oc&&dc?'CROSS':'')}
      const src=String(g(row,'source')||'');const source=S.lists.sources.find(x=>src&&x.toLowerCase().startsWith(src.toLowerCase().slice(0,4)))||src;
      const date=parseDateAny(g(row,'date'))||today();const qd=parseDateAny(g(row,'quotedDate'));
      const r={imported:true,ref:String(g(row,'ref')||'').trim(),receivedAt:date+'T09:00',quotedAt:qd?qd+'T12:00:00.000Z':'',customer:String(g(row,'customer')||'').trim(),sales:String(g(row,'sales')||'').trim(),pricer:String(g(row,'pricer')||'').trim(),source,
        mode,dir,incoterm:String(g(row,'incoterm')||'').toUpperCase().trim(),originCountry:oc,originPort:o.port||'',originCity:o.port?'':(o.city||''),destCountry:dc,destPort:d.port||'',destCity:d.port?'':(d.city||''),
        commodity:String(g(row,'commodity')||''),grossWeight:num(g(row,'weight'))||'',chargeable:num(g(row,'chargeable'))||'',cbm:num(g(row,'cbm'))||'',pcs:num(g(row,'pcs'))||'',pieces:[],containers,
        agentName:String(g(row,'agent')||'').trim(),agentsSent:String(g(row,'agentsSent')||''),network:String(g(row,'network')||''),carrier:String(g(row,'carrier')||''),
        impSell:sell,impCost:cost,impProfit:profit,impCur:(String(g(row,'currency')||'USD').toUpperCase().trim().slice(0,3))||'USD',
        status:Imp.normStatus(g(row,'status'),sell),lostReason:String(g(row,'lostReason')||''),notes:String(g(row,'notes')||''),rates:[],options:[],agentsReq:[],services:[]};
      if(r.status==='Lost'&&!r.lostReason){const st=String(g(row,'status')).toLowerCase();if(/expens|high|price/.test(st))r.lostReason='Price high'}
      if(!S.currencies[r.impCur])r.impCur='USD';
      const key=r.ref?'ref:'+r.ref.toLowerCase():[date,r.customer.toLowerCase(),r.originPort||oc,r.destPort||dc,r.mode,r.grossWeight||r.chargeable||r.cbm,cRaw].join('|');
      r.id='imp_'+hash(key);if(!r.ref)r.ref='XL-'+r.id.slice(4,10).toUpperCase();return r})},
  go(){const rows=Imp.build(Imp.rows.slice(Imp.hdr+1));if(!rows.length){toast('Nothing to import');return}
    const H=Imp.headers();const S=App.S;S.importMaps[H.join('|').toLowerCase()]=Imp.map;App.saveSettings(S);
    const b=Store.put('batches',{name:Imp.file,sheet:Imp.sheet,count:rows.length});let upd=0,skip=0;const out=[];
    rows.forEach(r=>{const ex=Store.data.rfqs[r.id];if(ex&&!ex.deleted){if(!ex.imported||!Imp.update){skip++;return}upd++;r.createdAt=ex.createdAt;r.createdBy=ex.createdBy}r.batchId=b.id;r.batchName=Imp.file;out.push(r)});
    Store.putMany('rfqs',out);
    const ags=new Set(Store.list('agents').map(a=>a.name.toLowerCase()));const newA=[...new Set(out.map(r=>r.agentName).filter(Boolean))].filter(n=>!ags.has(n.toLowerCase()));
    if(newA.length)Store.putMany('agents',newA.map(n=>({name:n,network:(out.find(r=>r.agentName===n)||{}).network||''})));
    const cs=new Set(Store.list('customers').map(a=>a.name.toLowerCase()));const newC=[...new Set(out.map(r=>r.customer).filter(Boolean))].filter(n=>!cs.has(n.toLowerCase()));
    if(newC.length)Store.putMany('customers',newC.map(n=>({name:n,type:(out.find(r=>r.customer===n)||{}).source||''})));
    toast(`✓ ${out.length-upd} new, ${upd} updated${skip?', '+skip+' skipped':''}`,4000);Imp.wb=null;Imp.file='';F.period='all';location.hash='#dash'},
  delBatch(id){const ids=Store.list('rfqs').filter(r=>r.batchId===id).map(r=>r.id);if(!confirm(`Delete ${ids.length} imported rows of this batch?`))return;Store.removeMany('rfqs',ids);Store.remove('batches',id);UI.route()}
};
function hash(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36)+s.length.toString(36)}

/* ===== Agents ===== */
function agentStats(name,list){const n=name.toLowerCase();let sent=0,replied=0,cheapest=0,quoted=0,won=0,lost=0,gaps=[],rt=[];
  list.forEach(r=>{const all=rfqAgentsAll(r).map(x=>x.toLowerCase());const sel=rfqAgent(r).toLowerCase()===n;if(!all.includes(n)&&!sel)return;sent++;
    const a=Store.list('agents').find(x=>x.name.toLowerCase()===n);const mine=(r.rates||[]).filter(x=>a&&x.agentId===a.id);
    if(mine.length||(r.imported&&sel))replied++;
    if(mine.length&&r.rates.length){const sh=calcShipment(r);const best=Math.min(...r.rates.map(x=>rateTotalUSD(x,sh)));const my=Math.min(...mine.map(x=>rateTotalUSD(x,sh)));if(my<=best+0.01)cheapest++;if(best>0)gaps.push((my-best)/best*100);
      const h=hoursBetween(r.sentAt||r.receivedAt,mine[0].receivedAt);if(h!=null&&h>=0)rt.push(h)}
    if(sel){quoted++;if(r.status==='Won')won++;if(r.status==='Lost')lost++}});
  return {sent,replied,cheapest,quoted,won,lost,conv:(won+lost)?won/(won+lost)*100:NaN,gap:gaps.length?gaps.reduce((a,b)=>a+b,0)/gaps.length:NaN,resp:rt.length?rt.reduce((a,b)=>a+b,0)/rt.length:null}}
const Agents={
  render(m){const L=filtered(null,['agent']);const A=Store.list('agents').sort((a,b)=>a.name.localeCompare(b.name));
    const rows=A.map(a=>Object.assign({a},agentStats(a.name,L))).sort((x,y)=>y.sent-x.sent);
    m.innerHTML=`<div class="bar"><h1 style="margin:0">🌐 ${tr('Agents')}</h1><span class="mut">${A.length}</span><div class="sp"></div><button class="btn" onclick="XL.exportTable(Agents.table(),'Agents')">⬇ ${tr('Export Excel')}</button><button class="btn p" onclick="Agents.edit()">+ ${tr('Add')}</button></div>${filterBar()}
     <div class="card tight"><div class="tw"><table class="t"><thead><tr><th>${tr('Name')}</th><th>${tr('Country')}</th><th>${tr('Network')}</th><th>${tr('Email')}</th><th class="n">${tr('Sent')}</th><th class="n">${tr('Replies')}</th><th class="n">${tr('Times cheapest')}</th><th class="n">${tr('Avg gap to best')}</th><th class="n">Reply time</th><th class="n">Quoted with</th><th class="n">${tr('Won')}</th><th class="n">${tr('Lost')}</th><th class="n">${tr('Win rate')}</th><th></th></tr></thead><tbody>
     ${rows.map(x=>`<tr><td><b>${esc(x.a.name)}</b>${x.a.company?`<div class="sm mut">${esc(x.a.company)}</div>`:''}</td><td>${esc(countryName(x.a.country))}</td><td>${esc(x.a.network||'')}</td><td class="sm">${esc(x.a.email||'')}</td><td class="n">${x.sent}</td><td class="n">${x.replied}</td><td class="n grn b">${x.cheapest}</td><td class="n">${isNaN(x.gap)?'–':'+'+fmt(x.gap,1)+'%'}</td><td class="n">${fmtHours(x.resp)}</td><td class="n">${x.quoted}</td><td class="n grn">${x.won}</td><td class="n red">${x.lost}</td><td class="n b">${pct(x.conv)}</td>
       <td style="white-space:nowrap"><button class="btn sm n" onclick="Agents.feedback('${x.a.id}')">📝 ${tr('Feedback')}</button> <button class="btn sm" onclick="Agents.edit('${x.a.id}')">✎</button> <button class="btn sm" onclick="F.agent='${esc(x.a.name).replace(/'/g,"\\'")}';location.hash='#dash'">📊</button></td></tr>`).join('')||`<tr><td colspan="14" class="empty">${tr('No data yet')}</td></tr>`}</tbody></table></div></div>`;},
  table(){const L=filtered(null,['agent']);return Store.list('agents').map(a=>{const s=agentStats(a.name,L);return {Agent:a.name,Company:a.company,Country:countryName(a.country),Network:a.network,Email:a.email,Phone:a.phone,Sent:s.sent,Replies:s.replied,'Times cheapest':s.cheapest,'Avg gap to best %':isNaN(s.gap)?'':r2(s.gap),'Quoted with':s.quoted,Won:s.won,Lost:s.lost,'Win rate %':isNaN(s.conv)?'':r2(s.conv)}})},
  edit(id,fromEd){const a=id?Store.get('agents',id):{name:'',company:'',country:'',coverage:'',network:'',email:'',phone:'',modes:['AIR','FCL','LCL'],notes:''};const S=App.S;
    Modal.open(mhead(id?tr('Edit')+' – '+esc(a.name):tr('Add')+' '+tr('Agent'))+`<div class="fg">
      <label class="f">${tr('Name')}*<input id="aName" value="${esc(a.name)}"></label><label class="f">${tr('Company')}<input id="aCo" value="${esc(a.company||'')}"></label>
      <label class="f">${tr('Country')}${acHtml('country','id="aCountry"',countryName(a.country)||a.country)}</label><label class="f w2">${tr('Coverage (countries / cities)')}<input id="aCov" value="${esc(a.coverage||'')}" placeholder="e.g. China, Hong Kong, Vietnam"></label>
      <label class="f">${tr('Network')}${acHtml('list:networks','id="aNet"',a.network)}</label><label class="f w2">${tr('Email (comma separated)')}<input id="aMail" value="${esc(a.email||'')}"></label><label class="f">${tr('Phone / WhatsApp')}<input id="aPhone" value="${esc(a.phone||'')}"></label>
      <div class="wf chips">${MODES.map(([k,l])=>`<span class="chip ${(a.modes||[]).includes(k)?'on':''}" data-m="${k}" onclick="this.classList.toggle('on')">${tr(l)}</span>`).join('')}</div>
      <label class="f wf">${tr('Notes')}<textarea id="aNotes">${esc(a.notes||'')}</textarea></label></div>
      <div class="bar" style="margin-top:12px">${id?`<button class="btn d" onclick="if(confirm('Delete agent?')){Store.remove('agents','${id}');Modal.close();UI.route()}">🗑 ${tr('Delete')}</button>`:''}<div class="sp"></div><button class="btn" onclick="Modal.close()">${tr('Cancel')}</button><button class="btn p" id="aSave">${tr('Save')}</button></div>`);
    $('#aSave').onclick=()=>{const name=$('#aName').value.trim();if(!name){toast('Name required');return}
      const rec=Object.assign({},a,{name,company:$('#aCo').value,country:countryCodeByName($('#aCountry').value)||$('#aCountry').value,coverage:$('#aCov').value,network:$('#aNet').value,email:$('#aMail').value.replace(/;/g,','),phone:$('#aPhone').value,modes:$$('#mbox [data-m].on').map(x=>x.dataset.m),notes:$('#aNotes').value});
      const saved=Store.put('agents',rec);Modal.close();if(fromEd&&Ed.R){Ed.R.agentsReq.push(saved.id);Ed.save(1);Ed.render()}else UI.route()}},
  feedback(id){const a=Store.get('agents',id);const L=filtered(null,['agent']);const s=agentStats(a.name,L);
    const mine=L.filter(r=>rfqAgent(r).toLowerCase()===a.name.toLowerCase());const reasons={};mine.filter(r=>r.status==='Lost').forEach(r=>{const k=r.lostReason||'Not specified';reasons[k]=(reasons[k]||0)+1});
    const lanes={};L.filter(r=>rfqAgentsAll(r).map(x=>x.toLowerCase()).includes(a.name.toLowerCase())).forEach(r=>{const k=laneOf(r)+' ('+((MODES.find(x=>x[0]===r.mode)||[,r.mode])[1])+')';lanes[k]=(lanes[k]||0)+1});
    const per=periodRange(F.period).join(' to ').replace('0000 to 9999','all time');
    const txt=`Dear ${a.name} team,\n\nPlease find below our performance review for the period ${per}:\n\n• Requests sent to you: ${s.sent}\n• Requests you replied to: ${s.replied}${s.resp!=null?' (average reply time '+fmtHours(s.resp)+')':''}\n• Your rate was the most competitive: ${s.cheapest} time(s)${isNaN(s.gap)?'':'\n• On average your rates were '+fmt(s.gap,1)+'% above the best rate we received'}\n• Shipments quoted to our customers with your rates: ${s.quoted}\n• Won: ${s.won}   • Lost: ${s.lost}${isNaN(s.conv)?'':'   • Success rate: '+fmt(s.conv,1)+'%'}\n${Object.keys(reasons).length?'\nMain reasons for lost shipments:\n'+Object.entries(reasons).sort((x,y)=>y[1]-x[1]).map(([k,v])=>'  - '+k+': '+v).join('\n')+'\n':''}${Object.keys(lanes).length?'\nMain lanes:\n'+Object.entries(lanes).sort((x,y)=>y[1]-x[1]).slice(0,8).map(([k,v])=>'  - '+k+': '+v).join('\n')+'\n':''}\n${s.lost>s.won?'We kindly ask you to review your rates on the above lanes so we can convert more business together.':'Thank you for your support – let us keep growing together.'}\n\nBest regards,\n${App.user}\n${App.S.company.name}`;
    Modal.open(mhead('📝 '+tr('Agent feedback')+' – '+esc(a.name))+`<p class="mut sm">Period and filters follow the current filter bar (${esc(per)}).</p><textarea id="fbTxt" rows="18">${esc(txt)}</textarea>
      <div class="bar" style="margin-top:10px"><div class="sp"></div><button class="btn" onclick="copyText($('#fbTxt').value)">📋 Copy</button><button class="btn" onclick="window.open('https://wa.me/${(a.phone||'').replace(/[^\d]/g,'')}?text='+encodeURIComponent($('#fbTxt').value),'_blank')">🟢 WhatsApp</button><button class="btn p" onclick="location.href='mailto:${encodeURIComponent(a.email||'')}?subject='+encodeURIComponent('Performance review – ${esc(App.S.company.name).replace(/'/g,'')}')+'&body='+encodeURIComponent($('#fbTxt').value)">✉ Email</button></div>`,true)}
};

/* ===== Customers ===== */
const Custs={q:'',
  render(m){const L=filtered(null,['customer']);const names=new Map();Store.list('customers').forEach(c=>names.set(c.name.toLowerCase(),c));L.forEach(r=>{if(r.customer&&!names.has(r.customer.toLowerCase()))names.set(r.customer.toLowerCase(),{name:r.customer})});
    const by={};L.forEach(r=>{const k=(r.customer||'').toLowerCase();(by[k]=by[k]||[]).push(r)});
    const rows=[...names.values()].filter(c=>!Custs.q||c.name.toLowerCase().includes(Custs.q.toLowerCase())).map(c=>Object.assign({c},agg(by[c.name.toLowerCase()]||[]))).sort((a,b)=>b.n-a.n);
    m.innerHTML=`<div class="bar"><h1 style="margin:0">🏢 ${tr('Customers')}</h1><span class="mut">${rows.length}</span><div class="sp"></div><button class="btn" onclick="XL.exportTable(Custs.table(),'Customers')">⬇ ${tr('Export Excel')}</button><button class="btn p" onclick="Custs.edit()">+ ${tr('Add')}</button></div>${filterBar()}
     <div class="card tight"><input placeholder="🔍 ${tr('Search')}" value="${esc(Custs.q)}" onchange="Custs.q=this.value;UI.route()"></div>
     <div class="card tight"><div class="tw"><table class="t"><thead><tr><th>${tr('Name')}</th><th>${tr('Type')}</th><th>${tr('Salesperson')}</th><th>${tr('Contact')}</th><th class="n">${tr('Requests')}</th><th class="n">${tr('Won')}</th><th class="n">${tr('Lost')}</th><th class="n">${tr('Conversion')}</th><th class="n">${tr('Revenue')}</th><th class="n">${tr('Profit')}</th><th class="n">${tr('Lost profit')}</th><th></th></tr></thead><tbody>
     ${rows.map(x=>`<tr><td><b>${esc(x.c.name)}</b></td><td>${esc(x.c.type||'')}</td><td>${esc(x.c.sales||'')}</td><td class="sm">${esc([x.c.contact,x.c.email,x.c.phone].filter(Boolean).join(' · '))}</td><td class="n">${x.n}</td><td class="n grn">${x.won}</td><td class="n red">${x.lost}</td><td class="n b">${pct(x.conv)}</td><td class="n">$${fmt(x.rev)}</td><td class="n grn">$${fmt(x.profit)}</td><td class="n red">$${fmt(x.lostProfit)}</td>
       <td style="white-space:nowrap"><button class="btn sm n" onclick="F.customer='${esc(x.c.name).replace(/'/g,"\\'")}';location.hash='#dash'">📊 Dashboard</button> ${x.c.id?`<button class="btn sm" onclick="Custs.edit('${x.c.id}')">✎</button>`:''}</td></tr>`).join('')||`<tr><td colspan="12" class="empty">${tr('No data yet')}</td></tr>`}</tbody></table></div></div>`},
  table(){const L=filtered(null,['customer']);const by={};L.forEach(r=>{const k=r.customer||'–';(by[k]=by[k]||[]).push(r)});return Object.entries(by).map(([k,v])=>{const a=agg(v);return {Customer:k,Requests:a.n,Won:a.won,Lost:a.lost,Open:a.open,'Conversion %':isNaN(a.conv)?'':r2(a.conv),'Revenue USD':r2(a.rev),'Cost USD':r2(a.cost),'Profit USD':r2(a.profit),'Lost profit USD':r2(a.lostProfit)}})},
  edit(id){const c=id?Store.get('customers',id):{name:'',type:'',sales:'',contact:'',email:'',phone:'',notes:''};const S=App.S;
    Modal.open(mhead(id?esc(c.name):tr('Add')+' '+tr('Customer'))+`<div class="fg"><label class="f w2">${tr('Name')}*<input id="cName" value="${esc(c.name)}"></label><label class="f">${tr('Type')}<select id="cType">${opts(S.lists.sources,c.type,'—')}</select></label>
      <label class="f">${tr('Salesperson')}${acHtml('list:salespeople','id="cSales"',c.sales)}</label><label class="f">${tr('Contact')}<input id="cCon" value="${esc(c.contact||'')}"></label><label class="f">${tr('Email')}<input id="cMail" value="${esc(c.email||'')}"></label><label class="f">${tr('Phone')}<input id="cPh" value="${esc(c.phone||'')}"></label><label class="f wf">${tr('Notes')}<textarea id="cNotes">${esc(c.notes||'')}</textarea></label></div>
      <div class="bar" style="margin-top:12px">${id?`<button class="btn d" onclick="if(confirm('Delete customer?')){Store.remove('customers','${id}');Modal.close();UI.route()}">🗑</button>`:''}<div class="sp"></div><button class="btn" onclick="Modal.close()">${tr('Cancel')}</button><button class="btn p" id="cSave">${tr('Save')}</button></div>`);
    $('#cSave').onclick=()=>{const name=$('#cName').value.trim();if(!name)return;Store.put('customers',Object.assign({},c,{name,type:$('#cType').value,sales:$('#cSales').value,contact:$('#cCon').value,email:$('#cMail').value,phone:$('#cPh').value,notes:$('#cNotes').value}));Modal.close();UI.route()}}
};

/* ===== Reports (pivot) ===== */
const Rep={d1:'customer',d2:'',
  presets:[['Monthly summary','month',''],['Weekly summary','week',''],['Customer × mode','customer','mode'],['Customer × direction','customer','dir'],['Agents','agent',''],['Agent × lane','agent','lane'],['Lanes','lane',''],['Lost analysis','reason','customer'],['Weight brackets','bracket','mode'],['Salesperson','sales',''],['Pricing person','pricer',''],['Source','source',''],['Carrier','carrier','']],
  data(){const L=filtered();const out=[];groupAgg(L,Rep.d1).sort((a,b)=>b.n-a.n||String(a.key).localeCompare(b.key)).forEach(g=>{out.push(Object.assign({k1:g.key,k2:''},g));
      if(Rep.d2){const sub=L.filter(r=>DIMS[Rep.d1][1](r)===g.key);groupAgg(sub,Rep.d2).sort((a,b)=>b.n-a.n).forEach(s=>out.push(Object.assign({k1:'',k2:s.key,sub:1},s)))}});
    if(Rep.d1==='month'||Rep.d1==='week')out.sort((a,b)=>0);return {rows:out,tot:agg(L)}},
  render(m){const {rows,tot}=Rep.data();const D=Object.entries(DIMS).map(([k,v])=>[k,tr(v[0])]);
    const row=(x,cls)=>`<tr class="${cls||''}" ${x.sub?'style="color:#475569"':''}><td>${x.sub?'':'<b>'+esc(x.k1)+'</b>'}</td>${Rep.d2?`<td>${esc(x.k2)}</td>`:''}<td class="n">${x.n}</td><td class="n grn">${x.won}</td><td class="n red">${x.lost}</td><td class="n">${x.open}</td><td class="n b">${pct(x.conv)}</td><td class="n">$${fmt(x.rev)}</td><td class="n">$${fmt(x.cost)}</td><td class="n grn b">$${fmt(x.profit)}</td><td class="n">${pct(x.margin)}</td><td class="n red">$${fmt(x.lostProfit)}</td><td class="n">${fmtHours(x.avgResp)}</td><td class="n">${fmt(x.kg)}</td><td class="n">${fmt(x.cbm,1)}</td><td class="n">${fmt(x.teu)}</td></tr>`;
    m.innerHTML=`<div class="bar"><h1 style="margin:0">📈 ${tr('Reports')}</h1><div class="sp"></div><button class="btn" onclick="Rep.xls()">⬇ ${tr('Export Excel')}</button><button class="btn" onclick="XL.exportRows(filtered(),'Report data')">⬇ Raw data</button></div>${filterBar({status:1})}
    <div class="card tight"><div class="pill-tabs">${Rep.presets.map(p=>`<button class="${Rep.d1===p[1]&&Rep.d2===p[2]?'on':''}" onclick="Rep.d1='${p[1]}';Rep.d2='${p[2]}';UI.route()">${p[0]}</button>`).join('')}</div>
     <div class="fg"><label class="f">${tr('Group by')}<select onchange="Rep.d1=this.value;UI.route()">${opts(D,Rep.d1)}</select></label><label class="f">${tr('Then by')}<select onchange="Rep.d2=this.value;UI.route()">${opts(D,Rep.d2,'—')}</select></label></div></div>
    <div class="card tight"><div class="tw"><table class="t"><thead><tr><th>${tr(DIMS[Rep.d1][0])}</th>${Rep.d2?`<th>${tr(DIMS[Rep.d2][0])}</th>`:''}<th class="n">${tr('Requests')}</th><th class="n">${tr('Won')}</th><th class="n">${tr('Lost')}</th><th class="n">${tr('Open')}</th><th class="n">${tr('Conversion')}</th><th class="n">${tr('Revenue')}</th><th class="n">${tr('Cost')}</th><th class="n">${tr('Profit')}</th><th class="n">${tr('Margin')}</th><th class="n">${tr('Lost profit')}</th><th class="n">${tr('Avg response')}</th><th class="n">Air kg</th><th class="n">LCL cbm</th><th class="n">TEU</th></tr></thead>
      <tbody>${rows.map(x=>row(x)).join('')}${row(Object.assign({k1:tr('Total'),k2:''},tot),'best')}</tbody></table></div></div>`},
  xls(){const {rows,tot}=Rep.data();const map=x=>{const o={[DIMS[Rep.d1][0]]:x.k1};if(Rep.d2)o[DIMS[Rep.d2][0]]=x.k2;return Object.assign(o,{Requests:x.n,Won:x.won,Lost:x.lost,Open:x.open,'Conversion %':isNaN(x.conv)?'':r2(x.conv),'Revenue USD':r2(x.rev),'Cost USD':r2(x.cost),'Profit USD':r2(x.profit),'Margin %':isNaN(x.margin)?'':r2(x.margin),'Lost profit USD':r2(x.lostProfit),'Avg response h':x.avgResp==null?'':r2(x.avgResp),'Air kg':r2(x.kg),'LCL cbm':r2(x.cbm),TEU:x.teu})};
    XL.exportTable(rows.map(map).concat([map(Object.assign({k1:'TOTAL',k2:''},tot))]),'Report '+DIMS[Rep.d1][0])}
};
