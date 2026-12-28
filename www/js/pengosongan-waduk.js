// ===== Pengosongan waduk (tanpa DOM): debit keluar lewat spillway, pintu, puncak bendungan, dan rekahan yang membesar =====
// Neraca air waduk datar: dS/dt = I − Q(h, t), diselesaikan implisit (Euler mundur) dengan membagi dua muka air tiap langkah, jadi stabil untuk waduk kecil.
// Satuan: elevasi m, debit m³/s, waktu detik, volume m³ (lengkung tampungan dalam juta m³, lurus antar titik dan diteruskan lurus di atasnya).
// Rujukan:
//  spillway dan pintu: rumus kartu Penelusuran waduk (Q = C·B·H^1,5; lubang n·Cd·b·a·√(2g(h − a/2)))
//  limpasan puncak: ambang lebar Q = 1,7·L·H^1,5 (koefisien SI ambang lebar, 1,705 menurut aliran kritis)
//  rekahan: Fread (1988), The NWS DAMBRK Model: Q = 3,1·b·H^1,5 + 2,45·z·H^2,5 (ft) = 1,7115·b·H^1,5 + 1,3526·z·H^2,5 (m);
//           Wu (2016), Introduction to DLBreach, pers. 3.1 memakai pembulatan 1,7 dan 1,3 untuk bentuk yang sama. Rekahan membesar lurus terhadap waktu
//  rembesan: lubang Q = 0,6·A·√(2g·(h − pusat lubang)) sampai debitnya melebihi aliran ambang pada rekahan yang sama
// Muka air di hilir dianggap tidak menahan aliran (aliran bebas).
(function(){'use strict';
const G9=9.81,FT=.3048,KP=1.7,KB=3.1*Math.sqrt(FT),KZ=2.45*Math.sqrt(FT),KL=.6;// ft^0,5 → m^0,5
const pos=v=>typeof v==='number'&&isFinite(v)&&v>0;
function tampungan(E,S){const n=E.length;return e=>{let i=1;while(i<n-1&&e>E[i])i++;return Math.max(0,S[i-1]+(S[i]-S[i-1])*(e-E[i-1])/(E[i]-E[i-1]))*1e6}}
// lebar dasar rekahan dari lebar rata-rata B setinggi hb; tebing ditegakkan bila B terlalu sempit untuk kemiringan z
function dasarRekahan(B,z,hb){const m=Math.min(z,B/hb);return{b:B-m*hb,z:m}}
// bentuk rekahan pada bagian k (0–1) dari waktu runtuhnya: dasar zb, lebar dasar b, tebing z, dan atap lubang (rembesan)
function rekahan(R,k,puncak){k=Math.max(0,Math.min(1,k));const awal=R.lubang===undefined?puncak:R.lubang,d=dasarRekahan(R.B,R.z,puncak-R.zb);return{zb:awal-(awal-R.zb)*k,b:d.b*k,z:d.z*(R.lubang===undefined?1:k),atap:R.lubang===undefined?Infinity:awal+(puncak-awal)*k}}
function qRekahan(X,h){const H=h-X.zb;if(!(H>0))return 0;const w=KB*X.b*Math.pow(H,1.5)+KZ*X.z*Math.pow(H,2.5);if(!(h>X.atap))return w;
 const t=X.atap-X.zb,A=(X.b+X.z*t)*t;return Math.min(w,KL*A*Math.sqrt(2*G9*Math.max(0,h-X.zb-t/2)))}
// p: {E, S (juta m³), I: t(detik)→m³/s, akhir (detik), h0, puncak, panjang (puncak, m; 0 = limpasan puncak tidak dihitung), keluar: h→m³/s (spillway + pintu),
//     R: null | {B, z, tf (detik), zb, lubang?, picu: elevasi muka air mulai runtuh, mulai?: detik}, dt}
// hasil: {t, q, h, qk (spillway + pintu), qp (limpasan puncak), qr (rekahan), mulai (detik atau null), masuk, keluar, dS, hmaks, tmaks, lamaLimpas}
function telusur(p){const S=tampungan(p.E,p.S),dasar=p.E[0],R=p.R,dt=p.dt||10,n=Math.ceil(p.akhir/dt),L=p.panjang>0?p.panjang:0,atas=p.E[p.E.length-1]+500;
 let h=p.h0,mulai=R&&R.mulai!==undefined?R.mulai:R&&h>=R.picu-1e-9?0:null,masuk=0,keluar=0,hmaks=h,tmaks=0,lama=0,X=null;const s0=S(h),o={t:[],q:[],h:[],qk:[],qp:[],qr:[]};
 const buka=t=>{X=mulai!==null&&t>=mulai?rekahan(R,(t-mulai)/R.tf,p.puncak):null};
 const qk=h=>Math.max(0,p.keluar(h)),qp=h=>h>p.puncak?KP*Math.max(0,L-(X&&X.atap>=p.puncak?X.b+2*X.z*Math.max(0,p.puncak-X.zb):0))*Math.pow(h-p.puncak,1.5):0,qr=h=>X?qRekahan(X,h):0;
 const catat=(t,a,b,c)=>{o.t.push(t);o.q.push(a+b+c);o.h.push(h);o.qk.push(a);o.qp.push(b);o.qr.push(c)};buka(0);catat(0,qk(h),qp(h),qr(h));
 for(let i=1;i<=n;i++){const t=i*dt,I=(p.I(t)+p.I(t-dt))/2,ada=S(h)+I*dt;buka(t);const f=x=>S(x)+dt*(qk(x)+qp(x)+qr(x))-ada;
  // akar f(x) = 0 (f naik terhadap x): dikurung dari muka air sebelumnya, lalu garis potong Illinois
  let a=h,b=h,fa=f(h),fb=fa,l=.02;if(fa>0){while(fa>0&&a>dasar){b=a;fb=fa;a=Math.max(dasar,a-l);l*=3;fa=f(a)}}else while(fb<0&&b<atas){a=b;fa=fb;b+=l;l*=3;fb=f(b)}
  let x=fa>=0?a:b,sisi=0;if(fa<0&&fb>0)for(let k=0;k<80&&b-a>1e-9;k++){x=(a*fb-b*fa)/(fb-fa);if(!(x>a&&x<b))x=(a+b)/2;const v=f(x);if(Math.abs(v)<1e-3)break;if(v<0){a=x;fa=v;if(sisi<0)fb/=2;sisi=-1}else{b=x;fb=v;if(sisi>0)fa/=2;sisi=1}}
  // air yang keluar = air yang ada (juga saat waduk habis)
  let A=qk(x),B=qp(x),C=qr(x);const j=A+B+C;if(j>0){const c=Math.max(0,(ada-S(x))/dt)/j;A*=c;B*=c;C*=c}h=x;masuk+=I*dt;keluar+=(A+B+C)*dt;if(h>hmaks){hmaks=h;tmaks=t}if(h>p.puncak)lama+=dt;catat(t,A,B,C);
  if(R&&mulai===null&&h>=R.picu-1e-9)mulai=t}
 return{...o,mulai,masuk,keluar,dS:S(h)-s0,hmaks,tmaks,lamaLimpas:lama}}
// titik hidrograf secukupnya: titik antara dibuang bila garis lurus sudah mewakilinya dalam batas tol (Douglas & Peucker, 1973); puncak dan ujung tetap ada
function ringkas(t,q,tol){const n=t.length,k=new Uint8Array(n),T=[[0,n-1]];k[0]=k[n-1]=1;let p=0;for(let i=1;i<n;i++)if(q[i]>q[p])p=i;if(p>0&&p<n-1){k[p]=1;T[0]=[0,p];T.push([p,n-1])}
 while(T.length){const[a,b]=T.pop();let m=0,j=-1;for(let i=a+1;i<b;i++){const d=Math.abs(q[i]-(q[a]+(q[b]-q[a])*(t[i]-t[a])/(t[b]-t[a])));if(d>m){m=d;j=i}}if(m>tol){k[j]=1;T.push([a,j],[j,b])}}
 const o=[];for(let i=0;i<n;i++)if(k[i])o.push(i);return o}
// hidrograf masuk lurus antar titik {t (detik), q}; di luar rentang memakai nilai ujungnya
function masukDari(t,q){let i=1;return x=>{if(x<=t[0])return q[0];if(x>=t[t.length-1])return q[q.length-1];if(i>=t.length||t[i-1]>x)i=1;while(t[i]<x)i++;return q[i-1]+(q[i]-q[i-1])*(x-t[i-1])/(t[i]-t[i-1])}}
const API={telusur,rekahan,qRekahan,dasarRekahan,tampungan,ringkas,masukDari,KP,KB,KZ};
if(typeof window!=='undefined')window.HidroPengosongan=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})();
