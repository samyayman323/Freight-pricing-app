/* ===== Text readers: rule-based (offline) + optional Claude AI ===== */
const Parse={
  async ai(prompt,text){const key=localStorage.getItem('fp_aikey');if(!key){toast('Add your Claude API key in Settings → AI reading');throw new Error('nokey')}
    toast('✨ Reading…',6000);
    const res=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2026-10-21','anthropic-beta':'server-side-fallback-2026-07-01','anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model:App.S.aiModel||'claude-opus-5-5',max_tokens:8000,fallbacks:'default',output_config:{effort:'low'},system:'You extract freight-forwarding data. Reply with ONE JSON object only, no prose, no code fences.',messages:[{role:'user',content:prompt+'\n\n<<<TEXT\n'+text+'\nTEXT>>>'}]})});
    const j=await res.json();if(!res.ok)throw new Error((j.error&&j.error.message)||res.status);
    if(j.stop_reason==='refusal')throw new Error('The model declined this text');
    const t=(j.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('');const m=t.match(/\{[\s\S]*\}/);if(!m)throw new Error('No JSON returned');return JSON.parse(m[0])},
  /* ---- RFQ ---- */
  rules(text){const o={};const T=text.replace(/\r/g,'');const U=T.toUpperCase();
    if(/\bFCL\b|\b\d+\s*[X×*]?\s*(20|40|45)\s*['’]?\s*(GP|DV|DC|HC|HQ|RF|RH|FR|OT|TK|STD|FT)\b/i.test(T))o.mode='FCL';else if(/\bLCL\b|consol/i.test(T))o.mode='LCL';else if(/\bair\b|airfreight|air freight|\bAWB\b|\bAOL\b|\bAOD\b|airport/i.test(T))o.mode='AIR';else if(/\bsea\b|ocean|\bPOL\b|\bPOD\b/i.test(T))o.mode=/cbm/i.test(T)?'LCL':'FCL';else if(/truck|inland|land freight|FTL|LTL/i.test(T))o.mode='LAND';
    if(/\bimport\b/i.test(T))o.dir='IMP';else if(/\bexport\b/i.test(T))o.dir='EXP';
    const inc=App.S.lists.incoterms.find(x=>new RegExp('\\b'+x+'\\b').test(U));if(inc)o.incoterm=inc;
    let m;
    if(m=T.match(/HS\s*(?:code)?\s*[:#\-]?\s*([\d][\d.\s]{3,13})/i))o.hs=m[1].replace(/\s/g,'');
    if(m=T.match(/(?:commodity|cargo|goods|description)\s*[:\-]\s*([^\n]+)/i))o.commodity=m[1].split(/[,;]\s*(?:HS|non[\s-]?DG|DG\b|UN\b)/i)[0].trim().slice(0,120);
    if(m=T.match(/(?:customer|client|consignee|shipper)\s*(?:name)?\s*[:\-]\s*([^\n]+)/i))o.customer=m[1].trim().slice(0,80);
    else if(m=T.match(/(?:for|our)\s+(?:our\s+)?(?:client|customer)\s+([A-Z][\w&.'\- ]{1,50}?)(?=[.,;\n]|\s+(?:from|to|ex|via)\b|$)/))o.customer=m[1].trim();
    if(/non[\s-]?(dg|haz|dangerous)/i.test(T))o.dg=false;else if(/\bDG\b|dangerous|hazard|\bIMO\b|\bUN\s?\d{4}/i.test(T)){o.dg=true;if(m=T.match(/UN\s?(\d{4})/i))o.un=m[1];if(m=T.match(/class\s*(\d(?:\.\d)?)/i))o.dgClass=m[1]}
    if(m=T.match(/ready[^\n\d]{0,25}(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3,}\s*\d{0,4})/i)){const d=parseDateAny(m[1]);if(d)o.ready=d}
    // dimensions
    const pcs=[];const re=/(?:(\d+)\s*(?:x\s*)?(?:pcs?|pieces?|pallets?|plts?|boxes|box|cartons?|ctns?|pkgs?|packages?|crates?|skids?)\s*(?:of|@|:|-|,)?\s*)?(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)\s*(cm|mm|m|in)?(?:[^\n\d]{0,12}(\d+)\s*(?:pcs?|pieces?|pallets?|plts?|boxes|cartons?|ctns?|pkgs?))?/gi;
    while(m=re.exec(T)){let [,q1,a,b,c,u,q2]=m;let f=u&&u.toLowerCase()==='mm'?0.1:u&&u.toLowerCase()==='m'?100:u&&u.toLowerCase()==='in'?2.54:1;
      if(!u&&+a<10&&+b<10&&+c<10)f=100;const line=T.slice(T.lastIndexOf('\n',m.index)+1,T.indexOf('\n',m.index)>0?T.indexOf('\n',m.index):T.length);
      let q=q1||q2;if(!q){const mm=line.match(/(\d+)\s*(?:pcs?|pieces?|pallets?|plts?|boxes|cartons?|ctns?|pkgs?|packages?|crates?)/i)||line.match(/^\s*(\d+)\s*[x×*]\s*\(/)||line.match(/\((\d+)\)/);q=mm?mm[1]:1}
      let wt='';const wm=line.match(/(\d+(?:[.,]\d+)?)\s*(?:kgs?|kilos?)\s*(?:each|\/\s*pc|per\s*(?:pc|piece|pallet|box))/i);if(wm)wt=num(wm[1]);
      pcs.push({qty:+q,l:r2(a*f),w:r2(b*f),h:r2(c*f),wt})}
    if(pcs.length)o.pieces=pcs;
    if(m=T.match(/(?:G\.?\s?W\.?|gross\s*weight|total\s*weight|weight|wt)\s*[:\-]?\s*(?:approx\.?\s*)?(\d[\d,]*(?:\.\d+)?)\s*(kgs?|kilos?|tons?|mt|t)\b/i)){let w=num(m[1]);if(/ton|mt|^t$/i.test(m[2]))w*=1000;o.grossWeight=w}
    else if(m=T.match(/(\d[\d,]*(?:\.\d+)?)\s*(kgs?|kilos?)\b(?!\s*(?:each|\/|per))/i))o.grossWeight=num(m[1]);
    if(m=T.match(/(\d+(?:[.,]\d+)?)\s*(?:cbm|m3|m³|cubic)/i))o.cbm=num(m[1].replace(',','.'));
    if(m=T.match(/(?:chargeable|ch\.?\s*w(?:ei)?g?h?t?)\s*[:\-]?\s*(\d[\d,]*(?:\.\d+)?)/i))o.chargeable=num(m[1]);
    // containers
    const cs={};const cre=/(\d+)\s*[x×*]?\s*(?:units?\s*)?(20|40|45)\s*(?:'|’|ft|feet|foot)?\s*(GP|DV|DC|HC|HQ|RF|RH|FR|OT|TK|STD|NOR)?\b/gi;
    while(m=cre.exec(T)){if(+m[1]>200)continue;let t=(m[3]||'GP').toUpperCase();t={DV:'GP',DC:'GP',STD:'GP',HQ:'HC',RH:'HR',NOR:'RF'}[t]||t;if(m[2]==='45')t='HC';const k=m[2]+t;cs[k]=(cs[k]||0)+(+m[1])}
    if(Object.keys(cs).length)o.containers=Object.entries(cs).map(([type,qty])=>({type,qty}));
    // ports/airports
    const lab=(rx)=>{const mm=T.match(rx);return mm?mm[1].trim():''};
    const pol=lab(/(?:POL|AOL|A\.O\.L|origin|from|port of loading|airport of (?:departure|loading)|loading port)\s*[:\-]\s*([^\n,;]+)/i);
    const pod=lab(/(?:POD|AOD|A\.O\.D|destination|to|port of discharge|airport of (?:destination|arrival)|discharge port)\s*[:\-]\s*([^\n,;]+)/i);
    const fromTo=T.match(/\bfrom\s+([A-Za-z .'\-]{3,40}?)\s+(?:to|→|->)\s+([A-Za-z .'\-]{3,40}?)(?:[\n,.;]|\s+(?:by|via|air|sea|port|airport)\b|$)/i);
    const resolve=(s)=>{if(!s)return null;s=s.trim();const kind=o.mode==='AIR'?'A':(o.mode==='FCL'||o.mode==='LCL')?'S':'';const code=s.toUpperCase().match(/\b([A-Z]{5}|[A-Z]{3})\b/);
      if(code){const p=findPlace(code[1]);if(p)return {port:p.code,cc:p.cc}}
      const sl=s.toLowerCase();const P=allPlaces(kind).concat(kind?allPlaces(''):[]);const p=P.find(x=>x.name.toLowerCase()===sl)||P.find(x=>x.name.toLowerCase().startsWith(sl))||P.find(x=>sl.includes(x.name.toLowerCase().replace(/\s*\(.*\)/,'')));
      const cc=countryCodeByName(s.split(/[,\-]/).pop())||countryCodeByName(s);
      if(p)return {port:p.code,cc:p.cc,city:s};if(cc)return {cc,city:''};return {city:s}};
    let A=resolve(pol)||(fromTo&&resolve(fromTo[1])),B=resolve(pod)||(fromTo&&resolve(fromTo[2]));
    if(!A||!B){const codes=[...U.matchAll(/\b([A-Z]{5}|[A-Z]{3})\b/g)].map(x=>x[1]).filter(c=>findPlace(c)&&!App.S.lists.incoterms.includes(c)&&!['CBM','AWB','POL','POD','AOL','AOD','ETD','ETA','PCS','DGR','USD','EUR','THC','BAF','FSC','SSC','LCL','FCL','KGS'].includes(c));const uq=[...new Set(codes)];
      if(!A&&uq[0]){const p=findPlace(uq[0]);A={port:p.code,cc:p.cc}}if(!B&&uq[1]){const p=findPlace(uq[1]);B={port:p.code,cc:p.cc}}}
    if(A){if(A.port)o.originPort=A.port;if(A.cc)o.originCountry=A.cc;if(A.city&&!A.port)o.originCity=A.city}
    if(B){if(B.port)o.destPort=B.port;if(B.cc)o.destCountry=B.cc;if(B.city&&!B.port)o.destCity=B.city}
    if(!o.dir&&o.originCountry&&o.destCountry){const home=countryCodeByName((App.S.company.address||'').split(',').pop())||'EG';o.dir=o.originCountry===home?'EXP':o.destCountry===home?'IMP':'CROSS'}
    const sv=[];if(/pick\s?up|door|collection/i.test(T))sv.push('Origin pickup / trucking');if(/export\s+(customs|clearance)/i.test(T))sv.push('Export customs clearance');if(/import\s+(customs|clearance)|customs clearance|clearance/i.test(T))sv.push('Import customs clearance');if(/deliver|door|DAP|DDP/i.test(T))sv.push('Delivery / trucking');if(/insurance/i.test(T))sv.push('Cargo insurance');
    if(sv.length)o.services=['Main freight'].concat(sv.filter(x=>App.S.lists.services.includes(x)));
    if(m=T.match(/[\w.+-]+@[\w-]+\.[\w.]+/))o.cemail=m[0];if(m=T.match(/(?:\+|00)\d[\d\s\-]{8,16}\d/))o.cphone=m[0].replace(/[\s\-]/g,'');
    if(/non[\s-]?stack/i.test(T))o.stackable=false;
    return o},
  async fillRfq(useAI){const text=($('#pasteRfq')||{}).value||'';if(!text.trim()){toast('Paste the request first');return}
    let o;try{if(useAI){o=await Parse.ai(`Extract the shipment request. JSON keys (omit unknown): customer, contact, cemail, cphone, mode ("AIR"|"FCL"|"LCL"|"LAND"|"OTHER"), dir ("IMP"|"EXP"|"CROSS"; home country is ${countryName(countryCodeByName((App.S.company.address||'').split(',').pop()))||'Egypt'}), incoterm, originCountry (ISO-2), originPort (IATA airport or UN/LOCODE port), originCity, destCountry (ISO-2), destPort, destCity, commodity, hs, dg (bool), un, dgClass, stackable (bool), ready (YYYY-MM-DD), grossWeight (kg total), cbm (total), chargeable, pieces ([{qty,l,w,h,wt}] cm and kg per piece), containers ([{type like "20GP","40HC","40FR",qty}]), services (array chosen from ${JSON.stringify(App.S.lists.services)}), notes (anything else important).`,text)}else o=Parse.rules(text)}catch(e){if(e.message!=='nokey')toast('AI: '+e.message,4000);return}
    const R=Ed.R;let n=0;Object.entries(o).forEach(([k,v])=>{if(v==null||v===''||(Array.isArray(v)&&!v.length))return;if(k in R||['un','dgClass','cemail','cphone','stackable'].includes(k)){R[k]=v;n++}});
    if(o.pieces&&o.pieces.length&&(o.grossWeight)&&!o.pieces.some(p=>num(p.wt)))R.pieces=o.pieces; // keep total GW override
    if(o.pieces&&o.pieces.some(p=>num(p.wt))&&!useAI)R.grossWeight='';
    if(!R.notes)R.notes=text.slice(0,1500);if(R.mode==='FCL'&&!R.containers.length)R.containers=[{type:'40HC',qty:1}];
    Ed.save(1);Ed.render();toast(`✓ ${n} fields filled – please review`)},
  /* ---- agent rates ---- */
  rateRules(text){const T=text.replace(/\r/g,'');const S=App.S;const R=Ed.R;const out=[];let cur=(T.match(/\b(USD|EUR|EGP|SAR|AED|GBP|CNY)\b|[$€]/i)||['USD'])[0].toUpperCase().replace('$','USD').replace('€','EUR');
    const gTT=(T.match(/(?:T\/?T|transit(?:\s*time)?)\s*[:\-]?\s*(\d+(?:\s*[-–]\s*\d+)?)\s*(?:days?|d)?/i)||[])[1]||'';
    const gFT=(T.match(/(?:F\/?T|free\s*(?:time|days?))\s*[:\-]?\s*(\d+)/i)||[])[1]||'';
    const vm=T.match(/(?:valid(?:ity)?|validity)\s*(?:till|until|to|:|up to)?\s*[:\-]?\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3,}\s*\d{0,4}|end of [A-Za-z]+)/i);
    let gV=vm?parseDateAny(vm[1]):'';if(!gV&&vm&&/end of/i.test(vm[1])){const mi='janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(vm[1].slice(7,10).toLowerCase())/3;if(mi>=0){const y=new Date().getFullYear();gV=new Date(Date.UTC(y,mi+1,0)).toISOString().slice(0,10)}}
    const carriers=S.lists.carriers.map(c=>{const code=c.split(/\s*[–-]\s*/)[0].trim();return {c,code,name:(c.split(/\s*[–-]\s*/)[1]||c).trim()}});
    const blocks=[];let curB=null;T.split('\n').forEach(line=>{const L=line.trim();if(!L)return;
      const hit=carriers.find(x=>new RegExp('(^|[^A-Z])'+x.code.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^A-Z]|$)').test(L.toUpperCase())&&(x.code.length>2||/^[A-Z0-9]{2}\b|\bvia\b|\b[A-Z0-9]{2}\s*[:\-]/.test(L)||new RegExp('\\b'+x.code+'\\b').test(L))||L.toLowerCase().includes(x.name.toLowerCase()));
      if(hit&&(!curB||curB.carrier!==hit.c)){curB={carrier:hit.c,lines:[]};blocks.push(curB)}if(!curB){curB={carrier:'',lines:[]};blocks.push(curB)}curB.lines.push(L)});
    blocks.forEach(b=>{const txt=b.lines.join('\n');const lines=[];let m;
      if(R.mode==='FCL'){const re=/(20|40|45)\s*['’]?\s*(GP|DV|DC|HC|HQ|RF|RH|FR|OT|TK|STD)?\s*[:=@\-]?\s*(?:USD|\$|EUR)?\s*(\d[\d,]*(?:\.\d+)?)/gi;
        while(m=re.exec(txt)){let t=(m[2]||'GP').toUpperCase();t={DV:'GP',DC:'GP',STD:'GP',HQ:'HC',RH:'HR'}[t]||t;if(m[1]==='45')t='HC';const v=num(m[3]);if(v<50)continue;lines.push({desc:'Ocean freight',basis:'cont',ctype:m[1]+t,price:v,cur,ft:gFT})}}
      else if(R.mode==='AIR'){const re=/(?:(?:\+|-|\bmin\b|\bM\b|N\b|Q\d+)?\s*\d{0,4}\s*(?:kg?s?)?\s*[:=@\-]?\s*)?(?:USD|\$|EUR|€)?\s*(\d+(?:\.\d+)?)\s*(?:USD|EUR)?\s*(?:\/|per)\s*kg/gi;let best=null;
        while(m=re.exec(txt)){const v=num(m[1]);if(!best)best=v}
        if(best!=null){lines.push({desc:'Air freight',basis:'kg',price:best,cur});const f=txt.match(/(?:FSC|fuel|SSC|MYC|surcharge)s?[^\n\d]{0,20}(\d+(?:\.\d+)?)\s*(?:\/|per)?\s*kg/i);if(f)lines.push({desc:'FSC / SSC',basis:'kg',price:num(f[1]),cur});
          if(/all[\s-]?in/i.test(txt)&&lines.length===1)lines[0].desc='Air freight (all-in)'}}
      else{const re=/(?:USD|\$|EUR|€)\s*(\d[\d,]*(?:\.\d+)?)\s*(?:\/|per)?\s*(w\/?m|cbm|rt|shpt|shipment|truck)?|(\d[\d,]*(?:\.\d+)?)\s*(?:USD|EUR)\s*(?:\/|per)?\s*(w\/?m|cbm|rt|shpt|shipment|truck)?/gi;
        while(m=re.exec(txt)){const v=num(m[1]||m[3]),u=(m[2]||m[4]||'').toLowerCase();lines.push({desc:R.mode==='LCL'?'Ocean freight':R.mode==='LAND'?'Trucking':'Charges',basis:/w\/?m|rt/.test(u)?'wm':u==='cbm'?'cbm':u==='truck'?'truck':R.mode==='LCL'?'wm':'shipment',price:v,cur});break}}
      const extra=/(?:THC|DTHC|OTHC|B\/?L|doc(?:umentation)?|AWB|handling|screening|x-?ray|customs|clearance|trucking|pick\s?up|delivery|DO)\b[^\n\d]{0,25}(?:USD|\$|EUR)?\s*(\d[\d,]*(?:\.\d+)?)/gi;
      while(m=extra.exec(txt)){const nm=m[0].match(/^[A-Za-z\/\- ]+/)[0].replace(/\b(USD|EUR|EGP|AED|SAR)\b/gi,'').trim();if(lines.some(l=>l.desc.toLowerCase().startsWith(nm.toLowerCase())))continue;const v=num(m[1]);if(!v)continue;
        lines.push({desc:nm.toUpperCase().replace(/\s+/g,' '),basis:/THC/i.test(nm)&&R.mode==='FCL'?'cont':/THC/i.test(nm)?'wm':'shipment',ctype:'',price:v,cur})}
      if(!lines.length)return;
      const tt=(txt.match(/(?:T\/?T|transit(?:\s*time)?)\s*[:\-]?\s*(\d+(?:\s*[-–]\s*\d+)?)/i)||[])[1]||gTT;const ft=(txt.match(/(?:F\/?T|free\s*(?:time|days?))\s*[:\-]?\s*(\d+)/i)||[])[1]||gFT;
      const via=(txt.match(/\bvia\s+([A-Z]{3,5}|[A-Za-z]+)/i)||[])[1];
      out.push({id:uid(),agentId:'',carrier:b.carrier,routing:via?'via '+via:/direct/i.test(txt)?'Direct':(/trans?ship|T\/S/i.test(txt)?'Transshipment':''),transit:tt,freeTime:ft,validity:gV,cur,receivedAt:new Date().toISOString(),notes:'',lines})});
    return out},
  async fillRate(useAI){const text=($('#pasteRate')||{}).value||'';if(!text.trim()){toast('Paste the agent reply first');return}const R=Ed.R;Rates.sync();
    let list;try{if(useAI){const j=await Parse.ai(`This is a freight agent's reply with one or more rate options for a ${modeL(R.mode)} shipment (${Ed.shipText().replace(/\n/g,'; ')}). Return {"options":[{"carrier":"","routing":"Direct or via XXX","transit":"days","freeTime":"days","validity":"YYYY-MM-DD","cur":"USD","notes":"","lines":[{"desc":"","basis":"kg|cbm|wm|shipment|piece|cont|truck","ctype":"container type when basis=cont e.g. 40HC","price":0,"min":0,"cur":"USD","ft":"free days for this container type"}]}]}. Use the rate applicable to the chargeable weight bracket for air. One option per carrier/routing.`,text);
        list=(j.options||[]).map(x=>Object.assign({id:uid(),agentId:'',receivedAt:new Date().toISOString()},x,{lines:(x.lines||[]).map(l=>Object.assign({cur:x.cur||'USD'},l))}))}else list=Parse.rateRules(text)}catch(e){if(e.message!=='nokey')toast('AI: '+e.message,4000);return}
    const sh=calcShipment(R);if(!list.length){$('#parseOut').innerHTML=`<div class="warn">No rates recognised – enter them below, or try ✨ AI.</div>`;return}
    const ag=Rates.D.agentId;list.forEach(x=>x.agentId=ag);Parse._found=list;
    $('#parseOut').innerHTML=`<div class="info">Found ${list.length} option(s). Check the agent above, then add.</div><div class="tw"><table class="t"><thead><tr><th>${tr('Carrier')}</th><th>${tr('Routing')}</th><th>TT</th><th>FT</th><th>${tr('Valid until')}</th><th>${tr('Charges')}</th><th class="n">USD</th></tr></thead><tbody>${list.map(x=>`<tr><td>${esc(x.carrier)}</td><td>${esc(x.routing)}</td><td>${esc(x.transit)}</td><td>${esc(x.freeTime)}</td><td>${esc(x.validity)}</td><td class="sm">${x.lines.map(l=>esc(l.desc)+' '+esc(l.cur)+' '+l.price+basisShort(l)).join('<br>')}</td><td class="n">${fmt(rateTotalUSD(x,sh),2)}</td></tr>`).join('')}</tbody></table></div>
      <div class="bar" style="margin-top:6px"><button class="btn p" onclick="Parse.addFound()">+ Add all ${list.length}</button>${list.length===1?`<button class="btn" onclick="Parse.useFound()">Edit before saving</button>`:''}</div>`},
  addFound(){const ag=$('#rAgent').value;if(!ag){toast('Choose the agent first');return}Parse._found.forEach(x=>x.agentId=ag);Rates.addMany(Parse._found)},
  useFound(){const ag=$('#rAgent').value;Rates.D=Object.assign(Parse._found[0],{agentId:ag,id:Rates.D.id});Rates.draw()}
};

/* ===== PDF generation (html2canvas + jsPDF; falls back to print) ===== */
const Pdf={
  async render(html,width,name){const sh=$('#sheet');sh.innerHTML=html;sh.firstElementChild.style.width=width+'px';
    if(!window.html2canvas||!window.jspdf){const w=window.open('','_blank');w.document.write('<html><head><title>'+esc(name)+'</title>'+document.querySelector('style').outerHTML+'</head><body>'+html+'</body></html>');w.document.close();setTimeout(()=>w.print(),600);sh.innerHTML='';return}
    toast('Preparing PDF…');try{await new Promise(r=>setTimeout(r,60));
      const canvas=await html2canvas(sh.firstElementChild,{scale:2,useCORS:true,backgroundColor:'#ffffff',windowWidth:width});
      const pdf=new jspdf.jsPDF({unit:'mm',format:'a4',orientation:'portrait'});const pw=210,ph=297,ih=canvas.height*pw/canvas.width;
      if(ih<=ph){pdf.addImage(canvas.toDataURL('image/jpeg',0.92),'JPEG',0,0,pw,ih)}else{const pagePx=Math.floor(canvas.width*ph/pw);let y=0,first=true;
        while(y<canvas.height){const c=document.createElement('canvas');c.width=canvas.width;c.height=Math.min(pagePx,canvas.height-y);c.getContext('2d').drawImage(canvas,0,y,canvas.width,c.height,0,0,canvas.width,c.height);
          if(!first)pdf.addPage();pdf.addImage(c.toDataURL('image/jpeg',0.92),'JPEG',0,0,pw,c.height*pw/canvas.width);first=false;y+=pagePx}}
      download(name,pdf.output('blob'))}catch(e){console.error(e);toast('PDF error: '+e.message)}sh.innerHTML=''},
  header(title,right){const S=App.S;return `<div class="dh">${S.company.logo?`<img src="${S.company.logo}">`:''}<div class="co"><b>${esc(S.company.name)}</b><div>${esc(S.company.address||'')}</div><div>${Pdf.contacts()}</div></div><div class="r" style="text-align:end"><div class="r" style="font-size:20px;font-weight:700;color:var(--pri)">${title}</div>${right||''}</div></div>`},
  contacts(){const S=App.S;return [S.company.phone,S.company.email,S.company.website].filter(Boolean).map(esc).join(' · ')},
  footer(){const S=App.S;return `<div class="ft">${esc(S.company.name)} · ${esc(S.company.address||'')}<br>${Pdf.contacts()}</div>`},
  quote(){const R=Ed.R,S=App.S,sh=calcShipment(R);if(!R.options.length){toast('Add an option to the quotation first');return}
    const det=[['Customer',R.customer+(R.contact?' – Attn: '+R.contact:'')],['Mode',modeL(R.mode)+' · '+dirL(R.dir)+(R.incoterm?' · '+R.incoterm:'')],['Origin',placeLabel(R,'origin')],['Destination',placeLabel(R,'dest')],['Commodity',(R.commodity||'')+(R.hs?' · HS '+R.hs:'')+(R.dg?' · DG'+(R.un?' UN'+R.un:'')+(R.dgClass?' cl.'+R.dgClass:''):'')],
      R.mode==='FCL'?['Equipment',Object.entries(sh.cont).map(([t,q])=>q+' × '+t).join(', ')]:['Cargo',`${fmt(sh.pcs)} pcs · ${fmt(sh.gw,1)} kg · ${fmt(sh.cbm,3)} cbm${R.mode==='AIR'?' · Chargeable '+fmt(sh.ch,1)+' kg':R.mode==='LCL'?' · W/M '+fmt(sh.wm,3):''}`],
      R.ready?['Cargo ready',R.ready]:null,R.services.length?['Services',R.services.join(', ')]:null].filter(Boolean);
    const optHtml=R.options.map((o,i)=>{const t=optionTotals(o,sh,R.qcur);return `${R.options.length>1?`<div class="opt">${esc(o.label||'Option '+(i+1))}</div>`:''}
      <table><tr>${S.showCarrierOnQuote?`<th>Carrier</th><td>${esc(o.carrier||'')}</td>`:''}<th>Routing</th><td>${esc(o.routing||'')}</td><th>Transit</th><td>${esc(o.transit?o.transit+' days':'')}</td>${o.freeTime?`<th>Free time</th><td>${esc(o.freeTime)} days</td>`:''}</tr></table>
      <table><thead><tr><th>Description</th><th>Basis</th><th class="r">Qty</th><th class="r">Rate (${R.qcur})</th>${R.mode==='FCL'?'<th>Free time</th>':''}<th class="r">Amount (${R.qcur})</th></tr></thead><tbody>
      ${o.lines.map(l=>{const q=lineQty(l,sh);const sa=Math.max(q*num(l.sell),num(l.smin));return `<tr><td>${esc(l.desc)}</td><td>${esc(basisShort(l).slice(1))}</td><td class="r">${fmt(q,2)}</td><td class="r">${fmt(l.sell,2)}${num(l.smin)?' (min '+fmt(l.smin,2)+')':''}</td>${R.mode==='FCL'?`<td>${esc(l.ft?l.ft+' days':'')}</td>`:''}<td class="r">${fmt(sa,2)}</td></tr>`}).join('')}
      <tr class="tot"><td colspan="${R.mode==='FCL'?5:4}">TOTAL</td><td class="r">${money(t.sell,R.qcur,2)}</td></tr></tbody></table>`}).join('');
    const html=`<div class="doc ltr" dir="ltr" lang="en">${Pdf.header('QUOTATION',`<div>No. <b>${esc(R.ref)}</b></div><div>Date: ${today()}</div>${R.validTill?`<div>Valid until: <b>${esc(R.validTill)}</b></div>`:''}`)}
      <table>${det.map(([k,v])=>`<tr><th style="width:24%">${k}</th><td>${esc(v)}</td></tr>`).join('')}</table>
      ${R.mode!=='FCL'&&R.pieces.some(p=>num(p.l))?`<table><thead><tr><th>Pieces</th><th>Dimensions (cm)</th><th>Weight/pc (kg)</th></tr></thead><tbody>${R.pieces.filter(p=>num(p.l)).map(p=>`<tr><td>${esc(p.qty)}</td><td>${esc(p.l)} × ${esc(p.w)} × ${esc(p.h)}</td><td>${esc(p.wt||'')}</td></tr>`).join('')}</tbody></table>`:''}
      <div class="dt"><span>Charges</span><span>${R.qcur}</span></div>${optHtml}
      ${R.remarks?`<div class="dt"><span>Remarks</span></div><ul style="margin:0 0 8px;padding-inline-start:18px">${R.remarks.split('\n').filter(x=>x.trim()).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
      ${R.terms?`<div style="white-space:pre-line;font-size:11px;color:#475569">${esc(R.terms)}</div>`:''}
      <div class="sig" style="justify-content:flex-end"><div style="text-align:center!important"><b>${esc(S.company.signName||App.user)}</b><br>${esc(S.company.signTitle||'')}<br>${esc(S.company.name)}</div></div>${Pdf.footer()}</div>`;
    return Pdf.render(html,794,`Quotation ${R.ref} ${(R.customer||'').replace(/[\\/:*?"<>|]/g,'')}.pdf`)},
  async dashboard(){const el=$('#dashCap');const clone=el.cloneNode(true);$$('.noprint',clone).forEach(x=>x.remove());
    const fl=[];if(F.customer)fl.push('Customer: '+F.customer);if(F.agent)fl.push('Agent: '+F.agent);if(F.mode)fl.push('Mode: '+modeL(F.mode));if(F.dir)fl.push('Direction: '+dirL(F.dir));if(F.country)fl.push('Country: '+countryName(F.country));if(F.sales)fl.push('Sales: '+F.sales);if(F.bracket)fl.push('Bracket: '+F.bracket);
    const html=`<div class="doc" style="background:var(--bg)">${Pdf.header('Pricing Dashboard',`<div>${esc(periodRange(F.period).join(' → ').replace('0000 → 9999','All time'))}</div><div class="sm">${esc(fl.join(' · '))}</div><div>Generated ${today()}</div>`)}${clone.innerHTML}${Pdf.footer()}</div>`;
    await Pdf.render(html,1150,`Dashboard ${today()}.pdf`)}
};
