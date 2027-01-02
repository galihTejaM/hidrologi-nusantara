// ===== Asisten AI (Claude) =====
// Selama HIDRO_ASISTEN.server kosong, layar ini hanya "Segera hadir": tidak ada panggilan jaringan, tidak ada kunci API.
// Bila server perantara sudah diisi, layar yang sama menjadi chat: aplikasi mengirim pertanyaan + ringkasan Pekerjaan
// yang sedang dibuka, beserta token login Firebase. Kunci API hanya ada di server (server/asisten-worker).
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SVG=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||22}" height="${w||22}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IK={
 ai:'<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
 tanya:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.4M12 17h.01"/>',
 cek:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 grafik:'<path d="M4 19h16M6 16l4-5 3 3 5-7"/>',
 tulis:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
 hati:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
 kirim:'<path d="M4 12l16-8-6 16-3-7z"/>',
 kunci:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'};
const server=()=>String((window.HIDRO_ASISTEN&&HIDRO_ASISTEN.server)||'').trim().replace(/\/+$/,'');
const aktif=()=>/^https:\/\//.test(server());
const uji=()=>!!(window.HIDRO_ASISTEN&&HIDRO_ASISTEN.uji);
// pesan lama dari server AI masih memuat kata "gratis"; tampilannya disamakan dengan teks baru
const pesanServer=g=>String(g).replace('Jatah AI gratis hari ini','Jatah AI hari ini');
const subJudul=()=>aktif()&&uji()?T('Mode uji coba'):T('Didukung Claude dari Anthropic');
const sheet=h=>window.HidroUI&&HidroUI.sheet&&HidroUI.sheet(h);
const lang=()=>window.HidroI18n?HidroI18n.lang:'id';

// apa yang nanti bisa dibantu (dipakai di kedua mode)
const BISA=[['tanya','Menjawab pertanyaan hidrologi','Rumus, istilah, dan langkah analisa dijelaskan dengan bahasa sederhana.'],
 ['grafik','Menjelaskan hasil Pekerjaan Anda','Membaca hujan rencana, debit puncak, dan hidrograf yang sedang dibuka.'],
 ['cek','Memeriksa kewajaran angka','Mengingatkan bila CN, Tc, atau Qp tampak tidak lazim untuk DAS Anda.'],
 ['tulis','Membantu menyusun laporan','Draf paragraf pembahasan dari hasil analisa, tetap Anda periksa ulang.']];
const daftarBisa=()=>`<ul class="ais-l">${BISA.map(([i,j,d])=>`<li><i class="ais-li">${SVG(IK[i],18)}</i><span><b>${T(j)}</b><small>${T(d)}</small></span></li>`).join('')}</ul>`;
const kepala=sub=>`<div class="ais-h"><span class="ais-lg">${SVG(IK.ai,24)}</span><span class="ais-ht"><b>${T('Asisten AI')}</b><small>${sub}</small></span>${aktif()?'':`<em class="ais-bd">${T('Segera hadir')}</em>`}</div>`;

// ---------- mode "Segera hadir" ----------
function layarSegera(){
 sheet(`<div class="ais" data-ais="segera">${kepala(subJudul())}
  <p class="ais-p">${T('Tanya jawab seputar analisa hidrologi, langsung di dalam aplikasi.')}</p>
  ${daftarBisa()}
  <div class="ais-in" aria-disabled="true"><span>${SVG(IK.kunci,18)}${T('Fitur ini belum aktif')}</span><i>${SVG(IK.kirim,20)}</i></div>
  <div class="ais-don"><i>${SVG(IK.hati,22)}</i><div><b>${T('Menunggu dukungan donatur')}</b><p>${T('Layanan AI dibayar per pemakaian. Dengan bantuan donatur, fitur ini bisa dibuka untuk semua pengguna.')}</p>
   <button type="button" class="tbs pri" data-ui="about">${T('Hubungi penyusun')}</button></div></div>
 </div>`)}

// ---------- tampilan jawaban AI: Markdown sederhana -> HTML aman (teks di-escape dulu) ----------
const LTX={times:'×',cdot:'·',div:'÷',pm:'±',le:'≤',leq:'≤',ge:'≥',geq:'≥',ne:'≠',neq:'≠',approx:'≈',infty:'∞',sum:'Σ',Delta:'Δ',delta:'δ',alpha:'α',beta:'β',gamma:'γ',lambda:'λ',mu:'μ',sigma:'σ',Sigma:'Σ',theta:'θ',phi:'φ',pi:'π',rho:'ρ',tau:'τ',omega:'ω',to:'→',rightarrow:'→',sqrt:'√',degree:'°',circ:'°',quad:' ',qquad:'  ',left:'',right:'',',':' ',';':' ','!':''};
const kurung=x=>/^[\w.,]+$/.test(x.replace(/<\/?su[pb]>/g,'').trim())?x.trim():'('+x.trim()+')';
function rumus(s){let t=s.replace(/\{([,.])\}/g,'$1'),i=0;
 // dari kurung kurawal terdalam ke luar: pangkat/indeks/teks dulu, lalu pecahan
 while(i++<8&&/[{}]/.test(t)){const s0=t;
  t=t.replace(/\\(?:text|mathrm|operatorname|mathit|mathbf)\{([^{}]*)\}/g,'$1')
   .replace(/\^\{([^{}]*)\}/g,'<sup>$1</sup>').replace(/_\{([^{}]*)\}/g,'<sub>$1</sub>')
   .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g,(m,a,b)=>kurung(a)+' / '+kurung(b))
   .replace(/\\sqrt\{([^{}]*)\}/g,(m,a)=>'√'+kurung(a));
  if(t===s0)t=t.replace(/\{([^{}]*)\}/g,'$1')}
 return t.replace(/\\([A-Za-z]+|[,;!])/g,(m,k)=>k in LTX?LTX[k]:k)
  .replace(/\^([\w.\-])/g,'<sup>$1</sup>').replace(/_([A-Za-z0-9])/g,'<sub>$1</sub>').replace(/[{}]/g,'')}
function sebaris(s){const kode=[];
 s=s.replace(/`([^`]+)`/g,(m,a)=>{kode.push(a);return '\u0000'+(kode.length-1)+'\u0000'})
  .replace(/\$\$([^$]+)\$\$|\\\[(.+?)\\\]|\\\((.+?)\\\)|\$([^$\n]+)\$/g,(m,a,b,c,d)=>'<span class="ais-f">'+rumus(a||b||c||d)+'</span>')
  .replace(/\*\*(.+?)\*\*|__(.+?)__/g,(m,a,b)=>'<b>'+(a||b)+'</b>')
  .replace(/(^|[^\w*])\*(?!\s)([^*\n]+?)\*(?!\w)/g,'$1<i>$2</i>');
 return s.replace(/\u0000(\d+)\u0000/g,(m,n)=>'<code>'+kode[n]+'</code>')}
function md(teks){const L=esc(teks).replace(/\r/g,'').split('\n');let h='',daftar='',tabel=[],kode=null,par=[];
 const tutupPar=()=>{if(par.length){h+='<p>'+par.map(sebaris).join('<br>')+'</p>';par=[]}};
 const tutupDaftar=()=>{if(daftar){h+='</'+daftar+'>';daftar=''}};
 const tutupTabel=()=>{if(!tabel.length)return;const sel=r=>r.replace(/^\s*\||\|\s*$/g,'').split('|').map(c=>sebaris(c.trim()));
  const b=tabel.filter(r=>!/^\s*\|?\s*:?-{2,}/.test(r));const [k,...isi]=b;
  h+='<div class="ais-tb"><table><thead><tr>'+sel(k).map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+isi.map(r=>'<tr>'+sel(r).map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';tabel=[]};
 const tutup=()=>{tutupPar();tutupDaftar();tutupTabel()};
 for(const g of L){
  if(kode!==null){if(/^\s*```/.test(g)){h+='<pre>'+kode.join('\n')+'</pre>';kode=null}else kode.push(g);continue}
  if(/^\s*```/.test(g)){tutup();kode=[];continue}
  if(/^\s*\|.*\|\s*$/.test(g)){tutupPar();tutupDaftar();tabel.push(g);continue}else tutupTabel();
  let m;
  if(!g.trim()){tutupPar();tutupDaftar();continue}
  if(/^\s*([-*_])\1{2,}\s*$/.test(g)){tutup();h+='<hr>';continue}
  if((m=g.match(/^\s*#{1,6}\s+(.*)$/))){tutup();h+='<p class="ais-h">'+sebaris(m[1].replace(/\s*#+\s*$/,''))+'</p>';continue}
  if((m=g.match(/^\s*(?:[-*+•])\s+(.*)$/))){tutupPar();if(daftar!=='ul'){tutupDaftar();h+='<ul>';daftar='ul'}h+='<li>'+sebaris(m[1])+'</li>';continue}
  if((m=g.match(/^\s*(\d+)[.)]\s+(.*)$/))){tutupPar();if(daftar!=='ol'){tutupDaftar();h+='<ol start="'+m[1]+'">';daftar='ol'}h+='<li>'+sebaris(m[2])+'</li>';continue}
  if((m=g.match(/^\s*&gt;\s?(.*)$/))){tutupPar();tutupDaftar();h+='<blockquote>'+sebaris(m[1])+'</blockquote>';continue}
  if(daftar&&/^\s{2,}\S/.test(g)){h=h.replace(/<\/li>$/,'<br>'+sebaris(g.trim())+'</li>');continue}
  tutupDaftar();par.push(g)}
 if(kode!==null)h+='<pre>'+kode.join('\n')+'</pre>';
 tutup();return h}

// ---------- mode aktif (dipakai setelah server perantara diisi) ----------
let RIWAYAT=[],sibuk=false;const MAKS_RIWAYAT=8,POTONG_LAMA=600;
// Privasi: hanya angka ringkas + provinsi; nama Pekerjaan dan data hujan harian mentah tidak pernah dikirim.
let PEMANDU=null; // ringkasan langkah dari pemandu.js (tombol AI melayang di langkah 1–5)
function konteks(){const P=window.HidroProyek,cur=P&&P.current&&P.current(),k={};
 if(cur){const f=cur.fields||{},m=cur.meta||{};Object.assign(k,{provinsi:m.prov||undefined,luas_km2:f['#iA'],cn:f['#iCN'],hasil:hasilTerbaca(cur.hasil)})}
 if(PEMANDU)k.pemandu=PEMANDU; // server menambahkan arahan jawaban ringkas bila field ini ada
 return Object.keys(k).length?k:null}
// kunci singkat kartu beranda (project.js ringkas) -> nama yang dipahami AI; angka tidak diubah
const NAMA_HASIL={T:'kala_ulang_langkah5',P24:'hujan_rencana_mm',qs:'Qp_SCS_m3s',qn:'Qp_Snyder_m3s',qi:'Qp_ITB_m3s',qk:'Qp_Nakayasu_m3s',A:'A_km2',CN:'CN',tr:'kala_ulang_ringkas',qr:'Qp_ringkas_m3s',pr:'hujan_ringkas_mm',qpmf:'Qp_PMF_m3s',sd:'jumlah_sub_das',gpm:'jumlah_titik_gpm'};
function hasilTerbaca(h){if(!h||typeof h!=='object')return null;const o={};for(const [a,v] of Object.entries(h)){if(v==null||v==='')continue;o[NAMA_HASIL[a]||a]=typeof v==='number'?+v.toFixed(v<10?3:1):v}return Object.keys(o).length?o:null}

// ---------- hemat token: jawaban lokal tanpa AI + cache jawaban umum di HP ----------
// Jawaban lokal hanya untuk hal yang pasti: salam/terima kasih, "langkah berikutnya" dari pemandu (aturan aplikasi),
// "tidak ada peringatan", dan definisi istilah baku (basis pengetahuan, bahasa Indonesia/English). Selebihnya ke AI.
const KB=()=>window.HidroPengetahuan;
const SALAM=/^(?:h(?:a|e)l+o+|ha+i+|hi+|hey|pagi|siang|sore|malam|selamat (?:pagi|siang|sore|malam)|assalamu'?alaikum|terima ?kasih|makasih|thanks?(?: you)?|thx|ok(?:e|ay)?|sip|siap|mantap|你好|您好|谢谢|こんにちは|ありがとう(?:ございます)?)[\s!.,?~]*$/i;
function jawabLokal(q,kunci){const t=String(q||'').trim();
 if(SALAM.test(t))return /kasih|thank|thx|谢|ありがと/i.test(t)?T('Sama-sama. Silakan tanya lagi seputar analisa hidrologi Anda.'):T('Halo. Silakan tanya seputar analisa hidrologi atau cara memakai aplikasi ini.');
 if(PEMANDU&&kunci==='Apa langkah berikutnya?'&&PEMANDU.saran_pemandu){const w=(PEMANDU.peringatan||[]).slice(0,3);
  return PEMANDU.saran_pemandu+(w.length?'\n\n**'+T('Perlu diperhatikan')+'**\n'+w.map(x=>'- '+x).join('\n'):'')}
 if(PEMANDU&&kunci==='Jelaskan peringatan di langkah ini'&&Array.isArray(PEMANDU.peringatan)&&!PEMANDU.peringatan.length)return T('Tidak ada peringatan di langkah ini.')+(PEMANDU.saran_pemandu?' '+PEMANDU.saran_pemandu:'');
 const L=lang(),e=(L==='id'||L==='en')&&KB()&&KB().istilah(t);if(e)return e[L];
 return null}
const KUNCI_CACHE='hidro-ai-cache',UMUR_CACHE=7*864e5,MAKS_CACHE=40;
const kunciTanya=q=>lang()+'|'+(KB()?KB().norm(q):String(q).toLowerCase().trim()).replace(/[?.!]+$/,'');
function cacheBaca(q){try{const c=JSON.parse(localStorage.getItem(KUNCI_CACHE)||'{}'),x=c[kunciTanya(q)];return x&&Date.now()-x.w<UMUR_CACHE?x:null}catch(_){return null}}
function cacheTulis(q,teks,model){try{const c=JSON.parse(localStorage.getItem(KUNCI_CACHE)||'{}');c[kunciTanya(q)]={teks,model,w:Date.now()};
 const k=Object.keys(c).sort((a,b)=>c[b].w-c[a].w);k.slice(MAKS_CACHE).forEach(x=>delete c[x]);localStorage.setItem(KUNCI_CACHE,JSON.stringify(c))}catch(_){}}
// riwayat yang dikirim: tanpa galat/jawaban lokal, maks 8 pesan, jawaban AI lama dipotong (jawaban terakhir utuh)
function riwayatKirim(kecuali){const a=RIWAYAT.filter(x=>!x.galat&&!x.lokal&&x!==kecuali).slice(-MAKS_RIWAYAT).map(x=>({role:x.role,content:x.content}));
 const akhir=a.map(x=>x.role).lastIndexOf('assistant');return a.map((x,i)=>x.role==='assistant'&&i!==akhir&&x.content.length>POTONG_LAMA?{role:x.role,content:x.content.slice(0,POTONG_LAMA)+' …'}:x)}

function gelembung(){return RIWAYAT.map(r=>r.role==='user'||r.galat?`<div class="ais-m ${r.role==='user'?'me':''}${r.galat?' err':''}"><p>${esc(r.content).replace(/\n/g,'<br>')}</p></div>`
 :r.lokal?`<div class="ais-m ais-md ais-lokal">${md(r.content)}<p class="ais-mdl">${SVG(IK.cek,12)} ${T('Jawaban lokal · tanpa AI')}</p>${r.tanya?`<button type="button" class="ais-lb" data-aisai="${esc(r.tanya)}">${SVG(IK.ai,14)} ${T('Tanya AI lebih rinci')}</button>`:''}</div>`
 :`<div class="ais-m ais-md${r.target!=null?' ais-akhir':''}">${md(r.content)}${r.model?`<p class="ais-mdl">${SVG(IK.ai,12)} ${esc(r.model)}</p>`:r.target!=null?'<span class="ais-kur"></span>':''}</div>`).join('')}
const CEPAT=['Apa langkah berikutnya?','Jelaskan peringatan di langkah ini','Metode mana yang cocok untuk DAS saya?'];
function layarChat(){const P=window.HidroProyek,cur=P&&P.current&&P.current();
 sheet(`<div class="ais" data-ais="chat">${kepala(PEMANDU?T('Pemandu langkah {n}',{n:esc(PEMANDU.langkah)}):cur?T('Membaca Pekerjaan: {n}',{n:esc(cur.name)}):subJudul())}
  <div id="aisl" class="ais-cl${RIWAYAT.length?'':' ais-awal'}" aria-live="polite">${RIWAYAT.length?gelembung():`<p class="ais-p">${T('Tanya jawab seputar analisa hidrologi, langsung di dalam aplikasi.')}</p>${daftarBisa()}`}</div>
  <p class="ais-nt">${T('Jawaban AI bisa keliru. Periksa kembali sebelum dipakai dalam laporan.')}</p>
  ${uji()?`<p class="ais-nt ais-priv">${T('Mode uji coba memakai layanan AI umum. Pertanyaan dapat dipakai Google untuk meningkatkan produknya, jadi jangan menulis data pribadi.')}</p>`:''}
  ${PEMANDU?`<div class="ais-q">${CEPAT.map(q=>`<button type="button" class="ais-qb" data-aisq="${esc(q)}">${T(q)}</button>`).join('')}</div>`:''}
  <form id="aisf" class="tcf"><textarea id="aist" rows="1" maxlength="2000" placeholder="${T('Tulis pertanyaan…')}" aria-label="${T('Tulis pertanyaan…')}"></textarea><button class="tsend" aria-label="${T('Kirim')}">${SVG(IK.kirim,20)}</button></form>
 </div>`);if(RIWAYAT.length)gulir()}
const gulir=()=>{const l=document.getElementById('aisl');if(l)l.scrollTop=l.scrollHeight};
function gambar(){const l=document.getElementById('aisl');if(!l)return;l.classList.remove('ais-awal');l.innerHTML=gelembung()+(sibuk?`<div class="ais-m ais-ld"><p><span></span><span></span><span></span></p></div>`:'');gulir()}
// Jawaban tampil bertahap seperti diketik: server mengalirkan potongan (SSE); teks yang sudah tiba ditampilkan
// beberapa huruf per bingkai agar mengalir halus. Server lama (JSON sekaligus) tetap ditampilkan dengan efek yang sama.
const halus=()=>!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function ketik(r){if(r._ketik)return;r._ketik=1;const langkah=()=>{const sisa=r.target.length-r.content.length;
 if(sisa>0){r.content+=r.target.slice(r.content.length,r.content.length+(halus()?Math.max(2,Math.ceil(sisa/10)):sisa));gambarAkhir(r)}
 if(r.content.length<r.target.length||!r.tuntas){requestAnimationFrame(langkah)}else{r._ketik=0;r.model=r.modelAkhir;delete r.target;delete r.tuntas;gambarAkhir(r);if(r.galatAkhir)RIWAYAT.push({role:'assistant',content:r.galatAkhir,galat:1});sibuk=false;gambar()}};
 requestAnimationFrame(langkah)}
// gambar ulang hanya gelembung terakhir (hemat untuk HP)
function gambarAkhir(r){const l=document.getElementById('aisl');if(!l)return;let b=l.querySelector('.ais-m.ais-akhir');
 if(!b){const ld=l.querySelector('.ais-ld');if(ld)ld.remove();l.insertAdjacentHTML('beforeend','<div class="ais-m ais-md ais-akhir"></div>');b=l.querySelector('.ais-m.ais-akhir')}
 const dekat=l.scrollHeight-l.scrollTop-l.clientHeight<80;b.innerHTML=md(r.content)+(r.model?`<p class="ais-mdl">${SVG(IK.ai,12)} ${esc(r.model)}</p>`:'<span class="ais-kur"></span>');if(dekat)gulir()}
async function bacaAliran(res,r){const rd=res.body.getReader(),dek=new TextDecoder();let sisa='';
 for(;;){const {value,done}=await rd.read();sisa+=done?dek.decode():dek.decode(value,{stream:true});const blok=sisa.split('\n\n');sisa=done?'':blok.pop();
  for(const b of blok){const m=b.match(/^data:\s?(.*)$/m);if(!m)continue;let d=null;try{d=JSON.parse(m[1])}catch(_){continue}
   if(d.t){r.target+=d.t;ketik(r)}else if(d.selesai){r.modelAkhir=(d.model||'AI');return}else if(d.galat){r.galatAkhir=d.galat;return}}
  if(done)return}}
// o.kunci = teks asli (Indonesia) tombol pertanyaan cepat; o.ai = lewati jawaban lokal (tombol "Tanya AI lebih rinci")
async function kirim(teks,o){o=o||{};
 if(!o.ai){const lok=jawabLokal(teks,o.kunci);if(lok){RIWAYAT.push({role:'user',content:teks,lokal:1},{role:'assistant',content:lok,lokal:1,tanya:teks});return gambar()}}
 const konteksNow=konteks(),umum=!konteksNow&&!riwayatKirim().length;
 if(umum){const c=cacheBaca(teks);if(c){RIWAYAT.push({role:'user',content:teks},{role:'assistant',content:c.teks,model:(c.model||'AI').replace(/ · tersimpan$/,'')+' · '+T('tersimpan di HP')});return gambar()}}
 const C=window.HidroCloud,u=C&&C.user&&C.user();
 if(!u){RIWAYAT.push({role:'assistant',content:T('Masuk ke akun dulu.'),galat:1});return gambar()}
 RIWAYAT.push({role:'user',content:teks});sibuk=true;gambar();
 const t0=Date.now(),hent=new AbortController();let bts=setTimeout(()=>hent.abort(),60000); // batas tunggu 60 detik sampai jawaban mulai
 const r={role:'assistant',content:'',target:'',tuntas:false};let masuk=false;
 const waktu=()=>' · '+((Date.now()-t0)/1000).toLocaleString(lang(),{maximumFractionDigits:1})+' s';
 try{const tok=await u.getIdToken();
  const res=await fetch(server()+'/tanya',{method:'POST',signal:hent.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},
   body:JSON.stringify({alir:true,bahasa:lang(),konteks:konteksNow,pesan:riwayatKirim(r)})});
  if(res.status===429)throw new Error(T('Kuota harian Anda sudah habis. Coba lagi besok.'));
  if(res.ok&&/event-stream/.test(res.headers.get('Content-Type')||'')&&res.body&&res.body.getReader){
   clearTimeout(bts);bts=setTimeout(()=>hent.abort(),180000); // aliran sudah mulai: beri waktu jawaban panjang
   RIWAYAT.push(r);masuk=true;await bacaAliran(res,r);
   if(!r.target&&!r.galatAkhir)r.galatAkhir=T('Asisten sedang tidak bisa dihubungi. Coba lagi nanti.');
   if(r.galatAkhir)r.galatAkhir=T(pesanServer(r.galatAkhir));
  }else{const d=await res.json().catch(()=>({}));
   if(!res.ok||!d.jawaban)throw new Error(d.galat?T(pesanServer(d.galat)):T('Asisten sedang tidak bisa dihubungi. Coba lagi nanti.'));
   RIWAYAT.push(r);masuk=true;r.target=d.jawaban;r.modelAkhir=d.model||'AI'}
  if(umum&&r.target&&!r.galatAkhir&&!/cadangan|tersimpan/.test(r.modelAkhir||''))cacheTulis(teks,r.target,r.modelAkhir);
  r.modelAkhir=(r.modelAkhir||'AI').replace(/ · tersimpan$/,' · '+T('tersimpan'))+waktu()}
 catch(e){const g=e&&e.name==='AbortError'?T('Asisten terlalu lama menjawab. Coba lagi sebentar.'):(e&&e.message&&!/fetch|network|load failed/i.test(e.message))?e.message:T('Asisten sedang tidak bisa dihubungi. Coba lagi nanti.');
  if(masuk&&r.target){r.galatAkhir=g;r.modelAkhir=(r.modelAkhir||'AI')+waktu()}else{if(masuk)RIWAYAT.splice(RIWAYAT.indexOf(r),1);RIWAYAT.push({role:'assistant',content:g,galat:1})}}
 finally{clearTimeout(bts)}
 if(masuk&&RIWAYAT.includes(r)){if(!r.target){RIWAYAT.splice(RIWAYAT.indexOf(r),1);if(r.galatAkhir)RIWAYAT.push({role:'assistant',content:r.galatAkhir,galat:1});sibuk=false;return gambar()}
  r.tuntas=true;ketik(r)}else{sibuk=false;gambar()}}

function buka(){PEMANDU=null;aktif()?layarChat():layarSegera()}
// dari tombol AI melayang: ringkasan langkah ikut terkirim; q = pertanyaan langsung (opsional)
function pemandu(ctx,q){PEMANDU=ctx||null;if(!aktif())return layarSegera();layarChat();if(q&&!sibuk)kirim(q)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-ui="asisten"]');if(!t)return;e.preventDefault();setTimeout(buka,0)});
document.addEventListener('submit',e=>{if(e.target.id!=='aisf')return;e.preventDefault();const a=document.getElementById('aist');const v=(a.value||'').trim();if(!v||sibuk||!aktif())return;a.value='';kirim(v)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-aisq]');if(!b||sibuk||!aktif())return;e.preventDefault();kirim(b.textContent.trim(),{kunci:b.dataset.aisq})});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-aisai]');if(!b||sibuk||!aktif())return;e.preventDefault();kirim(b.dataset.aisai,{ai:true})});
document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='aist'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();e.target.form.requestSubmit()}});
window.HidroAsisten={aktif,server,buka,pemandu,subJudul,md};
})();
