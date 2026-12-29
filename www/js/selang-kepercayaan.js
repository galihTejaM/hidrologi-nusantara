// ===== Selang kepercayaan hujan dan debit rencana (bootstrap) =====
// distribusi mengikuti kartu Pemilihan metode hujan rencana; lihat ikut-isian.js
const CIMI=HidroIkut.ikut(metodeHujan),CI={B:1000,lv:90,get dist(){return CIMI.nilai()},set dist(v){CIMI.isi(v)},cache:{}};
function ciRng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function ciQs(d,x){const j=GM.indexOf(d);if(j>=0)return gevQs(x,KAP)[j];return fillQ({am:x,T:R.T},d)[d]}
function ciBoot(d){const x=R.am,key=[d,CI.B,KAP,x.join(',')].join('|');if(CI.cache[key])return CI.cache[key];const n=x.length,rnd=ciRng(20261206),S=R.T.map(()=>[]);
 for(let b=0;b<CI.B;b++){const xb=[];for(let i=0;i<n;i++)xb.push(x[Math.floor(rnd()*n)]);if(new Set(xb).size<3)continue;let q;try{q=ciQs(d,xb)}catch(_){continue}if(!q)continue;q.forEach((v,i)=>{if(isFinite(v)&&v>0)S[i].push(v)})}
 S.forEach(a=>a.sort((p,q)=>p-q));return CI.cache[key]=S}
function ciPct(a,p){if(!a.length)return NaN;const h=(a.length-1)*p,i=Math.floor(h);return a[i]+(a[Math.min(i+1,a.length-1)]-a[i])*(h-i)}
function ciQp(P,cn,T){const L=LAST;if(!L||!L.uhS||!isFinite(P))return[NaN,NaN,NaN,NaN];if(L.sd&&typeof sdQ==='function'){const D=sdQ(L,P,T);if(D)return['S','N','I','K'].map(k=>Math.max(...qbTot(D.q[k].qd,L.QB)))}const Z=hyCalc(P,L.Td,L.hy,cn,T),pe=Z.H.map(h=>h.Pe),pk=uh=>{const n=pe.length+uh.length,q=new Array(n).fill(0);for(let j=0;j<n;j++){for(let i=0;i<pe.length;i++){const k=j-i;if(k>=1&&k<uh.length)q[j]+=pe[i]*uh[k]}}return Math.max(...qbTot(q,L.QB))};return[pk(L.uhS),pk(L.uhN),pk(L.uhI),L.uhK?pk(L.uhK):NaN]}
function ciCard(){if(!R||!R.am||R.am.length<8)return '';const d=CI.dist,S=ciBoot(d),a=(1-CI.lv/100)/2,n=R.am.length,g=(v,dd=1)=>isFinite(v)?f(v,dd):'-',k=arfK(0),L=LAST,it=L?'ITB-'+L.itV:'ITB';
 const rows=R.T.map((t,i)=>{const est=pq(d,i),lo=ciPct(S[i],a),hi=ciPct(S[i],1-a);return{t,est,lo,hi,se:S[i].length>2?HM.sd(S[i]):NaN,p:[lo,est,hi].map(p=>p*arfK(0,t)),ok:S[i].length}});
 // debit tiap batas disimpan per hitungan tab 5 (simpanL), jadi kartu yang digambar ulang tanpa perubahan masukan tidak menelusuri ulang sub-DAS
 const Q=()=>rows.map(r=>r.p.map(p=>ciQp(p,L?L.CN:75,r.t))),qs=L&&typeof simpanL==='function'?simpanL(L,'ci',JSON.stringify([rows.map(r=>[r.t,r.p]),L.CN]),Q):Q();rows.forEach((r,i)=>{r.q=qs[i]});
 const qc=(j,r)=>L?`${g(r.q[0][j],0)} – <b>${g(r.q[1][j],0)}</b> – ${g(r.q[2][j],0)}`:'-';
 const r1=rows.find(r=>r.t===100),hu=L?['S','N','I','K'].indexOf(HidroHss.utama()):-1;
 return `<div class="card" id="cibox"><h2>Selang kepercayaan</h2><div class="sub kk">Lihat rentang ketidakpastian hujan dan debit rencana.</div>${r1?`<div class="k"><div><b class="notr">${g(r1.lo)} – ${g(r1.hi)} mm</b><span>hujan ${f(r1.t,0)} tahun</span></div>${hu>=0&&L?`<div class="kmx"><b class="notr">${g(r1.q[0][hu],0)} – ${g(r1.q[2][hu],0)} m³/s</b><span>debit ${f(r1.t,0)} tahun, ${HidroHss.nama(HidroHss.utama())}</span></div>`:''}</div>`:''}
 ${HidroIkut.kabar(CIMI.beda()?[['Distribusi',esc(ML[d]),esc(ML[metodeHujan()])]]:[],'ci')}<div class="g">${HidroIkut.fld('cim','Distribusi',esc(ML[d]),d,MRJ)}
 <div class="fld"><label for="cil">Tingkat kepercayaan</label><select id="cil">${[80,90,95].map(v=>`<option value="${v}"${CI.lv==v?' selected':''}>${v}%</option>`).join('')}</select></div>
 <div class="fld"><label for="cib">Jumlah sampel B</label><select id="cib">${[500,1000,2000].map(v=>`<option value="${v}"${CI.B==v?' selected':''}>${v}</option>`).join('')}</select></div></div>
 ${chart({t:'Selang kepercayaan',xl:'Kala ulang (tahun)',yl:'Hujan harian maks. (mm)',x:R.T,xp:'Kala ulang ',xf:v=>v+' tahun',u:' mm',td:1,s:[{type:'line',c:'c2',n:'Batas bawah '+CI.lv+'%',y:rows.map(r=>r.lo),dash:'5 4'},{type:'line',c:'c1',n:esc(ML[d])+' (taksiran)',y:rows.map(r=>r.est)},{type:'line',c:'c2',n:'Batas atas '+CI.lv+'%',y:rows.map(r=>r.hi),dash:'5 4'}],cap:'Selang makin lebar pada kala ulang besar karena ekstrapolasi jauh dari panjang data.'})}
 ${lip('citab','Tabel tiap kala ulang',`<div class="sc"><table><tr><th>Kala ulang</th><th>Batas bawah (mm)</th><th>Taksiran (mm)</th><th>Batas atas (mm)</th><th>Galat baku (mm)</th><th>Lebar selang (% taksiran)</th><th>Qp SCS (m³/s)</th><th>Qp Snyder (m³/s)</th><th>Qp ${it} (m³/s)</th><th>Qp Nakayasu (m³/s)</th></tr>
 ${rows.map(r=>`<tr${r.t>2*n?' style="color:var(--mu)"':''}><td>${f(r.t,r.t%1?2:0)} tahun${r.t>2*n?' *':''}</td><td>${g(r.lo)}</td><td><b>${g(r.est)}</b></td><td>${g(r.hi)}</td><td>${g(r.se)}</td><td>${g((r.hi-r.lo)/r.est*100,0)}</td><td>${qc(0,r)}</td><td>${qc(1,r)}</td><td>${qc(2,r)}</td><td>${qc(3,r)}</td></tr>`).join('')}</table></div><div class="sm">Kolom Qp: batas bawah – taksiran – batas atas. * Kala ulang lebih dari ${2*n} tahun sangat tidak pasti.</div>`)}
 ${rinci(`<b>Cara:</b> ${n} hujan maksimum tahunan diambil ulang secara acak sebanyak B kali, lalu batasnya diambil dari persentil ${g(a*100,1)}% dan ${g((1-a)*100,1)}%; debit menggunakan CN, pola hujan, ARF, dan HSS yang sama dengan tab 5.`,'<b>Rujukan:</b> bootstrap non-parametrik, Efron &amp; Tibshirani (1993).','<b>Catatan:</b> tab 5 tetap menggunakan nilai taksiran; batas atas dapat digunakan untuk kajian risiko.')}</div>`}
// render() (tab 4) berjalan sebelum calc() memperbarui debit: kartu diberi kerangka dulu, isinya dihitung sekali dengan debit yang baru
function ciAwal(){if(!R||!R.am||R.am.length<8)return '';Promise.resolve().then(ciRe);return '<div class="card" id="cibox"><h2>Selang kepercayaan</h2></div>'}
let CIH='';// isi kartu terakhir (tanpa nomor urut grafik): bila sama, kartu tidak dibangun ulang
function ciRe(){const el=document.getElementById('cibox');if(el){try{const h=ciCard(),k=h.split((h.match(/data-id="(c\d+)"/)||[,'\0'])[1]).join('');if(k===CIH&&el.__ci)return;const p=lipBuka(el);el.outerHTML=h;p();CIH=k;const b=document.getElementById('cibox');if(b)b.__ci=true}catch(_){}}}
document.addEventListener('change',e=>{const id=e.target.id;if(id==='cim'){if(ML[e.target.value])CI.dist=e.target.value;ciRe()}else if(id==='cil'){CI.lv=+e.target.value;ciRe()}else if(id==='cib'){CI.B=+e.target.value;ciRe()}
 else if(id==='iTc'){const m=$('#iTcm');if(m)m.disabled=e.target.value!=='man';tcxShow()}
 else if(id==='iQbM')qbxShow()});
function qbxShow(){const r=($('#iQbM')||{}).value==='rec';document.querySelectorAll('.qbx').forEach(el=>{el.hidden=!r})}qbxShow();
function tcxShow(){const v=($('#iTc')||{}).value;document.querySelectorAll('.tcx').forEach(el=>{el.hidden=el.dataset.tc!==v})}tcxShow();
(function(){const o=document.getElementById('out');if(o)new MutationObserver(()=>{if(document.getElementById('cibox'))ciRe()}).observe(o,{childList:true});if(!document.getElementById('cibox')){const a=document.getElementById('p11');if(a)a.insertAdjacentHTML('beforeend',ciCard())}else ciRe()})();
// Kurva frekuensi (inti.js) mungkin sudah digambar sebelum berkas ini dimuat; gambar ulang agar pita selang kepercayaan tampil.
try{if(document.getElementById('fqbox'))fqRe()}catch(_){}

// ===== Tombol perkiraan aliran dasar Gama I (#qbgama): Qb = 0,4751·A^0,6444·D^0,943 (dulu app-07.js) =====
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#qbgama')){const A=+$('#iA').value,D=HidroGama.kerapatan();if(A>0&&D>0){$('#iQb').value=+(0.4751*Math.pow(A,0.6444)*Math.pow(D,0.943)).toFixed(2);calc()}else{const s=e.target.parentElement;let k=s.querySelector('#qbgk');if(!k){k=document.createElement('small');k.id='qbgk';k.className='ingat';k.setAttribute('role','status');s.appendChild(k)}k.innerHTML=`<span>Isi terlebih dahulu luas DAS dan kerapatan jaringan D di</span> <span class="notr">${noJ(11,'HSS Gama I','6.5')}</span>.`}}});
