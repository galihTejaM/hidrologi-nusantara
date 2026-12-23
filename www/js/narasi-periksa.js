// ===== Narasi AI laporan: pemeriksa tulisan (tanpa DOM, tanpa jaringan) =====
// AI hanya menulis kalimat. Hasil hitungan ditulis AI sebagai penanda {kunci}, lalu diisi aplikasi dengan angka hitungan sendiri.
// Tiap kalimat diperiksa di sini: angka, rujukan, atau nama tempat yang tidak ada di hasil/daftar pustaka membuat kalimat itu ditolak.
// Fakta: [{k:'hujan_100', l:'hujan harian rencana kala ulang 100 tahun', v:'201,3', u:'mm'}]; pustaka: {chow:'Chow dkk., 1988'}.
(function(akar){
'use strict';
const BAB=[['pendahuluan','Pendahuluan'],['koreksi','Koreksi bias data GPM'],['wilayah','DAS dan hujan wilayah'],['hujan','Hujan rencana'],['banjir','Hidrograf banjir'],
 ['kalibrasi','Kalibrasi'],['andalan','Debit andalan'],['kesimpulan','Kesimpulan'],['abstrak','Abstrak'],['abstract','Abstract (bahasa Inggris)']]; // abstrak ditulis terakhir: merangkum bab lain
const re=s=>String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const rapi=s=>String(s).replace(/\s+/g,' ').trim();

// ---------- sitasi: bagian penulis dan tahun dari teks daftar pustaka bergaya APA ----------
function sitasi(ref){const m=String(ref||'').match(/^([\s\S]*?)\s*\((\d{4}[a-z]?)\)/);if(!m)return '';
 const p=m[1].replace(/\*/g,'').trim(),t=m[2];
 if(!/,\s*[A-Z]\./.test(p))return p.replace(/\.$/,'')+', '+t; // lembaga
 const nama=p.split(/,\s*(?:&\s*)?(?=[^,]+,\s*[A-Z]\.)|\s*&\s*/).map(x=>x.split(',')[0].trim()).filter(x=>x&&!/^[A-Z]\.$/.test(x));
 return (nama.length>2||/dkk/.test(p)?nama[0]+' dkk.':nama.join(' dan '))+', '+t}

// ---------- angka ----------
// 1.031,2 (Indonesia) dan 201.3 (Inggris) → nilai baku; dibandingkan persis, tanpa pembulatan
function baku(s){s=String(s).replace(/[.,]+$/,'');if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(',','.');const v=Number(s);return isFinite(v)?String(v):s}
const ANGKA=/\d[\d.,]*/g;
// tukar titik dan koma angka: 1.567,8 ⇄ 1,567.8 (abstract berbahasa Inggris)
const tukar=s=>String(s).replace(/\d(?:[\d.,]*\d)?/g,x=>x.replace(/[.,]/g,c=>c==='.'?',':'.'));
const namaEn=d=>String(d||'').replace(/^DAS\s+/i,'');
const angka=s=>(String(s).match(ANGKA)||[]).map(baku);
const KATA=/\b(?:belas|puluh|ratus|ribu|juta|miliar)(?:an)?\b|\bse(?:puluh|belas|ratus|ribu|juta|paruh|tengah|pertiga|perempat)\b|\b(?:dua|tiga|empat|lima|enam|tujuh|delapan|sembilan) kali\b|\bkali lipat\b|\bdua pertiga\b|\bpersen\b/i;
const KATA_EN=/\b(?:hundreds?|thousands?|millions?|billions?|dozens?|twice|thrice|half|halves|doubled?|tripled?|percent|two-thirds|one-third|(?:two|three|four|five|six|seven|eight|nine|ten) times)\b/i;
const TEMPAT_EN=/\b(?!The\b|This\b|Main\b)[A-Z][a-z]+ (?:Regency|District|Province|City|Village|Island|Islands|River|Reservoir|Dam|Mountain)\b/;
const TEMPAT=/\b(?:Kabupaten|Kecamatan|Provinsi|Kota|Desa|Pulau|Kepulauan|Sungai|Waduk|Bendungan|Gunung)\s+[A-Z][a-z]+/;
const daftarAngka=(fakta)=>{const s=new Set();fakta.forEach(x=>angka((x.l||'')+' '+(x.v||'')).forEach(n=>s.add(n)));return s};

function pecah(p){return rapi(p).split(/(?<=[.!?]["”)\]]?)\s+(?=[A-ZÀ-Þ{“"\[])(?<!\b(?:dkk|dll|dsb|No|hlm|vs)\.\s*)/).filter(Boolean)}

// alasan sebuah kalimat tidak boleh dipakai apa adanya; [] = aman
// o = {fakta, pustaka, das}; kalimat boleh memuat sitasi "(Chow dkk., 1988)" dari daftar pustaka aplikasi
function periksa(kal,o){const A=[],boleh=o._a||(o._a=daftarAngka(o.fakta));let s=String(kal);
 if(o.das)s=s.replace(new RegExp(re(o.das),'g'),' ');
 if(o.en){if(namaEn(o.das))s=s.replace(new RegExp(re(namaEn(o.das)),'g'),' ');s=tukar(s)}
 Object.values(o.pustaka||{}).forEach(c=>{if(c)s=s.split(c).join(' ')});
 s=s.replace(/\bSNI \d+:\d{4}\b/g,m=>Object.values(o.pustakaPenuh||{}).some(r=>r.includes(m))?' ':m);
 const lain=s.match(/\(?[A-Z][\p{L}-]+(?: (?:dkk\.|dan [A-Z][\p{L}-]+|et al\.))?,? \(?(?:19|20)\d{2}[a-z]?\)/u);
 if(lain){A.push(['rujukan',lain[0]]);s=s.replace(lain[0],' ')}
 if(/https?:|www\.|\bdoi\b/i.test(s))A.push(['rujukan','tautan']);
 [...new Set((s.match(ANGKA)||[]).filter(n=>!boleh.has(baku(n))).map(n=>n.replace(/[.,]+$/,'')))].forEach(n=>A.push(['angka',n]));
 const k=s.match(o.en?KATA_EN:KATA);if(k)A.push(['angka',k[0]]);
 const t=s.match(o.en?TEMPAT_EN:TEMPAT);if(t)A.push(['tempat',t[0]]);
 const b=s.match(/\{[^}]*\}|\[\[[^\]]*\]*|\]\]/);if(b)A.push(['penanda',b[0]]);
 return A}

// ---------- isi penanda ----------
// "[[a], [b]]" atau "[[a, b]]" ditulis sebagian model: disamakan menjadi [[a]][[b]]
const rujukRapi=t=>String(t).replace(/\[\[[^\[\]]+(?:\]\s*[,;]?\s*\[[^\[\]]+)+\]\]/g,m=>m.slice(2,-2).split(/\]\s*[,;]?\s*\[/).map(x=>`[[${x.trim()}]]`).join(''));
// penanda jumlah tanpa satuan (fakta.b): bendanya ditambahkan bila model lupa menulisnya ("tersedia 2" menjadi "tersedia 2 stasiun")
const BENDA={titik:['titik',/^\s*(?:titik|grid|sel|lokasi)/i],stasiun:['stasiun',/^\s*(?:stasiun|pos|lokasi)/i],subdas:['sub-DAS',/^\s*(?:sub|bagian)/i]},
 BENDA_EN={titik:['grid points',/^\s*(?:[\w-]+ ){0,3}(?:points?|cells?|grids?|locations?)\b/i],stasiun:['stations',/^\s*(?:[\w-]+ ){0,3}(?:stations?|gauges?|gages?|locations?)\b/i],subdas:['sub-watersheds',/^\s*(?:[\w-]+ ){0,2}sub/i]};
// {hujan_100} → "201,3 mm"; satuan yang ditulis lagi oleh AI sesudah penanda dibuang
function isi(kal,o){const P=Object.fromEntries(o.fakta.filter(x=>x.k).map(x=>[x.k.toLowerCase(),x]));
 let s=kal.replace(/\{\s*([^{}]+?)\s*\}(?:\s*(mm|km²|km2|km|m³\/s|m3\/s|m³\/dt|m3\/dt|m\/m|jam|tahun|hours?|years?|%)(?![\p{L}\d²³/]))?/gu,(m,k,u,di,utuh)=>{k=k.toLowerCase();if(k==='das'&&o.en)return (namaEn(o.das)?namaEn(o.das)+' watershed':'study watershed')+(u?' '+u:'');if(k==='das')return (o.das||'DAS ini')+(u?' '+u:'');const x=P[k];if(!x)return '{'+k+'}';
  const bd=x.b&&(o.en?BENDA_EN:BENDA)[x.b];if(bd)return x.v+(u?' '+u:bd[1].test(utuh.slice(di+m.length))?'':' '+bd[0]);
  if(o.en){const w={jam:'hours',tahun:'years'}[x.u]||x.u;return tukar(x.v)+(w?(w==='%'?'%':' '+w):u?' '+u:'')}
  return x.v+(x.u?(x.u==='%'?'%':' '+x.u):u?' '+u:'')});
 s=s.replace(/\bDAS (?=DAS\b)/g,'').replace(/±\s*(?=±)/g,'').replace(/\b(watershed)(?: watershed\b)+/gi,'$1');
 // [[chow]] atau [[chow]][[wmo]] → (Chow dkk., 1988; WMO, 2009); kunci yang tidak dikenal dibiarkan agar ditolak periksa()
 return rapi(s.replace(/(?:\[\[[^\]]+\]\]\s*)+/g,m=>{const k=m.match(/\[\[([^\]]+)\]\]/g).flatMap(x=>x.slice(2,-2).split(/[,;]/)).map(x=>x.trim().toLowerCase());const j=k.find(x=>!(o.pustaka||{})[x]);
  return (j!=null?'[['+j+']]':'('+[...new Set(k)].map(x=>o.pustaka[x]).join('; ')+')')+' '}).replace(/\s+([.,;:])/g,'$1'))}

// ---------- jawaban AI → bab ----------
const bersih=t=>String(t).replace(/```\w*/g,'').replace(/\*\*|__|`/g,'').replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm,'').replace(/^\s*---+\s*$/gm,'');
// judul bab bisa datang sebagai "### hujan", "**Hujan rencana**", atau "Hujan rencana:" sebaris sendiri
const JUDULB=Object.fromEntries(BAB.flatMap(([k,j])=>[[k,k],[j.toLowerCase(),k]]));
function bagi(teks,kunci){const o={};let k=null;String(teks||'').replace(/\r/g,'').split('\n').forEach(b=>{let m=b.match(/^\s*#{1,6}\s*(.+?)\s*#*\s*$/);
  if(!m&&b.length<60){const j=b.replace(/[*_:]/g,'').replace(/^\s*\d+[.)]\s*/,'').trim().toLowerCase();if(kunci.includes(JUDULB[j]))m=[b,JUDULB[j]]}
  if(m){const j=m[1].toLowerCase().replace(/[*:_]/g,'').trim();k=kunci.find(x=>j===x||j.split(/\W+/).includes(x))||null;if(k&&o[k]==null)o[k]='';return}
  if(k)o[k]+=b+'\n'});
 return o}
// kalimat berisi hujan rencana, PMP, debit, atau durasi hasil hitungan sendiri tidak diberi rujukan: pustaka mendukung metode, bukan angka DAS ini
const tanpaRujukHasil=k=>/\{\s*(?:hujan_|pmp|pmf_|q\d|tp_|andalan|durasi)/i.test(k)?k.replace(/\s*\[\[[^\]]*\]\]/g,''):k;
// "kalimat. [[chow]]" → "kalimat [[chow]]." supaya rujukan tidak menempel pada kalimat berikutnya
const rujukDalam=p=>p.replace(/([.!?])\s*(\[\[[^\]]+\]\](?:\s*\[\[[^\]]+\]\])*)(?=\s|$)/g,' $2$1');
// penanda yang sama dua kali dalam satu kalimat: model memakai penanda sebagai nama besaran ("nilai 546,0 mm sebesar 546,0 mm")
const penandaGanda=k=>{const a=(k.match(/\{[^{}]+\}/g)||[]).map(x=>x.slice(1,-1).trim().toLowerCase()).filter(x=>x!=='das');return a.find((x,i)=>a.indexOf(x)!==i)};
// hasil: {bab:{kunci:'paragraf\n\nparagraf'}, tolak:[{bab,kal,sebab}]}
function susun(teks,kunci,o){const B=bagi(teks,kunci),bab={},tolak=[];
 kunci.forEach(k=>{if(B[k]==null)return;const ab=/^abstra/.test(k);if(ab){o={...o,en:k==='abstract'};B[k]=B[k].replace(/\s*\[\[[^\]]*\]\]/g,'')} // abstrak tanpa rujukan
  const par=bersih(B[k]).split(/\n\s*\n|\n/).map(rapi).filter(Boolean).map(p=>pecah(rujukDalam(rujukRapi(p))).map(kal=>[isi(tanpaRujukHasil(kal),o),penandaGanda(kal)]).filter(([kal,g])=>{
   let A=periksa(kal,o);if(!A.length&&g)A=[['ganda',isi('{'+g+'}',o)]];if(!A.length&&!/[.!?\]]["”)]?$/.test(kal))A=[['terpotong',kal.slice(-20)]];
   if(A.length){tolak.push({bab:k,kal,sebab:A});return false}return true}).map(x=>x[0]).join(' ')).filter(Boolean);
  if(par.length)bab[k]=par.join(ab?' ':'\n\n')});
 return{bab,tolak}}
// periksa ulang tulisan yang sudah diubah pengguna: hanya ditandai, tidak dihapus
const tinjau=(teks,o)=>String(teks||'').split(/\n+/).flatMap(pecah).flatMap(kal=>periksa(kal,o));

// ---------- fakta sebagai teks untuk AI ----------
const teksFakta=F=>F.map(x=>x.k?`{${x.k}} = ${x.v}${x.u?(x.u==='%'?'%':' '+x.u):''} : ${x.l}`:`- ${x.l}${x.v!=null&&x.v!==''?': '+x.v:''}`).join('\n');
function sidik(s){let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(36)}

// kemajuan tulisan yang masih mengalir: bab ke berapa dan persen; bab yang sedang ditulis dinilai dari panjangnya (±700 huruf per bab)
function kemajuan(teks,bab){const p=String(teks||'').split(/^\s*#+\s*/m).slice(1).filter(x=>bab.some(k=>x.toLowerCase().startsWith(k))),n=Math.min(p.length,bab.length);
 return{ke:n,persen:n?Math.min(99,Math.round(100*(n-1+Math.min(.95,p[p.length-1].length/700))/bab.length)):0}}

const API={BAB,kemajuan,sitasi,baku,angka,pecah,periksa,isi,bagi,susun,tinjau,teksFakta,sidik};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroNarasiPeriksa=API;
})(typeof window!=='undefined'?window:globalThis);
