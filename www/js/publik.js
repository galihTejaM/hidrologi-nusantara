// ===== Ruang publikasi: bagikan ringkasan hasil pekerjaan, bandingkan antar-DAS =====
// Yang dipublikasikan hanya ringkasan angka (karakteristik DAS, statistik hujan, hujan rencana, debit puncak),
// sekitar 2 KB per pekerjaan. Data mentah (berkas GPM, batas DAS, DEM) tidak ikut.
// Firestore: publik/{uid}_{idPekerjaan}; dibaca semua pengguna yang masuk, diubah/ditarik hanya oleh pembuatnya.
import {doc,getDoc,getDocs,setDoc,deleteDoc,collection,query,where,orderBy,limit,serverTimestamp,getCountFromServer,writeBatch} from '../lib/firebase/firebase-firestore.js';
import {kirim as kirimBatas,MAKS} from './batas-kirim.js';

const T=(s,v)=>window.T?window.T(s,v):s,L=()=>window.HidroI18n?HidroI18n.locale():'id-ID';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const adm=()=>!!(window.HidroAdmin&&HidroAdmin.aktif());
const C=()=>window.HidroCloud,P=()=>window.HidroProyek,db=()=>C().db(),me=()=>C()&&C().user&&C().user();
const SVG=(d,w)=>`<svg viewBox="0 0 24 24" width="${w||20}" height="${w||20}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={glob:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',back:'<path d="M15 18l-6-6 6-6"/>',
 pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',ck:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',up:'<path d="M12 19V5M6 11l6-6 6 6"/>'};
const TT=[2,5,10,25,50,100,200,500,1000],WARNA=['var(--c1)','var(--c2)','var(--c3)','var(--c4)'],MAKS_BANDING=4;
const num=v=>{const x=+v;return isFinite(x)?Math.round(x*1e4)/1e4:null};
const fm=(v,d)=>v==null||!isFinite(v)?'–':(+v).toLocaleString(L(),{maximumFractionDigits:d==null?(Math.abs(v)<10?2:Math.abs(v)<100?1:0):d});
function toast(m){let t=document.getElementById('hptoast');if(!t){t=document.createElement('div');t.id='hptoast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),4500)}
const pid=id=>me().uid+'_'+id;

// ---------- ringkasan dari pekerjaan yang terbuka ----------
function ringkasan(cur){
 const H=typeof LAST!=='undefined'?LAST:null,RR=typeof R!=='undefined'?R:null;
 if(window.HidroKosong&&HidroKosong.blok())throw new Error(T('Impor data hujan GPM dulu (langkah 1 Data) agar ada hasil untuk dipublikasikan.'));
 if(!H||!isFinite(H.mS))throw new Error(T('Selesaikan langkah 5 (hidrograf banjir) dulu agar ada hasil untuk dipublikasikan.'));
 const am=(RR&&RR.am)||[],yr=(RR&&RR.years)||[],dist=RR&&Array.isArray(RR[H.met])?RR[H.met]:null;
 // hujan rencana langkah 4 untuk distribusi terpilih (fungsi pq aplikasi; cadangan: larik R[met])
 const P=TT.map(t=>{const i=RR&&RR.T?RR.T.indexOf(t):-1;if(i<0)return null;try{if(typeof pq==='function'){const v=pq(H.met,i);if(isFinite(v))return num(v)}}catch(_){}return dist?num(dist[i]):null});
 const mt=cur.meta||{},pf=(C().profil&&C().profil())||{},u=me();
 // data masukan: jumlah titik GPM, stasiun hujan yang dipakai (tidak dimatikan di langkah 2), koordinat outlet
 let gpm=null,st=[],bias=false,outlet=null;
 try{if(typeof GPMALL!=='undefined'&&GPMALL)gpm=GPMALL.length}catch(_){}
 try{if(typeof GSALL!=='undefined'&&GSALL)st=GSALL.filter(s=>!(typeof BC!=='undefined'&&BC.off&&BC.off[s.name])).map(s=>String(s.name).slice(0,60)).slice(0,30)}catch(_){}
 try{bias=typeof okCF==='function'&&!!okCF()}catch(_){}
 // koreksi bias: kode metode (label diterjemahkan saat tampil), koefisien efektif, status validitas
 try{if(bias){let st='';try{const v=validity();st=v?String(v.st):''}catch(_){}bias={m:String(BC.meth||''),bl:typeof monthlyOn==='function'&&monthlyOn()?1:0,ek:BC.meth==='qm'?String(BC.qmEkor||'p100'):'',k:num(CF.glob),st}}}catch(_){}
 // uji data hujan (Modul 1 BTB 2022 Bab 3): jumlah pencilan Grubbs-Beck dan status uji pedoman (trend, stabilitas, independensi)
 let uji=null;try{const g=grubbs(yr.map((y,i)=>[y,am[i]])),U=udTests(am,yr);uji={pc:g?g.up.length+g.dn.length:null,ud:U?!!U.ok:null}}catch(_){}
 const i2=TT.indexOf(2),i100=TT.indexOf(100),r12=P[i2]&&P[i100]?num(P[i100]/P[i2]):null;
 let wil='rata',arf=null,pmp=null,qpmf=null;try{wil=typeof AW!=='undefined'&&AW?String(PG.method||'grid'):'rata'}catch(_){}
 try{arf=num(arfK(0,100))}catch(_){}try{const Q=typeof qAll==='function'?qAll(H):null,pm=Q&&Q.find(q=>q.T==='PMF');if(pm){pmp=num(pm.P);qpmf=num(pm.S)}}catch(_){}
 try{let Nw=typeof RIV!=='undefined'&&RIV?RIV:null;if(!Nw&&typeof PG!=='undefined'&&PG.rivers&&PG.rivers.length&&typeof rivNet==='function')Nw=rivNet();if(Nw&&Nw.out&&Nw.out.v)outlet=[num(Nw.out.v[1]),num(Nw.out.v[0])]}catch(_){}
 return {judul:String(cur.name||'').slice(0,100),pembuat:String(mt.pembuat||pf.namaLengkap||pf.nama||'').slice(0,80),instansi:String(mt.instansi||'').slice(0,120),
  lokasi:String(mt.lokasi||'').slice(0,160),prov:String(mt.prov||'').slice(0,60),tz:String(mt.tz||'').slice(0,10),
  data:{gpm,stasiun:st.length,namaStasiun:st,bias,outlet,crs:String(mt.crs||'').slice(0,20)},
  profil:{nama:String(pf.nama||(u&&u.displayName)||'').slice(0,80),email:String((u&&u.email)||'').slice(0,120)},
  das:{A:num(H.A),L:num(H.L),S:num(H.S),Lc:num(H.Lc),CN:num(H.CN),tc:num(H.tc),Ct:num(H.Ct),Cp:num(H.Cp)},
  hujan:{n:am.length,th0:yr.length?Math.min(...yr):null,th1:yr.length?Math.max(...yr):null,rerata:num(RR&&RR.mean),sd:num(RR&&RR.sd),maks:am.length?num(Math.max(...am)):null,
   tahunan:RR&&RR.monthly?num(RR.monthly.reduce((a,b)=>a+b,0)):null,dist:String((typeof ML!=='undefined'&&ML[H.met])||H.met||'').slice(0,60),T:TT,P,wil,uji,r12,arf},
  banjir:{Tk:H.isPMF?'PMF':num(H.Tk),P24:num(H.P24),scs:num(H.mS),snyder:num(H.mN),itb:num(H.mI),nakayasu:num(H.mK),q:H.A?num(H.mS/H.A):null,pmp,qpmf}}}

// ---------- detail hasil (publik/{id}/detail/isi, dibaca hanya di halaman detail) ----------
// Debit semua kala ulang + PMF untuk 4 HSS, hidrograf tiap kala ulang (langkah 1 jam), volume, waktu puncak,
// statistik dan uji kecocokan distribusi, hujan efektif, pola hujan, dan waktu konsentrasi.
const r1=v=>isFinite(v)?Math.round(v*10)/10:null,r3=v=>isFinite(v)?Math.round(v*1000)/1000:null;
function detailHasil(){const L=typeof LAST!=='undefined'?LAST:null,RR=typeof R!=='undefined'?R:null;if(!L||!L.uhS||!RR)return null;
 const list=RR.T.map((t,i)=>({t,p:pq(L.met,i)*arfK(0,t),cn:L.CN})).filter(o=>isFinite(o.p)&&TT.includes(+o.t)),KH=['S','N','I','K'];
 try{const PP=pmpArea()*arfK(1);if(isFinite(PP))list.push({t:'PMF',p:PP,cn:L.CNp||L.CN})}catch(_){}
 const potong=q=>{const m=Math.max(...q,0);let e=q.length;while(e>1&&q[e-1]<m*0.005)e--;return q.slice(0,e+1).map(r1)};
 const pk=q=>{let m=-1,t=0;q.forEach((v,j)=>{if(v>m){m=v;t=j}});return [r1(m),t]};
 const vol=q=>r3(q.reduce((a,v)=>a+(v||0),0)*3600/1e6);
 const qT=[],hg={};
 list.forEach(o=>{const D=sdBanjir(L,o.p,o.t,KH),{S,N,I,K}=D.q;// model yang sama dengan tab 5
  const [qs,ts]=pk(S),[qn,tn]=pk(N),[qi,ti]=pk(I),[qk,tk]=pk(K);
  qT.push({T:o.t,P:r1(o.p),Pe:r1(D.Pe),cn:r1(o.cn),S:qs,tS:ts,vS:vol(S),N:qn,tN:tn,vN:vol(N),I:qi,tI:ti,vI:vol(I),K:qk,tK:tk,vK:vol(K)});
  hg[String(o.t)]={S:potong(S),N:potong(N),I:potong(I),K:potong(K)}});
 const am=(RR.am||[]).filter(isFinite),n=am.length,m=n?HM.mean(am):NaN,sd=n>1?HM.sd(am):NaN;
 let ck=null;if(n>3&&sd>0){const s4=am.reduce((a,v)=>a+(v-m)**4,0);ck=n*n*s4/((n-1)*(n-2)*(n-3)*sd**4)}
 let uji=[];try{if(n>=5)uji=gof(am).out.map(x=>({nm:String(x.nm).slice(0,60),dm:r3(x.dm),dc:r3(x.dc),sk:!!x.sk,chi:r3(x.chi),cc:r3(x.cc),c2:x.ok2}))}catch(_){}
 let pola='';try{pola=L.hy==='td'||L.hy==='m24'?'Mononobe + ABM':(tpPat(L.hy,L.Td)||{}).nm||String(L.hy)}catch(_){pola=String(L.hy||'')}
 const amc=(document.getElementById('amc')||{}).value||'2';
 // penilaian: HSS yang digunakan, jumlah sub-DAS (0 = DAS utuh), koefisien Creager PMF tiap HSS, jumlah butir Daftar cek [OK, periksa, salah]
 const nilai={hss:window.HidroHss?HidroHss.utama():'S',nsd:L.sd?L.sd.n:0},pm=qT.find(q=>q.T==='PMF');
 try{if(pm&&L.A>0)nilai.cr=Object.fromEntries(KH.map(k=>[k,r1(HidroBendungan.crC(pm[k],L.A))]))}catch(_){}
 try{const B=HidroDaftarCek.butir();if(B.length)nilai.cek=['ok','periksa','salah'].map(s=>B.filter(b=>b.s===s).length)}catch(_){}
 return {v:1,nilai,dt:1,itV:String(L.itV||'1'),dist:String((typeof ML!=='undefined'&&ML[L.met])||L.met||'').slice(0,60),qT,hg,
  stat:{n,mean:r1(m),sd:r1(sd),cv:r3(sd/m),cs:n>2?r3(HM.skew(am)):null,ck:r3(ck),...ujiData(RR)},uji,
  efektif:{CN:r1(L.CN),CNe:r1(L.CNe),amc,ia:0.2,Pe:r1(L.sd?L.PeSd:L.Pe),durasi:(L.ord||[]).length||null,pola:String(pola).slice(0,60),Qb:r1(L.Qb||0),arf:(()=>{try{return r3(arfF(100))}catch(_){return null}})(),f113:(()=>{try{return ARF.f113?1:0}catch(_){return null}})()},
  tc:{nilai:r3(L.tc),metode:String((typeof TCN!=='undefined'&&TCN[L.tcm])||L.tcm||'').slice(0,40),lagSCS:r3(L.tp),TpS:r3(L.TpS),TpN:r3(L.TpN),TpI:r3(L.TpI),TpK:r3(L.TpK)}}}

// uji data hujan untuk halaman detail: tahun pencilan dan uji pedoman (Modul 1 BTB 2022 Bab 3, SNI 2415:2016)
function ujiData(RR){try{const yr=RR.years||[],am=RR.am||[],g=grubbs(yr.map((y,i)=>[y,am[i]])),U=udTests(am,yr);
 return {pc:g?[...g.up.map(p=>({y:p[0],v:r1(p[1]),j:'a'})),...g.dn.map(p=>({y:p[0],v:r1(p[1]),j:'b'}))].slice(0,10):null,ud:U?U.rows.filter(r=>r.pd).map(r=>({g:r.g,ok:!!r.ok})):null,udOk:U?!!U.ok:null}}catch(_){return {}}}

// ---------- terbitkan / perbarui / tarik ----------
// Email profil tidak dibagikan kecuali dicentang (31 Des 2026). Publikasi lama memakai pilihan yang tersimpan: ada email = tetap dicentang.
async function terbitSheet(){const cur=P().current(),u=me();if(!cur||!u)return;let r;
 try{r=ringkasan(cur)}catch(e){return HidroUI.sheet(`<h3 class="mhd">${T('Publikasikan hasil')}</h3><p class="tsm">${esc(e.message)}</p>`)}
 const ada=await getDoc(doc(db(),'publik',pid(cur.id))).catch(()=>null),sudah=ada&&ada.exists();
 const kv=(k,v)=>`<div><small>${k}</small><b>${v}</b></div>`;
 HidroUI.sheet(`<h3 class="mhd">${sudah?T('Perbarui publikasi'):T('Publikasikan hasil')}</h3>
 <div class="tsec"><b>${esc(r.judul)}</b><p class="tsm">${esc([r.lokasi,r.prov].filter(Boolean).join(', ')||T('Lokasi belum diisi (Info pekerjaan)'))}</p>
 <div class="pkv">${kv('A',fm(r.das.A)+' km²')}${kv('CN',fm(r.das.CN,1))}${kv(T('Hujan maks. rata-rata'),fm(r.hujan.rerata,0)+' mm')}${kv('P24 '+(r.banjir.Tk==='PMF'?'PMF':'T'+r.banjir.Tk),fm(r.banjir.P24,0)+' mm')}${kv('Qp SCS',fm(r.banjir.scs)+' m³/s')}${kv('Qp Snyder',fm(r.banjir.snyder)+' m³/s')}</div>
 <p class="tsm">${T('Yang dibagikan hanya ringkasan angka di atas dan hujan rencana. Berkas GPM, batas DAS, dan isian lain tetap pribadi.')}</p></div>
 <label class="gck pbmail"><input type="checkbox" id="pbem" ${sudah&&ada.data().profil&&ada.data().profil.email?'checked':''}> ${T('Tampilkan email saya di bawah nama profil')}</label><p class="tsm pbmket">${T('Bila dicentang, email terlihat oleh semua pengguna yang sudah masuk.')}</p>
 ${(()=>{const j=sudah&&ada.data().data?ada.data().data.jenis||'':'';return `<fieldset class="pbjn"><legend>${T('Jenis data')} <span class="pbwj">*</span></legend><div class="npseg"><label><input type="radio" name="pbjn" value="valid" ${j==='valid'?'checked':''}><span>${T('Data valid')}</span></label><label><input type="radio" name="pbjn" value="dummy" ${j==='dummy'?'checked':''}><span>${T('Data dummy')}</span></label></div><small class="tsm">${T('Data valid = data lapangan/terukur yang benar. Data dummy = contoh atau latihan.')}</small></fieldset>
 <label class="tlab" id="pbcl"><span id="pbct">${j==='valid'?T('Deskripsi data (wajib, minimal 50 karakter)'):T('Catatan (opsional)')}</span><textarea id="pbc" class="tin" rows="${j==='valid'?4:2}" maxlength="400" placeholder="${j==='valid'?T('mis. sumber data, periode, pos hujan pembanding, dan cara koreksi'):T('mis. data GPM terkoreksi bias dengan pos hujan setempat')}">${esc(sudah?ada.data().catatan||'':'')}</textarea><small class="pbhit" id="pbhit"></small></label>`})()}
 <div class="tbtns">${sudah?`<button type="button" class="tbs dng" data-pb="tarik">${T('Hapus publikasi')}</button>`:''}<button type="button" class="tbs pri" data-pb="kirim">${SVG(IC.glob,18)}${sudah?T('Perbarui'):T('Publikasikan')}</button></div><div id="pbm" class="tsm" role="status"></div>`);pbJenis()}
function pbJenis(){const j=(document.querySelector('input[name="pbjn"]:checked')||{}).value,c=document.getElementById('pbc'),t=document.getElementById('pbct'),h=document.getElementById('pbhit');if(!c||!t)return;const v=j==='valid',n=c.value.trim().length;
 t.textContent=v?T('Deskripsi data (wajib, minimal 50 karakter)'):T('Catatan (opsional)');c.rows=v?4:2;c.placeholder=v?T('mis. sumber data, periode, pos hujan pembanding, dan cara koreksi'):T('mis. data GPM terkoreksi bias dengan pos hujan setempat');
 if(h){h.textContent=v?T('{n}/50 karakter',{n}):'';h.classList.toggle('cuk',v&&n>=50);const m=document.getElementById('pbm');if(m&&v&&n>=50)m.textContent=''}}
document.addEventListener('change',e=>{if(e.target.name==='pbjn')pbJenis()});document.addEventListener('input',e=>{if(e.target.id==='pbc')pbJenis()});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-pb]');if(!b)return;const cur=P().current(),m=document.getElementById('pbm');b.disabled=true;
 try{const ref=doc(db(),'publik',pid(cur.id));
  if(b.dataset.pb==='tarik'){if(!await HidroDialog.tanya(T('Hapus publikasi ini? Suka dan komentarnya ikut terhapus, dan pengguna lain tidak akan melihatnya lagi.'),{ok:T('Hapus'),bahaya:true})){b.disabled=false;return}await hapusPub(pid(cur.id));HidroUI.closeSheet();toast(T('Publikasi dihapus.'));return}
  const jn=(document.querySelector('input[name="pbjn"]:checked')||{}).value||'',ct=(document.getElementById('pbc').value||'').trim();
  if(!jn){b.disabled=false;if(m)m.textContent=T('Pilih jenis data: Data valid atau Data dummy.');return}
  if(jn==='valid'&&ct.length<50){b.disabled=false;if(m)m.textContent=T('Deskripsi data valid minimal 50 karakter (sekarang {n}).',{n:ct.length});document.getElementById('pbc').focus();return}
  const r=ringkasan(cur),lama=await getDoc(ref);r.data=Object.assign({},r.data,{jenis:jn});
  if(!document.getElementById('pbem').checked)r.profil.email='';
  await setDoc(ref,Object.assign(r,{uid:me().uid,catatan:ct.slice(0,400),dibuat:lama.exists()?lama.data().dibuat:serverTimestamp(),diubah:serverTimestamp()}));
  try{const dt=detailHasil(),rd=doc(db(),'publik',pid(cur.id),'detail','isi');if(dt)await setDoc(rd,dt).catch(e=>{// aturan server lama belum mengenal nilai: detail tetap terkirim tanpa kesimpulan
   if(e.code!=='permission-denied'||!dt.nilai)throw e;delete dt.nilai;return setDoc(rd,dt)})}catch(e2){console.warn('detail',e2)}
  HidroUI.closeSheet();toast(T('Hasil pekerjaan dipublikasikan. Pengguna lain bisa membandingkannya di Ruang publikasi.'))}
 catch(err){b.disabled=false;if(m)m.textContent=T('Gagal: {e}',{e:err.code||err.message})}});

async function hapusPub(id){for(const sub of ['komentar','reaksi','detail']){const cs=await getDocs(collection(db(),'publik',id,sub)),rs=[];cs.forEach(d=>rs.push(d.ref));for(let i=0;i<rs.length;i+=400){const wb=writeBatch(db());rs.slice(i,i+400).forEach(x=>wb.delete(x));await wb.commit()}}
 await deleteDoc(doc(db(),'publik',id));if(daftar)daftar=daftar.filter(d=>d.id!==id);pilih=pilih.filter(x=>x!==id);delete SO[id]}
const tgl=t=>t&&t.toDate?t.toDate().toLocaleString(L(),{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'–';
const diedit=d=>d.dibuat&&d.diubah&&d.diubah.toMillis&&d.dibuat.toMillis&&d.diubah.toMillis()-d.dibuat.toMillis()>60e3;

// ---------- ruang publikasi ----------
let daftar=[],pilih=[],cari='',prov='',memuat=false;
function layar(){let v=document.getElementById('pubv');if(!v){v=document.createElement('div');v.id='pubv';v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');document.body.appendChild(v)}document.documentElement.classList.add('pub-on');return v}
function tutupLayar(){const v=document.getElementById('pubv');if(v)v.remove();document.documentElement.classList.remove('pub-on')}
async function muat(){memuat=true;render();
 try{const q=prov?query(collection(db(),'publik'),where('prov','==',prov),limit(100)):query(collection(db(),'publik'),orderBy('diubah','desc'),limit(100));
  const s=await getDocs(q);daftar=[];s.forEach(d=>daftar.push(Object.assign({id:d.id},d.data())));daftar.sort((a,b)=>((b.diubah&&b.diubah.toMillis())||0)-((a.diubah&&a.diubah.toMillis())||0))}
 catch(e){daftar=null;toast(T('Ruang publikasi tidak bisa dimuat: {e}',{e:e.code||e.message}))}
 memuat=false;render()}
function buka(){if(!me()){toast(T('Masuk ke akun dulu untuk membuka Ruang publikasi.'));return}pilih=[];layar();muat()}
const PROVS=()=>[...new Set((daftar||[]).map(d=>d.prov).filter(Boolean).concat(prov?[prov]:[]))].sort();
function render(){const v=document.getElementById('pubv');if(!v||v.dataset.mode==='banding')return;setTimeout(hitungKartu,0);const q=cari.toLowerCase();
 const rows=(daftar||[]).filter(d=>!q||[d.judul,d.lokasi,d.prov,d.pembuat,d.instansi].join(' ').toLowerCase().includes(q));
 v.innerHTML=`<header class="pbh"><button type="button" class="tbi" data-pv="tutup" aria-label="${T('Kembali')}">${SVG(IC.back,22)}</button><div><b>${T('Ruang publikasi')}</b><span>${T('Hasil pekerjaan pengguna lain, untuk pembanding antar-DAS')}</span></div></header>
 <div class="pbf"><input id="pbq" class="tin" type="search" placeholder="${T('Cari nama DAS, lokasi, pembuat…')}" value="${esc(cari)}"><select id="pbp" class="tin"><option value="">${T('Semua provinsi')}</option>${PROVS().map(p=>`<option${p===prov?' selected':''}>${esc(p)}</option>`).join('')}</select></div>
 <div class="pbl">${memuat?`<div class="skl skh"><i></i><i></i><i></i></div>`:daftar===null?`<p class="tsm">${T('Ruang publikasi tidak bisa dimuat. Periksa internet.')}</p>`:rows.length?rows.map(d=>{const i=pilih.indexOf(d.id),mine=me()&&d.uid===me().uid;
  return `<div class="pbc${i>=0?' on':''}"><button type="button" class="pbk" data-pv="pilih" data-id="${esc(d.id)}" aria-pressed="${i>=0}" aria-label="${T('Pilih untuk dibandingkan')}" style="${i>=0?'background:'+WARNA[i]+';border-color:'+WARNA[i]:''}">${i>=0?SVG(IC.ck,16):''}</button>
  <button type="button" class="pbt" data-pv="detail" data-id="${esc(d.id)}"><b>${esc(d.judul)}${jenisBd(d)}</b>${mine?`<span class="pbme"><em>${T('milik Anda')}</em></span>`:''}${d.lokasi||d.prov?`<span class="hloc">${SVG(IC.pin,13)} ${esc([d.lokasi,d.prov].filter(Boolean).join(', '))}</span>`:''}
  <span class="pbn"><span><small>A</small><b>${fm(d.das&&d.das.A)}</b><small>km²</small></span><span><small>CN</small><b>${fm(d.das&&d.das.CN,1)}</b></span><span><small>${T('Hujan maks.')}</small><b>${fm(d.hujan&&d.hujan.rerata,0)}</b><small>mm</small></span><span><small>Qp SCS</small><b>${fm(d.banjir&&d.banjir.scs)}</b><small>m³/s</small></span></span>
  <small>${esc((d.profil&&d.profil.nama)||d.pembuat||'')}${d.instansi?' · '+esc(d.instansi):''} · <u>${T('Lihat detail')}</u></small><small class="pbtg">${T('Dipublikasikan {t}',{t:tgl(d.dibuat)})}${diedit(d)?' · '+T('diedit {t}',{t:tgl(d.diubah)}):''}</small><span class="pbso" data-so-id="${esc(d.id)}">${soRingkas(d.id)}</span></button></div>`}).join(''):`<div class="hempty">${SVG(IC.glob,40)}<b>${T('Belum ada publikasi')}</b><span>${T('Buka pekerjaan Anda yang sudah sampai langkah 5, lalu pilih Publikasikan hasil di menu.')}</span></div>`}</div>
 <div class="pbbar${pilih.length?' on':''}"><span>${T('{n} dari {m} dipilih',{n:pilih.length,m:MAKS_BANDING})}</span><button type="button" class="tbs pri" data-pv="banding" ${pilih.length<2?'disabled':''}>${T('Bandingkan')}</button></div>`}
document.addEventListener('input',e=>{if(e.target.id==='pbq'){cari=e.target.value;const p=e.target.selectionStart;render();const i=document.getElementById('pbq');if(i){i.focus();try{i.setSelectionRange(p,p)}catch(_){}}}});
document.addEventListener('change',e=>{if(e.target.id==='pbp'){prov=e.target.value;muat()}});
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-pv]');if(!b)return;const a=b.dataset.pv,v=document.getElementById('pubv');
 if(a==='tutup')return tutupLayar();
 if(a==='kembali'){v.dataset.mode='';return render()}
 if(a==='pilih'){const id=b.dataset.id,i=pilih.indexOf(id);if(i>=0)pilih.splice(i,1);else if(pilih.length<MAKS_BANDING)pilih.push(id);else toast(T('Maksimal {n} DAS dibandingkan sekaligus.',{n:MAKS_BANDING}));return render()}
 if(a==='banding')return banding();
 if(a==='detail')return banding([b.dataset.id]);
 if(a==='hapus'){if(!await HidroDialog.tanya(T('Hapus publikasi ini? Suka dan komentarnya ikut terhapus, dan pengguna lain tidak akan melihatnya lagi.'),{ok:T('Hapus'),bahaya:true}))return;b.disabled=true;hapusPub(b.dataset.id).then(()=>{toast(T('Publikasi dihapus.'));v.dataset.mode='';render()}).catch(err=>{b.disabled=false;toast(T('Gagal: {e}',{e:err.code||err.message}))});return}
 if(a==='pilih1'){const id=b.dataset.id;if(!pilih.includes(id)&&pilih.length<MAKS_BANDING)pilih.push(id);v.dataset.mode='';return render()}});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-ui="publik"]'))buka()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('pubv'))tutupLayar()});

// pembuat: nama profil, email di bawahnya, tombol chat privat
const jenisBd=d=>{const j=d.data&&d.data.jenis;return j==='valid'?` <span class="pbjb ok">${T('Data valid')}</span>`:j==='dummy'?` <span class="pbjb dm">${T('Dummy')}</span>`:''};
// avatar: huruf awal dulu, lalu diganti foto dari profilPublik/{uid} (sekali baca per orang per sesi)
const FOTO={};
const av=(uid,nm)=>{const f=FOTO[uid];return `<span class="tav" data-avu="${esc(uid||'')}">${f?`<img src="${esc(f)}" alt="">`:esc(String(nm||'?').trim()[0]||'?').toUpperCase()}</span>`};
async function isiAvatar(){const els=[...document.querySelectorAll('[data-avu]')].filter(e=>e.dataset.avu&&!e.querySelector('img'));const ids=[...new Set(els.map(e=>e.dataset.avu))];
 for(const id of ids){if(!(id in FOTO)){FOTO[id]='';try{const d=await getDoc(doc(db(),'profilPublik',id));FOTO[id]=d.exists()&&d.data().foto||''}catch(_){}}
  if(FOTO[id])document.querySelectorAll(`[data-avu="${CSS.escape(id)}"]`).forEach(e=>{if(!e.querySelector('img'))e.innerHTML=`<img src="${esc(FOTO[id])}" alt="">`})}}
new MutationObserver(()=>{clearTimeout(isiAvatar.t);isiAvatar.t=setTimeout(isiAvatar,150)}).observe(document.documentElement,{childList:true,subtree:true});
function profilBlok(d){const p=d.profil||{},nm=p.nama||d.pembuat||'?',mine=me()&&d.uid===me().uid;
 return `<div class="pbpf">${av(d.uid,nm)}<span class="pbpn"><b>${esc(nm)}</b>${p.email?`<small>${esc(p.email)}</small>`:''}${d.pembuat&&d.pembuat!==nm||d.instansi?`<small>${esc([d.pembuat!==nm?d.pembuat:'',d.instansi].filter(Boolean).join(' · '))}</small>`:''}</span>${!mine&&window.HidroPesan?`<button type="button" class="tbs pri" data-pv="dm" data-u="${esc(d.uid)}" data-n="${esc(nm)}">${SVG('<path d="M4 5h16v11H9l-5 4z"/>',18)}${T('Chat')}</button>`:''}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pubv [data-pv="dm"]');if(b&&window.HidroPesan)HidroPesan.buka(b.dataset.u,b.dataset.n)});

// ---------- tabel pembanding ----------
// ids berisi 1 pekerjaan = halaman detail publikasi; 2–4 = tabel pembanding
// label data baru (disimpan sebagai kode agar bisa diterjemahkan)
const biasM=b=>!b?T('Tanpa koreksi'):b===true?T('ya, terhadap stasiun hujan'):({rasio:b.bl?T('Rasio bulanan'):T('Rasio total (satu koefisien)'),mae:T('Trial and error MAE'),bin:T('Koefisien per interval hujan'),qm:T('Quantile mapping')+(b.ek==='p95'?' · '+T('ekor P95'):!b.ek||b.ek==='p100'?' · '+T('ekor P100'):' · '+T('ekor {p}',{p:'P'+String(Math.round(parseFloat(String(b.ek).replace(/^p/,'').replace(/^(\d\d)(\d)$/,'$1.$2'))*10)/10).replace('.',',')}))})[b.m]||b.m||T('ya, terhadap stasiun hujan');
const wilM=w=>w==null?null:({rata:T('Rata-rata aritmetik titik GPM'),aritmetik:T('Rata-rata aritmetik titik GPM'),grid:T('Bobot luas sel grid'),thiessen:T('Poligon Thiessen'),isohyet:T('Isohyet (IDW)')})[w]||w;
const okM=(v,a,b)=>v==null?null:v?T(a):T(b);
const r12M=v=>v==null||!isFinite(v)?null:fm(v,2)+' · '+(v>=1.7&&v<=3.2?T('dalam patokan'):v<1.7?T('di bawah patokan'):T('di atas patokan'));
function banding(ids){const v=document.getElementById('pubv'),D=(ids||pilih).map(id=>daftar.find(d=>d.id===id)).filter(Boolean),satu=D.length===1;if(!D.length||(!ids&&D.length<2))return;v.dataset.mode='banding';
 const g=(d,p)=>p.split('.').reduce((o,k)=>o&&o[k],d);
 const row=(lab,sat,p,dec,batang,is)=>{const vals=D.map(d=>typeof p==='function'?p(d):g(d,p)),nums=vals.map(x=>isFinite(x)&&x!==null&&x!==''?+x:null),mx=Math.max(...nums.filter(x=>x!=null).map(Math.abs),0);
  return `<tr><th>${lab}${sat?` <small>${sat}</small>`:''}${is?ist(is):''}</th>${vals.map((x,i)=>{const n=nums[i];return `<td>${n==null?(x==null||x===''||(Array.isArray(x)&&!x.length)?KOSONG():esc(x)):fm(n,dec)}${batang&&!satu&&n!=null&&mx?`<i class="pbb" style="width:${Math.max(4,Math.abs(n)/mx*100)}%;background:${WARNA[i]}"></i>`:''}</td>`}).join('')}</tr>`};
 const ada=p=>D.some(d=>{const x=typeof p==='function'?p(d):g(d,p);return x!=null&&x!==''});
 const rowB=(lab,sat,p,dec,batang,is)=>ada(p)?row(lab,sat,p,dec,batang,is):'';
 const sek=t=>`<tr class="pbs"><th colspan="${D.length+1}">${t}</th></tr>`;
 const RT=TT.map((t,k)=>row('R'+t,'mm',d=>hP(d,t),0,1,k?'':'RT')).join('');
 v.innerHTML=`<header class="pbh"><button type="button" class="tbi" data-pv="kembali" aria-label="${T('Kembali')}">${SVG(IC.back,22)}</button><div><b>${satu?esc(D[0].judul):T('Perbandingan DAS')}</b><span>${satu?esc([D[0].lokasi,D[0].prov].filter(Boolean).join(', ')||T('Detail publikasi')):T('{n} pekerjaan',{n:D.length})}</span></div></header>
 ${satu?`<div class="pbdh">${profilBlok(D[0])}<small class="pbtg">${T('Dipublikasikan {t}',{t:tgl(D[0].dibuat)})}${diedit(D[0])?'<br>'+T('Terakhir diedit {t}',{t:tgl(D[0].diubah)}):''}</small>${jenisBd(D[0])?`<p class="pbjd">${jenisBd(D[0])}</p>`:''}${D[0].catatan?`<p>${D[0].data&&D[0].data.jenis==='valid'?`<b>${T('Deskripsi data')}:</b> `:''}${esc(D[0].catatan)}</p>`:''}<button type="button" class="tbs" data-pv="pilih1" data-id="${esc(D[0].id)}">${T('Pilih untuk dibandingkan')}</button>${me()&&(D[0].uid===me().uid||adm())?`<button type="button" class="tbs dng" data-pv="hapus" data-id="${esc(D[0].id)}">${T('Hapus publikasi')}</button>`:''}</div><div id="pbsos" class="pbsos" data-id="${esc(D[0].id)}"><div class="skl"><i></i></div></div><div id="pbdet" class="pbdet" data-id="${esc(D[0].id)}"></div>`:`<div class="pbg">${D.map((d,i)=>`<span><i style="background:${WARNA[i]}"></i>${esc(d.judul)}</span>`).join('')}</div>`}
 ${grafik(D)}
 <div class="pbw"><table class="pbtab"><thead><tr><th></th>${D.map((d,i)=>`<th style="border-top:3px solid ${WARNA[i]}">${esc(d.judul)}<small>${esc(d.prov||'')}</small></th>`).join('')}</tr></thead><tbody>
 ${sek(T('Data dan lokasi'))}${row(T('Lokasi pekerjaan'),'','lokasi')}${row(T('Provinsi'),'','prov')}${row(T('Zona waktu'),'','tz')}${row(T('Sistem koordinat (proyeksi)'),'',d=>d.data&&d.data.crs?(window.HidroUI&&HidroUI.crsName?HidroUI.crsName(d.data.crs):d.data.crs):null)}${row(T('Koordinat outlet'),'',d=>d.data&&d.data.outlet&&d.data.outlet[0]!=null?fm(d.data.outlet[0],4)+', '+fm(d.data.outlet[1],4):null)}${row(T('Titik GPM dipakai'),'','data.gpm',0)}${row(T('Jumlah stasiun hujan'),'','data.stasiun',0)}${row(T('Nama stasiun hujan'),'',d=>d.data&&d.data.namaStasiun&&d.data.namaStasiun.length?d.data.namaStasiun.join(', '):null)}
 ${sek(T('Koreksi bias GPM'))}${row(T('Metode koreksi'),'',d=>d.data?biasM(d.data.bias):null)}${rowB(T('Koefisien efektif'),'',d=>d.data&&d.data.bias&&d.data.bias.k!=null?d.data.bias.k:null,3)}${rowB(T('Status validitas'),'',d=>d.data&&d.data.bias&&d.data.bias.st?T(d.data.bias.st):null)}
 ${sek(T('Karakteristik DAS'))}${row(T('Luas DAS'),'km²','das.A',null,1)}${row(T('Panjang sungai'),'km','das.L',null,1)}${row(T('Kemiringan sungai'),'m/m','das.S',4,1)}${row('Lc','km','das.Lc',null,1,'Lc')}${row('CN','','das.CN',1,1,'CN')}${row('tc',T('jam'),'das.tc',null,1,'tc')}${row('Ct','','das.Ct',null,0,'Ct')}${row('Cp','','das.Cp',null,0,'Cp')}${rowB(T('Hujan wilayah'),'',d=>d.hujan?wilM(d.hujan.wil):null)}
 ${sek(T('Curah hujan'))}${row(T('Periode data'),'',d=>d.hujan&&d.hujan.th0?d.hujan.th0+'–'+d.hujan.th1+' ('+d.hujan.n+' '+T('th')+')':null)}${row(T('Hujan harian maks. rata-rata'),'mm','hujan.rerata',0,1)}${row(T('Simpangan baku'),'mm','hujan.sd',1)}${row(T('Maks. tercatat'),'mm','hujan.maks',0,1)}${row(T('Hujan tahunan'),'mm',  'hujan.tahunan',0,1)}${rowB(T('Uji pencilan'),'',d=>d.hujan&&d.hujan.uji&&d.hujan.uji.pc!=null?(d.hujan.uji.pc?T('{n} pencilan',{n:d.hujan.uji.pc}):T('lolos')):null)}${rowB(T('Uji trend, stabilitas, independensi'),'',d=>d.hujan&&d.hujan.uji?okM(d.hujan.uji.ud,'lolos','tidak lolos'):null)}
 ${sek(T('Hujan rencana'))}${row(T('Distribusi'),'','hujan.dist')}${rowB('R100/R2','',d=>d.hujan?r12M(d.hujan.r12):null,null,0,'R12')}${rowB('ARF','',d=>d.hujan&&d.hujan.arf!=null?d.hujan.arf:null,3,0,'ARF')}${RT}${rowB('PMP','mm','banjir.pmp',0,1,'PMP')}
 ${sek(T('Banjir rancangan'))}${row(T('Kala ulang'),T('tahun'),'banjir.Tk')}${row('P24','mm','banjir.P24',0,1,'P24')}${row('Qp SCS','m³/s','banjir.scs',null,1,'Qp')}${row('Qp Snyder','m³/s','banjir.snyder',null,1)}${row('Qp ITB','m³/s','banjir.itb',null,1)}${row('Qp Nakayasu','m³/s','banjir.nakayasu',null,1)}${row(T('Debit spesifik SCS'),'m³/s/km²','banjir.q',3,1)}${rowB('Qp PMF SCS','m³/s','banjir.qpmf',null,1,'PMF')}
 ${sek(T('Sumber'))}${row(T('Akun pembuat'),'',d=>d.profil?[d.profil.nama,d.profil.email].filter(Boolean).join(' · '):null)}${row(T('Penyusun analisa'),'',d=>[d.pembuat,d.instansi].filter(Boolean).join(', ')||null)}${row(T('Catatan'),'','catatan')}${row(T('Pertama dipublikasikan'),'',d=>d.dibuat?tgl(d.dibuat):null)}${row(T('Terakhir diedit'),'',d=>diedit(d)?tgl(d.diubah):T('belum pernah'))}
 </tbody></table></div><p class="tsm pbnote">${T('Debit spesifik (Qp/A) membuat DAS dengan luas berbeda bisa dibandingkan langsung. Angka berasal dari analisa masing-masing pembuat.')}</p>${glosarium()}`;
 v.scrollTop=0;if(satu){sosial(D[0].id);muatDetail(D[0].id)}}
// ---------- suka, emoji, dan komentar (seperti unggahan Instagram) ----------
// publik/{id}/reaksi/{uid}: satu reaksi per orang (👍 = suka); publik/{id}/komentar/{auto}: komentar maks. 500 huruf.
const EMO=['👍','❤️','👏','😮','🤔'],SO={},komMode={};let emoBuka=false;
const soRingkas=id=>{const c=SO[id];if(!c)return '';return `${c.n?`<span>${(c.top||[]).join('')||'👍'} ${c.n}</span>`:''}${c.k?`<span>💬 ${c.k}</span>`:''}`};
async function hitungKartu(){const els=[...document.querySelectorAll('#pubv [data-so-id]')];for(const el of els){const id=el.dataset.soId;if(!SO[id])try{const [a,b]=await Promise.all([getCountFromServer(collection(db(),'publik',id,'reaksi')),getCountFromServer(collection(db(),'publik',id,'komentar'))]);SO[id]={n:a.data().count,k:b.data().count,top:[]}}catch(_){SO[id]={n:0,k:0,top:[]}}
 const x=document.querySelector(`#pubv [data-so-id="${CSS.escape(id)}"]`);if(x)x.innerHTML=soRingkas(id)}}
let sosData=null;
async function sosial(id){try{const [rs,ks]=await Promise.all([getDocs(collection(db(),'publik',id,'reaksi')),getDocs(query(collection(db(),'publik',id,'komentar'),orderBy('at','desc'),limit(200)))]);
  const n={};let mine=null;rs.forEach(d=>{const e=d.data().e;n[e]=(n[e]||0)+1;if(d.id===me().uid)mine=e});
  const kom=[];ks.forEach(d=>kom.push(Object.assign({id:d.id},d.data())));kom.reverse();
  const top=Object.entries(n).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);SO[id]={n:rs.size,k:kom.length,top};sosData={id,n,mine,kom,total:rs.size}}
 catch(e){sosData={id,n:{},mine:null,kom:[],total:0,gagal:e.code||e.message}}
 sosRender()}
const waktu=t=>{const m=t&&t.toMillis?t.toMillis():Date.now(),d=(Date.now()-m)/1000;return d<60?T('baru saja'):d<3600?T('{n} mnt',{n:Math.floor(d/60)}):d<86400?T('{n} jam',{n:Math.floor(d/3600)}):new Date(m).toLocaleDateString(L(),{day:'numeric',month:'short'})};
function sosRender(){const el=document.getElementById('pbsos'),S=sosData;if(!el||!S||el.dataset.id!==S.id)return;const pub=daftar.find(d=>d.id===S.id)||{},u=me(),mode=komMode[S.id]||'ciut',K=S.kom;
 const tampil=mode==='semua'?K:mode==='ciut'?K.slice(-2):[];
 const kom=k=>`<div class="pbkm">${av(k.uid,k.nama)}<div><p><b>${esc(k.nama)}</b> ${esc(k.teks).replace(/\n/g,'<br>')}</p><small>${waktu(k.at)}${k.uid===u.uid||pub.uid===u.uid||adm()?` · <button type="button" class="pblnk" data-so="hapus" data-k="${esc(k.id)}">${T('Hapus')}</button>`:''}</small></div></div>`;
 el.innerHTML=`${S.gagal?`<p class="tsm er">${T('Suka dan komentar tidak bisa dimuat: {e}',{e:esc(S.gagal)})}</p>`:''}
 <div class="pbre"><button type="button" class="pblike${S.mine==='👍'?' on':''}" data-so="like" aria-pressed="${S.mine==='👍'}"><span>${S.mine==='👍'?'👍':'👍🏻'}</span>${T('Suka')}</button>
  <button type="button" class="pbemb${S.mine&&S.mine!=='👍'?' on':''}" data-so="emo" aria-expanded="${emoBuka}" aria-label="${T('Pilih emoji')}">${S.mine&&S.mine!=='👍'?S.mine:'😊'}<small>＋</small></button>
  <span class="pbcnt">${EMO.filter(e=>S.n[e]).map(e=>`<span>${e} ${S.n[e]}</span>`).join('')||`<span class="tsm">${T('Jadilah yang pertama memberi tanggapan')}</span>`}</span></div>
 ${emoBuka?`<div class="pbemo" role="group" aria-label="${T('Pilih emoji')}">${EMO.map(e=>`<button type="button" class="${S.mine===e?'on':''}" data-so="e" data-e="${e}">${e}</button>`).join('')}</div>`:''}
 <div class="pbkom"><div class="pbkh"><b>${T('Komentar')} (${K.length})</b>${K.length?`<button type="button" class="pblnk" data-so="${mode==='tutup'?'buka':'tutup'}">${mode==='tutup'?T('Tampilkan'):T('Sembunyikan')}</button>`:''}</div>
  ${mode==='ciut'&&K.length>2?`<button type="button" class="pblnk pbsemua" data-so="semua">${T('Lihat semua {n} komentar',{n:K.length})}</button>`:''}
  ${tampil.map(kom).join('')}
  ${mode==='semua'&&K.length>2?`<button type="button" class="pblnk pbsemua" data-so="ciut">${T('Ciutkan komentar')}</button>`:''}
  <form class="pbkf" data-so-form="1"><input id="pbki" maxlength="500" autocomplete="off" placeholder="${T('Tambahkan komentar…')}"><button class="pbkb" aria-label="${T('Kirim')}">${T('Kirim')}</button></form></div>`}
async function reaksi(e){const S=sosData;if(!S)return;const ref=doc(db(),'publik',S.id,'reaksi',me().uid);emoBuka=false;
 try{if(S.mine===e)await deleteDoc(ref);else await setDoc(ref,{e,at:serverTimestamp()})}catch(err){toast(T('Gagal: {e}',{e:err.code||err.message}))}sosial(S.id)}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#pbsos [data-so]');if(!b)return;const a=b.dataset.so,S=sosData;if(!S)return;
 if(a==='like')return reaksi('👍');if(a==='e')return reaksi(b.dataset.e);
 if(a==='emo'){emoBuka=!emoBuka;return sosRender()}
 if(a==='semua'||a==='ciut'||a==='tutup'){komMode[S.id]=a;return sosRender()}if(a==='buka'){komMode[S.id]='ciut';return sosRender()}
 if(a==='hapus'){if(!await HidroDialog.tanya(T('Hapus komentar ini?'),{ok:T('Hapus'),bahaya:true}))return;try{await deleteDoc(doc(db(),'publik',S.id,'komentar',b.dataset.k))}catch(err){toast(T('Gagal: {e}',{e:err.code||err.message}))}return sosial(S.id)}});
document.addEventListener('submit',async e=>{if(!e.target.matches||!e.target.matches('[data-so-form]'))return;e.preventDefault();const S=sosData,i=document.getElementById('pbki'),teks=(i.value||'').trim().slice(0,500);if(!S||!teks)return;i.disabled=true;
 try{const pf=(C().profil&&C().profil())||{},u=me();await kirimBatas(db(),u.uid,async(tx,laju)=>{laju();tx.set(doc(collection(db(),'publik',S.id,'komentar')),{uid:u.uid,nama:String(pf.nama||u.displayName||String(u.email||'').split('@')[0]).slice(0,80),teks,at:serverTimestamp()})});if(komMode[S.id]==='tutup')komMode[S.id]='ciut';await sosial(S.id)}
 catch(err){i.disabled=false;toast(err.code==='batas-harian'?T('Batas {n} pesan per hari sudah tercapai. Coba lagi besok.',{n:MAKS}):T('Komentar gagal terkirim: {e}',{e:err.code||err.message}))}});

// grafik hujan rencana vs kala ulang (sumbu log)
// hujan rencana kala ulang t; publikasi lama hanya punya 2–100 tahun (dicari lewat hujan.T, bukan urutan)
const hP=(d,t)=>{const h=d&&d.hujan;if(!h||!h.P)return null;const i=(h.T||TT).indexOf(t);return i<0||h.P[i]==null?null:h.P[i]};
function grafik(D){const W=340,H=180,l=40,r=10,t=12,b=28,xs=TT.map(Math.log),x0=xs[0],x1=xs[xs.length-1],all=D.flatMap(d=>(d.hujan&&d.hujan.P||[]).filter(v=>v!=null));if(!all.length)return '';
 const ymax=Math.ceil(Math.max(...all)/50)*50,ymin=Math.max(0,Math.floor(Math.min(...all)/50)*50-50),X=v=>l+(Math.log(v)-x0)/(x1-x0)*(W-l-r),Y=v=>t+(1-(v-ymin)/(ymax-ymin||1))*(H-t-b);
 const gy=[];for(let v=ymin;v<=ymax;v+=Math.max(50,Math.round((ymax-ymin)/4/50)*50))gy.push(v);
 return `<figure class="pbfig pbhuj"><figcaption>${T('Hujan rencana (mm) terhadap kala ulang (tahun)')}</figcaption><svg viewBox="0 0 ${W} ${H}" class="ch" role="img" aria-label="${T('Hujan rencana (mm) terhadap kala ulang (tahun)')}">
 ${gy.map(v=>`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--bd)"/><text x="${l-6}" y="${Y(v)+4}" text-anchor="end" font-size="10" fill="var(--mu)">${v}</text>`).join('')}
 ${TT.map(v=>`<text x="${X(v)}" y="${H-10}" text-anchor="middle" font-size="10" fill="var(--mu)">${v}</text>`).join('')}
 ${D.map((d,i)=>{const pts=TT.map(v=>hP(d,v)!=null?[X(v),Y(hP(d,v))]:null).filter(Boolean);return `<polyline fill="none" stroke="${WARNA[i]}" stroke-width="2.4" stroke-linejoin="round" points="${pts.map(p=>p.join(',')).join(' ')}"/>${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${WARNA[i]}"/>`).join('')}`}).join('')}</svg>
 <ul class="pblgd">${D.map((d,i)=>{const h=d.hujan||{},kos=TT.filter(v=>hP(d,v)==null);return `<li><i style="background:${WARNA[i]}"></i><span><b>${esc(d.judul)}</b><small>${[h.dist?esc(h.dist):'',h.n?T('{n} tahun data',{n:esc(h.n)}):''].filter(Boolean).join(' · ')}${kos.length?` · <em class="pbkos">${T('belum ada {t} th',{t:kos.join(', ')})}</em>`:''}</small></span></li>`}).join('')}</ul>
 <p class="pbket">${T('Titik = hujan harian maksimum rencana R<sub>T</sub> (mm), yaitu nilai distribusi terpilih pada peluang tak terlampaui 1 − 1/T dari seri hujan maksimum tahunan. Sumbu kala ulang berskala logaritmik. Nilai ini belum dikalikan faktor reduksi areal (ARF); nilai setelah ARF ada di kolom R24 tabel debit banjir rencana.')}</p></figure>`}

// ---------- halaman detail: hasil lengkap ----------
const DET={};let detT=null;
// ---------- kepanjangan singkatan (hanya di Ruang publikasi) ----------
const IST={Lc:'Panjang sungai dari outlet ke titik terdekat dengan titik berat DAS',CN:'Curve Number, bilangan kurva limpasan SCS',tc:'Waktu konsentrasi',Ct:'Koefisien waktu tunda (Snyder)',Cp:'Koefisien puncak (Snyder)',
 P24:'Hujan rencana 24 jam pada kala ulang terpilih',Qp:'Debit puncak banjir',RT:'Hujan harian maksimum rencana kala ulang T tahun',R12:'Rasio hujan rencana 100 tahun terhadap 2 tahun; patokan kasar 1,7–3,2 (Modul 1 BTB 2022), terutama ditentukan oleh Cv data',ARF:'Faktor reduksi luas; 1 bila hujan sudah berupa hujan wilayah',PMP:'Hujan maksimum boleh jadi (Hershfield), hujan wilayah',PMF:'Debit puncak banjir maksimum boleh jadi, HSS SCS'};
const ist=k=>IST[k]?`<small class="pbis">${T(IST[k])}</small>`:'';
const GLOS=[['A',IST.A||'Luas daerah aliran sungai (DAS)'],['DAS','Daerah aliran sungai'],['L','Panjang sungai utama'],['S','Kemiringan sungai utama; pada SCS-CN juga retensi maksimum potensial tanah'],['Lc',IST.Lc],['CN',IST.CN],['AMC','Antecedent Moisture Condition, kondisi kelembapan tanah awal (I kering, II normal, III basah)'],['Ia','Abstraksi awal (initial abstraction), hujan yang tertahan sebelum limpasan terjadi'],
 ['tc',IST.tc],['Ct',IST.Ct],['Cp',IST.Cp],['R2…R1000, R24','Hujan harian maksimum rencana (24 jam) kala ulang 2–1000 tahun'],['P24',IST.P24],['Pe','Hujan efektif, bagian hujan yang menjadi limpasan langsung'],['Qp',IST.Qp],['Tp','Waktu puncak hidrograf'],['Δt','Langkah waktu hitungan'],
 ['HSS','Hidrograf Satuan Sintetis'],['SCS','Soil Conservation Service (kini NRCS, Departemen Pertanian Amerika Serikat)'],['ITB','Institut Teknologi Bandung (HSS ITB-1)'],['PMF','Probable Maximum Flood, banjir maksimum boleh jadi'],['PMP','Probable Maximum Precipitation, hujan maksimum boleh jadi'],
 ['n','Jumlah data (tahun)'],['Sd','Simpangan baku'],['Cv','Koefisien variasi'],['Cs','Koefisien kemencengan (skewness)'],['Ck','Koefisien kurtosis'],
 ['GPM IMERG','Global Precipitation Measurement, Integrated Multi-satellitE Retrievals for GPM (hujan satelit NASA/JAXA)'],['EPSG','Kode baku sistem koordinat (proyeksi) peta'],['UTM','Universal Transverse Mercator'],['WGS84','World Geodetic System 1984'],['WIB · WITA · WIT','Waktu Indonesia Barat (UTC+7), Tengah (UTC+8), Timur (UTC+9)']];
function glosarium(){return `<details class="pbgl"><summary>${T('Kepanjangan singkatan dan istilah')}</summary><dl>${GLOS.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(T(v))}</dd></div>`).join('')}</dl></details>`}
const KOSONG=()=>`<span class="pbkos">${T('belum diisi')}</span>`;
async function muatDetail(id){const el=document.getElementById('pbdet');if(!el)return;
 if(!(id in DET)){el.innerHTML=`<div class="ldg"><span class="ldr" aria-hidden="true"></span><small>${T('Sedang memproses data.')}</small></div>`;try{const d=await getDoc(doc(db(),'publik',id,'detail','isi'));DET[id]=d.exists()?d.data():null}catch(_){DET[id]=null}}
 detT=null;detRender(id)}
const MET=d=>[['S','SCS'],['N','Snyder'],['I','ITB-'+esc(d.itV||'1')],['K','Nakayasu']];
const tLab=t=>t==='PMF'?'PMF':esc(t)+' '+T('th');
// kesimpulan hasil: HSS dan cara hitung, alasan distribusi dari uji kecocokan, kewajaran PMF (Creager C20–C150, Modul 2 BTB 2022), mutu analisis
function detNilai(d,M,g){const N=d.nilai;if(!N)return '';const nm=k=>'HSS '+((M.find(m=>m[0]===k)||[])[1]||''),ok=(b,t)=>`<b class="${b?'pbok':'pbno'}">${t}</b>`,Q=(d.qT||[]).find(q=>String(q.T)==='100'),b=[];
 b.push([T('HSS yang digunakan'),nm(N.hss)+(Q?` · Q100 ${g(Q[N.hss])} m³/s`:'')]);
 b.push([T('Cara hitung'),+N.nsd>0?T('{n} sub-DAS, hidrograf ditelusuri ke titik tinjau dengan metode Muskingum',{n:fm(+N.nsd,0)}):T('DAS utuh (satu kesatuan)')]);
 const u=(d.uji||[]).find(x=>x.nm===d.dist);if(d.dist)b.push([T('Distribusi terpilih'),esc(d.dist)+(u?`: Smirnov-Kolmogorov ${ok(u.sk,T(u.sk?'Diterima':'Ditolak'))} (Δ ${g(u.dm,3)} / ${g(u.dc,3)})${u.c2==null?'':`, ${T('Chi-kuadrat')} ${ok(u.c2,T(u.c2?'Diterima':'Ditolak'))}`}`:'')]);
 const C=Object.entries(N.cr||{}).filter(([k,v])=>M.some(m=>m[0]===k)&&v!=null&&isFinite(v));if(C.length){const w=v=>v>=20&&v<=150,c=C.filter(x=>w(+x[1])).length;b.push([T('Kewajaran PMF (Creager)'),`${ok(c===C.length,T('{a} dari {b} HSS di dalam C20–C150',{a:c,b:C.length}))}<br><small>${C.map(([k,v])=>nm(k).slice(4)+' C = '+g(+v,0)).join(' · ')}</small>`])}
 const K=N.cek;if(Array.isArray(K)&&K.length===3){const [a,p,s]=K.map(Number);b.push([T('Mutu analisis'),(s||!p?ok(!s,T(s?'Perlu perbaikan sebelum digunakan':'Memenuhi semua pemeriksaan')):`<b>${T('Dapat digunakan dengan catatan')}</b>`)+`<br><small>${T('{a} butir sesuai, {b} perlu diperiksa, {c} salah',{a:fm(a,0),b:fm(p,0),c:fm(s,0)})}</small>`])}
 return `<h3 class="pbsh">${T('Kesimpulan hasil')}</h3><div class="sc"><table class="pbt2 pbkv">${b.map(([k,v])=>`<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table></div>`}
function detRender(id){const el=document.getElementById('pbdet');if(!el||el.dataset.id!==id)return;const d=DET[id];
 if(!d){el.innerHTML=`<p class="tsm">${T('Detail hasil belum ada. Pembuat perlu memperbarui publikasi ini dari aplikasi versi terbaru.')}</p>`;return}
 const M=MET(d),qT=d.qT||[],ks=qT.map(q=>String(q.T));if(detT==null||!ks.includes(detT))detT=ks.includes('100')?'100':ks[ks.length-1];
 const g=(v,dec=1)=>v==null||!isFinite(v)?KOSONG():fm(v,dec),q=qT.find(x=>String(x.T)===detT)||{},h=(d.hg||{})[detT]||{};
 const st=d.stat||{},ef=d.efektif||{},tc=d.tc||{};
 el.innerHTML=detNilai(d,M,g)+`<h3 class="pbsh">${T('Debit banjir rencana semua kala ulang')}</h3>
 <div class="sc"><table class="pbt2"><tr><th>${T('Kala ulang')}</th><th>R24 (mm)</th><th>Pe (mm)</th>${M.map(m=>`<th>Qp ${m[1]}<small> m³/s</small></th>`).join('')}</tr>
 ${qT.map(x=>`<tr${x.T==='PMF'?' class="pbpmf"':''}><td>${tLab(x.T)}</td><td>${g(x.P)}</td><td>${g(x.Pe)}</td>${M.map(m=>`<td>${g(x[m[0]])}</td>`).join('')}</tr>`).join('')}</table></div>
 <h3 class="pbsh">${T('Hidrograf banjir (HSS) per kala ulang')}</h3>
 <div class="pbch" role="tablist">${ks.map(k=>`<button type="button" role="tab" aria-selected="${k===detT}" class="${k===detT?'on':''}" data-pdt="${esc(k)}">${tLab(k)}</button>`).join('')}</div>
 ${hgSvg(h,M)}
 <div class="sc"><table class="pbt2 pbmet"><tr><th>${T('Metode')}</th><th>Qp <small>m³/s</small></th><th>${T('Waktu puncak')} <small>${T('jam')}</small></th><th>${T('Volume')} <small>${T('juta m³')}</small></th></tr>
 ${M.map(m=>`<tr><td>HSS ${m[1]}</td><td>${g(q[m[0]])}</td><td>${g(q['t'+m[0]],0)}</td><td>${g(q['v'+m[0]],2)}</td></tr>`).join('')}</table></div>
 <p class="pbket">${T('Volume hampir sama untuk semua HSS karena setiap hidrograf satuan memuat tepat 1 mm hujan efektif, sehingga volume limpasan = Pe × luas DAS (ditambah aliran dasar). Yang membedakan HSS adalah debit puncak dan waktu puncaknya.')}</p>
 <h3 class="pbsh">${T('Dasar perhitungan')}</h3>
 <div class="sc"><table class="pbt2 pbkv">
 <tr><th>${T('Distribusi dipakai')}</th><td>${d.dist?esc(d.dist):KOSONG()}</td></tr>
 <tr><th>n · ${T('rata-rata')} · Sd</th><td>${g(st.n,0)} · ${g(st.mean)} mm · ${g(st.sd)} mm</td></tr>
 <tr><th>Cv · Cs · Ck</th><td>${g(st.cv,3)} · ${g(st.cs,3)} · ${g(st.ck,3)}</td></tr>
 <tr><th>${T('CN (AMC)')}</th><td>${g(ef.CN)} (AMC ${esc(ef.amc==='1'?'I':ef.amc==='3'?'III':'II')})${ef.CNe!=null&&ef.CNe!==ef.CN?` · ${T('dipakai')} ${g(ef.CNe)}`:''}</td></tr>
 <tr><th>Ia</th><td>${g(ef.ia,2)}·S</td></tr>
 <tr><th>${T('Pola hujan jam-jaman')}</th><td>${ef.pola?esc(ef.pola):KOSONG()}${ef.durasi?` · ${esc(ef.durasi)} ${T('jam')}`:''} · Δt ${esc(d.dt||1)} ${T('jam')}</td></tr>
 <tr><th>${T('Waktu konsentrasi')} tc</th><td>${g(tc.nilai,2)} ${T('jam')} (${tc.metode?esc(tc.metode):KOSONG()})</td></tr>
 ${st.udOk!=null||st.pc?`<tr><th>${T('Uji data hujan')}</th><td>${st.pc&&st.pc.length?T('Pencilan')+': '+st.pc.map(p=>esc(p.y)+' ('+fm(p.v,0)+' mm, '+(p.j==='a'?T('atas'):T('bawah'))+')').join('; '):T('Tanpa pencilan')}${st.udOk!=null?' · '+T('trend, stabilitas, independensi')+': '+(st.udOk?`<b class="pbok">${T('lolos')}</b>`:`<b class="pbno">${T('tidak lolos')}</b>`):''}</td></tr>`:''}
 ${ef.arf!=null?`<tr><th>ARF · ${T('faktor jam tetap')}</th><td>${g(ef.arf,3)} · ${ef.f113?'1,13':'1,00'}</td></tr>`:''}
 ${ef.Qb!=null?`<tr><th>${T('Aliran dasar')}</th><td>${g(ef.Qb)} m³/s</td></tr>`:''}
 <tr><th>${T('Waktu puncak HSS')} Tp</th><td>SCS ${g(tc.TpS,2)} · Snyder ${g(tc.TpN,2)} · ITB ${g(tc.TpI,2)} · Nakayasu ${g(tc.TpK,2)} ${T('jam')}</td></tr>
 </table></div>
 ${(d.uji||[]).length?`<h3 class="pbsh">${T('Uji kecocokan distribusi (α = 5%)')}</h3><div class="sc"><table class="pbt2 pbdis"><tr><th>${T('Distribusi')}</th><th>Smirnov-Kolmogorov</th><th>${T('Chi-kuadrat')}</th></tr>
 ${d.uji.map(u=>`<tr${u.nm===d.dist?' class="pbpmf"':''}><td>${esc(u.nm)}</td><td>${u.sk?`<b class="pbok">${T('Diterima')}</b>`:`<b class="pbno">${T('Ditolak')}</b>`} <small>Δ ${g(u.dm,3)} / ${g(u.dc,3)}</small></td><td>${u.c2==null?'–':u.c2?`<b class="pbok">${T('Diterima')}</b>`:`<b class="pbno">${T('Ditolak')}</b>`}${u.chi!=null?` <small>${g(u.chi,2)} / ${g(u.cc,2)}</small>`:''}</td></tr>`).join('')}</table></div>`:''}`}
// titik puncak tiap garis + angka Qp (sama seperti grafik hidrograf di pekerjaan); angka yang berdekatan digeser agar tidak bertumpuk
function puncak(ser,X,Y,t,base){const L=ser.map(s=>{let k=0;s.y.forEach((v,i)=>{if(v!=null&&v>s.y[k])k=i});const v=s.y[k];return v==null?null:{s,x:X(k),y:Y(v),v,ly:Y(v)-9}}).filter(Boolean).sort((a,b)=>a.y-b.y);
 L.forEach((p,i)=>{for(let j=0;j<i;j++){const q=L[j];if(Math.abs(p.x-q.x)<38&&Math.abs(p.ly-q.ly)<12)p.ly=q.ly+12}});
 L.forEach(p=>{if(p.ly>p.y-6&&p.ly<p.y+16)p.ly=Math.max(p.ly,p.y+16)});
 return L.map(p=>`<line x1="${p.x.toFixed(1)}" x2="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" y2="${base}" stroke="${p.s.c}" stroke-dasharray="2 3" opacity=".7"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="var(--sf)" stroke="${p.s.c}" stroke-width="2.2"/>`).join('')
  +L.map(p=>`<text x="${Math.min(Math.max(p.x,30),320).toFixed(1)}" y="${Math.max(p.ly,t+8).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${p.s.c}" stroke="var(--sf)" stroke-width="3" paint-order="stroke">${fm(p.v,1)}</text>`).join('')}
function hgSvg(h,M){const W=340,H=200,l=44,r=10,t=12,b=30,ser=M.map((m,i)=>({n:m[1],y:h[m[0]]||[],c:WARNA[i]})).filter(s=>s.y.length);if(!ser.length)return '';
 const nx=Math.max(...ser.map(s=>s.y.length)),ym=Math.max(...ser.flatMap(s=>s.y.filter(v=>v!=null)),1)*1.12,st=Math.pow(10,Math.floor(Math.log10(ym))),stp=ym/st>5?st*2:ym/st>2?st:st/2,ymax=Math.ceil(ym/stp)*stp;
 const X=k=>l+k/Math.max(nx-1,1)*(W-l-r),Y=v=>t+(1-v/ymax)*(H-t-b),gy=[];for(let v=0;v<=ymax+1e-9;v+=stp)gy.push(v);
 const xs=Math.max(1,Math.ceil(nx/6/6)*6),gx=[];for(let k=0;k<nx;k+=xs)gx.push(k);
 return `<figure class="pbfig"><svg viewBox="0 0 ${W} ${H}" class="ch" role="img" aria-label="${T('Hidrograf banjir')}">
 ${gy.map(v=>`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--bd)"/><text x="${l-6}" y="${Y(v)+4}" text-anchor="end" font-size="10" fill="var(--mu)">${fm(v,v<10?1:0)}</text>`).join('')}
 ${gx.map(k=>`<text x="${X(k)}" y="${H-14}" text-anchor="middle" font-size="10" fill="var(--mu)">${k}</text>`).join('')}<text x="${(l+W-r)/2}" y="${H-2}" text-anchor="middle" font-size="10" fill="var(--mu)">${T('jam')}</text>
 ${ser.map(s=>`<polyline fill="none" stroke="${s.c}" stroke-width="2.2" stroke-linejoin="round" points="${s.y.map((v,k)=>v==null?'':X(k).toFixed(1)+','+Y(v).toFixed(1)).filter(Boolean).join(' ')}"/>`).join('')}
 ${puncak(ser,X,Y,t,H-b)}</svg>
 <figcaption class="pblg">${ser.map(s=>`<span><i style="background:${s.c}"></i>${s.n}</span>`).join('')} <small>m³/s</small></figcaption><p class="pbket">${T('Debit (m³/s) terhadap waktu (jam). Hidrograf = hujan efektif jam-jaman (Pe, metode SCS-CN) dikonvolusikan dengan hidrograf satuan sintetis tiap metode, ditambah aliran dasar. Puncak tiap garis = Qp pada tabel di bawahnya.')}</p></figure>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pbdet [data-pdt]');if(!b)return;detT=b.dataset.pdt;detRender(document.getElementById('pbdet').dataset.id)});

// ---------- untuk menu pekerjaan ----------
function menu(cur){if(!cur||!me())return '';return `<button type="button" class="shi mi" data-pbm="1"><i class="mic">${SVG(IC.glob,20)}</i><span class="mtx"><b>${T('Publikasikan hasil')}</b><span>${T('Bagikan ringkasan ke Ruang publikasi')}</span></span></button>`}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-pbm]'))setTimeout(terbitSheet,220)});
window.HidroPublik={buka,menu,ringkasan,detailHasil,terbitSheet};
