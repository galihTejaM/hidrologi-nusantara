// ===== Cuaca sesaat dan suhu di kop beranda =====
// Sumber utama: BMKG, prakiraan cuaca per desa/kelurahan (api.bmkg.go.id, data terbuka, wajib mencantumkan BMKG).
// Lokasi GPS (perkiraan) dicocokkan ke desa/kelurahan terdekat memakai data/desa.txt: titik tengah 83.753
// desa/kelurahan, kode Kepmendagri 300.2.2-2430 Tahun 2025 (sumber: github.com/cahyadsn/wilayah_boundaries, MIT).
// Hanya kode desa yang dikirim ke BMKG. Cadangan bila BMKG gagal dihubungi: Open-Meteo (CC BY 4.0,
// koordinat dibulatkan 2 desimal ≈ 1 km). Prakiraan per jam (kisi 8 kolom × 3 baris = 24 jam) dari Open-Meteo memakai titik tengah
// desa terdekat, bukan GPS persis. Lokasi tidak disimpan di akun dan tidak dikirim ke server aplikasi.
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=window.Capacitor,native=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform());
const plug=n=>cap&&((cap.Plugins&&cap.Plugins[n])||(cap.registerPlugin&&cap.registerPlugin(n)));
const KS='hidro-cuaca',KD='hidro-cuaca-data',UMUR=60*60*1000; // data dianggap baru selama 1 jam (BMKG per 3 jam)
const state=()=>localStorage.getItem(KS); // 'on' | 'off' | null (belum ditanya)
let data=null,busy=false,err='';try{data=JSON.parse(localStorage.getItem(KD)||'null')}catch(_){}

// ---------- ikon garis sederhana ----------
const P={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
 moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
 pc:'<path d="M8 6.5a3.5 3.5 0 0 1 6.6-1.4"/><path d="M4.5 4.5l1 1M8 2v1.3M2 8h1.3"/><path d="M7 19h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.2A3.5 3.5 0 0 0 7 19z"/>',
 cloud:'<path d="M7 18h10a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.4 2A3.5 3.5 0 0 0 7 18z"/>',
 fog:'<path d="M7 13h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.2A3.4 3.4 0 0 0 7 13z"/><path d="M4 17h16M6 20.5h12"/>',
 rain:'<path d="M7 15h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.2A3.4 3.4 0 0 0 7 15z"/><path d="M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5"/>',
 storm:'<path d="M7 14h10a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.2A3.4 3.4 0 0 0 7 14z"/><path d="M12.5 14l-2 4h3l-2 4"/>',
 unduh:'<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
 pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'};
const svg=(k,s)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;
// kode cuaca BMKG → jenis ikon dan keterangan
const BMKG={0:['sun','Cerah'],1:['pc','Cerah berawan'],2:['pc','Cerah berawan'],3:['cloud','Berawan'],4:['cloud','Berawan tebal'],5:['fog','Udara kabur'],10:['fog','Asap'],45:['fog','Kabut'],
 60:['rain','Hujan ringan'],61:['rain','Hujan sedang'],63:['rain','Hujan lebat'],80:['rain','Hujan lokal'],95:['storm','Hujan petir'],97:['storm','Hujan petir']};
// kode WMO (Open-Meteo) → padanan BMKG
const wmo=c=>c===0?0:c<=2?1:c===3?3:c===45||c===48?45:c>=95?95:c>=80?80:c>=65?63:c>=63||c>=55?61:c>=51?60:3;
const jenis=(c,malam)=>{const b=BMKG[c]||['cloud',''];return b[0]==='sun'&&malam?'moon':b[0]};
// kata yang sama dipakai di tempat lain (mis. "Cerah" = tema terang), jadi terjemahan cuaca memakai awalan wx:
const W=s=>{const L=window.HidroI18n?HidroI18n.lang:'id';if(L==='id')return s;const r=T('wx:'+s);return r==='wx:'+s?T(s):r};
const ket=c=>W((BMKG[c]||['', 'Berawan'])[1]);

// ---------- lokasi → desa terdekat ----------
let DESA=null;
async function desaMuat(){if(DESA)return DESA;const t=await (await fetch('data/desa.txt')).text();const a=[];
 for(const ln of t.split('\n')){if(!ln)continue;const i=ln.indexOf(':'),k=ln.slice(0,i),p=k.slice(0,2)+'.'+k.slice(2,4)+'.'+k.slice(4,6)+'.';let la=0,lo=0,first=true;
  for(const e of ln.slice(i+1).split(';')){const [s,a1,a2]=e.split(',');if(first){la=+a1;lo=+a2;first=false}else{la+=+a1;lo+=+a2}a.push([p+s,la/1e4,lo/1e4])}}
 return DESA=a}
async function desaDekat(lat,lon){const a=await desaMuat(),c=Math.cos(lat*Math.PI/180);let best=null,bd=1e9;
 for(const d of a){const dy=d[1]-lat,dx=(d[2]-lon)*c,q=dx*dx+dy*dy;if(q<bd){bd=q;best=d}}
 return {kode:best[0],lat:best[1],lon:best[2],km:Math.sqrt(bd)*111.2}}
async function posisi(){
 if(native){const G=plug('Geolocation');if(!G)throw new Error(T('Layanan lokasi tidak tersedia.'));
  let p=await G.checkPermissions();if(p.coarseLocation!=='granted'&&p.location!=='granted'){if(window.HidroNoLock)window.HidroNoLock();p=await G.requestPermissions({permissions:['coarseLocation']})}
  if(p.coarseLocation!=='granted'&&p.location!=='granted')throw Object.assign(new Error(T('Izin lokasi ditolak.')),{tolak:1});
  const r=await G.getCurrentPosition({enableHighAccuracy:false,timeout:20000,maximumAge:30*60*1000});return {lat:r.coords.latitude,lon:r.coords.longitude}}
 if(!navigator.geolocation)throw new Error(T('Layanan lokasi tidak tersedia.'));
 return new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(r=>ok({lat:r.coords.latitude,lon:r.coords.longitude}),e=>no(Object.assign(new Error(e.code===1?T('Izin lokasi ditolak.'):T('Lokasi belum didapat.')),{tolak:e.code===1})),{enableHighAccuracy:false,timeout:20000,maximumAge:30*60*1000}))}

// ---------- ambil data ----------
async function getJson(url){const H=native&&plug('CapacitorHttp');
 if(H){const r=await H.get({url,headers:{Accept:'application/json'},connectTimeout:15000,readTimeout:15000});if(r.status!==200)throw new Error('HTTP '+r.status);return typeof r.data==='string'?JSON.parse(r.data):r.data}
 const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}}
const jam=d=>new Date(d).getTime();
async function dariBMKG(kode){const j=await getJson('https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4='+encodeURIComponent(kode));
 const d=j&&j.data&&j.data[0];if(!d||!d.cuaca)throw new Error('BMKG: data kosong');const L=d.lokasi||j.lokasi||{};
 const list=[].concat(...d.cuaca).map(x=>({t:jam(x.utc_datetime?String(x.utc_datetime).replace(' ','T')+'Z':x.datetime),suhu:+x.t,kode:+x.weather,rh:+x.hu,angin:+x.ws,hujan:x.tp!=null?+x.tp:null})).filter(x=>isFinite(x.t)&&isFinite(x.suhu)).sort((a,b)=>a.t-b.t);
 if(!list.length)throw new Error('BMKG: data kosong');
 return {src:'BMKG',lok:[L.desa,L.kecamatan,L.kotkab||L.kota,L.provinsi].filter(Boolean),list}}
async function dariOM(lat,lon){const q=`latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}`;
 const j=await getJson(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation&hourly=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m,precipitation&forecast_hours=12&timezone=UTC`);
 const list=[{t:jam(j.current.time+'Z'),suhu:j.current.temperature_2m,kode:wmo(j.current.weather_code),rh:j.current.relative_humidity_2m,angin:j.current.wind_speed_10m,hujan:j.current.precipitation}];
 j.hourly.time.forEach((t,i)=>{if(i%3===2)list.push({t:jam(t+'Z'),suhu:j.hourly.temperature_2m[i],kode:wmo(j.hourly.weather_code[i]),rh:j.hourly.relative_humidity_2m[i],angin:j.hourly.wind_speed_10m[i],hujan:j.hourly.precipitation[i]})});
 return {src:'Open-Meteo',lok:[],list}}
// prakiraan per jam 24 jam ke depan (Open-Meteo, model per jam; BMKG hanya per 3 jam). Koordinat = titik tengah
// desa terdekat (bukan GPS persis) bila di Indonesia, dibulatkan 2 desimal.
async function perJam(lat,lon){const q=`latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}`;
 const j=await getJson(`https://api.open-meteo.com/v1/forecast?${q}&hourly=temperature_2m,weather_code,precipitation,precipitation_probability&forecast_hours=25&timezone=UTC`);
 const h=j.hourly,a=[];h.time.forEach((t,i)=>{const v=h.temperature_2m[i];if(v!=null)a.push({t:jam(t+'Z'),suhu:v,kode:wmo(h.weather_code[i]),hujan:h.precipitation[i],pp:h.precipitation_probability?h.precipitation_probability[i]:null})});
 if(!a.length)throw new Error('Open-Meteo: data per jam kosong');return a}
async function muat(paksa){if(busy||state()!=='on')return;if(!paksa&&data&&Date.now()-data.at<UMUR){draw();return}
 busy=true;err='';draw();
 try{const p=await posisi();let r;const dk=await desaDekat(p.lat,p.lon),di=dk.km<=40;
  const pj=perJam(di?dk.lat:p.lat,di?dk.lon:p.lon).catch(()=>null);
  try{if(!di)throw new Error('di luar Indonesia');r=await dariBMKG(dk.kode)}catch(e1){r=await dariOM(p.lat,p.lon)}
  data=Object.assign(r,{jam:await pj,at:Date.now()});localStorage.setItem(KD,JSON.stringify(data))}
 catch(e){err=e.message||String(e);if(e.tolak){localStorage.setItem(KS,'off')}}
 finally{busy=false;draw();refreshSheet()}}
// prakiraan yang paling dekat dengan saat ini
function kini(){if(!data||!data.list)return null;const n=Date.now();let b=null;for(const x of data.list){if(!b||Math.abs(x.t-n)<Math.abs(b.t-n))b=x}return b}
const malam=t=>{const h=new Date(t).getHours();return h<6||h>=18};
const jamTxt=t=>new Date(t).toLocaleTimeString(window.HidroI18n?HidroI18n.locale():'id-ID',{hour:'2-digit',minute:'2-digit'});

// ---------- tampilan di kop ----------
function chip(){const s=state();if(s==='off')return '';
 if(s!=='on')return `<button type="button" class="wxc wxa" data-wx="tanya" aria-label="${T('Tampilkan cuaca dan suhu')}">${svg('pin',14)}<span>${T('Cuaca')}</span></button>`;
 const k=kini();if(!k)return `<button type="button" class="wxc" data-wx="detail" aria-label="${T('Cuaca')}">${svg('cloud',15)}<span>${busy?'…':'--'}°C</span></button>`;
 return `<button type="button" class="wxc" data-wx="detail" title="${esc(ket(k.kode))}" aria-label="${esc(ket(k.kode))}, ${Math.round(k.suhu)}°C">${svg(jenis(k.kode,malam(k.t)),15)}<span>${Math.round(k.suhu)}°C</span></button>`}
// angka hujan memakai tanda desimal bahasa yang dipilih
const mm=v=>v.toLocaleString(window.HidroI18n?HidroI18n.locale():'id-ID',{minimumFractionDigits:1,maximumFractionDigits:1});
function draw(){document.querySelectorAll('.hhead').forEach(h=>{let w=h.querySelector('.wxw');if(!w){w=document.createElement('div');w.className='wxw';h.appendChild(w)}w.innerHTML=chip();h.classList.toggle('wxon',!!w.innerHTML)})}
new MutationObserver(()=>{const h=document.querySelector('.hhead');if(h&&!h.querySelector('.wxw'))draw()}).observe(document.body,{childList:true,subtree:true});

// ---------- lembar izin dan rincian ----------
const UI=()=>window.HidroUI||{};
function tanya(){UI().sheet(`<div class="wxs"><div class="wxbig">${svg('pin',30)}</div><h3 class="mhd">${T('Cuaca dan suhu di sekitar Anda')}</h3>
 <p class="wxp">${T('Untuk menampilkan prakiraan cuaca sesaat dan suhu, aplikasi memerlukan izin lokasi (GPS).')}</p>
 <ul class="wxl"><li>${T('Lokasi hanya dipakai untuk prakiraan cuaca dan suhu.')}</li><li>${T('Lokasi tidak disimpan di akun dan tidak dikirim ke server aplikasi.')}</li><li>${T('Data cuaca dari BMKG, per desa/kelurahan.')}</li></ul>
 <div class="wxb"><button type="button" class="wxno" data-wx="nanti">${T('Nanti saja')}</button><button type="button" class="wxok" data-wx="izin">${T('Izinkan lokasi')}</button></div></div>`)}
// teks yang sama dipakai lembar cuaca dan gambar PNG
const lokTxt=()=>data&&data.lok?[...new Set(data.lok.slice(0,3))].join(', '):'';
const tigaKini=k=>[[T('Kelembapan'),isFinite(k.rh)?Math.round(k.rh)+'%':'–'],[T('Angin'),isFinite(k.angin)?Math.round(k.angin)+' km/j':'–'],[W('Hujan'),k.hujan!=null&&isFinite(k.hujan)?mm(+k.hujan)+' mm':'–']];
const namaSumber=()=>data.src==='BMKG'?'BMKG (Badan Meteorologi, Klimatologi, dan Geofisika)':'Open-Meteo.com (CC BY 4.0)';
function rinci(){const k=kini(),lok=lokTxt();
 const pj=kisiJam();
 UI().sheet(`<div class="wxs" id="wxs">${k?`<div class="wxnow"><span class="wxi">${svg(jenis(k.kode,malam(k.t)),44)}</span><div><b class="wxt">${Math.round(k.suhu)}°C</b><span>${esc(ket(k.kode))}</span></div></div>
  ${lok?`<p class="wxloc">${svg('pin',14)} ${esc(lok)}</p>`:''}
  <div class="wxg">${tigaKini(k).map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
  ${pj}
  <p class="wxsrc">${T('Sumber: {s} · diperbarui {j}',{s:namaSumber(),j:jamTxt(data.at)})}${data.jam&&data.jam.length&&data.src==='BMKG'?'<br>'+T('Prakiraan per jam: Open-Meteo.com (CC BY 4.0)'):''}</p>
  ${pj?`<div class="wxb">${[['potret',T('PNG potret'),T('Unduh PNG potret')],['lanskap',T('PNG lanskap'),T('Unduh PNG lanskap')]].map(([a,t,l])=>`<button type="button" class="wxno wxpng" data-wx="${a}" aria-label="${l}">${svg('unduh',18)}<span>${t}</span></button>`).join('')}</div>`:''}`
  :`<p class="wxp">${busy?T('Mengambil data cuaca…'):esc(err||T('Data cuaca belum tersedia.'))}</p>`}
  <p class="wxnote">${T('Lokasi (GPS) hanya dipakai untuk prakiraan cuaca dan suhu.')}</p>
  <div class="wxb"><button type="button" class="wxno" data-wx="mati">${T('Matikan cuaca')}</button><button type="button" class="wxok" data-wx="segar" ${busy?'disabled':''}>${busy?T('Memuat…'):W('Perbarui')}</button></div></div>`)}
 // kisi prakiraan per jam: 8 kolom per baris (8 jam), 3 baris = 24 jam. Bila data per jam gagal diambil,
// dipakai data BMKG apa adanya (per 3 jam) dan judulnya berkata demikian; tidak ada interpolasi.
function isiJam(){if(!data)return null;const h0=new Date();h0.setMinutes(0,0,0);const mulai=h0.getTime();
 let a=(data.jam||[]).filter(x=>x.t>=mulai).slice(0,24),tiap=1;
 if(!a.length){a=(data.list||[]).filter(x=>x.t>=mulai-90*60000).slice(0,16);tiap=3}
 if(!a.length)return null;const L=window.HidroI18n?HidroI18n.locale():'id-ID';
 const hari=t=>new Date(t).toLocaleDateString(L,{weekday:'short',day:'numeric',month:'short'});
 const baris=[];for(let i=0;i<a.length;i+=8){const r=a.slice(i,i+8),d1=hari(r[0].t),d2=hari(r[r.length-1].t);
  baris.push({h:d1===d2?d1:d1+' – '+d2,sel:r.map((x,j)=>{const hj=x.hujan!=null&&isFinite(x.hujan)?+x.hujan:null;
   return {jam:jamTxt(x.t),jenis:jenis(x.kode,malam(x.t)),ket:ket(x.kode),suhu:Math.round(x.suhu)+'°',hujan:hj==null?'–':mm(hj),ada:hj!=null&&hj>=0.1,peluang:x.pp!=null&&isFinite(x.pp)?Math.round(x.pp)+'%':'',kini:tiap===1&&!i&&!j}})})}
 return {tiap,baris,judul:tiap===1?T('Prakiraan per jam'):T('Prakiraan per 3 jam'),ket:T('Baris: jam · cuaca · suhu (°C) · hujan (mm)')+(a.some(x=>x.pp!=null)?' · '+T('peluang hujan (%)'):'')}}
function kisiJam(){const J=isiJam();if(!J)return '';
 return `<p class="wxh">${J.judul}</p><div class="wxhr">${J.baris.map(r=>`<div class="wxrw"><small class="wxdy">${esc(r.h)}</small><div class="wx8">${r.sel.map(x=>
   `<div${x.kini?' class="wxkini"':''} title="${esc(x.ket)}"><small>${x.jam}</small>${svg(x.jenis,20)}<b>${x.suhu}</b><i class="${x.ada?'wxr':''}">${x.hujan}</i>${x.peluang?`<em>${x.peluang}</em>`:''}</div>`).join('')}</div></div>`).join('')}</div>
  <p class="wxleg">${J.ket}</p>`}
// ---------- unduh PNG: isi sama dengan lembar cuaca, warna ikut tampilan dan tema yang sedang dipakai ----------
async function unduhPng(bentuk,b){const k=kini(),J=isiJam();if(!k||!J)return;b.disabled=true;
 try{const L=window.HidroI18n?HidroI18n.locale():'id-ID',at=new Date(data.at),H=document.documentElement,cs=getComputedStyle(H),v=n=>cs.getPropertyValue(n).trim(),timbul=H.classList.contains('timbul'),om=data.src!=='BMKG';
  const D={judul:T('Prakiraan cuaca'),tgl:at.toLocaleDateString(L,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+at.toLocaleTimeString(L,{hour:'2-digit',minute:'2-digit',timeZoneName:'short'}),
   ikon:P[jenis(k.kode,malam(k.t))],pin:P.pin,suhu:Math.round(k.suhu)+'°C',ket:ket(k.kode),lok:lokTxt(),kini:tigaKini(k),
   jam:{judul:J.judul.toLocaleUpperCase(L),ket:J.ket,baris:J.baris.map(r=>({h:r.h,sel:r.sel.map(x=>({...x,ikon:P[x.jenis]}))}))},
   sumber:om||J.tiap===3?[T('Sumber: {s} · diperbarui {j}',{s:namaSumber(),j:jamTxt(data.at)})]:[T('Cuaca saat ini: {s}',{s:namaSumber()}),T('Prakiraan per jam: Open-Meteo.com (CC BY 4.0)')]};
  const C={bg:v('--bg'),sf:v('--sf'),tx:v('--tx'),mu:v('--mu'),bd:v('--bd'),c1:v('--c1'),gelap:v('--tb-gelap'),terang:v('--tb-terang'),timbul,garis:!timbul||H.classList.contains('kontras'),huruf:getComputedStyle(document.body).fontFamily};
  const dua=n=>String(n).padStart(2,'0'),nm=['prakiraan-cuaca',data.lok&&data.lok[0],`${at.getFullYear()}-${dua(at.getMonth()+1)}-${dua(at.getDate())}`,dua(at.getHours())+dua(at.getMinutes()),bentuk].filter(Boolean).join('_').replace(/[\\/:*?"<>|\s]+/g,'-');
  await HidroSimpan.save({filename:nm+'.png',data:await HidroCuacaGambar.png(D,C,bentuk==='lanskap')})}
 catch(e){if(!/cancel/i.test(e.message))HidroDialog.kabar(T('Gambar belum tersimpan. Coba lagi.'))}finally{b.disabled=false}}
function refreshSheet(){if(document.getElementById('wxs')&&document.querySelector('#sheet.on'))rinci()}
async function nyalakan(){localStorage.setItem(KS,'on');draw();await muat(true);if(state()!=='on'&&err&&UI().sheet)UI().sheet(`<div class="wxs"><h3 class="mhd">${T('Cuaca')}</h3><p class="wxp">${esc(err)}</p><p class="wxnote">${T('Izin lokasi bisa diberikan lewat Pengaturan HP › Aplikasi › Hidrologi Nusantara › Izin.')}</p></div>`)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wx]');if(!b)return;const a=b.dataset.wx;
 if(a==='tanya')return tanya();
 if(a==='nanti'){localStorage.setItem(KS,'off');UI().closeSheet();draw();return}
 if(a==='izin'){UI().closeSheet();nyalakan();return}
 if(a==='detail'){rinci();if(!data||!data.jam||Date.now()-data.at>UMUR)muat(true);return}
 if(a==='segar')return muat(true);
 if(a==='potret'||a==='lanskap')return unduhPng(a,b);
 if(a==='mati'){localStorage.setItem(KS,'off');localStorage.removeItem(KD);data=null;UI().closeSheet();draw();return}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state()==='on')muat(false)});
window.HidroCuaca={state,nyalakan,matikan:()=>{localStorage.setItem(KS,'off');localStorage.removeItem(KD);data=null;draw()},draw,muat,_desaDekat:desaDekat};
if(state()==='on')setTimeout(()=>muat(false),1500);else setTimeout(draw,300);
})();
