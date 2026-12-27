// ===== Layar penuh untuk peta animasi banjir (kartu 2D keruntuhan bendungan dan 2D banjir di hulu bendungan) =====
// Peta beserta tombolnya dipindahkan sementara ke dialog setinggi layar, dengan semua grafik waktu berjajar mendatar di bawahnya.
// Dialog dipasang di dalam kartu supaya gaya dan penerjemah kartu tetap berlaku. Di website layar perangkat ikut penuh; di APK dialognya sudah menutup layar.
// HP mendatar: peta mengisi seluruh layar, semua tombol melayang di atasnya, dan grafik dibuka dengan tombol Grafik (gaya di css/peta-banjir.css).
// Garis waktu di layar penuh sekaligus grafik debit: bentuknya digambar di belakang penggeser.
// Tombol kembali HP, Esc, dan ✕ mengembalikan peta ke tempat semula tanpa menghentikan animasi.
(function(){'use strict';
const IKON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
// o = {box: kartu, el: wadah peta (.gnpeta, .gnput, …), judul(): teks, grafik(): [[kunci, judul pendek], …], garis(): {x (jam), y (m³/s), akhir} untuk garis waktu, ganti(kanvas grafik atau null), pas(): peta disesuaikan ke ukuran baru}
function pasang(o){const{box,el}=o,b=document.createElement('button');b.type='button';b.className='btn lpb';b.setAttribute('aria-label','Layar penuh');b.title='Layar penuh';b.innerHTML=IKON;el.querySelector('.gnput').append(b);
 const d=document.createElement('dialog'),tempat=document.createComment('');d.className='lpn';d.setAttribute('aria-label','Layar penuh');let penuh=false;
 d.innerHTML='<div class="lpi"><div class="lph"><b></b><button type="button" class="btn" data-lp="atur" aria-expanded="false">Atur</button><button type="button" class="btn" data-lp="grafik" aria-expanded="false">Grafik</button><button type="button" class="btn" data-lp="tutup" aria-label="Tutup layar penuh">✕</button></div></div><div class="lpg"></div>';box.append(d);
 const isi=d.querySelector('.lpi'),gr=d.querySelector('.lpg'),atur=d.querySelector('[data-lp=atur]'),native=()=>!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
 const tg=d.querySelector('[data-lp=grafik]'),setAtur=v=>{d.classList.toggle('atur',v);atur.setAttribute('aria-expanded',v);if(v)setGrafik(false)},setGrafik=v=>{d.classList.toggle('grf',v);tg.setAttribute('aria-expanded',v);if(v&&d.classList.contains('atur'))setAtur(false)};
 // ---- garis waktu berbentuk grafik debit ----
 const geser=el.querySelector('.gnput input'),wadah=document.createElement('span'),lw=document.createElement('canvas');wadah.className='lpw';geser.before(wadah);wadah.append(lw,geser);let G0=null;
 const css=n=>getComputedStyle(d).getPropertyValue(n).trim();
 function lukis(){if(!d.open||!G0||!lw.clientWidth)return;const W=lw.clientWidth,H=lw.clientHeight,k=Math.min(2,devicePixelRatio||1),g=lw.getContext('2d'),mx=Math.max(1e-9,...G0.y),p=9,X=t=>p+t/G0.akhir*(W-2*p),Y=v=>H-3-v/mx*(H-13),u=+geser.value/(+geser.max||1),x=p+u*(W-2*p),v=HidroGenanganGrafik.nilai(G0.x,G0.y,u*G0.akhir);
  if(lw.width!==Math.round(W*k)||lw.height!==Math.round(H*k)){lw.width=Math.round(W*k);lw.height=Math.round(H*k)}g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,W,H);const P=new Path2D();G0.x.forEach((t,i)=>t<=G0.akhir&&P[i?'lineTo':'moveTo'](X(t),Y(G0.y[i])));const I=new Path2D(P);I.lineTo(X(Math.min(G0.akhir,G0.x[G0.x.length-1])),H-3);I.lineTo(p,H-3);I.closePath();
  const c1=css('--c1'),mu=css('--mu');g.lineJoin='round';g.globalAlpha=.16;g.fillStyle=mu;g.fill(I);g.globalAlpha=1;g.lineWidth=1.5;g.strokeStyle=mu;g.stroke(P);g.save();g.beginPath();g.rect(0,0,x,H);g.clip();g.globalAlpha=.28;g.fillStyle=c1;g.fill(I);g.globalAlpha=1;g.lineWidth=2.5;g.strokeStyle=c1;g.stroke(P);g.restore();
  g.fillStyle=css('--tx');g.fillRect(x-1,2,2,H-4);g.beginPath();g.arc(x,Y(v),6.5,0,7);g.fillStyle=c1;g.fill();g.lineWidth=2;g.strokeStyle=css('--sf');g.stroke();const t=f(v,0)+' m³/s';g.font='700 13px system-ui,sans-serif';const ki=x>W*.6;g.textAlign=ki?'right':'left';g.lineWidth=4;g.strokeStyle=css('--sf');g.strokeText(t,x+(ki?-10:10),13);g.fillStyle=css('--tx');g.fillText(t,x+(ki?-10:10),13)}
 new ResizeObserver(lukis).observe(lw);geser.addEventListener('input',lukis);
 function buka(){if(d.open)return;const G=o.grafik();d.querySelector('.lph b').innerHTML=o.judul();atur.hidden=!el.querySelector('.hlatur');setAtur(false);setGrafik(false);G0=o.garis?o.garis():null;d.classList.toggle('lpgw',!!G0);
  gr.style.setProperty('--n',G.length);gr.innerHTML=G.map(([k,t])=>`<figure><figcaption>${t}</figcaption><canvas class="gngr" data-lpgr="${k}" role="img" aria-label="${t}"></canvas></figure>`).join('');
  el.before(tempat);isi.append(el);d.showModal();document.documentElement.classList.add('lpon');history.pushState({lpn:1},'');o.ganti([...gr.querySelectorAll('canvas')]);requestAnimationFrame(()=>o.pas());
  if(!native()&&document.fullscreenEnabled&&!document.fullscreenElement)document.documentElement.requestFullscreen().then(()=>{if(d.open)penuh=true;else document.exitFullscreen().catch(()=>{})},()=>{})}
 // peta dikembalikan ke kartu saat itu juga: peristiwa close bisa terlambat di perangkat lambat dan kartunya sempat kosong. Peristiwa itu tetap didengar untuk Esc
 const tutup=()=>{d.close();kembali()};
 function kembali(){if(d.open||!tempat.parentNode)return;tempat.replaceWith(el);document.documentElement.classList.remove('lpon');o.ganti(null);gr.innerHTML='';if(penuh){penuh=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}if(history.state&&history.state.lpn)history.back();requestAnimationFrame(()=>{o.pas();b.focus({preventScroll:true});el.scrollIntoView({block:'nearest'})})}
 b.onclick=buka;d.addEventListener('close',kembali);d.addEventListener('click',e=>{const q=e.target.closest('[data-lp]');if(!q)return;if(q.dataset.lp==='tutup')tutup();else if(q.dataset.lp==='grafik')setGrafik(!d.classList.contains('grf'));else setAtur(!d.classList.contains('atur'))});
 addEventListener('popstate',()=>{if(d.open)tutup()});document.addEventListener('fullscreenchange',()=>{if(penuh&&!document.fullscreenElement&&d.open){penuh=false;tutup()}});
 return{buka,saat:lukis,terbuka:()=>d.open}}
window.HidroLayarPenuh={pasang};
})();
