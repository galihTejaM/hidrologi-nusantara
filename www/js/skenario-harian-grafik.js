// ===== Grafik kartu Skenario HSS 1, 2, 3 harian (hanya gambar dan tabel; angkanya dari hujan-berurutan.js) =====
// Grafik garis memakai chart(); tiga gambar yang tidak didukung chart() (hujan + hidrograf, batang bertumpuk, batang kepekaan) disusun sebagai SVG
// berkelas ch, jadi tombol salin gambar dan gambar laporan bekerja seperti grafik lain.
(function(){
'use strict';
const g=(v,d=1)=>isFinite(v)?f(v,d):'-',Tt=T=>T==='PMF'?T:f(T,T%1?2:0),nmT=T=>T==='PMF'?T:`kala ulang ${Tt(T)} tahun`,JAM=n=>n*24,NW=12;
const warnaT=(i,n)=>`var(--kt${n>1?Math.round(i*(NW-1)/(n-1)):0})`;// terang ke gelap menurut besar banjir (app.css)
const tx=(x,y,t,o={})=>`<text x="${x}" y="${y}" font-size="${o.s||11}"${o.a?` text-anchor="${o.a}"`:''}${o.b?` font-weight="${o.b}"`:''} style="fill:var(--${o.c||'mu'})">${t}</text>`;
const gr=(x1,y1,x2,y2,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${o.w||1}"${o.d?` stroke-dasharray="${o.d}"`:''} style="stroke:var(--${o.c||'bd'})"/>`;
const svg=(W,H,t,isi)=>`<svg class="ch${H>W*.6?' tinggi':''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t}">${isi}</svg>`;
const leg=a=>`<div class="lg">${a.map(([c,t,k])=>`<span><i class="${k||''}" style="background:var(--${c})"></i>${t}</span>`).join('')}</div>`;
// banyaknya jam yang digambar: sampai debit kembali ke aliran dasar + 0,5% puncak
const panjang=(Q,q0)=>{const atas=q0+.005*(Math.max(...Q.flatMap(q=>q))-q0);let n=2;Q.forEach(q=>{let i=q.length-1;while(i>n&&q[i]<=atas)i--;n=Math.max(n,i+2)});return n};
const penuh=(q,n,L)=>{const a=q.slice(0,n);while(a.length<n)a.push(L.QB.m==='rec'?a[a.length-1]*Math.pow(L.QB.k,1/24):L.Qb||0);return a};
const garis=(o,L,S)=>{const n=panjang(S.map(s=>s.q),L.Qb||0);return chart(Object.assign({mode:'lin',xl:'Waktu (jam)',yl:'Debit Q (m³/s)',x:[...Array(n).keys()],xp:'Jam ke-',u:' m³/s',xst:n>60?24:undefined},o,{s:S.map(s=>Object.assign({type:'line'},s,{y:penuh(s.q,n,L),q:undefined}))}))};

// ---------- semua kala ulang ----------
const kala=(A,j,L)=>garis({t:`Hidrograf hujan ${JAM(j+1)} jam, semua kala ulang`,k:'skenario-harian-kala-'+(j+1)},L,A.map((a,i)=>({q:a.r[j].q,n:Tt(a.T)+' tahun',col:warnaT(i,A.length),smooth:1,sw:2})));
// PMF digambar sendiri karena skalanya jauh di atas kala ulang lain
const pmf=(M,L)=>garis({t:'Hidrograf PMF hujan 24, 48, dan 72 jam',k:'skenario-harian-pmf'},L,M.r.map((x,i)=>({q:x.q,c:'c'+(i+1),n:JAM(x.n)+' jam',smooth:1,sw:2.4,dash:x.n===2?'7 5':'',z:x.n===2?1:0})));
// Satu kalimat perlakuan ARF PMP: tidak dipakai, sama untuk ketiga lama hujan, atau mengikuti lama hujan (hanya ARR 2019)
const arfPmp=B=>{const k=[1,2,3].map(n=>B.arf(n,'PMF')),v=k.map(x=>g(x,3));return ARF.m==='none'||!ARF.pmp?'PMP 24, 48, dan 72 jam tidak dikalikan ARF.':k.every(x=>x===k[0])?`<span>ARF PMP dari tab 4 digunakan sama untuk 24, 48, dan 72 jam:</span> <span class="notr">${v[0]}</span>`:`<span>ARF PMP mengikuti lama hujan 24, 48, dan 72 jam (ARR 2019):</span> <span class="notr">${v.join('; ')}</span>`};
const pmpTabel=(B,M)=>{const P=B.pmp,b=(nm,fn)=>`<tr><td>${nm}</td>${[1,2,3].map(n=>`<td>${fn(P[n],n)}</td>`).join('')}</tr>`;return`<div class="sc" data-tc="1"><table><tr><th>Besaran</th>${[1,2,3].map(n=>`<th>${JAM(n)} jam</th>`).join('')}</tr>${b('Jumlah data (tahun)',p=>p.N)}${b('Hujan terbesar tercatat (mm)',p=>g(p.rmax))}${b('Rata-rata terkoreksi (mm)',p=>g(p.Xc))}${b('Simpangan baku terkoreksi (mm)',p=>g(p.Sc))}${b('Faktor Km',p=>g(p.Km,2))}${b('Faktor jam tetap',(p,n)=>g(HidroBerurutan.JAM_TETAP[n],2))}${b('ARF',(p,n)=>g(B.arf(n,'PMF'),3))}${b('PMP yang digunakan (mm)',(p,n)=>`<b>${g(M.r[n-1].R)}</b>`)}</table></div>`};
const kalaTabel=(A,j,Tk)=>`<div class="sc" data-tc="1"><table><tr><th>Kala ulang (tahun)</th><th>Hujan (mm)</th><th>Meresap (mm)</th><th>Hujan efektif (mm)</th><th>Debit puncak (m³/s)</th><th>Jam puncak</th><th>Volume banjir (juta m³)</th>${j?'<th>Tahun kejadian</th>':''}</tr>${A.map(a=>{const x=a.r[j];return`<tr${a.T===Tk?' class="hdq"':''}><td>${Tt(a.T)}</td><td>${g(x.P)}</td><td>${g(x.P-x.Pe)}</td><td>${g(x.Pe)}</td><td><b>${g(x.qp)}</b></td><td>${x.tp}</td><td>${g(x.vol,2)}</td>${j?`<td>${x.thn}</td>`:''}</tr>`}).join('')}</table></div>`;
const kalaRingkas=(A,Tk)=>`<div class="sc mt" data-tc="1"><table class="hdqt"><tr><th>Kala ulang (tahun)</th>${[1,2,3].map(n=>`<th>Debit puncak ${JAM(n)} jam (m³/s)</th>`).join('')}</tr>${A.map(a=>`<tr${a.T===Tk?' class="hdq"':''}><td>${Tt(a.T)}</td>${a.r.map(x=>`<td>${g(x.qp)}</td>`).join('')}</tr>`).join('')}</table></div>`;

// ---------- hujan jam-jaman dan hidrograf 1, 2, 3 hari ----------
function simulasi(H,L){const W=CW(),ML=48,MR=10,n=Math.max(72,panjang(H.r.map(x=>x.q),L.Qb||0)),pw=W-ML-MR,xx=t=>ML+t/n*pw,pm=Math.max(...H.r.flatMap(x=>x.jamP)),st=nice(Math.max(...H.r.map(x=>x.qp))/3),qm=st*Math.ceil(Math.max(...H.r.map(x=>x.qp))*1.04/st),[HP,HQ]=W>=640?[36,68]:[46,108],JD=20,T0=JD+HP+HQ+26;let s='';
 H.r.forEach((x,i)=>{const y0=i*T0+JD,yb=y0+HP+HQ+4,yy=v=>yb-v/qm*HQ,bw=Math.max(1.5,pw/n-1);
  s+=tx(ML,y0-7,`${x.n} hari`,{s:12,b:700,c:'tx'})+tx(W-MR,y0-7,`${g(x.P)} mm · Qp ${g(x.qp)} m³/s`,{a:'end'});
  for(let v=0;v<=qm+1e-9;v+=st)s+=gr(ML,yy(v),W-MR,yy(v),{c:v?'bd':'mu'})+tx(ML-6,yy(v)+4,g(v,0),{a:'end'});
  for(let t=0;t<=n;t+=24)s+=gr(xx(t),y0,xx(t),yb,{d:'2 4'})+tx(xx(t),yb+14,t,{a:'middle'});
  x.jamP.forEach((p,t)=>{if(!(p>0))return;const h=p/pm*HP,e=x.jamPe[t]/pm*HP,X=xx(t)+.5;s+=`<rect x="${X}" y="${y0}" width="${bw}" height="${h}" style="fill:var(--kr)"/>`+(e>.2?`<rect x="${X}" y="${y0}" width="${bw}" height="${e}" style="fill:var(--c1)"/>`:'')});
  s+=tx(ML-6,y0+9,'mm',{a:'end'})+`<path d="${mono(penuh(x.q,n+1,L).map((v,t)=>[xx(t),yy(v)]))}" fill="none" stroke-width="2.4" stroke-linejoin="round" style="stroke:var(--c2)"/>`});
 return svg(W,3*T0+14,'Hujan tiap jam dan hidrograf 1, 2, dan 3 hari',s+tx(ML+pw/2,3*T0+9,'Waktu (jam)',{a:'middle'}))+leg([['c1','Menjadi aliran'],['kr','Meresap ke tanah'],['c2','Debit (m³/s)','l']])}

// ---------- hujan yang meresap dan yang menjadi aliran tiap hari ----------
function resapan(H,kering){const W=CW(),ML=40,MR=8,MT=14,HH=190,G=[...H.r.map(x=>({t:x.n+' hari',h:x.hari})),{t:'2 hari',t2:'tanah kering lagi',h:kering}],nb=G.reduce((a,b)=>a+b.h.length,0),jr=.8,u=(W-ML-MR)/(nb+jr*G.length),mx=Math.max(...G.flatMap(k=>k.h.map(d=>d.P))),st=nice(mx/4),ym=st*Math.ceil(mx*1.06/st),yy=v=>MT+HH-v/ym*HH;let s='',x=ML+u*jr/2;
 for(let v=0;v<=ym+1e-9;v+=st)s+=gr(ML,yy(v),W-MR,yy(v),{c:v?'bd':'mu'})+tx(ML-6,yy(v)+4,g(v,0),{a:'end'});
 G.forEach(k=>{const x0=x;k.h.forEach((d,i)=>{const b=Math.min(46,u*.78),X=x+(u-b)/2,m=d.P-d.Pe,yP=yy(d.P),yM=yy(m);
   s+=`<rect x="${X}" y="${yM}" width="${b}" height="${MT+HH-yM}" style="fill:var(--c3)"/><path d="${rr(X,yP,b,Math.max(0,yM-yP-1.5),4)}" style="fill:var(--c1)"/>`+tx(X+b/2,yP-5,g(m),{a:'middle',b:700,c:'tx',s:10.5})+tx(X+b/2,MT+HH+14,k.h.length>1?'H'+(i+1):'H1',{a:'middle',s:10.5});x+=u});
  s+=tx((x0+x)/2,MT+HH+30,k.t,{a:'middle',b:700,c:'tx'})+(k.t2?tx(W-MR,MT+HH+44,k.t2,{a:'end',s:10.5}):'');x+=u*jr});
 return svg(W,MT+HH+50,'Hujan yang meresap dan menjadi aliran tiap hari (mm)',s)+leg([['c3','Meresap ke tanah (angka di atas batang, mm)'],['c1','Menjadi aliran']])}

// ---------- semua kejadian di data ----------
const kejadian=(x,L)=>garis({t:`Hidrograf ${x.semua.length} kejadian tercatat, hujan ${x.n} hari`,k:'skenario-harian-kejadian-'+x.n,nolg:1},L,[...x.semua.map(u=>({q:u.q,col:'var(--kr)',sw:1})),{q:x.q,n:'Kejadian tengah, digunakan',c:x.n===2?'c2':'c3',sw:3,z:1}])+leg([['kr','Tiap kejadian','l'],[x.n===2?'c2':'c3','Kejadian tengah, digunakan','l']]);
const kejadianTabel=(b,c)=>{const C=new Map(c.semua.map(u=>[u.thn,u]));return`<div class="sc" data-tc="1"><table><tr><th>Tahun kejadian</th><th>Debit puncak 2 hari (m³/s)</th><th>Debit puncak 3 hari (m³/s)</th></tr>${[...b.semua].sort((p,q)=>p.thn-q.thn).map(u=>`<tr><td>${u.thn}</td><td>${u.thn===b.thn?'<b>'+g(u.qp)+'</b>':g(u.qp)}</td><td>${C.has(u.thn)?(u.thn===c.thn?'<b>'+g(C.get(u.thn).qp)+'</b>':g(C.get(u.thn).qp)):'-'}</td></tr>`).join('')}</table></div>`};

// ---------- urutan hari ----------
const urut=(x,U,L)=>garis({t:`Pengaruh urutan hari, hujan ${x.n} hari`,k:'skenario-harian-urutan-'+x.n},L,[{q:U.kecil.q,n:'Hujan kecil dahulu',c:'c2',smooth:1,sw:2.4},{q:U.besar.q,n:'Hujan besar dahulu',c:'c1',smooth:1,sw:2.4,dash:'7 5'}]);
const urutTabel=D=>`<div class="sc" data-tc="1"><table><tr><th>Skenario</th><th>Kecil terlebih dahulu (m³/s)</th><th>Besar terlebih dahulu (m³/s)</th><th>Digunakan (m³/s)</th></tr>${D.map(([x,U])=>`<tr><td>${x.n} hari</td><td>${g(U.kecil.qp)}</td><td>${g(U.besar.qp)}</td><td><b>${g(x.qp)}</b></td></tr>`).join('')}</table></div>`;

// ---------- kepekaan parameter ----------
// [nama, nilai pertama, nilai kedua, satuan]
const PRM=K=>({amc:['Kondisi awal tanah','AMC I','AMC III',''],urut:['Urutan hari','besar dahulu','kecil dahulu',''],hujan:['Hujan 2 hari, rentang 90%',g(K.rentang.hujan[0],0),g(K.rentang.hujan[1],0),'mm'],rasio:['Rasio hujan 2 hari/1 hari',g(K.rentang.rasio[0],2),g(K.rentang.rasio[1],2),''],
 pola:['Pola hujan','PSA-007','Mononobe',''],cn:['CN','−10%','+10%',''],durasi:['Lama hujan per hari','12','4','jam'],fc:['Laju resapan minimum',g(K.fcAtas),'0','mm/jam'],lag:['Waktu tunda','+20%','−20%',''],lam:['Abstraksi awal λ',g(.3),g(.1),''],qb:['Aliran dasar','0',g(K.Qb,0),'m³/s']});
function peka(K){const W=CW(),N=PRM(K),RH=36,MT=34,mg=46,q0=K.dasar.qp,V=K.baris.flatMap(b=>[b.a.qp,b.b.qp]),lo=Math.min(q0,...V),hi=Math.max(q0,...V),xx=v=>mg+(v-lo)/((hi-lo)||1)*(W-2*mg),H=MT+K.baris.length*RH+8;
 let s=tx(6,12,'Debit puncak (m³/s)',{s:10.5})+tx(W-4,12,'Meresap hari ke-2 (mm)',{a:'end',s:10.5})+tx(Math.max(60,Math.min(W-60,xx(q0))),27,`${g(q0,0)} m³/s`,{a:'middle',b:700,c:'tx'});
 K.baris.forEach((b,i)=>{const y=MT+i*RH,[n,p,q,sat]=N[b.id],L=[b.a.qp,b.b.qp];s+=(i%2?'':`<rect x="0" y="${y-1}" width="${W}" height="${RH}" style="fill:var(--gl2)"/>`)+`<text x="6" y="${y+12}" font-size="11" style="fill:var(--tx)"><tspan font-weight="600">${n}</tspan><tspan dx="5" style="fill:var(--mu)">${p}</tspan><tspan dx="4" style="fill:var(--mu)">→</tspan><tspan dx="4" style="fill:var(--mu)">${q}${sat?' '+sat:''}</tspan></text>`+tx(W-4,y+12,`${g(b.a.loss)} → ${g(b.b.loss)}`,{a:'end'});
  s+=gr(xx(q0),y+15,xx(q0),y+32,{c:'tx',w:1.2});L.forEach(v=>{const a=Math.min(xx(v),xx(q0)),w=Math.abs(xx(v)-xx(q0));if(w>.3)s+=`<rect x="${a}" y="${y+18}" width="${w}" height="11" rx="2" style="fill:var(--${v<q0?'c1':'c2'})"/>`});
  const mn=Math.min(...L),mx=Math.max(...L);if(xx(q0)-xx(mn)>.3)s+=tx(xx(mn)-4,y+27.5,g(mn,0),{a:'end',s:10.5,c:'tx'});if(xx(mx)-xx(q0)>.3)s+=tx(xx(mx)+4,y+27.5,g(mx,0),{s:10.5,c:'tx'})});
 return svg(W,H,'Parameter yang memengaruhi debit puncak hujan 2 hari',s)+leg([['c1','Debit turun'],['c2','Debit naik']])}
const pekaTabel=K=>{const N=PRM(K),q0=K.dasar.qp,p=v=>(v>=q0?'+':'−')+g(Math.abs(v/q0-1)*100)+'%';return`<div class="sc" data-tc="1"><table><tr><th>Parameter</th><th>Nilai pertama</th><th>Debit puncak (m³/s)</th><th>Selisih</th><th>Nilai kedua</th><th>Debit puncak (m³/s)</th><th>Selisih</th></tr>${K.baris.map(b=>{const[n,x,y,s]=N[b.id],u=s?' '+s:'';return`<tr><td>${n}</td><td>${x}${u}</td><td>${g(b.a.qp)}</td><td>${p(b.a.qp)}</td><td>${y}${u}</td><td>${g(b.b.qp)}</td><td>${p(b.b.qp)}</td></tr>`}).join('')}</table></div>`};
// isi tabel kepekaan sebagai teks dan angka untuk Excel
const kepekaanTeks=K=>{const N=PRM(K);return{dasar:K.dasar.qp,baris:K.baris.map(b=>{const[nm,p,q,s]=N[b.id],u=s?' '+s:'';return{nm,a:p+u,b:q+u,qa:b.a.qp,qb:b.b.qp}})}};
window.HidroGrafikHarian={nmT,pmf,pmpTabel,arfPmp,kepekaanTeks,kala,kalaTabel,kalaRingkas,simulasi,resapan,kejadian,kejadianTabel,urut,urutTabel,peka,pekaTabel,garis,Tt};
})();
