// ===== Tahan gambar ulang saat pekerjaan dibuka =====
// Membuka pekerjaan memutar ulang berkas (GPM, KML) lalu memulihkan puluhan isian. Tiap langkah itu memanggil
// render(), calc(), renderExp(), renderBC() dan pgRender(), sehingga seluruh tab digambar ulang berkali-kali
// (±1 detik per isian di HP menengah). Selama pemulihan, panggilan gambar ulang ini dicatat saja lalu dijalankan
// SEKALI dengan urutan yang sama seperti refreshAll(). Hitungan data (computeR, bcCompute, dsb.) tidak ditahan,
// dan gambar ulang terakhir memakai keadaan akhir yang sama, jadi angka hasil tidak berubah.
// Saat aplikasi baru dibuka dan ada pekerjaan yang akan dipulihkan, gambar awal data contoh Way Apu juga ditahan:
// bila pekerjaan punya berkas sendiri, data contoh tidak pernah digambar.
(function(){
'use strict';
const URUT=['render','calc','renderExp','renderBC','pgRender'];
const pend=new Map();let aktif=false,jalan=false;
// argumen pertama pgRender(fit) = paskan peta ke DAS; cukup salah satu panggilan memintanya
const gabung=(lama,baru)=>!lama?baru:[...baru].map((v,i)=>v||lama[i]);
function bungkus(nm){const o=window[nm];if(typeof o!=='function'||o.__tahan)return;
 const f=function(){if(aktif&&!jalan){pend.set(nm,gabung(pend.get(nm),arguments));return}return o.apply(this,arguments)};
 f.__tahan=1;window[nm]=f}
// pasang pembungkus pada fungsi yang ada sekarang (dipanggil lagi agar tetap paling luar setelah modul lain membungkus)
function pasang(daftar){(daftar||URUT).forEach(bungkus);aktif=true}
// jalankan semua gambar ulang yang tertunda, satu kali masing-masing, urutan refreshAll()
function jalankan(){if(!pend.size)return;jalan=true;try{for(const nm of URUT){if(!pend.has(nm))continue;const a=pend.get(nm);pend.delete(nm);try{window[nm].apply(null,a)}catch(e){console.error(e)}}}finally{jalan=false}}
function lepas(){aktif=false;jalankan()}
// pekerjaan akan dipulihkan bila ada pekerjaan aktif dan bukan mode "lihat data contoh".
// Saat aplikasi dimuat hanya gambar peta/DAS (pgRender) dan tabel ekspor (renderExp) yang ditahan. render() dan calc()
// TIDAK ditahan: panggilan pertamanya membangun kerangka tab dan LAST yang langsung dipakai modul lain saat dimuat
// (mis. sensitivitas-subdas.js kartu sub-DAS dihapus bila LAST belum ada).
function awal(){try{if(localStorage.getItem('hidro-proyek-aktif')&&!sessionStorage.getItem('hidro-contoh'))pasang(['renderExp','pgRender'])}catch(_){}}
window.HidroTahan={awal,pasang,jalankan,lepas,aktif:()=>aktif,tertunda:()=>[...pend.keys()]};
})();
