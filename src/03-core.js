/* ===== Utilities ===== */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const num=v=>{if(v==null||v==='')return 0;if(typeof v==='number')return isFinite(v)?v:0;const n=parseFloat(String(v).replace(/,/g,'').replace(/[^\d.\-]/g,''));return isFinite(n)?n:0};
const r2=v=>Math.round((+v||0)*100)/100;
const fmt=(v,d=0)=>(+v||0).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const money=(v,cur='USD',d=0)=>(cur?cur+' ':'')+fmt(v,d);
const pct=v=>isFinite(v)?fmt(v,1)+'%':'–';
const today=()=>new Date().toISOString().slice(0,10);
const nowLocal=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)};
const dOnly=s=>s?String(s).slice(0,10):'';
const ym=s=>s?String(s).slice(0,7):'';
const hoursBetween=(a,b)=>(a&&b)?(new Date(b)-new Date(a))/36e5:null;
const daysTo=s=>s?Math.ceil((new Date(s)-new Date(today()))/864e5):null;
function toast(m,ms=2200){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),ms)}
function debounce(f,ms){let h;return(...a)=>{clearTimeout(h);h=setTimeout(()=>f(...a),ms)}}
function download(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
function copyText(t){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast(tr('Copied'))).catch(()=>{const x=document.createElement('textarea');x.value=t;document.body.appendChild(x);x.select();document.execCommand('copy');x.remove();toast(tr('Copied'))})}
function parseDateAny(v){
  if(v==null||v==='')return '';
  if(v instanceof Date&&!isNaN(v)){const d=new Date(v);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)}
  if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10)}
  const s=String(v).trim();let m;
  if(m=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  if(m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/)){let y=m[3].length===2?'20'+m[3]:m[3];let a=+m[1],b=+m[2];let dd=a,mm=b;if(b>12&&a<=12){dd=b;mm=a}return `${y}-${String(mm).padStart(2,'0')}-${String(dd).padStart(2,'0')}`}
  if(m=s.match(/^(\d{1,2})[\s-]([A-Za-z]{3,})[\s-,]*(\d{2,4})/)){const mi='janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].slice(0,3).toLowerCase())/3+1;if(mi>0){let y=m[3].length===2?'20'+m[3]:m[3];return `${y}-${String(mi).padStart(2,'0')}-${m[1].padStart(2,'0')}`}}
  const d=new Date(s);if(!isNaN(d))return d.toISOString().slice(0,10);return '';
}

/* ===== i18n (English / formal Arabic) ===== */
const AR={
'Dashboard':'لوحة المؤشرات','Requests':'الطلبات','Agents':'الوكلاء','Customers':'العملاء','Excel import':'استيراد ملفات Excel','Reports':'التقارير','Settings':'الإعدادات',
'+ New request':'+ طلب جديد','New request':'طلب جديد','Save':'حفظ','Cancel':'إلغاء','Delete':'حذف','Edit':'تعديل','Close':'إغلاق','Add':'إضافة','Search':'بحث','Copied':'تم النسخ','Saved':'تم الحفظ','Deleted':'تم الحذف',
'Period':'الفترة','This month':'الشهر الحالي','Last month':'الشهر السابق','This quarter':'الربع الحالي','This year':'العام الحالي','Last 12 months':'آخر 12 شهرًا','All time':'كل الفترات','Custom':'فترة مخصصة','From':'من','To':'إلى',
'Mode':'نوع الشحن','Direction':'الاتجاه','Customer':'العميل','Agent':'الوكيل','Salesperson':'مندوب المبيعات','Source':'مصدر الطلب','Country':'الدولة','Weight bracket':'شريحة الوزن','Status':'الحالة','All':'الكل','Reset':'إعادة الضبط','Pricing person':'مسؤول التسعير',
'Requests received':'الطلبات المستلمة','Won':'تم الفوز','Lost':'خسارة','Open':'قيد المتابعة','Conversion':'نسبة التحويل','Revenue':'الإيرادات','Cost':'التكلفة','Profit':'الربح','Margin':'هامش الربح','Avg response':'متوسط زمن الرد','Lost profit':'الربح الضائع','Avg profit / won':'متوسط الربح لكل شحنة',
'Workflow':'مراحل العمل','New':'جديد','Sent to agents':'أُرسل إلى الوكلاء','Rates received':'وردت الأسعار','Quoted':'أُرسل العرض – بانتظار رد المبيعات','Cancelled':'ملغى',
'Alerts':'التنبيهات','Monthly trend':'الاتجاه الشهري','By mode':'حسب نوع الشحن','By direction':'حسب الاتجاه','Lost reasons':'أسباب الخسارة','Top customers':'أهم العملاء','Agent performance':'أداء الوكلاء','Top lanes':'أهم المسارات','By salesperson':'حسب مندوب المبيعات','Weight brackets (air)':'شرائح الوزن (جوي)',
'Download PDF':'تنزيل PDF','Export Excel':'تصدير Excel','Load demo data':'تحميل بيانات تجريبية',
'Air':'جوي','Ocean FCL':'بحري FCL','Ocean LCL':'بحري LCL','Land':'بري','Other':'أخرى','Import':'استيراد','Export':'تصدير','Cross-trade':'تجارة عابرة',
'Request details':'بيانات الطلب','Received':'تاريخ الاستلام','Reference':'المرجع','Incoterm':'شرط التسليم','Origin country':'دولة المنشأ','Origin port/airport':'ميناء/مطار التحميل','Origin city / pickup':'مدينة/عنوان الاستلام','Destination country':'دولة الوصول','Destination port/airport':'ميناء/مطار الوصول','Destination city / delivery':'مدينة/عنوان التسليم',
'Commodity':'نوع البضاعة','HS code':'رمز HS','Dangerous goods':'بضائع خطرة','Ready date':'تاريخ الجاهزية','Notes':'ملاحظات','Services required':'الخدمات المطلوبة','Pieces & dimensions':'الطرود والأبعاد','Containers':'الحاويات',
'Qty':'العدد','Length cm':'الطول سم','Width cm':'العرض سم','Height cm':'الارتفاع سم','Weight kg':'الوزن كجم','Total':'الإجمالي','Gross weight':'الوزن القائم','Volume':'الحجم','Volumetric':'الوزن الحجمي','Chargeable':'الوزن المحتسب','Type':'النوع',
'Paste email / WhatsApp to fill':'الصق البريد أو رسالة واتساب لتعبئة النموذج','Read text':'قراءة النص','Read with AI':'قراءة بالذكاء الاصطناعي',
'Agents requested':'الوكلاء المطلوب منهم السعر','Email agents':'مراسلة الوكلاء بالبريد','WhatsApp text':'نص واتساب','Mark as sent to agents':'تسجيل الإرسال إلى الوكلاء',
'Rates received':'الأسعار الواردة','Add rate':'إضافة سعر','Paste agent reply':'لصق رد الوكيل','Carrier':'الناقل','Routing':'خط السير','Transit (days)':'مدة العبور (يوم)','Free time (days)':'المهلة المجانية (يوم)','Valid until':'صالح حتى','Currency':'العملة','Charges':'البنود','Description':'البيان','Basis':'أساس الاحتساب','Unit price':'سعر الوحدة','Min':'الحد الأدنى','Amount':'المبلغ',
'Comparison':'المقارنة','Cheapest':'الأرخص','Add to quote':'إضافة إلى العرض','Quotation':'عرض السعر','Margin %':'نسبة الهامش %','Apply margin':'تطبيق الهامش','Sell':'سعر البيع','Option':'خيار','Quote currency':'عملة العرض','Validity (days)':'مدة الصلاحية (يوم)','Remarks':'الملاحظات','Terms':'الشروط',
'Download quotation PDF':'تنزيل عرض السعر PDF','Send on WhatsApp':'إرسال عبر واتساب','Send by email':'إرسال بالبريد','Copy quotation text':'نسخ نص العرض','Mark quote as sent':'تسجيل إرسال العرض',
'Outcome':'النتيجة','Mark won':'تسجيل الفوز','Mark lost':'تسجيل الخسارة','Reopen':'إعادة فتح','Lost reason':'سبب الخسارة','Sell below cost!':'سعر البيع أقل من التكلفة!',
'Name':'الاسم','Company':'الشركة','Email':'البريد الإلكتروني','Phone':'الهاتف','Network':'الشبكة','Coverage':'نطاق التغطية','Feedback':'تقرير الأداء','Agent feedback':'تقرير أداء الوكيل','Contact':'جهة الاتصال',
'Times cheapest':'مرات الأرخص','Replies':'الردود','Sent':'المرسل','Win rate':'نسبة الفوز','Avg gap to best':'متوسط الفرق عن أفضل سعر',
'Group by':'التجميع حسب','Then by':'ثم حسب','Month':'الشهر','Week':'الأسبوع','Lane':'المسار',
'Your name':'اسمك','Language':'اللغة','Team sharing':'مشاركة الفريق','Backup':'النسخ الاحتياطي','Lists':'القوائم','Company & branding':'الشركة والهوية','Currencies':'العملات','Calculation':'الاحتساب','Quotation texts':'نصوص العرض','Locations':'المواقع','AI reading':'القراءة الذكية',
'Choose file':'اختيار ملف','Sheet':'ورقة العمل','Column mapping':'ربط الأعمدة','Preview':'معاينة','Import rows':'استيراد الصفوف','Import batches':'دفعات الاستيراد',
'No data yet':'لا توجد بيانات بعد','Requests list':'قائمة الطلبات','Open record':'فتح السجل','Created by':'أنشأه','Updated by':'آخر تعديل',
};
let LANG=localStorage.getItem('fp_lang')||'en';
const tr=k=>LANG==='ar'?(AR[k]||k):k;

/* ===== Constants ===== */
const MODES=[['AIR','Air'],['FCL','Ocean FCL'],['LCL','Ocean LCL'],['LAND','Land'],['OTHER','Other']];
const DIRS=[['IMP','Import'],['EXP','Export'],['CROSS','Cross-trade']];
const STATUSES=[['New','New'],['Sent','Sent to agents'],['Rates','Rates received'],['Quoted','Quoted'],['Won','Won'],['Lost','Lost'],['Cancelled','Cancelled']];
const OPEN_ST=['New','Sent','Rates','Quoted'];
const modeL=m=>tr((MODES.find(x=>x[0]===m)||[,m||'–'])[1]);
const dirL=d=>tr((DIRS.find(x=>x[0]===d)||[,d||'–'])[1]);
const stL=s=>tr((STATUSES.find(x=>x[0]===s)||[,s||'–'])[1]);
const BASES=[['kg','per kg (chargeable)'],['cbm','per CBM'],['wm','per W/M'],['shipment','per shipment'],['piece','per piece/pallet'],['cont','per container'],['truck','per truck']];

/* ===== Default settings (everything here is editable in Settings) ===== */
const DEFAULT_SETTINGS={
  id:'main',
  company:{name:'EGYTRANS Logistics Solutions',app:'EGYTRANS Pricing Desk',address:'Unit Number 1, First Floor, 47 Beirut Street, Almazah, Heliopolis, Cairo 11757, Egypt',phone:'',email:'pricing@egytrans.com',website:'www.egytrans.com',signName:'Pricing Team',signTitle:'EGYTRANS Logistics Solutions',logo:DEFAULT_LOGO},
  colors:{pri:'#0b2f8a',acc:'#109a4a'},
  refPrefix:'PR',
  currencies:{USD:1,EUR:0.92,EGP:48.5,SAR:3.75,AED:3.6725,GBP:0.79,CNY:7.2},
  baseCur:'USD',
  airDivisor:6000, lclKgPerCbm:1000,
  brackets:[45,100,300,500,1000],
  defaultMargin:15, defaultValidity:7,
  showCarrierOnQuote:true,
  lists:{
    sources:['Sales','Agent','House client'],
    salespeople:['Sales 1','Sales 2'],
    pricers:['Pricing 1'],
    incoterms:['EXW','FCA','FAS','FOB','CFR','CIF','CPT','CIP','DAP','DPU','DDP'],
    containers:['20GP','40GP','40HC','45HC','20RF','40RF','40HR','20OT','40OT','20FR','40FR','20TK'],
    services:['Origin pickup / trucking','Export customs clearance','Main freight','Import customs clearance','Delivery / trucking','Cargo insurance','Packing / palletizing','Fumigation','Certificate of origin','Warehousing'],
    lostReasons:['Price high','Lost to competitor','Customer cancelled','No feedback from sales','Transit time too long','No space / equipment','Validity expired','Shipment postponed','Other'],
    networks:['WCA','JCtrans','GLA','PPL','Atlas','FIATA','Independent'],
    carriers:['MS – EgyptAir','SV – Saudia','EK – Emirates SkyCargo','QR – Qatar Airways','TK – Turkish Cargo','EY – Etihad','LH – Lufthansa Cargo','AF – Air France','KL – KLM','CX – Cathay','ET – Ethiopian','RJ – Royal Jordanian','CA – Air China','CZ – China Southern','MU – China Eastern','MSC','Maersk','CMA CGM','Hapag-Lloyd','COSCO','ONE','Evergreen','Yang Ming','HMM','ZIM','OOCL','PIL','Arkas'],
    chargeNames:['Air freight','FSC / SSC','Ocean freight','BAF','THC origin','THC destination','Documentation / B/L fee','AWB fee','Screening / X-ray','Handling','Pickup / trucking','Delivery / trucking','Export customs clearance','Import customs clearance','DO fee','Insurance','Other']
  },
  remarks:{
    AIR:'Rates are subject to space and uplift confirmation at time of booking.\nChargeable weight = higher of actual and volumetric weight (1 CBM = 167 kg).\nRates exclude duties, taxes and inspections unless stated.\nNon-stackable / DG cargo subject to re-quotation.',
    FCL:'Rates are subject to equipment and space availability.\nFree time at destination as mentioned per container type; demurrage/detention as per carrier tariff after free time.\nRates exclude duties, taxes, inspections and storage unless stated.\nOverweight / OOG cargo subject to re-quotation.',
    LCL:'Rates are based on W/M (1 CBM = 1,000 kg).\nRates exclude duties, taxes, inspections and storage unless stated.\nCargo must be properly packed and stackable.',
    LAND:'Rates are per truck unless stated.\nWaiting time beyond 24 hours is charged extra.',
    OTHER:''
  },
  terms:'Payment: as per agreed credit terms.\nQuotation subject to our standard trading conditions.',
  waTemplate:'Dear {customer},\nPlease find our quotation {ref} for {mode} {origin} → {destination}.\nTotal: {total}\nValid until: {validity}\nBest regards,\n{company}',
  mailSubject:'Quotation {ref} – {mode} {origin} to {destination}',
  agentMailSubject:'Rate request {ref} – {mode} {origin} to {destination}',
  customLocations:'',
  importMaps:{},
  aiModel:'claude-opus-5-5'
};

/* ===== Storage: IndexedDB locally + optional shared cloud (Supabase) ===== */
const COLLS=['rfqs','agents','customers','settings','batches'];
const Store={
  data:{rfqs:{},agents:{},customers:{},settings:{},batches:{}},
  queue:[], since:'', cloud:null, listeners:[],
  idb:null,
  async openIDB(){return new Promise(res=>{try{const rq=indexedDB.open('pricingdesk',1);rq.onupgradeneeded=()=>rq.result.createObjectStore('kv');rq.onsuccess=()=>res(rq.result);rq.onerror=()=>res(null)}catch(e){res(null)}})},
  async kvGet(k){if(!this.idb)return JSON.parse(localStorage.getItem('fp_'+k)||'null');return new Promise(res=>{const tx=this.idb.transaction('kv','readonly').objectStore('kv').get(k);tx.onsuccess=()=>res(tx.result||null);tx.onerror=()=>res(null)})},
  async kvSet(k,v){if(!this.idb){try{localStorage.setItem('fp_'+k,JSON.stringify(v))}catch(e){toast('Storage full')}return}
    return new Promise(res=>{const tx=this.idb.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>res();tx.onerror=()=>res()})},
  async init(){
    this.idb=await this.openIDB();
    const d=await this.kvGet('db');if(d)COLLS.forEach(c=>this.data[c]=d[c]||{});
    this.queue=(await this.kvGet('queue'))||[];this.since=(await this.kvGet('since'))||'';
    const cfg=JSON.parse(localStorage.getItem('fp_cloud')||'null');if(cfg&&cfg.url&&cfg.key)this.cloud=cfg;
  },
  persist:debounce(function(){Store.kvSet('db',Store.data);Store.kvSet('queue',Store.queue);Store.kvSet('since',Store.since)},300),
  list(c){return Object.values(this.data[c]).filter(r=>!r.deleted)},
  get(c,id){const r=this.data[c][id];return r&&!r.deleted?r:null},
  put(c,rec,silent){
    rec.id=rec.id||uid();const old=this.data[c][rec.id];
    rec.createdAt=rec.createdAt||(old&&old.createdAt)||new Date().toISOString();rec.createdBy=rec.createdBy||(old&&old.createdBy)||App.user;
    rec.updatedAt=new Date().toISOString();rec.updatedBy=App.user;
    this.data[c][rec.id]=rec;this.queue.push({coll:c,id:rec.id});this.persist();if(!silent)this.emit(c);this.pushSoon();return rec;
  },
  putMany(c,recs){recs.forEach(r=>{r.id=r.id||uid();r.createdAt=r.createdAt||new Date().toISOString();r.createdBy=r.createdBy||App.user;r.updatedAt=new Date().toISOString();r.updatedBy=App.user;this.data[c][r.id]=r;this.queue.push({coll:c,id:r.id})});this.persist();this.emit(c);this.pushSoon()},
  remove(c,id){const r=this.data[c][id];if(!r)return;r.deleted=true;this.put(c,r)},
  removeMany(c,ids){const recs=ids.map(id=>this.data[c][id]).filter(Boolean);recs.forEach(r=>r.deleted=true);this.putMany(c,recs)},
  on(f){this.listeners.push(f)}, emit(c){this.listeners.forEach(f=>{try{f(c)}catch(e){console.error(e)}})},
  /* ---- cloud sync ---- */
  hdr(){return {'apikey':this.cloud.key,'Authorization':'Bearer '+this.cloud.key,'Content-Type':'application/json'}},
  setSync(state,txt){const s=$('#sync');s.className=state;s.textContent=txt},
  pushSoon:debounce(()=>Store.push(),800),
  async push(){
    if(!this.cloud||!this.queue.length)return;
    const keys=[...new Set(this.queue.map(q=>q.coll+':'+q.id))];
    const rows=keys.map(k=>{const [c,...r]=k.split(':');const id=r.join(':');const d=this.data[c][id];return d?{id:k,coll:c,data:d}:null}).filter(Boolean);
    try{
      for(let i=0;i<rows.length;i+=400){
        const res=await fetch(this.cloud.url.replace(/\/$/,'')+'/rest/v1/fp_records',{method:'POST',headers:{...this.hdr(),'Prefer':'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows.slice(i,i+400))});
        if(!res.ok)throw new Error(res.status+' '+(await res.text()).slice(0,200));
      }
      this.queue=[];this.persist();this.setSync('ok','☁ '+tr('Saved'));
    }catch(e){console.warn(e);this.setSync('err','☁ offline – will retry')}
  },
  async pull(){
    if(!this.cloud)return;
    try{
      let more=true,changed=new Set();
      while(more){
        const q=this.since?'&updated_at=gt.'+encodeURIComponent(this.since):'';
        const res=await fetch(this.cloud.url.replace(/\/$/,'')+'/rest/v1/fp_records?select=id,coll,data,updated_at&order=updated_at.asc&limit=1000'+q,{headers:this.hdr()});
        if(!res.ok)throw new Error(res.status+' '+(await res.text()).slice(0,200));
        const rows=await res.json();
        const pending=new Set(this.queue.map(x=>x.coll+':'+x.id));
        rows.forEach(r=>{if(!COLLS.includes(r.coll))return;if(!pending.has(r.id)){this.data[r.coll][r.data.id]=r.data;changed.add(r.coll)}this.since=r.updated_at});
        more=rows.length===1000;
      }
      if(changed.size){this.persist();changed.forEach(c=>this.emit(c))}
      this.setSync('ok','☁ Live');
    }catch(e){console.warn(e);this.setSync('err','☁ '+(e.message||'error').slice(0,40))}
  },
  startSync(){if(!this.cloud){this.setSync('','💾 This device');return}this.setSync('','☁ …');this.pull().then(()=>this.push());clearInterval(this._t);this._t=setInterval(()=>{this.pull();this.push()},15000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){this.pull();this.push()}})}
};

/* ===== App state & settings ===== */
const App={
  user:localStorage.getItem('fp_user')||'',
  get S(){const s=Store.get('settings','main');return mergeDeep(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),s||{})},
  saveSettings(s){Store.put('settings',Object.assign({},s,{id:'main'}));applyBrand()},
  toggleLang(){LANG=LANG==='ar'?'en':'ar';localStorage.setItem('fp_lang',LANG);applyLang();UI.route()},
};
function mergeDeep(a,b){for(const k in b){if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k]))mergeDeep(a[k],b[k]);else a[k]=b[k]}return a}
function applyLang(){document.documentElement.lang=LANG;document.documentElement.dir=LANG==='ar'?'rtl':'ltr';$('#tLang').textContent=LANG==='ar'?'English':'عربي';$('#tNew').textContent=tr('+ New request')}
function applyBrand(){const S=App.S;const r=document.documentElement.style;r.setProperty('--pri',S.colors.pri);r.setProperty('--acc',S.colors.acc);
  r.setProperty('--pri2',shade(S.colors.pri,18));r.setProperty('--acc2',shade(S.colors.acc,-12));
  $('#tApp').textContent=S.company.app||'Pricing Desk';$('#tCo').textContent=S.company.name||'';document.title=S.company.app||'Pricing Desk';
  const l=$('#tLogo');if(S.company.logo){l.src=S.company.logo;l.hidden=false}else l.hidden=true;
  LOC.extra=(S.customLocations||'').split('\n').map(x=>x.trim()).filter(Boolean).map(x=>{const p=x.split('|').map(s=>s.trim());return{code:(p[0]||'').toUpperCase(),name:p[1]||p[0],cc:(p[2]||'').toUpperCase(),t:(p[3]||'C').toUpperCase()}});
}
function shade(hex,p){let c=hex.replace('#','');if(c.length===3)c=c.split('').map(x=>x+x).join('');const n=parseInt(c,16);let R=n>>16,G=n>>8&255,B=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(v+(p>0?(255-v)*p/100:v*p/100))));return '#'+[f(R),f(G),f(B)].map(v=>v.toString(16).padStart(2,'0')).join('')}

/* ===== Currency ===== */
function toUSD(v,cur){const S=App.S;const r=S.currencies[cur||'USD'];return r?(+v||0)/r:(+v||0)}
function fromUSD(v,cur){const r=App.S.currencies[cur||'USD'];return r?(+v||0)*r:(+v||0)}
function conv(v,from,to){return from===to?(+v||0):fromUSD(toUSD(v,from),to)}

/* ===== Shipment calculations ===== */
function calcShipment(r){
  const S=App.S;let pcs=0,gw=0,cbm=0;
  (r.pieces||[]).forEach(p=>{const q=num(p.qty)||0;pcs+=q;gw+=num(p.wt)*q;cbm+=q*num(p.l)*num(p.w)*num(p.h)/1e6});
  if(num(r.grossWeight))gw=num(r.grossWeight);
  if(num(r.cbm)&&!cbm)cbm=num(r.cbm);
  if(num(r.pcs)&&!pcs)pcs=num(r.pcs);
  const vol=cbm*1e6/(S.airDivisor||6000);
  let ch=r.mode==='AIR'?Math.max(gw,vol):(r.mode==='LCL'?Math.max(cbm,gw/(S.lclKgPerCbm||1000)):gw);
  if(num(r.chargeable))ch=num(r.chargeable);
  const cont={};(r.containers||[]).forEach(c=>{if(c.type&&num(c.qty))cont[c.type]=(cont[c.type]||0)+num(c.qty)});
  const teu=Object.entries(cont).reduce((s,[t,q])=>s+q*(/^20/.test(t)?1:2),0);
  const nCont=Object.values(cont).reduce((a,b)=>a+b,0);
  return {pcs,gw:r2(gw),cbm:Math.round(cbm*1000)/1000,vol:r2(vol),ch:r2(ch),cont,teu,nCont,wm:r2(Math.max(cbm,gw/(S.lclKgPerCbm||1000)))};
}
function bracketOf(kg){const b=App.S.brackets.slice().sort((a,b)=>a-b);if(!kg)return '';if(kg<b[0])return '-'+b[0];let lab='+'+b[0];b.forEach(x=>{if(kg>=x)lab='+'+x});return lab}
function lineQty(line,sh){
  switch(line.basis){case 'kg':return sh.ch;case 'cbm':return sh.cbm;case 'wm':return sh.wm;case 'piece':return sh.pcs||1;
    case 'cont':return line.ctype?(sh.cont[line.ctype]||0):sh.nCont;case 'truck':return num(line.qty)||1;default:return num(line.qty)||1}
}
function lineAmount(line,sh){const q=lineQty(line,sh);return r2(Math.max(q*num(line.price),num(line.min)))}
function rateTotalUSD(rate,sh){let t=0;(rate.lines||[]).forEach(l=>{t+=toUSD(lineAmount(l,sh),l.cur||rate.cur)});return r2(t)}
function optionTotals(o,sh,qcur){ // cost lines carry cost/ccur ; sell per unit in quote currency
  let cost=0,sell=0;(o.lines||[]).forEach(l=>{const q=lineQty(l,sh);
    const c=Math.max(q*num(l.cost),num(l.cmin));cost+=toUSD(c,l.ccur||'USD');
    const s=Math.max(q*num(l.sell),num(l.smin));sell+=toUSD(s,qcur)});
  return {costUSD:r2(cost),sellUSD:r2(sell),profitUSD:r2(sell-cost),cost:r2(fromUSD(cost,qcur)),sell:r2(fromUSD(sell,qcur)),profit:r2(fromUSD(sell-cost,qcur))}
}
/* Financials for a request (works for app-made and imported records) */
function fin(r){
  if(r._fin&&r._fin.u===r.updatedAt)return r._fin.v;
  let v={cost:0,sell:0,profit:0,has:false};
  if(r.imported&&(num(r.impSell)||num(r.impCost)||num(r.impProfit))){
    const cur=r.impCur||'USD';const s=toUSD(num(r.impSell),cur),c=toUSD(num(r.impCost),cur);let p=num(r.impProfit)?toUSD(num(r.impProfit),cur):s-c;
    v={sell:r2(s||(c+p)),cost:r2(c||(s-p)),profit:r2(p),has:true};
  }else if(r.options&&r.options.length){
    const o=r.options.find(x=>x.id===r.wonOption)||r.options[0];const t=optionTotals(o,calcShipment(r),r.qcur||'USD');
    v={sell:t.sellUSD,cost:t.costUSD,profit:t.profitUSD,has:t.sellUSD>0};
  }
  Object.defineProperty(r,'_fin',{value:{u:r.updatedAt,v},enumerable:false,configurable:true,writable:true});return v;
}
function rfqAgent(r){if(r.options&&r.options.length){const o=r.options.find(x=>x.id===r.wonOption)||r.options[0];const rt=(r.rates||[]).find(x=>x.id===o.rateId);if(rt)return agentName(rt.agentId)}return r.agentName||''}
function agentName(id){const a=Store.get('agents',id);return a?a.name:(id||'')}
function rfqAgentsAll(r){const s=new Set();(r.agentsReq||[]).forEach(id=>s.add(agentName(id)));(r.rates||[]).forEach(x=>s.add(agentName(x.agentId)));
  if(r.agentName)s.add(r.agentName);(r.agentsSent||'').split(/[,;\/]+/).map(x=>x.trim()).filter(Boolean).forEach(x=>s.add(x));s.delete('');return [...s]}
function placeLabel(r,side){const cc=r[side+'Country'],p=r[side+'Port'],city=r[side+'City'];const pl=findPlace(p);
  return [city,pl?pl.name+' ('+pl.code+')':p,countryName(cc)].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(', ')}
function shortPlace(r,side){const p=r[side+'Port'];return p||r[side+'City']||countryName(r[side+'Country'])||'–'}
function laneOf(r){return (countryName(r.originCountry)||shortPlace(r,'origin'))+' → '+(countryName(r.destCountry)||shortPlace(r,'dest'))}
function nextRef(){const S=App.S;const p=(S.refPrefix||'PR')+'-'+new Date().toISOString().slice(2,7).replace('-','')+'-';
  let n=0;Store.list('rfqs').forEach(r=>{if(r.ref&&r.ref.startsWith(p)){const k=parseInt(r.ref.slice(p.length));if(k>n)n=k}});return p+String(n+1).padStart(4,'0')}
function brk(r){return r.mode==='AIR'?bracketOf(calcShipment(r).ch):''}
function responseHours(r){return hoursBetween(r.receivedAt,r.quotedAt)}
