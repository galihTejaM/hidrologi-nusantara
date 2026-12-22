// P5 Modul 2 BTB 2022: kewajaran debit puncak dengan kurva Creager (subbab 6.3, tab Kalibrasi & validasi)
// serta banjir desain SNI 3432:2020 (tabel 8.1/8.2), kapasitas pelimpah, dan tinggi jagaan H1/H2/H3 (bab 8, tab Penelusuran waduk).
(function(){const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-';
// Creager (Hunter & Widmot; Modul 2 pers. 6.3) Q = 46·C·A^(0,894·A^−0,048) dalam ft³/s dan mi². Dikonversi ke m³/s dan km²:
// Q = 1,30257·C·(0,386102·A)^(0,894·(0,386102·A)^−0,048) — setara bentuk 1,303·C·(0,386A)^(0,936·A^−0,048).
const crQ=(C,A)=>{const a=0.386102*A;return 0.0283168*46*C*Math.pow(a,0.894*Math.pow(a,-0.048))},crC=(Q,A)=>Q/crQ(1,A),CRV=[20,30,40,50,60,100,150];
window.HidroBendungan={crQ,crC};
const HN={S:'SCS',N:'Snyder',I:'ITB',K:'Nakayasu'};
function crSvg(A,pts){const dk=window.matchMedia&&matchMedia('(min-width:1100px)').matches,W=dk?640:360,H=250,m={l:46,r:40,t:10,b:34},x0=0,x1=4,y0=1,y1=5,X=v=>m.l+(Math.log10(v)-x0)/(x1-x0)*(W-m.l-m.r),Y=v=>H-m.b-(Math.log10(v)-y0)/(y1-y0)*(H-m.t-m.b);
 let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Kurva Creager" style="max-width:${dk?'none':'640px'};font-size:10px">`;
 for(let e=x0;e<=x1;e++)s+=`<line x1="${X(10**e)}" x2="${X(10**e)}" y1="${m.t}" y2="${H-m.b}" stroke="var(--bd)"/><text x="${X(10**e)}" y="${H-m.b+13}" text-anchor="middle" fill="var(--mu)">${f(10**e,0)}</text>`;
 for(let e=y0;e<=y1;e++)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(10**e)}" y2="${Y(10**e)}" stroke="var(--bd)"/><text x="${m.l-4}" y="${Y(10**e)+3}" text-anchor="end" fill="var(--mu)">${f(10**e,0)}</text>`;
 CRV.forEach(C=>{const p=[];for(let i=0;i<=40;i++){const a=10**(x0+(x1-x0)*i/40),q=crQ(C,a);if(q>=10**y0&&q<=10**y1)p.push(`${X(a).toFixed(1)},${Y(q).toFixed(1)}`)}const qe=crQ(C,10**x1);
  s+=`<polyline points="${p.join(' ')}" fill="none" stroke="${C===20||C===150?'var(--c2)':'var(--mu)'}" stroke-width="${C===20||C===150?1.6:0.9}" stroke-dasharray="${C===20||C===150?'':'4 3'}"/>`;if(qe<=10**y1&&[20,50,100,150].includes(C))s+=`<text x="${W-m.r+3}" y="${Y(qe)+3}" fill="var(--mu)">C${C}</text>`});
 s+=`<line x1="${X(A)}" x2="${X(A)}" y1="${m.t}" y2="${H-m.b}" stroke="var(--c1)" stroke-dasharray="2 3"/>`;
 pts.forEach(p=>{if(!(p.q>0))return;s+=`<circle cx="${X(A)}" cy="${Y(Math.min(Math.max(p.q,10**y0),10**y1))}" r="${p.pmf?5:3.5}" fill="${p.pmf?'var('+p.c+')':'var(--sf)'}" stroke="var(${p.c})" stroke-width="1.8"><title>${p.n}: ${g(p.q,0)} m³/s</title></circle>`});
 s+=`<text x="${(m.l+W-m.r)/2}" y="${H-4}" text-anchor="middle" fill="var(--mu)">Luas DAS (km², skala log)</text><text transform="translate(11 ${(m.t+H-m.b)/2}) rotate(-90)" text-anchor="middle" fill="var(--mu)">Debit puncak (m³/s, skala log)</text></svg>`;return s}
function crKartu(){const L=typeof LAST!=='undefined'?LAST:null;if(!L||!L.uhS||!(L.A>0))return `<div class="card" id="crbox"><h2>Kewajaran debit puncak: kurva Creager</h2><div class="nt">Hitung hidrograf terlebih dahulu.</div></div>`;
 const Q=qAll(L)||[],pm=Q.find(q=>q.T==='PMF'),q1=Q.find(q=>q.T===1000),cl=['c1','c2','c3','c4'],K=['S','N','I','K'],A=L.A;
 const pts=[];K.forEach((k,i)=>{if(pm)pts.push({q:pm[k],c:'--'+cl[i],n:'PMF '+HN[k],pmf:1});if(q1)pts.push({q:q1[k],c:'--'+cl[i],n:'Q1000 '+HN[k]})});
 const st=C=>!isFinite(C)?'-':C>150?'<span class="vng">di atas C150: terlalu besar !</span>':C<20?'<span class="vng">di bawah C20: terlalu kecil !</span>':'<span class="vok">wajar (C20–C150) ✓</span>';
 const rows=K.map((k,i)=>{const cP=pm?crC(pm[k],A):NaN,c1=q1?crC(q1[k],A):NaN;return `<tr><td style="text-align:left"><span style="color:var(--${cl[i]})">●</span> HSS ${HN[k]==='ITB'?'ITB-'+L.itV:HN[k]}</td><td>${g(pm&&pm[k],0)}</td><td>${g(cP,0)}</td><td>${st(cP)}</td><td>${g(q1&&q1[k],0)}</td><td>${g(c1,0)}</td></tr>`}).join('');
 const nP=pm?K.filter(k=>{const c=crC(pm[k],A);return c>150||c<20}).length:0;
 return `<div class="card" id="crbox"><h2>Kewajaran debit puncak: kurva Creager</h2><div class="sub">Modul 2 BTB 2022 subbab 6.3: debit PMF dianggap wajar bila titiknya di antara kurva C20 dan C150. Di atas C150 terlalu besar, di bawah C20 terlalu kecil, sehingga analisis perlu ditinjau ulang.</div>
 ${pm?`<div class="${nP?'w':'ok'} mt">${nP?`<b>${nP} dari 4 HSS memberi PMF di luar batas C20–C150.</b> <span>Periksa PMP, ARF, CN AMC III, dan waktu konsentrasi sebelum memakai PMF itu.</span>`:'<b>PMF keempat HSS berada di antara C20 dan C150.</b>'}</div>`:'<div class="nt mt">PMP belum tersedia, jadi hanya Q1000 yang dinilai.</div>'}
 <div class="mt">${crSvg(A,pts)}</div><div class="sm">Titik penuh = PMF, titik kosong = Q1000; garis tebal = batas C20 dan C150. Luas DAS ${g(A,1)} km².</div>
 <div class="sc mt"><table><tr><th>HSS</th><th>Qp PMF (m³/s)</th><th>C Creager PMF</th><th>Penilaian PMF</th><th>Qp Q1000 (m³/s)</th><th>C Creager Q1000</th></tr>${rows}</table></div>
 <div class="sm mt">Q = 46·C·A^(0,894·A^−0,048) dengan Q dalam ft³/s dan A dalam mi² (Creager dkk., 1945; Modul 2 BTB 2022). Rumus di modul ditulis dengan m³/s dan km² tanpa konversi; di sini dikonversi: Q = 1,303·C·(0,386·A)^(0,936·A^−0,048) m³/s, A dalam km².</div></div>`}
// ===== Banjir desain SNI 3432:2020 (Modul 2 tabel 8.1 dan 8.2) =====
const TB={lama:[['Q100','Q100'],['Q500','Q100'],['QX','Q500'],['QX','QX'],['QX','QX'],['QX','QX']],baru:[['Q100','Q100'],['QX','Q100'],['QX','Q500'],['PMF','P50'],['PMF','P75'],['PMF','PMF']]},TBB={lama:'Q100',baru:'Q1000'};
const NM={Q100:'Q100',Q500:'Q500',Q1000:'Q1000',QX:'Q1000 atau 0,5 PMF (terbesar)',PMF:'PMF',P50:'0,5 PMF',P75:'0,75 PMF'};
function kelas(h){return h<5?0:h<10?1:h<15?2:h<40?3:h<80?4:5}
function sjPar(){const v=id=>{const e=$(id);return e?e.value:''},n=id=>{const x=parseFloat(String(v(id)).replace(',','.'));return isFinite(x)?x:NaN};
 return{lama:v('sjlama')==='lama'?'lama':'baru',tipe:v('sjtipe')==='beton'?'beton':'urukan',h:n('sjh'),k:v('sjk')==='kecil'?1:0,pintu:v('sjpintu'),Hw:n('sjHw')||0,Hs:n('sjHs')||0,Hr:n('sjHr')||0,He:n('sjHe')||0,hu:isFinite(n('sjhu'))?n('sjhu'):0.5,hc:n('sjhc')||0}}
function syarat(P){if(P.tipe==='beton')return TBB[P.lama];if(!isFinite(P.h))return null;return TB[P.lama][kelas(P.h)][P.k]}
// hidrograf inflow untuk kode banjir, HSS penelusuran waduk (KV.rh), pola hujan, ARF, dan aliran dasar sama dengan tab 5
function inflow(code,key){const L=LAST;if(!L||!L.uhS)return null;const uh=kvUH(key);let P,cn,T;
 if(/^Q\d+$/.test(code)){const t=+code.slice(1),i=R.T.findIndex(x=>Math.abs(x-t)<1e-9);if(i<0)return null;P=pq(L.met,i)*arfK(0,t);cn=L.CN;T=t}
 else{const fr=code==='PMF'?1:code==='P50'?0.5:0.75,PP=pmpArea()*arfK(1);if(!isFinite(PP))return null;P=fr*PP;cn=L.CNp||L.CN;T='PMF'}
 if(!isFinite(P))return null;if(L.sd&&/^[SNIK]$/.test(key)&&typeof sdQ==='function'){const D=sdQ(L,P,T,[key]);if(D){const qd=D.q[key].qd.concat(new Array(48).fill(0));return{q:qbTot(qd,L.QB),qd,P,sd:1}}}
 const Z=hyCalc(P,L.Td,L.hy,cn,T),pe=Z.H.map(h=>h.Pe),n=pe.length+uh.length+48,q=new Array(n).fill(0);pe.forEach((p,i)=>{for(let k=1;k<uh.length&&i+k<n;k++)q[i+k]+=p*uh[k]});return{q:qbTot(q,L.QB),qd:q,P}}
function banjir(code,key){if(code==='QX'){const a=banjir('Q1000',key),b=banjir('P50',key);if(!a)return b;if(!b)return a;const r=a.qp>=b.qp?a:b;return Object.assign({},r,{pil:r===a?'Q1000':'0,5 PMF'})}
 const I=inflow(code,key);if(!I)return null;const o={code,q:I.q,P:I.P,qp:Math.max(...I.q)};if(typeof RV!=='undefined'&&RV.ok){const r=rvRoute(I.q);o.op=Math.max(...r.O);o.em=Math.max(...r.E)}return o}
function sjKartu(){const L=typeof LAST!=='undefined'?LAST:null,P=sjPar(),ada=!!$('sjlama');try{rvSetup()}catch(_){}
 const sel=(id,opts,v)=>`<select id="${id}">${opts.map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${b}</option>`).join('')}</select>`,inp=(id,lab,ph,sm)=>`<div class="fld"><label for="${id}">${lab}</label><input id="${id}" type="number" step="any" min="0" placeholder="${ph}">${sm?`<small>${sm}</small>`:''}</div>`;
 const form=`<div class="dg">
 <div class="fld"><label for="sjlama">Bendungan</label>${sel('sjlama',[['baru','Baru (pelimpah didesain dengan PMF, setelah SNI 3432:1994)'],['lama','Lama (direncanakan sebelum SNI 3432:1994)']],'baru')}</div>
 <div class="fld"><label for="sjtipe">Tipe bendungan</label>${sel('sjtipe',[['urukan','Urukan (termasuk komposit dan CFRD)'],['beton','Beton (gaya berat, penopang, busur, campuran)']],'urukan')}</div>
 ${inp('sjh','Tinggi bendungan h <span class="un">(m)</span>','mis. 60','Kecil: h &lt; 15 m; besar: h ≥ 15 m')}
 <div class="fld"><label for="sjk">Tingkat konsekuensi hilir</label>${sel('sjk',[['besar','Besar (kelas bahaya sangat tinggi atau tinggi)'],['kecil','Kecil (kelas bahaya sedang atau rendah)']],'besar')}</div>
 <div class="fld"><label for="sjpintu">Pelimpah</label>${sel('sjpintu',[['auto','Ikut isian pintu di atas'],['tanpa','Tanpa pintu'],['pintu','Dengan pintu']],'auto')}</div></div><div class="wdkt norc" id="sjwd"></div>
 <details class="nt mt" id="sjkom"><summary style="cursor:pointer;font-weight:700;display:inline">Komponen tinggi jagaan H1 dan H2 (opsional)</summary><div class="dg mt">
 ${inp('sjHw','Tinggi gelombang angin Hw <span class="un">(m)</span>','0')}${inp('sjHs','Kenaikan muka air karena angin Hs <span class="un">(m)</span>','0')}${inp('sjHr','Rayapan gelombang Hr <span class="un">(m)</span>','0')}${inp('sjHe','Gelombang karena gempa He <span class="un">(m)</span>','0')}${inp('sjhu','Cadangan ketidakpastian hu <span class="un">(m)</span>','0.5','Biasanya 0,5–1 m')}${inp('sjhc','Cadangan konsolidasi hc <span class="un">(m)</span>','0')}</div></details>`;
 const head=`<h2>Banjir desain dan tinggi jagaan (SNI 3432:2020)</h2><div class="sub">Modul 2 BTB 2022 bab 8: periode ulang banjir desain menurut tabel 8.1 (bendungan lama) dan 8.2 (bendungan baru), syarat kapasitas pelimpah, dan tinggi jagaan pada muka air normal (H1), banjir Q1000 atau 0,5 PMF (H2), serta PMF (H3).</div>`;
 if(!ada)return `<div class="card" id="sjbox">${head}${form}<div id="sjres"></div></div>`;return null}
function sjHasil(){const el=$('sjres');if(!el)return;const L=typeof LAST!=='undefined'?LAST:null;if(!L||!L.uhS){el.innerHTML='<div class="nt mt">Hitung hidrograf terlebih dahulu.</div>';return}
 try{rvSetup()}catch(_){}const P=sjPar(),key=(typeof KV!=='undefined'&&KV.rh)||'S',hn=HN[key]==='ITB'?'ITB-'+L.itV:HN[key],code=syarat(P),rv=typeof RV!=='undefined'&&RV.ok,top=rv&&isFinite(RV.top)?RV.top:NaN;
 if(!code){el.innerHTML='<div class="nt mt">Isi tinggi bendungan untuk menentukan banjir desain.</div>';return}
 const D=banjir(code,key),Q100=banjir('Q100',key),HX=banjir('QX',key),PM=banjir('PMF',key);
 const gated=P.pintu==='pintu'||(P.pintu!=='tanpa'&&rv&&RV.gb>0&&RV.ga>0),H1=0.75*P.Hw+P.Hs+P.Hr+P.He+P.hu+P.hc,H2=0.75*P.Hw+P.Hs+P.Hr+P.hu+P.hc,H3=gated?1.25:0.75;
 const cek=(ok,t)=>`<span class="${ok?'vok':'vng'}">${t} ${ok?'✓':'!'}</span>`,besar=P.tipe==='urukan'&&P.h>=15;
 const rowF=(lab,o,need)=>o?`<tr><td style="text-align:left">${lab}</td><td>${g(o.P,1)}</td><td>${g(o.qp,1)}</td><td>${rv?g(o.op,1):'-'}</td><td>${rv?g(o.em,2):'-'}</td><td>${rv&&isFinite(top)?cek(top-o.em>=need,g(top-o.em,2)+' m ≥ '+g(need,2)+' m'):'-'}</td></tr>`:'';
 let kap='';if(rv&&D&&P.tipe==='urukan')kap=besar?`<tr><td style="text-align:left">Kapasitas pelimpah ≥ 35% banjir desain (urukan besar)</td><td colspan="5">${cek(D.op>=0.35*D.qp,'outflow '+g(D.op,1)+' m³/s = '+g(D.qp>0?D.op/D.qp*100:NaN,0)+'% inflow')}</td></tr>`:`<tr><td style="text-align:left">Kapasitas pelimpah (urukan kecil)</td><td colspan="5">tidak ada batas minimum</td></tr>`;
 if(rv&&Q100&&P.tipe==='beton'){const cap=isFinite(top)?rvO(top):NaN;kap=`<tr><td style="text-align:left">Kapasitas pelimpah = 1,25 × Q100 (beton)</td><td colspan="5">${isFinite(cap)?cek(cap>=1.25*Q100.qp,'kapasitas pada puncak '+g(cap,1)+' m³/s, 1,25 × Q100 = '+g(1.25*Q100.qp,1)+' m³/s'):'isi elevasi puncak bendungan'}</td></tr>`}
 el.innerHTML=`<div class="k mt"><div class="kmx"><b>${NM[code]}</b><span>banjir desain (tabel ${P.lama==='lama'?'8.1':'8.2'}, ${P.tipe==='beton'?'bendungan beton':P.h<15?'urukan kecil':'urukan besar'}, konsekuensi ${P.k?'kecil':'besar'})</span></div>${D?`<div><b>${g(D.qp,1)} m³/s</b><span>inflow puncak banjir desain${D.pil?` <span>(${D.pil} lebih besar)</span>`:''}, HSS <b>${hn}</b></span></div>`:''}${rv&&D?`<div><b>${g(D.op,1)} m³/s</b><span>outflow puncak pelimpah</span></div><div><b>${g(D.em,2)} m</b><span>TMA maksimum banjir desain</span></div>`:''}</div>
 ${D?'':'<div class="w mt">Kala ulang atau PMP untuk banjir desain ini belum tersedia di analisis frekuensi (tab 4).</div>'}
 <div class="sc mt"><table><tr><th>Kondisi</th><th>Hujan (mm)</th><th>Inflow puncak (m³/s)</th><th>Outflow puncak (m³/s)</th><th>TMA maks (m)</th><th>Tinggi jagaan tersedia ≥ syarat</th></tr>
 ${rv&&isFinite(top)?`<tr><td style="text-align:left">H1 muka air normal ${g(RV.E0,2)} m</td><td>-</td><td>-</td><td>-</td><td>${g(RV.E0,2)}</td><td>${cek(top-RV.E0>=H1,g(top-RV.E0,2)+' m ≥ '+g(H1,2)+' m')}</td></tr>`:''}
 ${rowF('H2 banjir Q1000 atau 0,5 PMF'+(HX&&HX.pil?' ('+HX.pil+')':''),HX,H2)}${rowF('H3 banjir PMF (pelimpah '+(gated?'berpintu':'tanpa pintu')+')',PM,H3)}${kap}</table></div>
 ${rv?(isFinite(top)?'':'<div class="nt mt">Isi elevasi puncak bendungan di kartu penelusuran untuk menilai tinggi jagaan.</div>'):'<div class="nt mt">Isi lengkung kapasitas dan pelimpah di kartu penelusuran waduk di atas agar outflow, TMA, dan tinggi jagaan dapat dinilai.</div>'}
 <div class="sm mt"><span>H1 = 0,75·Hw + Hs + Hr + He + hu + hc = ${g(H1,2)} m; H2 = 0,75·Hw + Hs + Hr + hu + hc = ${g(H2,2)} m; H3 &gt; ${gated?'1,25':'0,75'} m.</span> <span>Hidrograf memakai HSS</span> <b>${hn}</b> <span>(pilihan HSS penelusuran), pola hujan, ARF, dan aliran dasar yang sama dengan tab 5; 0,5 PMF dan 0,75 PMF dari hujan 0,5 dan 0,75 PMP.</span> <span>Batas kelas tinggi mengikuti tabel 8.1–8.2 Modul (40–80 m dan ≥ 80 m); teks Modul menulis 75 m.</span></div>`}
function crRe(){const p8=$('p8');if(!p8)return;let el=$('crbox');const h=crKartu();if(el){el.outerHTML=h;return}const ph=$('phbox');if(ph)ph.insertAdjacentHTML('afterend',h);else p8.insertAdjacentHTML('beforeend',h)}
function sjMount(){const p9=$('p9');if(!p9)return;if(!$('sjbox')){const h=sjKartu();if(h){const rb=$('rvbox');if(rb)rb.insertAdjacentHTML('afterend',h);else p9.insertAdjacentHTML('beforeend',h)}}sjHasil()}
let TT=0;const re=()=>{clearTimeout(TT);TT=setTimeout(()=>{try{crRe()}catch(e){console.error(e)}try{sjMount()}catch(e){console.error(e)}},60)};
document.addEventListener('change',e=>{const t=e.target;if(t&&t.closest&&(t.closest('#p9')||t.closest('#p8')))re()});
document.addEventListener('input',e=>{const t=e.target;if(t&&t.closest&&t.closest('#sjbox'))re()});
const o=$('out');if(o)new MutationObserver(re).observe(o,{childList:true});re();
window.HidroBendungan.inflow=inflow;window.HidroBendungan.syarat=syarat;window.HidroBendungan.banjir=banjir;window.HidroBendungan.sjPar=sjPar;})();
