// ===== Uji dengan HEC-HMS asli (tab 12) =====
// Hasil HEC-HMS 4.14 asli (US Army Corps of Engineers, Linux) untuk 17 kasus, dibanding mesin "cara HEC-HMS" aplikasi (hms-mesin.js, kartu 6.8).
// Angka tetap dari tools/hec-hms/uji_mesin.js, tidak bergantung pada data pekerjaan. Dijaga tools/uji/uji_hec_hms.js: kolom aplikasi dihitung
// ulang dan dicocokkan dengan tools/uji/acuan/hec-hms-4.14.json. Bila mesin diubah, jalankan ulang uji_mesin.js lalu perbarui angka dan tanggalnya.
(function(){
// [kunci, nama, Qp HEC-HMS, Qp aplikasi (m³/s), jam puncak HEC-HMS, jam puncak aplikasi, volume HEC-HMS, volume aplikasi (juta m³), NSE (dibulatkan ke bawah)]
const U={versi:'4.14',tgl:'2 Januari 2027',batas:{qp:1,nse:0.999},grup:[
['HSS SCS, DAS 451 km²',[
 ['scs60','Δt 60 menit',673.607,671.993,8,8,17.3764,17.3764,0.99998],
 ['scs30','Δt 30 menit',709.789,707.675,7.5,7.5,17.3764,17.3764,0.99998],
 ['scs15','Δt 15 menit',727.087,724.785,7.75,7.75,17.3764,17.3764,0.99998],
 ['scs10','Δt 10 menit',732.841,730.542,7.6667,7.6667,17.3764,17.3764,0.99998],
 ['scs60_T100','Hujan 2 kali lipat',2078.453,2070.401,7,7,53.6059,53.6059,0.99998],
 ['scs60_imp','Kedap air 10%',764.914,763.171,8,8,19.9908,19.9908,0.99998]]],
['HSS Snyder, DAS 451 km²',[
 ['sny60','Δt 60 menit',259.983,259.164,14,14,17.3764,17.3359,0.99993],
 ['sny30','Δt 30 menit',261.081,261.079,14,14,17.3764,17.3342,0.99994],
 ['sny15','Δt 15 menit',264.223,262.473,14,14,17.3764,17.3346,0.9999]]],
['DAS kecil 12,5 km²',[
 ['kecil_scs10','SCS, Δt 10 menit',90.316,90.037,3.3333,3.3333,0.6447,0.6447,0.99999],
 ['kecil_sny15','Snyder, Δt 15 menit',53.785,53.695,4.25,4.25,0.6447,0.6447,0.99991]]],
['Aliran dasar resesi, HSS SCS',[
 ['rec60','Δt 60 menit, k 0,8',692.173,690.56,8,8,29.6958,29.6872,0.99997],
 ['rec15','Δt 15 menit, k 0,8',745.697,743.394,7.75,7.75,30.5684,30.5417,0.99998],
 ['rec60_k5','Δt 60 menit, k 0,5',689.481,687.867,8,8,38.0586,38.0409,0.99998]]],
['17 sub-DAS + Muskingum, HSS SCS',[
 ['sub60','Δt 60 menit',509.447,509.351,8,8,17.3764,17.3763,0.99999],
 ['sub15','Δt 15 menit',524.46,524.363,7.75,7.75,17.4391,17.3763,0.99992],
 ['sub60_T100','Hujan 2 kali lipat',1565.527,1565.308,8,8,53.606,53.6058,0.99999]]]]};
const sel=(a,b)=>{const v=(a-b)/b*100;return Math.abs(v)<0.005?0:v},semua=()=>U.grup.flatMap(g=>g[1].map(k=>({grup:g[0],key:k[0],nm:k[1],qh:k[2],qa:k[3],th:k[4],ta:k[5],dq:sel(k[3],k[2]),dv:sel(k[7],k[6]),nse:k[8]})));
// waktu puncak lulus bila bergeser paling banyak satu langkah Δt; Δt terkecil 10 menit
const lulus=k=>Math.abs(k.dq)<=U.batas.qp&&Math.abs(k.th-k.ta)<=1/6&&k.nse>=U.batas.nse;
function ringkas(){const K=semua();return{n:K.length,ok:K.filter(lulus).length,dq:Math.max(...K.map(k=>Math.abs(k.dq))),dt:Math.max(...K.map(k=>Math.abs(k.th-k.ta))),nse:Math.min(...K.map(k=>k.nse))}}
const jam=v=>f(v,2),pc=v=>f(v,2)+'%';
function html(){const K=semua(),R=ringkas(),th=(p,l)=>`<th><span class="uhl">${p}</span><span class="uhs">${l}</span></th>`,st=k=>lulus(k)?'<span class="pbs l">Lulus</span>':'<span class="pbs t">Gagal</span>';
 return `<h2>Uji dengan HEC-HMS asli</h2><div class="sub">Kolom HEC-HMS berasal dari program asli versi ${U.versi}, dijalankan di komputer pada ${U.tgl}. Kolom Aplikasi berasal dari pilihan Cara HEC-HMS (kartu 6.8).</div>
 <div class="uhr"><b>${R.ok} dari ${R.n} kasus lulus.</b> <span>Selisih Qp terbesar ${f(R.dq,2)}%, waktu puncak sama, NSE ≥ ${f(Math.floor(R.nse*1e4)/1e4,4)}.</span></div>
 <div class="sm uhs">Debit puncak Qp dalam m³/s</div>
 <div class="sc"><table><tr><th>Kasus</th>${th('Qp HEC-HMS asli (m³/s)','HEC-HMS asli')}${th('Qp aplikasi (m³/s)','Aplikasi')}${th('Selisih Qp','Selisih')}<th class="uhl">Jam puncak HEC-HMS</th><th class="uhl">Jam puncak aplikasi</th><th class="uhl">Selisih volume</th><th class="uhl">NSE</th><th class="uhl">Hasil</th></tr>
 ${U.grup.map(g=>`<tr class="uhg"><td colspan="4">${g[0]}</td><td class="uhl" colspan="5"></td></tr>`+K.filter(k=>k.grup===g[0]).map(k=>`<tr><td>${k.nm}</td><td>${f(k.qh,1)}</td><td>${f(k.qa,1)}</td><td>${pc(k.dq)}</td><td class="uhl">${jam(k.th)}</td><td class="uhl">${jam(k.ta)}</td><td class="uhl">${pc(k.dv)}</td><td class="uhl">${f(k.nse,5)}</td><td class="uhl">${st(k)}</td></tr>`).join('')).join('')}</table></div>
 <div class="sm mt">Lulus bila selisih Qp ≤ 1%, waktu puncak bergeser ≤ 1 langkah Δt, dan NSE ≥ 0,999. HSS bawaan tab 5 tidak termasuk uji ini; selisihnya ada di Readme bagian 9.</div>
 <details class="nrc uhs"><summary>Rincian waktu puncak, volume, dan NSE</summary><div><div class="sc"><table><tr><th>Kasus</th><th>Jam puncak</th><th>Selisih volume</th><th>NSE</th></tr>
 ${U.grup.map(g=>`<tr class="uhg"><td colspan="4">${g[0]}</td></tr>`+K.filter(k=>k.grup===g[0]).map(k=>`<tr><td>${k.nm}</td><td>${k.th===k.ta?jam(k.ta):jam(k.th)+'; '+jam(k.ta)}</td><td>${pc(k.dv)}</td><td>${f(k.nse,5)}</td></tr>`).join('')).join('')}</table></div></div></details>`}
// tabel untuk Lampiran D laporan perhitungan (11.2)
const tabel=()=>({head:['Kasus','Qp HEC-HMS asli (m³/s)','Qp hasil perhitungan (m³/s)','Selisih Qp','Jam puncak HEC-HMS','Jam puncak hasil perhitungan','NSE'],rows:semua().map(k=>[k.grup+': '+k.nm,f(k.qh,1),f(k.qa,1),pc(k.dq),jam(k.th),jam(k.ta),f(k.nse,5)])});
window.HidroUjiHms={data:U,semua,ringkas,tabel};
const p=document.getElementById('p5');if(!p||document.getElementById('ujihmsbox'))return;
const el=document.createElement('div');el.className='card';el.id='ujihmsbox';el.innerHTML=html();const b=document.getElementById('benchbox');if(b)b.after(el);else p.append(el)})();
