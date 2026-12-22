// ===== Daftar cek analisa (Des 2026, dari kajian perangkat lunak pembanding) =====
// Satu kartu di awal tab Export & laporan yang mengumpulkan peringatan dari semua langkah dengan status
// OK / PERIKSA / SALAH dan tombol menuju subbabnya. Kartu ini hanya membaca hasil yang sudah dihitung; tidak mengubah apa pun.
(function(){'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-',N=x=>`<span class="notr">${esc(x)}</span>`,S=t=>`<span>${esc(t)}</span>`;
const ST={ok:['OK','var(--c3)'],periksa:['PERIKSA','var(--warn,#b45309)'],salah:['SALAH','#dc2626'],info:['INFO','var(--mu)']};
const J=(tab,judul,cad)=>{try{return noJ(tab,judul,cad)}catch(_){return cad}};
function butir(){const B=[],add=(s,t,v,p,ref)=>B.push({s,t,v,p,ref}),tr=fn=>{try{fn()}catch(e){/* butir dilewati bila datanya belum ada */}};
 // 1. Panjang data
 tr(()=>{const n=R.am.length;add(n>=20?'ok':n>=10?'periksa':'salah','Panjang data hujan maksimum tahunan',S(`${n} tahun (${R.years[0]}–${R.years[R.years.length-1]})`)+'; '+S('dianjurkan ≥ 20 tahun, kurang dari 10 tahun tidak andal untuk kala ulang 100 tahun'),1,J(1,'Data hujan harian maksimum tahunan','4.1'))});
 // 2. Koreksi bias
 tr(()=>{const ada=GSALL.some(s=>!BC.off[s.name]);if(!ada){add('info','Koreksi bias GPM',S('Tidak ada data stasiun hujan; GPM dipakai tanpa koreksi'),4,J(4,'Metode dan koefisien','2.2'));return}
  if(!okCF()){add('periksa','Koreksi bias GPM',S('Data stasiun ada, tetapi GPM terkoreksi belum dipakai (centang di langkah keputusan tab 2)'),4,J(4,'Keputusan','2.4'));return}
  const v=validity(),st=v?v.st:'';add(st==='VALID'?'ok':st==='VALID BERSYARAT'?'periksa':'salah','Koreksi bias GPM',S('Metode:')+' '+N(methLbl())+'; '+S('status validitas:')+' '+S(st||'-')+(v&&v.rows?' '+S(`(${v.rows.filter(x=>x[3]===false).length} dari ${v.rows.length} kriteria belum terpenuhi)`):''),4,J(4,'Validitas','2.3'))});
 // 3. Hujan wilayah
 tr(()=>{if(!PG.polys.length){add('periksa','Hujan wilayah',S('Batas DAS belum diimpor; hujan wilayah = rata-rata aritmetik semua titik GPM'),6,J(6,'Batas DAS, sungai','3.1'));return}
  const U=window.HidroHW&&HidroHW.get(),nm={grid:'sel grid',thiessen:'Thiessen',isohyet:'isohyet',aritmetik:'aritmetik'};
  if(!AW){add('periksa','Hujan wilayah',S('Bobot hujan wilayah belum dipakai; analisis masih memakai rata-rata aritmetik'),6,J(6,'Sel GPM dan metode','3.5'));return}
  if(U&&U.pilih!==PG.method){add('periksa','Hujan wilayah',S('Dipakai:')+' '+S(nm[PG.method])+'; '+S('Uji metode hujan wilayah memilih:')+' '+S(nm[U.pilih]),6,J(6,'Uji metode hujan wilayah','3.9'));return}
  add('ok','Hujan wilayah',S('Berbobot, metode:')+' '+S(nm[PG.method]||PG.method)+(U?' '+S('(sesuai Uji metode hujan wilayah)'):''),6,J(6,'Sel GPM dan metode','3.5'))});
 // 4. Pencilan
 tr(()=>{const gb=grubbs(R.years.map((y,i)=>[y,R.am[i]]));if(!gb)return;const o=[...gb.up.map(p=>p[0]+' (atas)'),...gb.dn.map(p=>p[0]+' (bawah)')];
  add(o.length?'periksa':'ok','Pencilan (Grubbs-Beck)',o.length?S('Pencilan:')+' '+N(o.join(', '))+'. '+S('Periksa kebenaran data tahun itu; pencilan atas yang benar tetap dipakai'):S(`Tidak ada pencilan (batas ${g(gb.lo)}–${g(gb.hi)} mm)`),1,J(1,'Uji pencilan','4.2'))});
 // 5. Uji konsistensi
 tr(()=>{const U=udTests(R.am,R.years);if(!U)return;const bad=U.rows.filter(r=>r.pd&&!r.ok).map(r=>r.g+' ('+String(r.u).split(':')[0]+')');
  add(U.ok?'ok':'periksa','Uji konsistensi dan kelayakan data',U.ok?S('Semua uji pedoman lolos'):S('Ada uji pedoman yang tidak lolos')+(bad.length?': '+N(bad.join(', ')):''),1,J(1,'Uji konsistensi','4.3'))});
 // 6. Distribusi yang dipakai
 tr(()=>{const D=mrData();if(!D)return;const r=D.rows.find(x=>x.k===D.cur),nm=ML[D.cur]||D.cur;if(!r){add('info','Distribusi hujan rencana',N(nm)+' '+S('(tidak termasuk uji kecocokan)'),1,J(1,'Pemilihan metode hujan rencana','4.5'));return}
  add(r.all?'ok':r.uji?'periksa':'salah','Distribusi hujan rencana',r.all?N(nm)+' '+S('lolos uji Smirnov-Kolmogorov, Chi-kuadrat, dan syarat parameter statistik'):r.uji?N(nm)+' '+S('lolos uji kecocokan, tetapi syarat Cs dan Ck tidak terpenuhi')+' '+S('('+r.sy.t+')'):N(nm)+' '+S('tidak lolos uji kecocokan; pertimbangkan')+' '+N(ML[D.rec.k]||D.rec.k),1,J(1,'Pemilihan metode hujan rencana','4.5'))});
 // 6b. Statistik lanjutan (hanya bila sudah dihitung di kartu 4.15; tidak memicu hitungan)
 tr(()=>{const U=window.HidroSL&&HidroSL.get();if(!U||U.err)return;const mp=HidroSL.IMAP[$('iM').value],rc=mp?U.rows.find(r=>r.d===mp[0]&&r.e===mp[1]):null,m=U.mg?U.mg.m:0,P=[];
  if(rc)P.push(rc.ok?S('Metode dipakai lolos Anderson-Darling dan PPCC'):S('Metode dipakai tidak lolos Anderson-Darling atau PPCC'));P.push(m?S(`MGBT: ${m} pencilan bawah`):S('MGBT: tidak ada pencilan bawah'));
  add((rc&&!rc.ok)||m?'periksa':'ok','Statistik lanjutan (AD, PPCC, MGBT)',P.join('; '),1,J(1,'Statistik lanjutan','4.15'))});
 // 7. Kewajaran hujan rencana
 tr(()=>{const m=$('iM').value,i1=R.T.indexOf(100),i2=R.T.indexOf(2);if(i1<0)return;const a=pq(m,i1),b=i2>=0?pq(m,i2):NaN,rr=a/b;
  if(a>1825){add('salah','Kewajaran hujan rencana',S(`R100 = ${g(a)} mm melebihi rekor dunia hujan 24 jam (±1.825 mm); periksa satuan dan data`),1,J(1,'Hujan harian maksimum rencana','4.6'));return}
  const ok=!isFinite(rr)||(rr>=1.7&&rr<=3.2);add(ok?'ok':'periksa','Kewajaran hujan rencana',S(`R100 = ${g(a)} mm`)+'; '+S(`R100 ÷ R2 = ${g(rr,2)} (patokan kasar 1,7–3,2, Modul 1 BTB 2022)`),1,J(1,'Hujan harian maksimum rencana','4.6'))});
 // 8. Parameter DAS dan CN di tab 5 sama dengan tab 3
 tr(()=>{if(!PG.rivers||!PG.rivers.length)return;const N=RIV||rivNet(),a=+($('iA')||{}).value;if(!N||!isFinite(N.A)||!(a>0))return;const ok=Math.abs(a-N.A)/N.A<0.005;
  add(ok?'ok':'periksa','Luas DAS di hidrograf',ok?S(`A = ${g(a,2)} km², sama dengan analisis DAS`):S(`A tab 5 = ${g(a,2)} km², analisis DAS = ${g(N.A,2)} km²`),6,J(6,'Parameter DAS untuk hidrograf','3.3'))});
 tr(()=>{const C=typeof CNC!=='undefined'?CNC:null,cn=+($('iCN')||{}).value;if(!C||!C.both)return;const v=C.slope?C.tot.cns:C.tot.cn,ok=Math.abs(cn-v)<0.06;
  add(ok?'ok':'periksa','CN di hidrograf',ok?S(`CN = ${g(cn,1)}, sama dengan tutupan lahan dan jenis tanah`):S(`CN tab 5 = ${g(cn,1)}, hasil tutupan lahan = ${g(v,1)}`),6,J(6,'Tutupan lahan, jenis tanah','3.2'))});
 // 9. tc dan cek kewajaran hidrograf
 tr(()=>{const L=LAST,tm=$('iTc');if(!L||!tm)return;if(tm.value==='kir'&&L.A>0.45)add('periksa','Waktu konsentrasi',S(`tc Kirpich dipakai untuk DAS ${g(L.A,1)} km²; rumus ini untuk DAS kecil (0,4–45 ha)`),2,J(2,'Parameter DAS','5.1'))});
 tr(()=>{const L=LAST;if(!L||!window.HidroCek||!L.uhS||!(L.tc>0)||!(L.L>0))return;const C=HidroCek.cek(L),msg=[];
  if(!(C.V>=0.5&&C.V<=2))msg.push(`Kecepatan L/tc ${g(C.V,2)} m/s di luar 0,5–2 m/s`);
  C.lag.forEach((l,i)=>{if(isFinite(l)&&1>0.29*l+1e-9&&!(Math.abs(C.dq[i])<=0.02))msg.push('Δt 1 jam terlalu kasar untuk salah satu HSS')});
  if(C.vc&&isFinite(C.ve))C.vc.forEach(v=>{if(v&&Math.abs(v.vh/C.ve-1)>0.05)msg.push('Volume hidrograf tidak sama dengan Pe × A')});
  const u=[...new Set(msg)];add(u.length?'periksa':'ok','Kewajaran hidrograf banjir',u.length?u.map(S).join('; '):S('Kecepatan, langkah waktu, dan volume wajar'),2,'5')});
 return B}
function html(){let B;try{B=butir()}catch(_){return ''}if(!B.length)return '';const n=k=>B.filter(b=>b.s===k).length,ns=n('salah'),np=n('periksa');
 const sum=ns?`<b style="color:${ST.salah[1]}">${ns} SALAH</b>, <span>${np} PERIKSA</span>`:np?`<b style="color:${ST.periksa[1]}">${np} butir perlu diperiksa</b>`:`<b style="color:${ST.ok[1]}">Semua butir OK</b>`;
 return `<div class="card" id="dcbox"><h3 style="font-size:17px;margin:0 0 6px">Daftar cek analisa</h3><div class="sub"><span>Ringkasan pemeriksaan dari semua langkah sebelum hasil diekspor.</span> ${sum} <span>dari ${B.length} butir.</span></div>
 <div class="sc"><table><tr><th>Status</th><th style="text-align:left">Butir</th><th style="text-align:left">Hasil</th><th></th></tr>
 ${B.map(b=>`<tr><td><b style="color:${ST[b.s][1]}">${ST[b.s][0]}</b></td><td style="text-align:left">${esc(b.t)}</td><td style="text-align:left;white-space:normal;min-width:220px">${b.v}</td><td>${b.p?`<button type="button" class="btn" data-dcke="${b.p}" style="padding:4px 10px" title="${esc(String(b.ref))}">Lihat</button>`:''}</td></tr>`).join('')}</table></div>
 <div class="sm mt">OK = memenuhi patokan. PERIKSA = perlu pertimbangan teknis Anda. SALAH = ada yang keliru dan perlu diperbaiki sebelum dipakai. Daftar ini hanya membaca hasil; keputusan tetap pada penyusun analisa.</div></div>`}
function pasang(){const p=$('p3');if(!p)return;const h=html(),el=$('dcbox');if(!h){if(el)el.remove();return}if(el){el.outerHTML=h;return}p.insertAdjacentHTML('afterbegin',h)}
let TT=0;const re=()=>{clearTimeout(TT);TT=setTimeout(()=>{try{pasang()}catch(e){console.error(e)}},150)};
const p3=$('p3');if(p3)new MutationObserver(m=>{if(!$('dcbox'))re()}).observe(p3,{childList:true});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dcke]');if(b){const t=document.querySelector(`#nv button[data-i="${b.dataset.dcke}"]`);if(t)t.click();return}
 const n=e.target.closest&&e.target.closest('#nv button[data-i="3"]');if(n)re()});
window.HidroDaftarCek={butir,html,pasang};re();
})();
