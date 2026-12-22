// Uji satu debit di semua tempat: penelusuran waduk (8.1), banjir desain (8.2), Ruang publikasi, kartu pembanding (5.6, 6.1, 6.4), Excel,
// dan kalibrasi (7.1) memakai model yang sama dengan tab 5, baik saat DAS dibagi sub-DAS maupun DAS utuh.
// Acuan: tabel semua kala ulang tab 5, dan hitungan terpisah di berkas ini (SCS-CN, konvolusi, Muskingum ditulis ulang, tidak memakai fungsi aplikasi).
const {chromium}=require('playwright');const ExcelJS=require('../../www/lib/exceljs.min.js');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const rel=(a,b)=>Math.abs(a-b)/Math.max(1e-9,Math.abs(b)),maks=q=>Math.max(...q);
// ---- hitungan terpisah ----
function peCN(P,CN,lam=0.2){const S=25400/CN-254;let c=0,l=0;return P.map(p=>{c+=p;const q=c>lam*S?(c-lam*S)**2/(c+(1-lam)*S):0,d=q-l;l=q;return d})}
function konv(pe,u,n){const q=Array(n).fill(0);for(let t=0;t<n;t++)for(let i=0;i<pe.length&&i<=t;i++)q[t]+=pe[i]*(u[t-i]||0);return q}
// Muskingum (Chow dkk. 1988 pers. 8.4.7–8.4.10), ruas dibagi agar 2KX/n ≤ Δt = 1 jam
function rute(I,K,X){if(!(K>0))return I;const m=Math.max(1,Math.ceil(2*K*X-1e-9)),k=K/m;let x=X;if(1>2*k*(1-x))x=Math.max(0,1-1/(2*k));const D=2*k*(1-x)+1;let q=I;
 for(let s=0;s<m;s++){const o=[q[0]];for(let t=1;t<q.length;t++)o[t]=((1-2*k*x)*q[t]+(1+2*k*x)*q[t-1]+(2*k*(1-x)-1)*o[t-1])/D;q=o}return q}
const gabung=(sub,n,Qb)=>{const T=Array(n).fill(Qb);sub.forEach(s=>rute(konv(s.pe,s.u,n),s.K,s.X).forEach((v,t)=>T[t]+=v));return T};
const HUJAN=[0,2,8,20,35,18,9,4,1,...Array(26).fill(0)];
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async()=>{const c=await br.newContext({viewport:{width:1300,height:900}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');
   window.jeda=(t=700)=>new Promise(r=>setTimeout(r,t));
   window.ubah=async(o,t)=>{for(const id in o){const e=document.getElementById(id);e.value=o[id];e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}await jeda(t)};
   window.angka=s=>+String(s).replace(/\./g,'').replace(',','.');
   window.WADUK={rvtab:'100 0\n110 5\n120 20\n130 60\n150 300',rvc:'115',rvb:'50'};
   window.empat=()=>{const K=['S','N','I','K'],Q=qAll(LAST),d=HidroPublik.detailHasil();return{Q:Q.map(q=>({T:q.T,v:K.map(k=>q[k])})),pub:d.qT.map(q=>({T:q.T,v:K.map(k=>q[k]),Pe:q.Pe})),Pe:Q.map(q=>q.Pe),
    bend:Q.map(q=>K.map(k=>{if(q.T!=='PMF'&&q.T%1)return null;const r=HidroBendungan.inflow(q.T==='PMF'?'PMF':'Q'+q.T,k);return r?Math.max(...r.q):null})),
    p1:HidroPasangan.hitung().rows.map(r=>r.Q1),sn:snRun(LAST,K)({}),m:K.map(k=>LAST['m'+k]),sd:LAST.sd?LAST.sd.n:0,lump:LAST.lump&&LAST.lump.mS}};
   window.waduk=async()=>{const o={};for(const k of ['S','N','I','K']){HidroHss.isi('rv',k);rvShow();o[k]=[...document.querySelectorAll('#rvres table tr')].slice(1).map(t=>angka(t.cells[1].textContent))}HidroHss.isi('rv','S');rvShow();return o}});
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=()=>pg.waitForFunction(()=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||!LAST||!LAST.sd||!window.HidroPublik||!window.HidroProyek||!HidroProyek.current()||c.contains('booting')||c.contains('restoring')||document.getElementById('skel')||!document.getElementById('pmbox');if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>1500},null,{timeout:90000});
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&LAST.sd&&window.HidroPublik&&document.getElementById('pmbox'),null,{timeout:90000});await sleep(1500);return pg};
 const samaTabel=(nm,o,W)=>{const K=['S','N','I','K'];
  cek(nm+': tabel penelusuran waduk = tabel debit tab 5 untuk semua kala ulang, PMF, dan 4 HSS',K.every((k,j)=>W[k].length===o.Q.length&&W[k].every((v,i)=>Math.abs(v-o.Q[i].v[j])<=.051)),[W.S,o.Q.map(q=>q.v[0])]);
  cek(nm+': banjir desain bendungan (Q… dan PMF) = tab 5',o.bend.every((r,i)=>r.every((v,j)=>v===null||rel(v,o.Q[i].v[j])<1e-9)));
  cek(nm+': rincian Ruang publikasi = tab 5, termasuk hujan efektif',o.pub.length>=8&&o.pub.every(p=>{const i=o.Q.findIndex(q=>q.T===p.T);return p.v.every((v,j)=>Math.abs(v-o.Q[i].v[j])<=.051)&&Math.abs(p.Pe-o.Pe[i])<=.051}),o.pub);
  cek(nm+': pasangan 1 (5.6) dan nilai dasar sensitivitas (6.1) = tab 5',o.p1.every((v,i)=>rel(v,o.Q[i].v[0])<1e-9)&&o.sn.every((v,j)=>rel(v,o.m[j])<1e-9),[o.sn,o.m])};

 const banding=(async()=>{const pg=await buka();const o=await pg.evaluate(async()=>{await ubah(WADUK,500);return Object.assign(empat(),{W:await waduk()})});
  cek('Way Apu T 2 tahun: 518,9 m³/s per sub-DAS, DAS utuh 636,7 m³/s',Math.abs(o.m[0]-518.94)<.05&&Math.abs(o.lump-636.7)<.05,[o.m,o.lump]);samaTabel('17 sub-DAS',o,o.W);
  // pasangan 2 dengan hitungan terpisah
  const p=await pg.evaluate(()=>{const H=HidroPasangan.hitung(),L=LAST;return H.rows.map(r=>({T:r.T,Q2:r.Q2,Qb:L.Qb,sub:L.sd.sub.map((s,i)=>({pe:HidroPasangan.gaPe(r.P0,r.se),u:snyHms(s.r.A,.6*s.U.tc,H.cp).u,K:s.r.Lr/(3.6*SB.v),X:s.r.X}))}))});
  cek('pasangan 2 per sub-DAS = konvolusi dan Muskingum terpisah',p.every(r=>rel(maks(gabung(r.sub,200,r.Qb)),r.Q2)<1e-6),p.map(r=>[r.T,r.Q2,maks(gabung(r.sub,200,r.Qb))]));
  // sensitivitas = tab 5 dengan isian yang benar-benar diubah
  const s=await pg.evaluate(async()=>{const K=['S','N','I','K'],R=snRun(LAST,K),a={ka:R({kA:3}),td:R({Td:8}),cn:R({},null,5),hy:R({hy:'scs2'})},m=()=>K.map(k=>LAST['m'+k]),b={};
   await ubah({iKa:'3'});b.ka=m();await ubah({iKa:'2',iTd:'8'});b.td=m();await ubah({iTd:'6',iCN:'80'});b.cn=m();await ubah({iCN:'75',iHy:'scs2'});b.hy=m();await ubah({iHy:'td'});return{a,b}});
  cek('sensitivitas 6.1 (α, durasi, CN + 5, pola SCS II) = tab 5 dengan isian diubah',Object.keys(s.a).every(k=>s.a[k].every((v,j)=>rel(v,s.b[k][j])<1e-6)),s);
  // hujan efektif lain: φ = 0 berarti semua hujan menjadi limpasan, sama dengan CN 100
  const h=await pg.evaluate(async()=>{const baris=()=>[...document.querySelectorAll('#khbox .sc tr')].slice(1).map(t=>[...t.cells].slice(1).map(c=>angka(c.textContent)));const a0=baris();await ubah({khm:'phi',khphi:'0'},400);const a=baris();await ubah({iCN:'100'},900);const b=['S','N','I','K'].map(k=>LAST['m'+k]);await ubah({iCN:'75'},900);return{utama:a0[0],a:a[1],b,m:['S','N','I','K'].map(k=>LAST['m'+k])}});
  cek('kartu pembanding hujan efektif: baris hasil utama = tab 5; φ = 0 sama dengan CN 100',h.utama.every((v,j)=>Math.abs(v-h.m[j])<=.051)&&h.a.every((v,j)=>Math.abs(v-h.b[j])<=.051),h);
  // Excel: debit desain paling atas
  await pg.addScriptTag({url:'js/excel-analisa.js'});const b64=await pg.evaluate(async()=>{let b;await HidroExcel.ekspor(async(_,x)=>{b=x});return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(b)})});
  const wb=new ExcelJS.Workbook();await wb.xlsx.load(Buffer.from(b64,'base64'));const w=wb.getWorksheet('Ringkasan');
  cek('Excel, lembar Ringkasan: debit desain tab 5 di paling atas, DAS utuh sebagai pembanding',/desain/.test(w.getCell('A4').value)&&Math.abs(w.getCell('B5').value-518.94)<.05&&/utuh/.test(w.getCell('A12').value)&&Math.abs(w.getCell('C25').value-636.7)<.05,[w.getCell('A4').value,w.getCell('B5').value,w.getCell('A12').value,w.getCell('A25').value,w.getCell('C25').value]);
  // DAS utuh: hanya satu sub-DAS yang ikut
  const u=await pg.evaluate(async()=>{const s=PG.polys.map(p=>p.on);PG.polys.forEach((p,i)=>{p.on=i===0});SB.rows=null;calc();await jeda();const o=Object.assign(empat(),{W:await waduk()});PG.polys.forEach((p,i)=>{p.on=s[i]});return o});
  cek('tanpa sub-DAS: model DAS utuh, 636,7 m³/s',u.sd===0&&Math.abs(u.m[0]-636.7)<.05,[u.sd,u.m]);samaTabel('DAS utuh',u,u.W)})();

 const kalibrasi=(async()=>{const pg=await buka();await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Uji kalibrasi',meta:{data:'contoh'}})})]);await pg.siap();
  const chip=()=>pg.evaluate(async()=>{const tab=async i=>{document.querySelector(`#nv button[data-i="${i}"]`).click();await jeda(900)};await tab(9);const l8=[...document.querySelectorAll('#flow .fch *')].map(e=>e.textContent).filter(t=>/Langkah 7/.test(t))[0]||'';await tab(8);const s8=document.getElementById('sub').innerText;await tab(2);
   return{l8,s8,frp:(document.querySelector('#flow .frp')||{}).textContent||'',mS:LAST.mS,cn:HidroCnKartu.nilai(),tc:LAST.tc}});
  const a=await chip();cek('sebelum kalibrasi: label belum dikalibrasi',/belum dikalibrasi/.test(a.l8)&&/Belum dikalibrasi/.test(a.s8)&&!/terkalibrasi/.test(a.frp),a);
  // kejadian buatan dari hitungan terpisah: CN 82, tc tiap sub-DAS × 1,4, aliran dasar 12 m³/s
  const D=await pg.evaluate(()=>LAST.sd.sub.map(s=>({u:uhBuild(Object.assign({},s.p,{tcm:'man',tcman:s.U.tc*1.4})).S,K:s.r.Lr/(3.6*SB.v),X:s.r.X}))),obs=cn=>gabung(D.map(s=>({...s,pe:peCN(HUJAN,cn)})),HUJAN.length,12);
  const teks=q=>HUJAN.map((p,i)=>[i+1,p,q[i].toFixed(4)].join('\t')).join('\n'),Q82=obs(82);
  const b=await pg.evaluate(async t=>{await ubah({kv1:t});const ev=kvGetEv('kv1'),sim=kvSim(ev,82,1.4,12).q,F=kvCepat(ev,12),d=Math.max(...F(77,1.15).map((v,i)=>Math.abs(v-kvSim(ev,77,1.15,12).q[i])));const t0=performance.now();document.getElementById('kvrun').click();while(KV.cn==null)await jeda(50);return{sim,d,ms:performance.now()-t0,cn:KV.cn,kt:KV.kt}},teks(Q82));
  cek('simulasi kejadian memakai model sub-DAS = hitungan terpisah (±0,01 m³/s)',b.sim.every((v,i)=>Math.abs(v-Q82[i])<.01),[maks(b.sim),maks(Q82)]);
  cek('cara cepat pencarian = hitungan penuh',b.d<1e-9,b.d);cek('kalibrasi menemukan CN 82 dan kT 1,4',Math.abs(b.cn-82)<.06&&Math.abs(b.kt-1.4)<.005,b);
  const c=await chip();cek('hasil kalibrasi yang belum dipakai tidak disebut terkalibrasi; debit tab 5 tetap',/belum dipakai/.test(c.l8)&&/Belum dikalibrasi/.test(c.s8)&&!/terkalibrasi/.test(c.frp)&&c.mS===a.mS,c);
  const d=await pg.evaluate(async()=>{const ev=kvGetEv('kv1'),q=kvSim(ev,KV.cn,KV.kt,12).q;document.getElementById('kvuse').click();await jeda(1200);const r=kvSim(ev,LAST.CN,1,12).q;return{beda:Math.max(...q.map((v,i)=>Math.abs(v-r[i]))),apl:!!document.getElementById('kvapl')}});
  const e=await chip();cek('setelah dipakai: tab 5 menghasilkan hidrograf yang sama dengan hasil kalibrasi',d.beda<.5&&d.apl,d);
  cek('setelah dipakai: semua label menyebut terkalibrasi',/HSS SCS terkalibrasi, CN 82,0, kT 1,40/.test(e.l8)&&/HSS terkalibrasi/.test(e.s8)&&/terkalibrasi/.test(e.frp),e);
  await pg.evaluate(()=>HidroProyek.save());await pg.reload();await sleep(800);await pg.siap();const g=await chip();cek('dibuka lagi: debit dan label tetap',Math.abs(g.mS-e.mS)<1e-6&&g.l8===e.l8&&/terkalibrasi/.test(g.frp),[e,g]);
  await pg.evaluate(()=>ubah({iCN:'75'},1000));const h=await chip();cek('CN diganti sendiri: label terkalibrasi hilang',!/terkalibrasi,/.test(h.l8)&&!/terkalibrasi/.test(h.frp),h);
  // CN berbeda tiap sub-DAS: semuanya digeser sama besar dan benar-benar masuk ke tab 5
  const k=await pg.evaluate(async()=>{await ubah({iTc:'kir'});SB.rows.forEach((r,i)=>HidroCnSub.isi(r,i,68+i));sbRe();await jeda();calc();const ev=kvGetEv('kv1'),c0=LAST.sd.sub.map(s=>s.r.CN);KV.cn=79;KV.kt=1.2;const q=kvSim(ev,79,1.2,12).q;kvShow();document.getElementById('kvuse').click();await jeda(1200);
   const r=kvSim(ev,LAST.CN,1,12).q;return{c0,c1:LAST.sd.sub.map(s=>s.r.CN),iCN:LAST.CN,beda:Math.max(...q.map((v,i)=>Math.abs(v-r[i])))}});
  cek('CN-sub-DAS: tiap CN digeser +4, hidrograf tab 5 = hasil kalibrasi',k.iCN===79&&k.c1.every((v,i)=>Math.abs(v-k.c0[i]-4)<1e-9)&&k.beda<.01,k)})();
 for(const x of [banding,kalibrasi])try{await x}catch(e){cek('uji berjalan sampai selesai',false,e.message)}
 cek('tanpa galat halaman',!err.length,err);console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
