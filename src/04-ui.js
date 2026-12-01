/* ===== Filters & analytics ===== */
const F={period:'month',from:'',to:'',mode:'',dir:'',customer:'',agent:'',sales:'',source:'',country:'',bracket:'',status:'',pricer:''};
function periodRange(p){const d=new Date(),y=d.getFullYear(),m=d.getMonth();const iso=x=>{x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)};
  if(p==='month')return [iso(new Date(y,m,1)),iso(new Date(y,m+1,0))];
  if(p==='last')return [iso(new Date(y,m-1,1)),iso(new Date(y,m,0))];
  if(p==='quarter'){const q=Math.floor(m/3)*3;return [iso(new Date(y,q,1)),iso(new Date(y,q+3,0))]}
  if(p==='year')return [y+'-01-01',y+'-12-31'];
  if(p==='12m')return [iso(new Date(y,m-11,1)),iso(new Date(y,m+1,0))];
  if(/^\d{4}-\d{2}$/.test(p)){const [yy,mm]=p.split('-').map(Number);return [iso(new Date(yy,mm-1,1)),iso(new Date(yy,mm,0))]}
  if(p==='custom')return [F.from||'0000',F.to||'9999'];
  return ['0000','9999'];
}
function filtered(list,ignore=[]){const [a,b]=periodRange(F.period);const g=k=>!ignore.includes(k)&&F[k];
  return (list||Store.list('rfqs')).filter(r=>{const d=dOnly(r.receivedAt);if(!ignore.includes('period')&&(d<a||d>b))return false;
    if(g('mode')&&r.mode!==F.mode)return false;if(g('dir')&&r.dir!==F.dir)return false;
    if(g('customer')&&(r.customer||'').toLowerCase()!==F.customer.toLowerCase())return false;
    if(g('agent')&&!rfqAgentsAll(r).concat([rfqAgent(r)]).some(x=>x.toLowerCase()===F.agent.toLowerCase()))return false;
    if(g('sales')&&r.sales!==F.sales)return false;if(g('source')&&r.source!==F.source)return false;if(g('pricer')&&r.pricer!==F.pricer)return false;
    if(g('country')&&r.originCountry!==F.country&&r.destCountry!==F.country)return false;
    if(g('bracket')&&brk(r)!==F.bracket)return false;
    if(g('status')&&r.status!==F.status)return false;return true})}
function agg(list){const o={n:list.length,won:0,lost:0,open:0,canc:0,rev:0,cost:0,profit:0,lostProfit:0,resp:[],kg:0,cbm:0,teu:0};
  list.forEach(r=>{const f=fin(r),sh=calcShipment(r);
    if(r.status==='Won'){o.won++;o.rev+=f.sell;o.cost+=f.cost;o.profit+=f.profit;o.kg+=r.mode==='AIR'?sh.ch:0;o.cbm+=r.mode==='LCL'?sh.cbm:0;o.teu+=sh.teu}
    else if(r.status==='Lost'){o.lost++;o.lostProfit+=Math.max(0,f.profit)}else if(r.status==='Cancelled')o.canc++;else o.open++;
    const h=responseHours(r);if(h!=null&&h>=0)o.resp.push(h)});
  o.conv=(o.won+o.lost)?o.won/(o.won+o.lost)*100:NaN;o.margin=o.rev?o.profit/o.rev*100:NaN;o.avgResp=o.resp.length?o.resp.reduce((a,b)=>a+b,0)/o.resp.length:null;o.avgProfit=o.won?o.profit/o.won:0;return o}
const DIMS={
  customer:['Customer',r=>r.customer||'–'],agent:['Agent',r=>rfqAgent(r)||'–'],sales:['Salesperson',r=>r.sales||'–'],pricer:['Pricing person',r=>r.pricer||'–'],
  source:['Source',r=>r.source||'–'],mode:['Mode',r=>modeL(r.mode)],dir:['Direction',r=>dirL(r.dir)],
  ocountry:['Origin country',r=>countryName(r.originCountry)||'–'],dcountry:['Destination country',r=>countryName(r.destCountry)||'–'],
  lane:['Lane',laneOf],month:['Month',r=>ym(r.receivedAt)||'–'],week:['Week',r=>isoWeek(r.receivedAt)],
  bracket:['Weight bracket',r=>brk(r)||'–'],status:['Status',r=>stL(r.status)],
  carrier:['Carrier',r=>{const o=(r.options||[]).find(x=>x.id===r.wonOption)||(r.options||[])[0];return (o&&o.carrier)||r.carrier||'–'}],
  incoterm:['Incoterm',r=>r.incoterm||'–'],reason:['Lost reason',r=>r.status==='Lost'?(r.lostReason||'–'):'–'],network:['Network',r=>{const a=Store.list('agents').find(x=>x.name===rfqAgent(r));return (a&&a.network)||r.network||'–'}]
};
function isoWeek(s){if(!s)return '–';const d=new Date(dOnly(s));const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const day=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-day);const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));return t.getUTCFullYear()+'-W'+String(Math.ceil(((t-y0)/864e5+1)/7)).padStart(2,'0')}
function groupAgg(list,dim){const m={};list.forEach(r=>{const k=DIMS[dim][1](r);(m[k]=m[k]||[]).push(r)});return Object.entries(m).map(([k,v])=>Object.assign({key:k},agg(v)))}

/* ===== Charts (pure HTML, print friendly) ===== */
function hbars(items,opt={}){if(!items.length)return `<div class="empty">${tr('No data yet')}</div>`;const max=Math.max(...items.map(i=>i.v),1);
  return `<div class="hb">${items.map(i=>`<div class="row" ${i.click?`style="cursor:pointer" onclick="${i.click}"`:''}><div class="lbl" title="${esc(i.l)}">${esc(i.l)}</div><div class="trk"><div class="fill ${i.c||opt.c||''}" style="width:${Math.max(1,i.v/max*100)}%"></div></div><div class="val">${i.f||fmt(i.v)}</div></div>`).join('')}</div>`}
function stackHbars(items){if(!items.length)return `<div class="empty">${tr('No data yet')}</div>`;const max=Math.max(...items.map(i=>i.a+i.b+i.c),1);
  return `<div class="hb">${items.map(i=>`<div class="row" ${i.click?`style="cursor:pointer" onclick="${i.click}"`:''}><div class="lbl" title="${esc(i.l)}">${esc(i.l)}</div><div class="trk"><div class="fill g" style="width:${i.a/max*100}%"></div><div class="fill r" style="width:${i.b/max*100}%"></div><div class="fill" style="background:#cbd5e1;width:${i.c/max*100}%"></div></div><div class="val">${i.f}</div></div>`).join('')}</div>`}
function vbars(cols){if(!cols.length)return `<div class="empty">${tr('No data yet')}</div>`;const max=Math.max(...cols.map(c=>c.a+c.b+c.c),1);
  return `<div class="vb">${cols.map(c=>`<div class="col"><div class="tv">${c.a+c.b+c.c}</div><div class="stk"><div class="seg g" style="height:${c.a/max*100}%"></div><div class="seg r" style="height:${c.b/max*100}%"></div><div class="seg a" style="height:${c.c/max*100}%"></div></div><div class="x">${esc(c.l)}</div></div>`).join('')}</div>
  <div class="legend"><span><i style="background:var(--acc)"></i>${tr('Won')}</span><span><i style="background:#ef4444"></i>${tr('Lost')}</span><span><i style="background:#cbd5e1"></i>${tr('Open')}</span></div>`}

/* ===== Autocomplete ===== */
function acSource(kind,input){const S=App.S;
  if(kind==='country')return LOC.countries.map(c=>({v:c.n,l:c.n,s:c.c}));
  if(kind==='place'){const md=Ed.R&&Ed.R.mode;const k=md==='AIR'?'A':(md==='FCL'||md==='LCL')?'S':'';const cf=input.dataset.side?(Ed.R||{})[input.dataset.side+'Country']:'';
    let a=allPlaces(k).map(p=>({v:p.code,l:p.code+' – '+p.name,s:countryName(p.cc),cc:p.cc}));if(cf){const b=a.filter(x=>x.cc===cf);if(b.length)a=b.concat(a.filter(x=>x.cc!==cf))}return a}
  if(kind==='city'){const s=new Set();allPlaces('').forEach(p=>s.add(p.name.replace(/\s*\(.*\)/,'')));return [...s].map(x=>({v:x,l:x}))}
  if(kind==='customer'){const s=new Set(Store.list('customers').map(c=>c.name));Store.list('rfqs').forEach(r=>r.customer&&s.add(r.customer));return [...s].sort().map(x=>({v:x,l:x}))}
  if(kind==='agentname')return Store.list('agents').map(a=>({v:a.name,l:a.name,s:countryName(a.country)}));
  if(kind.startsWith('list:'))return (S.lists[kind.slice(5)]||[]).map(x=>({v:x,l:x}));
  return [];
}
function acHtml(kind,attrs,val,ph){return `<div class="ac"><input autocomplete="off" data-ac="${kind}" ${attrs} value="${esc(val||'')}" placeholder="${esc(ph||'')}"></div>`}
(function(){let box=null,items=[],sel=-1,inp=null;
  function close(){if(box){box.remove();box=null}inp=null}
  function show(e){const t=e.target;if(!t.dataset||!t.dataset.ac)return;inp=t;const q=t.value.trim().toLowerCase();
    let src=acSource(t.dataset.ac,t);
    if(q){src=src.map(x=>{const v=x.v.toLowerCase(),l=x.l.toLowerCase(),s=(x.s||'').toLowerCase();let sc=v===q?0:v.startsWith(q)?1:l.startsWith(q)?2:l.includes(' '+q)?3:l.includes(q)?4:s.startsWith(q)?5:s.includes(q)?6:99;return [sc,x]}).filter(x=>x[0]<99).sort((a,b)=>a[0]-b[0]).map(x=>x[1])}
    items=src.slice(0,40);sel=-1;if(box)box.remove();if(!items.length){box=null;return}
    box=document.createElement('div');box.className='dd';box.innerHTML=items.map((x,i)=>`<div data-i="${i}">${esc(x.l)}${x.s?` <small>· ${esc(x.s)}</small>`:''}</div>`).join('');
    t.parentNode.appendChild(box);box.addEventListener('mousedown',ev=>{const d=ev.target.closest('[data-i]');if(d){ev.preventDefault();pick(+d.dataset.i)}})}
  function pick(i){if(!inp||!items[i])return;inp.value=items[i].v;const t=inp;close();t.dispatchEvent(new Event('change',{bubbles:true}))}
  document.addEventListener('input',show);document.addEventListener('focusin',show);
  document.addEventListener('focusout',e=>{if(e.target===inp)setTimeout(close,150)});
  document.addEventListener('keydown',e=>{if(!box||e.target!==inp)return;const ds=$$('div',box);
    if(e.key==='ArrowDown'){sel=Math.min(sel+1,ds.length-1);e.preventDefault()}else if(e.key==='ArrowUp'){sel=Math.max(sel-1,0);e.preventDefault()}
    else if(e.key==='Enter'){if(sel>=0){e.preventDefault();pick(sel)}return}else if(e.key==='Escape'){close();return}else return;
    ds.forEach((d,i)=>d.classList.toggle('on',i===sel));if(ds[sel])ds[sel].scrollIntoView({block:'nearest'})});
})();

/* ===== Modal ===== */
const Modal={open(html,wide){$('#mbox').className='box'+(wide?' wide':'');$('#mbox').innerHTML=html;$('#modal').hidden=false;document.body.style.overflow='hidden'},
  close(){$('#modal').hidden=true;$('#mbox').innerHTML='';document.body.style.overflow=''}};
$('#modal').addEventListener('mousedown',e=>{if(e.target.id==='modal')Modal.close()});
const mhead=t=>`<div class="mh"><h2>${t}</h2><button class="btn" onclick="Modal.close()">✕</button></div>`;
const opts=(arr,val,blank)=>(blank!=null?`<option value="">${esc(blank)}</option>`:'')+arr.map(o=>{const [v,l]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${String(v)===String(val)?'selected':''}>${esc(l)}</option>`}).join('');

/* ===== Router & navigation ===== */
const NAV=[['dash','📊','Dashboard'],['rfqs','📥','Requests'],['agents','🌐','Agents'],['customers','🏢','Customers'],['import','📑','Excel import'],['reports','📈','Reports'],['settings','⚙️','Settings']];
const UI={
  route(){const h=(location.hash||'#dash').slice(1);const [pg,id]=h.split('/');document.body.classList.remove('nav');
    $('#side').innerHTML=NAV.map(n=>`<a href="#${n[0]}" class="${(pg===n[0]||(pg==='rfq'&&n[0]==='rfqs'))?'on':''}"><span class="ic">${n[1]}</span>${tr(n[2])}</a>`).join('')+`<div class="who">👤 ${esc(App.user)} · <a href="#" style="color:#cfd8ef" onclick="askName();return false">${tr('Edit')}</a></div>`;
    const m=$('#main');try{
    if(pg==='rfq')Ed.open(id);else{Ed.R=null;({dash:Dash.render,rfqs:List.render,agents:Agents.render,customers:Custs.render,import:Imp.render,reports:Rep.render,settings:Sett.render}[pg]||Dash.render)(m)}}catch(e){console.error(e);m.innerHTML=`<div class="warn">${esc(e.stack||e)}</div>`}
    window.scrollTo(0,0)},
  newRfq(){location.hash='#rfq/new'},
  refreshIfShowing(c){const pg=(location.hash||'#dash').slice(1).split('/')[0];if(pg==='rfq'){if(Ed.R&&c==='rfqs'){const fresh=Store.data.rfqs[Ed.R.id];if(fresh&&fresh.updatedAt!==Ed.R.updatedAt&&fresh.updatedBy!==App.user&&!Ed.dirty){Ed.R=JSON.parse(JSON.stringify(fresh));Ed.render()}}return}
    if(pg==='settings'||pg==='import')return;if(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;UI.route()}
};
window.addEventListener('hashchange',()=>UI.route());

/* ===== Filter bar ===== */
function filterBar(opt={}){const S=App.S;const months=[...new Set(Store.list('rfqs').map(r=>ym(r.receivedAt)).filter(Boolean))].sort().reverse();
  const P=[['month',tr('This month')],['last',tr('Last month')],['quarter',tr('This quarter')],['year',tr('This year')],['12m',tr('Last 12 months')],['all',tr('All time')],['custom',tr('Custom')]].concat(months.map(m=>[m,m]));
  const ags=[...new Set(Store.list('agents').map(a=>a.name).concat(Store.list('rfqs').map(r=>r.agentName).filter(Boolean)))].sort();
  return `<div class="card tight noprint"><div class="fg">
  <label class="f">${tr('Period')}<select onchange="F.period=this.value;UI.route()">${opts(P,F.period)}</select></label>
  ${F.period==='custom'?`<label class="f">${tr('From')}<input type="date" value="${F.from}" onchange="F.from=this.value;UI.route()"></label><label class="f">${tr('To')}<input type="date" value="${F.to}" onchange="F.to=this.value;UI.route()"></label>`:''}
  <label class="f">${tr('Mode')}<select onchange="F.mode=this.value;UI.route()">${opts(MODES.map(m=>[m[0],tr(m[1])]),F.mode,tr('All'))}</select></label>
  <label class="f">${tr('Direction')}<select onchange="F.dir=this.value;UI.route()">${opts(DIRS.map(m=>[m[0],tr(m[1])]),F.dir,tr('All'))}</select></label>
  <label class="f">${tr('Customer')}${acHtml('customer','onchange="F.customer=this.value;UI.route()"',F.customer,tr('All'))}</label>
  <label class="f">${tr('Agent')}<select onchange="F.agent=this.value;UI.route()">${opts(ags,F.agent,tr('All'))}</select></label>
  <label class="f">${tr('Salesperson')}<select onchange="F.sales=this.value;UI.route()">${opts([...new Set(S.lists.salespeople.concat(Store.list('rfqs').map(r=>r.sales).filter(Boolean)))],F.sales,tr('All'))}</select></label>
  <label class="f">${tr('Source')}<select onchange="F.source=this.value;UI.route()">${opts(S.lists.sources,F.source,tr('All'))}</select></label>
  <label class="f">${tr('Country')}<select onchange="F.country=this.value;UI.route()">${opts([...new Set(Store.list('rfqs').flatMap(r=>[r.originCountry,r.destCountry]).filter(Boolean))].map(c=>[c,countryName(c)]).sort((a,b)=>a[1].localeCompare(b[1])),F.country,tr('All'))}</select></label>
  <label class="f">${tr('Weight bracket')}<select onchange="F.bracket=this.value;UI.route()">${opts(['-'+S.brackets[0]].concat(S.brackets.map(b=>'+'+b)),F.bracket,tr('All'))}</select></label>
  ${opt.status?`<label class="f">${tr('Status')}<select onchange="F.status=this.value;UI.route()">${opts(STATUSES.map(s=>[s[0],tr(s[1])]),F.status,tr('All'))}</select></label>`:''}
  <label class="f">&nbsp;<button class="btn" onclick="Object.assign(F,{period:'month',from:'',to:'',mode:'',dir:'',customer:'',agent:'',sales:'',source:'',country:'',bracket:'',status:'',pricer:''});UI.route()">↺ ${tr('Reset')}</button></label>
  </div></div>`}

/* ===== Dashboard ===== */
const Dash={
  render(m){const all=Store.list('rfqs');const L=filtered();const A=agg(L);const S=App.S;
    if(!all.length){m.innerHTML=`<h1>${tr('Dashboard')}</h1><div class="card empty"><p>${tr('No data yet')}.</p><p><button class="btn p" onclick="UI.newRfq()">${tr('+ New request')}</button> <button class="btn" onclick="location.hash='#import'">📑 ${tr('Excel import')}</button> <button class="btn" onclick="Demo.load()">${tr('Load demo data')}</button></p></div>`;return}
    const st=k=>L.filter(r=>r.status===k).length;
    const trend=(()=>{const L2=filtered(null,['period']);const [a,b]=periodRange(F.period==='all'||F.period==='custom'?'12m':F.period);let ms=[...new Set(L2.map(r=>ym(r.receivedAt)))].sort();
      const end=b.slice(0,7);ms=ms.filter(x=>x<=end).slice(-12);return ms.map(mo=>{const x=L2.filter(r=>ym(r.receivedAt)===mo);return {l:mo.slice(2),a:x.filter(r=>r.status==='Won').length,b:x.filter(r=>r.status==='Lost').length,c:x.filter(r=>!['Won','Lost'].includes(r.status)).length}})})();
    const byMode=groupAgg(L,'mode').sort((a,b)=>b.n-a.n),byDir=groupAgg(L,'dir').sort((a,b)=>b.n-a.n);
    const reasons=groupAgg(L.filter(r=>r.status==='Lost'),'reason').sort((a,b)=>b.n-a.n);
    const custs=groupAgg(L,'customer').sort((a,b)=>b.n-a.n).slice(0,10);
    const agents=groupAgg(L,'agent').filter(x=>x.key!=='–').sort((a,b)=>b.n-a.n).slice(0,10);
    const lanes=groupAgg(L,'lane').sort((a,b)=>b.n-a.n).slice(0,8);
    const sales=groupAgg(L,'sales').sort((a,b)=>b.n-a.n);
    const air=L.filter(r=>r.mode==='AIR');const br=groupAgg(air,'bracket');const order=['-'+S.brackets[0]].concat(S.brackets.map(b=>'+'+b));br.sort((a,b)=>order.indexOf(a.key)-order.indexOf(b.key));
    const sb=x=>({l:x.key,a:x.won,b:x.lost,c:x.open,f:`${x.n} · ${pct(x.conv)}`});
    const fset=(k,v)=>`F.${k}='${String(v).replace(/'/g,"\\'")}';UI.route()`;
    m.innerHTML=`<div id="dashCap"><div class="bar"><h1 style="margin:0">${tr('Dashboard')}</h1><span class="mut sm">${esc(periodRange(F.period).join(' → ').replace('0000 → 9999',tr('All time')))}</span><div class="sp"></div>
      <button class="btn noprint" onclick="Pdf.dashboard()">⬇ ${tr('Download PDF')}</button><button class="btn noprint" onclick="XL.exportRows(filtered(),'Requests')">⬇ ${tr('Export Excel')}</button><button class="btn p noprint" onclick="UI.newRfq()">${tr('+ New request')}</button></div>
    ${filterBar()}
    <div class="kpis">
      ${kpi(tr('Requests received'),fmt(A.n),`${A.open} ${tr('Open').toLowerCase()} · ${A.canc} ${tr('Cancelled').toLowerCase()}`,'')}
      ${kpi(tr('Won'),fmt(A.won),pct(A.conv)+' '+tr('Conversion').toLowerCase(),'g')}
      ${kpi(tr('Lost'),fmt(A.lost),money(A.lostProfit,S.baseCur)+' '+tr('Lost profit').toLowerCase(),'r')}
      ${kpi(tr('Conversion'),pct(A.conv),tr('Won')+' ÷ ('+tr('Won')+' + '+tr('Lost')+')','b')}
      ${kpi(tr('Revenue'),money(A.rev,'$'),tr('Won'),'')}
      ${kpi(tr('Cost'),money(A.cost,'$'),'','')}
      ${kpi(tr('Profit'),money(A.profit,'$'),tr('Avg profit / won')+': $'+fmt(A.avgProfit),'g')}
      ${kpi(tr('Margin'),pct(A.margin),'','g')}
      ${kpi(tr('Avg response'),A.avgResp==null?'–':fmtHours(A.avgResp),tr('Received → Quoted'),'a')}
      ${kpi('Air kg / LCL cbm / TEU',fmt(A.kg)+' / '+fmt(A.cbm,1)+' / '+fmt(A.teu),tr('Won'),'')}
    </div>
    <div class="flow">${[['New',1],['Sent',2],['Rates',3],['Quoted',4],['Won',5],['Lost',6]].map(([k,i])=>`<div class="st ${k==='Won'?'won':k==='Lost'?'lost':''}" onclick="F.status='${k}';location.hash='#rfqs'"><span class="num">${i}</span><div class="k">${stL(k)}</div><div class="c">${st(k)}</div></div>`).join('')}</div>
    <div class="grid g2">
      <div class="card"><h2>${tr('Monthly trend')}</h2>${vbars(trend)}</div>
      <div class="card"><h2>🔔 ${tr('Alerts')}</h2>${Dash.alerts()}</div>
      <div class="card"><h2>${tr('By mode')}</h2>${stackHbars(byMode.map(x=>Object.assign(sb(x),{click:fset('mode',(MODES.find(m=>tr(m[1])===x.key)||[''])[0])})))}<h3>${tr('By direction')}</h3>${stackHbars(byDir.map(sb))}</div>
      <div class="card"><h2>${tr('Lost reasons')}</h2>${hbars(reasons.map(x=>({l:x.key,v:x.n,c:'r',f:x.n+' · $'+fmt(x.lostProfit)})))}</div>
      <div class="card"><h2>${tr('Top customers')}</h2>${stackHbars(custs.map(x=>Object.assign(sb(x),{f:`${x.n} · ${pct(x.conv)} · $${fmt(x.profit)}`,click:fset('customer',x.key)})))}</div>
      <div class="card"><h2>${tr('Agent performance')}</h2>${stackHbars(agents.map(x=>Object.assign(sb(x),{f:`${x.n} · ${x.won}/${x.lost}`,click:fset('agent',x.key)})))}</div>
      <div class="card"><h2>${tr('Top lanes')}</h2>${stackHbars(lanes.map(sb))}</div>
      <div class="card"><h2>${tr('Weight brackets (air)')}</h2>${stackHbars(br.map(x=>Object.assign(sb(x),{click:fset('bracket',x.key)})))}<h3>${tr('By salesperson')}</h3>${stackHbars(sales.map(x=>Object.assign(sb(x),{f:`${x.n} · ${pct(x.conv)} · $${fmt(x.profit)}`})))}</div>
    </div>
    <div class="card"><div class="bar"><h2 style="margin:0">${tr('Requests list')}</h2><div class="sp"></div><a href="#rfqs" class="noprint">${tr('All')} →</a></div>${List.table(L.slice().sort((a,b)=>(b.receivedAt||'').localeCompare(a.receivedAt||'')).slice(0,12))}</div></div>`},
  alerts(){const all=Store.list('rfqs').filter(r=>!r.imported);const out=[];const now=new Date();
    all.filter(r=>r.status==='New'&&hoursBetween(r.receivedAt,now)>4).forEach(r=>out.push(['r',`⏱ ${r.ref} · ${esc(r.customer||'')} – <span>not sent to agents</span> (${fmtHours(hoursBetween(r.receivedAt,now))})`,r.id]));
    all.filter(r=>r.status==='Sent'&&hoursBetween(r.sentAt||r.receivedAt,now)>24).forEach(r=>out.push(['',`📭 ${r.ref} · ${esc(r.customer||'')} – <span>waiting for agent rates</span>`,r.id]));
    all.filter(r=>r.status==='Rates').forEach(r=>out.push(['',`💲 ${r.ref} · ${esc(r.customer||'')} – <span>rates received, quotation not sent</span>`,r.id]));
    all.filter(r=>r.status==='Quoted'&&hoursBetween(r.quotedAt,now)>24*5).forEach(r=>out.push(['',`💬 ${r.ref} · ${esc(r.customer||'')} – <span>waiting for sales feedback</span> (${Math.floor(hoursBetween(r.quotedAt,now)/24)} d)`,r.id]));
    all.filter(r=>r.status==='Quoted'&&r.validTill&&daysTo(r.validTill)<=2).forEach(r=>out.push(['r',`⌛ ${r.ref} · <span>${daysTo(r.validTill)<0?'quotation expired':'quotation expires'}</span> ${r.validTill}`,r.id]));
    if(!out.length)return `<div class="alert ok">✓ <span>All clear</span></div>`;
    return out.slice(0,12).map(a=>`<div class="alert ${a[0]}" onclick="location.hash='#rfq/${a[2]}'">${a[1]}</div>`).join('')+(out.length>12?`<div class="mut sm">+${out.length-12} more</div>`:'')}
};
const kpi=(l,v,s,c)=>`<div class="kpi ${c}"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s||'&nbsp;'}</div></div>`;
const fmtHours=h=>h==null?'–':h<1?Math.round(h*60)+' min':h<48?fmt(h,1)+' h':fmt(h/24,1)+' d';

/* ===== Requests list ===== */
const List={q:'',limit:200,
  render(m){const L=filtered().filter(r=>!List.q||JSON.stringify([r.ref,r.customer,r.originPort,r.destPort,r.originCity,r.destCity,countryName(r.originCountry),countryName(r.destCountry),r.commodity,rfqAgent(r),r.sales]).toLowerCase().includes(List.q.toLowerCase())).sort((a,b)=>(b.receivedAt||'').localeCompare(a.receivedAt||''));
    m.innerHTML=`<div class="bar"><h1 style="margin:0">${tr('Requests')}</h1><span class="mut">${L.length}</span><div class="sp"></div><button class="btn" onclick="XL.exportRows(filtered(),'Requests')">⬇ ${tr('Export Excel')}</button><button class="btn p" onclick="UI.newRfq()">${tr('+ New request')}</button></div>
    ${filterBar({status:1})}<div class="card tight"><input placeholder="🔍 ${tr('Search')}: ref, customer, port, agent…" value="${esc(List.q)}" oninput="List.q=this.value;clearTimeout(List._t);List._t=setTimeout(()=>{List.render($('#main'));const i=$('#main input[placeholder^=&quot;🔍&quot;]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},350)"></div>
    <div class="card tight">${List.table(L.slice(0,List.limit))}${L.length>List.limit?`<p><button class="btn" onclick="List.limit+=300;List.render($('#main'))">Show more (${L.length-List.limit})</button></p>`:''}</div>`},
  table(L){if(!L.length)return `<div class="empty">${tr('No data yet')}</div>`;
    return `<div class="tw"><table class="t"><thead><tr><th>${tr('Reference')}</th><th>${tr('Received')}</th><th>${tr('Customer')}</th><th>${tr('Source')}</th><th>${tr('Mode')}</th><th>${tr('Direction')}</th><th>${tr('Lane')}</th><th>${tr('Chargeable')}</th><th>${tr('Agent')}</th><th>${tr('Status')}</th><th class="n">${tr('Profit')}</th><th class="n">${tr('Avg response')}</th></tr></thead><tbody>
    ${L.map(r=>{const sh=calcShipment(r),f=fin(r);const cargo=r.mode==='FCL'?Object.entries(sh.cont).map(([t,q])=>q+'×'+t).join(' ')||'–':r.mode==='LCL'?fmt(sh.cbm,2)+' cbm':sh.ch?fmt(sh.ch)+' kg':'–';
      return `<tr class="click" onclick="location.hash='#rfq/${r.id}'"><td><b>${esc(r.ref||'')}</b>${r.imported?' <span class="tag">XLS</span>':''}</td><td>${esc(dOnly(r.receivedAt))}</td><td>${esc(r.customer||'')}</td><td>${esc(r.source||'')}</td><td>${modeL(r.mode)}</td><td>${dirL(r.dir)}</td><td>${esc(shortPlace(r,'origin'))} → ${esc(shortPlace(r,'dest'))}</td><td>${cargo}${r.mode==='AIR'&&sh.ch?' <span class="mut sm">'+bracketOf(sh.ch)+'</span>':''}</td><td>${esc(rfqAgent(r))}</td><td><span class="tag ${r.status}">${stL(r.status)}</span>${r.status==='Lost'&&r.lostReason?`<div class="sm mut">${esc(r.lostReason)}</div>`:''}</td><td class="n ${f.profit<0?'red':''}">${f.has?'$'+fmt(f.profit):'–'}</td><td class="n">${fmtHours(responseHours(r))}</td></tr>`}).join('')}</tbody></table></div>`}
};
