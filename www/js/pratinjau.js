// ===== Pratinjau halaman laporan (jurnal Word/PDF dan laporan perhitungan lengkap) =====
// Layar penuh di dalam aplikasi: halaman A4 hasil rpLayout (SVG) ditampilkan bersusun, dapat digulir,
// dengan tombol Sebelumnya/Berikutnya, Unduh (Word/PDF), dan Tutup. Tombol Kembali Android dan Esc menutup.
// Semua dikerjakan di perangkat (tanpa layanan luar).
(function(){
'use strict';
if(window.HidroI18n&&HidroI18n.add)HidroI18n.add({
'Pratinjau':['Preview','预览','プレビュー'],
'Pratinjau jurnal':['Journal preview','期刊预览','論文プレビュー'],
'Pratinjau laporan':['Report preview','报告预览','報告書プレビュー'],
'Layar penuh':['Full screen','全屏','全画面'],
'Tutup':['Close','关闭','閉じる'],
'Unduh Word':['Download Word','下载 Word','Word をダウンロード'],
'Unduh PDF':['Download PDF','下载 PDF','PDF をダウンロード'],
'Sebelumnya':['Previous','上一页','前へ'],
'Berikutnya':['Next','下一页','次へ'],
'Halaman {k} dari {n}':['Page {k} of {n}','第 {k} 页，共 {n} 页','{n} ページ中 {k} ページ'],
'Halaman {k}':['Page {k}','第 {k} 页','{k} ページ'],
'Menyusun pratinjau…':['Building preview…','正在生成预览…','プレビューを作成中…'],
'Naskah ini belum menggunakan narasi AI.':['This draft does not use the AI narrative yet.','本稿尚未使用 AI 文字。','この原稿はまだ AI の文章を使っていません。'],
'Narasi AI tidak digunakan di laporan.':['The AI narrative is not used in the reports.','报告未使用 AI 文字。','AI の文章は報告書に使われていません。'],
'Narasi AI belum ikut karena hasil analisis berubah. Ketuk Susun ulang di kartu Naskah artikel.':['The AI narrative is left out because the results changed. Tap Write again on the article card.','因分析结果已变化，未包含 AI 文字。请在文章稿卡片中点按“重新撰写”。','分析結果が変わったため AI の文章は含まれていません。論文原稿カードで「作り直す」を押してください。'],
'Narasi AI digunakan di {n} dari {m} bab.':['The AI narrative is used in {n} of {m} chapters.','AI 文字已用于 {m} 章中的 {n} 章。','AI の文章は {m} 章中 {n} 章で使われています。'],
'Pratinjau siap: {n} halaman.':['Preview ready: {n} pages.','预览已生成：{n} 页。','プレビュー完成：{n} ページ。'],
'Gagal menyusun pratinjau':['Could not build the preview','无法生成预览','プレビューを作成できませんでした'],
'Sedang mengunduh…':['Downloading…','正在下载…','ダウンロード中…'],
'Isi naskah tetap berbahasa Indonesia. Word berisi teks yang sama dan dapat diedit.':['The manuscript text stays in Indonesian. The Word file has the same text and can be edited.','稿件正文保持印尼语。Word 文件内容相同且可编辑。','原稿の本文はインドネシア語のままです。Word ファイルは同じ内容で編集できます。'],
'Perkecil':['Zoom out','缩小','縮小'],
'Perbesar':['Zoom in','放大','拡大']
});
const T_=(s,v)=>window.T?T(s,v):String(s).replace(/\{(\w+)\}/g,(m,k)=>v&&k in v?v[k]:m);
const ES=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SV=(d,n)=>`<svg viewBox="0 0 24 24" width="${n||20}" height="${n||20}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IK={x:'<path d="M6 6l12 12M18 6L6 18"/>',l:'<path d="M15 6l-6 6 6 6"/>',r:'<path d="M9 6l6 6-6 6"/>',dl:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',zo:'<circle cx="11" cy="11" r="7"/><path d="M8 11h6M20 20l-4-4"/>',zi:'<circle cx="11" cy="11" r="7"/><path d="M8 11h6M11 8v6M20 20l-4-4"/>'};
let S=null; // {urls, own, unduh, cur, zoom, obs}
const st=document.createElement('style');st.textContent=`
#hpv{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#3b4350;color:#fff;font-size:14px}
#hpv .pvh{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;padding:8px 10px calc(8px);padding-top:max(8px,env(safe-area-inset-top));background:#1f2733;box-shadow:0 2px 10px rgba(0,0,0,.3)}
#hpv .pvt{flex:1 1 140px;min-width:0;display:flex;flex-direction:column;line-height:1.25}
#hpv .pvt b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#hpv .pvt small{opacity:.75;font-size:12px}
#hpv button{font:inherit;color:inherit;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);border-radius:10px;min-height:40px;min-width:40px;padding:0 10px;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer}
#hpv button:hover{background:rgba(255,255,255,.18)}#hpv button:disabled{opacity:.4;cursor:default}
#hpv button.pvdl{background:#2f7de1;border-color:#2f7de1;font-weight:600}#hpv button.pvdl:hover{background:#1f6ccc}
#hpv .pvx{order:2}#hpv .pvt{order:1}
#hpv .pvbar{order:3;flex:1 1 100%;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
#hpv .pvnav{display:flex;align-items:center;gap:6px}#hpv .pvpg{min-width:96px;text-align:center;font-variant-numeric:tabular-nums}
#hpv .pvsp{flex:1}#hpv .pvdls{display:flex;gap:6px;flex-wrap:wrap}
#hpv .pvb{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:14px 8px 28px;overscroll-behavior:contain}
#hpv .pvpage{margin:0 auto 14px;width:min(100%,calc(var(--pvz,1)*820px));background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.35);aspect-ratio:210/297;position:relative}
#hpv .pvpage img{display:block;width:100%;height:100%}
#hpv .pvpage .pvn{position:absolute;right:6px;bottom:-18px;font-size:11px;opacity:.7;color:#fff}
#hpv .pvmsg{padding:6px 12px;font-size:12px;background:#273040;opacity:.9}
#hpv .pvmsg:empty{display:none}
@media (max-width:600px){#hpv .pvl{display:none}#hpv .pvz{display:none}#hpv .pvb{padding:10px 6px 24px}#hpv .pvpage{margin-bottom:10px}}
@media (min-width:1100px){#hpv .pvbar{order:2;flex:0 1 auto}#hpv .pvx{order:3}}
html.pv-on,html.pv-on body{overflow:hidden}`;
document.head.appendChild(st);
function pageUrl(svg){return URL.createObjectURL(new Blob([String(svg).replace('%W%',794).replace('%H%',1123)],{type:'image/svg+xml'}))}
function lbl(){const n=S.urls.length;return T_('Halaman {k} dari {n}',{k:S.cur+1,n})}
function upd(){const g=document.getElementById('hpv');if(!g)return;g.querySelector('.pvpg').textContent=lbl();g.querySelector('[data-pv="-1"]').disabled=S.cur<=0;g.querySelector('[data-pv="1"]').disabled=S.cur>=S.urls.length-1}
function ke(k){const g=document.getElementById('hpv');if(!g)return;S.cur=Math.max(0,Math.min(S.urls.length-1,k));const p=g.querySelectorAll('.pvpage')[S.cur];if(p)p.scrollIntoView({block:'start',behavior:'smooth'});upd()}
function pesan(m){const e=document.querySelector('#hpv .pvmsg');if(e)e.innerHTML=m||''}
// o: {judul, sub, svgs | urls, unduh:[{k,label,fn(say)}]}
function buka(o){tutup(true);const urls=o.urls||(o.svgs||[]).map(pageUrl);S={urls,own:!o.urls,unduh:o.unduh||[],cur:0,zoom:1,obs:null};
 const g=document.createElement('div');g.id='hpv';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-label',o.judul||T_('Pratinjau'));
 g.innerHTML=`<div class="pvh"><div class="pvt"><b>${ES(o.judul||T_('Pratinjau'))}</b><small>${ES(o.sub||'')}</small></div>
  <button type="button" class="pvx" data-pvx aria-label="${ES(T_('Tutup'))}">${SV(IK.x,20)}<span class="pvl">${ES(T_('Tutup'))}</span></button>
  <div class="pvbar"><div class="pvnav"><button type="button" data-pv="-1" aria-label="${ES(T_('Sebelumnya'))}">${SV(IK.l,20)}</button><span class="pvpg" aria-live="polite"></span><button type="button" data-pv="1" aria-label="${ES(T_('Berikutnya'))}">${SV(IK.r,20)}</button>
   <button type="button" class="pvz" data-pvz="-1" aria-label="${ES(T_('Perkecil'))}" title="${ES(T_('Perkecil'))}">${SV(IK.zo,20)}</button><button type="button" class="pvz" data-pvz="1" aria-label="${ES(T_('Perbesar'))}" title="${ES(T_('Perbesar'))}">${SV(IK.zi,20)}</button></div><span class="pvsp"></span>
   <div class="pvdls">${S.unduh.map((u,i)=>`<button type="button" class="pvdl" data-pvd="${i}">${SV(IK.dl,18)}<span>${ES(u.label)}</span></button>`).join('')}</div></div></div>
  <div class="pvmsg" role="status">${o.catatan?ES(o.catatan):''}</div>
  <div class="pvb" tabindex="0">${urls.map((u,i)=>`<div class="pvpage" data-pvi="${i}"><img src="${u}" alt="${ES(T_('Halaman {k}',{k:i+1}))}" loading="${i<2?'eager':'lazy'}" decoding="async"><span class="pvn">${i+1}</span></div>`).join('')}</div>`;
 document.body.appendChild(g);document.documentElement.classList.add('pv-on');
 try{history.pushState({hpv:1},'')}catch(_){}
 const box=g.querySelector('.pvb');
 if('IntersectionObserver' in window){S.obs=new IntersectionObserver(es=>{let best=null;es.forEach(e=>{if(e.isIntersecting&&(!best||e.intersectionRatio>best.intersectionRatio))best=e});if(best){S.cur=+best.target.dataset.pvi;upd()}},{root:box,threshold:[0.35,0.6]});box.querySelectorAll('.pvpage').forEach(p=>S.obs.observe(p))}
 upd();setTimeout(()=>{const b=g.querySelector('[data-pvx]');if(b)b.focus()},0)}
function tutup(fromPop){const g=document.getElementById('hpv');if(!g)return;if(S){if(S.obs)S.obs.disconnect();if(S.own)S.urls.forEach(u=>URL.revokeObjectURL(u))}S=null;g.remove();document.documentElement.classList.remove('pv-on');
 if(!fromPop&&history.state&&history.state.hpv)try{history.back()}catch(_){}}
window.addEventListener('popstate',()=>{if(document.getElementById('hpv'))tutup(true)});
document.addEventListener('keydown',e=>{if(!document.getElementById('hpv')||document.getElementById('pkunci'))return;if(e.key==='Escape')tutup();else if(e.key==='PageDown'||(e.key==='ArrowRight'&&!e.target.closest('input,textarea'))){e.preventDefault();ke(S.cur+1)}else if(e.key==='PageUp'||(e.key==='ArrowLeft'&&!e.target.closest('input,textarea'))){e.preventDefault();ke(S.cur-1)}});
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('#hpv [data-pvx],#hpv [data-pv],#hpv [data-pvz],#hpv [data-pvd]');if(!t||!S)return;
 if(t.dataset.pvx!=null){tutup();return}
 if(t.dataset.pv){ke(S.cur+(+t.dataset.pv));return}
 if(t.dataset.pvz){S.zoom=Math.max(0.6,Math.min(2,Math.round((S.zoom+0.2*(+t.dataset.pvz))*10)/10));document.getElementById('hpv').style.setProperty('--pvz',S.zoom);const k=S.cur;setTimeout(()=>ke(k),0);return}
 if(t.dataset.pvd!=null){const u=S.unduh[+t.dataset.pvd];if(!u)return;const bs=document.querySelectorAll('#hpv [data-pvd]');bs.forEach(b=>b.disabled=true);pesan(ES(T_('Sedang mengunduh…')));
  try{await u.fn(m=>pesan(m))}catch(er){pesan(ES((er&&er.message)||String(er)))}finally{bs.forEach(b=>b.disabled=false)}}});
window.HidroPratinjau={buka,tutup,aktif:()=>!!document.getElementById('hpv')};
})();

// ===== Pilihan DPI laporan/jurnal dan ketajaman grafik saat ekspor (dulu app-18.js) =====
document.addEventListener('change',e=>{const id=e.target.id;if(id==='rpdpi')RP.dpi=e.target.value;else if(id==='rcdpi'){RC.dpi=e.target.value;RC.dirty=true}});
// grafik ikut dirender lebih tajam sesuai DPI yang dipilih
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rp="pdf"],[data-rc]');if(!b)return;const d=+(b.dataset.rp?RP.dpi:RC.dpi)||150;window.RPSC=Math.max(1,d/150)},true);
