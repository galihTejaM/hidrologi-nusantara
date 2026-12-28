// ===== Kartu 8.1 Geometri bangunan: satu tempat mengisi ukuran bendungan, check dam, dan sabodam =====
// Isian lama pindah ke sini dengan id tetap (rvtab, rvc, rvb, …, gndas, gnatas, gnvol, krbmode, …). Isian baru disimpan sebagai JSON di #gbdata.
// Kartu penelusuran, banjir desain, keruntuhan, dan 2D mengambil ukuran dari sini. Sebelum jenis bangunan dipilih, semuanya bekerja seperti semula.
// Sesudah jenis dipilih, tinggi dan volume saat runtuh ikut otomatis; nilai lama yang berbeda tetap dipakai sampai pengguna menekan Samakan.
// Rumus dan pemeriksaan: geometri-bangunan.js. Gambar: geometri-gambar.js.
(function(){'use strict';
const HG=HidroGeometri,GB=HidroGambarBangunan,$=id=>document.getElementById(id),p9=$('p9');if(!p9)return;
const angka=v=>{const s=String(v??'').trim().replace(',','.');return s===''?NaN:+s},aman=v=>esc(String(v)),rapi=(v,d=3)=>String(+v.toFixed(d)),tr=t=>plTr(t);
let S={};// isian baru: teks apa adanya
// ---------- daftar isian ----------
// [kunci, label, contoh, id lama (bila ada), keterangan]
const ISI={dasar:['Elevasi dasar (m)','mis. 53','gndas'],puncak:['Elevasi puncak (m)','mis. 101','rvtop'],bt:['Lebar atas (m)'],mh:['Lereng hulu, mendatar per 1 tegak'],ml:['Lereng hilir, mendatar per 1 tegak'],tb:['Tebal di dasar (m)'],
 subTinggi:['Tinggi sub-dam (m)','tidak ada'],subJarak:['Jarak sub-dam dari kaki (m)','tidak ada'],
 laK:['Lintang sandaran kiri','mis. -3,2501'],loK:['Bujur sandaran kiri','mis. 127,0102'],laR:['Lintang sandaran kanan','mis. -3,2525'],loR:['Bujur sandaran kanan','mis. 127,0118'],
 panjang:['Panjang antar sandaran (m)'],lembah:['Lebar dasar lembah (m)'],nilaiLengkung:['Ukuran lengkung as'],jariDasar:['Jari-jari di dasar (m)','sama dengan puncak'],
 air:['Muka air awal (m)','= mercu','rve0'],volume:['Volume tampungan saat runtuh (juta m³)','mis. 50','gnvol'],airRuntuh:['Muka air saat runtuh (m)','mis. 101','gnatas'],
 mercu:['Elevasi mercu spillway (m)','mis. 94','rvc'],lebar:['Lebar spillway (m)','mis. 40','rvb'],cd:['Koefisien debit C','','rvcd','Ambang lebar sampai ogee 1,7–2,2.'],
 peluncur:['Panjang mendatar peluncur (m)'],kolam:['Panjang kolam olak (m)'],olak:['Elevasi dasar kolam olak (m)'],salLebar:['Lebar saluran samping (m)'],salDasar:['Elevasi dasar saluran samping (m)'],
 jumlahPintu:['Jumlah pintu','','rvgn'],lebarPintu:['Lebar satu pintu (m)','mis. 6','rvgb'],bukaan:['Tinggi bukaan (m)','mis. 4','rvga'],ambang:['Elevasi ambang pintu (m)','mis. 86','rvgz'],cdPintu:['Koefisien debit pintu','','rvgc','Lazimnya 0,6–0,7.'],engsel:['Elevasi engsel (m)'],
 tinggiRekahan:['Tinggi rekahan (m)','sama dengan tinggi air','krbhb'],lebarRekahan:['Lebar rekahan rata-rata (m)','rumus','krbb'],waktuRekahan:['Waktu runtuh (jam)','rumus','krbt'],dasarRekahan:['Elevasi dasar rekahan (m)','= elevasi dasar'],tebing:['Tebing rekahan, mendatar per 1 tegak'],lubang:['Elevasi awal rembesan (m)']};
const AWAL={rvcd:'2.1',rvgn:'1',rvgc:'0.6'};
const kotak=k=>{const [l,ph,id,ket]=ISI[k],n=id?`id="${id}"`:`name="gb_${k}"`;return`<div class="fld" data-gbf="${k}"><label${id?` for="${id}"`:''}>${l}</label><input ${n} type="number" step="any" inputmode="decimal"${id?'':` aria-label="${l}"`} placeholder="${ph||''}"${AWAL[id]?` value="${AWAL[id]}"`:''}>${ket?`<small>${ket}</small>`:''}</div>`};
// pilihan bergambar kecil: [nilai, tulisan, garis gambar 48 × 30]
const PIL={kelompok:[['urugan','Bendungan urugan','M2 27H46M5 27L20 7H27L43 27M20 27L22 7M28 27L25 7'],['beton','Bendungan beton','M2 27H46M15 27V5H21L36 27M19 12v3M20 20v3M27 23v2'],['checkdam','Check dam','M2 27H46M15 27L18 13H27L30 27M2 16H17M30 24H46'],['sabo','Sabodam','M2 6L10 6L14 15H34L38 6H46M2 6V27H46V6M10 21h3M22 21h3M34 21h3']],
 as:[['lurus','Lurus','M24 3V27M2 15H14M10 11L14 15L10 19'],['lengkung','Melengkung','M30 3Q14 15 30 27M2 15H13M9 11L13 15L9 19']],
 pelimpah:[['tidak','Tidak ada','M12 6L36 26M36 6L12 26'],['as','Di tubuh bendungan','M24 2V9M24 21V28M20 9H44V21H20ZM4 15H14M10 11L14 15L10 19'],['samping','Di samping (lengan 90°)','M32 2V16M6 16H44V24H6ZM12 5V13M9 10L12 13L15 10M22 5V13M19 10L22 13L25 10']],
 pintu:[['tidak','Tidak ada','M12 6L36 26M36 6L12 26'],['sorong','Pintu sorong','M4 27H44M24 3V12M20 3H28M22 12H26V23H22ZM14 3V10M34 3V10'],['radial','Pintu radial','M4 27H44M18 7Q10 15 18 24M18 7L34 15L18 24M34 13a2 2 0 1 0 .1 0']],
 letakPintu:[['as','Di tubuh bendungan','M24 2V28M21 9H27V21H21ZM4 15H14M10 11L14 15L10 19'],['lengan','Di samping (lengan 90°)','M32 2V20M6 20H32M12 17H26V23H12ZM18 4V12M15 9L18 12L21 9']],
 runtuh:[['tidak','Tidak runtuh','M2 27H46M12 27L20 9H28L38 27M2 14H17'],['limpas','Air melimpas puncak','M2 27H46M12 27L20 11H28L38 27M2 7H26Q36 9 42 24'],['atas','Rembesan atas','M2 27H46M12 27L20 7H28L38 27M2 11H18M19 13H32'],['tengah','Rembesan tengah','M2 27H46M12 27L20 7H28L38 27M2 11H18M15 18H35'],['bawah','Rembesan bawah','M2 27H46M12 27L20 7H28L38 27M2 11H18M12 24H38']]};
const SISI=[['kiri','Kiri'],['tengah','Di tengah'],['kanan','Kanan']];PIL.sisiPelimpah=PIL.sisiPintu=PIL.sisiRekahan=SISI;PIL.cembung=[['hulu','Cembung ke hulu'],['hilir','Cembung ke hilir']];PIL.arah=[['sungai','Kembali ke sungai'],['lain','Ke saluran lain']];
// panjang bawah = lereng × tinggi: cara lain mengisi lereng, jadi yang disimpan hanya lerengnya
const panjangBawah=(k,l)=>`<div class="fld" data-gbf="${k}"><label>${l}</label><input name="gbj_${k}" type="number" step="any" inputmode="decimal" aria-label="${l}"></div>`;
const pilih=(k,label)=>`<div class="gbp" role="group" aria-label="${label}" data-gbk="${k}"><span class="gbl">${label}</span><div class="gbc${PIL[k][0][2]?'':' gbt'}">${PIL[k].map(([v,t,d])=>`<button type="button" name="gbpil" value="${k}:${v}" aria-pressed="false">${d?`<svg viewBox="0 0 48 30" aria-hidden="true"><path d="${d}"/></svg>`:''}<span>${t}</span></button>`).join('')}</div></div>`;
const sel=(k,label,O)=>`<div class="fld" data-gbf="${k}"><label>${label}</label><select name="gb_${k}" aria-label="${label}">${O.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></div>`;
const g=(...k)=>`<div class="g">${k.map(x=>x[0]==='<'?x:kotak(x)).join('')}</div>`;
const st=document.createElement('style');st.textContent=`.gbl{display:block;font-weight:600;font-size:14px;margin:12px 0 6px}.gbc{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}.gbc button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:44px;padding:8px 6px;border:1.5px solid var(--bd);border-radius:10px;background:var(--sf);color:var(--tx);font:inherit;font-size:13px;line-height:1.3;cursor:pointer;text-align:center}
.gbc svg{width:48px;height:30px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.gbc button[aria-pressed=true]{border-color:var(--c1);background:var(--ac);box-shadow:0 0 0 1px var(--c1);font-weight:600}.gbar[hidden],.gbp[hidden],[data-gbf][hidden]{display:none!important}
.gbar{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 8px}.gbar .btn{margin:0;min-height:44px}.gbar .btn[aria-pressed=true]{border-color:var(--c1);background:var(--ac);font-weight:600}.gbkv{border-radius:10px;overflow:hidden;background:#0d1217;position:relative}.gbkv svg{display:block}.gbpg{touch-action:none;outline:none}.gbpg:focus-visible circle:last-child{stroke-width:6}.gbkos{color:#e6ebf1;padding:28px 16px;text-align:center;font-size:14px;line-height:1.5}
.gbck{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}.gbck button{width:100%;display:flex;gap:10px;align-items:center;text-align:left;min-height:44px;padding:8px 10px;border:1px solid var(--bd);border-radius:10px;background:var(--sf);color:var(--tx);font:inherit;font-size:14px;line-height:1.35;cursor:pointer}.gbck i{flex:0 0 auto;font-style:normal;font-size:12px;font-weight:700;border:1.5px solid var(--c2);border-radius:999px;padding:2px 8px}.gbck .wajib i{border-color:var(--c1)}.gbkr{display:flex;flex-wrap:wrap;gap:6px}.gbkr button{border:1px dashed var(--mu);border-radius:999px;background:none;color:var(--tx);font:inherit;font-size:13px;min-height:44px;padding:4px 12px;cursor:pointer}
.gbdlg{border:0;padding:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#0d1217;color:#f2f2f2}.gbdlg[open]{display:flex;flex-direction:column;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);box-sizing:border-box}.gbdlg .gbar{margin:0;padding:8px;flex-wrap:nowrap;overflow-x:auto;flex:0 0 auto}.gbdlg .btn{background:#1c2630;color:#f2f2f2;border-color:#3b4856;white-space:nowrap;flex:0 0 auto}.gbdlg .btn[aria-pressed=true]{background:#1d4ed8;border-color:#7cb8ff}.gbdlg .gbkv{flex:1;min-height:0;border-radius:0;touch-action:none}.gbdlg .gbkv svg{height:100%}
.gbis{display:flex;gap:8px;overflow-x:auto;padding:8px;border-top:1px solid #3b4856;flex:0 0 auto}.gbis label{flex:0 0 132px;font-size:12px;line-height:1.3;display:flex;flex-direction:column;justify-content:space-between;gap:4px;color:#d5dbe1}.gbis input{width:100%;box-sizing:border-box;min-height:44px;font-size:16px;background:#1c2630;color:#f2f2f2;border:1px solid #55636f;border-radius:8px;padding:6px 8px}#gbtab{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}#gbtab .btn{flex:0 0 auto}#gbtab:empty{display:none}@media (max-width:599px){.gbc:has(>:nth-child(4):last-child){grid-template-columns:1fr 1fr}#gbbox .g{grid-template-columns:repeat(2,minmax(0,1fr));align-items:end}#gbbox .g>.fld:has(textarea),#gbbox .g>div:not(.fld),#gbbox .g>.fld:has(select){grid-column:1/-1}}@media (orientation:landscape) and (max-height:520px){.gbdlg .gbar{padding:4px 8px}.gbis{padding:4px 8px}.gbis label{flex-direction:row;align-items:center;flex:0 0 210px}}`;document.head.appendChild(st);

const box=document.createElement('div');box.className='card norc';box.id='gbbox';box.dataset.nilai='';
box.innerHTML=`<h2>Geometri bangunan</h2><div class="sub kk">Pilih jenis bangunan, isi ukurannya, lalu gambarnya dibuat otomatis.</div>
 ${pilih('kelompok','Jenis bangunan')}<div class="g">${sel('jenis','Tipe tubuh',[])}</div>
 <p class="gbar"><button type="button" class="btn" name="gbaksi" value="contoh">Isi angka contoh</button></p><div id="gbkabar"></div>
 <div class="gbar" id="gbtab" role="group" aria-label="Pilih gambar"></div><div class="gbkv" id="gbkv"></div><div class="sm" id="gbket"></div><div id="gblap" hidden></div>
 <div class="gbar norc" id="gbalat"><button type="button" class="btn" name="gbaksi" value="geser" aria-pressed="false">Geser titik</button><button type="button" class="btn" name="gbaksi" value="penuh">Layar penuh</button><button type="button" class="btn" name="gbaksi" value="png">Unduh PNG</button><button type="button" class="btn" name="gbaksi" value="dxf">Unduh DXF</button></div>
 <div id="gbcek" class="norc"></div>
 ${lip('gbtubuh','Ukuran tubuh',g('dasar','puncak','bt','mh','ml')+panjangBawah('mh','Panjang bawah hulu (m)')+panjangBawah('ml','Panjang bawah hilir (m)')+g('tb','subTinggi','subJarak')+'<div class="sm" id="gblb"></div>',1)}
 ${lip('gbas','Letak as dan sandaran',pilih('as','Bentuk as')+pilih('cembung','Arah lengkung')+g(sel('ukur','Ukuran lengkung yang diisi',[['f','Tinggi lengkung f (m)'],['R','Jari-jari R (m)'],['t','Sudut pusat (derajat)']]),'nilaiLengkung','jariDasar')+g('laK','loK','laR','loR','panjang','lembah')+'<div class="sm">Kiri dan kanan menurut arah menghadap hilir. Bila koordinat terisi, panjangnya dihitung sendiri.</div>')}
 ${lip('gbtampung','Tampungan dan muka air',`<div class="g"><div class="fld" data-gbf="kurva"><label for="rvtab">Lengkung kapasitas: elevasi (m), tampungan (juta m³)</label><textarea id="rvtab" rows="7" spellcheck="false" placeholder="Elevasi&#9;Tampungan&#10;100&#9;0&#10;110&#9;5,2&#10;120&#9;18,6&#10;..." style="width:100%;font-family:ui-monospace,monospace;font-size:12px"></textarea></div><div>${kotak('air')}${kotak('volume')}</div></div>`)}
 ${lip('gbspill','Spillway',pilih('pelimpah','Letak spillway')+pilih('sisiPelimpah','Sisi')+g('mercu','lebar','cd')+g('peluncur','kolam','olak','salLebar','salDasar')+pilih('arah','Air dialirkan')+'<div class="sm">Peluncur, kolam olak, saluran samping, dan arah aliran baru dipakai di gambar.</div>')}
 ${lip('gbpintu','Pintu air',pilih('pintu','Jenis pintu')+pilih('letakPintu','Letak pintu')+pilih('sisiPintu','Sisi')+g('jumlahPintu','lebarPintu','bukaan','ambang','cdPintu','engsel')+'<div class="sm" data-gbf="ketRadial">Debit pintu radial sementara memakai rumus lubang yang sama dengan pintu sorong.</div>')}
 ${lip('gbruntuh','Keruntuhan',pilih('runtuh','Cara runtuh')+pilih('sisiRekahan','Letak rekahan')+g('airRuntuh',`<div class="fld" data-gbf="bahan"><label for="krbmat">Bahan timbunan</label><select id="krbmat"><option value="tanah">Tanah homogen, mudah tererosi</option><option value="inti">Berinti kedap air atau urugan batu</option></select></div>`,'tinggiRekahan','lebarRekahan','waktuRekahan','dasarRekahan','tebing','lubang')+'<div hidden><select id="krbmode" aria-label="Mode bobol"><option value="limpas">Limpas di atas puncak (overtopping)</option><option value="piping">Rembesan (piping)</option></select></div>')}
 <input type="hidden" id="gbdata" value="">
 ${rinci('<b>Rumus:</b> lebar bawah = lebar atas + (lereng hulu + lereng hilir) × tinggi; as melengkung R = L²/(8f) + f/2, sudut = 2·arcsin(L/2R), panjang puncak = R × sudut (radian).','<b>Rujukan:</b> geometri tali busur; taksiran lebar atas urugan 3,6·H^(1/3) − 3 (Sosrodarsono &amp; Takeda); jarak sandaran dihitung di permukaan bumi berbentuk bola.','<b>Catatan:</b> tanda * berarti taksiran, hanya untuk gambar dan tidak dipakai di hitungan debit; stabilitas lereng tidak dihitung.')}`;
const rb=$('rvbox');p9.insertBefore(box,rb||p9.firstChild);

// ---------- keadaan ----------
const nilai=k=>ISI[k]&&ISI[k][2]?($(ISI[k][2])||{}).value:S[k],num=k=>angka(nilai(k)),isiTeks=v=>v!==undefined&&String(v).trim()!=='';
// pilihan yang belum pernah diketuk dibaca dari isian lama
function pil(k){if(S[k])return S[k];
 if(k==='pelimpah')return isiTeks(nilai('mercu'))||isiTeks(nilai('lebar'))?'as':'';if(k==='pintu')return ['ambang','lebarPintu','bukaan'].some(x=>isiTeks(nilai(x)))?'sorong':'';
 if(k==='runtuh')return $('krbmode').value==='piping'?'tengah':'limpas';if(k==='kelompok')return HG.kel(S.jenis);
 return{as:S.jenis==='busur'?'lengkung':'lurus',cembung:'hulu',ukur:S.jenis==='busur'?'t':'f',letakPintu:'as',sisiPelimpah:'kanan',sisiPintu:'kanan',sisiRekahan:'tengah',arah:'sungai'}[k]||''}
function baca(){const G={jenis:S.jenis||''};Object.keys(ISI).forEach(k=>G[k]=num(k));['pelimpah','pintu','runtuh','as','cembung','ukur','letakPintu','sisiPelimpah','sisiPintu','sisiRekahan','arah'].forEach(k=>G[k]=pil(k));const T=rvParse();G.E=T.E;G.S=T.S;
 const R=window.HidroRuntuh&&HidroRuntuh.isian&&HG.urugan(G.jenis)&&G.runtuh!=='tidak'?HidroRuntuh.bobol(HidroRuntuh.isian()):null;G.lebarKira=R?R.B:NaN;return G}
function simpan(){const h=$('gbdata'),v=Object.keys(S).length?JSON.stringify(S):'';if(h.value===v)return;h.value=v;h.dispatchEvent(new Event('input',{bubbles:true}));h.dispatchEvent(new Event('change',{bubbles:true}))}
function tulis(id,v){const e=$(id);if(!e||e.value===v)return false;e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true}
function atur(k,v){if(ISI[k]&&ISI[k][2])tulis(ISI[k][2],v);else{if(v==='')delete S[k];else S[k]=v;simpan()}}
function pakai(k,v){// satu pilihan diketuk
 if(k==='kelompok'){if(HG.kel(S.jenis)===v)return;return pakai('jenis',{urugan:'homogen',beton:'gaya'}[v]||v)}
 // lereng urugan tidak berlaku untuk beton: disimpan per kelompok dan kembali saat jenisnya dipilih lagi
 if(k==='jenis'&&S.jenis&&HG.kel(v)!==HG.kel(S.jenis)){const L=S.lereng||(S.lereng={});L[HG.kel(S.jenis)]=[S.mh,S.ml];const [a,b]=L[HG.kel(v)]||[];S.mh=a;S.ml=b;if(a==null)delete S.mh;if(b==null)delete S.ml}
 S[k]=v;if(k==='jenis'){const u=HG.urugan(v);if(u||HG.kel(v)==='beton')tulis('sjtipe',u?'urukan':'beton');if(u)tulis('krbmat',v==='homogen'?'tanah':'inti');if((v==='busur')!==(S.ukur==='t')){delete S.ukur;delete S.nilaiLengkung}if(v==='busur')delete S.as}
 if(k==='ukur')delete S.nilaiLengkung;if(k==='runtuh'&&v!=='tidak')tulis('krbmode',v==='limpas'?'limpas':'piping');if(k==='runtuh')delete S.lubang;simpan();nanti()}

// ---------- isian yang ikut otomatis di kartu lain ----------
const IKUT=[['sjh','Tinggi bendungan','m'],['krbhw','Tinggi air saat runtuh hw','m'],['krbv','Volume saat runtuh Vw','juta m³'],['krbas','Luas muka air','km²']];
const memuat=()=>document.documentElement.classList.contains('restoring')||!!(window.HidroProyek&&HidroProyek.memulihkan&&HidroProyek.memulihkan());
let beda=[];
function turunan(G){const R=HG.saatRuntuh(G);return{sjh:G.puncak>G.dasar?rapi(G.puncak-G.dasar,2):'',krbhw:isFinite(R.hw)?rapi(R.hw):'',krbv:isFinite(R.V)?rapi(R.V):'',krbas:isFinite(R.A)?rapi(R.A):''}}
function selaras(G){beda=[];if(!S.jenis||memuat())return;const D=turunan(G),I=new Set(S.ikut||[]),dulu=[...I].join();
 IKUT.forEach(([id,nm,sat])=>{const e=$(id);if(!e)return;const v=D[id],ini=e.value;if(I.has(id)||ini===''){if(v===''&&!I.has(id))return;I.add(id);tulis(id,v)}else if(v!==''&&Math.abs(angka(ini)-angka(v))<=1e-9*Math.max(1,Math.abs(angka(v))))I.add(id);else if(v!=='')beda.push([nm,ini,v,sat])});
 if([...I].join()!==dulu){S.ikut=[...I];simpan()}}
// nilai yang ikut ditampilkan di kartu pemakainya; isian tersembunyinya memakai id lama
function tampilIkut(){IKUT.forEach(([id])=>{const e=document.querySelector(`[data-ikut="${id}"]`),i=$(id);if(!e||!i)return;const v=angka(i.value),t=isFinite(v)?f(v,Math.min(3,(String(i.value).split('.')[1]||'').length)):tr('belum diisi');if(e.textContent!==t)e.textContent=t})
 const b=document.querySelector('[data-ikut="sjtipe"]');if(b){const v=($('sjtipe')||{}).value,t=v==='beton'?'Beton':'Urukan';if(b.dataset.v!==t){b.dataset.v=t;b.textContent=t}}}

// ---------- gambar ----------
const PENDEK={atas:'Tampak atas',melintang:'Melintang',sepanjang:'Sepanjang as',spillway:'Spillway',pintu:'Pintu'};
let lihat='atas',V=[],geser=false,pegang=null,dlg=null,kamera=null;
const F=(v,d)=>f(v,d),W0=()=>Math.max(280,Math.round($('gbkv').clientWidth||320));
const namaIsi=k=>tr(ISI[k]?ISI[k][0]:k);
function lukis(){const wadah=dlg&&dlg.open?dlg.querySelector('.gbkv'):$('gbkv');if(!wadah||!wadah.clientWidth)return;const G=baca(),U=HG.ukuran(G);V=GB.buat(G,U,F,tr);
 if(!V.some(v=>v.id===lihat))lihat='atas';const kv=V.find(v=>v.id===lihat),ada=!!kv;$('gbalat').hidden=!ada;
 [$('gbtab'),dlg&&dlg.querySelector('.gbtb')].forEach(e=>{if(!e)return;const h=V.map(v=>`<button type="button" class="btn" name="gblihat" value="${v.id}" aria-pressed="${v.id===lihat}" aria-label="${v.judul}">${PENDEK[v.id]}</button>`).join('');if(e.__h!==h){e.__h=h;e.innerHTML=h}});
 const kt=ada?(U.kira.length?'<span>Tanda * berarti taksiran: hanya untuk gambar, tidak dipakai di hitungan debit.</span> ':'')+(kv.vx>1?`<span>Skala tegak ${f(kv.vx,1)} kali skala mendatar.</span>`:''):'';if($('gbket').__h!==kt){$('gbket').__h=kt;$('gbket').innerHTML=kt}
 if(!ada){const h=`<div class="gbkos"><span>Pilih jenis bangunan, lalu isi elevasi dasar dan puncak. Gambarnya muncul di sini.</span> <b>[data perlu dilengkapi]</b></div>`;if(wadah.__h!==h){wadah.__h=h;wadah.innerHTML=h}return}
 if(pegang)kv.box=pegang.box;const penuh=wadah!==$('gbkv'),o={W:penuh?wadah.clientWidth:W0(),tema:'gelap',awal:'gbp',judul:tr(kv.judul),pegang:geser,nama:namaIsi,huruf:penuh&&wadah.clientWidth>700?14:11};if(penuh)o.tinggi=wadah.clientHeight;else if(o.W>560){o.tinggi=440;o.huruf=12}// batas tinggi grafik di laptop, supaya hurufnya tidak mengecil
 const R=GB.svg(kv,o),fokus=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.gbp:undefined;if(wadah.__h===R.s)return;wadah.__h=R.s;wadah.innerHTML=R.s;wadah.__t=R.t;if(penuh&&kamera)bingkai();if(fokus!==undefined&&!pegang){const e=wadah.querySelector(`[data-gbp="${fokus}"]`);if(e)e.focus({preventScroll:true})}}
// geser titik: jarak layar diubah ke meter, lalu nilainya ditulis ke isian saat jari diangkat
const BULAT={mh:2,ml:2};
function terap(p,kv,x,y,akhir){const v=p.nilai?p.nilai(p.a==='y'?y:x):p.a==='y'?y:x,d=BULAT[p.id]||1,t=rapi(Math.max(['mh','ml'].includes(p.id)?0:-1e5,v),d);
 if(akhir)atur(p.id,t);else if(ISI[p.id][2])$(ISI[p.id][2]).value=t;else S[p.id]=t}
function titikSvg(e,wadah){const s=wadah.querySelector('svg'),m=s.getScreenCTM().inverse(),q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m);return[wadah.__t.balikX(q.x),wadah.__t.balikY(q.y)]}
function pasangGeser(w){
 w.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-gbp]');if(!h||!geser)return;e.preventDefault();e.stopPropagation();const kv=V.find(v=>v.id===lihat);pegang={i:+h.dataset.gbp,p:kv.pegang[+h.dataset.gbp],box:kv.box,id:e.pointerId};w.setPointerCapture(e.pointerId)},true);
 w.addEventListener('pointermove',e=>{if(!pegang||e.pointerId!==pegang.id)return;const [x,y]=titikSvg(e,w);pegang.xy=[x,y];terap(pegang.p,null,x,y);cancelAnimationFrame(w._r);w._r=requestAnimationFrame(()=>lukis())});
 const lepas=e=>{if(!pegang||e.pointerId!==pegang.id)return;const q=pegang;pegang=null;if(q.xy){const k=ISI[q.p.id][2];if(k){const v=$(k).value;$(k).value='';tulis(k,v)}terap(q.p,null,...q.xy,true);simpan()}w.__h='';nanti()};
 w.addEventListener('pointerup',lepas);w.addEventListener('pointercancel',lepas);
 w.addEventListener('keydown',e=>{const h=e.target.closest&&e.target.closest('[data-gbp]'),d={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowRight:[1,0],ArrowLeft:[-1,0]}[e.key];if(!h||!d)return;const kv=V.find(v=>v.id===lihat),p=kv.pegang[+h.dataset.gbp],l=(kv.box[2]-kv.box[0])/200;e.preventDefault();terap(p,kv,p.x+d[0]*l,p.y+(p.a==='y'?d[1]*Math.max(.1,l/5):0),true);nanti()})}
pasangGeser($('gbkv'));

// ---------- layar penuh: cubit untuk memperbesar, geser untuk memindah ----------
function bingkai(){const s=dlg.querySelector('.gbkv svg');if(s&&kamera)s.setAttribute('viewBox',kamera.map(v=>v.toFixed(1)).join(' '))}
function zoom(k,cx,cy){const s=dlg.querySelector('.gbkv svg');if(!s)return;const t=dlg.querySelector('.gbkv').__t,[x,y,w,h]=kamera||[0,0,t.W,t.H],w1=Math.min(t.W,Math.max(t.W/12,w/k)),q=w1/w;kamera=w1>=t.W?null:[cx-(cx-x)*q,cy-(cy-y)*q,w1,h*q];if(kamera)bingkai();else s.setAttribute('viewBox',`0 0 ${t.W} ${t.H}`)}
const MASUKAN={atas:['panjang','lembah','lebar','nilaiLengkung','lebarPintu'],melintang:['puncak','dasar','bt','mh','ml','tb','air'],sepanjang:['puncak','dasar','panjang','mercu','lebar','ambang'],spillway:['mercu','lebar','peluncur','kolam','olak','salLebar','salDasar'],pintu:['ambang','bukaan','lebarPintu','jumlahPintu','engsel']};
function bilah(){const e=dlg&&dlg.querySelector('.gbis');if(!e||e.contains(document.activeElement))return;const h=(MASUKAN[lihat]||[]).filter(k=>!sembunyi(k)).map(k=>`<label><span>${ISI[k][0]}</span><input type="number" step="any" inputmode="decimal" name="gbl_${k}" value="${aman(nilai(k)??'')}" placeholder="${aman(petunjuk[k]||'')}"></label>`).join('');if(e.__h!==h){e.__h=h;e.innerHTML=h}}
function bukaPenuh(){if(!dlg){dlg=document.createElement('dialog');dlg.className='gbdlg';dlg.setAttribute('aria-label',tr('Gambar bangunan layar penuh'));dlg.innerHTML=`<div class="gbar"><button type="button" class="btn" name="gbaksi" value="tutup" aria-label="Tutup layar penuh">✕</button><span class="gbtb" style="display:contents"></span><button type="button" class="btn" name="gbaksi" value="geser" aria-pressed="false">Geser titik</button><button type="button" class="btn" name="gbaksi" value="besar" aria-label="Perbesar">+</button><button type="button" class="btn" name="gbaksi" value="kecil" aria-label="Perkecil">−</button><button type="button" class="btn" name="gbaksi" value="pas">Pas layar</button></div><div class="gbkv"></div><div class="gbis"></div>`;box.append(dlg);
  const w=dlg.querySelector('.gbkv'),J=new Map();pasangGeser(w);let d0=0;
  const px=e=>{const m=w.querySelector('svg').getScreenCTM().inverse(),q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m);return[q.x,q.y]};
  w.addEventListener('pointerdown',e=>{if(pegang||!w.querySelector('svg'))return;J.set(e.pointerId,[e.clientX,e.clientY]);w.setPointerCapture(e.pointerId);d0=0});
  w.addEventListener('pointermove',e=>{if(pegang||!J.has(e.pointerId))return;const l=J.get(e.pointerId),b=[e.clientX,e.clientY];J.set(e.pointerId,b);if(J.size===1){if(!kamera)return;const s=w.querySelector('svg').getScreenCTM().a;kamera[0]-=(b[0]-l[0])/s;kamera[1]-=(b[1]-l[1])/s;bingkai()}
   else{const [p,q]=[...J.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d0&&d>0){const c=px({clientX:(p[0]+q[0])/2,clientY:(p[1]+q[1])/2});zoom(d/d0,c[0],c[1])}d0=d}});
  const pergi=e=>{J.delete(e.pointerId);d0=0};w.addEventListener('pointerup',pergi);w.addEventListener('pointercancel',pergi);w.addEventListener('wheel',e=>{e.preventDefault();const c=px(e);zoom(e.deltaY<0?1.2:1/1.2,c[0],c[1])},{passive:false});
  dlg.addEventListener('close',()=>{if(history.state&&history.state.gbp)history.back();kamera=null;$('gbkv').__h='';lukis();const b=box.querySelector('#gbalat [value=penuh]');if(b)b.focus({preventScroll:true})});
  dlg.addEventListener('change',e=>{const m=/^gbl_(\w+)$/.exec(e.target.name||'');if(!m)return;e.stopPropagation();atur(m[1],e.target.value);nanti()});
  addEventListener('popstate',()=>{if(dlg.open)dlg.close()});new ResizeObserver(()=>{if(dlg.open){kamera=null;w.__h='';lukis()}}).observe(w)}
 kamera=null;dlg.showModal();history.pushState({gbp:1},'');bilah();lukis();tombolGeser()}
const tombolGeser=()=>box.querySelectorAll('[name=gbaksi][value=geser]').forEach(b=>b.setAttribute('aria-pressed',geser));

// laporan 11.2: semua gambar di kertas putih, dipasang hanya selama laporan disusun
box.lapor=ya=>{const e=$('gblap');e.hidden=!ya;if(!ya){e.innerHTML='';return}const G=baca(),U=HG.ukuran(G);e.innerHTML=GB.buat(G,U,F,t=>t).map(v=>GB.svg(v,{W:640,tinggi:520,huruf:12,tema:'putih',awal:'gbl'+v.id,kelas:'ch',judul:v.judul,nama:namaIsi}).s).join('')};

// ---------- unduhan ----------
const berkas=x=>`Geometri bangunan ${((PG.pl&&PG.pl.das)||'DAS').replace(/[\\/:*?"<>|]+/g,' ').trim()||'DAS'}.${x}`;
async function unduh(k){const G=baca(),U=HG.ukuran(G),V=GB.buat(G,U,F,tr);if(!V.length)return;
 if(k==='dxf'){V.forEach(v=>v.judulT=tr(v.judul).toUpperCase());return HidroSimpan.save({filename:berkas('dxf'),data:new Blob([GB.dxf(V)],{type:'application/dxf'})})}
 const ket=[tr('Satuan meter. Kiri dan kanan menurut arah menghadap hilir.')];if(U.kira.length)ket.push(tr('Tanda * berarti taksiran: hanya untuk gambar, tidak dipakai di hitungan debit.'));if(S.contoh)ket.push(tr('Angka contoh, bukan data bangunan nyata.'));
 const L=GB.lembarSvg(V,{F,T:tr,ket,nama:`${tr(HG.JENIS[G.jenis][1])} · ${(PG.pl&&PG.pl.das)||'DAS'}`}),im=new Image();await new Promise((a,b)=>{im.onload=a;im.onerror=b;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(L.s)});
 const c=document.createElement('canvas');c.width=L.W*2;c.height=L.H*2;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);return HidroSimpan.save({filename:berkas('png'),data:await new Promise(o=>c.toBlob(o,'image/png'))})}

// ---------- tampilan isian ----------
let petunjuk={};
const KT={tb:G=>G.jenis==='busur',mh:G=>G.jenis!=='busur',ml:G=>G.jenis!=='busur',subTinggi:G=>HG.rendah(G.jenis),subJarak:G=>HG.rendah(G.jenis),nilaiLengkung:G=>G.as==='lengkung',ukur:G=>G.as==='lengkung',jariDasar:G=>G.jenis==='busur',cembung:G=>G.as==='lengkung',as:G=>G.jenis!=='busur',
 sisiPelimpah:G=>G.pelimpah!=='tidak',mercu:G=>G.pelimpah!=='tidak',lebar:G=>G.pelimpah!=='tidak',cd:G=>G.pelimpah!=='tidak',peluncur:G=>G.pelimpah!=='tidak',kolam:G=>G.pelimpah!=='tidak',olak:G=>G.pelimpah!=='tidak',salLebar:G=>G.pelimpah==='samping',salDasar:G=>G.pelimpah==='samping',
 arah:G=>G.pelimpah!=='tidak'||G.pintu!=='tidak',letakPintu:G=>G.pintu!=='tidak',sisiPintu:G=>G.pintu!=='tidak',jumlahPintu:G=>G.pintu!=='tidak',lebarPintu:G=>G.pintu!=='tidak',bukaan:G=>G.pintu!=='tidak',ambang:G=>G.pintu!=='tidak',cdPintu:G=>G.pintu!=='tidak',engsel:G=>G.pintu==='radial',ketRadial:G=>G.pintu==='radial',
 airRuntuh:G=>G.runtuh!=='tidak',volume:G=>G.runtuh!=='tidak',bahan:G=>!G.jenis,sisiRekahan:G=>G.runtuh!=='tidak',tinggiRekahan:G=>G.runtuh!=='tidak',lebarRekahan:G=>G.runtuh!=='tidak',waktuRekahan:G=>G.runtuh!=='tidak',dasarRekahan:G=>G.runtuh!=='tidak',tebing:G=>G.runtuh!=='tidak',lubang:G=>G.runtuh!=='tidak'&&G.runtuh!=='limpas',jenis:G=>['urugan','beton'].includes(HG.kel(G.jenis))};
let GK={};const sembunyi=k=>!!(KT[k]&&!KT[k](GK));
const TANDA={wajib:'Wajib',salah:'Tidak wajar',kira:'Taksiran'};
function segarkan(){const G=GK=baca();selaras(G);tampilIkut();const U=HG.ukuran(G),C=HG.periksa(G);
 if(S.jenis){if(!pil('pelimpah'))C.push({id:'pelimpah',t:'Pilih letak spillway',k:'wajib'});if(!pil('pintu'))C.push({id:'pintu',t:'Pilih jenis pintu',k:'wajib'})}
 box.querySelectorAll('[data-gbf]').forEach(e=>e.hidden=sembunyi(e.dataset.gbf));box.querySelectorAll('.gbp').forEach(e=>{const k=e.dataset.gbk;e.hidden=sembunyi(k);const v=pil(k);e.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.value===k+':'+v))});
 const js=box.querySelector('[name=gb_jenis]'),kl=HG.kel(G.jenis),h=Object.entries(HG.JENIS).filter(([,v])=>v[0]===kl).map(([k,v])=>`<option value="${k}">${v[1]}</option>`).join('');if(js.__h!==h){js.__h=h;js.innerHTML=h}if(G.jenis)js.value=G.jenis;box.querySelector('[name=gb_ukur]').value=pil('ukur');
 // taksiran tampil sebagai petunjuk di kotak yang masih kosong
 petunjuk={};if(U.siap){const D={bt:U.bt,mh:U.mh,ml:U.ml,tb:U.lb,panjang:U.L,lembah:U.lembah,air:U.air,nilaiLengkung:U.B&&G.ukur==='t'?U.B.sudut:NaN};if(U.P)Object.assign(D,{peluncur:U.P.peluncur,kolam:U.P.kolam,olak:U.P.olak,salLebar:U.P.ws,salDasar:U.P.es});if(U.D)D.engsel=U.D.engsel;if(U.R)Object.assign(D,{tebing:U.R.z,lubang:U.R.lubang});for(const k in D)if(isFinite(D[k])&&!isFinite(G[k]))petunjuk[k]='± '+f(D[k],BULAT[k]||1)}
 for(const k in ISI)if(!ISI[k][2]){const e=box.querySelector(`[name=gb_${k}]`);if(!e)continue;const v=S[k]??'';if(e!==document.activeElement&&e.value!==v)e.value=v;const p=petunjuk[k]||ISI[k][1]||'';if(e.placeholder!==p)e.placeholder=p}
 ['mh','ml'].forEach(k=>{const e=box.querySelector(`[name=gbj_${k}]`),x=U.siap?U[k]*U.H:NaN,v=isFinite(G[k])&&U.siap?rapi(x,2):'',p=U.siap?'± '+f(x,1):tr('isi elevasi dulu');e.disabled=!U.siap;if(e!==document.activeElement&&e.value!==v)e.value=v;if(e.placeholder!==p)e.placeholder=p});
 {const e=$('gnatas'),p=S.jenis&&isFinite(HG.saatRuntuh(G).e)?f(HG.saatRuntuh(G).e,2):ISI.airRuntuh[1];if(e.placeholder!==p)e.placeholder=p;const q=$('gnvol'),R=S.jenis?HG.saatRuntuh(Object.assign({},G,{volume:NaN})):{},t=isFinite(R.V)?f(R.V,3):ISI.volume[1];if(q.placeholder!==t)q.placeholder=t}
 const lb=U.siap?`<span>Tinggi tubuh</span> <b class="notr">${f(U.H,2)} m</b>, <span>lebar bawah</span> <b class="notr">${f(U.lb,2)} m</b>, <span>panjang puncak</span> <b class="notr">${f(U.S,2)} m${U.kira.includes('L')?' *':''}</b>`:'';if($('gblb').__h!==lb){$('gblb').__h=lb;$('gblb').innerHTML=lb}
 // daftar kelengkapan: ketuk untuk menuju isiannya
 const w=C.filter(c=>c.k==='wajib'),x=C.filter(c=>c.k==='salah'),q=C.filter(c=>c.k==='kira'),b=c=>`<li class="${c.k}"><button type="button" name="gbke" value="${c.id}"><i>${TANDA[c.k]}</i><span>${c.t}</span></button></li>`;
 const hc=!S.jenis?'':(w.length||x.length?`<h3 class="krbh">Yang perlu dilengkapi</h3><ul class="gbck">${[...w,...x].map(b).join('')}</ul>${w.length?'<p class="sm"><b>[data perlu dilengkapi]</b></p>':''}`:'<div class="ok mt"><b>Isian wajib lengkap.</b></div>')+(q.length?`<details class="lip" id="gbtaksir"><summary>${q.length} ukuran masih taksiran</summary><div class="gbkr">${q.map(c=>`<button type="button" name="gbke" value="${c.id}">${c.t}</button>`).join('')}</div></details>`:'');
 if($('gbcek').__h!==hc){const buka=($('gbtaksir')||{}).open;$('gbcek').__h=hc;$('gbcek').innerHTML=hc;if(buka&&$('gbtaksir'))$('gbtaksir').open=true}
 const hk=(beda.length?`<div class="w mt"><b>Nilai lama berbeda dan masih dipakai.</b> ${beda.map(([n,a,c,s])=>`<span class="ikb"><span>${n}</span>: <b class="notr">${f(angka(a),2)}</b>, <span>menurut geometri</span> <b class="notr">${f(angka(c),2)}</b> <span>${s}</span></span>`).join('; ')}. <button type="button" class="btn sg" name="gbaksi" value="samakan">Samakan dengan geometri</button></div>`:'')+(S.contoh?'<div class="nt mt"><b>Angka contoh.</b> <span>Bukan data bangunan nyata; ganti dengan data Anda.</span> <button type="button" class="btn sg" name="gbaksi" value="hapus">Hapus angka contoh</button></div>':'');
 if($('gbkabar').__h!==hk){$('gbkabar').__h=hk;$('gbkabar').innerHTML=hk}
 const isi=!!S.jenis||['dasar','puncak','mercu','lebar','ambang','volume'].some(k=>isiTeks(nilai(k)))||G.E.length>0;box.classList.toggle('norc',!isi);const n=S.jenis?(w.length?'':HG.JENIS[G.jenis][1]+(U.siap?` · ${f(U.H,1)} m`:'')):'';box.dataset.nilai=n;try{ccApply(9)}catch(_){}
 if(dlg&&dlg.open)bilah();lukis()}
let tm=0;const nanti=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{segarkan()}catch(e){console.error(e)}},120)};

// ---------- peristiwa ----------
function pulihkan(){let o={};try{o=JSON.parse($('gbdata').value||'{}')}catch(_){}S=o&&typeof o==='object'&&!Array.isArray(o)?o:{};if(S.jenis&&!HG.JENIS[S.jenis])delete S.jenis;nanti()}
box.addEventListener('input',e=>{const m=/^gb_(\w+)$/.exec(e.target.name||'');if(m&&e.target.tagName==='INPUT'){if(e.target.value.trim()==='')delete S[m[1]];else S[m[1]]=e.target.value;simpan()}const j=/^gbj_(mh|ml)$/.exec(e.target.name||'');if(j){const H=num('puncak')-num('dasar'),v=angka(e.target.value);if(e.target.value.trim()==='')atur(j[1],'');else if(H>0&&v>=0)atur(j[1],rapi(v/H,6))}if(e.target.id!=='gbdata')nanti()});
box.addEventListener('change',e=>{if(e.target.id==='gbdata')return pulihkan();const m=/^gb_(jenis|ukur)$/.exec(e.target.name||'');if(m)pakai(m[1],e.target.value);if(e.target.id==='krbmode'&&!memuat()&&S.runtuh&&(e.target.value==='limpas')!==(S.runtuh==='limpas'))delete S.runtuh;nanti()});
async function contoh(){const k=HG.kel(S.jenis)||'urugan',C=HG.CONTOH[k],terisi=Object.keys(ISI).some(x=>isiTeks(nilai(x))&&!(ISI[x][2] in AWAL))||rvParse().E.length;if(terisi&&!await HidroDialog.tanya(tr('Ganti semua isian geometri dengan angka contoh?'),{ok:tr('Ganti')}))return;kosongkan();Object.entries(C).forEach(([x,v])=>{if(x==='kurva')tulis('rvtab',v);else if(ISI[x])ISI[x][2]?tulis(ISI[x][2],String(v)):S[x]=String(v);else S[x]=v});
 S.contoh=1;const j=S.jenis;delete S.jenis;pakai('jenis',j);tulis('krbmode','limpas');simpan();lihat='atas';nanti()}
function kosongkan(){Object.values(ISI).forEach(v=>{if(v[2])tulis(v[2],AWAL[v[2]]||'')});tulis('rvtab','');IKUT.forEach(([id])=>{if((S.ikut||[]).includes(id))tulis(id,'')});S={};simpan()}
function menuju(id){const e=id==='kurva'?$('rvtab'):id==='jenis'?box.querySelector('[data-gbk=kelompok] button'):PIL[id]?box.querySelector(`[data-gbk=${id}] button`):ISI[id]&&(ISI[id][2]?$(ISI[id][2]):box.querySelector(`[name=gb_${id}]`));if(!e)return;const d=e.closest('details');if(d)d.open=true;e.scrollIntoView({block:'center',behavior:'smooth'});e.focus({preventScroll:true})}
box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const v=b.value;
 if(b.name==='gbpil'){const [k,x]=v.split(':');pakai(k,x)}else if(b.name==='gblihat'){lihat=v;kamera=null;lukis();if(dlg&&dlg.open)bilah()}else if(b.name==='gbke')menuju(v);
 else if(b.name==='gbaksi'){if(v==='geser'){geser=!geser;tombolGeser();lukis()}else if(v==='penuh')bukaPenuh();else if(v==='tutup')dlg.close();else if(v==='besar'||v==='kecil'){const t=dlg.querySelector('.gbkv').__t,q=kamera||[0,0,t.W,t.H];zoom(v==='besar'?1.4:1/1.4,q[0]+q[2]/2,q[1]+q[3]/2)}else if(v==='pas'){kamera=null;dlg.querySelector('.gbkv').__h='';lukis()}
  else if(v==='png'||v==='dxf')unduh(v).catch(err=>{if(!err||err.code!=='declined')HidroDialog.kabar(tr('Berkas belum tersimpan. Coba lagi.'))});else if(v==='contoh')contoh();else if(v==='hapus'){kosongkan();nanti()}
  else if(v==='samakan'){const D=turunan(baca());S.ikut=IKUT.map(x=>x[0]).filter(id=>D[id]!=='');simpan();nanti()}}});
// lebar wadah 0 saat kartu tertutup, jadi gambar disusun ulang setiap kartu dibuka
new ResizeObserver(()=>{const k=$('gbkv'),w=k.clientWidth;if(w!==k.__w){k.__w=w;if(w)lukis()}}).observe($('gbkv'));
new MutationObserver(()=>{if(!memuat())nanti()}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#krbox,#sjbox'))nanti()});
nanti();
// dipakai kartu lain: letak tengah as, pilihan "tidak ada", dan ukuran untuk hitungan
Object.assign(HidroGeometri,{aktif:()=>!!S.jenis,jenis:()=>S.jenis||'',tanpaPelimpah:()=>S.pelimpah==='tidak',tanpaPintu:()=>S.pintu==='tidak',tanpaRuntuh:()=>S.runtuh==='tidak',tengah:()=>{const k=['loK','laK','loR','laR'].map(num);return k.every(isFinite)?[(k[0]+k[2])/2,(k[1]+k[3])/2]:null},baca});
})();
