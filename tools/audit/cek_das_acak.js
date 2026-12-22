// 60 DAS acak (benih tetap, hasil bisa diulang): seluruh rantai hujan jam-jaman → hujan efektif → HSS → konvolusi dihitung ulang di
// berkas ini tanpa kode aplikasi, lalu dibandingkan dengan Qp aplikasi. Hujan rencana P24 diambil dari aplikasi (diuji terpisah di uji_hitung_acuan).
// Rujukan: Mononobe + ABM (Sosrodarsono & Takeda 1977; Chow dkk. 1988 §14.4), SCS-CN dan HSS segitiga SCS (USDA NEH 630 bab 10 dan 16),
// Kirpich (1940), Snyder (1938) dengan F·Ct·(L·Lc)^0,3, ITB-1 (Natakusumah dkk. 2011), Nakayasu (SNI 2415:2016).
// Toleransi: SCS dan Snyder 1e-6. ITB 0,1 % karena luas kurva diintegrasikan sendiri. Nakayasu 1 % karena aplikasi memotong ekor < 0,5 % Qp,
// sedangkan acuan ini memakai ekor penuh.
const {chromium,pencatat,buka,isi,tab}=require('./bantu'),{cek,info,selesai}=pencatat(),N=+(process.argv[2]||60);
const TOL={SCS:1e-6,Snyder:1e-6,ITB:1e-3,Nakayasu:1e-2};
let s=20261222;const acak=()=>(s=s*16807%2147483647)/2147483647,antara=(a,b)=>a+(b-a)*acak(),bulat=(x,d)=>+x.toFixed(d);
const luas=(f,tmax,h)=>{let a=0;for(let t=0;t<tmax;t+=h)a+=(f(t)+f(t+h))/2*h;return a};
const satuMm=(f,A,n)=>{const u=[0];for(let k=1;k<=n;k++)u.push(f(k));const v=u.reduce((a,b)=>a+b,0)*3.6/A;return u.map(x=>x/v)}; // ordinat tiap jam, volume 1 mm
function acuan(o,P24){const{A,L,Lc,S,CN,Td,Ct,Cp,a}=o;
 // Mononobe dalam Td, disusun ABM: terbesar di tengah, lalu kiri dan kanan bergantian
 const kum=[...Array(Td+1)].map((_,t)=>P24*(t/Td)**(1/3)),blok=kum.slice(1).map((x,i)=>x-kum[i]).sort((x,y)=>y-x),H=Array(Td),t0=Math.ceil(Td/2)-1;
 let ki=t0-1,ka=t0+1;H[t0]=blok[0];for(let i=1,kiri=true;i<Td;i++,kiri=!kiri){if(kiri?ki>=0:ka>=Td)H[ki--]=blok[i];else H[ka++]=blok[i]}
 const Sm=25400/CN-254,Ia=0.2*Sm,q=p=>p>Ia?(p-Ia)**2/(p-Ia+Sm):0;let c=0;const Pe=H.map(h=>{const x=q(c);c+=h;return q(c)-x});
 const segitiga=(Qp,Tp,Tb)=>t=>t<=0||t>=Tb?0:t<=Tp?Qp*t/Tp:Qp*(Tb-t)/(Tb-Tp);
 const tc=0.0195*(L*1000)**0.77*S**-0.385/60,Tp=0.5+0.6*tc,scs=satuMm(segitiga(0.208*A/Tp,Tp,2.67*Tp),A,Math.ceil(2.67*Tp)+1);
 const tl=Ct*(L*Lc)**0.3,tR=tl+0.25*(1-tl/5.5),Qn=0.278*Cp*A/tR,Tbn=2*A/(3.6*Qn),sny=satuMm(segitiga(Qn,tR+0.5,Tbn),A,Math.ceil(Tbn)+1);
 const Ti=0.81225*L**0.6+0.5,itb1=t=>t<=0?0:Math.exp(2-t-1/t)**1.5,AH=luas(itb1,30,0.002),itb=satuMm(t=>A/(3.6*Ti*AH)*itb1(t/Ti),A,Math.ceil(20*Ti));
 const tg=L<15?0.21*L**0.7:0.4+0.058*L,Tk=tg+0.8,T3=a*tg,Qk=A/(3.6*(0.3*Tk+T3)),nak=satuMm(t=>t<=Tk?Qk*(t/Tk)**2.4:t<=Tk+T3?Qk*0.3**((t-Tk)/T3):t<=Tk+2.5*T3?Qk*0.3**((t-Tk+0.5*T3)/(1.5*T3)):Qk*0.3**((t-Tk+1.5*T3)/(2*T3)),A,Math.ceil(Tk+20*T3));
 const Qp=u=>{const z=Array(Pe.length+u.length).fill(0);Pe.forEach((p,i)=>u.forEach((x,k)=>z[i+k]+=p*x));return Math.max(...z)};
 return{Pe:Pe.reduce((x,y)=>x+y,0),SCS:Qp(scs),Snyder:Qp(sny),ITB:Qp(itb),Nakayasu:Qp(nak)}}
(async()=>{const br=await chromium.launch(),{pg,galat}=await buka(br);await tab(pg,4);
 // pilihan rumus dibuat tetap; luas acak berbeda dari jumlah sub-DAS contoh, jadi aplikasi menghitung DAS utuh
 await isi(pg,{iSS:'tri',iSN:'tri',iTpN:'ct',iQb:0,iTc:'kir',iHy:'td',iM:'gev',iSH:false,iNH:false});
 const maks={SCS:0,Snyder:0,ITB:0,Nakayasu:0},buruk=[];let peMaks=0,utuh=0,nol=0;
 for(let i=0;i<N;i++){const A=bulat(Math.exp(antara(Math.log(10),Math.log(5000))),1),L=bulat(antara(1.2,2.2)*A**0.55,2),o={A,L,Lc:bulat(L*antara(0.35,0.6),2),S:bulat(Math.exp(antara(Math.log(0.002),Math.log(0.06))),5),CN:bulat(antara(60,95),1),Td:Math.round(antara(3,24)),Ct:bulat(antara(1,2.5),2),Cp:bulat(antara(0.4,0.8),2),a:bulat(antara(1.5,3),1)},T=Math.floor(antara(0,8));
  await isi(pg,{iA:o.A,iL:o.L,iLc:o.Lc,iS:o.S,iCN:o.CN,iTd:o.Td,iCt:o.Ct,iCp:o.Cp,iKa:o.a,iT:T},150);
  const app=await pg.evaluate(()=>LAST&&{A:LAST.A,CN:LAST.CNe,Td:LAST.Td,sd:!!LAST.sd,P24:LAST.P24,ord:LAST.ord,Pe:LAST.Pe,SCS:LAST.mS,Snyder:LAST.mN,ITB:LAST.mI,Nakayasu:LAST.mK});
  if(!app||app.A!==o.A||app.CN!==o.CN||app.Td!==o.Td){buruk.push(`DAS ${i+1}: isian tidak dipakai aplikasi`);continue}if(!app.sd)utuh++;
  const r=acuan(o,app.P24);if(!(r.Pe>0)){nol++;}peMaks=Math.max(peMaks,Math.abs(app.Pe-r.Pe));
  for(const k in maks){const d=r[k]>0?Math.abs(app[k]/r[k]-1):Math.abs(app[k]);maks[k]=Math.max(maks[k],d);if(!(d<=TOL[k]))buruk.push(`DAS ${i+1} (A ${o.A}, L ${o.L}, CN ${o.CN}, Td ${o.Td}) ${k}: aplikasi ${app[k].toFixed(2)}, acuan ${r[k].toFixed(2)} m³/s`)}}
 cek(`${utuh}/${N} DAS dihitung sebagai DAS utuh`,utuh===N);cek('hujan efektif SCS-CN sama (beda maks '+peMaks.toExponential(1)+' mm)',peMaks<1e-6);
 for(const k in maks)cek(`Qp ${k}: beda maks ${(maks[k]*100).toPrecision(2)} %, batas ${+(TOL[k]*100).toPrecision(2)} %`,maks[k]<=TOL[k]);
 cek('semua DAS dalam batas',!buruk.length,buruk);cek('tidak ada galat',!galat.length,[...new Set(galat)]);if(nol)info(nol+' DAS tanpa hujan efektif');await br.close();process.exit(selesai())})();
