// ===== Alat grafik dan tabel (Des 2026) =====
// Setiap grafik di bab analisa mendapat baris tombol kecil: Skala log/linier (bila cocok), Salin gambar,
// Salin data (TSV, langsung tempel ke Excel) dan PNG. Setiap tabel hasil: Salin data dan CSV.
// - Gambar dibuat dengan rpSvg (sama dengan gambar laporan), selalu tema terang, legenda ikut.
// - Data grafik diambil dari angka asli (CHO di inti-dasar.js), hanya kurva yang sedang dicentang.
// - Angka ditulis dengan pemisah desimal bahasa aplikasi tanpa pemisah ribuan, agar Excel membacanya sebagai angka.
// - Tidak ada angka hasil analisa yang diubah; skala log hanya mengubah posisi gambar.
(function(){'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
const LOC=window.HidroI18n&&HidroI18n.locale?HidroI18n.locale():'id-ID';
const NF=new Intl.NumberFormat(LOC,{useGrouping:false,maximumFractionDigits:6});
const DEC=NF.format(1.5).indexOf(',')>=0?',':'.';
const num=v=>typeof v==='number'?(isFinite(v)?NF.format(v):''):String(v==null?'':v);
const bersih=s=>String(s==null?'':s).replace(/[\t\r\n]+/g,' ').replace(/\s+/g,' ').trim();
const IK={
 log:'<path d="M4 20V4M4 20h16"/><path d="M7 16c3-1 5-4 6-8 1-2 3-3 6-3"/>',
 lin:'<path d="M4 20V4M4 20h16"/><path d="M7 17 19 6"/>',
 img:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
 dat:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2M11 12h6M11 16h6"/>',
 dl:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'};
const ik=k=>`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IK[k]}</svg>`;
const tombol=(a,k,pj,pd)=>`<button type="button" class="chb" data-cha="${a}" title="${pj}" aria-label="${pj}">${ik(k)}<span class="chbl">${pj}</span><span class="chbs">${pd}</span></button>`;

function toast(m){let t=document.getElementById('hptoast');if(!t){t=document.createElement('div');t.id='hptoast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),3200)}
async function salinTeks(s){try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(s);return true}}catch(_){}
 const ta=document.createElement('textarea');ta.value=s;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}ta.remove();return ok}
const tsv=rows=>rows.map(r=>r.map(bersih).join('\t')).join('\r\n');

// ---------- judul dan nama berkas ----------
function judul(el){const c=el.closest('.card,details,section');let h=c&&c.querySelector('h2,h3,summary');const a=el.getAttribute&&el.getAttribute('aria-label');
 let t='';if(h){const k=h.cloneNode(true);k.querySelectorAll('.stn,.cch,.ccv,button,svg,small,.sm').forEach(x=>x.remove());t=bersih(k.textContent)}return (t||bersih(a)||'grafik').slice(0,80)}
function namaBerkas(el,ext){const das=(typeof PG!=='undefined'&&PG&&PG.pl&&PG.pl.das)||'';const b=(judul(el)+(das?' '+das:'')).replace(/[\\/:*?"<>|·,;()\[\]{}'`]+/g,'').replace(/\s+/g,'-').toLowerCase().slice(0,90);return (b||'grafik')+'.'+ext}

// ---------- grafik ----------
const grafikDari=tb=>{let n=tb.nextElementSibling;return n&&n.tagName.toLowerCase()==='svg'?n:null};
function legenda(sv){try{if(sv.closest('#cdfbox')&&typeof cdfLeg==='function')return cdfLeg();
 const card=sv.closest('.card');if(sv.closest('#fqbox'))return rpLeg(card.querySelector('.fqlg'));
 let lg=rpLeg(rpLgOf(sv));if(!lg.length&&card&&card.querySelectorAll('svg.ch').length<=1)lg=rpLeg(card);return lg}catch(_){return []}}
async function gambar(sv){if(typeof rpSvg!=='function')throw new Error('rpSvg');const root=document.documentElement,th=root.getAttribute('data-theme');root.setAttribute('data-theme','light');
 try{return await rpSvg(sv,2,legenda(sv))}finally{if(th===null)root.removeAttribute('data-theme');else root.setAttribute('data-theme',th)}}
async function pngBlob(sv){const im=await gambar(sv);return await (await fetch(im.src)).blob()}

function dataGrafik(sv){const id=sv.dataset.id,c=id&&typeof CHO!=='undefined'&&CHO[id];
 if(c){const o=c.o,xl=bersih(c.xl||o.xl||'x'),u=bersih(o.u||''),S=c.S.filter(s=>s.n||s.y),utama=S.filter(s=>!s.x),lain=S.filter(s=>s.x);const out=[];
  if(utama.length){out.push([xl,...utama.map(s=>bersih(s.n||'')+(u&&!/\(/.test(s.n||'')?' ('+u+')':''))]);
   o.x.forEach((x,i)=>out.push([num(x),...utama.map(s=>num(s.y[i]))]))}
  lain.forEach(s=>{if(out.length)out.push([]);out.push([xl,bersih(s.n||'')]);s.x.forEach((x,i)=>out.push([num(x),num(s.y[i])]))});
  (o.ref||[]).filter(r=>r.label).forEach((r,i)=>{if(!i)out.push([]);out.push([bersih(r.label),num(r.y)])});
  return out.length?out:null}
 if(sv.closest('#cdfbox')&&typeof cdfVis==='function'&&typeof R!=='undefined'){const V=cdfVis();if(!V.length)return null;
  return [[T('Kala ulang (tahun)'),...V.map(s=>s.name+' (mm)')],...R.T.map((t,i)=>[num(t),...V.map(s=>num(s.q[i]))])]}
 return null}
const punyaData=sv=>!!((sv.dataset.id&&typeof CHO!=='undefined'&&CHO[sv.dataset.id])||sv.closest('#cdfbox'));
function skala(sv){if(sv.dataset.sc)return{log:sv.dataset.log==='1'};const s=sv.closest('#cdfbox')&&document.getElementById('cdfs');return s?{log:s.value==='log'}:null}

function isiGrafik(tb,sv){const sk=skala(sv),h=[];
 if(sk)h.push(sk.log?tombol('sc','lin',T('Skala linier'),T('Linier')):tombol('sc','log',T('Skala log'),T('Log')));
 h.push(tombol('ci','img',T('Salin gambar'),T('Gambar')));
 if(punyaData(sv))h.push(tombol('cd','dat',T('Salin data'),T('Data')));
 h.push(tombol('png','dl',T('Unduh PNG'),'PNG'));
 const k=h.join('');if(tb._k!==k){tb.innerHTML=k;tb._k=k}}

function pasangGrafik(sv){if(sv.closest('button,label,a,.chtb,table,#tip,#p7')||sv.closest('.lg,.fqlg'))return;const vb=sv.viewBox&&sv.viewBox.baseVal;if(!vb||vb.width<200)return;
 let tb=sv.previousElementSibling;if(!(tb&&tb.classList.contains('chtb'))){tb=document.createElement('div');tb.className='chtb notr';tb.setAttribute('role','toolbar');tb.setAttribute('aria-label',T('Alat grafik'));sv.before(tb)}
 isiGrafik(tb,sv)}

async function aksiGrafik(a,tb,sv){
 if(a==='sc'){if(sv.dataset.sc){const c=CHO[sv.dataset.id];if(!c)return;if(CHALT.has(c.K))CHALT.delete(c.K);else CHALT.add(c.K);const nv=chRedraw(sv.dataset.id);if(nv)isiGrafik(tb,nv);return}
  const s=document.getElementById('cdfs');if(s){s.value=s.value==='log'?'lin':'log';s.dispatchEvent(new Event('change',{bubbles:true}))}return}
 if(a==='cd'){const d=dataGrafik(sv);if(!d){toast(T('Grafik ini tidak memiliki data untuk disalin.'));return}const ok=await salinTeks(tsv(d));toast(ok?T('Data disalin ({n} baris). Tempel di Excel.',{n:d.length-1}):T('Gagal menyalin. Coba lagi.'));return}
 if(a==='png'){const b=await pngBlob(sv);await HidroSimpan.save({filename:namaBerkas(sv,'png'),data:b});if(!HidroSimpan.native)toast(T('PNG diunduh.'));return}
 if(a==='ci'){const p=pngBlob(sv);
  if(navigator.clipboard&&navigator.clipboard.write&&window.ClipboardItem&&window.isSecureContext){try{await navigator.clipboard.write([new ClipboardItem({'image/png':p})]);toast(T('Gambar disalin. Tempel di Word atau WhatsApp.'));return}catch(_){}}
  // perangkat yang tidak mengizinkan salin gambar (sebagian WebView Android): bagikan berkas PNG
  const b=await p;if(HidroSimpan.native){await HidroSimpan.save({filename:namaBerkas(sv,'png'),data:b});return}
  toast(T('Browser ini tidak mengizinkan salin gambar. Pakai tombol PNG.'))}}

// ---------- tabel ----------
function selTeks(c){const sel=c.querySelector('select'),inp=c.querySelector('input:not([type=checkbox]):not([type=radio])');
 if(sel&&!c.textContent.replace(sel.textContent,'').trim())return sel.options[sel.selectedIndex]?sel.options[sel.selectedIndex].text:'';
 if(inp&&!c.textContent.trim())return inp.value;
 const k=c.cloneNode(true);k.querySelectorAll('select').forEach(s=>s.replaceWith(s.options[s.selectedIndex]?s.options[s.selectedIndex].text:''));
 k.querySelectorAll('input').forEach(i=>i.replaceWith(i.type==='checkbox'||i.type==='radio'?(i.checked?'✓':''):i.value));
 k.querySelectorAll('button,svg,script,style,.chtb').forEach(x=>x.remove());k.querySelectorAll('br').forEach(b=>b.replaceWith(' '));return bersih(k.textContent)}
function dataTabel(t){const out=[];[...t.rows].forEach(r=>{const row=[];[...r.cells].forEach(c=>{row.push(selTeks(c));for(let j=1;j<(c.colSpan||1);j++)row.push('')});if(row.some(x=>x!==''))out.push(row)});return out}
function csv(rows){const sep=DEC===','?';':',',q=s=>{s=bersih(s);return /["\n;,]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};return '\ufeff'+rows.map(r=>r.map(q).join(sep)).join('\r\n')}

function pasangTabel(sc){const t=sc.querySelector(':scope>table')||sc.querySelector('table');if(!t||t.rows.length<2)return;
 let tb=sc.previousElementSibling;if(tb&&tb.classList.contains('chtb'))return;
 tb=document.createElement('div');tb.className='chtb chtt notr';tb.setAttribute('role','toolbar');tb.setAttribute('aria-label',T('Alat tabel'));
 tb.innerHTML=tombol('td','dat',T('Salin data'),T('Data'))+tombol('csv','dl',T('Unduh CSV'),'CSV');sc.before(tb)}
async function aksiTabel(a,tb){const sc=tb.nextElementSibling,t=sc&&sc.querySelector('table');if(!t)return;const d=dataTabel(t);if(!d.length)return;
 if(a==='td'){const ok=await salinTeks(tsv(d));toast(ok?T('Data disalin ({n} baris). Tempel di Excel.',{n:d.length-1}):T('Gagal menyalin. Coba lagi.'));return}
 if(a==='csv'){await HidroSimpan.save({filename:namaBerkas(tb,'csv'),data:new Blob([csv(d)],{type:'text/csv'})});if(!HidroSimpan.native)toast(T('CSV diunduh.'))}}

// ---------- pemasangan ----------
const AKAR=()=>document.querySelector('main')||document.body;
function run(){const m=AKAR();
 m.querySelectorAll('svg.ch,svg[role="img"]').forEach(sv=>{try{pasangGrafik(sv)}catch(_){}});
 m.querySelectorAll('.sc').forEach(sc=>{try{if(!sc.closest('.chtb,#tip,.pjlist'))pasangTabel(sc)}catch(_){}});
 // baris alat yatim (grafiknya sudah diganti) dibersihkan
 m.querySelectorAll('.chtb:not(.chtt)').forEach(tb=>{if(!grafikDari(tb))tb.remove()})}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('.chtb [data-cha]');if(!b)return;const tb=b.closest('.chtb'),a=b.dataset.cha;
 if(b.disabled)return;b.disabled=true;b.classList.add('sib');
 try{if(tb.classList.contains('chtt'))await aksiTabel(a,tb);else{const sv=grafikDari(tb);if(sv)await aksiGrafik(a,tb,sv)}}
 catch(err){console.warn('alat-grafik',err);toast(T('Gagal menyalin. Coba lagi.'))}
 finally{b.disabled=false;b.classList.remove('sib')}});
let tm=0;const jadwal=()=>{clearTimeout(tm);tm=setTimeout(run,80)};
new MutationObserver(jadwal).observe(AKAR(),{childList:true,subtree:true});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='cdfs')jadwal()});
setTimeout(run,600);
window.HidroAlatGrafik={run,dataGrafik,dataTabel,tsv,csv};
})();
