// ===== Lokasi kartu: satu daftar tujuan untuk Daftar cek (tab 11) dan peringatan [data perlu dilengkapi] =====
// HidroLokasi.data('kalib','kv1') = "[data perlu dilengkapi 7.1 Kalibrasi]"; isi(…,'Periksa di') = kalimat lain dengan tombol yang sama. Tombolnya membuka tab, kartu, dan lipatan tujuan lalu menandai bagiannya.
(function(){'use strict';
const $=id=>document.getElementById(id);
// kartu tujuan: [data-i tab, awal judul kartu, nomor cadangan]
const K={impor:[0,'Impor data','1.1'],tahun:[0,'Rentang tahun','1.2'],koreksi:[4,'Metode koreksi','2.2'],putus:[4,'Keputusan','2.3'],batas:[6,'Batas DAS dan sungai','3.1'],cn:[6,'Nilai CN','3.2'],das:[6,'Parameter DAS','3.3'],wilayah:[6,'Hujan wilayah','3.4'],
 bobot:[6,'Bobot titik GPM','3.5'],ctcp:[6,'Ct dan Cp','3.6'],maks:[1,'Hujan maksimum tahunan','4.1'],data:[1,'Pemeriksaan data','4.2'],dist:[1,'Pilihan distribusi','4.3'],rencana:[1,'Hujan rencana','4.4'],pmp:[1,'Hujan maksimum boleh jadi','4.5'],arf:[1,'Faktor reduksi luas','4.6'],
 jam:[2,'Hujan jam-jaman','5.1'],par:[2,'Parameter hidrograf','5.2'],hasil:[2,'Hasil hidrograf','5.3'],debit:[2,'Debit semua kala ulang','5.4'],wajar:[2,'Pemeriksaan kewajaran','5.6'],selang:[11,'Selang kepercayaan','6.10'],lanjut:[11,'Uji statistik lanjutan','6.11'],kalib:[8,'Kalibrasi','7.1'],
 bangunan:[9,'Geometri bangunan','8.1'],evap:[10,'Evapotranspirasi','9.1']};
const no=k=>{try{return noJ(...K[k])}catch(_){return K[k][2]}},kartu=k=>[...document.querySelectorAll(`#p${K[k][0]} .cc`)].find(c=>{const h=c.querySelector(':scope>h2');return h&&(h.dataset.k||'').startsWith(K[k][1])});
// nomor memakai kelas sdnj agar ikut diperbarui bila urutan kartu berubah (subtab-das.js)
const tombol=(k,id)=>`<button type="button" class="lokd" data-dck="${k}" data-dci="${id||''}"><span class="notr sdnj" data-j="${K[k][0]}|${K[k][1]}">${no(k)}</span> <span>${K[k][1]}</span></button>`;
const isi=(k,id,awal)=>`<span class="lokb"><span>${awal||'Lengkapi di'}</span> ${tombol(k,id)}</span>`;
// bentuk baku (pengguna, 30 Des 2026): "[data perlu dilengkapi 7.1 Kalibrasi]" dengan nama kartu yang dapat diketuk
const data=(k,id)=>`<b class="lokb"><span>[data perlu dilengkapi</span> ${tombol(k,id)}<span>]</span></b>`;
// buka tab, kartu, dan lipatan tujuan, lalu tandai bagiannya beberapa detik
function menuju(k,id){const t=document.querySelector(`#nv button[data-i="${K[k][0]}"]`);if(!t)return;t.click();let n=0;const cari=()=>{const c=kartu(k);let el=id&&$(id)||c;if(!el||!c){if(++n<12)setTimeout(cari,250);return}
  if(c.classList.contains('min')&&!c.classList.contains('tunggu'))c.querySelector(':scope>h2').click();for(let d=el.closest('details');d;d=d.parentElement.closest('details'))d.open=true;if(el.tagName==='DETAILS')el.open=true;
  if(/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName))el=el.closest('.fld,label,.g>div')||el;requestAnimationFrame(()=>{el.classList.add('dcsorot');const gulir=()=>el.scrollIntoView({block:el.offsetHeight>innerHeight*.7?'start':'center'});gulir();
   // kartu bisa digambar ulang sesudah tab terbuka (lipatan tertutup lagi, isi di atasnya bertambah): periksa sekali lagi
   setTimeout(()=>{let ubah=false;for(let d=el.tagName==='DETAILS'?el:el.closest('details');d;d=d.parentElement.closest('details'))if(!d.open)ubah=d.open=true;const r=el.getBoundingClientRect();if(ubah||r.top<0||r.top>innerHeight*.75)gulir()},300);setTimeout(()=>el.classList.remove('dcsorot'),4000)})};setTimeout(cari,350)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dck]');if(b)menuju(b.dataset.dck,b.dataset.dci)});
window.HidroLokasi={K,no,kartu,tombol,isi,data,menuju};
})();
