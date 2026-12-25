// ===== Tombol Asisten AI bundar melayang (Des 2026, permintaan pengguna: "popup logo AI bundar di atas lainnya,
// bisa digeser sesuai layar HP dan website, jadi tidak mencari-cari tombol asisten") =====
// - Ketuk: membuka Asisten AI. Di langkah 1–5 ikut membawa ringkasan langkah itu.
// - Geser: tombol dipindah, lalu menempel ke tepi kiri/kanan terdekat. Posisi disimpan (hidro-aifab-pos) sebagai
//   sisi + persen tinggi, jadi tetap di dalam layar saat HP diputar atau jendela diubah ukurannya.
// - Menghindar dari kop atas, menu bawah, tombol Lanjut di akhir tab (#fakhir), tombol + beranda, menu kiri layar lebar,
//   serta tombol layar penuh dan tombol perbesar di peta banjir (kartu 10.4 dan 10.5), termasuk saat halaman digulir.
//   Disembunyikan saat mengetik (papan ketik terbuka), di layar masuk/kunci, dan bila dimatikan di Setelan (hidro-aifab=0).
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
const K_ON='hidro-aifab',K_POS='hidro-aifab-pos',GESER=8,JARAK=8;
const IK='<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>';
const LANGKAH=['0','4','6','1','2'];// section langkah 1–5 (sama dengan pemandu.js)
const ls={get:k=>{try{return localStorage.getItem(k)}catch(_){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(_){}}};
const nyala=()=>ls.get(K_ON)!=='0';
function bacaPos(){try{const p=JSON.parse(ls.get(K_POS));if(p&&(p.s==='l'||p.s==='r')&&isFinite(p.y))return {s:p.s,y:Math.min(1,Math.max(0,+p.y))}}catch(_){}return {s:'r',y:.95}}
let pos=bacaPos(),el=null,seret=null,barusan=0,fokus=false;
const html=document.documentElement;
const tampak=e=>{if(!e)return null;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.05)return null;const r=e.getBoundingClientRect();return r.width>0&&r.height>0?r:null};
const uk=()=>el?el.offsetWidth||56:56;

// ruang aman: [kiri, atas, kanan, bawah] dalam px layar
function ruang(){const W=innerWidth,H=innerHeight,sb=parseFloat(getComputedStyle(html).paddingTop)||0;// sb = tinggi lajur jam HP
 let ki=JARAK,at=sb+JARAK,ka=W-JARAK,bw=H-JARAK;
 for(const s of ['#pjbar.tb','#home .hhead']){const r=tampak(document.querySelector(s));if(r&&r.top<=sb+2&&r.bottom<H/3)at=Math.max(at,r.bottom+JARAK)}
 const nv=tampak(document.getElementById('nv'));if(nv&&nv.left<W/4&&nv.width<W/3&&nv.height>H/3)ki=Math.max(ki,nv.right+JARAK);// menu kiri layar lebar
 const bn=tampak(document.getElementById('bnav'));if(bn&&bn.bottom>=H*.85)bw=Math.min(bw,bn.top-JARAK);
 return [ki,at,ka,bw]}
// tombol lain yang tidak boleh tertutup: bila bertumpuk, tombol AI pindah ke atas atau bawahnya
const rintangan=()=>[...document.querySelectorAll('#fakhir .fnx,#home .fab,#upd>*,#hptoast.on,.gnput .lpb,.gnpeta .gnzum')].map(tampak).filter(Boolean);
function hitung(){const S=uk(),[ki,at,ka,bw]=ruang();
 const x=pos.s==='l'?ki:ka-S,maksY=Math.max(at,bw-S);let y=at+(maksY-at)*pos.y;
 // letak bebas terdekat: di atas atau di bawah tombol yang tertutup, tetap di ruang aman; bila tidak ada, tetap di letak semula
 const Q=rintangan().filter(r=>x<r.right+JARAK&&x+S>r.left-JARAK).map(r=>[r.top-JARAK-S,r.bottom+JARAK]),bebas=v=>v>=at&&v<=maksY&&!Q.some(q=>v>q[0]&&v<q[1]);
 if(!bebas(y)){const c=Q.flat().filter(bebas).sort((a,b)=>Math.abs(a-y)-Math.abs(b-y));if(c.length)y=c[0]}
 return {x,y:Math.max(at,Math.min(y,maksY))}}
function boleh(){return !!window.HidroAsisten&&nyala()&&!html.classList.contains('locked')&&!fokus&&!document.getElementById('kenal')}
let raf=0;function letak(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!el)return;const b=boleh();el.hidden=!b;if(!b||seret&&seret.gerak)return;const {x,y}=hitung();el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`})}

// ---------- buka asisten ----------
function buka(){const H=window.HidroAsisten;if(!H)return;
 const b=!html.classList.contains('home')&&document.querySelector('#nv button.on'),p=b&&b.dataset.i;
 if(p&&LANGKAH.includes(p)&&H.pemandu&&window.HidroPemandu&&typeof R!=='undefined'&&R){try{return H.pemandu(HidroPemandu.ringkasan(p),null)}catch(e){console.warn('ai-melayang',e)}}
 H.buka()}

// ---------- ketuk vs geser ----------
function mulai(e){if(e.button>0)return;const r=el.getBoundingClientRect();seret={id:e.pointerId,x0:e.clientX,y0:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,gerak:false};try{el.setPointerCapture(e.pointerId)}catch(_){}}
function gerak(e){if(!seret||e.pointerId!==seret.id)return;
 if(!seret.gerak){if(Math.hypot(e.clientX-seret.x0,e.clientY-seret.y0)<GESER)return;seret.gerak=true;el.classList.add('seret')}
 e.preventDefault();const S=uk(),[ki,at,ka,bw]=ruang();
 const x=Math.max(ki,Math.min(e.clientX-seret.dx,ka-S)),y=Math.max(at,Math.min(e.clientY-seret.dy,bw-S));
 el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`}
function lepas(e){if(!seret||e.pointerId!==seret.id)return;const s=seret;seret=null;el.classList.remove('seret');
 if(!s.gerak)return;barusan=Date.now();
 const r=el.getBoundingClientRect(),S=uk(),[ki,at,ka,bw]=ruang(),maksY=Math.max(at,bw-S);
 pos={s:r.left+S/2<(ki+ka)/2?'l':'r',y:maksY>at?Math.min(1,Math.max(0,(r.top-at)/(maksY-at))):0};
 ls.set(K_POS,JSON.stringify({s:pos.s,y:+pos.y.toFixed(4)}));letak()}

function buat(){if(el||!document.body)return;
 el=document.createElement('button');el.type='button';el.id='aifab';el.hidden=true;
 el.innerHTML=`<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IK}</svg>`;
 label();document.body.appendChild(el);
 el.addEventListener('pointerdown',mulai);el.addEventListener('pointermove',gerak);
 el.addEventListener('pointerup',lepas);el.addEventListener('pointercancel',lepas);el.addEventListener('lostpointercapture',lepas);
 el.addEventListener('contextmenu',e=>e.preventDefault());
 el.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(Date.now()-barusan<400)return;buka()});
 // papan ketik: tombol panah memindah tombol (aksesibilitas tanpa layar sentuh)
 el.addEventListener('keydown',e=>{const k=e.key;if(!/^Arrow(Left|Right|Up|Down)$/.test(k))return;e.preventDefault();
  if(k==='ArrowLeft')pos.s='l';else if(k==='ArrowRight')pos.s='r';else pos.y=Math.min(1,Math.max(0,pos.y+(k==='ArrowUp'?-.1:.1)));
  ls.set(K_POS,JSON.stringify(pos));letak()});
 letak()}
function label(){if(!el)return;const t=T('Asisten AI')+' · '+T('Ketuk untuk bertanya, geser untuk memindahkan');el.setAttribute('aria-label',t);el.title=t}

// ---------- kapan dihitung ulang ----------
const isian=t=>t&&t!==el&&(t.isContentEditable||/^(TEXTAREA|SELECT)$/.test(t.tagName)||t.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|reset|range|color|file|image)$/i.test(t.type));
document.addEventListener('focusin',e=>{if(isian(e.target)&&matchMedia('(pointer:coarse)').matches){fokus=true;letak()}});
document.addEventListener('focusout',()=>{if(!fokus)return;setTimeout(()=>{if(!isian(document.activeElement)){fokus=false;letak()}},120)});
addEventListener('resize',letak);addEventListener('orientationchange',()=>setTimeout(letak,300));addEventListener('scroll',letak,{passive:true});
if(window.visualViewport)visualViewport.addEventListener('resize',letak);
const amati=new MutationObserver(()=>{letak();setTimeout(letak,260)}),diamati=new Set();
// toast dan banner pembaruan muncul/hilang: amati kelasnya (bukan seluruh halaman, agar hemat)
function pasangAmat(){for(const id of ['hptoast','upd']){const n=document.getElementById(id);if(n&&!diamati.has(n)){diamati.add(n);amati.observe(n,{attributes:true,attributeFilter:['class','hidden']});n.addEventListener('transitionend',letak)}}}
const mulaiAmati=()=>{buat();pasangAmat();
 amati.observe(html,{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{pasangAmat();letak()}).observe(document.body,{childList:true});
 if(window.ResizeObserver)new ResizeObserver(letak).observe(document.body)};// kartu dibuka atau peta muncul tanpa digulir
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mulaiAmati);else mulaiAmati();

window.HidroAIFab={
 nyala,set(v){ls.set(K_ON,v?'1':'0');letak()},
 reset(){pos={s:'r',y:.95};ls.set(K_POS,JSON.stringify(pos));letak()},
 letak,buka};
})();
