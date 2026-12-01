/* ===== Request editor ===== */
function blankRfq(){const S=App.S;return {id:uid(),ref:nextRef(),receivedAt:nowLocal(),source:S.lists.sources[0]||'',sales:'',pricer:App.user,customer:'',contact:'',cemail:'',cphone:'',
  mode:'AIR',dir:'EXP',incoterm:'',originCountry:'',originPort:'',originCity:'',destCountry:'',destPort:'',destCity:'',commodity:'',hs:'',dg:false,un:'',dgClass:'',stackable:true,ready:'',
  services:['Main freight'],pieces:[{qty:1,l:'',w:'',h:'',wt:''}],containers:[],grossWeight:'',cbm:'',chargeable:'',notes:'',agentsReq:[],rates:[],options:[],qcur:'USD',margin:S.defaultMargin,validTill:'',remarks:'',terms:'',status:'New'}}
const Ed={R:null,dirty:false,
  open(id){if(id==='new'||!id){Ed.R=blankRfq();Ed.isNew=true}else{const r=Store.get('rfqs',id);if(!r){$('#main').innerHTML=`<div class="empty">Not found</div>`;return}Ed.R=JSON.parse(JSON.stringify(r));Ed.isNew=false}
    Ed.R.pieces=Ed.R.pieces||[];Ed.R.containers=Ed.R.containers||[];Ed.R.rates=Ed.R.rates||[];Ed.R.options=Ed.R.options||[];Ed.R.agentsReq=Ed.R.agentsReq||[];Ed.R.services=Ed.R.services||[];Ed.render()},
  save(now){Ed.dirty=true;clearTimeout(Ed._t);const go=()=>{const R=Ed.R;if(Ed.isNew){Ed.isNew=false;history.replaceState(null,'','#rfq/'+R.id)}
      if(R.customer&&!Store.list('customers').some(c=>c.name.toLowerCase()===R.customer.toLowerCase()))Store.put('customers',{name:R.customer,contact:R.contact,email:R.cemail,phone:R.cphone,type:R.source,sales:R.sales},true);
      const saved=Store.put('rfqs',JSON.parse(JSON.stringify(R)),true);R.updatedAt=saved.updatedAt;R.createdBy=saved.createdBy;R.updatedBy=saved.updatedBy;Ed.dirty=false;const s=$('#edSaved');if(s)s.textContent='✓ '+tr('Saved')+' '+new Date().toLocaleTimeString().slice(0,5)};
    if(now)go();else Ed._t=setTimeout(go,500)},
  set(k,v){const R=Ed.R;R[k]=v;
    if(k==='mode'){if(R.mode==='FCL'&&!R.containers.length)R.containers=[{type:'40HC',qty:1}];if(!R.remarks||Object.values(App.S.remarks).includes(R.remarks))R.remarks='';Ed.save();Ed.render();return}
    Ed.save();Ed.refresh()},
  refresh(){const a=$('#edSum');if(a)a.innerHTML=Ed.summaryHtml();const b=$('#edCmp');if(b)b.innerHTML=Ed.cmpHtml();const c=$('#edQuoteT');if(c)Ed.quoteTotals();const h=$('#edHead');if(h)h.innerHTML=Ed.headHtml()},
  headHtml(){const R=Ed.R;return `<b>${esc(R.ref)}</b> <span class="tag ${R.status}">${stL(R.status)}</span> <span class="mut sm">${modeL(R.mode)} · ${dirL(R.dir)} · ${esc(shortPlace(R,'origin'))} → ${esc(shortPlace(R,'dest'))}</span>`},
  render(){const R=Ed.R,S=App.S;const isAir=R.mode==='AIR',isFCL=R.mode==='FCL';
    const sec=(n,id,title,body,extra='')=>`<div class="sec" id="sec_${id}"><div class="hd" onclick="if(event.target.closest('button,input,select'))return;this.parentNode.classList.toggle('closed')"><span class="n">${n}</span>${title}<span class="sp"></span>${extra}</div><div class="bd">${body}</div></div>`;
    const inp=(k,lab,type='text',cls='')=>`<label class="f ${cls}">${tr(lab)}<input type="${type}" data-k="${k}" value="${esc(R[k]??'')}"></label>`;
    const sel=(k,lab,arr,blank)=>`<label class="f">${tr(lab)}<select data-k="${k}">${opts(arr,R[k],blank)}</select></label>`;
    const detail=`
     <details ${Ed.isNew?'open':''} class="card tight" style="background:#f8fafc"><summary style="cursor:pointer;font-weight:600;color:var(--pri)">📋 ${tr('Paste email / WhatsApp to fill')}</summary>
       <textarea id="pasteRfq" rows="6" style="margin-top:8px" placeholder="Paste the request exactly as received…"></textarea>
       <div class="bar" style="margin-top:8px"><button class="btn n" onclick="Parse.fillRfq(false)">🔎 ${tr('Read text')}</button><button class="btn" onclick="Parse.fillRfq(true)">✨ ${tr('Read with AI')}</button><span class="mut sm">${localStorage.getItem('fp_aikey')?'':'AI needs a Claude API key in Settings → AI reading. "Read text" works offline.'}</span></div></details>
     <div class="fg">
      ${inp('receivedAt','Received','datetime-local')}${inp('ref','Reference')}
      ${sel('source','Source',S.lists.sources)}
      <label class="f">${tr('Salesperson')}${acHtml('list:salespeople','data-k="sales"',R.sales)}</label>
      <label class="f">${tr('Pricing person')}${acHtml('list:pricers','data-k="pricer"',R.pricer)}</label>
      <label class="f w2">${tr('Customer')}${acHtml('customer','data-k="customer"',R.customer)}</label>
      ${inp('contact','Contact')}${inp('cemail','Email','email')}${inp('cphone','Phone','tel')}
      ${sel('mode','Mode',MODES.map(m=>[m[0],tr(m[1])]))}${sel('dir','Direction',DIRS.map(m=>[m[0],tr(m[1])]))}
      <label class="f">${tr('Incoterm')}${acHtml('list:incoterms','data-k="incoterm"',R.incoterm)}</label>
     </div>
     <h3>📍 ${tr('Origin country')} → ${tr('Destination country')}</h3>
     <div class="fg">
      <label class="f">${tr('Origin country')}${acHtml('country','data-k="originCountry" data-cc="1"',countryName(R.originCountry)||R.originCountry)}</label>
      <label class="f">${isAir?'AOL – airport':'POL – '+tr('Origin port/airport')}${acHtml('place','data-k="originPort" data-side="origin" data-up="1"',R.originPort,isAir?'e.g. CAI':'e.g. EGALY')}<span class="sm" id="pl_originPort">${esc((findPlace(R.originPort)||{}).name||'')}</span></label>
      <label class="f w2">${tr('Origin city / pickup')} <span class="mut">(optional)</span>${acHtml('city','data-k="originCity"',R.originCity)}</label>
      <label class="f">${tr('Destination country')}${acHtml('country','data-k="destCountry" data-cc="1"',countryName(R.destCountry)||R.destCountry)}</label>
      <label class="f">${isAir?'AOD – airport':'POD – '+tr('Destination port/airport')}${acHtml('place','data-k="destPort" data-side="dest" data-up="1"',R.destPort,isAir?'e.g. BKK':'e.g. THLCH')}<span class="sm" id="pl_destPort">${esc((findPlace(R.destPort)||{}).name||'')}</span></label>
      <label class="f w2">${tr('Destination city / delivery')} <span class="mut">(optional)</span>${acHtml('city','data-k="destCity"',R.destCity)}</label>
     </div>
     <h3>📦 ${tr('Commodity')}</h3>
     <div class="fg">
      ${inp('commodity','Commodity','text','w2')}${inp('hs','HS code')}${inp('ready','Ready date','date')}
      <label class="f chk"><input type="checkbox" data-k="dg" ${R.dg?'checked':''}> ⚠️ ${tr('Dangerous goods')}</label>
      ${R.dg?inp('un','UN No.')+inp('dgClass','DG class'):''}
      <label class="f chk"><input type="checkbox" data-k="stackable" ${R.stackable!==false?'checked':''}> Stackable</label>
     </div>
     <h3>🧰 ${tr('Services required')}</h3>
     <div class="chips">${S.lists.services.map(s=>`<span class="chip ${R.services.includes(s)?'on':''}" onclick="Ed.toggleSvc(this,'${esc(s).replace(/'/g,"\\'")}')">${esc(s)}</span>`).join('')}</div>
     <h3>${isFCL?'🚢 '+tr('Containers'):'📐 '+tr('Pieces & dimensions')}</h3>
     ${isFCL?Ed.contHtml():''}
     ${Ed.piecesHtml(isFCL)}
     <div class="fg" style="margin-top:8px">
      <label class="f">${tr('Gross weight')} kg <span class="mut">(override)</span><input type="number" step="any" data-k="grossWeight" value="${esc(R.grossWeight)}"></label>
      <label class="f">${tr('Volume')} CBM <span class="mut">(override)</span><input type="number" step="any" data-k="cbm" value="${esc(R.cbm)}"></label>
      ${!isFCL?`<label class="f">${tr('Chargeable')} <span class="mut">(override)</span><input type="number" step="any" data-k="chargeable" value="${esc(R.chargeable)}"></label>`:''}
     </div>
     <div id="edSum" style="margin-top:10px">${Ed.summaryHtml()}</div>
     <label class="f" style="margin-top:10px">${tr('Notes')}<textarea data-k="notes">${esc(R.notes)}</textarea></label>
     <div class="sm mut" style="margin-top:6px">${tr('Created by')}: ${esc(R.createdBy||App.user)} · ${tr('Updated by')}: ${esc(R.updatedBy||'–')} ${R.updatedAt?'· '+esc(R.updatedAt.slice(0,16).replace('T',' ')):''}</div>`;
    const ags=Store.list('agents').sort((a,b)=>{const sc=x=>(x.country===R.originCountry||x.country===R.destCountry||(x.coverage||'').toLowerCase().includes((countryName(R.originCountry)||'~').toLowerCase())||(x.coverage||'').toLowerCase().includes((countryName(R.destCountry)||'~').toLowerCase()))?0:1;return sc(a)-sc(b)||a.name.localeCompare(b.name)});
    const agentsBody=`<p class="mut sm">Tap agents to select them (agents covering the origin/destination are listed first).</p>
      <div class="chips">${ags.map(a=>`<span class="chip ${R.agentsReq.includes(a.id)?'on':''}" onclick="Ed.toggleAgent('${a.id}')">${esc(a.name)}${a.country?' · '+esc(a.country):''}</span>`).join('')||'<span class="mut">No agents yet.</span>'} <span class="chip" onclick="Agents.edit(null,true)">+ ${tr('Add')}</span></div>
      <div class="bar" style="margin-top:10px"><button class="btn n" onclick="Ed.mailAgents()">✉ ${tr('Email agents')}</button><button class="btn" onclick="copyText(Ed.agentText())">📋 ${tr('WhatsApp text')}</button><button class="btn p" onclick="Ed.markSent()">✓ ${tr('Mark as sent to agents')}</button>${R.sentAt?`<span class="mut sm">${tr('Sent')}: ${esc(R.sentAt.slice(0,16).replace('T',' '))}</span>`:''}</div>`;
    const ratesBody=`<div class="bar"><button class="btn p" onclick="Rates.edit()">+ ${tr('Add rate')}</button><button class="btn n" onclick="Rates.edit(null,true)">📋 ${tr('Paste agent reply')}</button></div><div id="edRates">${Ed.ratesHtml()}</div>`;
    const cmpBody=`<div id="edCmp">${Ed.cmpHtml()}</div>`;
    $('#main').innerHTML=`<div class="bar"><button class="btn" onclick="history.length>1?history.back():location.hash='#rfqs'">←</button><div id="edHead">${Ed.headHtml()}</div><div class="sp"></div><span class="mut sm" id="edSaved"></span>
      <button class="btn" onclick="Ed.duplicate()">⧉ Duplicate</button><button class="btn d" onclick="Ed.del()">🗑 ${tr('Delete')}</button></div>
      ${R.imported?`<div class="info">Imported from Excel (${esc(R.batchName||'')}). You can still edit it.</div>`:''}
      ${sec(1,'det',tr('Request details'),detail)}
      ${sec(2,'ag',tr('Agents requested')+` <span class="tag">${R.agentsReq.length}</span>`,agentsBody)}
      ${sec(3,'rt',tr('Rates received')+` <span class="tag">${R.rates.length}</span>`,ratesBody)}
      ${sec(4,'cmp',tr('Comparison'),cmpBody)}
      ${sec(5,'q',tr('Quotation'),`<div id="edQuote">${Ed.quoteHtml()}</div>`)}
      ${sec(6,'out',tr('Outcome'),Ed.outcomeHtml())}`;
    if(!Ed.isNew&&R.rates.length)$('#sec_det').classList.add('closed');
  },
  piecesHtml(isFCL){const R=Ed.R;return `<div class="tw"><table class="t"><thead><tr><th>${tr('Qty')}</th><th>${tr('Length cm')}</th><th>${tr('Width cm')}</th><th>${tr('Height cm')}</th><th>${tr('Weight kg')} / pc</th><th>CBM</th><th></th></tr></thead><tbody>
    ${R.pieces.map((p,i)=>`<tr>${['qty','l','w','h','wt'].map(k=>`<td><input type="number" step="any" style="width:80px" data-pi="${i}" data-pk="${k}" value="${esc(p[k])}"></td>`).join('')}<td class="n">${fmt(num(p.qty)*num(p.l)*num(p.w)*num(p.h)/1e6,3)}</td><td><button class="btn sm d" onclick="Ed.R.pieces.splice(${i},1);Ed.save();Ed.render()">✕</button></td></tr>`).join('')}
    </tbody></table></div><button class="btn sm" onclick="Ed.R.pieces.push({qty:1,l:'',w:'',h:'',wt:''});Ed.render()">+ ${isFCL?'Add cargo line (optional)':'Add line'}</button>`},
  contHtml(){const R=Ed.R,S=App.S;return `<div class="tw"><table class="t"><thead><tr><th>${tr('Type')}</th><th>${tr('Qty')}</th><th>Weight / cont (kg)</th><th></th></tr></thead><tbody>
    ${R.containers.map((c,i)=>`<tr><td><select data-ci="${i}" data-ck="type">${opts(S.lists.containers,c.type)}</select></td><td><input type="number" style="width:80px" data-ci="${i}" data-ck="qty" value="${esc(c.qty)}"></td><td><input type="number" style="width:110px" data-ci="${i}" data-ck="wt" value="${esc(c.wt||'')}"></td><td><button class="btn sm d" onclick="Ed.R.containers.splice(${i},1);Ed.save();Ed.render()">✕</button></td></tr>`).join('')}
    </tbody></table></div><button class="btn sm" onclick="Ed.R.containers.push({type:'20GP',qty:1});Ed.save();Ed.render()">+ Add container type</button><div style="height:8px"></div>`},
  summaryHtml(){const R=Ed.R,sh=calcShipment(R);
    if(R.mode==='FCL')return `<div class="res"><div><div class="l">${tr('Containers')}</div><div class="v">${Object.entries(sh.cont).map(([t,q])=>q+'×'+t).join(', ')||'–'}</div></div><div><div class="l">TEU</div><div class="v">${sh.teu}</div></div><div><div class="l">${tr('Gross weight')}</div><div class="v">${fmt(sh.gw||R.containers.reduce((s,c)=>s+num(c.wt)*num(c.qty),0))} kg</div></div></div>`;
    return `<div class="res"><div><div class="l">Pieces</div><div class="v">${fmt(sh.pcs)}</div></div><div><div class="l">${tr('Gross weight')}</div><div class="v">${fmt(sh.gw,1)} kg</div></div><div><div class="l">${tr('Volume')}</div><div class="v">${fmt(sh.cbm,3)} cbm</div></div>
      ${R.mode==='AIR'?`<div><div class="l">${tr('Volumetric')} (÷${App.S.airDivisor})</div><div class="v">${fmt(sh.vol,1)} kg</div></div><div><div class="l">${tr('Chargeable')}</div><div class="v grn">${fmt(sh.ch,1)} kg</div></div><div><div class="l">${tr('Weight bracket')}</div><div class="v">${bracketOf(sh.ch)||'–'}</div></div>`:''}
      ${R.mode==='LCL'?`<div><div class="l">W/M</div><div class="v grn">${fmt(sh.wm,3)}</div></div>`:''}</div>`},
  toggleSvc(el,s){const a=Ed.R.services;const i=a.indexOf(s);if(i>=0)a.splice(i,1);else a.push(s);el.classList.toggle('on');Ed.save()},
  toggleAgent(id){const a=Ed.R.agentsReq;const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);Ed.save();Ed.render();$('#sec_ag').scrollIntoView({block:'nearest'})},
  shipText(){const R=Ed.R,sh=calcShipment(R);const L=[];
    L.push(`Mode: ${modeL(R.mode)} – ${dirL(R.dir)}${R.incoterm?' – '+R.incoterm:''}`);
    L.push(`From: ${placeLabel(R,'origin')||'-'}`);L.push(`To: ${placeLabel(R,'dest')||'-'}`);
    if(R.commodity)L.push(`Commodity: ${R.commodity}${R.hs?' (HS '+R.hs+')':''}`);
    L.push(`DG: ${R.dg?'YES'+(R.un?' UN'+R.un:'')+(R.dgClass?' class '+R.dgClass:''):'No'}${R.stackable===false?' – NON-stackable':''}`);
    if(R.mode==='FCL')L.push('Containers: '+(Object.entries(sh.cont).map(([t,q])=>q+' x '+t).join(', ')||'-'));
    else{R.pieces.filter(p=>num(p.qty)).forEach(p=>L.push(`  ${p.qty} pcs × ${p.l}×${p.w}×${p.h} cm${p.wt?' – '+p.wt+' kg/pc':''}`));L.push(`Total: ${fmt(sh.pcs)} pcs, ${fmt(sh.gw,1)} kg, ${fmt(sh.cbm,3)} cbm${R.mode==='AIR'?', chargeable '+fmt(sh.ch,1)+' kg':''}`)}
    if(R.ready)L.push('Cargo ready: '+R.ready);if(R.services.length)L.push('Services: '+R.services.join(', '));return L.join('\n')},
  agentText(){const R=Ed.R;return `Dear partner,\n\nKindly quote your best rates for the below shipment (our ref ${R.ref}):\n\n${Ed.shipText()}\n\nPlease advise carrier, routing (direct / transshipment), transit time, free time and validity.\n\nThanks & regards,\n${App.user}\n${App.S.company.name}`},
  fill(t){const R=Ed.R,S=App.S;return t.replace(/\{(\w+)\}/g,(m,k)=>({ref:R.ref,mode:modeL(R.mode),origin:shortPlace(R,'origin'),destination:shortPlace(R,'dest'),customer:R.contact||R.customer||'',company:S.company.name,validity:R.validTill||'',total:Ed.totalText()}[k]??m))},
  mailAgents(){const R=Ed.R;const em=R.agentsReq.map(id=>(Store.get('agents',id)||{}).email).filter(Boolean);if(!em.length){toast('Select agents that have an email address');return}
    location.href=`mailto:?bcc=${encodeURIComponent(em.join(','))}&subject=${encodeURIComponent(Ed.fill(App.S.agentMailSubject))}&body=${encodeURIComponent(Ed.agentText())}`;if(!R.sentAt)Ed.markSent()},
  markSent(){const R=Ed.R;R.sentAt=new Date().toISOString();if(R.status==='New')R.status='Sent';Ed.save(1);Ed.render();toast(tr('Saved'))},
  ratesHtml(){const R=Ed.R,sh=calcShipment(R);if(!R.rates.length)return `<div class="empty">No rates yet. Add each agent's offer (one per carrier/option).</div>`;
    return `<div class="tw"><table class="t"><thead><tr><th>${tr('Agent')}</th><th>${tr('Carrier')}</th><th>${tr('Routing')}</th><th>TT</th><th>FT</th><th>${tr('Valid until')}</th><th class="n">Total USD</th><th></th></tr></thead><tbody>
    ${R.rates.map(rt=>`<tr><td>${esc(agentName(rt.agentId))}</td><td>${esc(rt.carrier||'')}</td><td>${esc(rt.routing||'')}</td><td>${esc(rt.transit||'')}</td><td>${esc(rt.freeTime||'')}</td><td class="${rt.validity&&daysTo(rt.validity)<0?'red':''}">${esc(rt.validity||'')}</td><td class="n b">${fmt(rateTotalUSD(rt,sh),2)}</td>
      <td style="white-space:nowrap"><button class="btn sm" onclick="Rates.edit('${rt.id}')">✎</button> <button class="btn sm d" onclick="Rates.del('${rt.id}')">✕</button></td></tr>`).join('')}</tbody></table></div>`},
  cmpHtml(){const R=Ed.R,sh=calcShipment(R);if(!R.rates.length)return `<div class="empty">Comparison appears once rates are added.</div>`;
    const rows=R.rates.map(rt=>({rt,t:rateTotalUSD(rt,sh)})).sort((a,b)=>a.t-b.t);const best=rows[0].t;
    const unit=R.mode==='AIR'&&sh.ch?(x=>'$'+fmt(x/sh.ch,2)+'/kg'):R.mode==='FCL'&&sh.nCont?(x=>'$'+fmt(x/sh.nCont)+'/cont'):R.mode==='LCL'&&sh.wm?(x=>'$'+fmt(x/sh.wm,1)+'/wm'):()=>'';
    const byAgent={};rows.forEach(x=>{const a=agentName(x.rt.agentId);if(!byAgent[a]||x.t<byAgent[a])byAgent[a]=x.t});
    return `<div class="tw"><table class="t"><thead><tr><th>#</th><th>${tr('Agent')}</th><th>${tr('Carrier')}</th><th>${tr('Routing')}</th><th>TT</th><th>FT</th><th>${tr('Valid until')}</th><th class="n">Total USD</th><th class="n">Unit</th><th class="n">vs best</th><th></th></tr></thead><tbody>
    ${rows.map((x,i)=>{const inQ=R.options.some(o=>o.rateId===x.rt.id);return `<tr class="${i===0?'best':''}"><td>${i+1}</td><td>${esc(agentName(x.rt.agentId))}</td><td>${esc(x.rt.carrier||'')} ${i===0?`<span class="tag best">${tr('Cheapest')}</span>`:''}</td><td>${esc(x.rt.routing||'')}</td><td>${esc(x.rt.transit||'')}</td><td>${esc(x.rt.freeTime||'')}</td><td class="${x.rt.validity&&daysTo(x.rt.validity)<0?'red':''}">${esc(x.rt.validity||'')}</td><td class="n b">${fmt(x.t,2)}</td><td class="n">${unit(x.t)}</td><td class="n ${i?'red':'grn'}">${i?'+'+fmt(x.t-best,0)+' ('+pct(best?(x.t-best)/best*100:0)+')':'—'}</td>
      <td><button class="btn sm ${inQ?'':'p'}" ${inQ?'disabled':''} onclick="Quote.addFromRate('${x.rt.id}')">${inQ?'✓':'+ '+tr('Add to quote')}</button></td></tr>`}).join('')}</tbody></table></div>
    <div class="sm mut" style="margin-top:6px">Best per agent: ${Object.entries(byAgent).sort((a,b)=>a[1]-b[1]).map(([a,t])=>`${esc(a)} $${fmt(t)}`).join(' · ')}</div>`},
  quoteHtml(){return Quote.html()},
  quoteTotals(){Quote.totals()},
  totalText(){const R=Ed.R,sh=calcShipment(R);return R.options.map((o,i)=>{const t=optionTotals(o,sh,R.qcur);return (R.options.length>1?(o.label||'Option '+(i+1))+': ':'')+money(t.sell,R.qcur,2)}).join(' | ')},
  outcomeHtml(){const R=Ed.R,S=App.S;const f=fin(Object.assign({},R,{updatedAt:'x'+Math.random()}));
    return `<div class="bar"><span>${tr('Status')}: <span class="tag ${R.status}">${stL(R.status)}</span></span>${R.quotedAt?`<span class="mut sm">${tr('Avg response')}: ${fmtHours(responseHours(R))}</span>`:''}</div>
     <div class="fg"><label class="f">${tr('Status')}<select onchange="Ed.setStatus(this.value)">${opts(STATUSES.map(s=>[s[0],tr(s[1])]),R.status)}</select></label>
      ${R.options.length>1?`<label class="f">Won option<select data-k="wonOption">${opts(R.options.map((o,i)=>[o.id,(o.label||'Option '+(i+1))+' – '+(o.carrier||'')]),R.wonOption)}</select></label>`:''}
      ${R.status==='Lost'?`<label class="f">${tr('Lost reason')}<select data-k="lostReason">${opts(S.lists.lostReasons,R.lostReason,'—')}</select></label><label class="f">Competitor / price heard<input data-k="lostNote" value="${esc(R.lostNote||'')}"></label>`:''}
      <label class="f w2">Sales feedback<input data-k="feedback" value="${esc(R.feedback||'')}"></label></div>
     <div class="bar" style="margin-top:10px"><button class="btn p" onclick="Ed.setStatus('Won')">🏆 ${tr('Mark won')}</button><button class="btn d" onclick="Ed.setStatus('Lost')">✕ ${tr('Mark lost')}</button><button class="btn" onclick="Ed.setStatus('Cancelled')">${tr('Cancelled')}</button>${['Won','Lost','Cancelled'].includes(R.status)?`<button class="btn" onclick="Ed.setStatus(Ed.R.quotedAt?'Quoted':'New')">↺ ${tr('Reopen')}</button>`:''}</div>
     ${f.has?`<div class="res" style="margin-top:10px"><div><div class="l">${tr('Sell')}</div><div class="v">$${fmt(f.sell,2)}</div></div><div><div class="l">${tr('Cost')}</div><div class="v">$${fmt(f.cost,2)}</div></div><div><div class="l">${R.status==='Lost'?tr('Lost profit'):tr('Profit')}</div><div class="v ${f.profit<0?'red':'grn'}">$${fmt(f.profit,2)}</div></div></div>`:''}`},
  setStatus(s){const R=Ed.R;R.status=s;if(s==='Won'){R.wonAt=new Date().toISOString();if(!R.wonOption&&R.options[0])R.wonOption=R.options[0].id}if(s==='Quoted'&&!R.quotedAt)R.quotedAt=new Date().toISOString();Ed.save(1);Ed.render();$('#sec_out').scrollIntoView({block:'center'})},
  duplicate(){const c=JSON.parse(JSON.stringify(Ed.R));Object.assign(c,{id:uid(),ref:nextRef(),receivedAt:nowLocal(),status:'New',rates:[],options:[],sentAt:'',quotedAt:'',wonAt:'',wonOption:'',lostReason:'',imported:false,createdAt:'',createdBy:''});Store.put('rfqs',c);location.hash='#rfq/'+c.id},
  del(){if(!confirm('Delete '+Ed.R.ref+'?'))return;Store.remove('rfqs',Ed.R.id);toast(tr('Deleted'));location.hash='#rfqs'}
};
/* editor field binding */
document.addEventListener('change',e=>{const t=e.target;if(!Ed.R||!t.closest('#main'))return;
  if(t.dataset.k){let v=t.type==='checkbox'?t.checked:t.value;if(t.dataset.cc)v=countryCodeByName(v)||v;if(t.dataset.up)v=String(v).toUpperCase().trim();
    if(t.dataset.up){const p=findPlace(v);const s=$('#pl_'+t.dataset.k);if(s)s.textContent=p?p.name+', '+countryName(p.cc):'';if(p){const side=t.dataset.side;if(!Ed.R[side+'Country']){Ed.R[side+'Country']=p.cc;const ci=$(`[data-k="${side}Country"]`);if(ci)ci.value=countryName(p.cc)}}}
    if(t.dataset.k==='dg'){Ed.R.dg=v;Ed.save();Ed.render();return}
    if(t.closest('#edQuote')){Quote.set(t.dataset.k,v);return}
    Ed.set(t.dataset.k,v);return}
  if(t.dataset.pi!=null){Ed.R.pieces[+t.dataset.pi][t.dataset.pk]=t.value;Ed.save();Ed.refresh();const tr_=t.closest('tr');if(tr_){const p=Ed.R.pieces[+t.dataset.pi];tr_.children[5].textContent=fmt(num(p.qty)*num(p.l)*num(p.w)*num(p.h)/1e6,3)}return}
  if(t.dataset.ci!=null){Ed.R.containers[+t.dataset.ci][t.dataset.ck]=t.value;Ed.save();Ed.refresh();return}
  if(t.dataset.ol!=null){Quote.setLine(+t.dataset.oi,+t.dataset.ol,t.dataset.lk,t.value);return}
  if(t.dataset.oi!=null&&t.dataset.ok){Ed.R.options[+t.dataset.oi][t.dataset.ok]=t.value;Ed.save();return}
});
document.addEventListener('input',e=>{const t=e.target;if(!Ed.R||!t.closest('#main'))return;if(t.tagName==='TEXTAREA'&&t.dataset.k){Ed.R[t.dataset.k]=t.value;Ed.save()}
  if(t.dataset.pi!=null&&t.type==='number'){Ed.R.pieces[+t.dataset.pi][t.dataset.pk]=t.value;Ed.save();const a=$('#edSum');if(a)a.innerHTML=Ed.summaryHtml()}});

/* ===== Rates (agent offers) ===== */
const Rates={D:null,
  defaultLines(mode,cur){const R=Ed.R,sh=calcShipment(R);
    if(mode==='AIR')return [{desc:'Air freight',basis:'kg',price:'',min:'',cur},{desc:'FSC / SSC',basis:'kg',price:'',min:'',cur},{desc:'AWB fee',basis:'shipment',price:'',cur}];
    if(mode==='FCL'){const t=Object.keys(sh.cont);return (t.length?t:['40HC']).map(c=>({desc:'Ocean freight',basis:'cont',ctype:c,price:'',cur,ft:''})).concat([{desc:'THC origin',basis:'cont',ctype:'',price:'',cur}])}
    if(mode==='LCL')return [{desc:'Ocean freight',basis:'wm',price:'',min:'',cur},{desc:'Documentation / B/L fee',basis:'shipment',price:'',cur}];
    if(mode==='LAND')return [{desc:'Trucking',basis:'truck',qty:1,price:'',cur}];
    return [{desc:'Charges',basis:'shipment',price:'',cur}]},
  edit(id,paste){const R=Ed.R;const rt=id?JSON.parse(JSON.stringify(R.rates.find(x=>x.id===id))):{id:uid(),agentId:R.agentsReq[0]||'',carrier:'',routing:'Direct',transit:'',freeTime:'',validity:'',cur:'USD',receivedAt:new Date().toISOString(),notes:'',lines:Rates.defaultLines(R.mode,'USD')};
    Rates.D=rt;Rates.paste=paste;Rates.isNew=!id;Rates.draw()},
  draw(){const rt=Rates.D,S=App.S,R=Ed.R,sh=calcShipment(R);const ags=Store.list('agents').sort((a,b)=>a.name.localeCompare(b.name));const curs=Object.keys(S.currencies);
    Modal.open(mhead((Rates.isNew?tr('Add rate'):tr('Edit'))+' – '+esc(R.ref))+`
     ${Rates.isNew?`<details ${Rates.paste?'open':''} class="card tight" style="background:#f8fafc"><summary style="cursor:pointer;font-weight:600;color:var(--pri)">📋 ${tr('Paste agent reply')}</summary><textarea id="pasteRate" rows="6" style="margin-top:8px" placeholder="Paste the agent's email/WhatsApp reply with rates…"></textarea>
       <div class="bar" style="margin-top:6px"><button class="btn n" onclick="Parse.fillRate(false)">🔎 ${tr('Read text')}</button><button class="btn" onclick="Parse.fillRate(true)">✨ ${tr('Read with AI')}</button></div><div id="parseOut"></div></details>`:''}
     <div class="fg">
      <label class="f">${tr('Agent')}<select id="rAgent">${opts(ags.map(a=>[a.id,a.name]),rt.agentId,'— choose —')}</select></label>
      <label class="f">${tr('Carrier')}${acHtml('list:carriers','id="rCarrier"',rt.carrier)}</label>
      <label class="f">${tr('Routing')}<input id="rRouting" value="${esc(rt.routing)}" placeholder="Direct / via DXB"></label>
      <label class="f">${tr('Transit (days)')}<input id="rTransit" value="${esc(rt.transit)}"></label>
      <label class="f">${tr('Free time (days)')}<input id="rFree" value="${esc(rt.freeTime)}"></label>
      <label class="f">${tr('Valid until')}<input type="date" id="rValid" value="${esc(rt.validity)}"></label>
      <label class="f">${tr('Currency')}<select id="rCur" onchange="Rates.D.lines.forEach(l=>{if(!l._cur)l.cur=this.value});Rates.D.cur=this.value;Rates.sync();Rates.draw()">${opts(curs,rt.cur)}</select></label>
      <label class="f w2">${tr('Notes')}<input id="rNotes" value="${esc(rt.notes)}"></label>
     </div>
     <h3>${tr('Charges')}</h3>
     <div class="tw"><table class="t lines"><thead><tr><th>${tr('Description')}</th><th>${tr('Basis')}</th><th>Cont / qty</th><th>${tr('Unit price')}</th><th>${tr('Min')}</th><th>${tr('Currency')}</th>${R.mode==='FCL'?'<th>FT days</th>':''}<th class="n">${tr('Amount')}</th><th></th></tr></thead><tbody>
     ${rt.lines.map((l,i)=>`<tr><td><input list="dlCharges" value="${esc(l.desc)}" data-rl="${i}" data-rk="desc" style="min-width:150px"></td>
       <td><select data-rl="${i}" data-rk="basis">${opts(BASES,l.basis)}</select></td>
       <td>${l.basis==='cont'?`<select data-rl="${i}" data-rk="ctype">${opts(S.lists.containers,l.ctype,'all')}</select>`:l.basis==='truck'||l.basis==='shipment'?`<input type="number" style="width:60px" data-rl="${i}" data-rk="qty" value="${esc(l.qty||1)}">`:`<span class="mut">${fmt(lineQty(l,sh),2)}</span>`}</td>
       <td><input type="number" step="any" style="width:90px" data-rl="${i}" data-rk="price" value="${esc(l.price)}"></td><td><input type="number" step="any" style="width:80px" data-rl="${i}" data-rk="min" value="${esc(l.min||'')}"></td>
       <td><select data-rl="${i}" data-rk="cur">${opts(curs,l.cur||rt.cur)}</select></td>${R.mode==='FCL'?`<td><input style="width:60px" data-rl="${i}" data-rk="ft" value="${esc(l.ft||'')}"></td>`:''}
       <td class="n">${fmt(lineAmount(l,sh),2)}</td><td><button class="btn sm d" onclick="Rates.sync();Rates.D.lines.splice(${i},1);Rates.draw()">✕</button></td></tr>`).join('')}
     </tbody></table></div><datalist id="dlCharges">${S.lists.chargeNames.map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
     <div class="bar" style="margin-top:6px"><button class="btn sm" onclick="Rates.sync();Rates.D.lines.push({desc:'',basis:'shipment',price:'',cur:Rates.D.cur});Rates.draw()">+ line</button><div class="sp"></div><b>Total: USD ${fmt(rateTotalUSD(rt,sh),2)}</b></div>
     <div class="bar" style="margin-top:12px"><div class="sp"></div><button class="btn" onclick="Modal.close()">${tr('Cancel')}</button><button class="btn p" onclick="Rates.saveD()">${tr('Save')}</button></div>`,true);
    $$('#mbox [data-rl]').forEach(el=>el.addEventListener('change',()=>{Rates.sync();if(el.dataset.rk==='cur')Rates.D.lines[+el.dataset.rl]._cur=1;Rates.draw()}))},
  sync(){const rt=Rates.D;if(!$('#rAgent'))return;rt.agentId=$('#rAgent').value;rt.carrier=$('#rCarrier').value;rt.routing=$('#rRouting').value;rt.transit=$('#rTransit').value;rt.freeTime=$('#rFree').value;rt.validity=$('#rValid').value;rt.cur=$('#rCur').value;rt.notes=$('#rNotes').value;
    $$('#mbox [data-rl]').forEach(el=>{rt.lines[+el.dataset.rl][el.dataset.rk]=el.value})},
  saveD(){Rates.sync();const R=Ed.R,rt=Rates.D;if(!rt.agentId){toast('Choose the agent');return}rt.lines=rt.lines.filter(l=>l.desc||num(l.price));
    const i=R.rates.findIndex(x=>x.id===rt.id);if(i>=0)R.rates[i]=rt;else R.rates.push(rt);if(!R.agentsReq.includes(rt.agentId))R.agentsReq.push(rt.agentId);
    if(['New','Sent'].includes(R.status))R.status='Rates';Ed.save(1);Modal.close();Ed.render();$('#sec_rt').scrollIntoView({block:'start'})},
  addMany(list){const R=Ed.R;list.forEach(rt=>{R.rates.push(rt);if(rt.agentId&&!R.agentsReq.includes(rt.agentId))R.agentsReq.push(rt.agentId)});if(['New','Sent'].includes(R.status))R.status='Rates';Ed.save(1);Modal.close();Ed.render();toast(list.length+' rate(s) added')},
  del(id){if(!confirm('Delete this rate?'))return;const R=Ed.R;R.rates=R.rates.filter(x=>x.id!==id);Ed.save(1);Ed.render()}
};

/* ===== Quotation builder ===== */
const Quote={
  addFromRate(rid){const R=Ed.R,rt=R.rates.find(x=>x.id===rid);const m=num(R.margin);
    const o={id:uid(),rateId:rid,label:'Option '+(R.options.length+1),carrier:rt.carrier,routing:rt.routing,transit:rt.transit,freeTime:rt.freeTime,
      lines:rt.lines.map(l=>{const cc=l.cur||rt.cur;return {desc:l.desc,basis:l.basis,ctype:l.ctype||'',qty:l.qty||'',ft:l.ft||'',cost:num(l.price),cmin:num(l.min),ccur:cc,sell:r2(conv(num(l.price),cc,R.qcur)*(1+m/100)),smin:num(l.min)?r2(conv(num(l.min),cc,R.qcur)*(1+m/100)):0}})};
    R.options.push(o);if(!R.validTill)R.validTill=rt.validity||new Date(Date.now()+App.S.defaultValidity*864e5).toISOString().slice(0,10);
    Ed.save(1);Ed.render();$('#sec_q').scrollIntoView({block:'start'})},
  set(k,v){const R=Ed.R;R[k]=v;if(k==='qcur'){/* convert sell prices */}Ed.save();Quote.totals()},
  setLine(oi,li,k,v){const l=Ed.R.options[oi].lines[li];l[k]=['cost','sell','cmin','smin'].includes(k)?num(v):v;Ed.save();if(['basis','ctype'].includes(k)){$('#edQuote').innerHTML=Quote.html();return}Quote.totals()},
  applyMargin(){const R=Ed.R,m=num(R.margin);R.options.forEach(o=>o.lines.forEach(l=>{l.sell=r2(conv(l.cost,l.ccur,R.qcur)*(1+m/100));l.smin=l.cmin?r2(conv(l.cmin,l.ccur,R.qcur)*(1+m/100)):0}));Ed.save(1);$('#edQuote').innerHTML=Quote.html()},
  changeCur(c){const R=Ed.R,old=R.qcur;R.options.forEach(o=>o.lines.forEach(l=>{l.sell=r2(conv(l.sell,old,c));l.smin=r2(conv(l.smin,old,c))}));R.qcur=c;Ed.save(1);$('#edQuote').innerHTML=Quote.html()},
  html(){const R=Ed.R,S=App.S,sh=calcShipment(R);const curs=Object.keys(S.currencies);
    if(!R.remarks)R.remarks=S.remarks[R.mode]||'';if(!R.terms)R.terms=S.terms;
    const head=`<div class="fg"><label class="f">${tr('Quote currency')}<select onchange="Quote.changeCur(this.value)">${opts(curs,R.qcur)}</select></label>
      <label class="f">${tr('Margin %')}<input type="number" step="any" data-k="margin" value="${esc(R.margin)}"></label>
      <label class="f">&nbsp;<button class="btn n" onclick="Quote.applyMargin()">↻ ${tr('Apply margin')}</button></label>
      <label class="f">${tr('Valid until')}<input type="date" data-k="validTill" value="${esc(R.validTill||'')}"></label>
      <label class="f">&nbsp;<button class="btn" onclick="Quote.addBlank()">+ Manual option</button></label></div>`;
    if(!R.options.length)return head+`<div class="empty">Pick rates from the comparison (“${tr('Add to quote')}”) or add a manual option.</div>`;
    const body=R.options.map((o,oi)=>`<div class="card tight" style="margin-top:10px;border-inline-start:4px solid var(--acc)">
      <div class="fg"><label class="f">${tr('Option')}<input data-oi="${oi}" data-ok="label" value="${esc(o.label)}"></label><label class="f">${tr('Carrier')}<input data-oi="${oi}" data-ok="carrier" value="${esc(o.carrier||'')}"></label><label class="f">${tr('Routing')}<input data-oi="${oi}" data-ok="routing" value="${esc(o.routing||'')}"></label><label class="f">${tr('Transit (days)')}<input data-oi="${oi}" data-ok="transit" value="${esc(o.transit||'')}"></label><label class="f">${tr('Free time (days)')}<input data-oi="${oi}" data-ok="freeTime" value="${esc(o.freeTime||'')}"></label>
      <label class="f">&nbsp;<button class="btn d sm" onclick="if(confirm('Remove option?')){Ed.R.options.splice(${oi},1);Ed.save(1);Ed.render()}">✕ Remove</button></label></div>
      <div class="tw" style="margin-top:8px"><table class="t lines"><thead><tr><th>${tr('Description')}</th><th>${tr('Basis')}</th><th>Cont / qty</th><th class="n">Qty</th><th>${tr('Cost / unit')}</th><th>Cost cur</th><th>${tr('Sell')} / unit (${R.qcur})</th><th>Sell min</th>${R.mode==='FCL'?'<th>FT</th>':''}<th class="n">Cost ${R.qcur}</th><th class="n">${tr('Sell')} ${R.qcur}</th><th></th></tr></thead><tbody>
      ${o.lines.map((l,li)=>{const q=lineQty(l,sh);const ca=conv(Math.max(q*num(l.cost),num(l.cmin)),l.ccur,R.qcur),sa=Math.max(q*num(l.sell),num(l.smin));const a=`data-oi="${oi}" data-ol="${li}"`;
        return `<tr><td><input list="dlCharges2" ${a} data-lk="desc" value="${esc(l.desc)}" style="min-width:140px"></td><td><select ${a} data-lk="basis">${opts(BASES,l.basis)}</select></td>
        <td>${l.basis==='cont'?`<select ${a} data-lk="ctype">${opts(S.lists.containers,l.ctype,'all')}</select>`:(l.basis==='truck'||l.basis==='shipment')?`<input type="number" style="width:55px" ${a} data-lk="qty" value="${esc(l.qty||1)}">`:''}</td>
        <td class="n">${fmt(q,2)}</td><td><input type="number" step="any" style="width:85px" ${a} data-lk="cost" value="${esc(l.cost)}"></td><td><select ${a} data-lk="ccur">${opts(curs,l.ccur)}</select></td>
        <td><input type="number" step="any" style="width:90px" ${a} data-lk="sell" value="${esc(l.sell)}"></td><td><input type="number" step="any" style="width:75px" ${a} data-lk="smin" value="${esc(l.smin||'')}"></td>${R.mode==='FCL'?`<td><input style="width:50px" ${a} data-lk="ft" value="${esc(l.ft||'')}"></td>`:''}
        <td class="n">${fmt(ca,2)}</td><td class="n b ${sa<ca?'red':''}">${fmt(sa,2)}</td><td><button class="btn sm d" onclick="Ed.R.options[${oi}].lines.splice(${li},1);Ed.save(1);$('#edQuote').innerHTML=Quote.html()">✕</button></td></tr>`}).join('')}
      </tbody></table></div><button class="btn sm" onclick="Ed.R.options[${oi}].lines.push({desc:'',basis:'shipment',qty:1,cost:0,ccur:'${R.qcur}',sell:0});Ed.save(1);$('#edQuote').innerHTML=Quote.html()">+ line (e.g. customs, trucking)</button>
      <div class="qt" data-qt="${oi}"></div></div>`).join('');
    const after=`<datalist id="dlCharges2">${S.lists.chargeNames.map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
      <div class="grid g2" style="margin-top:10px"><label class="f">${tr('Remarks (one per line)')}<textarea data-k="remarks" rows="5">${esc(R.remarks)}</textarea></label><label class="f">${tr('Terms')}<textarea data-k="terms" rows="5">${esc(R.terms)}</textarea></label></div>
      <div id="edQuoteT"></div>
      <div class="bar" style="margin-top:12px"><button class="btn n" onclick="Pdf.quote()">⬇ ${tr('Download quotation PDF')}</button><button class="btn" onclick="Quote.wa()">🟢 ${tr('Send on WhatsApp')}</button><button class="btn" onclick="Quote.mail()">✉ ${tr('Send by email')}</button><button class="btn" onclick="copyText(Quote.text())">📋 ${tr('Copy quotation text')}</button><div class="sp"></div><button class="btn p" onclick="Quote.markSent()">✓ ${tr('Mark quote as sent')}</button></div>
      ${R.quotedAt?`<div class="sm mut">Quotation sent ${esc(R.quotedAt.slice(0,16).replace('T',' '))} · response time ${fmtHours(responseHours(R))}</div>`:''}`;
    setTimeout(Quote.totals,0);return head+body+after},
  totals(){const R=Ed.R;if(!R)return;const sh=calcShipment(R);R.options.forEach((o,oi)=>{const el=$(`[data-qt="${oi}"]`);if(!el)return;const t=optionTotals(o,sh,R.qcur);
    el.innerHTML=`<div class="res" style="margin-top:8px"><div><div class="l">${tr('Cost')}</div><div class="v">${money(t.cost,R.qcur,2)}</div></div><div><div class="l">${tr('Sell')}</div><div class="v">${money(t.sell,R.qcur,2)}</div></div><div><div class="l">${tr('Profit')}</div><div class="v ${t.profit<0?'red':'grn'}">${money(t.profit,R.qcur,2)}</div></div><div><div class="l">${tr('Margin')}</div><div class="v">${pct(t.sell?t.profit/t.sell*100:NaN)}</div></div>${R.mode==='AIR'&&sh.ch?`<div><div class="l">Sell / kg</div><div class="v">${fmt(t.sell/sh.ch,2)}</div></div>`:''}</div>${t.sell<t.cost?`<div class="warn">⚠ ${tr('Sell below cost!')}</div>`:''}`});
    $$('#edQuote td.n.b').forEach(()=>{})},
  addBlank(){const R=Ed.R;R.options.push({id:uid(),rateId:'',label:'Option '+(R.options.length+1),carrier:'',routing:'',transit:'',freeTime:'',lines:[{desc:R.mode==='AIR'?'Air freight':R.mode==='LAND'?'Trucking':'Ocean freight',basis:R.mode==='AIR'?'kg':R.mode==='FCL'?'cont':R.mode==='LCL'?'wm':'shipment',ctype:'',qty:1,cost:0,ccur:R.qcur,sell:0}]});Ed.save(1);$('#edQuote').innerHTML=Quote.html()},
  text(){const R=Ed.R,S=App.S,sh=calcShipment(R);const L=[`QUOTATION ${R.ref} – ${S.company.name}`,`Customer: ${R.customer||''}${R.contact?' / '+R.contact:''}`,'',Ed.shipText(),''];
    R.options.forEach((o,i)=>{const t=optionTotals(o,sh,R.qcur);L.push(`${R.options.length>1?(o.label||'Option '+(i+1))+' – ':''}${S.showCarrierOnQuote&&o.carrier?o.carrier+' – ':''}${o.routing||''}${o.transit?' – TT '+o.transit+' days':''}${o.freeTime?' – FT '+o.freeTime+' days':''}`);
      o.lines.forEach(l=>{const q=lineQty(l,sh);const sa=Math.max(q*num(l.sell),num(l.smin));L.push(`  • ${l.desc}: ${R.qcur} ${fmt(l.sell,2)} ${basisShort(l)}${l.ft?' (FT '+l.ft+' d)':''} = ${R.qcur} ${fmt(sa,2)}`)});L.push(`  TOTAL: ${money(t.sell,R.qcur,2)}`,'')});
    if(R.validTill)L.push('Valid until: '+R.validTill);if(R.remarks)L.push('','Remarks:',...R.remarks.split('\n').filter(Boolean).map(x=>'- '+x));L.push('',App.user,S.company.name,[S.company.phone,S.company.email,S.company.website].filter(Boolean).join(' · '));return L.join('\n')},
  wa(){const R=Ed.R;const ph=(R.cphone||'').replace(/[^\d]/g,'');window.open('https://wa.me/'+ph+'?text='+encodeURIComponent(Ed.fill(App.S.waTemplate)+'\n\n'+Quote.text()),'_blank')},
  mail(){const R=Ed.R;location.href=`mailto:${encodeURIComponent(R.cemail||'')}?subject=${encodeURIComponent(Ed.fill(App.S.mailSubject))}&body=${encodeURIComponent(Quote.text())}`},
  markSent(){const R=Ed.R;if(!R.options.length){toast('Add at least one option first');return}R.quotedAt=R.quotedAt||new Date().toISOString();if(!['Won','Lost','Cancelled'].includes(R.status))R.status='Quoted';Ed.save(1);Ed.render();toast(tr('Saved'))}
};
function basisShort(l){return {kg:'/kg',cbm:'/cbm',wm:'/wm',shipment:'/shpt',piece:'/pc',cont:'/'+(l.ctype||'cont'),truck:'/truck'}[l.basis]||''}
