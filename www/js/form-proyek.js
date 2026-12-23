// ===== Formulir proyek baru / info proyek =====
// Urutan isian: 1 Nama proyek, 2 Deskripsi pekerjaan, 3 Lokasi pekerjaan, 4 Nama pembuat,
// 5 Sistem koordinat (proyeksi), 6 Zona waktu, 7 Data awal (kosong / data contoh Way Apu; lihat kosong.js). Zona UTM dan zona waktu disarankan dari provinsi.
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// [provinsi, bujur ibu kota, lintang ibu kota, zona waktu]
const PROV=[['Aceh',95.32,5.55,'WIB'],['Sumatera Utara',98.67,3.59,'WIB'],['Sumatera Barat',100.35,-0.95,'WIB'],['Riau',101.45,0.51,'WIB'],['Kepulauan Riau',104.45,0.92,'WIB'],['Jambi',103.61,-1.61,'WIB'],['Bengkulu',102.26,-3.80,'WIB'],['Sumatera Selatan',104.76,-2.98,'WIB'],['Kepulauan Bangka Belitung',106.11,-2.13,'WIB'],['Lampung',105.26,-5.43,'WIB'],
 ['Banten',106.15,-6.12,'WIB'],['DKI Jakarta',106.85,-6.21,'WIB'],['Jawa Barat',107.61,-6.91,'WIB'],['Jawa Tengah',110.42,-6.97,'WIB'],['DI Yogyakarta',110.37,-7.80,'WIB'],['Jawa Timur',112.75,-7.25,'WIB'],['Bali',115.22,-8.65,'WITA'],['Nusa Tenggara Barat',116.12,-8.58,'WITA'],['Nusa Tenggara Timur',123.60,-10.18,'WITA'],
 ['Kalimantan Barat',109.34,-0.03,'WIB'],['Kalimantan Tengah',113.92,-2.21,'WIB'],['Kalimantan Selatan',114.84,-3.44,'WITA'],['Kalimantan Timur',117.15,-0.50,'WITA'],['Kalimantan Utara',117.37,2.84,'WITA'],
 ['Sulawesi Utara',124.84,1.47,'WITA'],['Gorontalo',123.06,0.54,'WITA'],['Sulawesi Tengah',119.87,-0.90,'WITA'],['Sulawesi Barat',118.89,-2.67,'WITA'],['Sulawesi Selatan',119.43,-5.15,'WITA'],['Sulawesi Tenggara',122.51,-3.97,'WITA'],
 ['Maluku',128.18,-3.70,'WIT'],['Maluku Utara',127.57,0.74,'WIT'],['Papua',140.72,-2.53,'WIT'],['Papua Barat',134.06,-0.86,'WIT'],['Papua Barat Daya',131.25,-0.88,'WIT'],['Papua Tengah',135.50,-3.37,'WIT'],['Papua Pegunungan',138.94,-4.10,'WIT'],['Papua Selatan',140.40,-8.50,'WIT']];
const TZ={WIB:'WIB (UTC+7)',WITA:'WITA (UTC+8)',WIT:'WIT (UTC+9)'};
const utm=(lon,lat)=>{const z=Math.floor((lon+180)/6)+1,h=lat>=0?'N':'S';return {z,h,code:'EPSG:'+((h==='N'?32600:32700)+z)}};
const CRS=[['EPSG:4326',T('Geografis WGS84 (lintang/bujur)')]];
for(let z=46;z<=54;z++){CRS.push(['EPSG:'+(32600+z),T('UTM WGS84 zona {z}',{z:z+'N'})]);CRS.push(['EPSG:'+(32700+z),T('UTM WGS84 zona {z}',{z:z+'S'})])}
CRS.push(['EPSG:4755',T('Geografis DGN95 (SRGI lama)')],['EPSG:9470',T('SRGI2013 geografis')]);
const crsName=c=>{const x=CRS.find(k=>k[0]===c);return x?x[1]+' · '+c:c};
function form(p){const m=(p&&p.meta)||{},cu=window.HidroCloud&&window.HidroCloud.user&&window.HidroCloud.user();
 const pf=window.HidroCloud&&HidroCloud.profil?HidroCloud.profil():null,awal=p?(m.awal||'contoh'):'kosong',pemb=m.pembuat||localStorage.getItem('hidro-pembuat')||(pf&&(pf.namaLengkap||pf.nama))||'';
 let f=document.getElementById('npf');if(!f){f=document.createElement('div');f.id='npf';document.body.appendChild(f)}
 f.innerHTML=`<form class="npw" novalidate><header class="nph"><button type="button" class="tbi" data-np="x" aria-label="${T('Tutup')}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  <div><b>${p?T('Info proyek'):T('Proyek baru')}</b><span>${p?T('Ubah keterangan proyek'):T('Isi keterangan pekerjaan, data analisa diisi setelahnya')}</span>${!p&&window.HidroIzin?HidroIzin.baris():''}</div></header>
  <div class="npb">
  <section><h4><i>1</i>${T('Nama proyek')}</h4><input id="np-nama" required maxlength="80" placeholder="${T('mis. Bendungan Way Apu')}" value="${esc(p?p.name:'')}"><small class="npe" id="np-e1"></small></section>
  <section><h4><i>2</i>${T('Deskripsi pekerjaan')}</h4><textarea id="np-desk" rows="3" maxlength="600" placeholder="${T('mis. Analisa banjir rancangan untuk desain pelimpah bendungan')}">${esc(m.desk||'')}</textarea></section>
  <section><h4><i>3</i>${T('Lokasi pekerjaan')}</h4><select id="np-prov"><option value="">${T('Pilih provinsi…')}</option>${PROV.map(r=>`<option${m.prov===r[0]?' selected':''}>${r[0]}</option>`).join('')}</select>
   <input id="np-lok" maxlength="160" placeholder="${T('Kabupaten/kota, kecamatan, nama sungai/DAS')}" value="${esc(m.lokasi||'')}"></section>
  <section><h4><i>4</i>${T('Nama pembuat')}</h4><input id="np-pemb" maxlength="80" placeholder="${T('Nama lengkap dan gelar')}" value="${esc(pemb)}"><input id="np-inst" maxlength="120" placeholder="${T('Instansi / perusahaan (opsional)')}" value="${esc(m.instansi||'')}"></section>
  <section><h4><i>5</i>${T('Sistem koordinat (proyeksi)')}</h4><select id="np-crs">${CRS.map(c=>`<option value="${c[0]}"${(m.crs||'EPSG:4326')===c[0]?' selected':''}>${c[1]} · ${c[0]}</option>`).join('')}</select><small id="np-crs-s"></small></section>
  <section><h4><i>6</i>${T('Zona waktu')}</h4><div class="npseg">${Object.keys(TZ).map(k=>`<label><input type="radio" name="np-tz" value="${k}"${(m.tz||'WIB')===k?' checked':''}><span>${TZ[k]}</span></label>`).join('')}</div>
   <small>${T('Dicatat sebagai keterangan proyek. Perlu diingat: data GPM IMERG memakai waktu UTC, jadi jam setempat = UTC + 7 (WIB), + 8 (WITA), atau + 9 (WIT).')}</small></section>
  <section><h4><i>7</i>${T('Data awal')}</h4><div class="npseg npaw">${[['kosong',T('Mulai kosong'),T('Impor data GPM, stasiun, dan batas DAS sendiri')],['contoh',T('Pakai data contoh'),T('Data DAS Way Apu, untuk belajar atau mencoba')]].map(([v,a,b])=>`<label><input type="radio" name="np-awal" value="${v}"${awal===v?' checked':''}><span><b>${a}</b><small>${b}</small></span></label>`).join('')}</div>
   <small>${p?T('Bila diganti, pekerjaan dimuat ulang. Berkas yang sudah diimpor tetap dipakai.'):T('Bisa diganti nanti lewat Info proyek.')}</small></section>
  </div><footer class="npf"><button type="button" class="btn" data-np="x">${T('Batal')}</button><button class="gbtn" id="np-ok">${p?T('Simpan'):T('Buat proyek')}</button></footer></form>`;
 f.dataset.id=p?p.id:'';requestAnimationFrame(()=>f.classList.add('on'));sug(false);setTimeout(()=>{const e=document.getElementById('np-nama');if(e&&!p)e.focus()},250)}
function sug(apply){const pv=document.getElementById('np-prov');if(!pv)return;const r=PROV.find(x=>x[0]===pv.value),s=document.getElementById('np-crs-s');
 if(!r){if(s)s.textContent=T('Pilih provinsi untuk saran zona UTM.');return}const u=utm(r[1],r[2]);
 if(s)s.innerHTML=T('Saran untuk {p}: <b>UTM zona {z}</b> ({c}), dihitung dari bujur ibu kota provinsi {b}°. DAS di dekat batas zona bisa berbeda; cek bujur pusat DAS.',{p:esc(r[0]),z:u.z+u.h,c:u.code,b:r[1].toFixed(2)});
 if(apply){document.getElementById('np-crs').value=u.code;const t=document.querySelector(`input[name="np-tz"][value="${r[3]}"]`);if(t)t.checked=true}}
function close(){const f=document.getElementById('npf');if(f)f.classList.remove('on')}
document.addEventListener('change',e=>{if(e.target.id==='np-prov')sug(true)});
document.addEventListener('input',e=>{if(e.target.id==='np-nama'){const x=document.getElementById('np-e1');if(x)x.textContent=''}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-np]');if(t&&t.dataset.np==='x')close()});
document.addEventListener('submit',async e=>{if(!e.target.classList.contains('npw'))return;e.preventDefault();const v=id=>(document.getElementById(id).value||'').trim();
 const nama=v('np-nama');if(!nama){document.getElementById('np-e1').textContent=T('Nama proyek wajib diisi.');document.getElementById('np-nama').focus();return}
 const meta={desk:v('np-desk'),prov:v('np-prov'),lokasi:v('np-lok'),pembuat:v('np-pemb'),instansi:v('np-inst'),crs:v('np-crs'),tz:(document.querySelector('input[name="np-tz"]:checked')||{}).value||'WIB',awal:(document.querySelector('input[name="np-awal"]:checked')||{}).value||'kosong'};
 if(meta.pembuat)localStorage.setItem('hidro-pembuat',meta.pembuat);
 const P=window.HidroProyek,id=document.getElementById('npf').dataset.id;document.getElementById('np-ok').disabled=true;
 if(id){const lama=((P.current()&&P.current().id===id&&P.current().meta)||{}).awal||'contoh';await P.updateMeta(id,{name:nama,desc:meta.desk,meta});close();if(lama!==meta.awal&&P.current()&&P.current().id===id)location.reload()}else if(await P.create({name:nama,desc:meta.desk,meta})===false)document.getElementById('np-ok').disabled=false});
window.HidroUI=Object.assign(window.HidroUI||{},{newForm:()=>form(null),editForm:p=>form(p),crsName,TZ});
})();
