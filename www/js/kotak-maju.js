// ===== Kotak kemajuan saat pekerjaan dibuka (#skel): persen nyata, air naik, suasana mendung (css/kotak-maju.css) =====
// Dipakai project.js: isi() saat mulai, maju(persen, tahap) tiap satu bagian pekerjaan benar-benar selesai, selesai() di akhir.
// Persen yang tampil meluncur mulus menuju persen yang sudah selesai dan tidak pernah melewatinya. Lama luncuran memakai laju tahap
// sebelumnya. Sesudah pekerjaan siap, sisa luncuran ke 100% memakai 1 sampai 2,5 detik (jeda ini disetujui pengguna 31 Des 2026).
// Uji otomatis (navigator.webdriver) tidak menunggu jeda akhir kecuali localStorage hidro-maju-uji=1.
(function(){'use strict';
let k=null,p=0,dari=0,ms=0,mulai=0,tahap=0,laju=0,tunggu=0;
const kini=()=>ms?dari+(p-dari)*Math.min(1,(performance.now()-mulai)/ms):p;
function isi(){return `<div class="kmj"><i class="aw b"></i><i class="kl"></i><i class="kl b"></i><i class="aw"></i><i class="ai"><i class="om b"></i><i class="bd"><i></i><i class="b"></i></i><i class="si"></i><i class="om"></i></i>
 <div class="kmj-is"><i class="pt" aria-hidden="true"></i><b>${T('Sedang memproses data')}</b><strong aria-hidden="true" class="notr"><span>${Array.from({length:101},(_,i)=>i+'%').join('\n')}</span></strong><small></small><div class="gr" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="${T('Sedang memproses data')}"><i></i></div></div></div>`}
// pasang isi kotak ke #skel (dibuat project.js) dan mulai dari 0
function pasang(el){clearTimeout(tunggu);document.documentElement.classList.remove('maju-akhir');el.classList.add('kmj-wadah');el.innerHTML=isi();k=el;p=dari=ms=laju=0;tahap=mulai=performance.now()}
function gambar(x,lama){const t=performance.now(),d=kini(),e=k.querySelector('strong span'),g=k.firstElementChild.style;dari=d;mulai=t;p=x;ms=lama;
 // lajur angka dihentikan tepat di baris yang sedang tampil sebelum melanjutkan, supaya angka tidak pernah terpotong
 const b=Math.round(-new DOMMatrixReadOnly(getComputedStyle(e).transform).m42/(e.offsetHeight||1)*101)||0;e.style.transition='none';e.style.transform=`translate3d(0,${-b/101*100}%,0)`;void e.offsetHeight;e.style.transition='';
 g.setProperty('--w',ms+'ms');g.setProperty('--n',Math.max(1,Math.abs(Math.round(x)-b)));
 e.style.transform=`translate3d(0,${-Math.round(x)/101*100}%,0)`;k.querySelector('.gr i').style.transform=`scaleX(${x/100})`;k.querySelector('.ai').style.transform=`translate3d(0,calc(${100-x}% - ${(16-x*.02).toFixed(1)}px),0)`;
 k.querySelector('.gr').setAttribute('aria-valuenow',Math.round(x))}
function maju(x,nama){if(!k||!k.isConnected)return;if(nama){const s=k.querySelector('small'),n=T(nama);if(s.textContent!==n)s.textContent=n}
 x=Math.min(100,x);if(!(x>p))return;const t=performance.now(),v=(x-p)/Math.max(60,t-tahap);laju=laju?laju*.55+v*.45:v;tahap=t;gambar(x,Math.max(450,Math.min(5000,(x-kini())/Math.max(laju,.002)*1.3)))}
// pekerjaan sudah siap: antar sisa persen ke 100, lalu kotak memudar. Isi tab tetap disembunyikan sampai kotak hilang.
function selesai(){const el=k,H=document.documentElement;k=null;if(!el||!el.isConnected)return false;
 const lepas=()=>{H.classList.remove('maju-akhir');el.remove()};
 if(H.classList.contains('home')||H.classList.contains('locked')||document.hidden||(navigator.webdriver&&!localStorage.getItem('hidro-maju-uji'))){lepas();return true}
 k=el;const s=el.querySelector('small');if(s)s.textContent=T('Hampir selesai');const lama=Math.max(1000,Math.min(2500,(100-kini())*30));gambar(100,lama);k=null;H.classList.add('maju-akhir');
 tunggu=setTimeout(()=>{if(s)s.textContent=T('Selesai');tunggu=setTimeout(()=>{H.classList.remove('maju-akhir');el.firstElementChild.classList.add('pudar');tunggu=setTimeout(lepas,380)},250)},lama);return true}
window.HidroMaju={pasang,maju,selesai,persen:()=>p,tampil:kini};
})();
