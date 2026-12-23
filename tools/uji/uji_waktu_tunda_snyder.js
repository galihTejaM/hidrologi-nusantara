// Uji waktu tunda HSS Snyder (5.1, isian iTpN): pekerjaan baru dan contoh Way Apu memakai 0,6·tc (sama dengan SCS, Modul 2 BTB 2022 §4.3–4.4),
// pekerjaan yang disimpan sebelum ada pilihan ini tetap memakai Ct miliknya, dan Ct yang diisi lewat tombol atau kalibrasi langsung dipakai.
// Acuan: hitungan terpisah di berkas ini (Kirpich, HSS Snyder segitiga, SCS-CN, konvolusi, Muskingum), tidak memakai fungsi aplikasi.
const {chromium}=require('playwright');const {TMP}=require('./folder');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const rel=(a,b)=>Math.abs(a-b)/Math.max(1e-9,Math.abs(b)),maks=q=>Math.max(...q);
// ---- hitungan terpisah ----
const kirpich=(L,S)=>0.0195*(L*1000)**0.77*S**-0.385/60;
function snySegitiga(A,tp,Cp){const tpR=tp+0.25*(1-tp/5.5),Qp=0.278*Cp*A/tpR,Tp=tpR+0.5,Tb=2000*A/(3600*Qp),u=[];for(let k=0;k<=Math.ceil(Tb)+1;k++)u.push(k<=0||k>=Tb?0:k<=Tp?Qp*k/Tp:Qp*(Tb-k)/(Tb-Tp));const j=1000*A/3600/u.reduce((a,b)=>a+b,0);return u.map(v=>v*j)}
function peCN(P,CN){const S=25400/CN-254;let c=0,l=0;return P.map(p=>{c+=p;const q=c>.2*S?(c-.2*S)**2/(c+.8*S):0,d=q-l;l=q;return d})}
function konv(pe,u,n){const q=Array(n).fill(0);pe.forEach((p,i)=>u.forEach((v,k)=>{if(i+k<n)q[i+k]+=p*v}));return q}
// Muskingum (Chow dkk. 1988 pers. 8.4.7–8.4.10), ruas dibagi agar 2KX/n ≤ Δt = 1 jam
function rute(I,K,X){if(!(K>0))return I;const m=Math.max(1,Math.ceil(2*K*X-1e-9)),k=K/m;let x=X;if(1>2*k*(1-x))x=Math.max(0,1-1/(2*k));const D=2*k*(1-x)+1;let q=I;
 for(let s=0;s<m;s++){const o=[q[0]];for(let t=1;t<q.length;t++)o[t]=((1-2*k*x)*q[t]+(1+2*k*x)*q[t-1]+(2*k*(1-x)-1)*o[t-1])/D;q=o}return q}
const qSub=(o,tpDari)=>maks(o.sub.reduce((T,s)=>{const q=rute(konv(peCN(o.P,s.CN),snySegitiga(s.A,tpDari(s),o.Cp),300),s.Lr/(3.6*o.v),s.X);return T.map((v,i)=>v+q[i])},Array(300).fill(0)));
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async(contoh,w=1300)=>{const c=await br.newContext({viewport:{width:w,height:w<500?780:900}});await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/^https?:\/\/(?!127)/,r=>r.abort());
  await c.addInitScript(ct=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');if(ct)sessionStorage.setItem('hidro-contoh','1');
   window.jeda=(t=700)=>new Promise(r=>setTimeout(r,t));
   window.ubah=async(o,t)=>{for(const id in o){const e=document.getElementById(id);e.value=o[id];e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}await jeda(t)};
   window.potret=()=>({pil:$('#iTpN').value,ct:+$('#iCt').value,tampil:['iCt','iF','iN'].map(k=>!$('#'+k).closest('.fld').hidden),mS:LAST.mS,mN:LAST.mN,lS:LAST.lump&&LAST.lump.mS,lN:LAST.lump&&LAST.lump.mN,tp:LAST.tp,tc:LAST.tc,Ct:LAST.Ct,
    P:LAST.ord,Cp:LAST.Cp,CN:LAST.CN,A:LAST.A,L:LAST.L,Lc:LAST.Lc,S:LAST.S,v:SB.v,sub:LAST.sd?LAST.sd.sub.map(s=>({A:s.r.A,L:s.r.L,Lc:s.r.Lc,S:s.r.S,CN:s.r.CN,Lr:s.r.Lr,X:s.r.X})):[]})},contoh);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));
  pg.siap=sd=>pg.waitForFunction(sd=>{const c=document.documentElement.classList,s=typeof LAST==='undefined'||!window.HidroProyek||c.contains('booting')||c.contains('restoring')||document.getElementById('skel')||sd&&(!LAST||!LAST.sd||!document.getElementById('pmbox'));if(s){window.tenang=0;return false}window.tenang=window.tenang||performance.now();return performance.now()-window.tenang>1500},sd,{timeout:90000,polling:100});
  pg.buat=async(nama,meta)=>{await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(([n,m])=>{HidroProyek.create({name:n,meta:m})},[nama,meta])])};
  await pg.goto('http://127.0.0.1:8790/index.html');await pg.waitForFunction(()=>window.HidroProyek&&typeof HidroProyek.create==='function',null,{timeout:60000});return pg};

 const contoh=(async()=>{const pg=await buka(true);await pg.siap(true);const o=await pg.evaluate(()=>potret());
  cek('contoh Way Apu: bawaan 0,6·tc; isian Ct, F, dan n disembunyikan',o.pil==='tc'&&o.tampil.every(v=>!v),o);
  cek('waktu tunda DAS utuh = 0,6·tc Kirpich (hitungan terpisah)',rel(o.tp,.6*kirpich(o.L,o.S))<1e-9,[o.tp,o.tc]);
  cek(`Qp Snyder sub-DAS ${o.mN.toFixed(1)} = hitungan terpisah dengan 0,6·tc tiap sub-DAS`,o.sub.length===17&&rel(qSub(o,s=>.6*kirpich(s.L,s.S)),o.mN)<1e-6,qSub(o,s=>.6*kirpich(s.L,s.S)));
  cek(`Qp Snyder DAS utuh ${o.lN.toFixed(1)} = hitungan terpisah`,rel(maks(konv(peCN(o.P,o.CN),snySegitiga(o.A,.6*kirpich(o.L,o.S),o.Cp),300)),o.lN)<1e-6);
  cek('Qp SCS tidak berubah: 518,9 dan 636,7 m³/s',Math.abs(o.mS-518.94)<.05&&Math.abs(o.lS-636.74)<.05,[o.mS,o.lS]);
  const k=await pg.evaluate(()=>{const D=HidroHms.data(),R=snRun(LAST,['N']);return{hms:D.sub.map(s=>s.tp),scs:D.sub.map(s=>s.lag/60),sn:R({})[0],lag:R({tMul:1.2})[0],ref:LAST.sd.sub.map(s=>s.U.tc)}});
  cek('isian HEC-HMS: Standard Lag Snyder tiap sub-DAS = lag SCS',k.hms.every((v,i)=>rel(v,k.scs[i])<1e-9&&rel(v,.6*k.ref[i])<1e-9),k);
  cek('sensitivitas: nilai dasar = tab 5; waktu respons × 1,2 = hitungan terpisah',rel(k.sn,o.mN)<1e-9&&rel(k.lag,qSub(o,s=>1.2*.6*kirpich(s.L,s.S)))<1e-6,k);
  const c=await pg.evaluate(async()=>{await ubah({iTpN:'ct'},900);return potret()});
  cek('pilihan Ct: angka lama kembali, 369,0 dan 248,0 m³/s, isian Ct tampil',Math.abs(c.mN-369.02)<.05&&Math.abs(c.lN-248)<.05&&c.tampil.every(Boolean)&&rel(qSub(c,s=>1.5*(s.L*s.Lc)**.3),c.mN)<1e-6,c);
  // tombol yang mengisi Ct berarti pengguna memilih cara Ct
  const t=await pg.evaluate(async()=>{await ubah({iTpN:'tc'},900);const b=[...document.querySelectorAll('#ctbox [data-ct]')].find(x=>x.dataset.ct.startsWith('0.8,')),a0=b.classList.contains('applied');b.click();await jeda(900);const p=potret();
   await ubah({iTpN:'tc'},900);for(let i=0;i<40&&b.classList.contains('applied');i++)await jeda(100);const q=potret();setP('iCp',.7);calc();const r=potret();setP('iCp',.6);calc();return{a0,a1:b.classList.contains('applied'),p,q,r}});
  cek('tombol Terapkan di tabel Ct memindahkan pilihan ke Ct dan memakai nilainya',!t.a0&&t.p.pil==='ct'&&t.p.Ct===.8&&t.p.tampil[0]&&rel(t.p.tp,.8*(t.p.L*t.p.Lc)**.3)<1e-9,t);
  cek('mengubah Cp saja tidak memindahkan pilihan; tanda "sudah dipakai" hilang saat kembali ke 0,6·tc',t.q.pil==='tc'&&t.r.pil==='tc'&&!t.a1&&t.r.Cp===.7&&t.r.mN<t.q.mN,[t.a1,t.r.pil,t.q.mN,t.r.mN]);
  // kalibrasi Snyder: nilai yang dipakai menghasilkan hidrograf yang sama dengan hasil kalibrasi
  const h=await pg.evaluate(async()=>{KV.hss='N';const P=[0,2,8,20,35,18,9,4,1,...Array(26).fill(0)],e0={P,n:P.length},q=kvSim(e0,80,1.5,12).q;await ubah({kv1:P.map((p,i)=>[i+1,p,q[i].toFixed(3)].join('\t')).join('\n')});const ev=kvGetEv('kv1');KV.cn=80;KV.kt=1.5;const a=kvSim(ev,80,1.5,12).q;kvShow();document.getElementById('kvuse').click();await jeda(1200);
   const b=kvSim(ev,LAST.CN,1,12).q;return{pil:$('#iTpN').value,pakai:!!KV.pakai,beda:Math.max(...a.map((v,i)=>Math.abs(v-b[i]))),puncak:Math.max(...a)}});
  cek('kalibrasi Snyder yang dipakai = hidrograf tab 5, pilihan menjadi Ct',h.pil==='ct'&&h.pakai&&h.beda<1e-6*h.puncak,h);await pg.context().close()})();

 const tersimpan=(async()=>{const pg=await buka(true);await pg.siap(true);await pg.buat('Uji lama',{data:'contoh'});await sleep(800);await pg.siap(true);
  const b=await pg.evaluate(()=>potret());cek('pekerjaan baru dengan data contoh: 0,6·tc',b.pil==='tc'&&b.mN>500,b);
  await pg.evaluate(()=>HidroProyek.save());await pg.reload();await sleep(800);await pg.siap(true);
  const s=await pg.evaluate(()=>potret());cek('disimpan lalu dibuka lagi: tetap 0,6·tc',s.pil==='tc'&&rel(s.mN,b.mN)<1e-9,[s.pil,s.mN]);
  // pekerjaan dari versi sebelum ada pilihan ini: kunci #iTpN tidak ada
  await pg.evaluate(async()=>{const p=await HidroProyek.get(HidroProyek.current().id);delete p.fields['#iTpN'];p.fields['#iCt']='1.5';await HidroProyek.put(p)});await pg.reload();await sleep(800);await pg.siap(true);
  const l=await pg.evaluate(()=>potret());cek('pekerjaan lama: tetap memakai Ct 1,5, Qp Snyder tetap 369,0 m³/s',l.pil==='ct'&&l.ct===1.5&&Math.abs(l.mN-369.02)<.05&&l.tampil[0],l);
  await pg.evaluate(()=>HidroProyek.save());await pg.reload();await sleep(800);await pg.siap(true);const m=await pg.evaluate(async()=>({...potret(),f:(await HidroProyek.get(HidroProyek.current().id)).fields['#iTpN']}));
  cek('pekerjaan lama disimpan dan dibuka lagi: pilihan Ct ikut tersimpan',m.pil==='ct'&&m.f==='ct'&&rel(m.mN,l.mN)<1e-12,[m.pil,m.f,m.mN]);await pg.context().close()})();

 const kosong=(async()=>{const pg=await buka(false,360);await pg.buat('Uji kosong',{awal:'kosong'});await sleep(800);await pg.siap(false);
  const o=await pg.evaluate(async()=>{document.querySelector('#nv button[data-i="2"]').click();await ubah({iA:'120',iL:'18',iLc:'8',iS:'0.02',iCN:'80'},1200);return{pil:$('#iTpN').value,tp:LAST&&LAST.tp,L:18,S:.02}});
  cek('pekerjaan kosong: bawaan 0,6·tc dari parameter DAS sendiri',o.pil==='tc'&&rel(o.tp,.6*kirpich(o.L,o.S))<1e-9,o);await pg.context().close()})();

 const hp=(async()=>{const pg=await buka(true,360);await pg.siap(true);const u=await pg.evaluate(async()=>{document.querySelector('#nv button[data-i="2"]').click();await jeda(900);const e=$('#iTpN'),s=e.closest('.dsec'),kt=e.closest('.cc');if(kt.classList.contains('min')){kt.querySelector('h2').click();await jeda(400)}s.scrollIntoView({block:'center'});await jeda(300);const r=e.getBoundingClientRect();return{h0:$('#iTc').getBoundingClientRect().height,w:document.documentElement.scrollWidth,h:r.height,kanan:r.right,isi:[...s.querySelectorAll('.fld')].filter(f=>f.offsetHeight&&!f.closest('details:not([open])')).map(f=>f.querySelector('label').textContent.trim())}});
  await pg.screenshot({path:TMP+'/uji-tunda-snyder-hp.png'});cek('HP 360 px: isian Snyder hanya waktu tunda dan Cp, tanpa geser samping',u.w<=361&&u.kanan<=360&&u.h>=u.h0&&u.isi.length===2,u);await pg.context().close()})();
 for(const x of [contoh,tersimpan,kosong,hp])try{await x}catch(e){cek('uji berjalan sampai selesai',false,e.message)}
 cek('tanpa galat halaman',!err.length,err);console.log(`${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
