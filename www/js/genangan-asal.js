// ===== Kartu 10.4: hidrograf banjir isian sendiri dan titik awal banjir di peta =====
// Hidrograf ditempel di #gnhtx atau diunggah di kartu 1.1; kotak berkasnya tanpa id karena yang tersimpan adalah isi #gnhtx. Pembaca tabelnya di genangan-debit.js.
(function(){'use strict';
const $=id=>document.getElementById(id),KOSONG='[data perlu dilengkapi]',tr=t=>plTr(t);
const html=`<div class="fld" id="gnhkt" hidden><label for="gnhtx">Hidrograf banjir (jam dan debit)</label><textarea id="gnhtx" rows="6" spellcheck="false" placeholder="0&#9;120&#10;1&#9;450&#10;2&#9;980"></textarea><small>Satu baris satu waktu: jam ke- atau tanggal dan jam, lalu debit (m³/s). Tempel dari Excel, atau unggah berkasnya di tab 1.</small></div>
 <div id="gntik" hidden><p class="gntkt"><span>Titik awal banjir:</span> <b class="notr"></b> <span></span></p><button type="button" class="btn" data-gnas="peta" aria-expanded="false">Pilih di peta</button><div class="gnaspt" hidden><div class="sm">Ketuk tepat di sungai tempat banjir mulai mengalir.</div><div class="gnaspeta"></div></div></div>`;
let box=null,O=null,map=null,tanda=null,BC={};
function hidrograf(){const t=$('gnhtx').value;if(BC.t!==t){const H=HidroGenanganDebit.baca(t,kvNum);BC={t,H:H.kurang?{kurang:!t.trim()?`<span>Isi hidrograf banjir: jam dan debit.</span> <b>${KOSONG}</b>`:H.kurang==='ganda'?'<span class="gnsalah">Ada waktu yang sama di hidrograf banjir.</span>':'<span class="gnsalah">Hidrograf banjir belum terbaca. Isi paling sedikit dua baris: jam dan debit.</span>'}:Math.max(...H.q)>0?H:{kurang:'<span class="gnsalah">Debit banjir harus lebih dari nol.</span>'}}}return BC.H}
// ---------- titik awal di peta ----------
const siapLeaflet=()=>new Promise((ok,no)=>{const t0=Date.now(),t=()=>window.L?ok():Date.now()-t0>15000?no(new Error('leaflet')):setTimeout(t,100);lfLoad(()=>{});t()});
function letakkan(p){if(!map)return;if(!p){if(tanda){tanda.remove();tanda=null}return}const c=[p[1],p[0]];if(tanda)tanda.setLatLng(c);else tanda=L.circleMarker(c,{radius:9,color:'#fff',weight:3,fillColor:'#dc2626',fillOpacity:1}).addTo(map)}
function tutup(){if(map){map.remove();map=tanda=null}const b=box.querySelector('[data-gnas=peta]');b.setAttribute('aria-expanded','false');b.textContent='Pilih di peta';box.querySelector('.gnaspt').hidden=true}
async function buka(b){if(map)return tutup();b.disabled=true;try{await siapLeaflet();box.querySelector('.gnaspt').hidden=false;b.setAttribute('aria-expanded','true');b.textContent='Tutup peta';
  const m=map=L.map(box.querySelector('.gnaspeta')),P=PG.polys.filter(p=>p.on!==false),S=(PG.rivers||[]).filter(r=>r.pts&&r.pts.length>1),ll=a=>a.map(v=>[v[1],v[0]]),p=O.letak();m.attributionControl.setPrefix('');HidroPetaDasar.keLeaflet(L,m,'satelit',()=>{});
  P.forEach(q=>q.rings.forEach(r=>L.polyline(ll(r),{color:'#fde047',weight:1.5,interactive:false}).addTo(m)));S.forEach(r=>L.polyline(ll(r.pts),{color:'#38bdf8',weight:2.5,interactive:false}).addTo(m));
  if(p)m.setView([p[1],p[0]],12);else if(P.length)m.fitBounds(L.latLngBounds(P.flatMap(q=>q.rings.flatMap(ll))));else m.setView([-2.5,118],5);letakkan(p);
  m.on('click',e=>{const c=e.latlng.wrap();letakkan([c.lng,c.lat]);O.tulis(c.lat.toFixed(5),c.lng.toFixed(5))});setTimeout(()=>{if(map===m)m.invalidateSize()},150)}
 catch(_){tutup();HidroDialog.kabar(tr('Peta belum dapat dibuka. Isi lintang dan bujurnya.'))}finally{b.disabled=false}}
function tampil(o){$('gnhkt').hidden=!o.isi;const e=$('gntik');if(e.hidden===o.titik){e.hidden=!o.titik;if(!o.titik)tutup()}if(!o.titik)return;const[b,s]=[e.querySelector('.gntkt b'),e.querySelector('.gntkt b+span')],t=o.p?`${f(o.p[1],5)}; ${f(o.p[0],5)}`:KOSONG,k=!o.p||o.sendiri?'':'(letak bendungan atau outlet DAS)';if(b.textContent!==t)b.textContent=t;if(s.dataset.t!==k){s.dataset.t=k;s.textContent=k}letakkan(o.p)}
// ---------- unggah di kartu 1.1 ----------
let U={};
function status(){if(U.sibuk)return{s:'busy',t:'Membaca berkas…'};if(U.galat)return{s:'bad',t:esc(U.galat)};const e=$('gnhtx'),t=e&&e.value.trim();if(!t)return{s:'none',t:'Belum ada'};const H=hidrograf();return H.kurang?{s:'bad',t:'Hidrograf banjir belum terbaca.'}:{s:'ok',t:`${U.nama?`<span class="notr">${esc(U.nama)}</span> · `:''}<span>${H.q.length} baris</span>`}}
// lembar kerja → teks "jam<TAB>debit"; tanggal Excel (nomor seri hari) dijadikan jam sejak baris pertama
function dariLembar(A){const B=A.map(r=>r.filter(v=>v!==null&&String(v).trim()!=='')).filter(r=>r.length>1),n=B.filter(r=>typeof r[0]==='number'&&r[0]>20000),a=n.length?n[0][0]:0;return B.map(r=>[a&&typeof r[0]==='number'?+((r[0]-a)*24).toFixed(4):r[0],r[1]].map(v=>typeof v==='number'?String(v).replace('.',HidroI18n.lang==='id'?',':'.'):String(v)).join('\t')).join('\n')}
async function unggah(b){if(!b)return;U={sibuk:1};hubRender();try{let t;if(/\.(csv|txt)$/i.test(b.name)){t=(await b.text()).replace(/^\uFEFF/,'');if(!/[\t;]/.test(t))t=t.replace(/,/g,'\t')}else{if(typeof XLSX==='undefined')throw new Error('Pustaka pembaca Excel gagal dimuat. Periksa koneksi internet lalu muat ulang halaman.');let w;try{w=XLSX.read(await b.arrayBuffer(),{type:'array'})}catch(_){throw new Error('Berkas Excel tidak dapat dibaca.')}t=dariLembar(XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames[0]],{header:1,raw:true,defval:null}))}
  const H=HidroGenanganDebit.baca(t,kvNum);if(H.kurang)throw new Error('Hidrograf banjir belum terbaca. Isi kolom pertama dengan waktu dan kolom kedua dengan debit.');if(H.t.length>5000)throw new Error('Hidrograf terlalu panjang. Gunakan paling banyak 5.000 baris.');
  const e=$('gnhtx'),s=$('gnhid');U={nama:b.name};for(const[x,v]of[[e,t.trim()],[s,'isi']]){x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}))}}
 catch(e){U={galat:e.message}}hubRender()}
HUB.push({k:'hb',t:'Hidrograf banjir',n:'opsional, untuk 2D',f:'Excel/CSV: waktu, debit',u:'tab 10',inp:'<input type="file" name="gnberkas" aria-label="Berkas hidrograf banjir" accept=".xlsx,.xls,.csv,.txt">'});
document.addEventListener('change',e=>{if(e.target.name==='gnberkas')unggah(e.target.files[0]);else if(e.target.id==='gnhtx')hubRender()});
function pasang(b,o){box=b;O=o;box.addEventListener('click',e=>{const t=e.target.closest('[data-gnas=peta]');if(t)buka(t)});hubRender()}
window.HidroGenanganAsal={html,pasang,tampil,hidrograf,status};
})();
