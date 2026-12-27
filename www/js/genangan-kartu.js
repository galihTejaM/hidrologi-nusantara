// ===== Kartu 2D keruntuhan bendungan (tab 10) =====
// Alur: isian → elevasi dan tutupan lahan hilir (genangan-sumber.js) → Web Worker genangan-kerja.js (medan + mesin) → peta animasi (genangan-peta.js).
// Debit bobol dari kartu Keruntuhan bendungan (tab 8, keruntuhan.js): kartu ini hanya menerjemahkan elevasi menjadi hw = muka air − dasar bukaan
// dan menulisnya ke isian kartu itu, jadi datanya tetap satu. Banjir rencana dari hidrograf tab 5 (LAST), hanya dibaca.
// Peta hasil terlalu besar untuk ikut Pekerjaan: hitungan terakhirnya hanya disimpan di perangkat (simpanan-peta.js); ringkasan angkanya di #gndata. Kelas norc: laporan memakai kartu.laporan().
(function(){'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-',KOSONG='[data perlu dilengkapi]',JR=[9,'Keruntuhan bendungan','8.3'],nomor=()=>`<span class="notr sdnj" data-j="${JR[0]}|${JR[1]}">${noJ(...JR)}</span>`;
const num=id=>{const e=$(id),s=e?String(e.value).trim().replace(',','.'):'';return s===''?NaN:+s},rapi=v=>String(+v.toFixed(3));
const SUMBER={glo30:'Copernicus DEM GLO-30 (© DLR e.V. 2010–2014 dan © Airbus Defence and Space GmbH 2014–2018, disediakan melalui Copernicus oleh Uni Eropa dan ESA)',ubin:'Terrain Tiles (Mapzen, NASA SRTM)',berkas:'berkas DEM pengguna'};
const AIR={runtuh:'Bendungan runtuh',gabung:'Bendungan runtuh saat banjir rencana',banjir:'Banjir rencana tanpa runtuh'};
let GR=[],GP=null,kerja=null,batal=0,R=null,peta=null,D=null,dasarGbr=null,buka=null;// R = hasil lengkap di memori, D = ringkasan tersimpan
const inp=(id,lab,ph,sm)=>`<div class="fld"><label for="${id}">${lab}</label><input id="${id}" type="number" step="any" inputmode="decimal" placeholder="${ph}">${sm?`<small>${sm}</small>`:''}</div>`;
const sel=(id,lab,O,a)=>`<div class="fld"><label for="${id}">${lab}</label><select id="${id}">${O.map(([v,t])=>`<option value="${v}"${v===a?' selected':''}>${t}</option>`).join('')}</select></div>`;
const box=document.createElement('div');box.className='card norc';box.id='gnbox';box.dataset.nilai='';
box.innerHTML=`<h2>2D keruntuhan bendungan</h2><div class="sub kk">Lihat daerah yang tergenang di hilir bila bendungan runtuh.</div>
 <div class="g">${inp('gndas','Elevasi dasar bendungan (m)','mis. 53')}${inp('gnatas','Elevasi puncak atau muka air saat runtuh (m)','mis. 101')}${inp('gnvol','Volume tampungan pada elevasi itu (juta m³)','mis. 50')}
 ${sel('gnair','Air yang dialirkan',Object.entries(AIR),'runtuh')}</div><div class="gnket" id="gnket"></div>
 <details class="lip" id="gnopsi"><summary>Letak bendungan, ketelitian, dan DEM sendiri</summary><div class="g">
 ${inp('gnlat','Lintang bendungan','outlet DAS')}${inp('gnlon','Bujur bendungan','outlet DAS')}
 ${sel('gnjar','Jarak sungai yang dihitung',[10,20,30,50].map(v=>[String(v),v+' km']),'50')}${sel('gnsel','Ukuran sel',[['4','±123 m, cepat'],['3','±92 m'],['2','±61 m, teliti']],'4')}
 ${sel('gnlama','Lama simulasi',[6,12,24,48,72].map(v=>[String(v),v+' jam']),'24')}
 ${inp('gnpal','Kedalaman palung sungai (m), opsional','ditaksir','Dari tebing sampai dasar sungai di hilir, menurut hasil ukur.')}
 <div class="fld"><label for="gndem">DEM hilir sendiri (GeoTIFF), opsional</label><input id="gndem" type="file" accept=".tif,.tiff"><small>Misalnya DEMNAS atau LiDAR.</small></div>
 <label class="ck"><input type="checkbox" id="gntaj" checked><span>Koreksi tajuk pohon (matikan untuk DEM muka tanah)</span></label></div></details>${HidroAlurTerbaru.html}
 <input type="hidden" id="gndata" value=""><p class="gnaksi"><button type="button" class="btn pri" data-gn="hitung">Hitung genangan</button><button type="button" class="btn" data-gn="henti" hidden>Hentikan</button></p>
 <div id="gnst" role="status" aria-live="polite"></div><div id="gnpt" hidden></div><div id="gnres"></div>`;
// ---------- isian ----------
// outlet DAS: sungai utama, hasil batas otomatis, lalu titik terendah batas DAS menurut DEM
function outlet(){try{const N=PG.rivers.length?(RIV||rivNet()):null;if(N&&N.path&&N.path.length)return N.path[0]}catch(_){}
 const d=window.HidroDelin&&HidroDelin.res;if(d)return d.outlet;if(PG.dem&&PG.polys.length){let b=null,z=Infinity;PG.polys.filter(p=>p.on).forEach(p=>p.rings.forEach(r=>r.forEach(v=>{const q=demAt(v[0],v[1]);if(q<z){z=q;b=v}})));if(b)return b}return null}
function letak(){const la=num('gnlat'),lo=num('gnlon');return isFinite(la)&&isFinite(lo)?[lo,la]:outlet()}
// kartu ini → isian keruntuhan (sumber tunggal hw dan Vw); perubahan dari kartu keruntuhan dibaca balik oleh dariKrb
function tulisKrb(id,v){const e=$(id);if(!e||Math.abs(num(id)-v)<1e-9)return;e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}
function keKrb(id){if(id==='gnvol'){const v=num('gnvol');if(v>0)tulisKrb('krbv',v)}else{const h=num('gnatas')-num('gndas');if(h>0)tulisKrb('krbhw',rapi(h))}}
function dariKrb(){if(terbalik())return;const a=document.activeElement,set=(id,v)=>{const e=$(id);if(e&&e!==a&&e.value!==v)e.value=v},z=num('gndas'),h=num('krbhw'),v=$('krbv');if(isFinite(z)&&h>0)set('gnatas',rapi(z+h));if(v)set('gnvol',v.value)}
const L5=()=>typeof LAST!=='undefined'?LAST:null;
// hidrograf banjir rencana tab 5: tiap jam, HSS dan kala ulang yang sedang dipakai
function rencana(){const L=L5(),k=window.HidroHss?HidroHss.utama():'S',q=L&&L['q'+k];if(!Array.isArray(q)||!q.length)return null;return{q,nama:HidroHss.nama(k),T:L.isPMF?'PMF':f(L.Tk,L.Tk%1?2:0)+' tahun'}}
// debit masuk {t (detik), q (m³/s)}: hidrograf segitiga bobol + debit sungai awal, atau dijumlahkan dengan banjir rencana (bukaan dimulai saat puncak banjir)
function debit(){const m=$('gnair').value,p=HidroRuntuh.isian(),B=m==='banjir'?null:HidroRuntuh.bobol(p),H=m==='runtuh'?null:rencana();
 if(m!=='banjir'&&!B)return{kurang:`<span>Isi elevasi dasar, elevasi puncak, dan volume tampungan.</span> <b>${KOSONG}</b>`};if(m!=='runtuh'&&!H)return{kurang:`<span>Hidrograf banjir rencana di tab 5 belum dapat dihitung.</span> <b>${KOSONG}</b>`};
 const Q0=B&&m==='runtuh'?p.Q0:0;if(!H)return{t:[0,B.tp*3600,B.tb*3600],q:[Q0,Q0+B.Qp,Q0],B,mulai:0};
 const jp=H.q.indexOf(Math.max(...H.q)),T=new Set(H.q.map((_,i)=>i*3600));if(B)[0,B.tp,B.tb].forEach(v=>T.add((jp+v)*3600));const t=[...T].sort((a,b)=>a-b),iH=s=>{const x=s/3600,i=Math.floor(x);return i>=H.q.length-1?H.q[H.q.length-1]:H.q[i]+(H.q[i+1]-H.q[i])*(x-i)},bo=s=>{const x=s/3600-jp;return !B||x<=0||x>=B.tb?0:x<=B.tp?B.Qp*x/B.tp:B.Qp*(B.tb-x)/(B.tb-B.tp)};return{t,q:t.map(s=>iH(s)+bo(s)),B,H,mulai:B?jp:0}}
// debit banjir 2 tahun (HSS yang dipakai di tab 5): taksiran debit penuh tebing untuk palung sungai paling dalam; 0 bila belum dapat dihitung
const debit2=()=>{try{const L=L5(),q=L&&qAll(L),r=q&&q.find(v=>v.T===2),v=r&&r[window.HidroHss?HidroHss.utama():'S'];return v>0?+v.toPrecision(4):0}catch(_){return 0}};
const isian=()=>{const p=letak(),pal=num('gnpal'),ukur=pal>0?pal:0,q2=ukur?0:debit2(),f0=$('gndem').files[0],Q=debit(),km=+$('gnjar').value,al=HidroAlurTerbaru.nilai(p,km);return{Q,p,km,al,k:+$('gnsel').value,jam:+$('gnlama').value,taj:$('gntaj').checked,f:f0,ukur,q2,
 sig:JSON.stringify([Q.kurang?0:Q.q.map(v=>+v.toPrecision(5)),Q.kurang?0:Q.t.map(Math.round),p&&p.map(v=>+v.toFixed(5)),$('gnjar').value,$('gnsel').value,$('gnlama').value,$('gntaj').checked,f0?f0.name+f0.size:'','p1',ukur,q2,...al.sig])}};
const sidik=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)};
// ---------- kemajuan ----------
const kabar=(t,k,st=$('gnst'))=>{st.innerHTML=t?`<div class="${k||'nt'} mt">${t}</div>`:''};
function maju(t,p,st=$('gnst')){let b=st.querySelector('.gnmj');if(!b){st.innerHTML='<div class="gnmj"><i class="gnptr" aria-hidden="true"></i><span></span><b class="notr"></b><div class="gnbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Kemajuan hitungan genangan"><i></i></div></div>';b=st.firstChild}
 const n=Math.floor(p*100)+'%',s=b.children[1];if(s.dataset.t!==t){s.dataset.t=t;s.textContent=t}b.children[2].textContent=n;b.querySelector('.gnbar').setAttribute('aria-valuenow',Math.floor(p*100));b.querySelector('.gnbar i').style.width=n}
const tombol=v=>{const a=box.querySelector('[data-gn=hitung]'),b=box.querySelector('[data-gn=henti]');a.disabled=v;b.hidden=!v};
function henti(){batal++;if(kerja){kerja.terminate();kerja=null}tombol(false);kabar('')}
// ---------- hitung ----------
async function hitung(){const o=isian(),n=++batal,sah=()=>n===batal;if(terbalik())return kabar(keterangan(),'er');if(o.Q.kurang)return kabar(o.Q.kurang);if(!o.p)return kabar(`<span>Letak bendungan belum diketahui. Impor batas DAS di tab 1 atau isi lintang dan bujurnya.</span> <b>${KOSONG}</b>`);
 if(!(o.p[1]>=-12&&o.p[1]<=8&&o.p[0]>=94&&o.p[0]<=142))return kabar('Letak bendungan di luar wilayah Indonesia. Periksa lintang dan bujur.','er');
 if(o.al.aktif&&!o.al.garis)return kabar(`<span>${o.al.sebab}</span>`,'w');
 tombol(true);if(peta)peta.henti();
 try{maju('Mencari arah aliran ke hilir…',0);const bb=await HidroGenanganSumber.daerah(o.p[0],o.p[1],o.km);if(!sah())return;
  maju('Mengambil elevasi hilir…',.02);const E=await HidroGenanganSumber.elevasi(bb,o.k,o.f,p=>sah()&&maju('Mengambil elevasi hilir…',.02+.2*p));if(!sah())return;
  const L=await HidroGenanganSumber.lahan(E,p=>sah()&&maju('Mengambil tutupan lahan…',.22+.06*p));if(!sah())return;
  const akhir=o.jam*3600,s=Math.max(300,akhir/120),F=[],kep=Math.max(36,Math.ceil((o.Q.B?o.Q.B.hw:0)*1.1));
  // bagian kemajuan .28–1; dengan alur sungai terbaru dibagi dua karena hitungan dengan alur lama dijalankan lebih dulu sebagai pembanding.
  // Hasil utama langsung tampil, lalu pekerja yang sama menghitung waktu tiba tercepat (palung lebih dalam)
  const selesai=()=>{kerja.terminate();kerja=null;tombol(false);kabar('')};
  const jalan=(alur,z,a,b,t)=>new Promise((ok,no)=>{let ada=false;kerja=new Worker('js/genangan-kerja.js');kerja.onerror=()=>ada?selesai():no(new Error('kerja'));kerja.onmessage=e=>{const m=e.data;if(!sah())return;if(m.galat)ada?selesai():no(Object.assign(new Error(m.galat),{jelas:/^Letak/.test(m.galat)}));else if(m.tahap)maju('Menyiapkan medan…',a+.05*(b-a)*m.p);else if(m.b){if(t!=='banding')F.push(m.b);maju(t==='banding'?`Membandingkan dengan alur lama, jam ke-${Math.floor(m.p*o.jam)} dari ${o.jam}…`:`Mengalirkan air, jam ke-${Math.floor(m.p*o.jam)} dari ${o.jam}…`,Math.min(.99,a+(b-a)*(.05+.95*m.p)))}else if(m.r!==undefined)maju('Menaksir waktu tiba tercepat…',Math.min(.99,m.r));else if(m.cepat){selesai();D.rt=m.cepat;catat();segarkan()}
    else{if(m.selesai.cepat){ada=true;maju('Menaksir waktu tiba tercepat…',0)}else{kerja.terminate();kerja=null}ok(m.selesai)}};
   kerja.postMessage({medan:{z,L:L||new Uint8Array(9*E.nx*E.ny),nx:E.nx,ny:E.ny,k:E.k,bb:E.bb,koreksi:o.taj&&!!L,titik:o.p,alur,palung:{ukur:o.ukur,q2:o.q2,q0:o.Q.q[0]}},debit:{t:o.Q.t,q:o.Q.q},akhir,sel:s,H:kep,cepat:t!=='banding'},[z.buffer])});
  const h2=o.al.garis?await jalan(null,E.z.slice(),.28,.64,'banding'):null;if(!sah())return;const h=await jalan(o.al.garis,E.z,h2?.64:.28,1);if(!sah())return;
  const utuh={...h,nx:h.G.nx,ny:h.G.ny,dx:h.G.dx,dy:h.G.dy,bb:h.G.bb,awal:h.G.awal,F,selang:s,Q:o.Q,k:E.k,sumber:E.sumber,isi:E.isi,bagian:E.bagian,lahan:!!L,L,sig:sidik(o.sig)};R=HidroGenanganPeta.siap({...utuh});D=ringkas(R,o);if(h2)D.al=banding(R,h2,o.al.data);simpanHasil('gnbox',D,utuh);catat();if(!h.cepat){kabar('');tombol(false)}tampil(true);$('gnst').scrollIntoView({block:'start',behavior:'smooth'})}
 catch(e){if(!sah())return;henti();if(!e.jelas)console.error(e);kabar(e.jelas?esc(e.message):'Hitungan belum berhasil. Periksa sambungan internet lalu coba lagi.','er')}}
const catat=()=>{const e=$('gndata');e.value=JSON.stringify(D);e.dispatchEvent(new Event('change',{bubbles:true}))};
// peta hasil R dipasang ke kartu; putar = animasi langsung jalan
function tampil(putar){$('gnpt').hidden=false;if(!peta){peta=HidroHuluPeta.buat($('gnpt'),t=>{(GP||GR).forEach(q=>q.saat(t));if(LP)LP.saat()},'Peta genangan 2D di hilir bendungan');LP=HidroLayarPenuh.pasang({box,el:$('gnpt'),pas:()=>peta.pas(),judul:()=>`<span>${AIR[D.air]||'Bendungan runtuh'}</span>`,garis:()=>({x:D.Qt.map(p=>p[0]),y:D.Qt.map(p=>p[1]),akhir:D.jam}),grafik:()=>[['q','Debit (m³/s)'],['l','Luas tergenang (km²)']],ganti:c=>{GP=c&&buatGrafik(c,'lpgr');saatIni()}})}peta.dasar(null,null);peta.pasang(R,putar&&!matchMedia('(prefers-reduced-motion:reduce)').matches);segarkan();ambilDasar(R)}
// ---------- hitungan terakhir di perangkat, dipakai juga kartu hulu bendungan ----------
// cap = sidik ringkasan tanpa rentang debit (rt menyusul sesudah hasil utama), supaya peta dan ringkasannya pasti dari hitungan yang sama
const cap=d=>{const{rt,...x}=d;return sidik(JSON.stringify(x))},idKerja=()=>{const c=window.HidroProyek&&HidroProyek.current();return c?c.id:''};
const simpanHasil=(kartu,d,utuh)=>HidroSimpananPeta.simpanHasil(idKerja(),kartu,cap(d),utuh);
// b = {c: cap yang sudah dicoba, jalan}; hasil lengkap diberikan ke pakai() hanya bila ringkasannya belum berganti
function bukaHasil(kartu,b,d,masih,pakai){const c=cap(d),id=idKerja();if(b&&b.c===c&&b.id===id)return b;const n={c,id,jalan:true};HidroSimpananPeta.bacaHasil(id,kartu,c).then(r=>{n.jalan=false;pakai(r&&masih(n)?r:null)}).catch(()=>{n.jalan=false;pakai(null)});return n}
const tampak=()=>{const p=box.closest('section');return box.isConnected&&p&&!p.classList.contains('hid')&&!box.closest('.min')};
function ambilDasar(r){dasarGbr=null;dasarPeta(r,()=>peta,()=>R===r,i=>{dasarGbr=i;nanti()})}
// citra di bawah genangan: dipasang ke peta bila hasil r masih yang terbaru; dipakai juga kartu hulu bendungan
function dasarPeta(r,peta,sah,selesai){const m=1200/Math.max(r.nx,r.ny),w=Math.round(r.nx*m),h=Math.round(r.ny*m),o={bb:r.bb,w,h,luar:'warna'};
 HidroPetaDasar.susun({...o,jenis:'satelit',petak:true}).catch(()=>HidroPetaDasar.susun({...o,jenis:'relief'})).then(async q=>{const i=new Image();i.src=q.url;await i.decode();if(sah()){r.sumberPeta=q.a;peta().dasar(i,async(bb,w,h)=>{const x=await HidroPetaDasar.susun({bb,w,h,luar:'warna',petak:true,jenis:/Sentinel/.test(q.a)?'satelit':'relief'}),y=new Image();y.src=x.url;await y.decode();return y});selesai(i)}}).catch(()=>{})}
// hasil dengan alur sungai terbaru (r) dan alur di data elevasi (h): luas, permukiman, pertanian, bahaya (km²), dan bagian luas yang sama
function banding(r,h,d){const a=luasan(HidroGenanganPeta.siap({...h,nx:r.nx,ny:r.ny,dx:r.dx,dy:r.dy,lahan:r.lahan,L:r.L,k:r.k}));let u=0,s=0;for(let i=0;i<r.hm.length;i++){const x=r.hm[i]>=10,y=h.hm[i]>=10;if(x||y)u++;if(x&&y)s++}
 return{asal:d.asal,tgl:d.tgl,s:d.s,lama:[a.luas,a.bangun,a.tani,a.bahaya],sama:+(u?s/u:1).toFixed(3),pindah:r.G.ganti.map(v=>+(v/1000).toFixed(1))}}
// ringkasan angka untuk tabel, laporan, dan simpanan
function ringkas(r,o){const G=r.G;let tepi=0;const w=4e3/r.dx,ujung=G.jalur[G.jalur.length-1],ux=ujung%r.nx,uy=(ujung/r.nx)|0;
 for(const i of r.basah){if(r.hm[i]<10)continue;const x=i%r.nx,y=(i/r.nx)|0;if((x<2||y<2||x>r.nx-3||y>r.ny-3)&&Math.hypot(x-ux,y-uy)>w)tepi++}
 const n=Math.max(1,Math.floor(r.luas.length/60)),B=o.Q.B;return{...luasan(r),Qt:cuplik(o.Q),v:1,sig:r.sig,air:$('gnair').value,Qp:Math.round(Math.max(...o.Q.q)),r95:B?B.r95.map(Math.round):null,B:B?[+B.hw.toFixed(3),+(B.V/1e6).toFixed(3),+B.B.toFixed(1),+B.t.toFixed(3)]:null,T:o.Q.H?o.Q.H.T:'',mulai:o.Q.mulai,
  masuk:+(r.masuk/1e6).toFixed(2),galat:(r.masuk-r.keluar-r.sisa)/r.masuk,k:r.k,sel:Math.round(Math.sqrt(r.dx*r.dy)),jam:o.jam,km:+(G.jarak[G.jarak.length-1]/1000).toFixed(1),z0:+G.z0.toFixed(1),ke:+(r.keluar/1e6).toFixed(3),pl:r.palung?[Math.round(r.palung.w),+r.palung.D.toFixed(1),+r.palung.Dc.toFixed(1),o.ukur,o.q2,r.palung.laut?1:0]:null,taj:+G.tajuk.toFixed(1),sumber:r.sumber,isi:r.isi,bagian:+r.bagian.toFixed(3),lahan:r.lahan,tepi,
  L:r.luas.filter((_,i)=>i%n===0||i===r.luas.length-1),Lt:r.luas.map((_,i)=>+(i*r.selang/3600).toFixed(3)).filter((_,i)=>i%n===0||i===r.luas.length-1)}}
// luas tergenang ≥ 0,1 m, nilai terbesar, dan titik di sepanjang sungai utama; dipakai juga kartu hulu bendungan
// r.bagianBasah = bagian sel yang tergenang (sungai yang lebih sempit dari selnya); tanpa itu seluruh sel dihitung
function luasan(r){const s=r.dx*r.dy/1e6,G=r.G,B=r.bagianBasah,w=i=>B?B[i]:1;let a=0,t=0,b=0,hm=0,vm=0,ba=0;for(const i of r.basah){if(r.hm[i]<10)continue;a+=w(i);t+=G.tani[i]*w(i);b+=G.bangun[i]*w(i);if(r.bh[i]>=4)ba+=w(i);hm=Math.max(hm,r.hm[i]);vm=Math.max(vm,r.vm[i])}
 // titik km: sel terdalam di sekitar alur (±1 sel)
 const T=r.titik.map(p=>{let k=p.i;if(!r.palung)for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const i=p.i+y*r.nx+x;if(r.hm[i]>r.hm[k])k=i}return r.hm[k]>=10?[p.km,(r.tb[k]-1)/60,r.hm[k]/100,r.vm[k]/100,+(G.z[k]+r.hm[k]/100).toFixed(1),r.bh[k]]:[p.km]});
 // luas tiap kelas lahan = bagian kelas itu di sel yang tergenang × luas sel; kedalaman = rata-rata berbobot luas
 const J=HidroMedan.LAHAN.length,la=new Float64Array(J),ld=new Float64Array(J);let jl=0;if(r.lahan)for(const i of r.basah){if(r.hm[i]<10)continue;for(let q=0;q<J;q++){const v=G.lh[i*J+q]*w(i);la[q]+=v;ld[q]+=v*r.hm[i]/100;jl+=v}}
 const lh=[...la.keys()].filter(q=>la[q]).map(q=>[HidroMedan.LAHAN[q],+(la[q]*s/9/r.k/r.k).toFixed(3),+(ld[q]/la[q]).toFixed(2)]);
 return{lh,luas:+(a*s).toFixed(2),bahaya:+(ba*s).toFixed(2),tani:+(t*s).toFixed(2),bangun:+(b*s).toFixed(2),hm:hm/100,vm:vm/100,titik:T}}
// ---------- hasil ----------
// hidrograf masuk paling banyak ±60 titik: semua titik patah hidrograf bobol tetap ikut
function cuplik(Q){const n=Math.ceil(Q.t.length/60),p=Q.q.indexOf(Math.max(...Q.q));return Q.t.map((t,i)=>[+(t/3600).toFixed(3),+Q.q[i].toPrecision(5)]).filter((_,i)=>i%n===0||i===p||i===Q.t.length-1)}
const jam=v=>v<1?`${Math.round(v*60)} menit`:`${g(v,1)} jam`;
const grafik=(t,k)=>`<h3 class="gnh">${t}</h3><canvas class="gngr" data-gngr="${k}" role="img" aria-label="${t}"></canvas>`;
const NAMA=new Map(HidroMedan.LAHAN.map((k,i)=>[k,HidroGenanganPeta.KELAS.lh.t[i]])),urutLahan=d=>[...d.lh].sort((a,b)=>b[1]-a[1]),jumlah=d=>d.lh.reduce((a,x)=>a+x[1],0);
// daftar berbatang: panjang batang = bagian dari seluruh luas tergenang
const daftarLahan=d=>!d.lh||!d.lh.length?'':`<h3 class="gnh">Lahan yang tergenang</h3><ul class="gnlh">${urutLahan(d).map(([k,a,h])=>{const p=a/jumlah(d)*100;return `<li><b>${NAMA.get(k)}</b><span class="notr">${g(a*100,a<.1?1:0)} ha · ${g(p,1)}%</span><i class="gnbt" aria-hidden="true"><i style="width:${p.toFixed(1)}%;background:${HidroPetaLahan.KELAS[k][1]}"></i></i><small>dalam rata-rata ${g(h,1)} m</small></li>`}).join('')}</ul><div class="sm">Menurut citra satelit 2021; sawah yang sedang tidak ditanami bisa terbaca sebagai padang rumput.</div>`;
function buatGrafik(C,a){return C.map(c=>{const q=c.dataset[a]==='q',x=q?D.Qt.map(p=>p[0]):D.Lt,y=q?D.Qt.map(p=>p[1]):D.L;return HidroGenanganGrafik.buat(c,{x,y,akhir:D.jam,des:q?0:1,ubah:R&&(t=>peta.ke(t*3600/R.selang))})})}
let LP=null;// layar penuh; garis waktunya ikut animasi
const saatIni=()=>{if(R&&peta)(GP||GR).forEach(q=>q.saat(peta.saat()*R.selang/3600))};// GP = grafik di layar penuh; selama terbuka hanya itu yang mengikuti animasi
function pasangGrafik(){GR=buatGrafik([...$('gnres').querySelectorAll('[data-gngr]')],'gngr');saatIni()}
// waktu tiba = rentang antara palung paling dalam (tercepat, d.rt) dan palung paling dangkal yang dipakai di peta
function tiba(d,i){const b=d.titik[i][1],a=d.rt&&d.rt[i];if(a==null||a>=b)return b===undefined?'belum tiba':jam(b);if(b===undefined)return `paling cepat ${jam(a)}`;return b<1?Math.round(a*60)===Math.round(b*60)?jam(b):`${Math.round(a*60)}–${Math.round(b*60)} menit`:g(a,1)===g(b,1)?jam(b):`${g(a,1)}–${g(b,1)} jam`}
const ketTiba=d=>!d.pl?'':`<div class="sm">${d.rt?`<span>Rentang waktu tiba adalah taksiran: ${d.pl[3]?'paling cepat bila sungai 25% lebih licin':d.pl[4]?'paling cepat bila palung sungai lebih dalam dan 25% lebih licin':'paling cepat bila sungai 25% lebih licin'}, paling lambat menurut hitungan di peta.</span> `:''}<span>Untuk peringatan dini pakai angka yang paling cepat.</span></div>`;
const tabel=d=>`<div class="sc"><table><tr><th>Jarak di sungai</th><th>Air tiba</th><th>Terdalam (m)</th><th>Muka air maks (m)</th><th>Laju maks (m/s)</th><th>Bahaya</th></tr>${d.titik.map((t,i)=>`<tr><td>${t[0]} km</td>${t.length>1?`<td>${tiba(d,i)}</td><td>${g(t[2],1)}</td><td>${g(t[4],1)}</td><td>${g(t[3],1)}</td><td>H${t[5]}</td>`:`<td>${tiba(d,i)}</td><td>-</td><td>-</td><td>-</td><td>-</td>`}</tr>`).join('')}</table></div>${ketTiba(d)}`;
function pesan(d){const z=num('gndas'),o=[];
 if(d.isi==='ubin')o.push(['w',d.sumber==='berkas'?`<span>DEM Anda menutup ${g(d.bagian*100,0)}% daerah hitungan; sisanya memakai Terrain Tiles yang di dataran rendah bisa beberapa meter lebih tinggi.</span>`:'<b>Elevasi cadangan.</b> <span>Server elevasi belum bisa dihubungi, jadi dipakai Terrain Tiles yang di dataran rendah bisa beberapa meter lebih tinggi; luas genangan cenderung terlalu kecil.</span>']);
 else if(d.sumber==='berkas'&&d.bagian<.98)o.push(['nt',`<span>DEM Anda menutup ${g(d.bagian*100,0)}% daerah hitungan; sisanya memakai Copernicus GLO-30.</span>`]);
 if(!d.lahan)o.push(['w','<span>Tutupan lahan belum bisa diambil, jadi kekasaran memakai satu nilai (n 0,04) tanpa koreksi tajuk; luas genangan cenderung terlalu kecil. Coba hitung lagi.</span>']);
 if(isFinite(z)&&d.B&&Math.abs(z-d.z0)>5)o.push(['nt',`<span>Elevasi dasar isian ${g(z,1)} m, sedangkan DEM di titik itu ${g(d.z0,1)} m.</span> <span>Periksa letak bendungan dan acuan elevasinya.</span>`]);
 if(d.k>+$('gnsel').value)o.push(['nt',`<span>Daerahnya luas, jadi sel diperbesar menjadi ±${d.sel} m.</span>`]);
 if(d.pl&&d.pl[5])o.push(['nt',d.ke>=.05?`<span>${g(d.ke,1)} dari ${g(d.masuk,1)} juta m³ air sudah sampai laut di akhir simulasi.</span>`:'<span>Air banjir belum sampai laut di akhir simulasi. Pilih lama simulasi yang lebih panjang untuk melihat lanjutannya.</span>']);
 if(d.pl===null)o.push(['w','<span>Sungai di hilir tidak terbaca dari elevasi, jadi dihitung tanpa palung dan waktu tibanya cenderung terlalu lambat.</span>']);
 if(d.tepi>3)o.push(['w','<span>Genangan mencapai tepi daerah hitungan. Pilih jarak sungai yang lebih panjang.</span>']);
 return o.map(([k,t])=>`<div class="${k} mt">${t}</div>`).join('')}
const artiBahaya=id=>`${lip(id,'Arti tingkat bahaya H1 sampai H6','<div class="sc"><table><tr><th>Tingkat</th><th>Artinya</th></tr><tr><td>H1</td><td>Umumnya aman</td></tr><tr><td>H2</td><td>Tidak aman untuk mobil kecil</td></tr><tr><td>H3</td><td>Tidak aman untuk kendaraan, anak, dan lansia</td></tr><tr><td>H4</td><td>Tidak aman untuk orang dan kendaraan</td></tr><tr><td>H5</td><td>Bangunan biasa dapat rusak</td></tr><tr><td>H6</td><td>Semua jenis bangunan dapat runtuh</td></tr></table></div>')}`;
function hasil(d){const basi=sidik(isian().sig)!==d.sig;return `${basi?'<div class="w mt"><b>Isian berubah.</b> <span>Hasil di bawah memakai isian sebelumnya; tekan Hitung genangan untuk memperbaruinya.</span></div>':''}${R?`<div class="sm gnsum">${esc([R.sumberPeta||'','elevasi '+SUMBER[R.sumber],R.lahan?'tutupan lahan © ESA WorldCover 2021':''].filter(Boolean).join('; '))}</div><p class="gnaksi"><button type="button" class="btn" data-gn="png">Unduh PNG</button><button type="button" class="btn" data-gn="tif">Unduh GeoTIFF kedalaman</button></p>`:`<div class="nt mt"><span>${buka&&buka.jalan?'Membuka peta hitungan terakhir…':'Ringkasan hitungan terakhir. Tekan Hitung genangan untuk menampilkan petanya lagi.'}</span></div>`}
 <div class="gnbig">${[[g(d.Qp,0),'m³/s','debit puncak masuk'],[g(d.luas,1),'km²','luas yang pernah tergenang'],[g(d.bangun*100,0),'ha','permukiman tergenang'],[g(d.tani*100,0),'ha','lahan pertanian tergenang'],[g(d.masuk,1),'juta m³','air masuk'],[g(d.bahaya,1),'km²','daerah berbahaya (H4 sampai H6)']].map(([v,u,t])=>`<div><b class="notr">${v}</b><span><span>${u}</span> <span>${t}</span></span></div>`).join('')}</div>
 ${pesan(d)}${d.Qt?grafik('Debit masuk (m³/s)','q'):''}${grafik('Luas tergenang (km²)','l')}${tabelAlur(d)}<h3 class="gnh">Kapan air tiba</h3>${tabel(d)}${daftarLahan(d)}
 ${artiBahaya('gnbh')}
 ${rinci(`<b>Rumus:</b> <span>aliran 2D inersia lokal, sel ±${d.sel} m, ${d.jam} jam; kekasaran Manning menurut tutupan lahan.</span> ${d.pl?`<span>Palung sungai selebar ±${g(d.pl[0],0)} m dan sedalam ${d.pl[3]?`${g(d.pl[3],1)} m menurut isian Anda`:`±${g(d.pl[1],1)} m, yaitu sampai muka air sungai di data elevasi`}.</span> ${!d.pl[3]&&d.pl[4]?`<span>Waktu tiba tercepat memakai palung ±${g(d.pl[2],1)} m yang tepat mengalirkan debit 2 tahun (${g(d.pl[4],0)} m³/s).</span> `:''}`:''}<span>Selisih neraca air ${g(Math.abs(d.galat)*100,3)}%.</span>`,'<b>Rujukan:</b> <span class="notr">Bates dkk. (2010) J. Hydrol. 387; de Almeida dkk. (2012) WRR 48; Neal dkk. (2012) WRR 48; Chow (1959); Froehlich (1995); Barnes dkk. (2014); Ball dkk. (2019) ARR Buku 6.</span>',`<b>Batasan:</b> <span>untuk kajian awal; dasar sungai, tanggul, jembatan, anak sungai, dan pasang laut tidak ada di DEM, dan air di dekat bendungan bisa tiba lebih cepat dari hitungan.</span> <span>Penampang sungai ukur dan DEM rinci</span> <b>${KOSONG}</b>.`)}`}
const tanggal=t=>HidroAlurTerbaru.rentang(t);
function tabelAlur(d){const a=d.al;if(!a)return '';const b=[['Luas tergenang (km²)',1,1,d.luas],['Permukiman (ha)',100,0,d.bangun],['Lahan pertanian (ha)',100,0,d.tani],['Bahaya H4 sampai H6 (km²)',1,1,d.bahaya]];
 return `<h3 class="gnh">Pengaruh alur sungai terbaru</h3><div class="sc"><table><tr><th></th><th>Alur di data elevasi</th><th>Alur terbaru</th></tr>${b.map(([t,k,n,v],i)=>`<tr><td>${t}</td><td>${g(a.lama[i]*k,n)}</td><td><b>${g(v*k,n)}</b></td></tr>`).join('')}</table></div><div class="sm"><span>${a.asal==='citra'?'Alur dari citra Sentinel-2':'Alur dari berkas Anda'}</span>${a.asal==='citra'?` <span class="notr">${tanggal(a.tgl)}</span>`:''}. <span>Alur yang diganti ${g(a.pindah[0],1)} km; ${g(a.sama*100,0)}% daerah genangannya sama.</span> <span>Kedalaman dasar sungai</span> <b>${KOSONG}</b>.</div>${a.pindah[1]>0?`<div class="nt mt"><span>${g(a.pindah[1],1)} km alur terbaru menembus tanah lebih dari 10 m di atas sungai, jadi di ruas itu alur lama tetap dipakai.</span></div>`:''}`}
const terbalik=()=>$('gnair').value!=='banjir'&&num('gnatas')<=num('gndas');
function keterangan(){const Q=debit(),B=Q.B,m=$('gnair').value;if(terbalik())return '<span class="gnsalah">Elevasi puncak harus lebih tinggi dari elevasi dasar. Tulis desimal dengan koma, misalnya 53,175.</span>';if(Q.kurang)return Q.kurang;return `${B?`<span>Debit puncak bobol</span> <b class="notr">${g(B.Qp,0)} m³/s</b> <span>(rentang 95%: ${g(B.r95[0],0)}–${g(B.r95[1],0)})</span>, <span>rumus dan bukaannya diatur di</span> ${nomor()}.`:''}${Q.H?` <span>Banjir rencana ${Q.H.T}</span>, <span class="notr">${Q.H.nama} ${g(Math.max(...Q.H.q),0)} m³/s</span>.`:''}`}
function segarkan(){if(!box.isConnected)return;dariKrb();
 if(D&&!R&&!kerja&&tampak())buka=bukaHasil('gnbox',buka,D,n=>n===buka&&!R&&!kerja&&D&&cap(D)===n.c,r=>{if(r){R=HidroGenanganPeta.siap(r);tampil(false)}else nanti()});const k=$('gnket'),h=keterangan();if(k.__h!==h){k.__h=h;k.innerHTML=h}
 const o=outlet(),a=$('gnlat'),b=$('gnlon');a.placeholder=o?g(o[1],4):'mis. -3.55';HidroAlurTerbaru.tampil();b.placeholder=o?g(o[0],4):'mis. 126.84';
 const e=$('gnres'),r=D?hasil(D):'';if(e.__h!==r){e.__h=r;isiUlang(e,r);pasangGrafik()}box.dataset.nilai=D?`${g(D.luas,1)} km²`:'';if(!R)$('gnpt').hidden=true;try{ccApply(7)}catch(_){}}
// kartu atau tabnya dibuka maupun ditutup. ccApply menulis kelas yang sama berulang kali; itu bukan perubahan dan tidak boleh memicu penyegaran lagi
const pantauKelas=(X,f)=>X.forEach(x=>new MutationObserver(M=>{if(M.some(m=>m.oldValue!==x.className))f()}).observe(x,{attributes:true,attributeFilter:['class'],attributeOldValue:true}));
let tm=0;const nanti=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{segarkan()}catch(e){console.error(e)}},200)};
function baca(){let d=null;try{d=JSON.parse($('gndata').value||'null')}catch(_){}D=d&&d.v===1&&Array.isArray(d.titik)?d:null;if(!R||!D||R.sig!==D.sig)R=null;nanti()}
async function unduh(k){if(!R)return;const nm=((PG.pl&&PG.pl.das)||'DAS').replace(/[\\/:*?"<>|]+/g,' ').trim()||'DAS';
 if(k==='tif'){const v=Float32Array.from(R.hm,x=>x>=10?x/100:-9999);return HidroSimpan.save({filename:`Genangan 2D ${nm}.tif`,data:new Blob([HidroGenanganPeta.geotiff(v,R.nx,R.ny,R.bb)],{type:'image/tiff'})})}
 const q=peta.lapis(),c=HidroGenanganPeta.lembar(R,q,peta.saat(),dasarGbr,judul(q),sumber());return HidroSimpan.save({filename:`Genangan 2D ${nm}.png`,data:await new Promise(o=>c.toBlob(o,'image/png'))})}
const judul=q=>plTr(AIR[D.air])+': '+plTr(HidroGenanganPeta.LAPIS[q]==='Animasi'?'Kedalaman (m)':HidroGenanganPeta.LAPIS[q])+' · '+((PG.pl&&PG.pl.das)||'DAS');
const sumber=()=>[(R.sumberPeta||'').replace(/^Peta dasar: /,''),`Elevasi ${SUMBER[R.sumber]}. ESA WorldCover 2021.`].filter(Boolean);
// dipakai laporan 11.2 sesudah kartu Keruntuhan bendungan; null bila belum dihitung atau isiannya sudah berubah
function laporan(){if(!D||sidik(isian().sig)!==D.sig)return null;const d=D,T=['Jarak di sungai','Air tiba','Kedalaman maks (m)','Elevasi muka air maks (m)','Kecepatan maks (m/s)','Bahaya'];
 return{judul:'Genangan 2D di hilir bendungan',p:[`Aliran di hilir bendungan disimulasikan dengan model dua dimensi inersia lokal pada sel ±${d.sel} m selama ${d.jam} jam. Debit puncak yang masuk sebesar ${g(d.Qp,0)} m³/s${d.r95?` dengan rentang 95% ${g(d.r95[0],0)}–${g(d.r95[1],0)} m³/s`:''}. Luas yang tergenang sedikitnya 0,1 m mencapai ${g(d.luas,1)} km², termasuk ${g(d.bangun*100,0)} ha permukiman dan ${g(d.tani*100,0)} ha lahan pertanian. Daerah dengan tingkat bahaya H4 sampai H6 seluas ${g(d.bahaya,1)} km².`,
  `Elevasi diambil dari ${SUMBER[d.sumber]}${d.isi&&d.isi!==d.sumber?' dan '+SUMBER[d.isi]:''}${d.taj>0?', dikoreksi terhadap tajuk pohon':''}; kekasaran mengikuti tutupan lahan ESA WorldCover 2021.${d.al?` Letak alur sungai diperbarui dari ${d.al.asal==='citra'?`citra Sentinel-2 ${tanggal(d.al.tgl)}`:'garis sungai pengguna'} sepanjang ${g(d.al.pindah[0],1)} km; dengan alur di data elevasi, luas tergenang ${g(d.al.lama[0],1)} km².`:''} Dasar sungai, tanggul, jembatan, anak sungai, dan pasang laut tidak termasuk, sehingga hasil ini untuk kajian awal.${d.pl?` Sungai dihitung dengan palungnya sendiri di dalam sel (Neal dkk., 2012), selebar ±${g(d.pl[0],0)} m dan sedalam ±${g(d.pl[3]||d.pl[1],1)} m ${d.pl[3]?'menurut data pengguna':'sampai muka air sungai di data elevasi, bukan hasil ukur'}.${d.rt?` Waktu tiba disajikan sebagai rentang; batas tercepat memakai ${!d.pl[3]&&d.pl[4]?`palung sedalam ±${g(d.pl[2],1)} m yang tepat mengalirkan debit 2 tahun ${g(d.pl[4],0)} m³/s dan `:''}kekasaran sungai 25% lebih kecil.`:''}`:''} Penampang sungai hasil ukur dan DEM rinci [data perlu dilengkapi].`],
  tabel:{head:T,rows:d.titik.map((t,i)=>[t[0]+' km',...(t.length>1?[tiba(d,i),g(t[2],1),g(t[4],1),g(t[3],1),'H'+t[5]]:[tiba(d,i),'-','-','-','-'])])},
  lahan:d.lh&&d.lh.length?{head:['Tutupan lahan','Luas tergenang (ha)','Bagian (%)','Kedalaman rata-rata (m)'],rows:urutLahan(d).map(([k,a,h])=>[NAMA.get(k),g(a*100,1),g(a/jumlah(d)*100,1),g(h,1)])}:null,
  gambar:R?['hm','tb',...(R.L?['lh']:[])].map(q=>({cap:q==='lh'?'Tutupan lahan yang tergenang di hilir bendungan':HidroGenanganPeta.LAPIS[q]==='Waktu tiba'?'Waktu tiba air di hilir bendungan':'Kedalaman maksimum genangan di hilir bendungan',c:HidroGenanganPeta.lembar(R,q,0,dasarGbr,judul(q),sumber())})):[]}}
// ---------- pemasangan ----------
HidroAlurTerbaru.pasang(box,{maju,kabar,isian:()=>({p:letak(),km:+$('gnjar').value,k:+$('gnsel').value,f:$('gndem').files[0]}),nilai:()=>HidroAlurTerbaru.nilai(letak(),+$('gnjar').value)});
box.addEventListener('input',e=>{if(/^gn(das|atas|vol)$/.test(e.target.id))keKrb(e.target.id);nanti()});
box.addEventListener('change',e=>{if(e.target.id==='gndata')return baca();if(/^gn(das|atas|vol)$/.test(e.target.id))keKrb(e.target.id);nanti()});
box.addEventListener('click',e=>{const b=e.target.closest('[data-gn]');if(!b)return;const k=b.dataset.gn;if(k==='hitung')hitung();else if(k==='henti')henti();else if(k==='png'||k==='tif')unduh(k).catch(err=>{if(!err||err.code!=='declined')kabar('Berkas belum tersimpan. Coba lagi.','er')})});
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#krbox'))nanti()});document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#krbox'))nanti()});
// isi #p7 ditulis ulang setiap peta berubah; kartu ini dipasang lagi sebagai kartu terakhir tanpa kehilangan isian dan hasil
new MutationObserver(()=>[...GR,...GP||[]].forEach(q=>q.ulang())).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme']});
const p7=$('p7'),pasang=()=>{if(p7&&box.parentNode!==p7){p7.appendChild(box);nanti()}};if(p7){new MutationObserver(pasang).observe(p7,{childList:true});pasang();pantauKelas([p7,box],nanti)}
const out=$('out');if(out)new MutationObserver(nanti).observe(out,{childList:true});
window.HidroGenanganKartu={laporan,hasil:()=>R,peta:()=>peta,alat:{SUMBER,outlet,sidik,maju,kabar,dasarPeta,luasan,daftarLahan,urutLahan,jumlah,NAMA,artiBahaya,cap,simpanHasil,bukaHasil,pantauKelas}};
})();
