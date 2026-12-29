// ===== Pilihan "Alur sungai terbaru" di kartu 2D genangan banjir (10.4) =====
// Letak sungai dibaca dari citra Sentinel-2 (alur-citra.js) atau berkas garis pengguna, ditelusuri di Web Worker alur-kerja.js, lalu diperiksa pengguna
// di peta. Baru sesudah "Pakai alur ini" garisnya disimpan di #gnalurdata dan ikut hitungan. Mati secara bawaan, jadi hasil lama tidak berubah.
// #gnalurdata: {v, asal: 'citra'|'berkas', tgl: [awal, akhir], p: [bujur, lintang] bendungan, km, g dan l: garis terbaru dan garis DEM (HidroAlurSungai.ringkas), s: [geser tengah, p90, terbesar (m)], baca, cerah}
(function(){'use strict';
const $=id=>document.getElementById(id),angka=(v,d=0)=>f(v,d),DEKAT=150;// garis tetap berlaku bila letak bendungan bergeser ≤ 150 m
const LAMA='#ff5a4d',BARU='#19d3ff';
let O=null,box=null,W=null,K=null,H=null,G=null,batal=0,map=null,asal=null,latar='lama',semu=null,alami=null,siapUnduh=null,garisPeta=null,nl=0;// K = daerah pencarian, H = citra terpilih, G = garis yang sedang diperiksa; latar = latar peta yang dipilih, semu dan alami = lapisan citra di peta, siapUnduh = citra warna alami yang ditemukan
const html=`<details class="lip" id="gnallip"><summary>Alur sungai terbaru</summary><div>
 <label class="ck"><input type="checkbox" id="gnalur"><span>Gunakan alur sungai terbaru</span></label><input type="hidden" id="gnalurdata" value="">
 <div class="gnal" hidden><p class="sm">Letak sungai dibaca dari citra satelit terbaru, lalu Anda periksa sebelum digunakan.</p>
 <div class="gnalst" role="status" aria-live="polite"></div><div class="gnalpt" hidden><div class="seg" role="group" aria-label="Latar peta"><button type="button" class="btn sg" data-al="baru" aria-pressed="false">Citra terbaru</button><button type="button" class="btn sg" data-al="lama" aria-pressed="true">Citra 2024</button></div><div class="gnallt" role="status" aria-live="polite"></div><p class="gnaksi" hidden><button type="button" class="btn pri" data-al="ambil"></button></p><div class="gnalpeta"></div><div class="gnalleg"><span><i style="background:${LAMA}"></i><span>alur di data elevasi</span></span><span><i style="background:${BARU}"></i><span>alur terbaru</span></span></div></div>
 <p class="gnaksi"><button type="button" class="btn pri" data-al="pakai" hidden>Gunakan alur ini</button><button type="button" class="btn pri" data-al="unduh" hidden></button><button type="button" class="btn" data-al="cari">Cari di citra satelit</button><button type="button" class="btn" data-al="impor">Impor garis sungai</button><button type="button" class="btn" data-al="besar" hidden>Ke geser terbesar</button><button type="button" class="btn" data-al="lihat" hidden>Lihat di peta</button><button type="button" class="btn" data-al="buang" hidden>Batal</button><button type="button" class="btn" data-al="henti" hidden>Hentikan</button></p>
 <div class="sm">Berkas garis sungai: KML, KMZ, atau GeoJSON.</div><input type="file" accept=".kml,.kmz,.geojson,.json" hidden></div></div></details>`;
const q=s=>box.querySelector(s),st=()=>q('.gnalst'),tb=k=>q(`[data-al=${k}]`);
const hari=s=>new Date(s+'T00:00:00Z'),tulisTgl=new Intl.DateTimeFormat(window.HidroI18n?HidroI18n.locale():'id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}),rentang=t=>t[0]===t[1]?tulisTgl.format(hari(t[0])):tulisTgl.formatRange(hari(t[0]),hari(t[1]));
const data=()=>{try{const d=JSON.parse($('gnalurdata').value||'null');return d&&d.v===1&&Array.isArray(d.g)&&d.g.length>5?d:null}catch(_){return null}};
const jarak=(a,b)=>{const s=HidroMedan.derajat(a[1]);return Math.hypot((a[0]-b[0])*s.x,(a[1]-b[1])*s.y)};
// yang dipakai kartu: {aktif, garis, data, sig, sebab}
function nilai(p,km){if(!$('gnalur').checked)return{aktif:false,sig:[]};const v=$('gnalurdata').value,d=data(),cocok=d&&p&&d.km===km&&jarak(d.p,p)<=DEKAT;
 return{aktif:true,sig:['alur',v],data:d,garis:cocok?HidroAlurSungai.buka(d.g):null,sebab:!d?'Pilih terlebih dahulu alur sungai terbaru, atau matikan pilihannya.':cocok?'':'Letak bendungan atau jarak sungai berubah. Cari lagi alur sungai terbaru.'}}
// ---------- tampilan ----------
const uraian=(d,awal)=>`<span>${awal}</span> ${d.asal==='citra'?`<span>citra Sentinel-2</span> <span class="notr">${rentang(d.tgl)}</span>`:'<span>berkas Anda</span>'}. <span>Bergeser</span> <b class="notr">${angka(d.s[0])} m</b>, <span>terbesar</span> <b class="notr">${angka(d.s[2])} m</b>.`;
function ragu(d){const o=[];if(d.baca<.6)o.push(d.asal==='citra'?`<span>Sungai hanya terbaca di ${angka(d.baca*100)}% panjangnya, mungkin terlalu sempit atau tertutup pohon. Sebaiknya impor garis sungai sendiri.</span>`:`<span>Garis Anda hanya mengikuti sungai ini di ${angka(d.baca*100)}% panjangnya. Periksa berkasnya.</span>`);
 if(d.cerah<.9)o.push(`<span>Awan menutup ${angka((1-d.cerah)*100)}% daerah sungai di semua tanggal citra.</span>`);
 if(d.s[1]>400)o.push('<span>Ada ruas yang bergeser lebih dari 400 m. Pastikan itu sungai, bukan saluran irigasi atau jalan.</span>');return o.map(t=>`<div class="w mt">${t}</div>`).join('')}
function tampil(){const on=$('gnalur').checked,s=W!==null,d=data();q('.gnal').hidden=!on;if(!on)return;const n=O.nilai(),t=k=>v=>{tb(k).hidden=!v};
 t('henti')(s);t('cari')(!s&&!G&&!H);t('impor')(!s&&!G);t('pakai')(!s&&G);t('buang')(!s&&(G||H));t('besar')(!s&&map);t('unduh')(!s&&H&&!G);t('lihat')(!s&&!G&&d&&n.garis&&q('.gnalpt').hidden);
 if(!s&&!G)tb('cari').textContent=d?'Cari lagi di citra satelit':'Cari di citra satelit';if(s||G||H||galat)return;
 const t2=d?(n.garis?uraian(d,'Digunakan:'):`<span>${n.sebab}</span>`):'';if(st().__h!==t2||!st().firstChild){st().__h=t2;O.kabar(t2,n.garis?'ok':'w',st())}}
let galat=false;const salah=(t,k='er')=>{galat=true;O.kabar(t,k,st())};
let jauh=null;// titik alur lama yang paling jauh dari alur terbaru
function tutupPeta(){nl++;if(map){map.remove();map=null}if(alami)alami.tutup();semu=alami=siapUnduh=null;q('.gnalpt').hidden=true}
const siapLeaflet=()=>new Promise((ok,no)=>{const t0=Date.now(),t=()=>window.L?ok():Date.now()-t0>15000?no(new Error('leaflet')):setTimeout(t,100);lfLoad(()=>{});t()});
// citra warna semu di sepanjang sungai dipasang sebagai petak 600 piksel; air tampak biru tua
function petakCitra(m,k,w){const o=L.layerGroup(),U=600,P=new Map();for(let i=0;i<k.I.length;i++){const c=k.I[i]%k.nx,r=(k.I[i]/k.nx)|0,n=((r/U)|0)*1000+((c/U)|0);let p=P.get(n);if(!p){const x=((c/U)|0)*U,y=((r/U)|0)*U;P.set(n,p={x,y,w:Math.min(U,k.nx-x),h:Math.min(U,k.ny-y)});p.d=new ImageData(p.w,p.h)}
  const j=4*((r-p.y)*p.w+c-p.x);p.d.data[j]=w[3*i];p.d.data[j+1]=w[3*i+1];p.d.data[j+2]=w[3*i+2];p.d.data[j+3]=w[3*i]||w[3*i+1]?255:0}
 const X=c=>k.bb[0]+c/k.nx*(k.bb[2]-k.bb[0]),Y=r=>k.bb[3]-r/k.ny*(k.bb[3]-k.bb[1]);for(const p of P.values()){const c=document.createElement('canvas');c.width=p.w;c.height=p.h;c.getContext('2d').putImageData(p.d,0,0);L.imageOverlay(c.toDataURL('image/webp',.85),[[Y(p.y+p.h),X(p.x)],[Y(p.y),X(p.x+p.w)]]).addTo(o)}return o}
// ---------- latar peta: citra terbaru (warna alami 10 m, diunduh atas tombol) atau citra 2024 ----------
const lt=()=>q('.gnallt');
function tandaiLatar(){for(const k of['baru','lama'])tb(k).setAttribute('aria-pressed',String(k===latar));tb('ambil').parentElement.hidden=!(latar==='baru'&&siapUnduh&&!alami);if(!map)return;for(const x of[semu,alami])if(x){const on=latar==='baru'&&x===(alami||semu);if(on!==map.hasLayer(x))on?x.addTo(map):map.removeLayer(x)}
 if(alami&&latar==='baru')O.kabar(`<span>Citra Sentinel-2</span> <span class="notr">${rentang(alami.tgl)}</span>, <span>warna alami 10 m.</span>`,'sm',lt());else if(latar==='lama')O.kabar('Letak sungai di citra 2024 dapat berbeda dari sekarang.','sm',lt())}
async function pilihLatar(k){latar=k;const n=++nl,m=map,sah=()=>n===nl&&m===map;tandaiLatar();if(k==='lama'||alami)return;if(siapUnduh)return tawar();
 try{O.maju('Mencari citra tanpa awan…',0,lt());const h=await HidroAlurCitra.cariWarna(garisPeta,p=>sah()&&O.maju('Mencari citra tanpa awan…',p,lt()),sah);if(!sah())return;if(!h.petak.length)return O.kabar('Citra 12 bulan terakhir di daerah ini selalu berawan.','w',lt());siapUnduh=h;if(h.byte>1e5)tawar();else ambilLatar()}
 catch(e){if(sah()){console.error(e);O.kabar('Citra belum dapat dicari. Periksa sambungan internet lalu coba lagi.','er',lt())}}}
function tawar(){tandaiLatar();const h=siapUnduh;tb('ambil').textContent=`Unduh warna alami (${angka(h.byte/1e6,h.byte<1e7?1:0)} MB)`;O.kabar(`<span>Citra terbaru yang cerah:</span> <b class="notr">${rentang(h.tgl)}</b>. <span>Setelah diunduh, citra tersimpan di perangkat ini.</span>`,'sm',lt())}
async function ambilLatar(){const h=siapUnduh,n=++nl,m=map,sah=()=>n===nl&&m===map;siapUnduh=null;tandaiLatar();
 try{O.maju('Mengunduh citra…',0,lt());const R=await HidroAlurCitra.warna(h,p=>sah()&&O.maju(p<.9?'Mengunduh citra…':'Memperjelas warna citra…',p,lt()),sah);if(!R)return;if(!m.getPane('gnwarna'))m.createPane('gnwarna').style.zIndex=205;alami=HidroAlurCitra.lapisan(L,R,{pane:'gnwarna'});alami.tgl=h.tgl;tandaiLatar()}
 catch(e){if(sah()){siapUnduh=h;tandaiLatar();console.error(e);O.kabar('Citra belum terunduh. Periksa sambungan internet lalu coba lagi.','er',lt())}}}
async function gambar(lama,baru,k,w){const n=batal;await siapLeaflet();if(n!==batal)return;tutupPeta();q('.gnalpt').hidden=false;const e=q('.gnalpeta'),m=map=L.map(e,{attributionControl:true}),ll=P=>P.map(v=>[v[1],v[0]]),C=L.latLngBounds(ll(baru).concat(ll(lama)));
 m.attributionControl.setPrefix('');m.attributionControl.addAttribution('Contains modified Copernicus Sentinel data');m.fitBounds(C.pad(.04));HidroPetaDasar.keLeaflet(L,m,'satelit',()=>{});garisPeta=baru;if(w)semu=petakCitra(m,k,w);
 L.polyline(ll(lama),{color:LAMA,weight:2.5,dashArray:'7 5',interactive:false}).addTo(m);L.polyline(ll(baru),{color:BARU,weight:2,interactive:false}).addTo(m);L.control.scale({imperial:false,position:'topright'}).addTo(m);const g=HidroMedan.derajat(lama[0][1]);let x=-1;for(const v of lama){const s=HidroAlurSungai.geser([v],baru,g).maks;if(s>x){x=s;jauh=v}}tampil();pilihLatar(w?'baru':latar);setTimeout(()=>{if(map===m){m.invalidateSize();m.fitBounds(C.pad(.04))}},150)}
// ---------- hitungan ----------
const kirim=(p,t)=>new Promise((ok,no)=>{W.onmessage=e=>e.data.galat?no(new Error(e.data.galat)):ok(e.data);W.onerror=()=>no(new Error('kerja'));W.postMessage(p,t||[])});
function henti(){batal++;if(W)W.terminate();W=null}
function mulai(){henti();galat=false;W=new Worker('js/alur-kerja.js');const n=batal;tampil();return()=>n===batal}
function gagal(e,sah,t){if(!sah())return;henti();tampil();if(e.jelas)return salah(esc(e.message));console.error(e);salah(t)}
// elevasi hilir → alur DEM dan daerah pencarian; worker yang sama dipakai lagi untuk menelusuri
async function siapkan(sah,akhir){const o=O.isian();if(!o.p)throw Object.assign(new Error('Letak bendungan belum diketahui. Impor batas DAS di tab 1 atau isi lintang dan bujurnya.'),{jelas:1});
 O.maju('Mencari arah aliran ke hilir…',0,st());const bb=await HidroGenanganSumber.daerah(o.p[0],o.p[1],o.km);if(!sah())return null;
 const E=await HidroGenanganSumber.elevasi(bb,o.k,o.f,p=>sah()&&O.maju('Mengambil elevasi hilir…',akhir*(.1+.8*p),st()));if(!sah())return null;O.maju('Mencari sungai di data elevasi…',akhir*.92,st());
 const r=await kirim({dem:{z:E.z,nx:E.nx,ny:E.ny,bb:E.bb,titik:o.p}},[E.z.buffer]);if(!sah())return null;asal={p:o.p,km:o.km,k:o.k,f:o.f};return r}
async function cari(){const sah=mulai();H=G=null;tutupPeta();try{K=await siapkan(sah,.3);if(!sah())return;const h=await HidroAlurCitra.cari(K.K,p=>sah()&&O.maju('Mencari citra tanpa awan…',.3+.69*p,st()),sah);if(!sah())return;
  if(!h.tgl.length||h.cerah<.3){henti();tampil();return salah('<span>Citra 12 bulan terakhir di daerah ini selalu berawan. Impor garis sungai sendiri.</span>','w')}
  H=h;W.terminate();W=null;tb('unduh').textContent=h.byte>1e5?`Unduh dan baca (${angka(h.byte/1e6,h.byte<1e7?1:0)} MB)`:'Baca citra';tampil();
  O.kabar(`<span>Citra terbaru yang cerah:</span> <b class="notr">${h.tgl.slice(-3).map(t=>tulisTgl.format(hari(t))).join(', ')}</b>. ${h.byte>1e5?'<span>Setelah diunduh, citra tersimpan di perangkat ini.</span>':'<span>Citranya sudah tersimpan di perangkat ini.</span>'}`,'nt',st())}
 catch(e){gagal(e,sah,'Citra belum dapat dicari. Periksa sambungan internet lalu coba lagi.')}}
async function unduh(){const sah=mulai();try{const h=H,k=await siapkan(sah,.1);if(!sah())return;K=k;const c=await HidroAlurCitra.unduh(h,k.K.I.length,p=>sah()&&O.maju('Mengunduh citra…',.1+.8*p,st()),sah);if(!sah())return;O.maju('Menelusuri sungai di citra…',.93,st());periksa(await kirim({citra:c},c.flatMap(x=>[x.hijau.buffer,x.nir.buffer,x.swir.buffer,x.scl.buffer])),sah,'citra',[h.tgl[0],h.tgl[h.tgl.length-1]])}
 catch(e){gagal(e,sah,'Citra belum terunduh. Periksa sambungan internet lalu coba lagi.')}}
// garis dari berkas: semua LineString dan MultiLineString
function garisJson(t){const o=[],ke=g=>{if(!g)return;if(g.type==='FeatureCollection')g.features.forEach(ke);else if(g.type==='Feature')ke(g.geometry);else if(g.type==='GeometryCollection')g.geometries.forEach(ke);else if(g.type==='LineString')o.push(g.coordinates);else if(g.type==='MultiLineString')o.push(...g.coordinates)};ke(JSON.parse(t));return o}
async function bacaBerkas(F){const b=await F.arrayBuffer(),zip=new DataView(b).getUint16(0)===0x504b,t=zip?await unzipKml(b):new TextDecoder().decode(b),R=/^\s*\{/.test(t)?garisJson(t):parseKml(t).lines.map(l=>l.pts);return R.map(r=>r.map(v=>[+v[0],+v[1]]).filter(v=>Math.abs(v[0])<=180&&Math.abs(v[1])<=90)).filter(r=>r.length>1)}
async function impor(F){let R=[];try{R=await bacaBerkas(F)}catch(_){}H=G=null;tutupPeta();if(!R.length){tampil();return salah('Tidak ada garis sungai berkoordinat bujur dan lintang di berkas itu.')}
 const sah=mulai();try{K=await siapkan(sah,.9);if(!sah())return;const r=await kirim({ruas:R});if(!sah())return;if(r.terbaca<.2){henti();tampil();return salah('Garis di berkas itu tidak berada di sungai hilir bendungan ini.')}periksa(r,sah,'berkas',null)}
 catch(e){gagal(e,sah,'Garis sungai belum dapat dibaca. Coba lagi.')}}
function periksa(r,sah,dari,t){if(!sah())return;henti();const S=HidroAlurSungai,g=HidroMedan.derajat(asal.p[1]),s=S.geser(K.garis,r.garis,g);G={v:1,asal:dari,tgl:t,p:asal.p.map(v=>+v.toFixed(5)),km:asal.km,g:S.ringkas(r.garis,g),l:S.ringkas(K.garis.map(v=>[...v,0]),g),s:[s.tengah,s.p90,s.maks].map(Math.round),baca:+r.terbaca.toFixed(3),cerah:+r.ada.toFixed(3)};
 tampil();O.kabar(`${uraian(G,'Periksa garis biru:')}`,'nt',st());st().insertAdjacentHTML('beforeend',ragu(G));gambar(K.garis,r.garis,K.K,r.W).catch(e=>console.error(e))}
function simpan(){const e=$('gnalurdata');e.value=JSON.stringify(G);G=H=K=null;tutupPeta();e.dispatchEvent(new Event('change',{bubbles:true}))}
function klik(k){galat=false;if(k==='cari')cari();else if(k==='unduh')unduh();else if(k==='impor')q('input[type=file]').click();else if(k==='pakai')simpan();else if(k==='besar'){if(map)map.setView([jauh[1],jauh[0]],15)}else if(k==='henti'||k==='buang'){henti();if(k==='buang'||!H){H=G=null}tutupPeta();O.kabar('','nt',st());tampil()}
 else if(k==='baru'||k==='lama')pilihLatar(k);else if(k==='ambil')ambilLatar();
 else if(k==='lihat'){const d=data();gambar(HidroAlurSungai.buka(d.l),HidroAlurSungai.buka(d.g)).catch(e=>console.error(e))}}
// o = {isian: () => {p, km, k, f}, nilai, maju, kabar}
function pasang(b,o){O=o;box=b;b.addEventListener('click',e=>{const t=e.target.closest('[data-al]');if(t)klik(t.dataset.al)});b.addEventListener('change',e=>{if(e.target.type==='file'&&e.target.closest('.gnal')){const F=e.target.files[0];e.target.value='';if(F)impor(F)}else if(e.target.id==='gnalurdata'&&!G){tutupPeta()}});
 // pilihan yang tersimpan menyala: lipatannya dibuka supaya terlihat
 b.addEventListener('change',e=>{if(e.target.id==='gnalur'&&e.target.checked)$('gnallip').open=true})}
window.HidroAlurTerbaru={html,pasang,nilai,tampil,rentang};
})();
