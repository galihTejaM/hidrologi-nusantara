// ===== Isian yang mengikuti kartu lain (satu nilai, satu tempat mengisi) =====
// Kartu pembanding dulu punya isian sendiri untuk besaran yang sama. Kini nilainya mengikuti kartu sumber; di kartu pembanding
// tersisa isian tersembunyi dengan id lama agar pekerjaan tersimpan tetap terbaca di versi lama dan baru.
// Pekerjaan lama yang nilainya beda dari kartu sumber tidak diubah diam-diam: nilai lamanya ("sendiri") tetap dipakai,
// bedanya ditampilkan, dan tombol Samakan melepasnya.
(function(){'use strict';
const aman=v=>typeof esc==='function'?esc(String(v)):String(v);
// satu isian ikut: sumber() = nilai kartu sumber; sendiri = nilai lama yang berbeda, null = mengikuti
function ikut(sumber){return{sendiri:null,
 nilai(){const s=sumber();if(this.sendiri!==null&&this.sendiri===s)this.sendiri=null;return this.sendiri===null?s:this.sendiri},
 isi(v){this.sendiri=v===sumber()?null:v},beda(){return this.sendiri!==null&&this.sendiri!==sumber()}}}
// no = [tab, awal judul kartu, nomor cadangan]; kelas sdnj membuat nomornya dibetulkan sesudah kartu diberi nomor (subtab-das.js); teks biasa untuk isian di luar kartu
const rujuk=no=>typeof no==='string'?`<span>${no}</span>`:`<span>Diisi di</span> <span class="notr sdnj" data-j="${no[0]}|${aman(no[1])}">${aman(noJ(...no))}</span>`;
// tampilan nilai (bukan isian) + isian tersembunyi ber-id lama
const fld=(id,label,teks,nilai,no,ket)=>`<div class="fld"><span class="cnlb">${label}</span><b class="cnv" data-ikut="${id}">${teks}</b><small>${ket?`<span>${ket}</span>${/[.!?]$/.test(ket)?' ':'. '}`:''}${rujuk(no)}</small><input type="hidden" id="${id}" value="${aman(nilai)}"></div>`;
// pemberitahuan nilai lama yang berbeda. b = [[label, nilai di sini, nilai di sumber], …]
const kabar=(b,kunci)=>b.length?`<div class="w mt ikbeda"><b>Nilai lama di kartu ini berbeda dan masih digunakan.</b> ${b.map(x=>`<span class="ikb"><span>${x[0]}</span>: <b>${x[1]}</b> <span>di sini,</span> <b>${x[2]}</b> <span>di kartu sumber</span></span>`).join('; ')}. <button type="button" class="btn sg" data-samakan="${kunci}">Samakan dengan kartu sumber</button></div>`:'';
const st=document.createElement('style');st.textContent='.fld>.cnlb,.fld>.cnv{display:block}.ikbeda{grid-column:1/-1}.ikbeda .btn{margin-top:6px}';document.head.appendChild(st);
window.HidroIkut={ikut,fld,kabar,rujuk};
})();
