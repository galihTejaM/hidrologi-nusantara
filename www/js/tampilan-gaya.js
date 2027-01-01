// ===== Pilihan tampilan: Original atau Timbul =====
// Tombol palet di kop beranda. Pilihan tersimpan di perangkat (localStorage hidro-gaya), terpisah dari tema cerah/gelap dan
// dari isian pekerjaan. Gaya ada di css/timbul.css; modul ini juga mengisi kartu debit puncak di bilah atas tab 5.
(function(){'use strict';
const KEY='hidro-gaya',H=document.documentElement,T=k=>window.T?window.T(k):k,$=id=>document.getElementById(id);
const timbul=()=>H.classList.contains('timbul');
// warna ikon jam dan baterai di APK (plugin bawaan Capacitor 8): gelap di atas latar terang, dan sebaliknya
function bilahSistem(){const c=window.Capacitor;if(!c||!c.isNativePlatform||!c.isNativePlatform())return;const p=c.Plugins&&c.Plugins.SystemBars;if(!p||!p.setStyle)return;
 const m=window.HidroTema?HidroTema.get():'sistem',gelap=m==='gelap'||(m==='sistem'&&matchMedia('(prefers-color-scheme:dark)').matches);
 Promise.resolve(p.setStyle({style:!timbul()?'DEFAULT':gelap?'DARK':'LIGHT'})).catch(()=>{})}

// --- kartu debit puncak (hanya Timbul): tombol geser mengubah #hssp, angka disalin dari kartu 5.3 dan ringkasan #sub ---
function kartu(){const q=$('qbar'),h=$('hssp');if(!q||!h)return;let s=q.querySelector('.gyseg'),b=q.querySelector('.gyqp');
 const k=timbul()?document.querySelector('#hgbox .kmx'):null,m=k&&k.querySelector('b').textContent.trim().match(/^(.*\d)\s*(\D+)$/);
 if(!m){if(s){s.remove();b.remove();q.classList.remove('gyada')}return}
 if(!s){s=document.createElement('div');s.className='gyseg notr';s.setAttribute('role','group');b=document.createElement('div');b.className='gyqp notr';q.prepend(s,b);q.classList.add('gyada')}
 // nama metode saja dan sama di 4 bahasa (isi #hssp sudah diterjemahkan, "… unit hydrograph" pecah 3 baris di HP)
 const seg=[...h.options].map(o=>`<button type="button" data-gyhss="${o.value}" aria-pressed="false">${HidroHss.nama(o.value).replace('HSS ','')}</button>`).join('');
 if(s.__h!==seg){const f=s.contains(document.activeElement);s.__h=seg;s.innerHTML='<i class="gypil"></i>'+seg;s.setAttribute('aria-label',T('Hidrograf satuan (HSS)'));pantau.disconnect();pantau.observe(s);if(f)setTimeout(()=>s.querySelector('[aria-pressed="true"]').focus({preventScroll:true}))}
 if(!tunggu)pilih(s,h.value);
 const jam=(k.querySelector('span>i:last-child')||{}).textContent||'',ket=[...document.querySelectorAll('#sub>span')].slice(0,2).map(e=>e.textContent).concat(jam.replace(/^[\s,，、]+/,''));
 const isi=`<div><small>${T('Debit puncak')}</small><b${m[1].length>6?' class="pj"':''}>${m[1]}</b><em>${m[2]}</em></div><div class="gyket">${ket.filter(Boolean).map(x=>`<span>${x}</span>`).join('')}</div>`;
 if(b.__h!==isi){b.__h=isi;b.innerHTML=isi}}
// pil menonjol menempel pada pilihan yang aktif; pantau = lebar bilah berubah (tab dibuka, layar diputar, bahasa)
const pil=s=>{const a=s.querySelector('[aria-pressed="true"]'),i=s.querySelector('.gypil');if(!a||!i||!a.offsetWidth)return;i.style.width=a.offsetWidth+'px';i.style.transform=`translateX(${a.offsetLeft}px)`};
const pilih=(s,v)=>{let ubah=0;s.querySelectorAll('[data-gyhss]').forEach(b=>{const p=String(b.dataset.gyhss===v);if(b.getAttribute('aria-pressed')!==p){b.setAttribute('aria-pressed',p);ubah=1}});if(ubah)pil(s)};
const pantau=new ResizeObserver(e=>{const s=e[0].target;s.classList.remove('gyjalan');pil(s)});
let tunggu=0; // hitungan ditunda sampai pil selesai meluncur, karena hitungan menahan gambar
let tm=0;const nanti=()=>{clearTimeout(tm);tm=setTimeout(kartu,80)};

function pakai(g){const on=g==='timbul';localStorage.setItem(KEY,on?'timbul':'original');H.classList.toggle('timbul',on);bilahSistem();kartu()}

// --- menu pilihan ---
let menu=null;const tombol=()=>document.querySelector('#home [data-ui="gaya"]');
function tutup(fokus){if(!menu)return;menu.remove();menu=null;const t=tombol();if(t){t.setAttribute('aria-expanded','false');if(fokus)t.focus()}}
function buka(){const t=tombol();if(!t)return;const r=t.getBoundingClientRect(),on=timbul();menu=document.createElement('div');menu.className='gymenu';menu.setAttribute('role','group');menu.setAttribute('aria-label',T('Tampilan'));
 menu.innerHTML=`<p>${T('Tampilan')}</p><div><button type="button" data-gaya="original" aria-pressed="${!on}"><i class="gyo"></i>${T('Original')}</button><button type="button" data-gaya="timbul" aria-pressed="${on}"><i class="gyt"></i>${T('Timbul')}</button></div>`;
 document.body.appendChild(menu);menu.style.top=r.bottom+scrollY+8+'px';menu.style.left=Math.max(18,Math.min(r.right-menu.offsetWidth,innerWidth-menu.offsetWidth-18))+'px';
 t.setAttribute('aria-expanded','true');menu.querySelector('[aria-pressed="true"]').focus({preventScroll:true})}
document.addEventListener('click',e=>{const c=q=>e.target.closest&&e.target.closest(q);let b;
 if(c('[data-ui="gaya"]'))return menu?tutup():buka();
 if((b=c('[data-gaya]'))){pakai(b.dataset.gaya);return tutup(true)}
 if((b=c('[data-gyhss]'))){const s=b.parentElement,v=b.dataset.gyhss;s.classList.add('gyjalan');pilih(s,v);clearTimeout(tunggu);
  tunggu=setTimeout(()=>{tunggu=0;const h=$('hssp');if(h&&h.value!==v){h.value=v;h.dispatchEvent(new Event('input',{bubbles:true}));h.dispatchEvent(new Event('change',{bubbles:true}))}},matchMedia('(prefers-reduced-motion:reduce)').matches?0:260);return}
 if(menu&&!c('.gymenu'))tutup()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu)tutup(true)});
document.addEventListener('hidro-beranda-digambar',()=>tutup());

if(localStorage.getItem(KEY)==='timbul')H.classList.add('timbul');
addEventListener('load',()=>{bilahSistem();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',bilahSistem);
 const o=$('out'),f=$('flow'),p=new MutationObserver(nanti);[o,f].forEach(e=>e&&p.observe(e,{childList:true,subtree:true,characterData:true}));nanti()});
window.HidroGaya={get:()=>timbul()?'timbul':'original',set:pakai,segar:bilahSistem};
})();
