// Uji sungai utama dan profil memanjang di kartu 3.1 (gabungan kartu 3.2): elevasi mengikuti DEM batas DAS otomatis dengan outlet
// terkoreksi, angka hidrograf tidak berubah sampai Kirim ditekan, hasil tersimpan saat pekerjaan dibuka lagi, pekerjaan kosong.
// DEM sintetis (tanpa internet): z = 40 + 9·jarak ke outlet (km), dengan saluran 20 m lebih rendah di sebelah ujung sungai KMZ.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_profil_sungai.js
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const TMP=require('./folder').TMP;
let kos=null,ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
(async()=>{const br=await chromium.launch();const err=[];
 const buka=async({w=360,bhs='id',contoh=true}={})=>{const c=await br.newContext({viewport:{width:w,height:800},isMobile:w<800,hasTouch:w<800});
  await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));await c.route(/tile\.openstreetmap|arcgisonline|elevation-tiles-prod/,r=>r.abort());
  await c.addInitScript(([b,k])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');if(k)sessionStorage.setItem('hidro-contoh','1');},[bhs,contoh]);
  const pg=await c.newPage();pg.on('pageerror',e=>err.push(e.message));await pg.goto('http://127.0.0.1:8790/index.html');
  await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST,null,{timeout:90000});await sleep(2500);return pg};
 const tab=pg=>pg.evaluate(()=>document.querySelector('#nv button[data-i="6"]').click()).then(()=>sleep(1500));
 const angka=pg=>pg.evaluate(()=>JSON.stringify([LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.lump&&LAST.lump.mS,...['iA','iL','iLc','iS','eH','eM','eD'].map(i=>document.getElementById(i).value),daZ()]));
 // hasil batas otomatis tiruan: grid DEM dan outlet terkoreksi 1 sel di selatan ujung sungai
 const tiru=(pg,geserKm=0)=>pg.evaluate(gk=>{const N=rivNet(),[lo,la]=N.path[0],d=0.002,b=N.path.concat(...PG.polys.map(p=>p.rings.flat())),X=b.map(v=>v[0]),Y=b.map(v=>v[1]),w=Math.min(...X)-.02,n=Math.max(...Y)+.02,nx=Math.ceil((Math.max(...X)+.02-w)/d),ny=Math.ceil((n-Math.min(...Y)+.02)/d),z=new Float32Array(nx*ny);
  const kx=111.32*Math.cos(la*Math.PI/180);for(let r=0;r<ny;r++)for(let c=0;c<nx;c++)z[r*nx+c]=40+9*Math.hypot((w+(c+.5)*d-lo)*kx,(n-(r+.5)*d-la)*110.57);
  window.__R={G:{w,n,e:w+nx*d,s:n-ny*d,nx,ny,z,sumber:'web',zoom:11,mpp:76},IN:new Uint8Array(nx*ny).fill(1),n:nx*ny,A:452,zo:20,zmx:900,zm:300,L:50,zh:800,S:.01,outlet:[lo+gk/kx,la-(gk?0:.001)],asal:[lo,la],geser:111,sel:220,tepi:0,datar:0,uA:.01,ring:PG.polys[0].rings[0],cmp:null,box:[0,0,nx-1,ny-1]};
  HidroDelin.res=window.__R;HidroProfil.baru()},geserKm).then(()=>sleep(1200));
 const mode=(pg,v)=>pg.evaluate(v=>{const e=document.getElementById('rvdasar');e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},v).then(()=>sleep(900));
 const baca=pg=>pg.evaluate(()=>({zo:RIV.zo,zm:RIV.zm,zh:RIV.zh,L:RIV.L,Ste:RIV.Ste,Seq:RIV.Seq,src:RIV.zsrc,p0:RIV.prof&&RIV.prof[0][1],np:RIV.prof&&RIV.prof.length,t:document.querySelector('#rivcard .rvsrc').textContent,svg:(document.querySelector('#rivcard .pfasli')||document.querySelector('#rivcard svg[role=img] polyline')).closest('svg').textContent,raw:rivNet().zo,simpan:document.getElementById('dlprof').value.length}));

 console.log('1. Tanpa batas otomatis: nilai Z KMZ ditandai perkiraan');
 let pg=await buka();await tab(pg);const q0=await angka(pg),a=await baca(pg);
 cek('kartu Analisis DAS terpisah sudah tidak ada; bagian sungai di dalam 3.1',await pg.evaluate(()=>!!document.querySelector('#sdb #rivcard')&&![...document.querySelectorAll('#p6 h2')].some(h=>/Analisis DAS dari KMZ/.test(h.textContent))));
 cek('elevasi 96 m ditandai perkiraan',a.zo===96&&a.src==='kmz'&&/96 m \(perkiraan\)/.test(a.t),a);
 cek('urutan: batas otomatis → sungai utama → Keterangan',await pg.evaluate(()=>{const k=[...document.querySelectorAll('#sdb>*')],i=s=>k.findIndex(e=>e.matches(s));return i('.sddel')>=0&&i('.sddel')<i('#rivcard')&&i('#rivcard')<i('.sdket')}));

 console.log('2. Setelah batas otomatis dibuat');
 await tiru(pg);cek('pilihan bawaan: Garis halus',await pg.evaluate(()=>document.getElementById('rvdasar').value==='halus'));await mode(pg,'asli');const b=await baca(pg);
 // hitungan tangan: jarak lurus ke outlet di ½ L dan hulu × 9 + 40 (bidang kerucut, interpolasi bilinear)
 const h=await pg.evaluate(()=>{const N=rivNet(),k=111.32*Math.cos(N.path[0][1]*Math.PI/180),j=p=>40+9*Math.hypot((p[0]-N.path[0][0])*k,(p[1]-N.path[0][1])*110.57);return{zm:j(N.mid),zh:j(N.path[N.path.length-1])}});
 cek('outlet memakai elevasi sel terkoreksi 3.1 (20 m), bukan ujung garis KMZ (±40 m)',b.zo===20&&b.p0===20&&b.src==='del'&&/Elevasi outlet 20 m/.test(b.t)&&/111 m ke alur/.test(b.t),b);
 cek('elevasi tengah dan hulu sama dengan hitungan tangan (±0,2 m)',Math.abs(b.zm-h.zm)<.2&&Math.abs(b.zh-h.zh)<.2,{b,h});
 const S1=(b.zm-20)/(b.L*500),S2=(b.zh-b.zm)/(b.L*500),Se=(2/(1/Math.sqrt(S1)+1/Math.sqrt(S2)))**2;
 cek('S Taylor–Schwarz sama dengan hitungan tangan dari tiga elevasi itu',Math.abs(b.Ste/Se-1)<1e-9,[b.Ste,Se]);
 cek('L tetap dari garis sungai KMZ (43,63 km); grafik menampilkan hilir 20 m',Math.abs(b.L-a.L)<1e-12&&/hilir 20 m/.test(b.svg),b);
 cek('Qp, Parameter DAS, dan elevasi iklim tidak berubah sebelum Kirim',await angka(pg)===q0&&b.raw===96,[q0,await angka(pg)]);
 cek('tidak ada bagian keluar layar 360 px',await pg.evaluate(()=>[...document.querySelectorAll('#sdb *')].filter(e=>e.checkVisibility()&&!e.closest('.sc,svg')&&e.getBoundingClientRect().right>360.5).length)===0);
 cek('lapisan peta cetak dan laporan memakai elevasi yang sama',await pg.evaluate(()=>rcGeo().zo===20&&/Elevasi dari DEM/.test(document.getElementById('p7').textContent)));
 await pg.evaluate(()=>document.getElementById('rivcard').scrollIntoView());await pg.screenshot({path:TMP+'/profil_sungai_hp.png'});

 const hl=await pg.evaluate(()=>{const H=HidroProfil.halus,naik=a=>a.every((q,i)=>!i||q[1]>=a[i-1][1]-1e-9);let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647-.5;
  const br=[...Array(401)].map((_,i)=>[i/10,60+12*i/10+40*rnd()]),h=H(br),lurus=[...Array(401)].map((_,i)=>[i/10,60+12*i/10]),hl=H(lurus);
  const x=RIV.prof.map(q=>q.slice()),S0=[RIV.Ste,RIV.Seq].join();H(RIV.prof);
  return{naik:naik(h),br:naik(br),rms:Math.sqrt(h.reduce((a,q,i)=>a+(q[1]-lurus[i][1])**2,0)/401),lurus:Math.max(...hl.map((q,i)=>Math.abs(q[1]-lurus[i][1]))),tetap:JSON.stringify(x)===JSON.stringify(RIV.prof)&&S0===[RIV.Ste,RIV.Seq].join(),dua:!!document.querySelector('#rivcard .pfasli')&&document.querySelectorAll('#rivcard svg[viewBox] polyline').length===2}});
 cek('garis halus tidak pernah turun ke arah hulu walau data bergerigi ±20 m',hl.naik&&!hl.br,hl);
 cek('garis halus mendekati profil sebenarnya (RMS < 5 m dari derau RMS 11,5 m); garis lurus tidak berubah',hl.rms<5&&hl.lurus<1e-6,hl);
 cek('menghaluskan tidak mengubah data asli dan S; data asli tetap digambar',hl.tetap&&hl.dua,hl);

 await mode(pg,'halus');const g=await pg.evaluate(()=>{const o=JSON.parse(document.getElementById('dlprof').value).p,n=o.length;
  // acuan regresi isotonik rumus min-maks: v_i = maks(a ≤ i) min(b ≥ i) rata-rata(a..b), lalu rata-rata Gauss langsung
  const c=[0];o.forEach(v=>c.push(c[c.length-1]+v));const v=o.map((_,i)=>{let m=-Infinity;for(let a=0;a<=i;a++){let k=Infinity;for(let b=i;b<n;b++)k=Math.min(k,(c[b+1]-c[a])/(b-a+1));m=Math.max(m,k)}return m});
  const s=.025*(n-1),at=i=>i<0?2*v[0]-v[-i]:i>=n?2*v[n-1]-v[2*n-2-i]:v[i],hs=i=>{let a=0,t=0;for(let k=-Math.ceil(3*s);k<=Math.ceil(3*s);k++){const w=Math.exp(-k*k/2/s/s);a+=w*at(i+k);t+=w}return a/t};
  const L=RIV.L*1000,zo=hs(0),zm=hs((n-1)/2),zh=hs(n-1),S=(2/(1/Math.sqrt((zm-zo)/(L/2))+1/Math.sqrt((zh-zm)/(L/2))))**2;return{acu:[zo,zm,zh,S],app:[RIV.zo,RIV.zm,RIV.zh,RIV.Ste],p0:RIV.prof[0][1]}});
 cek('Garis halus: elevasi hilir, tengah, hulu, dan S sama dengan acuan min-maks independen',g.acu.every((x,i)=>Math.abs(g.app[i]/x-1)<1e-6),g);
 cek('Garis halus: Qp dan Parameter DAS tetap sebelum Kirim',await angka(pg)===q0);
 await mode(pg,'asli');

 console.log('3. Kirim, outlet lain, DEM baru');
 await pg.evaluate(()=>document.getElementById('rivsend').click());await sleep(800);
 const k=await pg.evaluate(()=>({eD:+eD.value,iS:+iS.value,Ste:RIV.Ste}));cek('Kirim mengisi elevasi hilir 20 m dan S dari profil 3.1',k.eD===20&&Math.abs(k.iS/k.Ste-1)<1e-3,k);
 await tiru(pg,3);const c=await baca(pg);cek('outlet batas otomatis 3 km dari ujung sungai tidak dipakai dan diberi tahu',c.src==='kmz'&&c.zo===96&&/3,0 km dari ujung sungai/.test(c.t),c);
 await tiru(pg);await pg.setInputFiles('#dem',{name:'demku.asc',mimeType:'text/plain',buffer:Buffer.from(await pg.evaluate(()=>{const G=__R.G,st=4,nc=Math.floor(G.nx/st),nr=Math.floor(G.ny/st);let t=`ncols ${nc}\nnrows ${nr}\nxllcorner ${G.w}\nyllcorner ${G.n-nr*st*.002}\ncellsize ${.002*st}\nNODATA_value -9999\n`;for(let r=0;r<nr;r++)t+=Array.from({length:nc},(_,c)=>(G.z[r*st*G.nx+c*st]+100).toFixed(1)).join(' ')+'\n';return t}))});
 await pg.waitForFunction(()=>PG.dem&&RIV&&RIV.zsrc==='dem',null,{timeout:20000});const d=await baca(pg);cek('DEM baru diunggah: hasil 3.1 lama dilepas, elevasi dari DEM baru (±140 m) ditandai perkiraan',d.simpan===0&&Math.abs(d.zo-140)<8&&/perkiraan/.test(d.t),d);
 await pg.context().close();

 console.log('4. Simpan dan buka lagi');
 pg=await buka({contoh:false});
 await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Uji profil',meta:{data:'contoh'}})})]);await sleep(1500);
 const siap=async()=>{await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&!document.documentElement.classList.contains('restoring'),null,{timeout:180000});await sleep(3000)};await siap();await tab(pg);
 const q4=await angka(pg);await tiru(pg);await mode(pg,'asli');const e1=await baca(pg);await pg.evaluate(()=>HidroProyek.save());await sleep(500);await pg.reload();await sleep(1500);await siap();await tab(pg);
 const e2=await baca(pg);cek('elevasi dan profil 3.1 pulih sama persis setelah dibuka lagi (tanpa DEM)',e2.zo===e1.zo&&e2.zm===e1.zm&&e2.zh===e1.zh&&e2.Seq===e1.Seq&&e2.np===e1.np&&e2.src==='del'&&await pg.evaluate(()=>!HidroDelin.res&&!PG.dem),[e1,e2]);
 cek('Qp dan Parameter DAS pekerjaan tetap',await angka(pg)===q4,[q4,await angka(pg)]);
 cek('pilihan Data DEM asli ikut tersimpan',await pg.evaluate(()=>document.getElementById('rvdasar').value==='asli'&&RIV.dasar==='asli'));
 cek('simpanan < 5 KB',e2.simpan>0&&e2.simpan<5000,e2.simpan);
 await pg.evaluate(async()=>{const p=await HidroProyek.get(HidroProyek.current().id);p.fields['#dlprof']='{"v":1,"k":3,"p":"<img onerror=1>"}';await HidroProyek.put(p)});await pg.reload();await sleep(1500);await siap();
 cek('isian rusak diabaikan, kembali ke Z KMZ',await pg.evaluate(()=>RIV.zsrc==='kmz'&&RIV.zo===96));

 console.log('5. Pekerjaan kosong dan laptop');
 await Promise.all([pg.waitForNavigation({waitUntil:'commit'}),pg.evaluate(()=>{HidroProyek.create({name:'Kosong',meta:{awal:'kosong'}})})]);await sleep(1500);await sleep(3000);await tab(pg);
 cek('pekerjaan kosong: bagian sungai memberi petunjuk impor, tanpa galat',await pg.evaluate(()=>{const e=document.getElementById('rivcard');return{t:e&&e.textContent.slice(0,200),sdb:!!document.getElementById('sdb'),k:HidroKosong.blok&&HidroKosong.blok()}}).then(x=>{kos=x;return /Impor berkas garis sungai/.test(x.t||'')}),kos);
 await pg.context().close();
 for(const [bhs,re] of [['en',/Outlet elevation 20 m.*global DEM.*moved 111 m/],['zh',/出口高程 20 m.*全球 DEM/],['ja',/流出口標高 20 m.*全球 DEM/]]){pg=await buka({w:1440,bhs});await tab(pg);await tiru(pg);const x=await baca(pg);cek(`laptop ${bhs}: kalimat asal elevasi diterjemahkan`,re.test(x.t),x.t);
  if(bhs==='en')await pg.evaluate(()=>document.getElementById('rivcard').scrollIntoView()),await pg.screenshot({path:TMP+'/profil_sungai_laptop.png'});await pg.context().close()}
 cek('tidak ada galat JavaScript',err.length===0,err);
 await br.close();console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
