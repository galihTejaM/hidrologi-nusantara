// ===== Layar penuh untuk peta animasi banjir (kartu 2D keruntuhan bendungan dan 2D banjir di hulu bendungan) =====
// Peta beserta tombolnya dipindahkan sementara ke dialog setinggi layar, dengan semua grafik waktu berjajar mendatar di bawahnya.
// Dialog dipasang di dalam kartu supaya gaya dan penerjemah kartu tetap berlaku. Di website layar perangkat ikut penuh; di APK dialognya sudah menutup layar.
// Tombol kembali HP, Esc, dan ✕ mengembalikan peta ke tempat semula tanpa menghentikan animasi.
(function(){'use strict';
const IKON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
// o = {box: kartu, el: wadah peta (.gnpeta, .gnput, …), judul(): teks, grafik(): [[kunci, judul pendek], …], ganti(kanvas grafik atau null), pas(): peta disesuaikan ke ukuran baru}
function pasang(o){const{box,el}=o,b=document.createElement('button');b.type='button';b.className='btn lpb';b.setAttribute('aria-label','Layar penuh');b.title='Layar penuh';b.innerHTML=IKON;el.querySelector('.gnput').append(b);
 const d=document.createElement('dialog'),tempat=document.createComment('');d.className='lpn';d.setAttribute('aria-label','Layar penuh');let penuh=false;
 d.innerHTML='<div class="lpi"><div class="lph"><b></b><button type="button" class="btn" data-lp="atur" aria-expanded="false">Atur</button><button type="button" class="btn" data-lp="tutup" aria-label="Tutup layar penuh">✕</button></div></div><div class="lpg"></div>';box.append(d);
 const isi=d.querySelector('.lpi'),gr=d.querySelector('.lpg'),atur=d.querySelector('[data-lp=atur]'),native=()=>!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
 const setAtur=v=>{d.classList.toggle('atur',v);atur.setAttribute('aria-expanded',v)};
 function buka(){if(d.open)return;const G=o.grafik();d.querySelector('.lph b').innerHTML=o.judul();atur.hidden=!el.querySelector('.hlatur');setAtur(false);
  gr.style.setProperty('--n',G.length);gr.innerHTML=G.map(([k,t])=>`<figure><figcaption>${t}</figcaption><canvas class="gngr" data-lpgr="${k}" role="img" aria-label="${t}"></canvas></figure>`).join('');
  el.before(tempat);isi.append(el);d.showModal();document.documentElement.classList.add('lpon');history.pushState({lpn:1},'');o.ganti([...gr.querySelectorAll('canvas')]);requestAnimationFrame(()=>o.pas());
  if(!native()&&document.fullscreenEnabled&&!document.fullscreenElement)document.documentElement.requestFullscreen().then(()=>{if(d.open)penuh=true;else document.exitFullscreen().catch(()=>{})},()=>{})}
 // peta dikembalikan ke kartu saat itu juga: peristiwa close bisa terlambat di perangkat lambat dan kartunya sempat kosong. Peristiwa itu tetap didengar untuk Esc
 const tutup=()=>{d.close();kembali()};
 function kembali(){if(d.open||!tempat.parentNode)return;tempat.replaceWith(el);document.documentElement.classList.remove('lpon');o.ganti(null);gr.innerHTML='';if(penuh){penuh=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}if(history.state&&history.state.lpn)history.back();requestAnimationFrame(()=>{o.pas();b.focus({preventScroll:true});el.scrollIntoView({block:'nearest'})})}
 b.onclick=buka;d.addEventListener('close',kembali);d.addEventListener('click',e=>{const q=e.target.closest('[data-lp]');if(!q)return;if(q.dataset.lp==='tutup')tutup();else setAtur(!d.classList.contains('atur'))});
 addEventListener('popstate',()=>{if(d.open)tutup()});document.addEventListener('fullscreenchange',()=>{if(penuh&&!document.fullscreenElement&&d.open){penuh=false;tutup()}});
 return{buka,terbuka:()=>d.open}}
window.HidroLayarPenuh={pasang};
})();
