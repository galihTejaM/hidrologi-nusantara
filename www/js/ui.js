// ===== Tampilan aplikasi HP: beranda proyek, bilah atas, navigasi bawah =====
// Tidak mengubah hitungan. Navigasi bawah hanya meneruskan ketukan ke tombol tab asli (#nv).
(function(){
// akun baru wajib melengkapi profil (jurusan, universitas asal, angkatan) sebelum membuat pekerjaan baru
function kunciBaru(){const H=window.HidroCloud;return !!(H&&H.user&&H.user()&&H.profilLengkap&&!H.profilLengkap())}
function kunciPopup(){let p=document.getElementById('pkunci');if(p)p.remove();p=document.createElement('div');p.id='pkunci';
 p.innerHTML=`<div class="pkbg" data-pk="x"></div><div class="pkc" role="alertdialog" aria-modal="true" aria-labelledby="pkj" aria-describedby="pkd"><div class="pki">${SVG('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',26)}</div>
  <b id="pkj">${T('Akses + Pekerjaan baru dikunci')}</b><p id="pkd">${T('Silakan isi profil dahulu: jurusan, universitas asal, dan angkatan kuliah.')}</p>
  <div class="pkb"><button type="button" class="tbs" data-pk="x">${T('Nanti')}</button><button type="button" class="tbs pri" data-pk="isi">${T('Isi profil')}</button></div></div>`;
 document.body.appendChild(p);requestAnimationFrame(()=>p.classList.add('on'));const b=p.querySelector('[data-pk="isi"]');if(b)b.focus()}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-pj="new"],[data-pk]');if(!t)return;
 if(t.dataset.pk!==undefined){e.preventDefault();const p=document.getElementById('pkunci');if(p)p.remove();if(t.dataset.pk==='isi'){if(typeof closeSheet==='function')try{closeSheet()}catch(_){}setTimeout(profilSheet,250)}return}
 if(kunciBaru()){e.preventDefault();e.stopImmediatePropagation();kunciPopup()}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('pkunci'))document.getElementById('pkunci').remove()});
'use strict';
const P=()=>window.HidroProyek;
const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SVG=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||22}" height="${w||22}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// logo Awan + Gelombang, sama dengan layar masuk dan ikon aplikasi
const LOGO=w=>SVG('<path d="M7 15a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 6.5a3.5 3.5 0 0 1 .5 7"/><path d="M8.6 16.6l-.6 1.4M12.3 16.2l-.6 1.8M16 16.6l-.6 1.4"/><path d="M4 21.8c1.3-1 2.7-1 4 0s2.7 1 4 0 2.7-1 4 0 2.7 1 4 0"/>',w).replace('0 0 24 24','0 1.5 24 24');
const IC={gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 back:'<path d="M15 18l-6-6 6-6"/>',more:'<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',grid:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 drop:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'};
// tab utama di bilah bawah: indeks tombol pada #nv (urutan TABS)
const MAIN=[[0,'Data'],[1,'Bias'],[2,'DAS'],[3,'Hujan'],[4,'Hidrograf']];
const tabs=()=>[...document.querySelectorAll('#nv button')];
const fmtD=s=>s?new Date(s).toLocaleDateString(L(),{day:'numeric',month:'short',year:'numeric'}):'-';
const num=(v,d)=>{const x=parseFloat(v);return isFinite(x)?x.toLocaleString(L(),{maximumFractionDigits:d}):null};

// ---------- beranda ----------
// kartu Asisten AI di beranda (selebar layar, di bawah tombol cepat): tampil untuk semua (juga tanpa login); "Segera" selama server belum diisi
const aiChip=()=>window.HidroAsisten?`<button type="button" class="hai" data-ui="asisten"><i class="hai-i">${SVG('<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',22)}</i><span class="hai-t"><b>${T('Asisten AI')}</b><small>${HidroAsisten.aktif()?HidroAsisten.subJudul():T('Segera hadir')}</small></span>${SVG('<path d="M9 6l6 6-6 6"/>',18)}</button>`:'';
function homeEl(){let h=document.getElementById('home');if(!h){h=document.createElement('div');h.id='home';document.body.insertBefore(h,document.body.firstChild.nextSibling)}return h}
// Beberapa permintaan gambar bisa bertumpuk selama sinkron: hanya yang terakhir yang dipakai.
let urutHome=0;
async function renderHome(){const p=P();if(!p||!document.documentElement.classList.contains('home'))return;const h=homeEl(),urut=++urutHome;
 if(!h.innerHTML.trim())h.innerHTML='<div class="ldg ldh" role="status"><span class="ldr" aria-hidden="true"></span><small>'+T('Sedang memproses data.')+'</small></div>';
 const cu=window.HidroCloud&&window.HidroCloud.user&&window.HidroCloud.user(),me=cu?cu.uid:null;
 const all=(await p.list()).filter(x=>!me||!x.owner||x.owner===me).sort((a,b)=>String(b.updated).localeCompare(String(a.updated)));if(urut!==urutHome)return;
 const card=x=>{const f=x.fields||{},A=num(f['#iA'],2),CN=num(f['#iCN'],1),files=Object.values(x.files||{}).flat(),mt=x.meta||{},lok=[mt.lokasi,mt.prov].filter(Boolean).join(', '),H=x.hasil,mk=Math.max(x.maks||0,(x.tab>=0&&x.tab<=4)?x.tab+1:0);
  const fq=v=>isFinite(v)?num(v,v<100?1:0):'–';
  // nama di kartu = nama profil (bukan potongan email); pembuat lain yang diisi sendiri tetap tampil
  const nmPemb=mt=>{const P=PF()||{},full=P.namaLengkap||P.nama||'',em=cu&&cu.email?cu.email.split('@')[0]:'';return full&&(!mt.pembuat||mt.pembuat===em||mt.pembuat===P.nama)?full:(mt.pembuat||full)};
  // angka hasil terpenting: Qp kala ulang (SCS), Qp PMF, hujan rencana, luas DAS, jumlah sub-DAS dan titik GPM yang dipakai (dua terakhir kosong di pekerjaan yang belum disimpan ulang)
  const hnum=(H,A)=>{const pmf=H.T==='PMF',tr=H.tr!==undefined?H.tr:(pmf?null:H.T),qr=H.qr!==undefined?H.qr:(pmf?null:H.qs),pr=H.pr!==undefined?H.pr:(pmf?null:H.P24),qm=H.qpmf!==undefined?H.qpmf:(pmf?H.qs:null),Tl=t=>'T'+num(t,t%1?2:0),la=isFinite(H.A)?H.A:A;
   const bx=[tr!=null&&isFinite(qr)?['Qp '+Tl(tr),fq(qr),'m³/s']:null,isFinite(qm)?['Qp PMF',fq(qm),'m³/s']:null,tr!=null&&isFinite(pr)?[T('Hujan'),fq(pr),'mm<i> · '+Tl(tr)+'</i>']:null,isFinite(la)?[T('Luas'),fq(la),'km²']:null,H.sd>=2?[window.HidroI18n&&HidroI18n.lang==='en'?'Subbasin':T('Sub-DAS'),fq(H.sd),T('buah')]:null,H.gpm>0?['GPM',fq(H.gpm),T('titik')]:null].filter(Boolean);
   return `<span class="hnum n${bx.length}" title="Qp: HSS SCS">${bx.map(b=>`<span><small>${esc(b[0])}</small><b>${b[1]}</b><small>${b[2]}</small></span>`).join('')}</span>`};
  const hk=H&&mk>=5;
  return `<button type="button" class="hcard${hk?' hk'+(lok?' hkl':''):''}" data-ho="${esc(x.id)}"><span class="hci">${SVG(IC.drop,20)}</span><span class="hct"><b>${esc(x.name)}</b>
  ${lok?`<span class="hloc">${SVG('<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',13)} ${esc(lok)}</span>`:''}
  <span class="hprog" aria-label="${T('Langkah {n} dari 5',{n:mk})}">${[1,2,3,4,5].map(n=>`<i class="${n<=mk?'on':''}"></i>`).join('')}<em>${mk?T('Langkah {n}/5',{n:mk}):T('Belum dimulai')}</em></span>
  ${hk?hnum(H,parseFloat(f['#iA']))
   :`<span>${[A?'A '+A+' km²':'',CN?'CN '+CN:'',files.length?T('{n} berkas',{n:files.length}):T('data contoh')].filter(Boolean).join(' · ')}</span>`}
  ${window.HidroBersama?HidroBersama.kartu(x):''}<small>${(nmPemb(mt))?esc(nmPemb(mt))+' · ':''}${T('Diubah {d}',{d:fmtD(x.updated)})}</small></span></button>`};
 h.innerHTML=`<header class="hhead"><div class="hlogo">${LOGO(26)}</div>
  <div><h1>${T('Proyek saya')}</h1><p>${cu?esc((PF()||{}).nama?T('Halo, {n}',{n:PF().nama}):cu.email):T('Tersimpan di perangkat ini')}</p></div><button type="button" class="hicon" data-ui="gaya" aria-haspopup="true" aria-expanded="false" aria-label="${T('Pilih tampilan')}">${SVG('<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.8 0-1.3-1-1.5-1-2.6 0-.9.7-1.6 1.7-1.6H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><path d="M7.5 12h.01M9.5 8h.01M14.5 7.5h.01"/>')}</button><button type="button" class="hicon" data-ui="about" aria-label="${T('Tentang aplikasi')}">${SVG('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>')}</button><button type="button" class="hicon" data-ui="set" aria-label="${T('Setelan')}">${SVG(IC.gear)}</button>${cu?`<button type="button" class="hicon hav" data-ui="profil" aria-label="${T('Profil')}">${AVA(PF(),cu,40)}</button>`:''}</header>
  <div class="hlist" role="main">${cu&&window.HidroPublik?`<div class="hact"><button type="button" class="hchip" data-ui="publik">${SVG('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',18)}<span>${T('Ruang publikasi')}</span></button><button type="button" class="hchip" data-ui="gabung">${SVG('<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M18 8v6M15 11h6"/>',18)}<span>${T('Gabung pekerjaan')}</span></button>${window.HidroRuang?`<button type="button" class="hchip" data-ui="ruang">${SVG('<path d="M3 6h12v8H8l-5 4z"/><path d="M9 17h7l5 4V10h-4"/>',18)}<span>${T('Ruang chat')}</span></button>`:''}${window.HidroPesan?`<button type="button" class="hchip" data-ui="pesan">${SVG('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',18)}<span>${T('Pesan')}</span></button>`:''}</div>`:''}${aiChip()}${cu&&window.HidroSinkron?'<div id="hsink"></div>':''}${all.length?all.map(card).join(''):`<div class="hempty" id="hkos">${SVG(IC.folder,40)}<b>${T('Belum ada proyek')}</b><span>${T('Ketuk tombol + untuk membuat proyek pertama, misalnya satu proyek per DAS atau per kegiatan.')}</span></div>`}
  <p class="hsec">${T('Contoh')}</p><button type="button" class="hcard hdemo" data-ho="__contoh"><span class="hci">${SVG(IC.grid,20)}</span><span class="hct"><b>${T('DAS Way Apu (contoh)')}</b><span>${T('Data GPM 1998–2024 dan batas DAS bawaan')}</span><small>${T('Untuk mencoba fitur, tidak disimpan')}</small></span></button>
  <div class="himp"><label class="hbtn2">${T('Impor berkas proyek (.hidro)')}<input type="file" id="pjimp" accept=".hidro,.json,application/x-tar,application/json,application/octet-stream" hidden></label></div></div>
  <button type="button" class="fab" data-pj="new" aria-label="${T('Proyek baru')}">${SVG(IC.plus,26)}<span>${T('Proyek baru')}</span></button>`;
 pasKotak();if(window.HidroSinkron)HidroSinkron.gambar();document.dispatchEvent(new Event('hidro-beranda-digambar'))}
// Kotak hasil di kartu beranda sebaris. Bila ada teks yang lebih lebar dari kotaknya (Qp lima angka, huruf diperbesar), kartu itu memakai tiga kotak sebaris.
function pasKotak(){const K=[...document.querySelectorAll('#home .hnum:is(.n4,.n5,.n6)')],r=document.createRange();K.forEach(k=>k.classList.remove('hn3'));
 K.filter(k=>[...k.children].some(s=>{const c=getComputedStyle(s),w=s.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight),z=s.getBoundingClientRect().width/s.offsetWidth||1;return s.offsetWidth&&[...s.children].some(e=>{r.selectNodeContents(e);return r.getBoundingClientRect().width/z>w+.05})})).forEach(k=>k.classList.add('hn3'))}
addEventListener('resize',pasKotak);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(pasKotak);
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('[data-ho]');if(!c)return;const id=c.dataset.ho;
 if(id==='__contoh'){sessionStorage.setItem('hidro-contoh','1');document.documentElement.classList.remove('home');const st=document.getElementById('pjst');if(st)st.textContent='';topbar();window.scrollTo(0,0);return}
 P().open(id)});
document.addEventListener('hidro-proyek-daftar',renderHome);
document.addEventListener('hidro-bar',()=>{renderHome();topbar()});

// ---------- bilah atas (menggantikan baris proyek) ----------
function topbar(){const b=document.getElementById('pjbar');if(!b)return;const p=P(),cur=p&&p.current();
 const name=cur?cur.name:T('DAS Way Apu (contoh)'),st=document.getElementById('pjst'),stt=st?st.textContent:'';
 const cloud=document.getElementById('pjcloud'),cl=cloud?cloud.innerHTML:'';
 b.classList.add('tb');const m=document.querySelector('body>main');if(m&&m.firstElementChild!==b)m.insertBefore(b,m.firstElementChild);b.innerHTML=`<button type="button" class="tbi" data-ui="home" aria-label="${T('Kembali ke daftar proyek')}">${SVG(IC.back)}</button>
  <div class="tbt"><b>${esc(name)}</b><span id="pjst">${esc(stt||(cur?T('Tersimpan otomatis'):T('Mode contoh, tidak disimpan')))}</span></div>
  <span id="pjcloud" hidden>${cl}</span><button type="button" class="tbi" data-ui="menu" aria-label="${T('Menu proyek')}">${SVG(IC.more)}</button>`}
function sheet(html){let s=document.getElementById('sheet');if(!s){s=document.createElement('div');s.id='sheet';document.body.appendChild(s)}
 s.innerHTML=`<div class="shbg" data-ui="close"></div><div class="shp" role="dialog" aria-modal="true"><div class="shh"></div>${html}</div>`;requestAnimationFrame(()=>s.classList.add('on'))}
function closeSheet(){const s=document.getElementById('sheet');if(s)s.classList.remove('on')}
const MI={kunci:'<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>',keluar:'<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4M6 12h10"/>',trash:'<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6.5 7l.8 12a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.8-12M10 11v6M14 11v6"/>',info:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',plus:'<path d="M12 5v14M5 12h14"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
 out:'<path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',grid:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
 unduh:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',upd:'<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
 tema:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" stroke="none"/>',font:'<path d="M4 19l5-14 5 14M6 14h6"/><path d="M15 19l3-8 3 8M16 16.5h4"/>',lang:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
 chev:'<path d="M9 6l6 6-6 6"/>',ai:'<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>'};
MI.simpan='<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>';
const mIt=(a,ic,t,sub)=>`<button type="button" class="shi mi" ${a}><i class="mic">${SVG(MI[ic],20)}</i><span class="mtx"><b>${t}</b>${sub?`<span>${sub}</span>`:''}</span><i class="mch">${SVG(MI.chev,18)}</i></button>`;
const grp=(t,h)=>h.trim()?`<div class="mgrp"><p class="mgt">${t}</p><div class="mgl">${h}</div></div>`:'';
const MI_FP='<path d="M12 11v4M8.5 8.5A5 5 0 0 1 17 12v1M7 12c0 3 .7 5 2 7M17 16c-.4 1.6-1 2.8-1.8 4M12 7a5 5 0 0 0-5 5M4.5 9A8.5 8.5 0 0 1 19.5 9M12 15c0 2-.4 3.5-1.2 5"/>';
const kunciNama=k=>k===null?(HidroCloud.kunci.web?T('Bawaan · desktop 5 menit, HP 10 detik'):T('Bawaan · 10 detik')):k===0?T('Mati'):k<60?T('{n} detik',{n:k}):T('{n} menit',{n:k/60});
function kunciSheet(){const K=HidroCloud.kunci,c=K.get();sheet(`<h3 class="mhd">${T('Kunci otomatis')}</h3><p class="pfinfo" style="margin:0 4px 10px">${T('Aplikasi meminta buka kunci lagi bila ditinggal (pindah aplikasi/tab) lebih lama dari waktu ini. Berlaku di perangkat ini.')}</p><div class="mgl">${[null,...K.opsi].map(k=>opt(k===c,'kunci:'+(k===null?'':k),`<i class="mic">${SVG(MI.kunci,20)}</i>`,kunciNama(k),k===0?T('Tidak dikunci saat ditinggal; membuka ulang aplikasi tetap meminta buka kunci.'):'')).join('')}</div>`)}
function bioRow(cu){const B=window.HidroCloud&&HidroCloud.bio;if(!cu||!B)return '';const on=B.ada&&B.on();
 return grp(T('Keamanan'),`<button type="button" class="shi mi" data-ui="bio" role="switch" aria-checked="${on}" ${B.ada?'':'disabled'}><i class="mic">${SVG(MI_FP,20)}</i><span class="mtx"><b>${T('Buka dengan sidik jari')}</b><span id="biost">${B.ada?(on?T('Aktif · dipakai saat aplikasi terkunci'):T('Nonaktif · ketuk untuk mengaktifkan')):T('Hanya tersedia di aplikasi Android')}</span></span><i class="msw${on?' on':''}" aria-hidden="true"></i></button>${HidroCloud.sandi?(()=>{const s=HidroCloud.sandi.on();return `<button type="button" class="shi mi" data-ui="sandi" role="switch" aria-checked="${s}"><i class="mic">${SVG('<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',20)}</i><span class="mtx"><b>${T('Ingat kata sandi')}</b><span>${T('Saat aplikasi terkunci, cukup ketuk Buka tanpa mengetik kata sandi.')}</span></span><i class="msw${s?' on':''}" aria-hidden="true"></i></button>`})():''}${HidroCloud.kunci?mIt('data-ui="kunci"','kunci',T('Kunci otomatis'),kunciNama(HidroCloud.kunci.get())):''}`)}
function setGroups(cu){return `${cu&&window.HidroAdmin&&HidroAdmin.aktif()?grp(T('Admin'),HidroAdmin.menu()):''}${bioRow(cu)}${grp(T('Tampilan'),`${mIt('data-ui="tema"','tema',T('Tema'),{sistem:T('Ikuti sistem'),cerah:T('Cerah'),gelap:T('Gelap')}[window.HidroTema?HidroTema.get():'sistem'])}
   ${mIt('data-ui="fz"','font',T('Ukuran huruf'),[T('Normal'),T('Besar'),T('Sangat besar')][+(localStorage.getItem('hidro-huruf')||0)])}
   <button type="button" class="shi mi" data-ui="kontras" role="switch" aria-checked="${document.documentElement.classList.contains('kontras')}"><i class="mic">${SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17A8.5 8.5 0 0 0 12 3.5Z" fill="currentColor"/>',20)}</i><span class="mtx"><b>${T('Kontras tinggi')}</b><span>${T('Teks dan garis lebih tegas, mudah dibaca')}</span></span><i class="msw${document.documentElement.classList.contains('kontras')?' on':''}" aria-hidden="true"></i></button>
   <button type="button" class="shi mi" data-ui="rapi" role="switch" aria-checked="${document.documentElement.classList.contains('rapi')}"><i class="mic">${SVG('<rect x="3.5" y="4" width="17" height="6" rx="1.5"/><rect x="3.5" y="13" width="7.5" height="7" rx="1.5"/><rect x="13" y="13" width="7.5" height="7" rx="1.5"/>',20)}</i><span class="mtx"><b>${T('Tampilan bersih')}</b><span>${T('Kartu datar, kepala langkah ringkas, nilai utama tampil di subbab yang diringkas')}</span></span><i class="msw${document.documentElement.classList.contains('rapi')?' on':''}" aria-hidden="true"></i></button>
   ${mIt('data-ui="lang"','lang',T('Bahasa')+' · Language',esc(window.HidroI18n?HidroI18n.name():''))}
   ${window.HidroCuaca&&cu!==undefined?`<button type="button" class="shi mi" data-ui="wx" role="switch" aria-checked="${HidroCuaca.state()==='on'}"><i class="mic">${SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',20)}</i><span class="mtx"><b>${T('Cuaca dan suhu di kop')}</b><span>${T('Memakai lokasi (GPS) hanya untuk cuaca')}</span></span><i class="msw${HidroCuaca.state()==='on'?' on':''}" aria-hidden="true"></i></button>`:''}`)}
  ${grp(T('Aplikasi'),`${window.HidroUpdate?mIt('data-ui="upd"','upd',T(HidroUpdate.web?'Cek versi website':'Cek pembaruan aplikasi'),'<span id="vlok">…</span>')+(HidroUpdate.web?mIt('data-ui="apk"','unduh',T('Unduh aplikasi Android'),T('Berkas APK Android')):''):''}
   ${window.HidroAsisten?mIt('data-ui="asisten"','ai',T('Asisten AI'),HidroAsisten.aktif()?HidroAsisten.subJudul():T('Segera hadir · menunggu dukungan donatur')):''}
   ${window.HidroAIFab?(()=>{const on=HidroAIFab.nyala();return `<button type="button" class="shi mi" data-ui="aifab" role="switch" aria-checked="${on}"><i class="mic">${SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z"/>',20)}</i><span class="mtx"><b>${T('Tombol Asisten melayang')}</b><span>${T('Tombol AI bundar di layar; geser untuk memindahkan')}</span></span><i class="msw${on?' on':''}" aria-hidden="true"></i></button>`})():''}
   ${window.HidroSimpananPeta?mIt('data-ui="simpanan"','simpan',T('Simpanan peta'),'<span id="spuk">…</span>'):''}
   ${window.HidroKenal?mIt('data-ui="kenal"','about',T('Pengenalan aplikasi'),T('Keunggulan, petunjuk singkat, dan pembaruan fitur')):''}
   ${window.HidroFitur&&HidroFitur.modul?mIt('data-ui="fitur"','about',T('Fitur yang tersedia'),T('{n} modul, {m} fitur',{n:HidroFitur.modul.length,m:HidroFitur.modul.reduce((a,x)=>a+x.items.length,0)})):''}
   ${mIt('data-ui="about"','about',T('Tentang aplikasi'),T('Penyusun dan kontak'))}`)}
  ${cu?grp(T('Akun'),`${window.HidroKode?HidroKode.menu():''}${mIt('data-ui="akkeluar"','keluar',T('Keluar akun'),esc(cu.email))}
   ${mIt('data-ui="akhapus"','trash',T('Hapus akun'),T('Hapus akun beserta semua pekerjaan dan data'))}`.replace(/class="shi mi" data-ui="akhapus"/,'class="shi mi mhps" data-ui="akhapus"')):''}`}
// peta, elevasi, dan hitungan banjir terakhir yang tersimpan di perangkat (simpanan-peta.js)
const spMB=n=>(n/1e6).toLocaleString(window.HidroI18n?HidroI18n.locale():'id-ID',{maximumFractionDigits:n<1e7?1:0})+' MB';
function simpananTulis(){const e=document.getElementById('spuk');if(e)HidroSimpananPeta.ukuran().then(u=>{e.textContent=u.ada?T('{n} di perangkat ini',{n:spMB(u.semua)}):T('Tidak tersedia di peramban ini')})}
async function simpananSheet(pesan,berhasil){const u=await HidroSimpananPeta.ukuran(),b=(t,k)=>`<div class="abr"><span>${t}</span><b>${T('{n} dari {m}',{n:spMB(u[k]),m:spMB(u.batas[k])})}</b></div>`;
 sheet(`<h3 class="mhd">${T('Simpanan peta')}</h3><div class="akx"><p class="aktx">${T('Yang pernah dibuka di kartu 10.4 dan 10.5 disimpan di perangkat ini, jadi tidak diunduh lagi. Bila penuh, yang paling lama tidak dipakai dihapus.')}</p>
  ${u.ada?`<div class="abl">${b(T('Peta dasar'),'peta')}${b(T('Elevasi dan tutupan lahan'),'medan')}${b(T('Hitungan banjir terakhir'),'hasil')}</div>`:''}
  <p class="aktx tsm">${T('Mengosongkan simpanan tidak menghapus Pekerjaan Anda.')}</p><div id="spmsg" class="pfmsg${berhasil?' ok':''}" role="status">${pesan||(u.ada?'':T('Tidak tersedia di peramban ini'))}</div>
  <div class="akbt"><button type="button" class="akno" data-ui="close">${T('Tutup')}</button><button type="button" class="pfsv" data-ui="simpanankosong" ${u.semua?'':'disabled'}>${T('Kosongkan')}</button></div></div>`)}
function keluarSheet(){const cu=window.HidroCloud&&HidroCloud.user();if(!cu)return;
 sheet(`<h3 class="mhd">${T('Keluar akun?')}</h3><div class="akx"><p class="aktx">${T('Pekerjaan Anda tetap tersimpan di cloud dan muncul lagi saat Anda masuk dengan akun ini.')}</p>
  <div id="akmsg" class="pfmsg" role="status"></div><div class="akbt"><button type="button" class="akno" data-ui="close">${T('Batal')}</button><button type="button" class="pfsv" data-ui="akkeluarok">${T('Keluar')}</button></div></div>`)}
function hapusSheet(){const cu=window.HidroCloud&&HidroCloud.user();if(!cu)return;
 sheet(`<h3 class="mhd akmr">${T('Hapus akun?')}</h3><div class="akx"><p class="aktx">${T('Tindakan ini permanen dan tidak dapat dibatalkan. Yang akan dihapus:')}</p>
  <ul class="akls"><li>${T('Semua pekerjaan dan berkas di HP ini dan di cloud')}</li><li>${T('Publikasi Anda beserta suka dan komentarnya')}</li><li>${T('Grup kerja milik Anda (anggota lain ikut kehilangan akses); dari grup orang lain Anda keluar')}</li><li>${T('Pesan chat yang Anda kirim')}</li><li>${T('Profil, foto, nomor WhatsApp, dan akun login {e}',{e:esc(cu.email)})}</li></ul>
  <p class="aktx tsm">${T('Nama dan email disimpan sebagai catatan akun terhapus yang hanya dilihat admin aplikasi.')}</p>
  ${HidroCloud.google&&HidroCloud.google.saja()?`<p class="aktx tsm">${T('Setelah menekan tombol hapus, pilih akun Google Anda untuk memastikan.')}</p>`:`<label class="pfl">${T('Ketik kata sandi untuk memastikan')}<input id="akpw" type="password" autocomplete="current-password" minlength="6"></label>`}
  <label class="gck akck"><input type="checkbox" id="akya"> ${T('Saya paham semua data akan hilang permanen')}</label>
  <div id="akmsg" class="pfmsg" role="status"></div><div class="akbt"><button type="button" class="akno" data-ui="close">${T('Batal')}</button><button type="button" class="akhp" data-ui="akhapusok" disabled>${T('Hapus akun permanen')}</button></div></div>`)}
document.addEventListener('input',e=>{if(e.target.id!=='akpw'&&e.target.id!=='akya')return;const pw=document.getElementById('akpw'),ya=document.getElementById('akya'),b=document.querySelector('[data-ui="akhapusok"]');if(b)b.disabled=!((!pw||pw.value.length>=6)&&ya&&ya.checked)});
document.addEventListener('change',e=>{if(e.target.id==='akya')e.target.dispatchEvent(new Event('input',{bubbles:true}))});
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-ui="akkeluar"],[data-ui="akhapus"],[data-ui="akkeluarok"],[data-ui="akhapusok"]');if(!t)return;const a=t.dataset.ui;
 const m=x=>{const el=document.getElementById('akmsg');if(el){el.className='pfmsg ok';el.textContent=x}},er=x=>{const el=document.getElementById('akmsg');if(el){el.className='pfmsg';el.textContent=x}};
 if(a==='akkeluar')return keluarSheet();if(a==='akhapus')return hapusSheet();
 const bs=[...document.querySelectorAll('#sheet .akbt button')];bs.forEach(b=>b.disabled=true);
 try{if(a==='akkeluarok'){const r=await HidroCloud.keluar(m);if(r){er(r);bs.forEach(b=>b.disabled=false)}return}
  if(a==='akhapusok'){await HidroCloud.hapusAkun((document.getElementById('akpw')||{}).value||'',m);return}}
 catch(err){const c=err&&err.code;er(c==='auth/invalid-credential'||c==='auth/wrong-password'?T('Kata sandi salah.'):c==='auth/user-mismatch'?T('Pilih akun Google {e}.',{e:(HidroCloud.user()||{}).email||''}):c==='auth/too-many-requests'?T('Terlalu banyak percobaan. Tunggu beberapa menit.'):c==='auth/network-request-failed'?T('Tidak ada koneksi internet.'):T('Gagal: {e}',{e:(err&&(err.message||c))||''}));bs.forEach(b=>b.disabled=false);const b=document.querySelector('[data-ui="akhapusok"]');if(b)b.disabled=false}});
const PF=()=>window.HidroCloud&&HidroCloud.profil?HidroCloud.profil():null;
// avatar: foto profil, atau huruf awal nama/email bila belum ada foto
function AVA(pf,cu,sz){pf=pf||{};const n=pf.nama||(cu&&cu.email)||'?';return pf.foto?`<img class="ava" src="${esc(pf.foto)}" alt="" width="${sz}" height="${sz}">`:`<span class="ava avi" style="--s:${sz}px">${esc(n.trim()[0].toUpperCase())}</span>`}
const pCard=cu=>{const pf=PF()||{};return `<button type="button" class="pcard" data-ui="profil">${AVA(pf,cu,56)}<span class="pct"><b>${esc(pf.nama||T('Tambahkan nama'))}</b><span>${esc(cu.email)}</span></span><span class="pced">${T('Ubah profil')}${SVG(MI.chev,16)}</span></button>`};
function setSheet(){const cu=window.HidroCloud&&window.HidroCloud.user&&window.HidroCloud.user();sheet(`<h3 class="mhd">${T('Setelan')}</h3>${cu?pCard(cu):''}${setGroups(cu)}`)}
// ---------- profil: nama + foto (galeri atau kamera), dikompres sebelum ke cloud ----------
const FOTO_PX=320,FOTO_Q=.82,FOTO_MAKS=60*1024;
async function kompres(file){let src;try{src=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(_){src=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(T('Berkas bukan gambar.')));i.src=URL.createObjectURL(file)})}
 const w=src.width,h=src.height,m=Math.min(w,h);if(!m)throw new Error(T('Berkas bukan gambar.'));
 // potong persegi di tengah, perkecil bertahap (separuh demi separuh) agar tetap tajam
 let c=document.createElement('canvas'),cur=m;c.width=c.height=m;let x=c.getContext('2d');x.drawImage(src,(w-m)/2,(h-m)/2,m,m,0,0,m,m);
 while(cur/2>=FOTO_PX){const n=document.createElement('canvas');n.width=n.height=Math.round(cur/2);const nx=n.getContext('2d');nx.imageSmoothingQuality='high';nx.drawImage(c,0,0,n.width,n.height);c=n;cur=n.width}
 const o=document.createElement('canvas'),S=Math.min(FOTO_PX,cur);o.width=o.height=S;const ox=o.getContext('2d');ox.imageSmoothingQuality='high';ox.fillStyle='#fff';ox.fillRect(0,0,S,S);ox.drawImage(c,0,0,S,S);
 let q=FOTO_Q,url=o.toDataURL('image/jpeg',q);while(url.length*.75>FOTO_MAKS&&q>.5){q-=.08;url=o.toDataURL('image/jpeg',q)}
 return {url,px:S,kb:Math.round(url.length*.75/1024),asli:Math.round(file.size/1024)}}
let pfBaru=null;
function profilSheet(){const cu=window.HidroCloud&&HidroCloud.user&&HidroCloud.user();if(!cu)return;const pf=Object.assign({},PF()||{});pfBaru=null;
 const cam='<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',gal='<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>';
 sheet(`<h3 class="mhd">${T('Profil')}</h3><div class="pfx"><div class="pfa" id="pfa">${AVA(pf,cu,104)}</div>
  <div class="pfb"><label class="pfbt">${SVG(gal,20)}<span>${T('Galeri')}</span><input type="file" id="pfgal" accept="image/*" hidden></label>
  <label class="pfbt">${SVG(cam,20)}<span>${T('Kamera')}</span><input type="file" id="pfcam" accept="image/*" capture="user" hidden></label></div>
  ${pf.foto?`<button type="button" class="pfdel" data-ui="pfdel">${T('Hapus foto')}</button>`:''}<p class="pfinfo" id="pfinfo">${T('Foto otomatis dipotong persegi dan dikompres sebelum disimpan.')}</p>
  ${(()=>{const b=HidroCloud.namaBebas?HidroCloud.namaBebas():0,kunci=b>Date.now();return `<label class="pfl">${T('Nama profil')}<input id="pfnm" type="text" autocomplete="nickname" autocapitalize="words" maxlength="${Math.max(HidroCloud.NAMA_MAKS,String(pf.nama||'').length)}" value="${esc(pf.nama||'')}" placeholder="${T('nama Anda')}"${kunci?' disabled':''}><small class="gnote${kunci?' pfkunci':''}">${kunci?T('Nama sudah diganti bulan ini. Bisa diganti lagi mulai {t}.',{t:new Date(b).toLocaleDateString(window.HidroI18n?HidroI18n.locale():'id-ID',{day:'numeric',month:'long',year:'numeric'})}):T('Maksimal 25 karakter. Nama hanya bisa diganti 1 kali dalam 30 hari.')}</small></label>`})()}
  ${(()=>{const w=HidroCloud.profilWajib&&HidroCloud.profilWajib(),bt=w?' <em class="pfwj">*</em>':'',th=new Date().getFullYear();
   return `<div class="pfak"${w&&!HidroCloud.profilLengkap()?' data-kurang="1"':''}><p class="pfakh">${T('Data akademik')}${w?` <small>${T('wajib diisi')}</small>`:''}</p>
   <label class="pfl"><span>${T('Jurusan')}${bt}</span><input id="pfjr" type="text" maxlength="60" autocapitalize="words" value="${esc(pf.jurusan||'')}" placeholder="${T('contoh: Teknik Sipil')}"></label>
   <label class="pfl"><span>${T('Universitas asal')}${bt}</span><input id="pfun" type="text" maxlength="80" autocapitalize="words" value="${esc(pf.univ||'')}" placeholder="${T('contoh: Universitas Pattimura')}"></label>
   <label class="pfl"><span>${T('Angkatan kuliah')}${bt}</span><input id="pfag" type="number" inputmode="numeric" min="1960" max="${th}" step="1" value="${esc(pf.angkatan||'')}" placeholder="${th-4}"></label></div>`})()}
  <label class="pfl">${T('Nama lengkap')}<input id="pfnl" type="text" autocomplete="name" autocapitalize="words" maxlength="80" value="${esc(pf.namaLengkap||'')}" placeholder="${T('contoh: Galih Teja Mukti')}"><small class="gnote">${T('Tampil di kartu pekerjaan dan sebagai nama pembuat. Nama profil tetap dipakai di Ruang chat.')}</small></label>
  <label class="pfl">${T('Email')}<input type="email" value="${esc(cu.email)}" disabled></label>
  <label class="pfl">${T('Nomor WhatsApp')}<input id="pfwa" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" value="${esc(pf.wa||'')}" placeholder="08xx xxxx xxxx"><small class="gnote">${T('Hanya Anda dan admin aplikasi yang dapat melihat nomor ini.')}</small></label>
  <p class="pfid">${T('ID akun')}: <span>${esc(cu.uid)}</span></p>
  <div id="pfmsg" class="pfmsg" role="status"></div><button type="button" class="pfsv" data-ui="pfsave">${T('Simpan profil')}</button></div>`)}
document.addEventListener('change',async e=>{const t=e.target;if(!t||(t.id!=='pfgal'&&t.id!=='pfcam')||!t.files||!t.files[0])return;const f=t.files[0];t.value='';const info=document.getElementById('pfinfo');if(info)info.textContent=T('Mengompres foto…');
 try{const r=await kompres(f);pfBaru=r.url;const a=document.getElementById('pfa');if(a)a.innerHTML=`<img class="ava" src="${r.url}" alt="" width="104" height="104">`;
  if(info)info.textContent=T('Foto dikompres: {a} KB → {b} KB ({p}×{p} px). Ketuk Simpan profil.',{a:r.asli.toLocaleString(),b:r.kb,p:r.px})}
 catch(err){if(info)info.textContent=T('Gagal membaca foto: {e}',{e:err.message})}});
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-ui="profil"],[data-ui="pfsave"],[data-ui="pfdel"]');if(!t)return;const a=t.dataset.ui;
 if(a==='profil')return profilSheet();
 if(a==='pfdel'){pfBaru='';const cu=HidroCloud.user();const n=document.getElementById('pfnm');document.getElementById('pfa').innerHTML=AVA({nama:n?n.value:''},cu,104);t.remove();const i=document.getElementById('pfinfo');if(i)i.textContent=T('Foto akan dihapus. Ketuk Simpan profil.');return}
 const nm=(document.getElementById('pfnm').value||'').trim().replace(/\s+/g,' '),msg=document.getElementById('pfmsg');
 if(nm.length<2){msg.textContent=T('Nama lengkap wajib diisi.');return}
 const nmLama=(HidroCloud.profil()||{}).nama||'',nmGanti=nm!==nmLama;if(nmGanti&&nm.length>HidroCloud.NAMA_MAKS){msg.textContent=T('Nama profil maksimal 25 karakter.');return}
 const waIn=((document.getElementById('pfwa')||{}).value||'').trim(),wa=waIn?HidroCloud.normWa(waIn):'';if(waIn&&!wa){msg.textContent=T('Nomor WhatsApp belum benar. Contoh: 0812 3456 7890.');return}
 const jr=((document.getElementById('pfjr')||{}).value||'').trim().replace(/\s+/g,' '),un=((document.getElementById('pfun')||{}).value||'').trim().replace(/\s+/g,' '),ag=((document.getElementById('pfag')||{}).value||'').trim(),th=new Date().getFullYear(),wj=HidroCloud.profilWajib&&HidroCloud.profilWajib();
 if(wj&&jr.length<2){msg.textContent=T('Jurusan wajib diisi.');return}if(wj&&un.length<2){msg.textContent=T('Universitas asal wajib diisi.');return}
 if((wj||ag)&&!(/^\d{4}$/.test(ag)&&+ag>=1960&&+ag<=th)){msg.textContent=T('Angkatan kuliah diisi tahun masuk, contoh {t}.',{t:th-4});return}
 t.disabled=true;msg.className='pfmsg';msg.textContent=T('Menyimpan…');const nl=((document.getElementById('pfnl')||{}).value||'').trim().replace(/\s+/g,' ').slice(0,80);const v={nama:nm,wa,namaGanti:nmGanti,jurusan:jr,univ:un,angkatan:ag,namaLengkap:nl};if(pfBaru!==null)v.foto=pfBaru;
 try{await HidroCloud.simpanProfil(v);msg.className='pfmsg ok';msg.textContent=T('Profil tersimpan.');setTimeout(closeSheet,700)}catch(err){msg.textContent=T('Gagal menyimpan: {e}',{e:err.code||err.message})}finally{t.disabled=false}});
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('#sheet [data-ui="bio"]');if(!t||t.disabled)return;const B=HidroCloud.bio,st=document.getElementById('biost');
 try{const v=await B.set(!B.on());t.setAttribute('aria-checked',v);t.querySelector('.msw').classList.toggle('on',v);st.textContent=v?T('Aktif · dipakai saat aplikasi terkunci'):T('Nonaktif · ketuk untuk mengaktifkan')}
 catch(err){st.textContent=String(err&&err.message||'').includes('ancel')?T('Dibatalkan.'):(err.message||T('Verifikasi gagal atau dibatalkan. Coba lagi.'))}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#sheet [data-ui="sandi"]');if(!t)return;const v=HidroCloud.sandi.set(!HidroCloud.sandi.on());t.setAttribute('aria-checked',v);t.querySelector('.msw').classList.toggle('on',v)});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#sheet [data-ui="wx"]');if(!t)return;const W=window.HidroCuaca,on=W.state()==='on';
 if(on){W.matikan();t.setAttribute('aria-checked','false');t.querySelector('.msw').classList.remove('on')}else{t.setAttribute('aria-checked','true');t.querySelector('.msw').classList.add('on');closeSheet();W.nyalakan()}});
document.addEventListener('hidro-profil',()=>{if(document.documentElement.classList.contains('home'))renderHome()});
function menuSheet(){const p=P(),cur=p.current(),cu=window.HidroCloud&&window.HidroCloud.user&&window.HidroCloud.user();
 sheet(`<h3 class="mhd">${esc(cur?cur.name:T('Mode contoh'))}</h3>
  ${grp(T('Proyek'),`${cur?mIt('data-ui="info"','info',T('Info proyek'),esc([cur.meta&&cur.meta.prov,cur.meta&&cur.meta.crs].filter(Boolean).join(' · ')||T('Deskripsi, lokasi, pembuat, koordinat'))):''}
   ${window.HidroGlobe?mIt('data-ui="globe"','lang',T('Peta DAS 2D/3D'),T('Peta layar penuh: lapisan, info objek, legenda, 3D, dan simpan gambar')):''}
   ${mIt('data-pj="new"','plus',T('Proyek baru'),T('Mulai DAS atau kegiatan lain'))}
   ${mIt('data-pj="saveas"','copy',cur?T('Simpan sebagai salinan'):T('Simpan contoh sebagai proyek'),T('Duplikat isian dan berkas saat ini'))}
   ${cur?mIt('data-pj="export"','out',T('Ekspor proyek'),T('Berkas .hidro untuk cadangan atau dikirim')):''}
   ${cur?mIt('data-pj="del"','trash',T('Hapus proyek'),T('Permanen, tidak dapat dipulihkan')).replace('class="shi mi"','class="shi mi mdel"'):''}
   ${mIt('data-ui="home"','grid',T('Semua proyek'),T('Kembali ke beranda'))}`)}
  ${cur?grp(T('Kerja bersama'),(window.HidroBersama?HidroBersama.menu(cur):'')+(window.HidroPublik?HidroPublik.menu(cur):'')):''}
  ${setGroups(cu)}`)}
const opt=(on,a,left,t,sub)=>`<button type="button" class="shi mi${on?' on':''}" data-ui="${a}">${left}<span class="mtx"><b>${t}</b>${sub?`<span>${sub}</span>`:''}</span><i class="mck">${on?SVG(MI.check,18):''}</i></button>`;
function tabSheet(){const TB=tabs(),on=TB.findIndex(b=>b.classList.contains('on'));
 sheet(`<h3>${T('Semua langkah analisa')}</h3><div class="shg">${TB.map((b,i)=>`<button type="button" class="shtab${i===on?' on':''}" data-tab="${i}">${b.querySelector('svg')?b.querySelector('svg').outerHTML:''}<span>${esc(b.textContent.trim())}</span></button>`).join('')}</div>`)}
function fzSheet(){const c=+(localStorage.getItem('hidro-huruf')||0);sheet(`<h3 class="mhd">${T('Ukuran huruf')}</h3><div class="mgl">${[T('Normal'),T('Besar'),T('Sangat besar')].map((n,k)=>opt(k===c,'fz:'+k,`<i class="mic maa" style="font-size:${[15,18,21][k]}px">Aa</i>`,n,['100%','112%','125%'][k])).join('')}</div>`)}
function fzApply(){const c=+(localStorage.getItem('hidro-huruf')||0);document.documentElement.classList.remove('fz1','fz2');if(c)document.documentElement.classList.add('fz'+c);pasKotak()}
fzApply();
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-luar]');if(!a)return;e.preventDefault();const u=a.href;if(window.HidroNoLock)window.HidroNoLock();const c=window.Capacitor,br=c&&c.registerPlugin?c.registerPlugin('Browser'):null;try{if(br&&c.isNativePlatform())br.open({url:u});else window.open(u,'_blank','noopener')}catch(_){location.href=u}});
// daftar fitur per modul, dari satu sumber (fitur.js), teks diterjemahkan lewat T()
function fiturSheet(){const M=window.HidroFitur.modul;
 sheet(`<h3 class="mhd">${T('Fitur yang tersedia')}</h3><p class="ftsub">${T('Semua fitur di bawah ini sudah bisa dipakai di versi ini.')}</p><div class="ftl">${M.map(m=>`<section class="ftm"><h4><i class="ftn" aria-hidden="true">${m.n||'★'}</i>${esc(T(m.t))}</h4><ul>${m.items.map(x=>`<li>${esc(T(x))}</li>`).join('')}</ul></section>`).join('')}</div>`)}
function aboutSheet(){const row=(k,v)=>`<div class="abr"><span>${k}</span><b>${v}</b></div>`;
 sheet(`<div class="abh"><div class="glogo">${LOGO(34)}</div><h3>${T('Hidrologi Nusantara')}</h3><p class="gtag">${T('Analisa Hujan dan Banjir')}</p><span id="abv">…</span></div>
 <div class="abl">${row(T('Penyusun'),'Galih Teja Mukti')}<div class="abr"><span>LinkedIn</span><b><a href="https://www.linkedin.com/in/galih-teja-mukti-049829228" data-luar="1" class="ablk">${T('Lihat profil saya')} ↗</a></b></div>${row(T('Deskripsi'),T('Aplikasi dibuat untuk hidrologi engineer dapat melakukan analisa hidrologi dengan mudah.'))}${window.HIDRO_PENYUSUN&&HIDRO_PENYUSUN.uid&&window.HidroPesan&&!(window.HidroCloud&&HidroCloud.user()&&HidroCloud.user().uid===HIDRO_PENYUSUN.uid)?`<div class="abr"><span>${T('Hubungi penyusun')}</span><button type="button" class="tbs pri" data-ui="penyusun">${T('Chat penyusun')}</button></div>`:row(T('Hubungi penyusun'),T('Chat penyusun segera tersedia'))}<div class="abr"><span>${T('Aturan penggunaan')}</span><b><a href="${HidroI18n.syarat()}" data-luar="1" class="ablk">${T('Syarat dan Ketentuan')} ↗</a></b></div>${HidroSumber.html()}<p class="abatr">${T('Robot Android dibuat dan dibagikan oleh Google, dipakai sesuai lisensi Creative Commons Atribusi 3.0. Android adalah merek dagang Google LLC.')}</p></div>`);
 if(window.HidroUpdate)HidroUpdate.keterangan(document.getElementById('abv'))}
function temaSheet(){const c=window.HidroTema?HidroTema.get():'sistem';const pv=k=>`<i class="tpv tpv-${k}"><i></i><i></i><i></i></i>`;sheet(`<h3 class="mhd">${T('Tema')}</h3><div class="tgrid">${[['cerah',T('Cerah')],['gelap',T('Gelap')],['sistem',T('Ikuti sistem')]].map(([k,n])=>`<button type="button" class="tcard${k===c?' on':''}" data-ui="tema:${k}">${pv(k)}<b>${n}</b></button>`).join('')}</div>`)}
function langSheet(){const I=window.HidroI18n,cd={id:'ID',en:'EN',zh:'中',ja:'日'};sheet(`<h3 class="mhd">${T('Bahasa')} · Language</h3><div class="mgl">${I.list().map(([k,n])=>opt(k===I.lang,'lang:'+k,`<i class="mic mcd">${cd[k]}</i>`,n,'')).join('')}</div>`)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-ui],[data-tab],#sheet .shi');if(!t)return;
 if(t.matches('#sheet .shi')&&t.dataset.ui!=='bio'&&t.dataset.ui!=='wx'&&t.dataset.ui!=='kontras'&&t.dataset.ui!=='rapi'&&t.dataset.ui!=='aifab')closeSheet();
 const a=t.dataset.ui;if(a==='close')return closeSheet();if(a==='menu'||a==='set'){a==='set'?setSheet():menuSheet();if(window.HidroUpdate)HidroUpdate.keterangan(document.getElementById('vlok'));simpananTulis();return}
 if(a==='apk'){closeSheet();window.HidroUpdate.apkUrl().then(u=>{if(u)window.open(u,'_blank','noopener');else HidroDialog.kabar(T('Tautan APK belum tersedia.'))});return}if(a==='upd'){closeSheet();window.HidroUpdate.check(true).then(r=>{if(r&&r.none)HidroDialog.kabar(T('Aplikasi sudah versi terbaru ({v}).',{v:r.local.version}));else if(r&&r.error)HidroDialog.kabar(T('Tidak bisa cek pembaruan: {e}',{e:r.error}))});return}if(a==='tabs')return tabSheet();
 if(a==='lang')return langSheet();
 if(a==='fz')return fzSheet();
 if(a==='kunci')return kunciSheet();
 if(a==='simpanan')return simpananSheet();
 if(a==='simpanankosong'){t.disabled=true;HidroSimpananPeta.kosongkan().then(ok=>simpananSheet(ok?T('Simpanan sudah dikosongkan.'):T('Simpanan belum bisa dikosongkan. Coba lagi.'),ok));return}
 if(a&&a.startsWith('kunci:')){HidroCloud.kunci.set(a.slice(6)===''?null:a.slice(6));closeSheet();return}
 if(a==='aifab'){const on=!HidroAIFab.nyala();HidroAIFab.set(on);if(on)HidroAIFab.reset();t.setAttribute('aria-checked',on);const m=t.querySelector('.msw');if(m)m.classList.toggle('on',on);return}
 if(a==='rapi'){const on=document.documentElement.classList.toggle('rapi');localStorage.setItem('hidro-rapi',on?'1':'0');t.setAttribute('aria-checked',on);const m=t.querySelector('.msw');if(m)m.classList.toggle('on',on);try{flowShow(FCUR)}catch(_){}return}
 if(a==='kontras'){const on=document.documentElement.classList.toggle('kontras');localStorage.setItem('hidro-kontras',on?'1':'0');t.setAttribute('aria-checked',on);const m=t.querySelector('.msw');if(m)m.classList.toggle('on',on);return}
 if(a==='kenal'){closeSheet();return HidroKenal.buka()}
 if(a==='about')return aboutSheet();if(a==='fitur')return fiturSheet();
 if(a==='tema')return temaSheet();
 if(a&&a.startsWith('tema:')){window.HidroTema.set(a.slice(5));closeSheet();return}
 if(a&&a.startsWith('fz:')){localStorage.setItem('hidro-huruf',a.slice(3));fzApply();closeSheet();return}
 if(a&&a.startsWith('lang:')){closeSheet();window.HidroI18n.set(a.slice(5));return}
 if(a==='home'){closeSheet();P().open(null);return}
 if(a==='info'){closeSheet();window.HidroUI.editForm(P().current());return}
 if('tab' in t.dataset){closeSheet();const b=tabs()[+t.dataset.tab];if(b){b.click();window.scrollTo({top:0,behavior:'smooth'})}}});

// ---------- navigasi bawah ----------
// label menu bawah: versi pendek agar keenam kolom sama lebar dan tidak terpotong
const NAVS={en:{Hujan:'Rain',Hidrograf:'Hydro'},zh:{},ja:{Hidrograf:'流量'}};
// label pendek tombol Lainnya saat tab 6–12 terbuka: di layar 360 px satu tombol hanya muat ±54 px (nama panjang terpotong "Penelu…")
const NAVLAIN={id:{5:'Analisis',6:'Kalibrasi',7:'Waduk',8:'Debit',9:'Peta',10:'Export',11:'Readme'},en:{5:'Advanced',6:'Calibrate',7:'Reservoir',8:'Flow',9:'Map',10:'Export',11:'Readme'},
 zh:{5:'进阶分析',6:'率定',7:'水库',8:'保证流量',9:'地图',10:'导出',11:'说明'},ja:{5:'詳細解析',6:'検証',7:'貯水池',8:'確保流量',9:'地図',10:'出力',11:'説明'}};
const NAVL=l=>{const k=window.HidroI18n?HidroI18n.lang:'id';return (NAVS[k]&&NAVS[k][l])||T(l)};
function bottomNav(){let n=document.getElementById('bnav');if(!n){n=document.createElement('nav');n.id='bnav';n.setAttribute('aria-label',T('Navigasi utama'));document.body.appendChild(n)}
 const TB=tabs();if(!TB.length)return;const on=TB.findIndex(b=>b.classList.contains('on'));const inMain=MAIN.some(m=>m[0]===on);
 n.innerHTML=MAIN.map(([i,l])=>{const b=TB[i],svg=b&&b.querySelector('svg')?b.querySelector('svg').outerHTML:'';return `<button type="button" data-tab="${i}" class="${i===on?'on':''}${i<on?' done':''}" ${i===on?'aria-current="step"':''}><b class="bni">${svg}<i>${i+1}</i></b><span>${esc(NAVL(l))}</span>${NAVL(l)!==T(l)?`<span class="vh">: ${esc(T(l))}</span>`:''}</button>`}).join('')+
  `<button type="button" data-ui="tabs" class="${inMain?'':'on'}"><b class="bni">${SVG(IC.grid)}</b>${(()=>{if(inMain||on<0)return `<span>${T('Lainnya')}</span>`;const pj=(TB[on].textContent||'').replace(/^\d+\.\s*/,'').trim(),k=window.HidroI18n?HidroI18n.lang:'id',pd=(NAVLAIN[k]||{})[on]||pj.split(' ')[0];return `<span>${esc(pd)}</span>${pd!==pj?`<span class="vh">: ${esc(pj)}</span>`:''}`})()}</button>`}
const nv=()=>document.getElementById('nv');
function watch(){const n=nv();if(!n){setTimeout(watch,200);return}bottomNav();new MutationObserver(bottomNav).observe(n,{subtree:true,attributes:true,attributeFilter:['class'],childList:true})}
window.HidroUI=Object.assign(window.HidroUI||{},{sheet,closeSheet});
watch();topbar();renderHome();
window.addEventListener('scroll',()=>{const b=document.getElementById('pjbar');if(b)b.classList.toggle('scrolled',scrollY>40)},{passive:true});
})();

