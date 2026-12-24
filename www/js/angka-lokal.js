// ===== Angka di kotak isian mengikuti bahasa =====
// Bahasa Indonesia: koma untuk desimal, titik untuk ribuan (1.250,5). Bahasa lain sebaliknya (1,250.5).
// Kotak type=number membaca koma menurut bahasa browser, bukan bahasa aplikasi: di browser berbahasa Inggris "0,95" menjadi 95.
// Karena itu kotak angka dijadikan kotak teks, sedangkan .value tetap berisi angka baku bertitik ("1250.5") seperti semula,
// sehingga hitungan, simpanan pekerjaan, dan ekspor tidak berubah. Kotak inputmode=numeric (tahun) tidak disentuh.
(function(){'use strict';
const lc=window.HidroI18n?HidroI18n.locale():'id-ID',D=(new Intl.NumberFormat(lc).formatToParts(1.5).find(p=>p.type==='decimal')||{value:','}).value,G=D===','?'.':',';
const PILIH='input[type=number]:not([inputmode=numeric]),input[data-koordinat]',asli=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
const ribuan=p=>new RegExp('^-?\\d{1,3}(\\'+p+'\\d{3})+$'),RG=ribuan(G),RD=ribuan(D),BAKU=/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
const pesan=()=>window.HidroI18n?HidroI18n.t('Angka tidak terbaca. Contoh penulisan: {a}',{a:D===','?'1.250,5':'1,250.5'}):'';

// teks yang diketik → angka baku bertitik, atau '' bila tidak terbaca
function baca(s,o){s=String(s).replace(/[\s\u00a0\u202f]/g,'').replace(/\u2212/g,'-').replace(/^\+/,'');if(!s)return '';o=o||{};
 const nd=s.split(D).length-1,ng=s.split(G).length-1;let v;
 if(nd&&ng){const i=s.lastIndexOf(D),j=s.lastIndexOf(G);
  if(i>j&&nd===1&&RG.test(s.slice(0,i)))v=s.slice(0,i).split(G).join('')+'.'+s.slice(i+1);
  else if(j>i&&ng===1&&RD.test(s.slice(0,j)))v=s.slice(0,j).split(D).join('')+'.'+s.slice(j+1); // salinan dari format bahasa lain
  else return ''}
 else if(nd>1)v=RD.test(s)?s.split(D).join(''):'';
 else if(ng>1)v=RG.test(s)?s.split(G).join(''):'';
 else if(ng===1){const des=s.replace(G,'.'),rb=s.replace(G,'');
  // satu titik diikuti tepat 3 angka = ribuan, kecuali 0.xxx, koordinat, atau bila melewati batas atas kotak itu
  v=!o.koordinat&&/^-?[1-9]/.test(s)&&RG.test(s)&&!(o.max!==undefined&&+rb>o.max&&+des<=o.max)?rb:des}
 else v=s.replace(D,'.');
 if(!BAKU.test(v)||!isFinite(+v))return '';return v.replace(/\.(?=$|e)/i,'')}

// angka baku → teks di layar; jumlah angka di belakang koma tidak diubah
function tulis(v,o,kelompok){v=String(v);const m=v.match(/^(-?)(\d+)(\.\d+)?$/),polos=v.replace('.',D);
 if(!m||!kelompok||o.koordinat||m[2].length<4||m[2][0]==='0')return polos;
 const t=m[1]+m[2].replace(/\B(?=(\d{3})+$)/g,G)+(m[3]||'').replace('.',D);return baca(t,o)===v?t:polos}

const sifat=e=>{const x=e.getAttribute('max');return{koordinat:e.hasAttribute('data-koordinat'),max:x===null||x===''?undefined:+x}};
const teks=e=>asli.get.call(e),pasang=(e,t)=>{if(teks(e)!==t)asli.set.call(e,t)};
function tandai(e){const salah=teks(e).trim()!==''&&baca(teks(e),sifat(e))==='';if(salah===e.classList.contains('angka-salah'))return;
 e.classList.toggle('angka-salah',salah);if(salah){e.setAttribute('aria-invalid','true');e.title=pesan()}else{e.removeAttribute('aria-invalid');e.removeAttribute('title')}}
function rapikan(e){const o=sifat(e),v=baca(teks(e),o);if(v!=='')pasang(e,tulis(v,o,document.activeElement!==e));tandai(e)}
function petunjuk(e){const p=e.getAttribute('placeholder');if(D===','&&p&&/\d\.\d/.test(p)&&!/\d,\d/.test(p))e.setAttribute('placeholder',p.replace(/(\d)\.(\d)/g,'$1,$2'))}

function ubah(e){if(e.__angka)return;e.__angka=true;const v=e.value;
 // papan ketik "decimal" di sebagian HP tidak punya tanda minus
 if(e.type==='number'){e.type='text';if(!e.hasAttribute('inputmode'))e.setAttribute('inputmode',e.hasAttribute('data-koordinat')||+e.getAttribute('min')<0?'text':'decimal')}
 e.autocomplete='off';e.classList.add('angka');
 Object.defineProperty(e,'value',{configurable:true,enumerable:true,get(){return baca(teks(e),sifat(e))},
  set(n){n=n===null||n===undefined?'':String(n).trim();if(!BAKU.test(n))n='';if(n!==''&&n===baca(teks(e),sifat(e)))return;asli.set.call(e,n===''?'':tulis(n,sifat(e),document.activeElement!==e));tandai(e)}});
 // ketikan apa adanya, dipakai jaga-isian.js saat memindahkan ketikan yang belum selesai
 Object.defineProperty(e,'teksAngka',{configurable:true,get:()=>teks(e),set:t=>asli.set.call(e,t)});
 asli.set.call(e,v===''?'':tulis(v,sifat(e),document.activeElement!==e));petunjuk(e)}
const angka=t=>t&&t.__angka===true;
function telusur(n){if(n.nodeType!==1)return;if(n.matches(PILIH))ubah(n);else if(n.firstElementChild)n.querySelectorAll(PILIH).forEach(ubah)}
new MutationObserver(M=>{for(const m of M){if(m.type==='attributes'){if(angka(m.target))petunjuk(m.target)}else m.addedNodes.forEach(telusur)}}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['placeholder']});

// saat diisi, titik ribuan dilepas supaya menambah angka tidak mengubah arti titik; dipasang lagi sesudah selesai
document.addEventListener('focusin',e=>{if(angka(e.target))rapikan(e.target)},true);
document.addEventListener('blur',e=>{if(angka(e.target)){const t=e.target,v=baca(teks(t),sifat(t));if(v!=='')pasang(t,tulis(v,sifat(t),true));tandai(t)}},true);
document.addEventListener('input',e=>{if(angka(e.target)&&e.target.classList.contains('angka-salah'))tandai(e.target)},true);
document.addEventListener('beforeinput',e=>{if(angka(e.target)&&e.inputType==='insertText'&&e.data&&/[^\d.,+\-\u2212eE\s]/.test(e.data))e.preventDefault()},true);
// panah atas/bawah menambah satu langkah, seperti kotak angka bawaan
document.addEventListener('keydown',e=>{const t=e.target;if(!angka(t)||t.readOnly||e.ctrlKey||e.altKey||e.metaKey||e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();
 const a=n=>{const x=t.getAttribute(n);return x===null||x===''||!isFinite(+x)?NaN:+x},st=a('step')||1,v=t.value,des=Math.max((String(st).split('.')[1]||'').length,(v.split('.')[1]||'').length);
 let n=+v+(e.key==='ArrowUp'?st:-st);if(n<a('min'))n=a('min');if(n>a('max'))n=a('max');n=String(+n.toFixed(Math.min(des,12)));if(n===v)return;
 t.value=n;t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))});
window.HidroAngka={baca,tulis};
})();
