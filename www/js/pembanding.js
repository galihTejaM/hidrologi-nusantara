// ===== Pembanding software lain (tab 5, grup C, sesudah Isian HEC-HMS) =====
// A. "Cara HEC-HMS": hidrograf dihitung ulang dengan mesin tiruan HEC-HMS 4.14 (hms-mesin.js, diuji terhadap HEC-HMS asli)
//    memakai data awal yang sama (hyetograf hujan total, CN, Ia, kedap air, lag/tp/Cp, sub-DAS, Muskingum, aliran dasar).
// B. Hasil software lain yang ditempel/diunggah (Excel, HEC-HMS, dll.): hujan rancangan, debit puncak per kala ulang, atau hidrograf.
// Angka aplikasi tidak diubah. Batas: selisih ≤ t1% Layak, ≤ t2% Perlu dicek, lebih besar Tidak layak; hidrograf memakai NSE dan PBIAS
// (Moriasi dkk., 2007: debit, NSE > 0,75 dan |PBIAS| < 10% "sangat baik"; NSE > 0,50 dan |PBIAS| < 25% "memuaskan").
(function(){
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-',HSN={S:'SCS',N:'Snyder',I:'ITB',K:'Nakayasu'};
const JN={R:'Hujan rancangan per kala ulang (mm)',Q:'Debit puncak per kala ulang (m³/s)',H:'Hidrograf banjir (m³/s)'};
const PB={e:[],hms:0};// e: daftar data pembanding {id,nm,j,T,k,tx}; hms: tombol cara HEC-HMS sudah ditekan
const MAXTX=60000;
const tol=()=>{const v=(id,d)=>{const e=$(id),x=e?+String(e.value).replace(',','.'):NaN;return isFinite(x)&&x>0?x:d};const a=v('pbt1',5),b=Math.max(a,v('pbt2',10));return{a,b,nse:Math.min(1,v('pbnse',0.75)),pb:v('pbpb',10)}};
function stD(d,T){if(!isFinite(d))return '<span class="pbs">-</span>';const a=Math.abs(d);return a<=T.a+1e-9?'<span class="pbs l">Layak</span>':a<=T.b+1e-9?'<span class="pbs c">Perlu dicek</span>':'<span class="pbs t">Tidak layak</span>'}
function stH(nse,pb,T){if(!isFinite(nse)||!isFinite(pb))return '<span class="pbs">-</span>';return nse>=T.nse&&Math.abs(pb)<=T.pb?'<span class="pbs l">Layak</span>':nse>=0.5&&Math.abs(pb)<=25?'<span class="pbs c">Perlu dicek</span>':'<span class="pbs t">Tidak layak</span>'}
const pct=(a,b)=>isFinite(a)&&isFinite(b)&&b!==0?(a-b)/b*100:NaN,sg=v=>isFinite(v)?(v>0?'+':'')+f(v,1)+'%':'-';
const tTxt=T=>T==='PMF'?'PMF':f(T,T%1?2:0)+' th';
// ---------- data aplikasi ----------
function qA(){try{return typeof qAll==='function'&&typeof LAST!=='undefined'&&LAST?qAll(LAST):null}catch(_){return null}}
function appSeri(T,k){const H=window.HidroBendungan;if(!H||!H.inflow)return null;const I=H.inflow(T==='PMF'?'PMF':'Q'+T,k);if(!I)return null;let e=I.q.length-1;while(e>1&&I.q[e]<1e-6&&I.q[e-1]<1e-6)e--;return I.q.slice(0,e+2)}
function cmpH(app,x,y,dt){// x jam, y debit pembanding; dibandingkan pada jam bulat aplikasi dalam rentang data pembanding
 const n=x.length;if(n<2||!app)return null;const at=t=>{if(t<x[0]-1e-9||t>x[n-1]+1e-9)return NaN;let j=1;while(j<n-1&&x[j]<t)j++;const a=x[j-1],b=x[j];return b>a?y[j-1]+(y[j]-y[j-1])*(t-a)/(b-a):y[j-1]};
 const o=[],s=[];for(let t=Math.ceil(x[0]-1e-9);t<=x[n-1]+1e-9&&t<app.length;t++){const v=at(t);if(isFinite(v)){o.push(app[t]);s.push(v)}}if(o.length<3)return null;
 const m=o.reduce((a,b)=>a+b,0)/o.length;let a=0,b=0,so=0,ss=0;for(let i=0;i<o.length;i++){a+=(s[i]-o[i])**2;b+=(o[i]-m)**2;so+=o[i];ss+=s[i]}
 let qa=0,ta=0;app.forEach((v,i)=>{if(v>qa){qa=v;ta=i}});let qb=0,tb=0;y.forEach((v,i)=>{if(v>qb){qb=v;tb=x[i]}});let va=0;app.forEach(v=>va+=v*3600);let vb=0;for(let i=1;i<n;i++)vb+=(y[i]+y[i-1])/2*(x[i]-x[i-1])*3600;
 return{nse:b>0?1-a/b:NaN,pb:so>0?(ss-so)/so*100:NaN,qa,ta,qb,tb,va:va/1e6,vb:vb/1e6,n:o.length}}
// ---------- A. cara HEC-HMS ----------
function subsHms(L,o,tr){const Z=hyCalc(o.P,L.Td,L.hy,o.cn,o.T),P=Z.H.map(h=>h.P),K=typeof lossK==='function'?lossK():{lam:.2,imp:0,awc:Infinity};
 const QB=L.QB||{},B=QB.m==='rec'&&L.Qb>0?{m:'rec',Q0:L.Qb,k:QB.k,r:QB.r}:L.Qb>0?{m:'k',Q0:L.Qb}:null;
 let subs=null;const D=L.sd&&window.HidroHms?HidroHms.data():null;
 if(D&&D.sub.length>=2){const pa=$('iPa')&&$('iPa').value==='2',rows=SB.rows.filter(r=>r.on),At=D.sub.reduce((a,s)=>a+s.A,0);
  subs=D.sub.map((s,i)=>{const r=rows[i]||{CN:L.CN},c0=o.T==='PMF'&&!pa?cn3(r.CN):r.CN,S=Math.min(25400/c0-254,K.awc);
   return{nm:s.nm,A:s.A,cn:25400/(S+254),Ia:K.lam*S,imp:K.imp,tr,lag:s.lag/60,tp:s.tp,Cp:s.Cp,K:s.K,X:s.X,n:s.n,B:B?Object.assign({},B,{Q0:B.Q0*s.A/At}):null}})}
 if(!subs)subs=[{nm:'DAS',A:L.A,cn:25400/(Z.Sx+254),Ia:Z.Ia,imp:K.imp,tr,lag:0.6*L.tc,tp:L.tp,Cp:L.Cp,B}];
 return{P,subs,Pe:Z.Pe}}
function dtAuto(subs){const At=subs.reduce((a,s)=>a+s.A,0),lags=subs.filter(s=>s.A>=0.01*At).map(s=>s.tr==='snyder'?s.tp:s.lag).filter(v=>v>0),lg=lags.length?Math.min(...lags):1;
 for(const m of[60,30,15,10,5])if(m/60<=0.29*lg+1e-9)return m;return 5}
function hmsAll(L){const Q=qA();if(!Q)return null;const tr=($('pbtr')||{}).value==='N'?'snyder':'scs',dsel=($('pbdt')||{}).value||'auto',k=tr==='snyder'?'N':'S';let dtm=null;
 const rows=Q.map(o=>{const sp=subsHms(L,o,tr);if(dtm===null)dtm=dsel==='auto'?dtAuto(sp.subs):+dsel;const dur=sp.P.length,jam=Math.max(dur+96,(appSeri(o.T,k)||[]).length+12);
  const r=HidroHmsMesin.run({dt:dtm/60,P:sp.P,jam,subs:sp.subs});return{T:o.T,P:o.P,Pe:sp.Pe,qa:o[k],ta:o['t'+k],qh:r.qp,th:r.tp,r,ns:sp.subs.length}});
 return{rows,dtm,k,tr,dsel}}
function bagA(L,T){if(!PB.hms)return `<div class="mt"><button type="button" class="btn" id="pbrun">Jalankan cara HEC-HMS</button></div>`;
 let H;try{H=hmsAll(L)}catch(err){console.error(err);return '<div class="er mt"><span>Cara HEC-HMS gagal dihitung:</span> <span class="notr">'+esc(err.message||String(err))+'</span></div>'}if(!H)return '';
 const cur=L.isPMF?'PMF':L.Tk,C=H.rows.find(r=>r.T===cur)||H.rows[0],app=appSeri(C.T,H.k),cm=app?cmpH(app,C.r.t,C.r.q):null,bad=H.rows.filter(r=>Math.abs(pct(r.qh,r.qa))>T.a).length;
 const tb=`<div class="sc mt"><table><tr><th>Kala ulang</th><th>R24 (mm)</th><th>Qp aplikasi (m³/s)</th><th>Qp HEC-HMS (m³/s)</th><th>Selisih</th><th>Hasil</th></tr>
 ${H.rows.map(r=>{const d=pct(r.qh,r.qa);return `<tr${r.T===C.T?' style="font-weight:700"':''}><td>${tTxt(r.T)}</td><td>${g(r.P)}</td><td>${g(r.qa)} <span class="sm">jam ${g(r.ta,0)}</span></td><td>${g(r.qh)} <span class="sm">jam ${g(r.th,r.th%1?2:0)}</span></td><td>${sg(d)}</td><td>${stD(d,T)}</td></tr>`}).join('')}</table></div>`;
 const gr=app?chart({t:'Hidrograf aplikasi dan cara HEC-HMS',k:'pb-hms',mode:'lin',xl:'Waktu (jam)',yl:'Debit Q (m³/s)',x:app.map((_,i)=>i),xp:'Jam ke-',u:' m³/s',s:[{type:'line',c:'c1',n:'Aplikasi, HSS '+HSN[H.k],tn:'Aplikasi',y:app,smooth:1,area:1},{type:'line',c:'c2',n:`Cara HEC-HMS, Δt ${H.dtm} menit`,y:C.r.q,x:C.r.t,dash:1}]}):'';
 return `<div class="${bad?'w':'ok'} mt"><b>${bad?`${bad} dari ${H.rows.length} kala ulang berselisih lebih dari ${g(T.a,0)}%.`:`Semua kala ulang berselisih ≤ ${g(T.a,0)}%.`}</b> <span>Δt ${H.dtm} menit</span>${H.dsel==='auto'?' <span>(otomatis, ≤ 0,29 × lag)</span>':''}<span>${C.ns>1?', '+C.ns+' sub-DAS + Muskingum':', DAS utuh'}</span><span>, HSS ${HSN[H.k]}.</span></div>${tb}
 <h3 class="mt">Hidrograf ${tTxt(C.T)}</h3>${gr}${cm?`<div class="sc mt"><table><tr><th style="text-align:left">Ukuran</th><th>Aplikasi</th><th>Cara HEC-HMS</th><th>Selisih</th><th>Hasil</th></tr>
 <tr><td style="text-align:left">Debit puncak (m³/s)</td><td>${g(cm.qa)}</td><td>${g(cm.qb)}</td><td>${sg(pct(cm.qb,cm.qa))}</td><td>${stD(pct(cm.qb,cm.qa),T)}</td></tr>
 <tr><td style="text-align:left">Waktu puncak (jam)</td><td>${g(cm.ta,0)}</td><td>${g(cm.tb,H.dtm<60?2:0)}</td><td>${g(cm.tb-cm.ta,2)} jam</td><td>${Math.abs(cm.tb-cm.ta)<=1+1e-9?'<span class="pbs l">Layak</span>':'<span class="pbs c">Perlu dicek</span>'}</td></tr>
 <tr><td style="text-align:left">Volume (juta m³)</td><td>${g(cm.va,2)}</td><td>${g(cm.vb,2)}</td><td>${sg(pct(cm.vb,cm.va))}</td><td>${stD(pct(cm.vb,cm.va),T)}</td></tr>
 <tr><td style="text-align:left">NSE, PBIAS</td><td colspan="2">${g(cm.nse,3)}; ${sg(cm.pb)}</td><td>${cm.n} jam</td><td>${stH(cm.nse,cm.pb,T)}</td></tr></table></div>`:''}
 <div class="sm mt"><span>Cara HEC-HMS adalah rumus mesin HEC-HMS 4.14 yang ditulis ulang di aplikasi (bukan keluaran resmi HEC-HMS).</span> <span>Diuji terhadap HEC-HMS 4.14 asli pada 17 kasus (Δt 10–60 menit, SCS, Snyder, Recession, 17 sub-DAS + Muskingum): selisih Qp ≤ 0,7%, waktu puncak sama, NSE ≥ 0,9999.</span> <span>Hujan Specified Hyetograph jam-jaman dibagi rata ke tiap Δt; HSS SCS memakai kurva NEH-4 (Standard); Snyder dibentuk lewat Clark.</span>${C.ns>1&&L.Qb>0?' <span>Aliran dasar dibagi ke sub-DAS menurut luas, seperti isian HEC-HMS per Subbasin.</span>':''}</div>
 <div class="mt"><button type="button" class="btn sg" id="pbhmsadd">Simpan sebagai data pembanding</button> <button type="button" class="btn sg" id="pboff">Sembunyikan</button></div>`}
// ---------- B. hasil software lain ----------
const MON={jan:0,feb:1,mar:2,apr:3,may:4,mei:4,jun:5,jul:6,aug:7,agu:7,agt:7,sep:8,oct:9,okt:9,nov:10,dec:11,des:11};
function jamDari(c){// sel waktu → jam (angka) atau milidetik (tanggal)
 let m;const s=c.join(' ');
 if((m=s.match(/(\d{1,2})\s*([A-Za-z]{3})[a-z]*\s*(\d{4})/))&&MON[m[2].toLowerCase()]!==undefined){const t=s.match(/(\d{1,2}):(\d{2})/);return{d:Date.UTC(+m[3],MON[m[2].toLowerCase()],+m[1])+(t?(+t[1]*60+ +t[2])*60e3:0)}}
 if((m=s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))){const t=s.match(/(\d{1,2}):(\d{2})/);return{d:Date.UTC(+m[1],+m[2]-1,+m[3])+(t?(+t[1]*60+ +t[2])*60e3:0)}}
 if((m=s.match(/(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/))){const t=s.match(/(\d{1,2}):(\d{2})/);return{d:Date.UTC(+m[3],+m[2]-1,+m[1])+(t?(+t[1]*60+ +t[2])*60e3:0)}}
 if((m=s.match(/^(\d{1,2}):(\d{2})$/)))return{h:+m[1]+ +m[2]/60};return null}
function num(s){s=String(s).trim().replace(/\s/g,'');if(!s)return NaN;if(/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d+,\d+$/.test(s))s=s.replace(',','.');return /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(s)?+s:NaN}
function baris(tx){const L=String(tx||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean),sep=L.some(l=>l.includes('\t'))?'\t':L.some(l=>l.includes(';'))?';':null,
  ws=!sep&&L.some(l=>/\d,\d/.test(l))&&L.every(l=>!/,\s|,\S*,/.test(l));// tanpa tab/titik koma: koma desimal + spasi, atau koma pemisah
 return L.map(l=>(sep?l.split(sep):ws?l.split(/\s+/):l.split(/\s*,\s*|\s+/)).map(c=>c.trim()).filter((c,i,a)=>sep?true:c!==''))}
function urai(e){const B=baris(e.tx);if(e.j!=='H'){const o=[];B.forEach(c=>{const v=c.map(num);if(isFinite(v[0])&&isFinite(v[1])&&v[0]>0)o.push({T:v[0],v:v[1],t:isFinite(v[2])?v[2]:NaN})});return{rows:o}}
 // hidrograf: kolom waktu (jam, jam:menit, atau tanggal + jam) lalu kolom debit; kolom debit = judul berisi Total Flow/Outflow/Debit/Q, atau kolom angka terakhir
 let col=-1;const hd=B.find(c=>c.some(x=>/[A-Za-z]/.test(x)&&!jamDari([x])));if(hd){col=hd.findIndex(x=>/total\s*flow|outflow|debit|discharge|^q\b|^flow/i.test(x))}
 const x=[],y=[];let d0=null;B.forEach(c=>{let w=null,k=1;const tm=/^\d{1,2}:\d{2}(:\d{2})?$/;
  if(c.length>=3&&tm.test(c[1]||'')){w=jamDari(c.slice(0,2));if(w&&w.d!==undefined)k=2;else w=null}if(!w){w=jamDari([c[0]]);k=1}
  let tj;if(w){if(w.d!==undefined){if(d0===null)d0=w.d;tj=(w.d-d0)/3600e3}else tj=w.h}else tj=num(c[0]);if(!isFinite(tj))return;
  const v=col>=0?num(c[col]):(()=>{for(let i=c.length-1;i>=k;i--){const z=num(c[i]);if(isFinite(z))return z}return NaN})();if(isFinite(v))x.push(tj),y.push(v)});
 // waktu berulang 24:00 / hari berganti tanpa tanggal: pastikan naik
 for(let i=1;i<x.length;i++)if(x[i]<=x[i-1]&&d0===null)x[i]+=Math.ceil((x[i-1]-x[i]+1e-9)/24)*24;const t0=x.length?x[0]:0;return{x:x.map(v=>v-t0+(+e.o||0)),y}}
function nilaiApp(Q,T,j,k){const o=Q&&Q.find(q=>q.T==='PMF'?T==='PMF':Math.abs(q.T-T)<1e-6);if(!o)return[NaN,NaN];return j==='R'?[o.P,NaN]:[o[k],o['t'+k]]}
function kartuE(e,i,T,Q){const k=e.k||'S',hdr=`<div class="pbe mt"><div class="pbeh"><h3 class="pbn"><span class="notr">${esc(e.nm||'Software lain')}</span>: <span>${esc(JN[e.j])}</span>${e.j!=='R'?'<span>, HSS '+HSN[k]+'</span>':''}${e.j==='H'?'<span>, '+tTxt(e.T)+'</span>':''}</h3> <button type="button" class="btn sg" data-pbdel="${i}" aria-label="Hapus data pembanding">Hapus</button></div>`;
 const U=urai(e);
 if(e.j!=='H'){if(!U.rows.length)return hdr+'<div class="w mt">Tidak ada baris yang terbaca. Format: kala ulang, nilai (dan jam puncak bila ada) per baris.</div></div>';
  const r=U.rows.map(o=>{const[a,ta]=nilaiApp(Q,o.T,e.j,k),d=pct(o.v,a);return{o,a,ta,d}}),bad=r.filter(x=>!(Math.abs(x.d)<=T.a+1e-9)).length,u=e.j==='R'?'mm':'m³/s';
  return hdr+`<div class="sc mt"><table><tr><th>Kala ulang</th><th>Aplikasi (${u})</th><th>Pembanding (${u})</th><th>Selisih</th>${e.j==='Q'?'<th>Jam aplikasi</th><th>Jam pembanding</th>':''}<th>Hasil</th></tr>
  ${r.map(x=>`<tr><td>${tTxt(x.o.T)}</td><td>${g(x.a)}</td><td>${g(x.o.v)}</td><td>${sg(x.d)}</td>${e.j==='Q'?`<td>${g(x.ta,0)}</td><td>${g(x.o.t,isFinite(x.o.t)&&x.o.t%1?2:0)}</td>`:''}<td>${isFinite(x.a)?stD(x.d,T):'<span class="sm">kala ulang tidak ada di aplikasi</span>'}</td></tr>`).join('')}</table></div>
  <div class="sm"><span>${bad?`${bad} baris berselisih lebih dari ${g(T.a,0)}% atau tidak dapat dibandingkan.`:`Semua baris berselisih ≤ ${g(T.a,0)}%.`}</span> <span>${e.j==='R'?'Aplikasi: R24 hujan rencana yang dipakai hidrograf (metode terpilih, sudah dikali ARF).':'Aplikasi: debit puncak tabel semua kala ulang (tab 5).'}</span></div></div>`}
 if(U.x.length<3)return hdr+'<div class="w mt">Hidrograf tidak terbaca. Format: waktu (jam, atau tanggal dan jam) lalu debit per baris.</div></div>';
 const app=appSeri(e.T,k),cm=cmpH(app,U.x,U.y);if(!cm)return hdr+'<div class="w mt">Hidrograf aplikasi untuk kala ulang ini tidak tersedia.</div></div>';
 return hdr+chart({t:'Hidrograf aplikasi dan '+(e.nm||'pembanding'),k:'pb-e'+e.id,mode:'lin',xl:'Waktu (jam)',yl:'Debit Q (m³/s)',x:app.map((_,i)=>i),xp:'Jam ke-',u:' m³/s',s:[{type:'line',c:'c1',n:'Aplikasi, HSS '+HSN[k],tn:'Aplikasi',y:app,smooth:1,area:1},{type:'line',c:'c2',n:e.nm||'Pembanding',y:U.y,x:U.x,dash:1}]})+
 `<div class="sc mt"><table><tr><th style="text-align:left">Ukuran</th><th>Aplikasi</th><th>Pembanding</th><th>Selisih</th><th>Hasil</th></tr>
 <tr><td style="text-align:left">Debit puncak (m³/s)</td><td>${g(cm.qa)}</td><td>${g(cm.qb)}</td><td>${sg(pct(cm.qb,cm.qa))}</td><td>${stD(pct(cm.qb,cm.qa),T)}</td></tr>
 <tr><td style="text-align:left">Waktu puncak (jam)</td><td>${g(cm.ta,0)}</td><td>${g(cm.tb,cm.tb%1?2:0)}</td><td>${g(cm.tb-cm.ta,2)} jam</td><td>${Math.abs(cm.tb-cm.ta)<=1+1e-9?'<span class="pbs l">Layak</span>':'<span class="pbs c">Perlu dicek</span>'}</td></tr>
 <tr><td style="text-align:left">Volume (juta m³)</td><td>${g(cm.va,2)}</td><td>${g(cm.vb,2)}</td><td>${sg(pct(cm.vb,cm.va))}</td><td>${stD(pct(cm.vb,cm.va),T)}</td></tr>
 <tr><td style="text-align:left">NSE, PBIAS</td><td colspan="2">${g(cm.nse,3)}; ${sg(cm.pb)}</td><td>${cm.n} jam</td><td>${stH(cm.nse,cm.pb,T)}</td></tr></table></div>
 <div class="sm"><span>Waktu baris pertama data pembanding = jam ${g(+e.o||0,0)} aplikasi.</span> <span>Volume aplikasi dihitung sampai akhir hidrograf aplikasi, volume pembanding sepanjang data yang ditempel.</span></div></div>`}
function contohWa(){const p=window.HidroProyek&&HidroProyek.current&&HidroProyek.current();return !p||/way\s*apu/i.test(p.name||'')}
function bagB(T,Q){const Ts=(typeof R!=='undefined'&&R.T?R.T:[]).map(t=>`<option value="${t}">${tTxt(t)}</option>`).join('')+'<option value="PMF">PMF</option>';
 return `${PB.e.map((e,i)=>kartuE(e,i,T,Q)).join('')}
 <details class="pbadd mt norc" id="pbaddd"${PB.e.length?'':' open'}><summary>Tambah data dari software lain</summary>
 <div class="g mt"><div class="fld"><label for="pbnm">Nama software dan versi</label><input id="pbnm" type="text" maxlength="60" placeholder="mis. HEC-HMS 4.14, Excel"></div>
 <div class="fld"><label for="pbj">Jenis data</label><select id="pbj">${Object.entries(JN).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
 <div class="fld"><label for="pbk">Dibanding HSS</label><select id="pbk">${Object.entries(HSN).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
 <div class="fld pbh"><label for="pbT">Kala ulang hidrograf</label><select id="pbT">${Ts}</select></div>
 <div class="fld pbh"><label for="pbo">Jam awal data</label><input id="pbo" type="number" step="0.25" value="0"><small>Waktu baris pertama pada sumbu jam aplikasi.</small></div></div>
 <div class="fld mt"><label for="pbtx">Tempel tabel (salin dari Excel atau HEC-HMS)</label><textarea id="pbtx" rows="6" placeholder="2\t710\n100\t2032\n1000\t2451"></textarea>
 <small>Hujan/debit: kala ulang lalu nilai (jam puncak boleh di kolom ketiga). Hidrograf: waktu (jam, atau tanggal dan jam) lalu debit; tabel HEC-HMS bisa ditempel langsung.</small></div>
 <div class="mt"><label class="btn sg">Unggah CSV/XLSX<input type="file" id="pbfile" accept=".csv,.txt,.tsv,.xlsx,.xls" hidden></label> <button type="button" class="btn" id="pbadd">Tambahkan</button>${contohWa()?' <button type="button" class="btn sg" id="pbcontoh">Isi contoh Excel HEC-HMS Way Apu</button>':''} <span class="sm" id="pbst" role="status"></span></div></details>`}
function kartu(){const L=typeof LAST!=='undefined'?LAST:null;if(!L||!L.uhS)return '';const T=tol(),Q=qA();
 return `<h2>Pembanding software lain</h2><span class="tgb">Pembanding</span><div class="sub">Hasil aplikasi dibandingkan berdampingan dengan cara HEC-HMS atau hasil software lain.</div>
 <h3 class="mt">A. Cara HEC-HMS (data awal sama)</h3>
 <div class="g"><div class="fld"><label for="pbtr">Transform (HSS)</label><select id="pbtr"><option value="S">SCS</option><option value="N">Snyder</option></select></div>
 <div class="fld"><label for="pbdt">Langkah waktu Δt</label><select id="pbdt"><option value="auto">Otomatis</option>${[60,30,15,10,5].map(m=>`<option value="${m}">${m} menit</option>`).join('')}</select></div></div>
 ${bagA(L,T)}
 <h3 class="mt">B. Hasil software lain</h3>${bagB(T,Q)}
 <details class="mt" id="pbtold"><summary>Batas toleransi</summary><div class="g mt"><div class="fld"><label for="pbt1">Layak bila selisih ≤ (%)</label><input id="pbt1" type="number" step="0.5" min="0" value="5"></div>
 <div class="fld"><label for="pbt2">Perlu dicek bila selisih ≤ (%)</label><input id="pbt2" type="number" step="0.5" min="0" value="10"></div>
 <div class="fld"><label for="pbnse">Hidrograf layak bila NSE ≥</label><input id="pbnse" type="number" step="0.05" min="0" max="1" value="0.75"></div>
 <div class="fld"><label for="pbpb">dan |PBIAS| ≤ (%)</label><input id="pbpb" type="number" step="1" min="0" value="10"></div></div>
 <div class="sm">NSE dan PBIAS mengikuti Moriasi dkk. (2007): NSE &gt; 0,75 dan |PBIAS| &lt; 10% sangat baik; NSE &gt; 0,50 dan |PBIAS| &lt; 25% memuaskan (Perlu dicek). Waktu puncak dianggap sama bila bergeser ≤ 1 jam.</div></details>
 <input type="hidden" id="pbdata" value="${esc(JSON.stringify(PB))}">`}
// ---------- gambar ulang, simpan, peristiwa ----------
const KEEP=['pbtr','pbdt','pbt1','pbt2','pbnse','pbpb','pbnm','pbj','pbk','pbT','pbo','pbtx'];
let TM=0;function re(now){clearTimeout(TM);const go=()=>{const el=$('pbbox');if(!el||!el.isConnected)return;const keep={};KEEP.forEach(id=>{const e=$(id);if(e)keep[id]=e.value});const op={};el.querySelectorAll('details[id]').forEach(d=>op[d.id]=d.open);const af=document.activeElement,fo=af&&el.contains(af)?af.id:'';
 try{el.innerHTML=kartu()}catch(err){console.error(err);return}KEEP.forEach(id=>{const e=$(id);if(e&&keep[id]!==undefined&&(e.tagName!=='SELECT'||[...e.options].some(o=>o.value===keep[id])))e.value=keep[id]});
 Object.keys(op).forEach(k=>{const d=$(k);if(d)d.open=op[k]});jenis();const n=fo&&$(fo);if(n)n.focus({preventScroll:true})};if(now)go();else TM=setTimeout(go,250)}
function jenis(){const j=($('pbj')||{}).value;document.querySelectorAll('#pbbox .pbh').forEach(x=>x.style.display=j==='H'?'':'none');const k=$('pbk');if(k)k.closest('.fld').style.display=j==='R'?'none':''}
function simpan(){const h=$('pbdata');if(h){h.value=JSON.stringify(PB);h.dispatchEvent(new Event('input',{bubbles:true}))}}
const say=t=>{const s=$('pbst');if(s)s.textContent=t};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pbbox button');if(!b)return;
 if(b.id==='pbrun'){PB.hms=1;simpan();re(1);return}
 if(b.id==='pboff'){PB.hms=0;simpan();re(1);return}
 if(b.id==='pbcontoh'){const j=($('pbj')||{}).value;$('pbnm').value='Excel HEC-HMS Way Apu (Banjir Rencana SCS - HMS Param v6)';if(j==='H'){$('pbj').value='Q'}
  $('pbtx').value=($('pbj').value==='R')?'2\t96.3\n100\t193.0\n1000\t221.9':'2\t710\n100\t2032\n1000\t2451';jenis();say('Contoh terisi. Tekan Tambahkan.');return}
 if(b.id==='pbadd'){const tx=String(($('pbtx')||{}).value||'');if(!tx.trim()){say('Tempel tabel atau unggah berkas dulu.');return}if(tx.length>MAXTX){say('Data terlalu panjang.');return}
  const j=$('pbj').value,ent={id:Date.now().toString(36),nm:String($('pbnm').value||'').trim().slice(0,60)||'Software lain',j,k:j==='R'?'S':$('pbk').value,T:j==='H'?($('pbT').value==='PMF'?'PMF':+$('pbT').value):null,o:j==='H'?+$('pbo').value||0:0,tx};
  const U=urai(Object.assign({},ent,{o:0}));if(j==='H'?U.x.length<3:!U.rows.length){say('Tabel tidak terbaca. Periksa format.');return}
  // disimpan dalam bentuk ringkas (angka hasil baca), bukan teks asli, agar data pekerjaan tetap kecil
  ent.tx=j==='H'?U.x.map((x,i)=>+x.toFixed(4)+'\t'+ +U.y[i].toFixed(4)).join('\n'):U.rows.map(o=>[o.T,o.v].concat(isFinite(o.t)?[o.t]:[]).join('\t')).join('\n');
  if(JSON.stringify(PB).length+ent.tx.length>300000){say('Data pembanding sudah terlalu banyak. Hapus sebagian dulu.');return}
  PB.e.push(ent);simpan();$('pbtx').value='';re(1);return}
 if(b.id==='pbhmsadd'){const L=LAST;let H;try{H=hmsAll(L)}catch(_){H=null}if(!H)return;const dt=H.dtm;
  PB.e.push({id:Date.now().toString(36),nm:'Cara HEC-HMS (Δt '+dt+' menit, '+HSN[H.k]+')',j:'Q',k:H.k,T:null,o:0,tx:H.rows.filter(r=>r.T!=='PMF').map(r=>[r.T,r.qh.toFixed(2),r.th.toFixed(2)].join('\t')).join('\n')});simpan();re(1);return}
 if(b.dataset.pbdel!==undefined){PB.e.splice(+b.dataset.pbdel,1);simpan();re(1)}});
document.addEventListener('change',async e=>{const t=e.target;if(!t||!t.closest||!t.closest('#pbbox'))return;
 if(t.id==='pbdata'){try{const o=JSON.parse(t.value||'{}');PB.e=Array.isArray(o.e)?o.e.filter(x=>x&&JN[x.j]&&typeof x.tx==='string').slice(0,30):[];PB.hms=o.hms?1:0}catch(_){}re();return}
 if(t.id==='pbj'){jenis();return}
 if(t.id==='pbfile'){const fl=t.files&&t.files[0];if(!fl)return;try{let tx;if(/\.xlsx?$/i.test(fl.name)){if(typeof XLSX==='undefined'){say('Pustaka Excel belum dimuat, coba lagi sebentar.');return}const wb=XLSX.read(await fl.arrayBuffer(),{type:'array'});tx=XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]],{FS:'\t',blankrows:false})}else tx=await fl.text();
  $('pbtx').value=tx.slice(0,MAXTX);if(!$('pbnm').value)$('pbnm').value=fl.name.replace(/\.[^.]+$/,'').slice(0,60);say('Berkas terbaca. Tekan Tambahkan.')}catch(err){say('Berkas gagal dibaca.')}t.value='';return}
 // ditunda sebentar: bila langsung digambar ulang, isian berikutnya yang baru diketuk hilang sebelum sempat diketik
 if(['pbtr','pbdt','pbt1','pbt2','pbnse','pbpb'].includes(t.id))re()});
(function mount(){const o=$('out');if(!o)return;const put=()=>{if($('pbbox'))return;const h=$('hmsbox');if(h)h.insertAdjacentHTML('afterend','<div class="card" id="pbbox"></div>');else (o.parentNode||o).insertAdjacentHTML('beforeend','<div class="card" id="pbbox"></div>')};put();re(1);
 new MutationObserver(()=>{put();re()}).observe(o,{childList:true})})();
// ringkasan untuk Excel analisa (lembar Pemeriksaan): baris per kala ulang (aplikasi vs pembanding) dan ukuran hidrograf
function ringkas(){const L=typeof LAST!=='undefined'?LAST:null;if(!L||!L.uhS||(!PB.hms&&!PB.e.length))return null;const Q=qA(),rows=[],hid=[];
 if(PB.hms){try{const H=hmsAll(L);H.rows.forEach(r=>rows.push({src:'Cara HEC-HMS (Δt '+H.dtm+' menit), Qp HSS '+HSN[H.k]+' (m³/s)',T:r.T==='PMF'?'PMF':r.T,a:r.qa,b:r.qh}))}catch(_){}}
 PB.e.forEach(e=>{const k=e.k||'S';if(e.j!=='H'){urai(e).rows.forEach(o=>{const[a]=nilaiApp(Q,o.T,e.j,k);rows.push({src:e.nm+(e.j==='R'?', hujan rancangan (mm)':', Qp HSS '+HSN[k]+' (m³/s)'),T:o.T,a,b:o.v})});return}
  const U=urai(e),cm=cmpH(appSeri(e.T,k),U.x,U.y);if(cm)hid.push({src:e.nm+', hidrograf '+tTxt(e.T)+', HSS '+HSN[k],qa:cm.qa,qb:cm.qb,ta:cm.ta,tb:cm.tb,va:cm.va,vb:cm.vb,nse:cm.nse,pb:cm.pb})});
 return{tol:tol(),rows,hid}}
window.HidroPembanding={ringkas,state:()=>PB,hmsAll:()=>typeof LAST!=='undefined'&&LAST?hmsAll(LAST):null,urai,cmpH,num};
})();
