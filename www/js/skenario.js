// ===== Skenario otomatis (tab 6 Analisis lanjutan, sesudah Uji sensitivitas) =====
// Menjalankan banyak skenario sekaligus: kala ulang × kondisi CN (AMC I/II/III) × durasi hujan × pola hujan × HSS,
// lalu membandingkan Qp, waktu puncak, dan volume limpasan langsung dalam satu tabel dan grafik.
// Rumus sama dengan tab 5 (hyCalc, ordinat HSS LAST.uh*, aliran dasar qbTot, model sub-DAS sdRun), dihitung pada salinan
// parameter: isian dan hasil tab 5 tidak diubah. Skenario yang sama dengan tab 5 ditandai dan nilainya harus identik.
// Hitungan dibagi per potongan ±25 ms (setTimeout) agar layar HP tidak macet; ada tombol Batal.
(function(){
'use strict';
const $=id=>document.getElementById(id),T=(s,v)=>window.T?window.T(s,v):s;
const MAKS=1000;// batas kombinasi; diukur di HP kelas bawah (CPU ×6 lebih lambat), lihat tools/uji_skenario.js
const HSS=[['S','SCS'],['N','Snyder'],['I','ITB'],['K','Nakayasu'],['G','Gama I']];
const MOD=[['sd','Sub-DAS (Muskingum)'],['lu','DAS utuh (CN rata-rata)']];
const AMC=[['I','AMC I (kering)'],['II','AMC II (normal)'],['III','AMC III (basah)']];
const TDFIX=['tani','scs1','scs1a','scs2','scs3','psa48','psa72'];// pola berdurasi tetap: isian durasi tidak berpengaruh
const BARIS=24;// baris tabel yang digambar sebelum 'Tampilkan semua' (960 baris sekaligus ±1,6 s di HP lambat)
const SK={semua:false,sel:null,res:null,L:null,gL:null,sig:'',jalan:null,batal:false,urut:'no',pilih:-1,g:null,prog:0,tot:0};
const g=(v,d=0)=>isFinite(v)?f(v,d):'-',tLbl=t=>t==='PMF'?'PMF':f(t,t%1?2:0)+' th';
const itb=()=>'ITB-'+((typeof LAST!=='undefined'&&LAST&&LAST.itV)||'1'),hssNm=k=>k==='I'?itb():(HSS.find(h=>h[0]===k)||[,k])[1];
function polaList(){const s=$('iHy');return s?[...s.options].map(o=>[o.value,o.textContent]):[['td','Mononobe + ABM']]}
function polaNm(h){const p=polaList().find(x=>x[0]===h);return p?p[1]:h}
function modTab5(L){return L&&L.sd?'sd':'lu'}
function modList(L){return L&&L.sd?MOD:MOD.filter(m=>m[0]==='lu')}
function amcTab5(L){return L&&L.isPMF?($('iPa')&&$('iPa').value==='2'?'II':'III'):'II'}
function cnAmc(cn,a){return a==='I'?cn1(cn):a==='III'?cn3(cn):cn}
function gama(){try{if(!window.HidroGama||!HidroGama.par)return null;const G=HidroGama.hitung(HidroGama.par());return G&&G.uh&&G.uh.length>1?G:null}catch(_){return null}}
function tdKritis(){try{const D=typeof tdData==='function'?tdData():null;return D&&D.rec>0?D.rec:null}catch(_){return null}}
// daftar kala ulang: hujan rencana tab 4 (metode terpilih) × ARF, ditambah PMF bila PMP tersedia
function kalaList(L){const out=[];R.T.forEach((t,i)=>{const p=pq(L.met,i)*arfK(0,t);if(isFinite(p))out.push({t,p})});
 try{const pp=pmpArea()*arfK(1);if(isFinite(pp))out.push({t:'PMF',p:pp})}catch(_){}return out}
function bawaan(L){const kr=tdKritis();return{m:[modTab5(L)],gM:modTab5(L),t:kalaList(L).map(o=>String(o.t)),a:[amcTab5(L)],d:[...new Set([L.Td,kr].filter(x=>x>0))],h:[L.hy],s:['S','N','I','K'],gA:amcTab5(L),gD:L.Td,gH:L.hy}}
function rapikan(S,L){const B=bawaan(L),arr=(v,d)=>Array.isArray(v)?v:d;S=Object.assign({},B,S||{});S.t=arr(S.t,B.t).map(String);S.m=arr(S.m,B.m).filter(m=>modList(L).some(x=>x[0]===m));S.a=arr(S.a,B.a).filter(a=>AMC.some(x=>x[0]===a));S.d=arr(S.d,B.d).map(Number).filter(d=>d>=1&&d<=24);S.h=arr(S.h,B.h);S.s=arr(S.s,B.s).filter(k=>HSS.some(x=>x[0]===k));return S}
// kelompok hitung (satu hujan efektif per kelompok, lalu semua HSS terpilih)
function kelompok(L,S){const K=kalaList(L).filter(o=>S.t.includes(String(o.t))),out=[];
 S.m.forEach(m=>K.forEach(k=>S.a.forEach(a=>S.h.forEach(h=>{const ds=TDFIX.includes(h)?[null]:S.d;ds.forEach(d=>out.push({m,T:k.t,P:k.p,a,h,d}))}))));return out}
function kunciKel(o,keys){return keys.filter(k=>k!=='G'||o.m==='lu')}
function jumlah(L,S){const keys=S.s.filter(k=>k!=='G'||gama());return kelompok(L,S).reduce((a,o)=>a+kunciKel(o,keys).length,0)}
function pk(q){let m=-Infinity,t=0;for(let i=0;i<q.length;i++)if(q[i]>m){m=q[i];t=i}return[m,t]}
function conv(pe,uh){const n=pe.length+uh.length,q=new Array(n).fill(0);pe.forEach((v,i)=>{for(let k=1;k<uh.length&&i+k<n;k++)q[i+k]+=v*uh[k]});return q}
// satu kelompok → hasil per HSS. Rumus sama dengan qAll/durKritis (hidrograf.js, durasi-hujan.js).
function hitungKel(L,G,o,keys){const Td=o.d||L.Td,cn=cnAmc(L.CN,o.a),Z=hyCalc(o.P,Td,o.h,cn,o.T),pe=Z.H.map(h=>h.Pe),pTot=Z.H.reduce((a,h)=>a+h.P,0),dur=Z.H.length,res=[];
 keys=kunciKel(o,keys);const sdK=keys.filter(k=>k!=='G');let SD=null;
 if(o.m==='sd'&&L.sd&&typeof sdRun==='function'&&sdK.length){try{SD=sdRun(Object.assign({},L.sd.base,{Td,hy:o.h}),sbRows(),o.P,o.a==='III'?'III!':o.a,o.T,sdK)}catch(err){console.error(err);SD=null}}
 keys.forEach(k=>{let qd,Pe=Z.Pe,sd=false;
  if(k==='G'){if(!G)return;qd=conv(pe,G.uh)}
  else if(SD){qd=SD.q[k].qd;Pe=SD.Pe;sd=true}
  else{const u=L['uh'+k];if(!u)return;qd=conv(pe,u)}
  const q=qbTot(qd,L.QB),[m,t]=pk(q),vol=qd.reduce((a,v)=>a+v,0)*3600/1e6;
  res.push({m:o.m,T:o.T,a:o.a,cn:sd&&SD?null:cn,d:o.d,dur,h:o.h,k,P:pTot,Pe,qp:m,tp:t,vol,q,sd})});return res}
function cocokTab5(L,r){return r.m===modTab5(L)&&String(r.T)===String(L.isPMF?'PMF':L.Tk)&&r.a===amcTab5(L)&&r.h===L.hy&&(r.d===null||r.d===L.Td)&&r.k!=='G'}
function simpanSel(){const h=$('skdata');if(h&&SK.sel)h.value=JSON.stringify(SK.sel)}
function sig(L,S){const G=gama();return JSON.stringify([S.m,S.t,S.a,S.d,S.h,S.s,G?G.uh.length+'|'+G.QPn:0])}
// ---------- tampilan ----------
function chip(nm,v,on,lbl,extra){return `<label class="skc${on?' on':''}"><input type="checkbox" name="${nm}" value="${esc(String(v))}"${on?' checked':''}${extra||''}> <span>${lbl}</span></label>`}
function formHtml(L,S){const K=kalaList(L),kr=tdKritis(),G=gama(),ds=[...new Set([1,2,3,6,12,24,L.Td,...(kr?[kr]:[])])].sort((a,b)=>a-b),n=jumlah(L,S),lebih=n>MAKS;
 const ML=modList(L);
 return `<div class="skf">${ML.length>1?`<div class="skjd">Model DAS</div><div class="skw">${ML.map(([m,nm])=>chip('skm',m,S.m.includes(m),`<span>${nm}</span>`+(m===modTab5(L)?' <span>(tab 5)</span>':''))).join('')}</div>`:`<div class="sm">Model DAS: DAS utuh (belum ada ≥ 2 sub-DAS).</div>`}<div class="skjd">Kala ulang <button type="button" class="skx" data-skall="skt">semua</button> <button type="button" class="skx" data-sknone="skt">kosongkan</button></div><div class="skw">${K.map(o=>chip('skt',o.t,S.t.includes(String(o.t)),tLbl(o.t))).join('')}</div>
 <div class="skjd">Kondisi CN (AMC)</div><div class="skw">${AMC.map(([a,nm])=>chip('ska',a,S.a.includes(a),`<span>${nm}</span> <span>· CN ${g(cnAmc(L.CN,a),1)}</span>`)).join('')}</div>
 <div class="skjd">Durasi hujan (jam)</div><div class="skw">${ds.map(d=>chip('skd',d,S.d.includes(d),d+(d===kr?' <span>(kritis)</span>':'')+(d===L.Td?' <span>(tab 5)</span>':''))).join('')}</div>
 <div class="skjd">Pola hujan jam-jaman</div><div class="skw">${polaList().map(([h,nm])=>chip('skh',h,S.h.includes(h),`<span>${esc(nm)}</span>`+(h===L.hy?' <span>(tab 5)</span>':''))).join('')}</div>
 <div class="skjd">Metode HSS</div><div class="skw">${HSS.map(([k])=>chip('sks',k,S.s.includes(k),k==='G'&&!G?'Gama I (isi dulu kartu HSS Gama I)':k==='G'&&ML.length>1?'Gama I (DAS utuh)':hssNm(k),k==='G'&&!G?' disabled':'')).join('')}</div>
 <div class="skjm ${lebih?'w':'sm'}" id="skjm">${lebih?T('{n} kombinasi, melebihi batas {m}. Kurangi pilihan.',{n:n,m:MAKS}):T('{n} kombinasi',{n:n})}</div></div>`}
function hasilHtml(L){const R0=SK.res;if(!R0)return SK.jalan?`<div class="sm" id="skprog">${T('Menghitung {a} dari {b} kombinasi…',{a:SK.prog,b:SK.tot})} <button type="button" class="btn sg" id="skbatal">Batal</button></div>`:'';
 if(!R0.length)return `<div class="nt">Belum ada kombinasi. Centang paling sedikit satu pilihan di setiap baris.</div>`;
 const ok=R0.filter(r=>isFinite(r.qp)),mx=ok.reduce((a,r)=>!a||r.qp>a.qp?r:a,null),mn=ok.reduce((a,r)=>!a||r.qp<a.qp?r:a,null),b5=R0.filter(r=>r.base),
  nm=r=>[r.m==='sd'?'sub-DAS':'DAS utuh',tLbl(r.T),'AMC '+r.a,r.d===null?r.dur+' jam (tetap)':r.d+' jam',esc(polaNm(r.h)),hssNm(r.k)].map(x=>`<span>${x}</span>`).join(', '),
  sel=SK.pilih>=0&&SK.pilih<R0.length?SK.pilih:Math.max(0,R0.findIndex(r=>r.base));
 const idx=R0.map((r,i)=>i);if(SK.urut==='qd')idx.sort((a,b)=>R0[b].qp-R0[a].qp);else if(SK.urut==='qa')idx.sort((a,b)=>R0[a].qp-R0[b].qp);else if(SK.urut==='vd')idx.sort((a,b)=>R0[b].vol-R0[a].vol);
 const sel5=`<div class="sm mt">${R0.some(r=>r.sd)?'<span>Sub-DAS: CN per sub-DAS sesuai AMC, hidrograf tiap sub-DAS ditelusuri Muskingum lalu dijumlahkan (seperti tab 5).</span> ':''}${R0.some(r=>r.m==='lu')?'<span>DAS utuh: satu CN rata-rata tertimbang luas dan satu HSS untuk seluruh DAS.</span> ':''}${R0.some(r=>r.k==='G')?'<span>HSS Gama I hanya dihitung sebagai DAS utuh.</span>':''}</div>`;
 // grafik Qp vs kala ulang untuk satu kombinasi AMC, durasi, pola
 const S=SK.sel,gM=S.m.includes(S.gM)?S.gM:S.m[0],gA=S.a.includes(S.gA)?S.gA:S.a[0],gH=S.h.includes(S.gH)?S.gH:S.h[0],fix=TDFIX.includes(gH),gD=fix?null:(S.d.includes(+S.gD)?+S.gD:S.d[0]);
 const grp=R0.filter(r=>r.m===gM&&r.a===gA&&r.h===gH&&r.d===gD&&r.T!=='PMF'),Ts=[...new Set(grp.map(r=>r.T))].sort((a,b)=>a-b),ks=[...new Set(grp.map(r=>r.k))],cl={S:'c1',N:'c2',I:'c3',K:'c4',G:'tx'};
 const pmf=R0.filter(r=>r.m===gM&&r.a===gA&&r.h===gH&&r.d===gD&&r.T==='PMF');
 const g1=Ts.length>=2?chart({t:'Skenario: Qp vs kala ulang',mode:'log',xt:[1,2,5,10,25,50,100,200,500,1000],xl:'Kala ulang (tahun, skala log)',yl:'Debit puncak Qp (m³/s)',x:Ts,xp:'Kala ulang ',xf:v=>v+' tahun',u:' m³/s',
  s:ks.map(k=>({type:'line',c:cl[k],n:'HSS '+hssNm(k),y:Ts.map(t=>{const r=grp.find(x=>x.T===t&&x.k===k);return r?r.qp:NaN}),smooth:1})),cap:pmf.length?'PMF (tidak digambar): '+pmf.map(r=>hssNm(r.k)+' '+g(r.qp)+' m³/s').join(', ')+'.':''}):`<div class="sm">Grafik Qp vs kala ulang perlu paling sedikit 2 kala ulang (selain PMF).</div>`;
 const ps=R0[sel],sama=ps?R0.filter(r=>r.m===ps.m&&r.T===ps.T&&r.a===ps.a&&r.h===ps.h&&r.d===ps.d):[],nq=ps?Math.max(...sama.map(r=>r.q.length)):0;
 const g2=ps?chart({t:'Skenario: hidrograf',mode:'lin',xl:'Waktu (jam)',yl:'Debit Q (m³/s)',x:[...Array(nq).keys()],xp:'Jam ke-',u:' m³/s',s:sama.map(r=>({type:'line',c:cl[r.k],n:`${hssNm(r.k)} · Qp ${g(r.qp)} m³/s, jam ${r.tp}`,y:r.q.concat(new Array(nq-r.q.length).fill(r.q[r.q.length-1]||0)),smooth:1,pk:r===ps?1:0,dash:r===ps?'':'5 4'}))}):'';
 const opt=(arr,v)=>arr.map(([x,t])=>`<option value="${esc(String(x))}"${String(x)===String(v)?' selected':''}>${t}</option>`).join('');
 return `<div class="k mt"><div class="kmx"><b>${g(mx.qp)} m³/s</b><span><span>Qp terbesar:</span> ${nm(mx)}</span></div><div><b>${g(mn.qp)} m³/s</b><span><span>Qp terkecil:</span> ${nm(mn)}</span></div><div><b>${R0.length}</b><span>skenario dihitung</span></div></div>
 ${b5.length?`<div class="ok mt"><span>Baris bertanda ★ sama dengan tab 5:</span> ${b5.map(r=>`<span>${hssNm(r.k)} ${g(r.qp,1)} m³/s</span>`).join(', ')}</div>`:`<div class="sm mt">Kombinasi tab 5 tidak termasuk pilihan, jadi tidak ada baris ★.</div>`}
 ${beda(R0)}<h3 class="skh3">Grafik debit puncak vs kala ulang</h3><div class="g">${S.m.length>1?`<div class="fld"><label for="skgM">Model DAS</label><select id="skgM">${opt(MOD.filter(m=>S.m.includes(m[0])),gM)}</select></div>`:''}<div class="fld"><label for="skgA">Kondisi CN</label><select id="skgA">${opt(AMC.filter(a=>S.a.includes(a[0])),gA)}</select></div>
 <div class="fld"><label for="skgH">Pola hujan</label><select id="skgH">${opt(polaList().filter(p=>S.h.includes(p[0])),gH)}</select></div>
 ${fix?'':`<div class="fld"><label for="skgD">Durasi (jam)</label><select id="skgD">${opt(S.d.slice().sort((a,b)=>a-b).map(d=>[d,d+' jam']),gD)}</select></div>`}</div>${g1}
 <h3 class="skh3">Tabel semua skenario</h3><div class="g"><div class="fld"><label for="skurut">Urutkan</label><select id="skurut">${opt([['no','Urutan skenario'],['qd','Qp terbesar dulu'],['qa','Qp terkecil dulu'],['vd','Volume terbesar dulu']],SK.urut)}</select></div></div>
 <div class="sc mt"><table class="sktb"><tr><th>No</th><th>Model</th><th>Kala ulang</th><th>AMC (CN)</th><th>Durasi (jam)</th><th style="text-align:left">Pola hujan</th><th>HSS</th><th>P (mm)</th><th>Pe (mm)</th><th>Qp (m³/s)</th><th>Jam puncak</th><th>Volume (juta m³)</th></tr>
 ${(SK.semua?idx:idx.slice(0,BARIS)).map(i=>{const r=R0[i];return `<tr class="${r.base?'skb':''}${i===sel?' skp':''}"><td><button type="button" class="skn" data-skp="${i}" aria-label="Lihat hidrograf skenario ${i+1}">${i+1}${r.base?' ★':''}</button></td><td>${r.m==='sd'?'Sub-DAS':'DAS utuh'}</td><td>${tLbl(r.T)}</td><td>${r.a}${r.cn!==null?' ('+g(r.cn,1)+')':''}</td><td>${r.d===null?r.dur+' (tetap)':r.d}</td><td style="text-align:left">${esc(polaNm(r.h))}</td><td>${hssNm(r.k)}</td><td>${g(r.P,1)}</td><td>${g(r.Pe,1)}</td><td><b>${g(r.qp,1)}</b></td><td>${r.tp}</td><td>${g(r.vol,2)}</td></tr>`}).join('')}</table></div>
 <div class="mt">${idx.length>BARIS&&!SK.semua?`<button type="button" class="btn sg" id="sksemua">${T('Tampilkan semua ({n} baris)',{n:idx.length})}</button> `:''}<button type="button" class="btn sg" id="skcsv">${T('Unduh CSV semua skenario')}</button></div>${sel5}
 <h3 class="skh3">Hidrograf skenario ${sel+1}${ps&&ps.base?' ★':''}</h3><div class="sm">${ps?nm(ps):''}</div><div class="sm">Ketuk nomor di tabel untuk melihat skenario lain; garis putus-putus = HSS lain pada hujan yang sama.</div>${g2}
 <div class="sm mt"><span>Volume = volume limpasan langsung (tanpa aliran dasar).</span> <span class="notr">AMC I: CN<sub>I</sub> = 4,2CN/(10 − 0,058CN); AMC III: CN<sub>III</sub> = 23CN/(10 + 0,13CN) (Chow dkk., 1988).</span> <span>Rumus hujan efektif, HSS, aliran dasar, dan sub-DAS sama dengan tab 5; isian tab 5 tidak berubah.</span></div>`}
// selisih DAS utuh terhadap sub-DAS untuk skenario yang sama (kala ulang, AMC, durasi, pola, HSS)
function beda(R0){if(!R0.some(r=>r.m==='sd')||!R0.some(r=>r.m==='lu'))return '';const key=r=>[r.T,r.a,r.d,r.h,r.k].join('|'),sd={};R0.forEach(r=>{if(r.m==='sd')sd[key(r)]=r});
 const P=R0.filter(r=>r.m==='lu'&&sd[key(r)]).map(r=>{const s=sd[key(r)];return{T:r.T,k:r.k,a:r.a,d:r.d,h:r.h,qs:s.qp,ql:r.qp,dq:s.qp>0?(r.qp-s.qp)/s.qp*100:NaN,ps:s.Pe,pl:r.Pe,dv:s.vol>0?(r.vol-s.vol)/s.vol*100:NaN}}).filter(x=>isFinite(x.dq));if(!P.length)return '';
 const S=SK.sel,gA=S.a.includes(S.gA)?S.gA:S.a[0],gH=S.h.includes(S.gH)?S.gH:S.h[0],gD=TDFIX.includes(gH)?null:(S.d.includes(+S.gD)?+S.gD:S.d[0]),V=P.filter(x=>x.a===gA&&x.h===gH&&x.d===gD),dq=P.map(x=>x.dq);
 const Ts=[...new Set(V.map(x=>x.T))],ks=[...new Set(V.map(x=>x.k))];
 return `<h3 class="skh3">Selisih DAS utuh terhadap sub-DAS</h3><div class="sm"><span>Positif = DAS utuh lebih besar.</span> <span>Rentang selisih Qp semua skenario: ${g(Math.min(...dq),1)}% s.d. ${g(Math.max(...dq),1)}%.</span></div>
 <div class="sc mt"><table><tr><th>Kala ulang</th><th>Pe sub-DAS / DAS utuh (mm)</th>${ks.map(k=>`<th>Qp ${hssNm(k)} sub-DAS / DAS utuh (m³/s)</th><th>Δ Qp ${hssNm(k)} (%)</th>`).join('')}<th>Δ volume (%)</th></tr>
 ${Ts.map(t=>{const r=V.filter(x=>x.T===t),r0=r[0];return `<tr><td>${tLbl(t)}</td><td>${g(r0.ps,1)} / ${g(r0.pl,1)}</td>${ks.map(k=>{const x=r.find(y=>y.k===k);return x?`<td>${g(x.qs,1)} / ${g(x.ql,1)}</td><td>${x.dq>0?'+':''}${g(x.dq,1)}</td>`:'<td>-</td><td>-</td>'}).join('')}<td>${r0.dv>0?'+':''}${g(r0.dv,1)}</td></tr>`}).join('')}</table></div>
 <div class="sm"><span>Tabel ini memakai:</span> <span>AMC ${gA}</span>, <span>${esc(polaNm(gH))}</span>${gD?`, <span>durasi ${gD} jam</span>`:''} <span>(ubah di pilihan grafik di bawah).</span> <span>Selisih timbul karena rumus SCS-CN tidak linier (CN rata-rata ≠ rata-rata hujan efektif) dan karena DAS utuh tidak menelusuri waktu tempuh tiap sub-DAS.</span></div>`}
function kartu(){const L=typeof LAST!=='undefined'?LAST:null;if(!L||!L.uhS)return `<h2>Skenario otomatis</h2><div class="nt">Hidrograf tab 5 belum dapat dihitung.</div>`;
 SK.sel=rapikan(SK.sel,L);
 return `<h2>Skenario otomatis</h2><div class="sub">Banyak skenario dihitung sekaligus dengan rumus tab 5, lalu Qp dan volumenya dibandingkan. Pilihan di bawah tidak mengubah hasil tab 5.</div>
 <input type="hidden" id="skdata" value="${esc(JSON.stringify(SK.sel))}"><div id="skform">${formHtml(L,SK.sel)}</div><div id="skhasil">${hasilHtml(L)}</div>`}
function pasang(){let el=$('skbox');if(el)return el;const sn=$('snbox'),p=$('p11');if(!sn&&!p)return null;el=document.createElement('div');el.className='card';el.id='skbox';if(sn&&sn.parentNode)sn.after(el);else p.appendChild(el);return el}
function tampak(){const p=$('p11'),el=$('skbox');return !!(p&&el&&!p.classList.contains('hid')&&!(el.classList.contains('min')))}
function gambar(){const el=pasang();if(!el)return;const h2=el.querySelector('h2'),k=h2&&h2.dataset.k,stn=h2&&h2.querySelector('.stn');SK.gL=typeof LAST!=='undefined'?LAST:null;el.innerHTML=kartu();
 const nh=el.querySelector('h2');if(nh&&k)nh.dataset.k=k;if(nh&&stn)nh.insertAdjacentElement('afterbegin',stn)}
function gambarHasil(){const h=$('skhasil');if(!h){gambar();return}const L=LAST;h.innerHTML=hasilHtml(L)}
function gambarForm(){const h=$('skform'),L=LAST;if(!h||!L){gambar();return}SK.sel=rapikan(SK.sel,L);h.innerHTML=formHtml(L,SK.sel);simpanSel()}
// ---------- hitung bertahap ----------
function jalankan(){const L=typeof LAST!=='undefined'?LAST:null;if(!L||!L.uhS)return;SK.sel=rapikan(SK.sel,L);const S=SK.sel,s=sig(L,S);
 if((SK.res||SK.jalan)&&SK.L===L&&SK.sig===s)return;// sudah ada atau sedang dihitung untuk pilihan yang samaif(SK.jalan)SK.batal=true;
 const G=gama(),keys=S.s.filter(k=>k!=='G'||G),Kl=kelompok(L,S),n=Kl.reduce((a,o)=>a+kunciKel(o,keys).length,0);SK.res=null;SK.L=L;SK.sig=s;
 if(n>MAKS||!n||!keys.length){SK.res=n>MAKS?null:[];SK.jalan=null;gambarHasil();return}
 const out=[],job={};SK.jalan=job;SK.batal=false;SK.prog=0;SK.tot=n;let i=0;gambarHasil();
 const langkah=()=>{if(SK.jalan!==job)return;if(SK.batal){SK.jalan=null;SK.batal=false;SK.res=null;SK.sig='';const h=$('skhasil');if(h)h.innerHTML=`<div class="nt">Hitungan dibatalkan. <button type="button" class="btn" id="skulang">Hitung lagi</button></div>`;return}
  const t0=performance.now();while(i<Kl.length&&performance.now()-t0<25){try{hitungKel(L,G,Kl[i],keys).forEach(r=>{r.base=cocokTab5(L,r);out.push(r)})}catch(err){console.error('skenario',err)}i++}
  SK.prog=out.length;if(i<Kl.length){const p=$('skprog');if(p&&p.firstChild)p.firstChild.textContent=T('Menghitung {a} dari {b} kombinasi…',{a:SK.prog,b:SK.tot})+' ';setTimeout(langkah,0);return}
  SK.jalan=null;SK.res=out;SK.pilih=-1;SK.semua=false;gambarHasil()};setTimeout(langkah,0)}
// Digambar ulang hanya bila hasil tab 5 (LAST) berubah sejak gambar terakhir (SK.gL). Menggambar kartu memicu pengamat kelas
// di bawah yang memanggil nanti() lagi; tanpa SK.gL kartu yang belum dibuka menggambar dirinya terus-menerus.
let tm=0;function nanti(){clearTimeout(tm);tm=setTimeout(()=>{const L=typeof LAST!=='undefined'?LAST:null;if(!$('skbox')||(L&&SK.L!==L&&SK.gL!==L&&!SK.jalan))gambar();if(tampak())jalankan()},400)}
async function unduh(){const R0=SK.res;if(!R0||!window.HidroAlatGrafik)return;const n=(v,d)=>isFinite(v)?+v.toFixed(d):'';
 const rows=[['No','Model','Kala ulang','AMC','CN','Durasi (jam)','Pola hujan','HSS','P (mm)','Pe (mm)','Qp (m3/s)','Jam puncak','Volume limpasan langsung (juta m3)','Sama dengan tab 5'],
  ...R0.map((r,i)=>[i+1,r.m==='sd'?'Sub-DAS':'DAS utuh',r.T==='PMF'?'PMF':r.T,r.a,r.cn!==null?n(r.cn,1):'per sub-DAS',r.d===null?r.dur+' (tetap)':r.d,polaNm(r.h),hssNm(r.k),n(r.P,2),n(r.Pe,2),n(r.qp,3),r.tp,n(r.vol,4),r.base?'ya':''])];
 const blob=new Blob([HidroAlatGrafik.csv(rows)],{type:'text/csv'}),nm='skenario-otomatis.csv';
 try{if(window.HidroSimpan){await HidroSimpan.save({filename:nm,data:blob});return}}catch(err){console.error(err)}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nm;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
// ---------- kejadian ----------
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#skbox'))return;const S=SK.sel;if(!S)return;
 if(t.id==='skdata'){try{SK.sel=rapikan(JSON.parse(t.value),LAST)}catch(_){}gambarForm();SK.sig='';nanti();return}
 const map={skm:'m',skt:'t',ska:'a',skd:'d',skh:'h',sks:'s'}[t.name];
 if(map){const v=map==='d'?+t.value:t.value,a=S[map].filter(x=>String(x)!==String(v));if(t.checked)a.push(v);S[map]=a;const lb=t.closest('.skc');if(lb)lb.classList.toggle('on',t.checked);
  simpanSel();const n=jumlah(LAST,S),j=$('skjm');if(j){j.className='skjm '+(n>MAKS?'w':'sm');j.textContent=n>MAKS?T('{n} kombinasi, melebihi batas {m}. Kurangi pilihan.',{n:n,m:MAKS}):T('{n} kombinasi',{n:n})}SK.sig='';nanti();return}
 if(t.id==='skurut'){SK.urut=t.value;gambarHasil()}
 else if(['skgM','skgA','skgH','skgD'].includes(t.id)){S[{skgM:'gM',skgA:'gA',skgH:'gH',skgD:'gD'}[t.id]]=t.id==='skgD'?+t.value:t.value;simpanSel();gambarHasil()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#skbox button');if(!b)return;
 if(b.id==='skbatal'){SK.batal=true;return}if(b.id==='sksemua'){SK.semua=true;gambarHasil();return}if(b.id==='skcsv'){unduh();return}if(b.id==='skulang'){SK.sig='';jalankan();return}
 if(b.dataset.skp!==undefined){SK.pilih=+b.dataset.skp;gambarHasil();const h=$('skhasil'),h3=h&&[...h.querySelectorAll('h3')].pop();if(h3)h3.scrollIntoView({block:'nearest',behavior:'smooth'});return}
 const all=b.dataset.skall,none=b.dataset.sknone;if((all||none)&&SK.sel&&LAST){SK.sel.t=all?kalaList(LAST).map(o=>String(o.t)):[];gambarForm();SK.sig='';nanti()}});
function mulai(){if(!$('p11')){setTimeout(mulai,300);return}pasang();nanti();
 const o=$('out');if(o)new MutationObserver(nanti).observe(o,{childList:true});
 new MutationObserver(nanti).observe($('p11'),{attributes:true,attributeFilter:['class']});
 const el=$('skbox');if(el)new MutationObserver(ms=>{if(ms.some(m=>m.attributeName==='class'))nanti()}).observe(el,{attributes:true,attributeFilter:['class']});
 document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#gamabox')){SK.gL=null;nanti()}})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mulai);else mulai();
window.HidroSkenario={jalankan,kelompok,hitungKel,jumlah,MAKS,state:()=>SK,gambar};
})();
