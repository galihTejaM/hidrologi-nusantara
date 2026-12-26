// Pengenalan aplikasi: tampil sekali saat pertama dipasang, bisa dibuka lagi dari Setelan.
// Isi: sambutan, keunggulan (fitur.js), petunjuk singkat, dan "Pembaruan fitur" di slide terakhir.
// Pengguna yang sudah pernah memasang hanya melihat slide "Pembaruan fitur" sekali setelah memasang versi dengan fitur baru.
(function(){'use strict';
const T=(s,v)=>window.T?window.T(s,v):s,K='hidro-kenal',KB='hidro-kenal-baru';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(d,w)=>`<svg viewBox="0 0 24 24" ${w?`width="${w}" height="${w}"`:''} fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const P={
 rain:'<path d="M7 16.5h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 7.7 4.4 4.4 0 0 0 7 16.5Z"/><path d="M8.5 19.5l-.8 1.5M12.5 19.5l-.8 1.5M16.5 19.5l-.8 1.5"/>',
 chart:'<path d="M4 20V4M4 20h16"/><path d="M7 16l4-5 3 3 5-7"/>',
 wave:'<path d="M3 18c3 0 3-12 6-12s3 9 6 9 3-4 6-4"/><path d="M3 21h18"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.6 2.6L16.5 9"/>',
 drop:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
 save:'<path d="M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.2 4.4 4.4 0 0 0 7 18Z"/><path d="m9.5 13 2 2 3.5-3.8"/>',
 lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.5v2.5"/>',
 doc:'<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5Z"/><path d="M14 3.5v5h5M9 13h6M9 16.5h4"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
 team:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 5"/>',
 chat:'<path d="M4 5.5h16v10H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
 map:'<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
 ai:'<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
 star:'<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>'};
const F=()=>window.HidroFitur||{unggul:[],petunjuk:[],baru:[]};
const RIW=()=>(F().baru||[]).filter(r=>r&&r.id&&r.items&&r.items.length).sort((a,b)=>a.id<b.id?1:-1);
// pembaruan yang belum dilihat: semua entri lebih baru dari id terakhir yang dilihat (bila belum pernah: entri terbaru saja)
const belum=()=>{const r=RIW(),s=localStorage.getItem(KB)||'';const b=s?r.filter(x=>x.id>s):[];return b.length?b:r.slice(0,1)};
let VER='';fetch('version.json').then(r=>r.ok?r.json():null).then(j=>{if(j&&j.version)VER=String(j.version)}).catch(()=>{});
const daftar=items=>`<ul class="knl">${items.map(x=>`<li><i>${ic(P[x.i]||P.star,22)}</i><span><b>${esc(T(x.t))}</b>${esc(T(x.p))}</span></li>`).join('')}</ul>`;
function slides(hanyaBaru){const f=F(),S=[];
 if(!hanyaBaru){
  S.push({c:'knh',h:`<div class="kni">${ic(P.rain)}</div><h2>${esc(T('Selamat datang di Hidrologi Nusantara'))}</h2><p>${esc(T('Dari hujan satelit GPM IMERG sampai debit banjir rencana, untuk DAS mana pun di Indonesia.'))}</p><p class="kns2">${esc(T('Geser atau ketuk Lanjut untuk melihat keunggulan dan petunjuk singkat.'))}</p>`});
  f.unggul.forEach((g,k)=>S.push({h:`<div class="kni kni2">${ic(P[['chart','eye','team'][k]]||P.star)}</div><h2>${esc(T(g.t))}</h2>${daftar(g.items)}`}));
  S.push({h:`<div class="kni kni2">${ic(P.map)}</div><h2>${esc(T('Petunjuk singkat'))}</h2><ol class="knp">${f.petunjuk.map((x,i)=>`<li><i>${i+1}</i><span><b>${esc(T(x.t))}</b>${esc(T(x.p))}</span></li>`).join('')}</ol>`})}
 const nb=belum(),items=[].concat(...nb.map(x=>x.items));if(items.length)S.push({c:'knbaru',h:`<div class="kni kni2">${ic(P.star)}</div><h2>${esc(T('Pembaruan fitur'))}</h2><p class="knv">${esc(VER?T('Versi {v}',{v:VER}):T('Yang baru di aplikasi ini'))}</p>${daftar(items)}`});
 return S}
function buka(o){o=o||{};if(document.getElementById('kenal'))return;const SL=slides(!!o.hanyaBaru);if(!SL.length)return;let n=0;
 const d=document.createElement('div');d.id='kenal';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',T('Pengenalan aplikasi'));
 d.innerHTML=`<button type="button" class="knx" data-k="skip">${SL.length>1?T('Lewati'):T('Tutup')}</button><div class="knt">${SL.map((s,i)=>`<section class="kns ${s.c||''}" aria-hidden="${i?'true':'false'}"><div class="knw">${s.h}</div></section>`).join('')}</div>
 <div class="knb"><div class="knd">${SL.length>1?SL.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join(''):''}</div><button type="button" class="kng" data-k="next">${SL.length>1?T('Lanjut'):T('Mulai')}</button></div>`;
 document.body.append(d);const tr=d.querySelector('.knt'),dots=[...d.querySelectorAll('.knd i')],ss=[...d.querySelectorAll('.kns')],nx=d.querySelector('.kng');
 const go=i=>{n=Math.max(0,Math.min(SL.length-1,i));tr.style.transform=`translateX(${-n*100}%)`;dots.forEach((e,k)=>e.classList.toggle('on',k===n));ss.forEach((e,k)=>{e.setAttribute('aria-hidden',k!==n);if(k===n)e.scrollTop=0});nx.textContent=n===SL.length-1?T('Mulai'):T('Lanjut')};
 const tutup=()=>{localStorage.setItem(K,'1');const r=RIW();if(r.length)localStorage.setItem(KB,r[0].id);d.classList.add('off');setTimeout(()=>d.remove(),250)};
 d.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;if(b.dataset.k==='skip')tutup();else if(n===SL.length-1)tutup();else go(n+1)});
 d.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(n+1);else if(e.key==='ArrowLeft')go(n-1);else if(e.key==='Escape')tutup()});
 let x0=null,y0=null;tr.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
 tr.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))go(n+(dx<0?1:-1))});
 requestAnimationFrame(()=>d.classList.add('in'))}
window.HidroKenal={buka,bukaBaru:()=>buka({hanyaBaru:true})};
const perlu=()=>{if(!localStorage.getItem(K))return {};const r=RIW(),s=localStorage.getItem(KB)||'';return r.length&&r[0].id>s?{hanyaBaru:true}:null};
// pengenalan dan Pembaruan fitur menunggu sampai masuk akun: pengunjung baru lebih dulu melihat halaman muka (muka.js), bukan slide
const o=perlu();if(o){const t=setInterval(()=>{if(!document.getElementById('boot')&&!document.documentElement.classList.contains('locked')){clearInterval(t);setTimeout(()=>buka(o),VER?0:300)}},200)}
})();
