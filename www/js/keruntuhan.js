// ===== Mesin keruntuhan bendungan (tanpa DOM) =====
// Perkiraan empiris untuk penapisan awal bendungan urugan, bukan model dinamis 1D/2D. Tampilan: keruntuhan-kartu.js.
// Satuan: tinggi m, volume m³, lebar m, waktu jam, debit m³/s, luas genangan m².
// Rujukan:
//  [F95a] Froehlich (1995a), lebar dan waktu bukaan; [F95b] Froehlich (1995b), J. Water Resour. Plann. Manage. 121(1), debit puncak
//  [MLM]  MacDonald & Langridge-Monopolis (1984), J. Hydraul. Eng. 110(5)
//  [VTG]  Von Thun & Gillette (1990), Guidance on Breach Parameters, USBR
//  [WF]   Wetmore & Fread (1984), persamaan puncak NWS Simplified Dam Break
//  [W04]  Wahl (2004), J. Hydraul. Eng. 130(5): rentang ketidakpastian 95% (USBR PAP-0939)
//  Bentuk metrik dan contoh hitung: HEC TD-39 (2014); Wahl (1998), USBR DSO-98-004
(function(){
'use strict';
const FT=0.3048;
const W95={f:[0.53,2.3],m:[0.15,3.7]};// pengali rentang 95% terhadap nilai rumus [W04]: Froehlich, MacDonald & Langridge-Monopolis
// [F95b] Qp = 0,607·Vw^0,295·hw^1,24
const qpFroehlich=(V,hw)=>0.607*Math.pow(V,0.295)*Math.pow(hw,1.24);
// [MLM] Qp = 1,154·(Vw·hw)^0,412 (garis regresi, bukan selubung)
const qpMLM=(V,hw)=>1.154*Math.pow(V*hw,0.412);
// [F95a] B = 0,1803·Ko·Vw^0,32·hb^0,19 (Ko 1,4 limpas, 1,0 piping); tf = 0,00254·Vw^0,53·hb^−0,90; lereng z 1,4 atau 0,9
function froehlich(V,hb,limpas){return{B:0.1803*(limpas?1.4:1)*Math.pow(V,0.32)*Math.pow(hb,0.19),t:0.00254*Math.pow(V,0.53)*Math.pow(hb,-0.9),z:limpas?1.4:0.9}}
// [MLM] volume timbunan tergerus dan waktu bukaan: tanah homogen 0,0261·(Vw·hw)^0,769; berinti atau batuan 0,00348·(Vw·hw)^0,852
function mlm(V,hw,inti){const Ver=inti?0.00348*Math.pow(V*hw,0.852):0.0261*Math.pow(V*hw,0.769);return{Ver,t:0.0179*Math.pow(Ver,0.364)}}
// [VTG] B = 2,5·hw + Cb (Cb menurut volume waduk); tf = 0,020·hw + 0,25 (tahan erosi) atau 0,015·hw (mudah tererosi)
function vonThun(V,hw,inti){const Cb=V<1.23e6?6.1:V<6.17e6?18.3:V<1.23e7?42.7:54.9;return{Cb,B:2.5*hw+Cb,t:inti?0.02*hw+0.25:0.015*hw}}
// [WF] Q = 3,1·B·H^1,5·(γ/(γ + tf·√H))³, γ = 23,4·As/B (satuan asal ft, acre, jam, cfs). tf = 0 memberi batas atas runtuh seketika.
function qpBukaan(B,t,hw,As){const b=B/FT,h=hw/FT,g=23.4*(As/4046.8564224)/b;return 3.1*b*Math.pow(h,1.5)*Math.pow(g/(g+t*Math.sqrt(h)),3)*FT*FT*FT}
// Isian p: {hw, hb, V, limpas, inti, B, t, As, pilih, Q0}. hb kosong = hw; B dan t kosong = Froehlich (1995a);
// As kosong = 2·V/hw (waduk berbentuk baji: volume = ½·luas muka air·kedalaman).
function bobol(p){const pos=v=>isFinite(v)&&v>0;if(!pos(p.hw)||!pos(p.V))return null;
 const hw=p.hw,V=p.V,hb=pos(p.hb)?p.hb:hw,F=froehlich(V,hb,p.limpas),M=mlm(V,hw,p.inti),G=vonThun(V,hw,p.inti),As=pos(p.As)?p.As:2*V/hw,B=pos(p.B)?p.B:F.B,t=pos(p.t)?p.t:F.t;
 const Q={f:qpFroehlich(V,hw),m:qpMLM(V,hw),v:qpBukaan(G.B,G.t,hw,As),b:qpBukaan(B,t,hw,As)};
 const k=Q[p.pilih]?p.pilih:'f',Qp=Q[k],tb=2*V/Qp/3600;
 // waktu naik = waktu bukaan metode yang dipakai; dibatasi setengah waktu dasar agar segitiga dan volumenya tetap sah
 const t0=pos(p.t)?p.t:k==='m'?M.t:k==='v'?G.t:t,tp=Math.min(t0,tb/2);
 return{hw,hb,V,As,AsKira:!pos(p.As),B,t,F,M,G,Q,k,Qp,tb,tp,t0,potong:t0>tb/2,
  maks:qpBukaan(k==='v'&&!pos(p.B)?G.B:B,0,hw,As),r95:[Q.f*W95.f[0],Q.f*W95.f[1]]}}
// Hidrograf segitiga: naik linier sampai tp, turun linier sampai tb = 2·Vw/Qp, sehingga luasnya tepat Vw. Q0 = debit sungai awal.
function segitiga(R,dt,n,Q0){const q=new Array(n);for(let i=0;i<n;i++){const t=i*dt;q[i]=(Q0||0)+(t<=R.tp?R.Qp*t/R.tp:t<R.tb?R.Qp*(R.tb-t)/(R.tb-R.tp):0)}return q}
// Respons satuan gelombang difusi linier (Hayami, 1951): h(t) = x/(2·√(πD)·t^1,5)·exp(−(x − ct)²/(4Dt)), D = Qr/(2·T·S0).
// Langkah dt detik, bobot dinormalkan agar volume tetap; respons yang lebih sempit dari dt dianggap translasi murni.
function hayami(I,x,c,D,dt){const n=I.length,h=new Float64Array(n);let s=0;for(let i=0;i<n;i++){const t=(i+0.5)*dt;h[i]=x/(2*Math.sqrt(Math.PI*D)*Math.pow(t,1.5))*Math.exp(-((x-c*t)**2)/(4*D*t))*dt;s+=h[i]}
 if(Math.sqrt(2*D*x/(c*c*c))<dt){const k=Math.round(x/c/dt);return I.map((_,i)=>i>=k?I[i-k]:0)}
 const q=new Array(n);for(let i=0;i<n;i++){let a=0;for(let j=0;j<=i;j++)if(I[j])a+=I[j]*(h[i-j]+(i>j?h[i-j-1]:0))/2;q[i]=a/s}return q}
function puncak(q){let m=-Infinity,i=0;for(let j=0;j<q.length;j++)if(q[j]>m){m=q[j];i=j}return[m,i]}
// Telusur ke titik hilir dengan Muskingum-Cunge parameter tetap. Memakai fungsi aplikasi yang sudah ada lewat alat:
// mcKX (kedalaman normal, cepat rambat c, lebar muka air T) dan muskingum. Debit acuan tiap ruas Qr = (Q0 + Qp masuk)/2.
// Dengan λ = Qr/(T·S0·c): Δx ≤ ½(c·Δt + λ) (syarat ketelitian Ponce, 1989), K = Δx/c, X = ½(1 − λ/Δx) (Cunge, 1969).
// X boleh negatif; karena 2KX ≤ Δt, muskingum() tidak membagi ruas lagi sehingga difusinya tetap.
// Muskingum-Cunge mendekati gelombang difusi hanya bila difusi per ruas kecil. Di sungai landai Qp-nya bisa terlalu kecil,
// jadi Qp tiap titik juga dihitung dengan solusi analitik Hayami (qh) sebagai pemeriksa.
// Titik P: {nm, x (km dari bendungan), S0, B, z, n, el}, urut jarak; penampang titik mewakili ruas di hulunya.
function telusur(R,P,Q0,alat){Q0=Q0>0?Q0:0;P=P.slice().sort((a,b)=>a.x-b.x);
 // perkiraan panjang waktu: hidrograf + 2,5 × waktu tempuh dengan debit acuan setengah puncak
 let H=R.tb*1.5,xa=0;for(const p of P){const m=p.x>xa?alat.mcKX(p.x-xa,(Q0+Q0+R.Qp)/2,p.B,p.z,p.S0,p.n):null;if(m)H+=2.5*(p.x-xa)*1000/m.c/3600;xa=Math.max(xa,p.x)}
 const nr=Math.max(4,Math.ceil(R.tp/Math.max(R.tp/40,R.tb/600,H/4000))),dt=R.tp/nr,n=Math.ceil(H/dt)+2,hulu=segitiga(R,dt,n,Q0);
 const vol=q=>{let s=0;for(let i=1;i<q.length;i++)s+=(q[i]+q[i-1])/2-Q0;return s*dt*3600},tiba=q=>{const a=Q0+0.05*(puncak(q)[0]-Q0);return q.findIndex(v=>v>=a)*dt};
 const ks=Math.max(1,Math.ceil(n/800));let qh=hulu.filter((_,i)=>i%ks===0).map(v=>v-Q0),q=hulu,x0=0;const out=[];for(const p of P){const L=p.x-x0;
  if(L>0){const Qr=(2*Q0+(puncak(q)[0]-Q0))/2,m=alat.mcKX(L,Qr,p.B,p.z,p.S0,p.n);if(!m)return null;const lam=Qr/(m.T*p.S0*m.c),cd=m.c*dt*3600,N=Math.max(1,Math.ceil(L*1000/Math.max((cd+lam)/2,cd-lam))),dx=L*1000/N,K=dx/m.c/3600,X=0.5*(1-lam/dx);
   for(let i=0;i<N;i++)q=alat.muskingum(q,K,X,dt);qh=hayami(qh,L*1000,m.c,lam*m.c/2,dt*ks*3600);x0=p.x}
  const[qp,ip]=puncak(q),h=alat.mcKX(1,qp,p.B,p.z,p.S0,p.n);if(!h)return null;
  out.push({p,q,qp,qh:puncak(qh)[0]+Q0,tp:ip*dt,ta:tiba(q),h:h.y,v:h.V,h0:Q0>0?alat.mcKX(1,Q0,p.B,p.z,p.S0,p.n).y:0,vol:vol(q),red:1-(qp-Q0)/R.Qp})}
 return{dt,n,hulu,volHulu:vol(hulu),titik:out}}
const API={qpFroehlich,qpMLM,froehlich,mlm,vonThun,qpBukaan,bobol,segitiga,telusur,W95};
if(typeof window!=='undefined')window.HidroRuntuh=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})();
