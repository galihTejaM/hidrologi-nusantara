// ===== Penelusuran banjir antar sub-DAS di kartu Parameter DAS (tab 3) =====
// Kecepatan rambat v (atau penampang Muskingum-Cunge) ikut menentukan Qp desain tab 5, jadi diisi bersama parameter DAS lain.
// id isian dan kunci simpan tidak berubah (#sbm, #sbv, #sbB, #sbz, #sbs0, #sbn).
// Nilai disimpan di SB dan perubahan ditangani sensitivitas-subdas.js. X dan Lr per sub-DAS ada di tabel kartu yang sama.
(function(){'use strict';
const kartu=document.getElementById('dasbox'),dg=document.getElementById('dasutuh');if(!kartu||!dg)return;
const kotak=document.createElement('div');kotak.id='alurbox';document.getElementById('sbhasil').before(kotak);
const isi=(id,label,un,v,st,ket)=>`<div class="fld"><label for="${id}">${label}${un?` <span class="un">(${un})</span>`:''}</label><input id="${id}" type="number" step="${st}" min="${id==='sbv'?0.1:0}" value="${v}">${ket?`<small>${ket}</small>`:''}</div>`;
// v tetap perkiraan sampai hidrografnya dicocokkan dengan debit terukur di 7.1; mengubah angkanya saja tidak menghapus peringatan
const KET={'':['sdwt','v belum dikalibrasi dengan debit terukur',''],lama:['sdwt','Nilai v saat kalibrasi belum tercatat.','Kalibrasi ulang di'],
 berubah:['sdwt','v berubah sesudah kalibrasi.','Kalibrasi ulang di'],kurang:['sdwt','Kalibrasi dengan v ini belum memenuhi batas kecocokan.','Periksa di'],cocok:['sdok','v ini digunakan dalam kalibrasi dengan debit terukur.','Lihat di']};
function ketV(){const [k,t,a]=KET[KV.alur];return `<span class="${k}">${t}</span> ${a?HidroLokasi.isi('kalib','kv1',a):`<span class="${k}">${HidroLokasi.data('kalib','kv1')}</span>`}`}
function html(){if(typeof LAST==='undefined'||!LAST||!SB.rows||!SB.rows.length)return '';
 const S0=SB.S0>0?SB.S0:LAST.S;
 return `<div class="g mt">
 <div class="fld"><label for="sbm">Cara menentukan K dan X</label><select id="sbm"><option value="v"${SB.m==='v'?' selected':''}>Kecepatan rambat v</option><option value="mc"${SB.m==='mc'?' selected':''}>Muskingum-Cunge dari penampang sungai</option></select></div>
 ${SB.m==='mc'?isi('sbB','Lebar dasar B','m',SB.B,'any')+isi('sbz','Kemiringan tebing z','H:V',SB.z,'any')+isi('sbs0','Kemiringan dasar S0','m/m',+(S0).toPrecision(4),'any','awal = S DAS')+isi('sbn','n Manning','',SB.n,'any','sungai alam 0,030–0,050')
  :isi('sbv','Kecepatan rambat banjir v','m/s',SB.v,'0.1','<span>K = Lr/v; lazim 1–3 m/s</span> '+ketV())}</div>`}
let lama='';
// paksa = sesudah isian diubah: tampilkan nilai yang benar-benar dipakai walau HTML-nya sama (mis. 0 dikembalikan ke nilai sah)
function gambar(paksa){const h=html();if(h===lama&&!paksa)return;lama=h;const a=document.activeElement,id=a&&kotak.contains(a)?a.id:'';kotak.innerHTML=h;
 const e=id&&document.getElementById(id);if(e)e.focus({preventScroll:true})}
const asli=window.calc;if(typeof asli==='function')window.calc=function(){const r=asli.apply(this,arguments);try{gambar()}catch(e){console.error(e)}return r};
document.addEventListener('change',e=>{if(e.target.id==='kvcal')gambar()});
window.HidroAlur={gambar};gambar();
})();
