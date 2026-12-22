// ===== Indikator per tab di baris kepala (Des 2026, permintaan pengguna) =====
// Di sebelah "17 sub-DAS · 1998–2024 · mm/hari" ditambahkan kapsul bergaya sama yang berisi data penting atau
// parameter terpilih dari tab yang sedang dibuka. Diperbarui saat pindah tab dan setelah hitung ulang.
(function(){
'use strict';
const T=(k,v)=>window.T?window.T(k,v):k.replace(/\{(\w+)\}/g,(_,n)=>v&&v[n]!=null?v[n]:'');
const fm=(v,d=1)=>isFinite(v)?(typeof f==='function'?f(v,d):(+v).toFixed(d)):'-';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IC={
 pin:'<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
 up:'<path d="M4 18l5.5-6 4 3.5L20 7"/><path d="M15 7h5v5"/>',
 sum:'<path d="M17 5H7l5.5 7L7 19h10"/>',
 area:'<path d="M5 8.5 11 4l8 3.5-1.5 9L10 20l-6-5.5Z"/>',
 len:'<path d="M3 17c4-1 4-9 8-9s4 8 10 6"/>',
 slope:'<path d="M3 19h18L3 7z"/>',
 cn:'<path d="M12 21c-4-2-7-6-7-11 3 0 5.5 1 7 3 1.5-2 4-3 7-3 0 5-3 9-7 11Z"/><path d="M12 13v8"/>',
 dist:'<path d="M3 19c3 0 4-12 9-12s6 12 9 12"/>',
 T:'<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
 rain:'<path d="M7 14a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 5.5a3.5 3.5 0 0 1 .5 7"/><path d="M9 16.5l-.8 2M13 16l-.8 2.5M16.5 16.5l-.8 2"/>',
 max:'<path d="M5 20V10M12 20V4M19 20v-7"/>',
 q:'<path d="M3 17c3-6 5-10 7-10s3 9 5 9 3-4 6-6"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 bias:'<path d="M4 7h10M4 12h16M4 17h7"/><circle cx="17" cy="7" r="2"/><circle cx="14" cy="17" r="2"/>',
 doc:'<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 6 20V4a.5.5 0 0 1 .5-.5Z"/><path d="M14 3.5V8h4"/>'
};
const chip=(ic,t,tip)=>`<span class="sbc sbx"${tip?` title="${esc(tip)}"`:''}><i><svg class="sbi" viewBox="0 0 24 24" aria-hidden="true">${IC[ic]||IC.check}</svg></i>${t}</span>`;
const L=()=>typeof LAST!=='undefined'&&LAST?LAST:null;
const opt=id=>{const e=document.getElementById(id),o=e&&e.selectedOptions&&e.selectedOptions[0];return o?o.textContent.trim():''};
function rt(){try{const m=document.getElementById('iM').value,i=+document.getElementById('iT').value;return {v:pq(m,i),T:R.T[i]}}catch(_){return {v:NaN,T:NaN}}}
function pmp(){try{const p=pmpFull(R.am);return p?p.pmp:NaN}catch(_){return NaN}}
function qPakai(){const x=L();if(!x)return null;const k=typeof KV!=='undefined'&&KV&&KV.cn!=null&&KV.hss?KV.hss:HidroHss.utama();
 const m={S:['SCS',x.mS],N:['Snyder',x.mN],I:['ITB',x.mI],K:['Nakayasu',x.mK]}[k]||['SCS',x.mS];return {n:m[0],v:m[1],kal:k!==null&&typeof KV!=='undefined'&&KV&&KV.cn!=null}}
const qChip=()=>{const q=qPakai(),x=L();return q&&isFinite(q.v)?chip('q',`Qp ${q.n} ${fm(q.v,q.v<100?1:0)} m³/s`,T('Debit puncak HSS yang dipakai')+', '+(x&&x.isPMF?'PMF':T('T = {n} tahun',{n:fm(x.Tk,0)}))):''};
const kVal=(sec,re)=>{const d=[...document.querySelectorAll(`#${sec} .k > div`)].find(e=>re.test((e.querySelector('span')||{}).textContent||''));return d?(d.querySelector('b')||{}).textContent||'':''};
function amax(){try{let m=-Infinity,y=0;R.am.forEach((v,i)=>{if(v>m){m=v;y=R.years[i]}});return {m,y}}catch(_){return {m:NaN,y:0}}}
function andalan(){try{if(typeof daMock!=='function'||typeof DA==='undefined')return null;const Q=daMock().map(r=>r.Q).filter(isFinite).sort((a,b)=>b-a);if(!Q.length)return null;
 const q=+DA.q||80,i=Math.min(Q.length-1,Math.max(0,Math.ceil(q/100*Q.length)-1));return {q,v:Q[i],rata:Q.reduce((a,b)=>a+b,0)/Q.length}}catch(_){return null}}
// isi tiap tab (kunci = data-i tombol menu)
const TAB={
 0:()=>{const n=R&&R.pts?Object.keys(R.pts).length:0,a=amax();return chip('pin',T('{n} titik GPM',{n}))+(R&&R.nd?chip('sum',T('{n} hari data',{n:fm(R.nd,0)})):'')+(isFinite(a.m)?chip('max',`Xmax ${fm(a.m)} mm (${a.y})`,T(T('Hujan harian maksimum tahunan terbesar'))):'')},
 4:()=>{const pb=kVal('p4',/PBIAS/),st=kVal('p4',/status validitas|validity|有效|妥当/i),k=kVal('p4',/koefisien|coefficient|系数|係数/i);
  return (typeof BC!=='undefined'?chip('bias',BC.use?T('GPM terkoreksi'):T('GPM tanpa koreksi')):'')+(pb?chip('bias',`PBIAS ${esc(pb)}`,T('PBIAS GPM sebelum koreksi')):'')+(st?chip('check',esc(st.charAt(0)+st.slice(1).toLowerCase())):'')+(k?chip('sum',T('Koefisien {k}',{k:esc(k)})):'')},
 6:()=>{const x=L();if(!x)return '';return chip('area',`A ${fm(x.A,1)} km²`,T('Luas DAS'))+chip('len',`L ${fm(x.L,2)} km`,T('Panjang sungai utama'))+chip('slope',`S ${fm(x.S,4)}`,T('Kemiringan sungai (m/m)'))+chip('cn',`CN ${fm(x.CN,1)}`,'Curve Number')},
 1:()=>{const r=rt(),p=pmp(),d=opt('iM');return (d?chip('dist',esc(d),T('Distribusi terpilih')):'')+(isFinite(r.v)?chip('rain',`R${fm(r.T,r.T%1?2:0)} ${fm(r.v)} mm`,T('Hujan rencana kala ulang terpilih')):'')+(isFinite(p)?chip('max',`PMP ${fm(p)} mm`,'PMP Hershfield'):'')},
 2:()=>{const x=L();if(!x)return '';return qChip()+chip('T',x.isPMF?'PMF':T('T {n} th',{n:fm(x.Tk,x.Tk%1?2:0)}),T('Kala ulang'))+chip('rain',T('Hujan {n} mm',{n:fm(x.P24)}),T('Hujan rencana dipakai'))+chip('T',T('tc {n} jam',{n:fm(x.tc,2)}),T('Waktu konsentrasi'))+chip('sum',T('Durasi {n} jam',{n:fm(x.Td,0)}),T('Durasi hujan rencana'))},
 11:()=>{const x=L();if(!x)return '';const v=[x.mS,x.mN,x.mI,x.mK].filter(isFinite),p=pmp();return (v.length?chip('q',`Qp 4 HSS ${fm(Math.min(...v),0)}–${fm(Math.max(...v),0)} m³/s`,T('Rentang debit puncak SCS, Snyder, ITB, Nakayasu')):'')+(isFinite(p)?chip('max',`PMP ${fm(p)} mm`):'')+chip('cn',`CN ${fm(x.CN,1)}`)},
 8:()=>{const q=qPakai();return qChip()+chip('check',q&&q.kal?T('HSS terkalibrasi'):T('Belum dikalibrasi'),T('Kalibrasi HSS dengan debit/TMA teramati (langkah 7)'))},
 9:()=>{const x=L();return x?chip('q',T('Debit masuk {n} m³/s',{n:fm(qPakai().v,0)}),T('Debit puncak masuk waduk (HSS dipakai)'))+chip('T',x.isPMF?'PMF':T('T {n} th',{n:fm(x.Tk,0)})):''},
 10:()=>{const a=andalan();return a?chip('q',`Q${a.q} ${fm(a.v,2)} m³/s`,T('Debit andalan F.J. Mock (bulanan)'))+chip('sum',T('Rata-rata {n} m³/s',{n:fm(a.rata,2)}),T('Debit bulanan rata-rata F.J. Mock')):''},
 7:()=>{const x=L();return x?chip('area',`A ${fm(x.A,1)} km²`):''},
 3:()=>{const r=rt();return qChip()+(isFinite(r.v)?chip('rain',`R${fm(r.T,0)} ${fm(r.v)} mm`):'')},
 5:()=>{const u=kVal('p5',/uji lolos|pass|通过|合格/i);return u?chip('check',T('{n} uji acuan lolos',{n:esc(u)})):chip('doc',T('Panduan dan rujukan'))}
};
function tabAktif(){const b=document.querySelector('#nv button.on');return b?b.dataset.i:'0'}
let t=0;
function render(){const e=document.getElementById('sub');if(!e||typeof R==='undefined'||!R)return;let g=e.querySelector('.sbxg');
 let h='';try{const fn=TAB[tabAktif()];h=fn?fn():''}catch(_){h=''}
 if(!g){g=document.createElement('span');g.className='sbxg';g.setAttribute('aria-live','polite');g.tabIndex=0;g.setAttribute('role','group');g.setAttribute('aria-label',T('Indikator langkah ini'));e.appendChild(g)}
 if(g.innerHTML!==h)g.innerHTML=h;}
const nanti=(ms=250)=>{clearTimeout(t);t=setTimeout(render,ms)};
window.HidroIndikator={render,TAB};
// subInfo menulis ulang #sub: pasang kembali indikator sesudahnya
const tunggu=setInterval(()=>{if(typeof window.subInfo==='function'&&!window.subInfo.__ind){const o=window.subInfo;window.subInfo=function(){const r=o.apply(this,arguments);nanti(0);return r};window.subInfo.__ind=1;nanti(0)}
 if(window.subInfo&&window.subInfo.__ind)clearInterval(tunggu)},300);
setTimeout(()=>clearInterval(tunggu),30000);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#nv button,#bnav button,[data-i],.fnx,#nextbar'))nanti(400)},true);
document.addEventListener('change',()=>nanti(700),true);
document.addEventListener('input',()=>nanti(900),true);
const ob=()=>{const m=document.querySelector('main');if(m)new MutationObserver(ms=>{if(ms.some(x=>x.target.id&&/^p\d+$/.test(x.target.id)))nanti(500)}).observe(m,{childList:true,subtree:true})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ob);else ob();
})();
