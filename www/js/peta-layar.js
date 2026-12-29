// ===== Layar penuh untuk pratinjau peta siap cetak (kartu 10.1) =====
// Lembar peta dan tombol zoomnya dipindahkan sementara ke dialog setinggi layar, jadi peta tetap bisa digeser dan diperbesar seperti di kartu.
// Bila peta digambar ulang selagi layar penuh terbuka (pgRender mengganti isi kartu), lembar yang baru menggantikan yang lama di dialog.
// Tombol kembali HP, Esc, dan Tutup mengembalikan lembar ke kartu. Di website layar perangkat ikut penuh; di APK dialognya sudah menutup layar.
(function(){'use strict';
let d=null,tempat=null,penuh=false;
const native=()=>!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
function siapkan(){d=document.createElement('dialog');d.className='ptl';d.setAttribute('aria-label','Layar penuh');
 d.innerHTML='<div class="ptla"></div><button type="button" class="btn ptlt" data-ptl="tutup" autofocus>Tutup</button>';document.querySelector('main').append(d);
 d.addEventListener('close',kembali);d.querySelector('[data-ptl]').onclick=tutup;
 // penangan tombol zoom kartu terpasang di #p7 (PGON), jadi di dialog diteruskan dari sini
 d.addEventListener('click',e=>{const b=e.target.closest('[data-zt]');if(!b)return;const t=b.dataset.zt;if(t==='full'){PG.zoomBB=null;PG.pl.lv=null;pgRender()}else plZoom(t==='in'?.7:1.43)})}
// rasio lembar dipakai CSS agar seluruh lembar muat di layar
function masuk(){const s=document.querySelector('#p7 #plsc'),t=s&&s.parentNode.querySelector('.lyrtb'),v=s&&s.querySelector('#plsvg');if(!v)return false;
 const a=d.querySelector('.ptla');a.textContent='';tempat=document.createComment('');s.before(tempat);const B=v.viewBox.baseVal;d.style.setProperty('--ras',B.width/B.height);a.append(s,t);return true}
function buka(){if(!d)siapkan();if(d.open||!masuk())return;d.showModal();document.documentElement.classList.add('lpon');history.pushState({ptl:1},'');
 if(!native()&&document.fullscreenEnabled&&!document.fullscreenElement)document.documentElement.requestFullscreen().then(()=>{if(d.open)penuh=true;else document.exitFullscreen().catch(()=>{})},()=>{})}
function tutup(){d.close();kembali()}
function kembali(){if(!tempat||d.open)return;const a=d.querySelector('.ptla');if(tempat.isConnected)tempat.replaceWith(...a.childNodes);a.textContent='';tempat=null;document.documentElement.classList.remove('lpon');
 if(penuh){penuh=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}if(history.state&&history.state.ptl)history.back();
 const b=document.querySelector('[data-ptl="buka"]');if(b)b.focus({preventScroll:true})}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-ptl="buka"]'))buka()});
addEventListener('popstate',()=>{if(d&&d.open)tutup()});
document.addEventListener('fullscreenchange',()=>{if(penuh&&!document.fullscreenElement&&d.open){penuh=false;tutup()}});
window.HidroPetaLayar={segar(){if(d&&d.open&&document.querySelector('#p7 #plsc'))masuk()}};
})();
