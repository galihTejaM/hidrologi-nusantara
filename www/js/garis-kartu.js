// ===== Kartu 10.4: peta isian: titik awal banjir serta garis batas masuk dan keluar sungai =====
// Satu peta yang langsung tampil; dimuat saat pertama kali terlihat di layar supaya membuka tab 10 tetap ringan.
// Yang tersimpan hanya #gngaris {m: [[bujur, lintang], [bujur, lintang]] garis masuk, k: garis keluar} dan #gnkel (muka air di garis keluar). Rumusnya di garis-batas.js.
(function(){'use strict';
const $=id=>document.getElementById(id),tr=t=>plTr(t),WARNA={t:'#1d4ed8',m:'#16a34a',k:'#dc2626'},NAMA={t:'Titik awal',m:'Garis masuk',k:'Garis keluar'};
const tb=(k,t)=>`<button type="button" class="btn" data-gngb="${k}" aria-pressed="false">${t}</button>`;
// kotak koordinat sengaja tanpa id: yang tersimpan di pekerjaan hanya #gngaris
const ujung=k=>`<div class="gngbu" data-k="${k}"><b>${NAMA[k]}</b>${[0,1].map(i=>`<div>${['Lintang','Bujur'].map((n,j)=>`<label><span>${n}</span> <span class="notr">${i+1}</span><input type="number" step="any" inputmode="decimal" data-u="${i}${1-j}"></label>`).join('')}</div>`).join('')}</div>`;
const html=`<div id="gngb"><p class="gnaksi">${tb('t','Titik awal')}${tb('m','Garis masuk')}${tb('k','Garis keluar')}</p><div class="sm gngbk" role="status"></div><div class="gnaspeta"></div><div class="sm gngbj" hidden>Geser peta dengan dua jari.</div>
 <div class="gngbt"></div><p class="gnaksi"><button type="button" class="btn" data-gngb="usul">Pasang garis usulan</button><button type="button" class="btn" data-gngb="hapus" hidden>Hapus garis</button></p><div class="gngbs" role="status"></div>
 <details class="lip" id="gngbd"><summary><span>Ketik koordinat ujung garis</span></summary>${ujung('m')}${ujung('k')}</details>
 <div class="fld" hidden><label for="gnkel">Muka air di garis keluar (m), opsional</label><input id="gnkel" type="number" step="any" inputmode="decimal" placeholder="dari kemiringan sungai"><small>Terhadap nol elevasi.</small></div></div><input type="hidden" id="gngaris" value="">`;
const st=document.createElement('style');st.textContent=`.gngbt{margin:10px 0;font-size:14px;line-height:1.7}.gngbt i{display:inline-block;width:18px;height:4px;border-radius:2px;margin-right:6px;vertical-align:4px}#gngb .btn{min-height:44px}#gngb .btn[aria-pressed=true]{border-color:var(--c1);background:var(--ac);font-weight:600}.gngbh{width:26px;height:26px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 5px #000a}.gngbi{touch-action:none}#gngb .gnaspeta{margin-top:8px}#gngb .gngbj{margin-top:6px}.gngbt small{display:block;margin-left:24px;font-size:13px;color:var(--mut)}.gngbu{margin-top:12px}.gngbu>div{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.gngbu label{font-size:13px}.gngbu input{width:100%;margin-top:4px}`;document.head.appendChild(st);
let box=null,O=null,map=null,lapis=null,gambar=null,awal=null,C={},sibuk=false,muat=false,kunci='',lalu='',pernah=false;
const titik=p=>Array.isArray(p)&&p.length===2&&p.every(v=>typeof v==='number'&&isFinite(v)),sah=g=>Array.isArray(g)&&g.length===2&&g.every(titik)&&meter(g)>0;
const meter=g=>{const d=HidroMedan.derajat(g[0][1]);return Math.hypot((g[1][0]-g[0][0])*d.x,(g[1][1]-g[0][1])*d.y)};
function nilai(){const s=$('gngaris')?$('gngaris').value:'';if(C.s!==s){let v={};try{v=JSON.parse(s||'{}')||{}}catch(_){}C={s,v:{m:sah(v.m)?v.m:null,k:sah(v.k)?v.k:null}}}return C.v}
function tulis(v){const e=$('gngaris'),o={};for(const k of['m','k'])if(v[k])o[k]=v[k].map(p=>p.map(x=>+x.toFixed(5)));e.value=o.m||o.k?JSON.stringify(o):'';for(const n of['input','change'])e.dispatchEvent(new Event(n,{bubbles:true}));tampil()}
// garis yang berlaku untuk hitungan; garis masuk hanya untuk banjir sungai karena air bendungan selalu masuk di bendungannya
function aktif(sungai){const v=nilai(),e=$('gnkel'),x=e&&e.value.trim()!==''?+e.value:NaN,m=sungai?v.m:null;if(!m&&!v.k)return null;return{...(m?{masuk:m}:{}),...(v.k?{keluar:v.k,...(isFinite(x)?{muka:x}:{})}:{})}}
const tengah=()=>{const m=nilai().m;return m?[(m[0][0]+m[1][0])/2,(m[0][1]+m[1][1])/2]:null};
// ---------- garis usulan ----------
// Tegak lurus arah sungai (±1,5 km), memanjang ke dua sisi sampai tanahnya 10 m di atas sungai, paling jauh 3 km
function melintang(J,s){const T=J.titik,ke=d=>{let k=0;while(k<T.length-1&&T[k][2]<d)k++;return T[k]},p=ke(s),a=ke(Math.max(0,s-1500)),b=ke(s+1500),g=HidroMedan.derajat(p[1]),x=(b[0]-a[0])*g.x,y=(b[1]-a[1])*g.y,l=Math.hypot(x,y)||1,z0=J.tinggi(p[0],p[1]);
 return[1,-1].map(q=>{let r=300;while(r<3000&&J.tinggi(p[0]-q*y/l*r/g.x,p[1]+q*x/l*r/g.y)<z0+10)r+=100;return[p[0]-q*y/l*r/g.x,p[1]+q*x/l*r/g.y]})}
async function usul(){const o=O.isian();if(!o.p)return kabar('<span>Pilih terlebih dahulu letak bendungan atau titik awal banjirnya.</span>','w');if(sibuk)return;sibuk=true;HidroGenanganKartu.alat.maju('Mencari arah aliran ke hilir…',.3,box.querySelector('.gngbs'));
 try{const J=await HidroGenanganSumber.telusur(o.p[0],o.p[1],o.km),n=J.titik[J.titik.length-1][2],v={...nilai()},s=Math.min(o.km*1000,n-1000);if(s<2000)throw Object.assign(new Error('Sungainya terlalu pendek untuk dipasangi garis keluar.'),{jelas:1});if(o.sungai)v.m=melintang(J,0);v.k=melintang(J,s);kabar('');tulis(v);pas()}
 catch(e){kabar(`<span>${e.jelas?esc(e.message):'Garis usulan belum berhasil. Periksa sambungan internet lalu coba lagi.'}</span>`,'er')}finally{sibuk=false}}
const kabar=(t,k)=>{box.querySelector('.gngbs').innerHTML=t?`<div class="${k||'nt'} mt">${t}</div>`:''};
// ---------- peta ----------
const ll=p=>[p[1],p[0]];
const jari=()=>matchMedia('(pointer: coarse)').matches;
function pegangan(k,p,grup){return L.marker(ll(p),{draggable:true,autoPan:true,alt:tr(NAMA[k]),icon:L.divIcon({className:'gngbi',html:`<div class="gngbh" style="background:${WARNA[k]}"></div>`,iconSize:[32,32],iconAnchor:[16,16]})}).addTo(grup)}
// titik awal: bisa digeser untuk banjir sungai, hanya penunjuk untuk bendungan (letaknya dari kartu Geometri bangunan atau isian)
function gambarUlang(){if(!map)return;const v=nilai(),o=O.isian(),n=JSON.stringify([v,o.p,o.sungai,HidroI18n.lang]);if(n===kunci&&lapis)return;kunci=n;if(lapis)lapis.remove();lapis=L.layerGroup().addTo(map);const label={permanent:true,direction:'top',offset:[0,-16]};
 if(o.p&&!(o.sungai&&v.m)){if(o.sungai)pegangan('t',o.p,lapis).bindTooltip(tr(NAMA.t),label).on('dragend',e=>{const c=e.target.getLatLng().wrap();O.tulis(c.lat.toFixed(5),c.lng.toFixed(5))});else L.circleMarker(ll(o.p),{radius:9,color:'#fff',weight:3,fillColor:WARNA.t,fillOpacity:1,interactive:false}).addTo(lapis).bindTooltip(tr('Bendungan'),{...label,offset:[0,-8]})}
 for(const k of['m','k']){const g=v[k];if(!g||k==='m'&&!o.sungai)continue;const garis=L.polyline(g.map(ll),{color:WARNA[k],weight:5}).addTo(lapis).bindTooltip(tr(NAMA[k]),label);
  g.forEach((p,i)=>pegangan(k,p,lapis).on('drag',e=>{const q=g.map(ll);q[i]=e.latlng;garis.setLatLngs(q)}).on('dragend',e=>{const w={...nilai()},c=e.target.getLatLng();w[k]=w[k].map((x,j)=>j===i?[c.lng,c.lat]:x);tulis(w)}))}}
function pas(){if(!map)return;const v=nilai(),o=O.isian(),t=[...(o.sungai&&v.m||[]),...(v.k||[]),...(o.p?[o.p]:[])],P=PG.polys.filter(p=>p.on!==false).flatMap(q=>q.rings.flat());if(t.length>1)map.fitBounds(L.latLngBounds(t.map(ll)).pad(.15));else if(t.length)map.setView(ll(t[0]),12);else if(P.length)map.fitBounds(L.latLngBounds(P.map(ll)));else map.setView([-2.5,118],5)}
function pilih(k){gambar=gambar===k?null:k;if(awal){awal.remove();awal=null}for(const q of['t','m','k'])box.querySelector(`[data-gngb=${q}]`).setAttribute('aria-pressed',q===gambar);petunjuk()}
function petunjuk(){const e=box.querySelector('.gngbk'),t=!gambar?'Pilih yang mau digambar, lalu ketuk peta. Geser ujungnya untuk membetulkan.':gambar==='t'?'Ketuk tepat di sungai tempat banjir mulai mengalir.':awal?'Ketuk ujung garis di seberang sungai.':'Ketuk ujung pertama garis di satu sisi sungai.';if(e.dataset.t!==t){e.dataset.t=t;e.textContent=t}}
function ketuk(e){if(!gambar)return;const c=e.latlng.wrap(),v={...nilai()},k=gambar;
 // titik awal dan garis masuk saling menggantikan: air hanya masuk di satu tempat
 if(k==='t'){pilih(k);O.tulis(c.lat.toFixed(5),c.lng.toFixed(5));if(v.m){v.m=null;tulis(v)}else tampil();return}
 if(!awal){awal=L.circleMarker(c,{radius:8,color:'#fff',weight:3,fillColor:WARNA[k],fillOpacity:1}).addTo(map);return petunjuk()}const a=awal.getLatLng(),g=[[a.lng,a.lat],[c.lng,c.lat]];if(!sah(g))return;v[k]=g;pilih(k);tulis(v)}
async function buka(){if(map||muat)return;muat=true;const e=box.querySelector('.gnaspeta');try{await HidroGenanganAsal.siapLeaflet();
  // layar sentuh: satu jari menggulir halaman, dua jari menggeser peta; tetikus: roda baru memperbesar sesudah peta diklik
  const m=map=L.map(e,{dragging:!jari(),scrollWheelZoom:false});m.attributionControl.setPrefix('');box.querySelector('.gngbj').hidden=!jari();HidroPetaDasar.keLeaflet(L,m,'satelit',()=>{},true);HidroGenanganAsal.garisDas(L,m);
  m.on('click',c=>{m.scrollWheelZoom.enable();ketuk(c)});e.addEventListener('mouseleave',()=>m.scrollWheelZoom.disable());pas();lalu=JSON.stringify(O.isian().p);gambarUlang();new ResizeObserver(()=>{if(e.offsetWidth)m.invalidateSize()}).observe(e);kabar('')}
 catch(_){kabar('<span>Peta belum dapat dibuka. Periksa sambungan internet, atau ketik koordinatnya.</span>','w')}finally{muat=false}}
// ---------- kartu ----------
const angka=p=>`${f(p[1],5)}; ${f(p[0],5)}`;
function tampil(){if(!box)return;const v=nilai(),o=O.isian(),s=o.sungai,L1=k=>`<div><i style="background:${WARNA[k]}"></i><span>${NAMA[k]}</span>: ${k==='m'&&!s?'<span>di bendungan</span>':v[k]?`<b class="notr">${f(meter(v[k]),0)} m</b><small class="notr">${v[k].map(angka).join(' – ')}</small>`:`<span>${k==='m'?'belum ada, air masuk di titik awal':'belum ada, air keluar di laut atau tepi daerah perhitungan'}</span>`}</div>`,e=box.querySelector('.gngbt'),h=L1('m')+L1('k');if(e.__h!==h){e.__h=h;e.innerHTML=h}
 for(const k of['t','m'])box.querySelector(`[data-gngb=${k}]`).hidden=!s;box.querySelector('.gngbu[data-k=m]').hidden=!s;if(!s&&(gambar==='m'||gambar==='t'))pilih(gambar);
 // belum ada letak sama sekali: ketukan pertama langsung menjadi titik awal
 if(s&&!o.p&&!gambar&&!pernah){pernah=true;pilih('t')}
 box.querySelector('[data-gngb=hapus]').hidden=!(v.m||v.k);$('gnkel').closest('.fld').hidden=!v.k;
 for(const d of box.querySelectorAll('.gngbu')){const g=v[d.dataset.k],n=JSON.stringify(g);if(d.contains(document.activeElement)||d.__n===n)continue;d.__n=n;d.querySelectorAll('input').forEach(q=>{const[i,j]=q.dataset.u;q.value=g?g[i][j]:''})}
 const p=JSON.stringify(o.p);if(map&&p!==lalu){lalu=p;if(o.p&&!map.getBounds().contains(ll(o.p)))pas()}gambarUlang()}
// keempat angka lengkap dan masuk akal → garis; dikosongkan semua → garis dihapus
function ketik(d){const I=[...d.querySelectorAll('input')],k=d.dataset.k,v={...nilai()},isi=I.filter(q=>q.value.trim()!=='');if(!isi.length){if(v[k]){v[k]=null;tulis(v)}return}if(isi.length<4)return;const g=[[],[]];I.forEach(q=>{const[i,j]=q.dataset.u;g[i][j]=+q.value.replace(',','.')});
 if(!sah(g)||g.some(p=>Math.abs(p[0])>180||Math.abs(p[1])>90))return kabar('<span>Koordinat garis belum benar. Periksa lintang dan bujurnya.</span>','w');kabar('');if(JSON.stringify(g)!==JSON.stringify(v[k])){v[k]=g;tulis(v);pas()}}
function pasang(b,o){box=b;O=o;b.addEventListener('click',e=>{const t=e.target.closest('[data-gngb]');if(!t)return;const k=t.dataset.gngb;if(k==='usul')usul();else if(k==='hapus'){kabar('');tulis({})}else{buka();pilih(k)}});
 b.addEventListener('change',e=>{const d=e.target.closest('.gngbu');if(d)ketik(d);else if(e.target.id==='gngaris')tampil()});petunjuk();new IntersectionObserver(X=>{if(X.some(x=>x.isIntersecting))buka()}).observe(b.querySelector('#gngb .gnaspeta'))}
window.HidroGarisKartu={html,pasang,tampil,aktif,tengah};
})();
