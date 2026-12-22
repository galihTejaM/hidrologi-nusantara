// ===== Pemilihan HSS =====
const PH={res:null,vobs:'',qreg:'',qf:'',Tf:'',sig:''};
const PHK=['S','N','I','K'],PHO={S:'Amerika Serikat (USDA-SCS); dipakai luas, bentuk baku',N:'Amerika Serikat (Snyder, 1938, Appalachian); Ct dan Cp perlu kalibrasi setempat',I:'Indonesia (Natakusumah dkk., 2011); dirancang untuk DAS tanpa data debit',K:'Jepang (Nakayasu); dipakai luas di Indonesia, waktu hanya dari panjang sungai'};
function phName(k){return k==='I'&&LAST?'ITB-'+LAST.itV:UHN[k]}
function phSens(){const L=LAST,P0=L.P24,cn0=L.CNe,p0=uhPar({Td:L.Td,hy:L.hy}),run=(o,cn)=>{const p=uhPar(Object.assign({Td:L.Td,hy:L.hy},o)),U=uhBuild(p);return PHK.map(k=>qMax(dfFlood(p,P0,cn??cn0,U[k]))[0])};
 const base=run({}),V=[run({tMul:0.8}),run({tMul:1.2}),run({Cp:p0.Cp*0.8,iCp:p0.iCp*0.8}),run({Cp:p0.Cp*1.2,iCp:p0.iCp*1.2}),run({kA:1.5}),run({kA:3})];
 return PHK.map((k,i)=>Math.max(...V.map(v=>Math.abs(v[i]-base[i])/base[i]*100)))}
function phQF(){if(typeof qfParse!=='function')return null;const P=qfParse(QF.txt);if(P.length<8||!LAST)return null;const x=P.map(p=>p[1]),o=fillQ({am:x,T:R.T}),G=gevQs(x,KAP),Q={gev:G[0],gevL:G[1],gevK:G[2],gevKL:G[3],gumbel:o.gumbel,gumbelS:o.gumbelS,lp3:o.lp3,logn:o.logn,p3:o.p3,ln3:o.ln3},gf=gof(x),ok=gf.out.filter(r=>r.sk&&r.ok2!==false).sort((a,b)=>a.dm-b.dm),d=(QF.dist!=='best'&&Q[QF.dist])?QF.dist:(ok.length?Object.keys(ML).find(k=>ML[k]===ok[0].nm):'gevL'),QA=qAll(LAST)||[],Ts=R.T.filter(t=>t>=2&&t<=100);
 return{d,n:P.length,dev:PHK.map(k=>{const r=Ts.map(t=>{const q=QA.find(o=>o.T===t),i=R.T.indexOf(t);return q&&Q[d][i]>0?Math.log(q[k]/Q[d][i]):NaN}).filter(isFinite);return r.length?(Math.exp(HM.mean(r.map(Math.abs)))-1)*100:NaN}),bias:PHK.map(k=>{const r=Ts.map(t=>{const q=QA.find(o=>o.T===t),i=R.T.indexOf(t);return q&&Q[d][i]>0?q[k]/Q[d][i]:NaN}).filter(isFinite);return r.length?HM.mean(r):NaN})}}
function phRunA(){const e1=kvGetEv('kv1'),e2=kvGetEv('kv2'),L=LAST;if(!L||!e1||e1.err)return null;rvSetup();const keep=KV.hss,CN0=L.CN,out={};
 for(const k of PHK){KV.hss=k;const A0=kvEval(e1,CN0,1),b=kvAuto(e1),A=kvEval(e1,b.cn,b.kt),V=e2&&!e2.err?kvEval(e2,b.cn,b.kt):null;out[k]={A0,A,V,cn:b.cn,kt:b.kt,tgt:KV.tgt}}
 KV.hss=keep;return{out,sig:phSig(),hasV:!!(e2&&!e2.err)}}
function phSig(){return [($('#kv1')||{}).value,($('#kv2')||{}).value,LAST&&LAST.P24,LAST&&LAST.CN,KV.tgt,KV.bf,KV.bfv].join('|')}
function phCard(){const L=LAST;if(!L||!L.uhS)return `<div class="card" id="phbox"><h2>Pemilihan HSS</h2><div class="nt">Hitung hidrograf di tab 5 terlebih dahulu.</div></div>`;
 const g=(v,d=1)=>isFinite(v)?f(v,d):'-',QA=qAll(L)||[],q100=QA.find(o=>o.T===100)||QA[QA.length-1]||{},Qp=PHK.map(k=>q100[k]),med=[...Qp].sort((a,b)=>a-b),md=(med[1]+med[2])/2,lag={S:0.6*L.tc,N:L.tp,I:L.TLI,K:L.tgK},Tp={S:L.TpS,N:L.TpN,I:L.TpI,K:L.TpK};
 const veq=PHK.map(k=>L.L*1000/(lag[k]/0.6*3600)),vobs=+PH.vobs,qreg=+PH.qreg,qf=+PH.qf,Tf=+PH.Tf,sens=phSens(),QF2=phQF();
 const fld=qf>0&&Tf>0?PHK.map(k=>{const i=R.T.findIndex(t=>t>=Tf);const qq=QA.find(o=>o.T===R.T[Math.max(0,i)]);return qq?qq[k]/qf:NaN}):null;
 const A=PH.res&&PH.res.sig===phSig()?PH.res:null,mA=(E)=>E&&(E.tgt==='h'?E.A.mh:E.A.mq),mV=(E)=>E&&E.V&&(E.tgt==='h'?E.V.mh:E.V.mq),okM=m=>m&&m.nse>0.5&&Math.abs(m.pb)<25,plaus=E=>E&&E.kt>=0.5&&E.kt<=2&&Math.abs(E.cn-L.CN)<=15;
 // keputusan
 let dec='',rank=null;
 if(A){rank=PHK.map(k=>{const E=A.out[k],a=mA(E),v=mV(E),sc=(okM(a)?1:0)+(A.hasV?(okM(v)?1:0):0)+(plaus(E)?1:0);return{k,sc,key:(A.hasV&&v?v.nse:a?a.nse:-9)}}).sort((x,y)=>y.sc-x.sc||y.key-x.key);
  const b=rank[0],E=A.out[b.k];dec=`<div class="${b.sc>=(A.hasV?3:2)?'ok':'w'}"><b>HSS terpilih: ${phName(b.k)}</b> (${b.sc} dari ${A.hasV?3:2} kriteria). Setelah kalibrasi, NSE ${g(mA(E).nse,3)}${A.hasV&&mV(E)?', NSE validasi '+g(mV(E).nse,3):''}, PBIAS ${g(mA(E).pb,1)}%, CN ${g(E.cn,1)}, k<sub>T</sub> ${g(E.kt,2)}. ${b.sc<(A.hasV?3:2)?'Belum semua kriteria terpenuhi; periksa data kejadian atau tambah kejadian kalibrasi.':'Pakai parameter terkalibrasi HSS ini (kartu kalibrasi di atas, pilih HSS ini lalu tekan "Pakai parameter terkalibrasi").'}</div>`}
 else if(fld){const r=PHK.map((k,i)=>({k,d:Math.abs(Math.log(fld[i]))})).sort((a,b)=>a.d-b.d);dec=`<div class="nt"><b>Paling dekat dengan debit banjir lapangan: ${phName(r[0].k)}</b> (rasio ${g(fld[PHK.indexOf(r[0].k)],2)}). Debit lapangan hanya satu kejadian dengan kala ulang perkiraan, jadi ini indikasi, bukan bukti.</div>`}
 else if(QF2){const r=PHK.map((k,i)=>({k,d:QF2.dev[i]})).sort((a,b)=>a.d-b.d);dec=`<div class="nt"><b>Paling dekat dengan frekuensi debit teramati: ${phName(r[0].k)}</b> (simpangan rata-rata ${g(r[0].d,0)}%).</div>`}
 else{const cons=PHK.filter((k,i)=>Math.abs(Qp[i]-md)/md<=0.25),rob=PHK.map((k,i)=>[k,sens[i]]).sort((a,b)=>a[1]-b[1])[0][0];
  const jn=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' dan '+a[a.length-1],PK={S:'waktu konsentrasi',N:'koefisien waktu dan koefisien puncak',I:'koefisien waktu',K:'koefisien bentuk hidrograf (α)'};
  dec=`<div class="w"><b>Belum ada data debit tercatat, jadi HSS yang paling tepat belum bisa dipastikan.</b> ${cons.length?`Debit puncak ${jn(cons.map(phName))} tidak terlalu tinggi dan tidak terlalu rendah dibandingkan HSS lainnya, sehingga ${cons.length>1?'keduanya':'HSS ini'} paling layak dipakai sementara.`:'Debit puncak keempat HSS berbeda jauh satu sama lain, sehingga belum ada HSS yang lebih layak dari yang lain.'} Hasil ${phName(rob)} paling sedikit berubah bila angka masukannya (${PK[rob]}) sedikit meleset, sehingga hasilnya paling stabil. ${vobs>0?'':'Penilaian akan lebih yakin bila ada data kecepatan aliran atau debit banjir yang diamati di lapangan.'} HSS terbaik baru bisa dipastikan setelah dicocokkan dengan data debit tercatat (bagian A).</div>`}
 const th=PHK.map(k=>`<th>${phName(k)}</th>`).join(''),row=(lab,cells,note)=>`<tr><td style="text-align:left;white-space:normal;min-width:220px;max-width:340px">${lab}${note?`<div class="sm">${note}</div>`:''}</td>${cells.join('')}</tr>`,best=(arr,fn)=>{const v=arr.map(fn);const m=Math.min(...v.filter(isFinite));return v.map(x=>x===m)},cell=(t,b)=>`<td${b?' style="font-weight:700;color:var(--c3)"':''}>${t}</td>`;
 // tabel A
 let tA='<div class="nt">Bagian A belum dinilai. Tempel kejadian kalibrasi (dan validasi bila ada) pada kartu kalibrasi di atas, lalu tekan tombol di bawah.</div>';
 if(A){const M=k=>mA(A.out[k]),Vv=k=>mV(A.out[k]),u=A.out.S.tgt==='h'?'m':'m³/s';tA=`<div class="sc"><table><tr><th style="text-align:left">Kriteria (${A.out.S.tgt==='h'?'TMA':'debit'})</th>${th}</tr>
  ${row('NSE kalibrasi, parameter awal',PHK.map(k=>{const m=A.out[k].A0[A.out.S.tgt==='h'?'mh':'mq'];return cell(m?g(m.nse,3):'-')}))}
  ${row('NSE kalibrasi, terkalibrasi',PHK.map(k=>cell(M(k)?g(M(k).nse,3):'-',M(k)&&M(k).nse>0.5)),'> 0,5 memenuhi')}
  ${row('PBIAS (%)',PHK.map(k=>cell(M(k)?g(M(k).pb,1):'-',M(k)&&Math.abs(M(k).pb)<25)),'|PBIAS| < 25%')}
  ${row('Galat puncak (%)',PHK.map(k=>cell(M(k)?g(M(k).pe,1):'-')))}
  ${row('Selisih waktu puncak (jam)',PHK.map(k=>cell(M(k)?(M(k).dt>0?'+':'')+M(k).dt:'-')))}
  ${A.hasV?row('NSE validasi',PHK.map(k=>cell(Vv(k)?g(Vv(k).nse,3):'-',Vv(k)&&okM(Vv(k)))),'kejadian lain, parameter terkalibrasi'):''}
  ${row('CN dan k<sub>T</sub> terkalibrasi',PHK.map(k=>cell(g(A.out[k].cn,1)+'; '+g(A.out[k].kt,2),plaus(A.out[k]))),`wajar bila k<sub>T</sub> 0,5–2 dan |ΔCN| ≤ 15 dari ${g(L.CN,1)}`)}
  ${rank?row('<b>Peringkat</b>',PHK.map(k=>{const r=rank.findIndex(x=>x.k===k)+1;return cell(r+(r===1?' (terpilih)':''),r===1)})):''}</table></div>`}
 if(QF2)tA+=`<div class="sc mt"><table><tr><th style="text-align:left">Frekuensi debit teramati (${QF2.n} tahun, ${esc(ML[QF2.d])})</th>${th}</tr>${row('Rasio rata-rata Qp HSS ÷ Q teramati (T 2–100)',PHK.map((k,i)=>cell(g(QF2.bias[i],2))))}${row('Simpangan rata-rata (%)',PHK.map((k,i)=>cell(g(QF2.dev[i],0),best(QF2.dev,v=>v)[i])),'makin kecil makin cocok')}</table></div>`;
 // tabel B
 const devM=Qp.map(q=>Math.abs(q-md)/md*100);
 const tB=`<div class="sc"><table><tr><th style="text-align:left">Indikator</th>${th}</tr>
 ${row('Waktu tunda / lag (jam)',PHK.map(k=>cell(g(lag[k],2))),'SCS: 0,6tc; Snyder: tp; ITB: TL; Nakayasu: tg')}
 ${row('Waktu puncak Tp (jam)',PHK.map(k=>cell(g(Tp[k],2))))}
 ${row('Kecepatan aliran yang tersirat dari HSS, v = L/(lag/0,6) (m/s)',PHK.map((k,i)=>cell(g(veq[i],2),vobs>0&&Math.abs(veq[i]-vobs)===Math.min(...veq.map(v=>Math.abs(v-vobs))))),vobs>0?`dibandingkan v teramati ${g(vobs,2)} m/s`:'bandingkan dengan kecepatan aliran banjir yang diukur atau diamati di lapangan')}
 ${row('Qp T100 (m³/s)',PHK.map((k,i)=>cell(g(Qp[i],0))))}
 ${row('Debit spesifik q100 (m³/s/km²)',PHK.map((k,i)=>cell(g(Qp[i]/L.A,2),qreg>0&&Math.abs(Qp[i]/L.A-qreg)===Math.min(...Qp.map(q=>Math.abs(q/L.A-qreg)))) ),qreg>0?`dibandingkan debit spesifik regional ${g(qreg,2)} m³/s/km²`:'bandingkan dengan DAS tetangga yang berdata')}
 ${row('Selisih debit puncak dari nilai tengah keempat HSS (%)',PHK.map((k,i)=>cell(g(devM[i],0),devM[i]<=25)),`nilai tengah ${g(md,0)} m³/s; selisih ≤ 25% berarti tidak terlalu tinggi atau terlalu rendah`)}
 ${row('Perubahan debit puncak bila angka masukan meleset (%)',PHK.map((k,i)=>cell(g(sens[i],0),best(sens,v=>v)[i])),'angka masukan khas tiap HSS diubah sedikit (waktu ± 20%, Cp ± 20%, α Nakayasu 1,5–3); makin kecil berarti hasilnya makin stabil. CN tidak dihitung karena sama untuk semua HSS')}
 ${fld?row(`Rasio Qp T${f(R.T[Math.max(0,R.T.findIndex(t=>t>=Tf))],0)} ÷ debit lapangan ${g(qf,0)} m³/s`,PHK.map((k,i)=>cell(g(fld[i],2),best(fld,v=>Math.abs(Math.log(v)))[i])),'mendekati 1 makin cocok'):''}
 </table></div>
 <ul class="sm" style="margin:8px 0 0;padding-left:18px">${PHK.map(k=>`<li><b>${phName(k)}:</b> ${PHO[k]}${k==='N'&&L.Ct===1.5&&L.Cp===0.6?'; Ct dan Cp masih nilai bawaan':''}${k==='S'?'; tc '+TCN[L.tcm||'kir']:''}.</li>`).join('')}</ul>`;
 return `<div class="card" id="phbox"><h2>Pemilihan HSS</h2><div class="sub">Penilaian keempat HSS dengan dua jenis bukti. A: kecocokan dengan data debit/TMA teramati (menentukan). B: kewajaran fisik dan konsistensi bila data debit belum ada (indikatif). Hujan rencana, CN, dan aliran dasar sama dengan tab 5.</div>
 ${dec}
 <h3 style="font-size:15px;margin:14px 0 6px">A. Kecocokan dengan data teramati</h3>${tA}
 <div class="mt" style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="phrun">Nilai semua HSS dengan data kalibrasi</button></div>
 <h3 style="font-size:15px;margin:14px 0 6px">B. Kewajaran fisik dan konsistensi</h3>
 <div class="g"><div class="fld"><label for="phv">Kecepatan aliran banjir teramati <span class="un">(m/s)</span></label><input id="phv" type="number" step="0.1" min="0" value="${esc(PH.vobs)}" placeholder="opsional"><small>Dari pengukuran atau pelampung saat banjir</small></div>
 <div class="fld"><label for="phq">Debit spesifik regional <span class="un">(m³/s/km²)</span></label><input id="phq" type="number" step="0.01" min="0" value="${esc(PH.qreg)}" placeholder="opsional"><small>q100 DAS tetangga yang berdata</small></div>
 <div class="fld"><label for="phf">Debit banjir lapangan <span class="un">(m³/s)</span></label><input id="phf" type="number" step="any" min="0" value="${esc(PH.qf)}" placeholder="opsional"><small>Hitung balik bekas muka air (Manning)</small></div>
 <div class="fld"><label for="pht">Kala ulang kejadian itu <span class="un">(tahun)</span></label><input id="pht" type="number" step="1" min="2" value="${esc(PH.Tf)}" placeholder="perkiraan"><small>Perkiraan dari catatan banjir</small></div></div>
 ${tB}
 <div class="sm mt">Nilai tebal hijau = paling baik atau memenuhi kriteria pada baris itu. Bagian B tidak memastikan HSS terbaik karena tiap indikator mengandung asumsi; pakai untuk menyaring kandidat, lalu pastikan dengan bagian A. Kriteria kinerja: Moriasi dkk. (2007).</div></div>`}
let PHT=0;function phRe(){clearTimeout(PHT);PHT=setTimeout(()=>{const el=document.getElementById('phbox');if(el&&el.isConnected){try{el.outerHTML=phCard()}catch(err){console.error(err)}}},0)}
document.addEventListener('change',e=>{const t=e.target,m={phv:'vobs',phq:'qreg',phf:'qf',pht:'Tf'};if(m[t.id]){PH[m[t.id]]=t.value;phRe()}else if(['kv1','kv2','kvt','kvb','kvbv','qft','qfd','rvtab','rvc','rvb','rvcd','rve0','rvqo'].includes(t.id))phRe()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#phrun');if(!b)return;const ev=kvGetEv('kv1');if(!ev||ev.err){PH.res=null;phRe();return}b.disabled=true;b.textContent='Menghitung keempat HSS…';setTimeout(()=>{try{PH.res=phRunA()}catch(err){console.error(err)}phRe()},30)});
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#phbox'))e.stopPropagation()},true);
(function(){const p8=document.getElementById('p8');if(p8&&!document.getElementById('phbox'))p8.insertAdjacentHTML('beforeend',phCard());const o=document.getElementById('out');if(o)new MutationObserver(()=>phRe()).observe(o,{childList:true})})();
