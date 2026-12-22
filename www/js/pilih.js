// ===== Pemilih (select) bertema =====
// Di HP, popup bawaan Android untuk <select> berwarna putih polos dan tidak mengikuti tema aplikasi.
// Ketukan pada <select> diganti lembar bawah bertema (terang/gelap/kontras tinggi); daftar panjang
// mendapat kotak cari. Nilai dipilih lewat select aslinya + event 'change', jadi kode lain tidak berubah.
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sentuh=()=>window.matchMedia&&matchMedia('(pointer:coarse)').matches;
const CEK='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
let dlg=null,sel=null;

function judul(s){const id=s.id;let l=id&&document.querySelector(`label[for="${CSS.escape(id)}"]`);
 if(!l){const f=s.closest('.fld,label,section,div');l=f&&f.querySelector('label,h4')}
 const t=(l&&l.textContent||s.getAttribute('aria-label')||'').replace(/^\s*\d+\s*/,'').trim();return t||T('Pilih')}

function isi(q){const ul=dlg.querySelector('.plls'),k=String(q||'').trim().toLowerCase();let n=0;
 ul.innerHTML=[...sel.options].map((o,i)=>{if(o.hidden)return '';const t=o.textContent;if(k&&!t.toLowerCase().includes(k))return '';n++;
  const on=i===sel.selectedIndex;return `<li><button type="button" class="plit${on?' on':''}" data-pli="${i}"${o.disabled?' disabled':''} role="option" aria-selected="${on}"><span>${(m=>m?esc(m[1])+`<small>${esc(m[2])}</small>`:esc(t))(t.match(/^(.*\S)\s+·\s+(EPSG:\d+)$/))}</span>${on?CEK:''}</button></li>`}).join('')
  ||`<li class="plno">${T('Tidak ada yang cocok.')}</li>`;return n}

function buka(s){sel=s;if(!dlg){dlg=document.createElement('dialog');dlg.id='pilih';dlg.className='pldg';document.body.appendChild(dlg);
  dlg.addEventListener('click',e=>{if(e.target===dlg)return tutup();const b=e.target.closest('[data-pli]');if(b&&!b.disabled)pilih(+b.dataset.pli);if(e.target.closest('[data-plx]'))tutup()});
  dlg.addEventListener('input',e=>{if(e.target.classList.contains('plq'))isi(e.target.value)});
  dlg.addEventListener('cancel',e=>{e.preventDefault();tutup()})}
 const panjang=s.options.length>10;
 dlg.innerHTML=`<i class="plbg" data-plx="1"></i><div class="plp" role="listbox" aria-label="${esc(judul(s))}"><i class="plgr" aria-hidden="true"></i><div class="plhd"><b>${esc(judul(s))}</b><button type="button" class="plx" data-plx="1" aria-label="${T('Tutup')}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
 ${panjang?`<input type="search" class="plq" placeholder="${T('Cari…')}" aria-label="${T('Cari…')}">`:''}<ul class="plls"></ul></div>`;
 isi('');dlg.classList.remove('tutup');try{dlg.showModal()}catch(_){dlg.setAttribute('open','')}dlg.classList.add('on');
 // gulir ke pilihan aktif tanpa scrollIntoView (yang ikut menggulir halaman di belakang dan membuat animasi patah)
 const ul=dlg.querySelector('.plls'),a=ul.querySelector('.plit.on');if(a)ul.scrollTop=Math.max(0,a.parentNode.offsetTop-ul.clientHeight/2+a.offsetHeight/2)}

function pilih(i){const s=sel;tutup();if(!s||s.selectedIndex===i)return;s.selectedIndex=i;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}
function tutup(){if(!dlg||!dlg.open||dlg.classList.contains('tutup'))return;const s=sel;sel=null;dlg.classList.add('tutup');dlg.classList.remove('on');
 const d=dlg,t=setTimeout(selesai,220);function selesai(){clearTimeout(t);d.removeEventListener('animationend',ae);if(d.classList.contains('tutup')){d.classList.remove('tutup');try{d.close()}catch(_){d.removeAttribute('open')}}}
 function ae(e){if(e.target.classList.contains('plp'))selesai()}d.addEventListener('animationend',ae);if(s)try{s.focus({preventScroll:true})}catch(_){}}

// mousedown membuka popup bawaan (juga hasil ketukan di Android): dicegah, lalu lembar bertema dibuka.
document.addEventListener('mousedown',e=>{const s=e.target.closest&&e.target.closest('select');
 if(!s||s.multiple||s.size>1||s.disabled||e.button!==0||!sentuh()||s.closest('[data-asli]'))return;e.preventDefault();buka(s)},true);
window.HidroPilih={buka,tutup};
})();
