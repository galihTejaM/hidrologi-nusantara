// ===== Mesin genangan banjir 2D (tanpa DOM; dipakai Web Worker genangan-kerja.js dan uji Node) =====
// Persamaan inersia lokal (suku adveksi diabaikan): Bates, Horritt & Fewtrell (2010) J. Hydrol. 387;
// skema berpusat-q dengan bobot theta: de Almeida dkk. (2012) Water Resour. Res. 48, W05528, pers. 41;
// langkah waktu dt = alfa*dx/akar(g*hmaks): pers. 15.
// Grid baris dari utara. qx[i] = debit per lebar (m2/s) di sisi barat sel i (positif ke timur); qy[i] di sisi utara (positif ke selatan).
(function(akar){'use strict';
const Palung=typeof module!=='undefined'&&module.exports?require('./genangan-palung.js'):akar.HidroPalung;
const Tepi=typeof module!=='undefined'&&module.exports?require('./penampang-sungai.js'):akar.HidroPenampang;
const Garis=typeof module!=='undefined'&&module.exports?require('./garis-batas.js'):akar.HidroGarisBatas;
const G=9.81;
// akar pangkat tiga lewat tabel: akar3(x) = f(akar x), f(s) = s^(2/3), interpolasi linier selang 1/512 (galat relatif < 0,02% untuk x >= 1 mm)
const TB=new Float64Array(8194);for(let i=0;i<TB.length;i++)TB[i]=Math.pow(i/512,2/3);
const akar3s=s=>{const u=s*512,k=u|0;return k<8192?TB[k]+(TB[k+1]-TB[k])*(u-k):Math.pow(s,2/3)};
const AG=Math.sqrt(G);
// p: {nx,ny,dx,dy,z,n (Manning per sel),laut (1 = muka air tetap 0),sumber:[indeks sel],debit:t(detik)->m3/s,theta,alfa,h0,
//  palung (opsional): {U, D, n, laut (1 = ujungnya di laut), naik (m, pasang tertinggi)} dari genangan-palung.js, tanggul (opsional): sisi sel bertanggul dari penampang-sungai.js; z sel sungai = tinggi tebing dan debit masuk ke simpul pertama,
//  garis (opsional): garis masuk dan keluar dari garis-batas.js; tanpa garis masuk debit masuk seluruhnya ke simpul pertama,
//  acuan (opsional): hitungan kedua tanpa banjir dengan pasang surut yang sama (genangan-muara.js); sel yang basah karena pasang baru tercatat tergenang bila airnya ≥ 0,1 m di atasnya,
//  pesisir (opsional): [sel laut, sel darat di sebelahnya, …]; bila daratnya di bawah muka laut, air laut ikut dihitung masuk walau di sekitarnya masih kering}
// Hasil: h kedalaman kini, hm kedalaman maks (m), vm kuadrat kecepatan maks, bm kuadrat (kedalaman x kecepatan) maks, tiba (detik, -1 = tidak tiba)
function Genangan(p){
 const {nx,ny,dx,dy}=p,N=nx*ny,th=p.theta==null?0.9:p.theta,al=p.alfa||0.7,HM=1e-3;
 const LT=p.laut||new Uint8Array(N),W=p.wasm;
 // dengan inti WebAssembly, larik berada di memori modul; satu baris pengaman sebelum dan sesudah tiap larik
 let ptr=0,mem=null;if(W){ptr=65536*2;const perlu=ptr+12*4*(N+2*nx+16)+64*ny;mem=new WebAssembly.Memory({initial:Math.ceil(perlu/65536)+1})}
 const buat=(n,J)=>{if(!W)return new(J||Float32Array)(n);const a=ptr+nx*4;ptr=(a+(n+nx)*4+63)&~63;return new(J||Float32Array)(mem.buffer,a,n)};
 const z=buat(N),n2=buat(N),h=buat(N),qx=buat(N+1),qy=buat(N+nx),ax=buat(N+1),ay=buat(N+nx),LF=W?buat(N):null,RF=W?buat(N):null,fx=buat(N+1).fill(1),fy=buat(N+nx).fill(1);z.set(p.z);if(W)LF.set(LT);
 const ekspor=W?new WebAssembly.Instance(W,{env:{memory:mem}}).exports:null;
 for(let i=0;i<N;i++){n2[i]=p.n[i]*p.n[i];if(LT[i]){if(z[i]>-3)z[i]=-3;h[i]=-z[i]}else if(p.h0)h[i]=p.h0[i]}
 const hm=new Float32Array(N),vm=new Float32Array(N),bm=new Float32Array(N),tib=new Float32Array(N).fill(-1),AC=p.acuan||null,H0=AC&&AC.h,PS=p.pesisir||null;
 const lo=buat(ny,Int32Array),hi=buat(ny,Int32Array),kel=W?new Float64Array(mem.buffer,(ptr+7)&~7,1):null,lb=new Int32Array(ny),hb=new Int32Array(ny);
 let kb=0,kg=0;const S={t:0,langkah:0,sel:0,masuk:0,get keluar(){return kb+kg+(SG?SG.keluar:0)},batasFr:0,sisi:0,h,z,qx,qy,fx,fy,hm,vm,bm,tiba:tib,lo,hi,dt:0};
 const PL=p.palung||null,GB=PL&&PL.garis||{},GM=GB.masuk,GK=GB.keluar,src=PL?[]:p.sumber||[],AS=dx*dy;
 const SG=PL?Palung.Palung({U:PL.U,D:PL.D,n:PL.n,laut:PL.laut,naik:PL.naik,batas:GK,b:h,z,dx,dy,Q0:p.debit(0)}):null,ci=PL?PL.U.i:[],nc=ci.length-1;const TG=PL&&PL.tanggul||null,lewat=TG?new Float32Array(ci.length).fill(-1):null;if(PL)Palung.sisa(PL.U,nx,dx,dy,fx,fy);if(TG)for(let e=0;e<TG.f.length;e++)(TG.t[e]?fy:fx)[TG.f[e]]=0;
 // garis batas: aliran 2D lewat sisi selnya ditutup; LK = panjang tiap sisi garis keluar di luar palung sungainya
 const LK=GK&&GK.L.map((L,e)=>L*(GK.t[e]?fy:fx)[GK.f[e]]),mati=TG&&(GM||GK)?new Uint8Array(TG.f.length):null;for(const g of[GM,GK])if(g)for(let e=0;e<g.f.length;e++){(g.t[e]?fy:fx)[g.f[e]]=0;if(mati)for(let k=0;k<TG.f.length;k++)if(TG.f[k]===g.f[e]&&TG.t[k]===g.t[e])mati[k]=1}
 S.lepas=()=>kg+(SG?SG.keluar:0);S.palung=SG;S.sungai=PL&&PL.U;S.acuan=AC;S.lewat=lewat;
 // rentang kolom basah tiap baris (hanya di dalam rentang lama); sel laut tidak dihitung kecuali disentuh aliran
 const l0=new Int32Array(ny),h0=new Int32Array(ny);
 function rentang(awal){for(let r=0;r<ny;r++){let a=nx,b=-1;const o=r*nx,p0=l0[r]=awal?0:lo[r],p1=h0[r]=awal?nx-1:hi[r];for(let c=p0;c<=p1;c++)if(h[o+c]>0&&!LT[o+c]){if(a===nx)a=c;b=c}lo[r]=a;hi[r]=b}
  const ikut=i=>{const r=(i/nx)|0,c=i%nx;if(c<lo[r])lo[r]=c;if(c>hi[r])hi[r]=c};for(const i of src)ikut(i);for(let a=0;a<nc;a++)if(h[ci[a]]>0)ikut(ci[a]);if(PS)for(let k=0;k<PS.length;k+=2)if(z[PS[k+1]]<0)ikut(PS[k]);if(GM)for(const j of GM.j)ikut(j);if(GK&&GK.muka!==null)for(const i of GK.i)ikut(i)}
 function lebar(){for(let r=0;r<ny;r++){let a=lo[r],b=hi[r];if(b>=0){a--;b++}if(r>0&&hi[r-1]>=0){if(lo[r-1]<a)a=lo[r-1];if(hi[r-1]>b)b=hi[r-1]}if(r<ny-1&&hi[r+1]>=0){if(lo[r+1]<a)a=lo[r+1];if(hi[r+1]>b)b=hi[r+1]}
   lb[r]=a<0?0:a;hb[r]=b>nx-1?nx-1:b}lo.set(lb);hi.set(hb)}
 // debit lama di luar rentang basah dinolkan
 function bersih(){for(let r=0;r<ny;r++){if(h0[r]<l0[r])continue;const o=r*nx,kosong=hi[r]<lo[r],b=kosong?h0[r]+1:Math.min(lo[r],h0[r]+1),e=kosong?h0[r]+1:Math.max(hi[r]+1,l0[r]);
  for(const A of[qx,qy,ax,ay]){if(b>l0[r])A.fill(0,o+l0[r],o+b);if(e<=h0[r])A.fill(0,o+e,o+h0[r]+1)}}}
 let hmaks=0;
 function catat(){let m=0;for(let r=0;r<ny;r++){const o=r*nx;for(let i=o+lo[r],e=o+hi[r];i<=e;i++){const d=h[i];if(d>m)m=d;if(H0&&H0[i]>0&&d-H0[i]<.1)continue;if(d>hm[i])hm[i]=d;if(d>=0.1){if(tib[i]<0)tib[i]=S.t;
    const c=i-o,u=(qx[i]+(c<nx-1?qx[i+1]:0))*0.5/d,v=(qy[i]+qy[i+nx])*0.5/d,s=u*u+v*v;if(s>vm[i])vm[i]=s;const b=s*d*d;if(b>bm[i])bm[i]=b}}}hmaks=m;
  // sel sungai: kedalaman dari dasar palung, dicatat sejak muka airnya naik 0,1 m dari keadaan awal
  for(let a=0;a<nc;a++){const i=ci[a];if(!tiba[a]){if((AC?SG.kedalaman(a)-AC.palung.kedalaman(a):SG.naik(a))<.1){hm[i]=vm[i]=bm[i]=0;tib[i]=-1;continue}tiba[a]=1;tib[i]=S.t}const d=SG.kedalaman(a),v=SG.laju(a)**2;if(d>hm[i])hm[i]=d;if(v>vm[i])vm[i]=v;if(v*d*d>bm[i])bm[i]=v*d*d}
  if(lewat)for(let a=0;a<nc;a++)if(lewat[a]<0&&h[ci[a]]>TG.batas[a]+.01)lewat[a]=S.t}
 const tiba=new Uint8Array(ci.length);S.tibaPalung=tiba;
 rentang(true);catat();
 // tanggul: tidak ada aliran 2D lewat sisi ini; air hanya lewat di atas puncaknya. Yang dipindah tiap langkah paling banyak seperempat beda muka airnya, supaya tidak berayun
 function tanggul(dt){for(let e=0;e<TG.i.length;e++){if(mati&&mati[e])continue;const i=TG.i[e],j=TG.j[e],p=z[i]+TG.x[e],a=z[i]+h[i],b=z[j]+h[j],A=TG.t[e]?qy:qx,f=TG.f[e];if(a<=p&&b<=p){A[f]=0;continue}
   const k=a>b,u=k?i:j,v=k?j:i,H=Math.abs(a-b),d=Math.min(Tepi.ambang(TG.L[e],(k?a:b)-p,(k?b:a)-p)*dt/AS,h[u],H/4);h[u]-=d;h[v]+=d;A[f]=(u===f?-d:d)*AS/dt/TG.L[e]}}
 // garis masuk: selama sungainya meluap, debit dibagi ke sungai dan bantaran di garis itu menurut daya alirnya pada muka air sungai di garis
 function masuk(V){const i0=ci[0],e=z[i0]+h[i0];if(!(h[i0]>0)){SG.V[0]+=V;return}const y=SG.kedalaman(0),w=PL.U.w[0],n0=typeof PL.n==='object'?PL.n[0]:PL.n||Palung.N0,K0=w*y*Math.pow(w*y/(w+2*Math.min(y,PL.D[0])),2/3)/n0;let s=K0;
  for(let q=0;q<GM.j.length;q++)s+=KM[q]=GM.j[q]===i0?0:GM.L[q]*Garis.manning(e-z[GM.j[q]],p.n[GM.j[q]],1);SG.V[0]+=V*K0/s;for(let q=0;q<GM.j.length;q++)if(KM[q])h[GM.j[q]]+=V*KM[q]/s/AS}
 const KM=GM?new Float64Array(GM.j.length):null;
 // garis keluar di bantaran: aliran normal Manning, atau menurut beda muka air terhadap muka air isian (air juga bisa masuk). Paling banyak setengah isi sel atau seperempat beda muka air tiap langkah
 function keluar(dt){for(let e=0;e<GK.i.length;e++){const i=GK.i[e],n=p.n[i];let d;if(GK.muka===null){if(!(h[i]>0))continue;d=Math.min(Garis.manning(h[i],n,GK.S)*LK[e]*dt/AS,h[i]/2)}
   else{const b=z[i]+h[i]-GK.muka,hf=Math.max(z[i]+h[i],GK.muka)-z[i];if(hf<=HM||b>0&&!(h[i]>0))continue;d=Math.min(Garis.manning(hf,n,Math.abs(b)/dx)*LK[e]*dt/AS,Math.abs(b)/4);d=b>0?Math.min(d,h[i]):-d}h[i]-=d;kg+=d*AS}}
 function isi(dt){if(TG)tanggul(dt);if(GK)keluar(dt);if(SG){const V=p.debit(S.t+dt/2)*dt;S.masuk+=V;if(GM)masuk(V);else SG.V[0]+=V;SG.maju(dt)}else if(src.length){const V=p.debit(S.t+dt/2)*dt;S.masuk+=V;for(const i of src)h[i]+=V/src.length/AS}}
 function maju(tAkhir){while(S.t<tAkhir-1e-9){
  if(S.langkah%4===0){rentang();lebar();bersih()}else lebar();
  if(S.langkah%8===0)catat();
  let dt=al*Math.min(dx,dy)/Math.sqrt(G*Math.max(hmaks*1.05,0.5));if(dt>(SG?15:30))dt=SG?15:30;if(S.t+dt>tAkhir)dt=tAkhir-S.t;S.dt=dt;
  if(W){let n=0;for(let r=0;r<ny;r++)n+=hi[r]>=lo[r]?hi[r]-lo[r]+1:0;const a=x=>x.byteOffset;ekspor.langkah(nx,ny,a(h),a(z),a(n2),a(LF),a(qx),a(qy),a(ax),a(ay),a(RF),a(fx),a(fy),a(lo),a(hi),dt,dx,dy,th,a(kel));kb=kel[0];isi(dt);S.t+=dt;S.langkah++;S.sel+=n;continue}
  const gx=G*dt/dx,gy=G*dt/dy,gd=G*dt,t1=(1-th)*0.5;let sel=0;
  // 1) debit sisi
  for(let r=0;r<ny;r++){const a=lo[r],b=hi[r];if(b<a)continue;const o=r*nx;sel+=b-a+1;
   for(let c=a<1?1:a,e=b;c<=e;c++){const i=o+c,j=i-1,hi_=h[i],hj=h[j];if((hi_<=0&&hj<=0)||(LT[i]&LT[j])){ax[i]=0;continue}
    const ei=z[i]+hi_,ej=z[j]+hj,hf=(ei>ej?ei:ej)-(z[i]>z[j]?z[i]:z[j]);
    if(hf<=HM){ax[i]=0;continue}const q=qx[i],k=(n2[i]+n2[j])*0.5,rs=Math.sqrt(hf),q3=hf*hf*akar3s(rs);
    let w=(th*q+t1*(qx[i-1]+qx[i+1])-gx*hf*(ei-ej))/(1+gd*k*(q<0?-q:q)/q3);
    const m=hf*rs*AG;if(w>m){w=m;S.batasFr++}else if(w<-m){w=-m;S.batasFr++}ax[i]=w>0?(hj>0?w:0):hi_>0?w:0}
   if(r>0)for(let c=a,e=b;c<=e;c++){const i=o+c,j=i-nx,hi_=h[i],hj=h[j];if((hi_<=0&&hj<=0)||(LT[i]&LT[j])){ay[i]=0;continue}
    const ei=z[i]+hi_,ej=z[j]+hj,hf=(ei>ej?ei:ej)-(z[i]>z[j]?z[i]:z[j]);
    if(hf<=HM){ay[i]=0;continue}const q=qy[i],k=(n2[i]+n2[j])*0.5,rs=Math.sqrt(hf),q3=hf*hf*akar3s(rs);
    let w=(th*q+t1*(qy[i-nx]+qy[i+nx])-gy*hf*(ei-ej))/(1+gd*k*(q<0?-q:q)/q3);
    const m=hf*rs*AG;if(w>m){w=m;S.batasFr++}else if(w<-m){w=-m;S.batasFr++}ay[i]=w>0?(hj>0?w:0):hi_>0?w:0}}
  // 2) air yang keluar dari satu sel tidak boleh melebihi isinya (kedalaman tidak pernah negatif, volume tetap)
  const kx=dt/dx,ky=dt/dy;
  for(let r=0;r<ny;r++){const o=r*nx;for(let i=o+lo[r],e=o+hi[r];i<=e;i++){const d=h[i];if(d<=0)continue;const c=i-o,w=ax[i],s=ay[i],E=c<nx-1?ax[i+1]:0,T=ay[i+nx];
    const k=((w<0?-w*fx[i]:0)+(E>0?E*fx[i+1]:0))*kx+((s<0?-s*fy[i]:0)+(T>0?T*fy[i+nx]:0))*ky;if(k>d){const f=d/k*0.999999;if(w<0)ax[i]=w*f;if(E>0)ax[i+1]=E*f;if(s<0)ay[i]=s*f;if(T>0)ay[i+nx]=T*f}}}
  // 3) kekekalan volume
  for(let r=0;r<ny;r++){const o=r*nx;for(let i=o+lo[r],e=o+hi[r];i<=e;i++){const c=i-o;const E=c<nx-1?ax[i+1]:0;let d=h[i]+(ax[i]*fx[i]-E*fx[i+1])*kx+(ay[i]*fy[i]-ay[i+nx]*fy[i+nx])*ky;
    if(LT[i]){kb+=(d+z[i])*AS;d=-z[i]}else if(d<0){S.sisi+=d*AS;d=0}h[i]=d;qx[i]=ax[i];qy[i]=ay[i]}}
  isi(dt);
  S.t+=dt;S.langkah++;S.sel+=sel}catat()}
 S.maju=maju;S.periksaUlang=()=>rentang(true);// air di darat (m³) di luar isi awal sungai; di sel sungai, air di atas tebing sudah termasuk di simpulnya
 S.volume=()=>{let s=0;for(let i=0;i<N;i++)if(!(LT[i]))s+=h[i];if(SG)for(let a=0;a<nc;a++)s-=h[ci[a]];return s*AS+(SG?SG.volume()-SG.awal:0)};
 // muka laut naik d meter: laut di mesin tetap 0, jadi daratlah yang diturunkan; kedalaman air di tiap sel tidak berubah
 S.geser=d=>{for(let i=0;i<N;i++)if(!LT[i])z[i]-=d;if(SG)SG.geser(d)};
 // mulai dari keadaan air hitungan lain di medan yang sama (elevasi, kedalaman, dan debit sisinya), dengan catatan volume dari nol
 S.salin=A=>{z.set(A.z);h.set(A.h);qx.set(A.qx);qy.set(A.qy);if(SG)SG.salin(A.palung);kb=kg=0;if(kel)kel[0]=0;S.masuk=0;hm.fill(0);vm.fill(0);bm.fill(0);tib.fill(-1);tiba.fill(0);rentang(true);catat()};
 return S}
// interpolasi linier hidrograf {t (detik), q}
function debitDari(t,q){let k=0;return x=>{if(x<=t[0])return q[0];if(x>=t[t.length-1])return q[q.length-1];if(t[k]>x)k=0;while(t[k+1]<x)k++;return q[k]+(q[k+1]-q[k])*(x-t[k])/(t[k+1]-t[k])}}
// Simpul sungai yang digambar berair banjir. Di dekat muara muka laut menahan muka air, jadi debit banjir sudah lewat walau airnya belum naik 0,1 m (batas waktu tiba);
// simpul itu ikut digambar begitu tambahan debitnya terasa (> 1 m³/s dan > 2% debit awal), berurutan dari hulu. Hanya gambar: luas, kedalaman maks, dan waktu tiba tidak berubah.
function sampai(S){const P=S.palung,n=S.sungai.i.length,t=S.tampil||(S.tampil=new Uint8Array(n)),A=S.acuan&&S.acuan.palung,b=Math.max(1,.02*P.Q0);let sambung=true;
 for(let a=0;a+1<n;a++){if(S.tibaPalung[a])t[a]=1;else if(sambung&&!t[a]&&P.Q[a]-(A?A.Q[a]:P.Q0)>b)t[a]=1;sambung=sambung&&t[a]===1}return t}
// ---------- bingkai animasi: kedalaman uint8 (skala akar, H = kedalaman penuh) dan kecepatan int8 (skala akar, 20 m/s) tiap 2 sel ----------
function bingkai(S,G,H){const {nx,ny}=G,N=nx*ny,d=new Uint8Array(N),nvx=nx>>1,nvy=ny>>1,v=new Int8Array(nvx*nvy*2),P=S.palung,U=P&&S.sungai,K=new Map(),H0=S.acuan&&S.acuan.h,pasang=i=>H0&&H0[i]>0&&S.h[i]-H0[i]<.1,terlihat=P&&sampai(S);let n=0;
 // sel sungai yang sudah dicapai air: kedalaman dari dasar palung; selama belum meluap hanya selebar sungainya yang dihitung basah
 if(P)for(let a=0;a+1<U.i.length;a++){const i=U.i[a],q=terlihat[a]?P.kedalaman(a):0,A=G.dx*G.dy;K.set(i,a);if(q>=.05)d[i]=Math.max(1,Math.min(255,Math.round(Math.sqrt(q/H)*255)));if(q>=.1&&S.tibaPalung[a])n+=S.h[i]>=.1?1:Math.min(1,U.w[a]*U.L[a]/A)}

 for(let i=0;i<N;i++){const h=S.h[i];if(G.laut[i]||h<0.05||K.has(i)||pasang(i))continue;if(h>=0.1)n++;d[i]=Math.max(1,Math.min(255,Math.round(Math.sqrt(h/H)*255)))}
 const kod=w=>{const a=Math.min(127,Math.round(Math.sqrt(Math.abs(w)/20)*127));return w<0?-a:a};
 for(let r=0;r<nvy;r++)for(let c=0;c<nvx;c++){let u=0,w=0,m=0;for(let a=0;a<2;a++)for(let b=0;b<2;b++){const R=r*2+a,C=c*2+b,i=R*nx+C,h=S.h[i];const s=K.get(i);if(s!==undefined&&terlihat[s]){const q=P.kedalaman(s),j=U.i[s+1]-i,g=P.laju(s)*q*4;if(q>=.1){m+=q*4;if(j===1||j===-1)u+=g*j;else w+=j>0?g:-g}}if(h<0.1||G.laut[i]||pasang(i))continue;const x=(S.qx[i]+(C<nx-1?S.qx[i+1]:0))/2,y=(S.qy[i]+S.qy[i+nx])/2;u+=x;w+=y;m+=h}
  if(m>0){v[(r*nvx+c)*2]=kod(u/m);v[(r*nvx+c)*2+1]=kod(w/m)}}
 return{d,v,luas:n*G.dx*G.dy/1e6}}
function perekam(S,G,s){const H=s.H||36,M=Math.round(s.akhir/s.sel)+1,F=[],luas=[];let j=0;return{H,M,F,luas,nvx:G.nx>>1,nvy:G.ny>>1,langkah(){if(j>=M)return false;S.maju(j*s.sel);const b=bingkai(S,G,H);F.push(b);luas.push(+b.luas.toFixed(2));j++;return j<M}}}
// inti hitungan WebAssembly SIMD (4,5 KB) dalam base64; sumber dan cara membangun: tools/wasm/genangan-inti.c
const INTI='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';
const API={Genangan,debitDari,akar3s,perekam,bingkai,INTI};if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroGenangan=API;
})(typeof self!=='undefined'?self:this);
