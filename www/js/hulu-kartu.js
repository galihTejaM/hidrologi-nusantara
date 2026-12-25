// ===== Kartu 2D banjir di hulu bendungan (tab 10) =====
// Alur: lama hujan dan kala ulang → hujan efektif per jam dari mesin kartu Skenario HSS 1, 2, 3 harian (hujan-berurutan.js) → elevasi dan tutupan lahan
// di dalam batas DAS (genangan-sumber.js) → Web Worker hulu-kerja.js (hulu-medan.js + hulu-mesin.js) → peta animasi 2D/3D (hulu-peta3d.js; genangan-peta.js bila WebGL2 tidak ada, dan untuk gambar unduhan).
// Hujan jatuh langsung di semua sel DAS dan mengalir sampai titik keluar; debitnya selalu ditampilkan bersama hidrograf aplikasi untuk hujan yang sama.
// Hanya membaca hasil tab 5 (LAST): debit desain tidak berubah. Peta tidak disimpan; ringkasan angkanya disimpan di #hldata. Kelas norc: laporan memakai kartu.laporan().
(function(){'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-',KOSONG='[data perlu dilengkapi]',A=HidroGenanganKartu.alat,L5=()=>typeof LAST!=='undefined'?LAST:null;
const KALA=['1.01','2','5','10','20','25','50','100','200','500','1000','0.5PMF','PMF'],namaT=t=>t==='PMF'?'PMF':t==='0.5PMF'?'0,5 PMF':t.replace('.',',')+' tahun';
// ukuran sel dipilih dari luas DAS: paling halus yang jumlah selnya masih di bawah batas ini (Way Apu 451 km²: ±123 m dan ±61 m)
const SEL={cepat:32000,teliti:130000},K1=[1,2,3,4,5,6,10,12,15,20,30],MAKS_1S=8e6;// paling banyak 8 juta titik elevasi 1″ (±85 km × 85 km)
let GR=[],GP=null,kerja=null,batal=0,R=null,peta=null,D=null,dasarGbr=null,simpan=null;// R = hasil lengkap di memori, D = ringkasan tersimpan
const sel=(id,lab,O,a)=>`<div class="fld"><label for="${id}">${lab}</label><select id="${id}">${O.map(([v,t])=>`<option value="${v}"${v===a?' selected':''}>${t}</option>`).join('')}</select></div>`;
const box=document.createElement('div');box.className='card norc';box.id='hlbox';box.dataset.nilai='';
box.innerHTML=`<h2>2D banjir di hulu bendungan</h2><div class="sub kk">Lihat hujan lebat mengalir dari seluruh DAS sampai ke bendungan.</div>
 <div class="g">${sel('hlhari','Lama hujan berturut-turut',[1,2,3].map(n=>[String(n),`${24*n} jam (${n} hari)`]),'1')}${sel('hlkala','Kala ulang',KALA.map(t=>[t,namaT(t)]),'100')}${sel('hlsel','Mode hitungan',[['cepat','Standar'],['teliti','Performa tinggi']],'cepat').replace('</div>','<small>Standar untuk semua HP. Performa tinggi lebih teliti, untuk HP kelas atas.</small></div>')}<div class="fld"><label for="hllebar">Lebar sungai di titik keluar (m), opsional</label><input id="hllebar" type="number" step="any" min="0" inputmode="decimal"><small id="hllbket"></small></div></div><div class="gnket" id="hlket"></div>
 <details class="lip" id="hlopsi"><summary>DEM sendiri</summary><div class="g"><div class="fld"><label for="hldem">DEM DAS sendiri (GeoTIFF), opsional</label><input id="hldem" type="file" accept=".tif,.tiff"><small>Misalnya DEMNAS atau LiDAR.</small></div></div></details>
 <input type="hidden" id="hldata" value=""><p class="gnaksi"><button type="button" class="btn pri" data-hl="hitung">Hitung banjir</button><button type="button" class="btn" data-hl="henti" hidden>Hentikan</button></p>
 <div id="hlst" role="status" aria-live="polite"></div><div id="hlpt" hidden></div><div id="hlres"></div>`;
// ---------- hujan dan hidrograf pembanding ----------
const KURANG={hss:'Hidrograf tab 5 belum dapat dihitung.',harian:'Hujan harian dari tab 1 belum ada.',tahun:'Hujan harian belum sampai 10 tahun.',T:'Hujan untuk kala ulang ini tidak dapat dihitung dari data yang ada.',das:'Batas DAS belum diimpor di tab 1.'};
const batas=()=>PG.polys.filter(p=>p.on&&p.rings&&p.rings.length).map(p=>p.rings);
// hasil disimpan selama LAST, HSS, dan laju resapan sama; menghitung satu kala ulang memerlukan semua kejadian hujan di data
function hujan(){const L=L5(),k=window.HidroHss?HidroHss.utama():'S',t=$('hlkala').value,n=+$('hlhari').value,P=/PMF/.test(t),x=P&&t!=='PMF'?.5:1;if(!L||!L['q'+k])return{kurang:'hss'};
 const v=HidroSkenarioHarian.laju().v;if(!simpan||simpan.L!==L||simpan.k!==k||simpan.v!==v)simpan={L,k,v,B:HidroBerurutan.bahan(L,k,v),S:new Map()};const B=simpan.B;if(B.kurang)return{kurang:B.kurang};
 const T=P?'PMF':+t;if(!simpan.S.has(T))simpan.S.set(T,HidroBerurutan.skenario(B,T));const S=simpan.S.get(T);if(!simpan.S.has(2))simpan.S.set(2,HidroBerurutan.skenario(B,2));const S2=simpan.S.get(2);if(!S||!S2)return{kurang:'T'};const r=S.r[n-1];
 return{n,t,P:r.P*x,Pe:r.Pe*x,pe:r.jamPe.map(v=>v*x),q:r.q.map(v=>v*x),qp:r.qp*x,q2:S2.r[0].qp,tp:r.tp,thn:r.thn,nama:HidroHss.nama(k),A:L.A}}
// hujan berhenti di jam 24n; sesudahnya ditambah waktu surut 12 jam, lebih lama untuk DAS besar (sebanding akar luas)
const lama=(n,luas)=>24*n+Math.min(48,Math.max(12,Math.round(.56*Math.sqrt(luas))));
// luas poligon (km²): cincin pertama dikurangi lubangnya
const luasDas=P=>{const q=HidroMedan.derajat(P[0][0][0][1]),L=r=>{let a=0;for(let i=0,j=r.length-1;i<r.length;j=i++)a+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return Math.abs(a/2)};return P.reduce((s,C)=>s+C.reduce((t,r,i)=>i?t-L(r):L(r),0),0)*q.x*q.y/1e6};
function isian(){const P=batas(),H=P.length?hujan():{kurang:'das'},b=$('hldem').files[0],o=P.length?A.outlet():null;if(H.kurang)return{H,sig:''};
 const w=+$('hllebar').value,lebar=w>0?w:0,luas=luasDas(P),km1=Math.pow(30.87/1000,2),k=K1.find(k=>luas/(k*k*km1)<=SEL[$('hlsel').value])||30;let h=0;for(const C of P)for(const r of C)for(const v of r)h=(h*31+v[0]*1e5+v[1]*7e5)%1e9;
 return{H,P,o,b,k,luas,lebar,jam:lama(H.n,luas),sig:JSON.stringify(['m2',+H.q2.toPrecision(5),lebar,H.n,H.t,H.pe.map(v=>+v.toPrecision(4)),+H.qp.toPrecision(5),Math.round(h),o&&o.slice(0,2).map(v=>+v.toFixed(5)),$('hlsel').value,b?b.name+b.size:''])}}
// ---------- hitung ----------
const catat=()=>{const e=$('hldata');e.value=JSON.stringify(D);e.dispatchEvent(new Event('change',{bubbles:true}))},selesai=()=>{kerja.terminate();kerja=null;tombol(false);kabar('')};
const kabar=(t,k)=>A.kabar(t,k,$('hlst')),maju=(t,p)=>A.maju(t,p,$('hlst')),kurang=k=>`<span>${KURANG[k]}</span> <b>${KOSONG}</b>`;
const tombol=v=>{box.querySelector('[data-hl=hitung]').disabled=v;box.querySelector('[data-hl=henti]').hidden=!v};
function henti(){batal++;if(kerja){kerja.terminate();kerja=null}tombol(false);kabar('')}
async function hitung(){const o=isian(),n=++batal,sah=()=>n===batal;if(o.H.kurang)return kabar(kurang(o.H.kurang));
 const V=o.P.flat(2),X=V.map(v=>v[0]),Y=V.map(v=>v[1]),mn=a=>a.reduce((p,q)=>Math.min(p,q)),mx=a=>a.reduce((p,q)=>Math.max(p,q)),bb=[mn(X)-.004,mn(Y)-.004,mx(X)+.004,mx(Y)+.004];
 if((bb[2]-bb[0])*(bb[3]-bb[1])*3600*3600>MAKS_1S)return kabar('DAS ini terlalu luas untuk hitungan 2D di perangkat. Batasnya kira-kira 85 km × 85 km.','er');
 tombol(true);if(peta)peta.henti();
 try{maju('Mengambil elevasi DAS…',.01);const E=await HidroGenanganSumber.elevasi(bb,o.k,o.b,p=>sah()&&maju('Mengambil elevasi DAS…',.01+.19*p));if(!sah())return;
  const L=await HidroGenanganSumber.lahan(E,p=>sah()&&maju('Mengambil tutupan lahan…',.2+.08*p));if(!sah())return;
  const akhir=o.jam*3600,s=Math.max(1800,Math.ceil(akhir/170/600)*600),F=[];
  const h=await new Promise((ok,no)=>{kerja=new Worker('js/hulu-kerja.js');let ada=false;kerja.onerror=()=>ada?selesai():no(new Error('kerja'));kerja.onmessage=e=>{const m=e.data;if(!sah())return;if(m.galat)ada?selesai():no(Object.assign(new Error(m.galat),{jelas:/^Batas/.test(m.galat)}));else if(m.tahap)maju('Menyiapkan alur sungai…',.28+.04*m.p);else if(m.ulang)F.length=0;else if(m.b){F.push(m.b);maju(`Mengalirkan hujan, jam ke-${Math.floor(m.p*o.jam)} dari ${o.jam}…`,Math.min(.99,.32+.67*m.p))}else if(m.r!==undefined)maju('Menaksir rentang debit…',Math.min(.99,m.r));else if(m.rentang){selesai();D.rt=m.rentang.map(v=>+v.toPrecision(5));catat();segarkan()}else{ada=true;maju('Menaksir rentang debit…',0);ok(m.selesai)}};
   kerja.postMessage({medan:{z:E.z,L:L||new Uint8Array(9*E.nx*E.ny),nx:E.nx,ny:E.ny,k:E.k,bb:E.bb,batas:o.P,keluar:o.o&&o.o.slice(0,2)},pe:o.H.pe,q2:o.H.q2,lebar:o.lebar,akhir,sel:s,H:40,gpu:$('hlsel').value==='teliti'},[E.z.buffer])});
  if(!sah())return;const G=h.G;
  const garis=o.P.flatMap(C=>C.map(r=>r.map(v=>[(v[0]-G.bb[0])/(G.bb[2]-G.bb[0])*G.nx,(G.bb[3]-v[1])/(G.bb[3]-G.bb[1])*G.ny]))).map(jarang);
  R=HidroGenanganPeta.siap({...h,nx:G.nx,ny:G.ny,dx:G.dx,dy:G.dy,bb:G.bb,awal:G.awal,F,selang:s,k:E.k,sumber:E.sumber,isi:E.isi,bagian:E.bagian,lahan:!!L,L,sig:A.sidik(o.sig),garis,tanda:'Titik keluar',kotak:kotak(garis,G)});D=ringkas(R,o);catat();
  $('hlpt').hidden=false;if(!peta){peta=HidroHuluPeta.buat($('hlpt'),t=>(GP||GR).forEach(q=>q.saat(t)),'Peta banjir 2D di hulu bendungan');HidroLayarPenuh.pasang({box,el:$('hlpt'),pas:()=>peta.pas(),judul:()=>`<span>Hujan ${skenario(D)},</span> <span>${namaT(D.T)}</span>`,grafik:()=>[['q','Debit (m³/s)'],['p','Hujan efektif (mm/jam)'],['l','Luas tergenang (km²)']],ganti:c=>{GP=c&&buatGrafik(c,'lpgr');saatIni()}})}peta.dasar(null,null);dasarGbr=null;peta.pasang(R,!matchMedia('(prefers-reduced-motion:reduce)').matches);segarkan();$('hlst').scrollIntoView({block:'start',behavior:'smooth'});
  const r=R;A.dasarPeta(r,()=>peta,()=>R===r,i=>{dasarGbr=i;nanti()})}
 catch(e){if(!sah())return;henti();if(!e.jelas)console.error(e);kabar(e.jelas?esc(e.message):'Hitungan belum berhasil. Periksa sambungan internet lalu coba lagi.','er')}}
// titik batas yang berjarak kurang dari satu sel dilewati, supaya menggambar ulang tiap bingkai animasi tetap ringan
function jarang(q){let a=null;return q.filter(p=>!a||Math.hypot(p[0]-a[0],p[1]-a[1])>=1?(a=p,true):false)}
const kotak=(Q,G)=>{let a=G.nx,b=0,c=G.ny,d=0;for(const q of Q)for(const[x,y]of q){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}const p=Math.max(b-a,d-c)*.04;return[Math.max(0,a-p),Math.max(0,c-p),Math.min(G.nx,b+p),Math.min(G.ny,d+p)]};
// ringkasan untuk grafik, tabel, laporan, dan simpanan; deret dicuplik paling banyak ±80 titik, puncaknya selalu ikut
function cuplik(q,m=80){const n=Math.ceil(q.length/m);let p=0;q.forEach((v,i)=>{if(v[1]>q[p][1])p=i});return q.filter((_,i)=>i%n===0||i===p||i===q.length-1).map(([t,v])=>[+t.toFixed(2),+v.toPrecision(4)])}
function ringkas(r,o){const H=o.H,q=r.q.reduce((a,b)=>b[1]>a[1]?b:a),L=r.luas.map((v,i)=>[i*r.selang/3600,v]);
 return{...A.luasan(r),v:1,sig:r.sig,n:H.n,T:H.t,thn:H.thn||0,P:+H.P.toFixed(1),Pe:+H.Pe.toFixed(1),pe:H.pe.map(v=>+v.toFixed(2)),nama:H.nama,qp2:+q[1].toPrecision(5),tp2:+q[0].toFixed(1),qp:+H.qp.toPrecision(5),tp:H.tp,w:+r.lebar.toFixed(1),dl:+r.dalam.toFixed(2),wi:o.lebar>0,q2:cuplik(r.q),q:cuplik(H.q.map((v,i)=>[i,v]).filter(v=>v[0]<=o.jam)),
  L:cuplik(L),jam:o.jam,masuk:+(r.masuk/1e6).toFixed(2),keluar:+(r.keluar/1e6).toFixed(2),galat:(r.masuk-r.keluar-r.sisa)/r.masuk,A2:+r.G.luas.toFixed(1),A:+H.A.toFixed(1),k:r.k,sel:Math.round(Math.sqrt(r.dx*r.dy)),halus:o.k,cara:r.cara,sumber:r.sumber,isi:r.isi,bagian:+r.bagian.toFixed(3),lahan:r.lahan}}
// ---------- hasil ----------
// koefisien Creager debit puncak 2D; di atas 150 tidak wajar (kartu Kewajaran debit puncak)
const crC=d=>window.HidroBendungan?HidroBendungan.crC(d.qp2,d.A2):NaN;
// debit 2D yang tidak wajar tidak ditampilkan di kartu dan laporan (keputusan pengguna); nilainya tetap ada di #hldata
const lewat=d=>crC(d)>150&&d.keluar/d.masuk>=.5;
const rentang=d=>d.rt.map(v=>g(v,0)).join('–');// debit 2D bila kekasaran ±25% dan lebar sungai 0,5–1,5 kali
const beda=d=>d.qp>0?(d.qp2/d.qp-1)*100:NaN,skenario=d=>`${24*d.n} jam`;
const grafik=(t,k,leg='')=>`<h3 class="gnh">${t}</h3>${leg}<canvas class="gngr" data-hlgr="${k}" role="img" aria-label="${t}"></canvas>`;
const legenda=d=>`<div class="hlleg">${lewat(d)?'<span><i></i>':'<span><i></i><span>Model 2D</span></span><span><i class="p"></i>'}<span>Hidrograf tab 5</span> <span class="notr">(${d.nama})</span></span></div>`;
function buatGrafik(C,a){const ke=R&&(t=>peta.ke(t*3600/R.selang)),k=q=>q.map(p=>p[0]),v=q=>q.map(p=>p[1]),O={q:lewat(D)?{x:k(D.q),y:v(D.q),des:0}:{x:k(D.q2),y:v(D.q2),des:0,dua:{x:k(D.q),y:v(D.q),n:D.nama.replace(/^HSS /,'')}},p:{x:D.pe.map((_,i)=>i),y:D.pe,des:1,batang:true},l:{x:k(D.L),y:v(D.L),des:1}};
 return C.map(c=>HidroGenanganGrafik.buat(c,{...O[c.dataset[a]],akhir:D.jam,ubah:ke}))}
const saatIni=()=>{if(R&&peta)(GP||GR).forEach(q=>q.saat(peta.saat()*R.selang/3600))};// GP = grafik di layar penuh; selama terbuka hanya itu yang mengikuti animasi
function pasangGrafik(){GR=buatGrafik([...$('hlres').querySelectorAll('[data-hlgr]')],'hlgr');saatIni()}
const tabel=d=>`<div class="sc"><table><tr><th>Jarak dari titik keluar</th><th>Terdalam (m)</th><th>Muka air maks (m)</th><th>Laju maks (m/s)</th><th>Bahaya</th></tr>${d.titik.map(t=>`<tr><td>${t[0]} km</td>${t.length>1?`<td>${g(t[2],1)}</td><td>${g(t[4],1)}</td><td>${g(t[3],1)}</td><td>H${t[5]}</td>`:'<td>-</td><td>-</td><td>-</td><td>-</td>'}</tr>`).join('')}</table></div>`;
function pesan(d){const o=[],s=d.keluar/d.masuk;
 if(!(s>=.5))o.push(['w',`<b>Hujan ini terlalu kecil untuk model 2D.</b> <span>Baru ${g(s*100,0)}% air yang keluar dari DAS di akhir hitungan karena lapisan air tipis tertahan di lereng. Pakai debit hidrograf tab 5.</span>`]);
 else if(lewat(d))o.push(['w',`<b>Debit model 2D tidak ditampilkan karena terlalu besar.</b> <span>Nilainya di atas kurva Creager C150 (C = ${g(crC(d),0)}), batas atas banjir yang wajar untuk luas DAS ini. Pakai animasinya untuk melihat pola aliran saja.</span>`]);
 else if(d.tp2>d.jam*.97)o.push(['w','<span>Debit masih naik di akhir hitungan, jadi puncaknya belum tercapai.</span>']);
 if(d.isi==='ubin')o.push(['w','<b>Elevasi cadangan.</b> <span>Server elevasi belum bisa dihubungi, jadi dipakai Terrain Tiles yang lebih kasar. Coba hitung lagi nanti.</span>']);
 if(!d.lahan)o.push(['w','<span>Tutupan lahan belum bisa diambil, jadi kekasaran lereng memakai satu nilai (n 0,04). Coba hitung lagi.</span>']);
 if(Math.abs(d.A2/d.A-1)>.03)o.push(['nt',`<span>Luas DAS di peta ${g(d.A2,1)} km², sedangkan luas di tab 3 ${g(d.A,1)} km²; debit kedua cara jadi kurang sebanding.</span>`]);
 if(d.k>d.halus)o.push(['nt',`<span>Daerahnya luas, jadi sel diperbesar menjadi ±${d.sel} m.</span>`]);
 return o.map(([k,t])=>`<div class="${k==='w'?'w utuh':k} mt">${t}</div>`).join('')}
function hasil(d,basi){const b=beda(d);return `${basi?'<div class="w mt"><b>Isian berubah.</b> <span>Hasil di bawah memakai isian sebelumnya; tekan Hitung banjir untuk memperbaruinya.</span></div>':''}${R?`<div class="sm gnsum">${esc([R.sumberPeta||'','elevasi '+A.SUMBER[R.sumber],R.lahan?'tutupan lahan © ESA WorldCover 2021':''].filter(Boolean).join('; '))}</div><p class="gnaksi"><button type="button" class="btn" data-hl="png">Unduh PNG</button><button type="button" class="btn" data-hl="tif">Unduh GeoTIFF kedalaman</button></p>`:'<div class="nt mt"><span>Ringkasan hitungan terakhir. Tekan Hitung banjir untuk menampilkan petanya lagi.</span></div>'}
 <h3 class="gnh"><span>Hujan ${skenario(d)},</span> <span>${namaT(d.T)}</span></h3>
 <div class="gnbig">${[...(lewat(d)?[]:[[g(d.qp2,0),'m³/s',`debit puncak model 2D${d.rt?`</span> <span>dengan rentang</span> <span class="notr">${rentang(d)}`:''}`]]),[g(d.qp,0),'m³/s','debit puncak hidrograf tab 5'],[g(d.tp2,1),'jam','puncak 2D sejak hujan mulai'],[g(d.masuk,1),'juta m³','hujan efektif di DAS'],[g(d.luas,1),'km²','luas yang pernah tergenang'],[g(d.bangun*100,0),'ha','permukiman tergenang']].map(([v,u,t])=>`<div><b class="notr">${v}</b><span><span>${u}</span> <span>${t}</span></span></div>`).join('')}</div>
 ${pesan(d)}${lewat(d)?'<div class="nt mt"><span>Debit desain tetap memakai hidrograf tab 5.</span></div>':d.keluar/d.masuk>=.5&&isFinite(b)?`<div class="nt mt"><span>Puncak model 2D ${g(Math.abs(b),0)}% ${b<0?'lebih rendah':'lebih tinggi'} dari hidrograf tab 5.</span> ${d.rt&&d.qp>=d.rt[0]&&d.qp<=d.rt[1]?'<span>Hidrograf tab 5 masih di dalam rentangnya.</span> ':''}<span>Debit desain tetap memakai hidrograf tab 5.</span></div>`:''}
 ${grafik('Debit di titik keluar DAS (m³/s)','q',legenda(d))}${grafik('Hujan efektif (mm/jam)','p')}${grafik('Luas tergenang (km²)','l')}<h3 class="gnh">Di sepanjang sungai utama</h3>${tabel(d)}${A.daftarLahan(d)}
 ${A.artiBahaya('hlbh')}
 ${rinci(`<b>Rumus:</b> <span>aliran 2D inersia lokal, sel ±${d.sel} m, ${d.jam} jam; hujan efektif dari tab 5 jatuh merata di seluruh DAS.</span> ${d.w?`<span>Sungai di titik keluar selebar ${g(d.w,0)} m dan sedalam ${g(d.dl,1)} m; ${d.wi?'lebarnya dari isian Anda':'lebarnya taksiran rumus umum'}.</span> ${lewat(d)?'':`<span>${d.wi?'Rentang debit: kekasaran ±25%.':'Rentang debit: kekasaran ±25% dan lebar sungai 0,5–1,5 kali.'}</span> `}`:''}<span>Selisih neraca air ${g(Math.abs(d.galat)*100,3)}%.</span>${d.cara?` <span>${d.cara==='gpu'?'Dihitung dengan GPU (chip grafis).':'Dihitung dengan CPU (prosesor).'}</span>`:''}`,'<b>Rujukan:</b> <span class="notr">Bates dkk. (2010) J. Hydrol. 387; Neal dkk. (2012) WRR 48; Andreadis dkk. (2013) WRR 49; Barnes dkk. (2014); Jarrett (1984) J. Hydraul. Eng. 110; Ball dkk. (2019) ARR Buku 6.</span>',`<b>Batasan:</b> <span>untuk kajian awal; aliran dasar, genangan waduk, dan dasar sungai yang sebenarnya tidak dihitung, dan debit 2D masih ikut berubah bila ukuran sel diganti.</span> <span>Lebar sungai di gambar, laju partikel, dan tinggi medan 3D di peta hanya gambaran, bukan skala sebenarnya.</span> <span>${d.w&&!d.wi?'Lebar sungai terukur dan debit banjir terukur untuk kalibrasi':'Debit banjir terukur untuk kalibrasi'}</span> <b>${KOSONG}</b>.`)}`}
function keterangan(H){if(H.kurang)return kurang(H.kurang);return `<span>Hujan ${g(H.P,1)} mm, yang mengalir ${g(H.Pe,1)} mm.</span> <span>Debit puncak hidrograf tab 5</span> <b class="notr">${g(H.qp,0)} m³/s</b>${H.thn?`. <span>Pembagian hujan per hari dari kejadian tahun ${H.thn}.</span>`:'.'}`}
const tampak=()=>{const p=box.closest('section');return box.isConnected&&p&&!p.classList.contains('hid')&&!box.closest('.min')};
// hujan hanya dihitung saat kartu terbuka, karena memerlukan semua kejadian hujan di data
function segarkan(){if(!tampak())return;const o=isian(),k=$('hlket'),h=keterangan(o.H);if(k.__h!==h){k.__h=h;k.innerHTML=h}$('hllbket').textContent=o.H.kurang?'Jarak antartebing sungai.':`Jarak antartebing sungai. Bila kosong dipakai taksiran ${g(HidroHuluMedan.lebar(o.H.q2),0)} m.`;
 const e=$('hlres'),r=D?hasil(D,A.sidik(o.sig)!==D.sig):'';if(e.__h!==r){e.__h=r;isiUlang(e,r);if(D)pasangGrafik();else GR=[]}box.dataset.nilai=D&&!lewat(D)?`${g(D.qp2,0)} m³/s`:'';if(!R)$('hlpt').hidden=true;try{ccApply(7)}catch(_){}}
let tm=0;const nanti=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{segarkan()}catch(e){console.error(e)}},200)};
function baca(){let d=null;try{d=JSON.parse($('hldata').value||'null')}catch(_){}D=d&&d.v===1&&Array.isArray(d.q2)?d:null;if(!R||!D||R.sig!==D.sig)R=null;nanti()}
const judul=q=>[plTr(HidroGenanganPeta.LAPIS[q]==='Animasi'?'Kedalaman (m)':HidroGenanganPeta.LAPIS[q]),`${plTr('Hujan')} ${skenario(D)}, ${plTr(namaT(D.T))}`,(PG.pl&&PG.pl.das)||'DAS'].join(' · ');
const sumber=()=>[(R.sumberPeta||'').replace(/^Peta dasar: /,''),`Elevasi ${A.SUMBER[R.sumber]}. ESA WorldCover 2021.`].filter(Boolean);
async function unduh(k){if(!R)return;const nm=`${(PG.pl&&PG.pl.das)||'DAS'} ${skenario(D)} ${namaT(D.T)}`.replace(/[\\/:*?"<>|]+/g,' ').trim();
 if(k==='tif')return HidroSimpan.save({filename:`Banjir 2D hulu ${nm}.tif`,data:new Blob([HidroGenanganPeta.geotiff(Float32Array.from(R.hm,x=>x>=10?x/100:-9999),R.nx,R.ny,R.bb)],{type:'image/tiff'})});
 const q=peta.lapis(),c=HidroGenanganPeta.lembar(R,q,peta.saat(),dasarGbr,judul(q),sumber());return HidroSimpan.save({filename:`Banjir 2D hulu ${nm}.png`,data:await new Promise(o=>c.toBlob(o,'image/png'))})}
// dipakai laporan 11.2 di bab hidrograf; null bila belum dihitung atau isiannya sudah berubah
function laporan(){if(!D)return null;const o=isian();if(o.H.kurang||A.sidik(o.sig)!==D.sig)return null;const d=D,b=beda(d),layak=d.keluar/d.masuk>=.5,T=namaT(d.T);
 return{judul:'Simulasi banjir 2D di hulu bendungan',p:[`Hujan ${skenario(d)} ${/PMF/.test(d.T)?T:'kala ulang '+T} sebesar ${g(d.P,1)} mm dijatuhkan merata di seluruh DAS sebagai hujan efektif ${g(d.Pe,1)} mm, lalu dialirkan dengan model dua dimensi inersia lokal pada sel ±${d.sel} m selama ${d.jam} jam. ${lewat(d)?`Debit puncak model 2D tidak disajikan karena melewati kurva Creager C150 (C = ${g(crC(d),0)}), batas atas banjir yang wajar untuk luas DAS ini; hidrograf ${d.nama} memberi ${g(d.qp,0)} m³/s.`:layak?`Debit puncak di titik keluar DAS menurut model 2D sebesar ${g(d.qp2,0)} m³/s pada jam ke-${g(d.tp2,1)}, sedangkan hidrograf ${d.nama} memberi ${g(d.qp,0)} m³/s; model 2D ${g(Math.abs(b),0)}% ${b<0?'lebih rendah':'lebih tinggi'}.${d.rt?` Rentang debit model 2D ${rentang(d)} m³/s bila kekasaran diubah ±25%${d.wi?'':' dan lebar sungai 0,5–1,5 kali'}.`:''}`:`Hujan ini terlalu kecil untuk model 2D karena baru ${g(d.keluar/d.masuk*100,0)}% air yang keluar di akhir hitungan, sehingga debit puncaknya tidak dipakai.`} Luas yang tergenang sedikitnya 0,1 m mencapai ${g(d.luas,1)} km², termasuk ${g(d.bangun*100,0)} ha permukiman dan ${g(d.tani*100,0)} ha lahan pertanian.`,
  `Elevasi diambil dari ${A.SUMBER[d.sumber]}${d.isi&&d.isi!==d.sumber?' dan '+A.SUMBER[d.isi]:''}. Alur sungai dibuat menerus sampai titik keluar, dengan kekasaran alur menurut Jarrett (1984) dan kekasaran lereng menurut tutupan lahan ESA WorldCover 2021.${d.w?` Sungai dihitung dengan lebar dan kedalamannya sendiri di dalam sel (Neal dkk., 2012): di titik keluar lebarnya ${g(d.w,0)} m${d.wi?' menurut data pengguna':' menurut rumus umum Andreadis dkk. (2013) dari debit 2 tahun, bukan hasil ukur'}, dengan kedalaman ${g(d.dl,1)} m yang tepat mengalirkan debit 2 tahun.${d.wi?'':' Lebar sungai terukur [data perlu dilengkapi].'}`:''} Aliran dasar, genangan waduk, dan dasar sungai yang sebenarnya tidak dihitung, dan debit model 2D masih ikut berubah bila ukuran sel diganti. Hasil ini pembanding untuk kajian awal; debit desain tetap memakai hidrograf satuan. Debit banjir terukur untuk kalibrasi [data perlu dilengkapi].`],
  tabel:{head:['Jarak dari titik keluar','Kedalaman maks (m)','Elevasi muka air maks (m)','Kecepatan maks (m/s)','Bahaya'],rows:d.titik.map(t=>[t[0]+' km',...(t.length>1?[g(t[2],1),g(t[4],1),g(t[3],1),'H'+t[5]]:['-','-','-','-'])])},capTabel:'Kedalaman dan laju air di sepanjang sungai utama hulu bendungan',
  lahan:d.lh&&d.lh.length?{head:['Tutupan lahan','Luas tergenang (ha)','Bagian (%)','Kedalaman rata-rata (m)'],rows:A.urutLahan(d).map(([k,a,h])=>[A.NAMA.get(k),g(a*100,1),g(a/A.jumlah(d)*100,1),g(h,1)])}:null,
  gambar:R?['hm','vm'].map(q=>({cap:q==='hm'?'Kedalaman maksimum banjir di hulu bendungan':'Kecepatan maksimum banjir di hulu bendungan',c:HidroGenanganPeta.lembar(R,q,0,dasarGbr,judul(q),sumber())})):[]}}
// ---------- pemasangan ----------
box.addEventListener('change',e=>{if(e.target.id==='hldata')return baca();nanti()});
box.addEventListener('click',e=>{const b=e.target.closest('[data-hl]');if(!b)return;const k=b.dataset.hl;if(k==='hitung')hitung();else if(k==='henti')henti();else unduh(k).catch(err=>{if(!err||err.code!=='declined')kabar('Berkas belum tersimpan. Coba lagi.','er')})});
new MutationObserver(()=>[...GR,...GP||[]].forEach(q=>q.ulang())).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme']});
// isi #p7 ditulis ulang setiap peta berubah; kartu ini selalu dipasang lagi sesudah kartu keruntuhan bendungan
const p7=$('p7'),pasang=()=>{const a=$('gnbox');if(p7&&a&&(box.parentNode!==p7||a.nextElementSibling!==box)){a.after(box);nanti()}};
if(p7){new MutationObserver(pasang).observe(p7,{childList:true});pasang();[p7,box].forEach(x=>new MutationObserver(nanti).observe(x,{attributes:true,attributeFilter:['class']}))}
const out=$('out');if(out)new MutationObserver(nanti).observe(out,{childList:true});
window.HidroHuluKartu={laporan,hasil:()=>R,peta:()=>peta};
})();
