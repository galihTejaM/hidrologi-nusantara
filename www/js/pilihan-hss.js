// ===== HSS yang dipakai: satu pilihan di bilah atas tab 5 (#hssp) =====
// Model sub-DAS, sensitivitas, kepekaan, kalibrasi, dan penelusuran waduk mengikuti pilihan ini (lihat ikut-isian.js).
// Pilihan hanya menentukan HSS yang diteruskan ke kartu lain; keempat hidrograf tetap dihitung dengan rumus yang sama.
// Bawaan SCS (ordinat NEH-630 = SNI 2415:2016 tabel 13), sama dengan bawaan semua kartu itu sebelumnya.
(function(){'use strict';
const KODE=['S','N','I','K'],NAMA={S:'SCS',N:'Snyder',K:'Nakayasu'},HB='Dipilih di bilah atas tab 5.';
let utama='S';
const nama=k=>'HSS '+(k==='I'?'ITB-'+((typeof LAST!=='undefined'&&LAST&&LAST.itV)||'1'):NAMA[k]);
const ikut={};['sb','sn','kp','kv','rv'].forEach(k=>ikut[k]=HidroIkut.ikut(()=>utama));
const isiIkut=(k,v)=>{if(KODE.includes(v))ikut[k].isi(v)};
// isian utama di bilah atas tab 5; tidak digambar ulang tiap hitungan, hanya nama ITB dan pilihannya yang disamakan
const kartu=()=>`<div class="fld"><label for="hssp">Hidrograf satuan (HSS)</label><select id="hssp">${KODE.map(k=>`<option value="${k}"${k===utama?' selected':''}>${nama(k)}</option>`).join('')}</select></div>`;
const segar=()=>{const s=document.getElementById('hssp');if(!s)return;if(s.value!==utama)s.value=utama;const o=s.querySelector('[value="I"]'),n=nama('I');if(o&&o.textContent!==n)o.textContent=n};
// tampilan di kartu pengikut: id = id isian lama, label = nama isian di kartu itu
const fld=(k,id,label,ket)=>{const v=ikut[k].nilai();return HidroIkut.fld(id,label,nama(v),v,HB,ket)};
const kabar=(k,label)=>HidroIkut.kabar(ikut[k].beda()?[[label,nama(ikut[k].nilai()),nama(utama)]]:[],'hss-'+k);
// hasil kalibrasi (CN, kT) milik satu HSS: dilepas bila HSS yang dikalibrasi berubah
function ubah(fn){const a=ikut.kv.nilai();fn();if(ikut.kv.nilai()!==a&&typeof KV!=='undefined'){KV.cn=null;KV.kt=1}}
// tahap tangkap: nilai sudah tercatat sebelum pendengar #p2 menghitung ulang dan menggambar kartu
const dengar=e=>{const t=e.target;if(t.id!=='hssp'||!KODE.includes(t.value)||t.value===utama)return;ubah(()=>{utama=t.value});
 const fokus=document.activeElement===t;if(fokus)setTimeout(()=>{const s=document.getElementById('hssp');if(s&&document.activeElement===document.body)s.focus({preventScroll:true})},250)};
document.addEventListener('input',dengar,true);document.addEventListener('change',dengar,true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-samakan^="hss-"]');if(!b)return;ubah(()=>{ikut[b.dataset.samakan.slice(4)].sendiri=null});calc()});
window.HidroHss={utama:()=>utama,ikut,isi:isiIkut,nama,kartu,segar,fld,kabar};
})();
