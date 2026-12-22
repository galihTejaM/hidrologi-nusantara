// P7 SNI 2415:2016: metode pembanding debit banjir di tab 6 (sesudah kartu Metode Rasional).
// A. Rasional klasik untuk DAS kecil (5.4.1.1–5.4.1.2): Melchior, Der Weduwen, Haspers, Jepang.
// B. MAF dari karakteristik DAS (IOH, 5.2.2) dan POT (5.2.1) dikalikan Growth Factor tabel 7 (Jawa dan Sumatera).
(function(){const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-';
// ---- A. Rasional klasik. A km², L km, i kemiringan (m/m), R hujan harian rencana (mm)
// Melchior: β dari f = 1970/(β − 0,12) − 3960 + 1720β (pers. 43); V = 1,31·(β·q·f·i²)^0,2 (45); t = L/(3,6V) (44);
// q = R/(3,6·t) seperti contoh lampiran D.1 (persentase Gambar 5 tidak dipakai, hasil cenderung besar).
function melB(A){let lo=0.1201,hi=1;const F=b=>1970/(b-0.12)-3960+1720*b-A;if(F(hi)>=0)return 1;for(let k=0;k<80;k++){const m=(lo+hi)/2;if(F(m)>0)lo=m;else hi=m}return (lo+hi)/2}
function melQ(A,L,i,R,a,t){const b=melB(A);let tt=t||L/3.6,q,V,n=0;for(;n<200;n++){q=R/(3.6*tt);V=1.31*Math.pow(b*q*A*i*i,0.2);const tn=L/(3.6*V);if(t||Math.abs(tn-tt)<1e-6){if(!t)tt=tn;break}tt=0.5*(tt+tn)}q=R/(3.6*tt);return{a,b,t:tt,q,V,Q:a*b*q*A}}
// Der Weduwen: α = 1 − 4,1/(βq + 7) (48); β = (120 + (t+1)/(t+9)·A)/(120 + A) (49); q = (R/240)·67,65/(t + 1,45) (51, untuk R 240 mm);
// t = 0,25·L·Q^−0,125·i^−0,25 (Der Weduwen 1937; SNI pers. 50 tertulis 0,125).
function wedQ(A,L,i,R,t){const one=tt=>{const b=(120+(tt+1)/(tt+9)*A)/(120+A),q=R/240*67.65/(tt+1.45),a=1-4.1/(b*q+7);return{a,b,q,Q:a*b*q*A,t:tt}};
 if(t)return one(t);let tt=1,o;for(let n=0;n<300;n++){o=one(tt);const tn=Math.max(1/6,0.25*L*Math.pow(o.Q,-0.125)*Math.pow(i,-0.25));if(Math.abs(tn-tt)<1e-7){tt=tn;break}tt=0.5*(tt+tn)}return one(tt)}
// Haspers: α = (1 + 0,012A^0,7)/(1 + 0,075A^0,7) (52; contoh D.3 memakai A^0,7 di penyebut); 1/β = 1 + (t + 3,7·10^−0,4t)/(t² + 15)·A^0,75/12 (53);
// t = 0,1·L^0,8·i^−0,3 (54); Rt menurut durasi (57–59); q = Rt/(3,6t) (55)
function hasRt(t,R){if(t<2)return t*R/(t+1-0.0008*(260-R)*(2-t)**2);if(t<=19)return t*R/(t+1);return 0.707*R*Math.sqrt(t/24+1)}
function hasQ(A,L,i,R){const t=0.1*Math.pow(L,0.8)*Math.pow(i,-0.3),a=(1+0.012*Math.pow(A,0.7))/(1+0.075*Math.pow(A,0.7)),b=1/(1+(t+3.7*Math.pow(10,-0.4*t))/(t*t+15)*Math.pow(A,0.75)/12),Rt=hasRt(t,R),q=Rt/(3.6*t);return{a,b,t,Rt,q,Q:a*b*q*A}}
// Jepang: V = 72·i^0,6 km/jam (60); t = L/V = 0,0138·L·i^−0,6 (61); r = R/24·(24/t)^(2/3) mm/jam (62); Q = C·r·A/3,6 (63)
function jpQ(A,L,i,R,C){const V=72*Math.pow(i,0.6),t=L/V,r=R/24*Math.pow(24/t,2/3);return{V,t,r,C,Q:C*r*A/3.6}}
// ---- B. IOH (Jawa dan Sumatera)
const GFT=[5,10,20,50,100,200,500,1000],GFY=[1.5,2.25,2.97,3.9,4.6,5.3,6.21,6.91],GFA=[180,300,600,900,1200,1500],
 GF=[[1.28,1.27,1.24,1.22,1.19,1.17],[1.56,1.54,1.48,1.44,1.41,1.37],[1.88,1.84,1.75,1.7,1.64,1.59],[2.35,2.3,2.18,2.1,2.03,1.95],[2.78,2.72,2.57,2.47,2.37,2.27],[3.27,3.2,3.01,2.89,2.78,2.66],[4.01,3.92,3.7,3.56,3.41,3.27],[4.68,4.58,4.32,4.16,4.01,3.85]];
const gfReg=T=>{const Y=-Math.log(-Math.log(1-1/T)),k=-0.2148;return 0.848+0.219*(1-Math.exp(-k*Y))/k};// pers. 30
function gfIOH(T,A){if(T<5)return{gf:gfReg(T),reg:1};const a=Math.min(Math.max(A,GFA[0]),GFA[5]);let j=0;while(j<4&&a>GFA[j+1])j++;const wa=(a-GFA[j])/(GFA[j+1]-GFA[j]),row=r=>GF[r][j]+(GF[r][j+1]-GF[r][j])*wa;
 if(T>=1000)return{gf:row(7)};const ix=GFT.indexOf(T);if(ix>=0)return{gf:row(ix)};const Y=-Math.log(-Math.log(1-1/T));let r=0;while(r<6&&Y>GFY[r+1])r++;const wy=(Y-GFY[r])/(GFY[r+1]-GFY[r]);return{gf:row(r)+(row(r+1)-row(r))*wy}}
const arfIOH=A=>A<=10?0.99:A<=30?0.97:1.152-0.1233*Math.log10(A);// tabel 5
function mafIOH(A,P,S,Lk){const v=1.02-0.0275*Math.log10(A),Pa=P*arfIOH(A);return{v,arf:arfIOH(A),Pa,Q:8e-6*Math.pow(A,v)*Math.pow(Pa,2.445)*Math.pow(S,0.117)*Math.pow(1+Lk,-0.85)}}// pers. 25
// POT (pers. 19–22; NERC 1975): λ = M/N, β = rata-rata (qi − q0), MAF = q0 + β(0,5772 + ln λ), SD ≈ 1,1β/√N
function potMAF(qs,q0,N){const x=qs.filter(q=>q>q0),M=x.length;if(!M||!(N>0))return null;const lam=M/N,b=x.reduce((s,q)=>s+q-q0,0)/M;return{M,lam,b,Q:q0+b*(0.5772+Math.log(lam)),sd:1.1*b/Math.sqrt(N)}}
window.HidroSNI={melB,melQ,wedQ,hasQ,hasRt,jpQ,gfIOH,gfReg,arfIOH,mafIOH,potMAF};
// ---- Kartu
const SN={a:0.52,lk:0,pot:'',q0:'',n:''};
const num=s=>String(s||'').split(/[\s;\t\n]+/).map(v=>parseFloat(v.replace(',','.'))).filter(v=>isFinite(v)&&v>0);
function kartu(){const L=typeof LAST!=='undefined'?LAST:null;if(!L||!L.uhS||!(L.A>0)||!(L.L>0)||!(L.S>0))return `<div class="card" id="snibox"><h2>Metode pembanding SNI 2415:2016</h2><div class="nt">Hitung hidrograf terlebih dahulu (luas, panjang sungai, dan kemiringan DAS diperlukan).</div></div>`;
 const A=L.A,Ls=L.L,i=L.S,met=L.met,Q=(typeof qAll==='function'?qAll(L):[])||[],sel=[2,5,10,25,50,100,200,500,1000].filter(T=>R.T.includes(T));
 const Cof=R24=>{if(typeof RS!=='undefined'&&RS.cm==='man')return RS.C;return R24>0?peCum(R24,scsS(L.CN))/R24:0};
 const rows=sel.map(T=>{const R24=pq(met,R.T.indexOf(T)),q=Q.find(o=>o.T===T)||{};return{T,R24,m:melQ(A,Ls,i,R24,SN.a),w:wedQ(A,Ls,i,R24),h:hasQ(A,Ls,i,R24),j:jpQ(A,Ls,i,R24,Cof(R24)),q}});
 const r100=rows.find(r=>r.T===100)||rows[rows.length-1],P=R.am.reduce((s,v)=>s+v,0)/R.am.length,M=mafIOH(A,P,i*1000,SN.lk),pot=potMAF(num(SN.pot),+String(SN.q0).replace(',','.'),+SN.n);
 const big=A>50;
 return `<div class="card" id="snibox"><h2>Metode pembanding SNI 2415:2016</h2><div class="sub"><span>Rumus empiris lama dari SNI 2415:2016 sebagai pembanding hasil HSS.</span> <span>Hujan harian rencana</span> ${ML[met]||met} <span>tanpa ARF, karena tiap metode punya koefisien reduksi luas sendiri.</span> A = ${g(A,1)} km², L = ${g(Ls,2)} km, i = ${g(i,5)}.</div>
 ${big?`<div class="w mt"><b>DAS ini ${g(A,0)} km², di atas batas 5.000 ha (50 km²) untuk Melchior, Der Weduwen, dan Haspers.</b> <span>Hasilnya hanya pembanding, bukan dasar desain.</span></div>`:''}
 <h3 style="font-size:15px;margin:12px 0 6px">A. Rasional klasik (DAS kecil)</h3>
 <div class="g"><div class="fld"><label for="sna">Koefisien aliran Melchior α</label><input id="sna" type="number" step="0.01" min="0.42" max="0.62" value="${SN.a}"><small>SNI: 0,42–0,62, disarankan 0,52</small></div></div>
 <div class="sc mt"><table><tr><th>Kala ulang</th><th>R24 (mm)</th><th>Melchior (m³/s)</th><th>Der Weduwen (m³/s)</th><th>Haspers (m³/s)</th><th>Jepang (m³/s)</th><th>Qp SCS (m³/s)</th></tr>
 ${rows.map(r=>`<tr><td>${r.T} tahun</td><td>${g(r.R24)}</td><td>${g(r.m.Q)}</td><td>${g(r.w.Q)}</td><td>${g(r.h.Q)}</td><td>${g(r.j.Q)}</td><td>${g(r.q.S)}</td></tr>`).join('')}</table></div>
 <details class="nrc mt"><summary>Rincian hitungan T = ${r100.T} tahun</summary><div class="sc"><table><tr><th>Metode</th><th>t (jam)</th><th>α atau C</th><th>β</th><th>q (m³/s/km²)</th><th>Q (m³/s)</th></tr>
 <tr><td style="text-align:left">Melchior</td><td>${g(r100.m.t,2)}</td><td>${g(r100.m.a,2)}</td><td>${g(r100.m.b,3)}</td><td>${g(r100.m.q,3)}</td><td>${g(r100.m.Q)}</td></tr>
 <tr><td style="text-align:left">Der Weduwen</td><td>${g(r100.w.t,2)}</td><td>${g(r100.w.a,3)}</td><td>${g(r100.w.b,3)}</td><td>${g(r100.w.q,3)}</td><td>${g(r100.w.Q)}</td></tr>
 <tr><td style="text-align:left">Haspers</td><td>${g(r100.h.t,2)}</td><td>${g(r100.h.a,3)}</td><td>${g(r100.h.b,3)}</td><td>${g(r100.h.q,3)}</td><td>${g(r100.h.Q)}</td></tr>
 <tr><td style="text-align:left">Jepang</td><td>${g(r100.j.t,2)}</td><td>${g(r100.j.C,3)}</td><td>-</td><td>${g(r100.j.r/3.6,3)}</td><td>${g(r100.j.Q)}</td></tr></table></div>
 <div class="sm"><span>Melchior: f = 1970/(β − 0,12) − 3960 + 1720β; V = 1,31·(β·q·f·i²)^0,2; t = L/(3,6V); q = R/(3,6t) seperti contoh lampiran D.1 (persentase hujan Gambar 5 tidak dipakai, sehingga hasilnya cenderung besar).</span> <span>Der Weduwen: α = 1 − 4,1/(βq + 7); β = (120 + (t+1)/(t+9)·f)/(120 + f); q = (R/240)·67,65/(t + 1,45); t = 0,25·L·Q^−0,125·i^−0,25 (SNI pers. 50 tertulis 0,125; dipakai 0,25 sesuai rumus asli). Berlaku f &lt; 50 km² dan t 1/6–12 jam.</span> <span>Haspers: α = (1 + 0,012f^0,7)/(1 + 0,075f^0,7); 1/β = 1 + (t + 3,7·10^−0,4t)/(t² + 15)·f^0,75/12; t = 0,1·L^0,8·i^−0,3; q = Rt/(3,6t).</span> <span>Jepang: V = 72·i^0,6 km/jam; t = L/V; r = R/24·(24/t)^(2/3); Q = C·r·f/3,6, C sama dengan kartu Metode Rasional.</span></div></details>
 <h3 style="font-size:15px;margin:14px 0 6px">B. Banjir rata-rata tahunan (MAF) dan Growth Factor IOH</h3>
 <div class="nt">Hanya berlaku untuk DAS di Jawa dan Sumatera (SNI 2415:2016 subbab 5.2).</div>
 <div class="g mt"><div class="fld"><label for="snlk">Indeks danau</label><input id="snlk" type="number" step="0.01" min="0" max="0.25" value="${SN.lk}"><small>Luas di hulu danau ÷ luas DAS, maksimum 0,25</small></div></div>
 <div class="sm mt">MAF = 8·10⁻⁶·A^v·P^2,445·S^0,117·(1 + indeks danau)^−0,85 = <b>${g(M.Q,1)} m³/s</b>, dengan v = 1,02 − 0,0275·log A = ${g(M.v,3)}, P = rata-rata HHMT ${g(P,1)} mm × ARF ${g(M.arf,3)} = ${g(M.Pa,1)} mm, S = ${g(i*1000,2)} m/km.</div>
 <div class="sc mt"><table><tr><th>Kala ulang</th><th>GF (tabel 7)</th><th>Q MAF (m³/s)</th>${pot?'<th>Q POT (m³/s)</th>':''}<th>Qp SCS (m³/s)</th></tr>
 ${rows.map(r=>{const G=gfIOH(r.T,A);return `<tr><td>${r.T} tahun</td><td>${g(G.gf,3)}${G.reg?'*':''}</td><td>${g(G.gf*M.Q)}</td>${pot?`<td>${g(G.gf*pot.Q)}</td>`:''}<td>${g(r.q.S)}</td></tr>`}).join('')}</table></div>
 <div class="sm">GF diinterpolasi linear menurut luas DAS dan variat Gumbel Y. ${sel.includes(2)?'* T = 2 tahun dari lengkung regional pers. 30 (u 0,848; a 0,219; k −0,2148). ':''}P idealnya dari peta isohiet IOH; di sini dari hujan maksimum tahunan tab 4.</div>
 <details class="nrc mt"${SN.pot?' open':''}><summary>MAF dari puncak banjir di atas ambang (POT)</summary><div class="sm">Untuk pos duga air dengan data 3–10 tahun. Pilih ambang q0 sehingga ada 2–5 puncak per tahun, dan puncak berdekatan dipisah (Ts &gt; 3Tr, qt &lt; 2/3 q1).</div>
 <div class="g"><div class="fld"><label for="snq0">Ambang q0 (m³/s)</label><input id="snq0" type="number" step="any" min="0" value="${SN.q0}"></div><div class="fld"><label for="snn">Lama data N (tahun)</label><input id="snn" type="number" step="any" min="1" value="${SN.n}"></div></div>
 <div class="fld"><label for="snpot">Debit puncak (m³/s), pisahkan dengan spasi atau baris baru</label><textarea id="snpot" rows="3">${esc(SN.pot)}</textarea></div>
 ${pot?`<div class="sm mt">M = ${pot.M} puncak, λ = M/N = ${g(pot.lam,2)} per tahun${pot.lam<2||pot.lam>5?' <b style="color:var(--c2)">(di luar 2–5 per tahun)</b>':''}; β = rata-rata (qi − q0) = ${g(pot.b,2)} m³/s; MAF = q0 + β(0,5772 + ln λ) = <b>${g(pot.Q,1)} m³/s</b>; SD(MAF) ≈ 1,1β/√N = ${g(pot.sd,1)} m³/s.</div>`:''}</details></div>`}
let TT=0;function re(){clearTimeout(TT);TT=setTimeout(()=>{try{const h=kartu(),el=$('snibox');if(el){if(el.isConnected)el.outerHTML=h}else{const r=$('rsbox');if(r)r.insertAdjacentHTML('afterend',h)}}catch(e){console.error(e)}},80)}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.id)return;if(t.id==='sna'){SN.a=Math.min(0.62,Math.max(0.42,+t.value||0.52));re()}else if(t.id==='snlk'){SN.lk=Math.min(0.25,Math.max(0,+t.value||0));re()}else if(t.id==='snq0'){SN.q0=t.value;re()}else if(t.id==='snn'){SN.n=t.value;re()}else if(t.id==='snpot'){SN.pot=t.value;re()}else if(t.id==='rsm'||t.id==='rsc')re()});
document.addEventListener('input',e=>{const t=e.target;if(t&&t.closest&&t.closest('#snibox'))e.stopPropagation()},true);
const o=$('out');if(o)new MutationObserver(re).observe(o,{childList:true});re();})();
