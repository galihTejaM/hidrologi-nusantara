// Pencatat hasil: ✓/✗ per butir, kode keluar 1 bila ada yang gagal. detail = daftar bukti (dipotong agar log tetap terbaca).
// parah = Kritis, Tinggi, Sedang, atau Rendah; dibaca audit.js. Bila kosong, dipakai keparahan pemeriksaan di daftar.js.
function pencatat(){let ok=0,gagal=0;return{
 cek(nama,lulus,detail,parah){lulus?ok++:gagal++;console.log(lulus?'  ✓':'  ✗',(lulus||!parah?'':`[${parah}] `)+nama);
  if(!lulus&&detail!==undefined)(Array.isArray(detail)?detail:[detail]).slice(0,12).forEach(d=>console.log('      '+(typeof d==='string'?d:JSON.stringify(d)).slice(0,300)));return lulus},
 info(t){console.log('  · '+t)},
 selesai(){console.log(`${ok} lulus, ${gagal} gagal`);return gagal?1:0}}}
module.exports={pencatat};
