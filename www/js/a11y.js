// ===== Aksesibilitas untuk pembaca layar (TalkBack) =====
// Modul analisa membuat banyak isian di dalam tabel tanpa <label>. Berkas ini memberi nama yang bisa dibacakan
// (dari judul kolom + baris tabel, label terdekat, atau placeholder) dan membuat kotak tabel yang bisa digeser
// dapat dijangkau keyboard. Berjalan ulang setiap kali isi halaman berubah (ditunda 400 ms).
(function(){
const tx=e=>e?String(e.textContent||'').replace(/\s+/g,' ').trim():'';
// lab = id yang punya <label for>, dikumpulkan sekali per putaran
function punyaNama(e,lab){if(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')||e.title)return true;return!!e.closest('label')||!!e.id&&lab.has(e.id)}
function namaDariTabel(e){const td=e.closest('td,th');if(!td)return '';const tr=td.parentElement,tb=td.closest('table');if(!tr||!tb)return '';
 const i=[...tr.children].indexOf(td),hr=tb.tHead&&tb.tHead.rows.length?tb.tHead.rows[tb.tHead.rows.length-1]:[...tb.rows].find(r=>r.querySelector('th')&&r!==tr);
 const kol=hr&&hr.children[i]?tx(hr.children[i]):'',sel=[...tr.children].find(c=>c!==td&&!c.querySelector('input,select')&&tx(c)),baris=sel?tx(sel):'';
 return [kol,baris].filter(Boolean).join(', ').slice(0,100)}
function namaDariSekitar(e){let p=e.previousElementSibling;while(p&&!tx(p))p=p.previousElementSibling;if(p&&p.tagName!=='INPUT'&&p.tagName!=='SELECT')return tx(p).slice(0,80);
 const f=e.closest('.fld,div');const l=f&&f.querySelector('label,b,span');return l&&l!==e?tx(l).slice(0,80):''}
function jalan(){const lab=new Set([...document.querySelectorAll('label[for]')].map(l=>l.htmlFor));
 document.querySelectorAll('input:not([type=hidden]),select,textarea').forEach(e=>{if(punyaNama(e,lab))return;
  const n=namaDariTabel(e)||(e.dataset.st?String(e.dataset.st):'')||namaDariSekitar(e)||e.placeholder||(e.type==='file'?'Pilih berkas':'')||e.id;if(n)e.setAttribute('aria-label',n)});
 document.querySelectorAll('.sc,.fch,.tw').forEach(e=>{if(e.hasAttribute('tabindex'))return;if(e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1)return;
  e.tabIndex=0;e.setAttribute('role','region');const h=e.closest('.card,.cc,section');const j=h&&h.querySelector('h2,h3');e.setAttribute('aria-label',(j?tx(j):'Tabel').slice(0,80))})}
let t=0;const jadwal=()=>{clearTimeout(t);t=setTimeout(jalan,400)};
new MutationObserver(jadwal).observe(document.documentElement,{childList:true,subtree:true});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',jadwal);else jadwal();
window.HidroA11y={jalan};
})();
