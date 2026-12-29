// ===== Peta animasi genangan 2D (kanvas) untuk kartu 2D genangan banjir, tab 10 =====
// Hanya tampilan: data dari genangan-kerja.js. Kedalaman bingkai disimpan sebagai uint8 berskala akar, kecepatan int8 berskala akar.
(function(){'use strict';
const LAPIS={d:'Animasi',hm:'Kedalaman maks',vm:'Kecepatan maks',tb:'Waktu tiba',bh:'Tingkat bahaya',lh:'Lahan tergenang'};
// tangga satu rona: makin gelap = makin dalam, makin cepat, atau makin awal tiba
const DALAM={j:'Kedalaman (m)',b:[.1,.5,1,2,4],w:['#a9d6ff','#66b0fa','#2f80e8','#184fba','#0b1f63'],t:['0,1–0,5','0,5–1','1–2','2–4','> 4']};
// kecepatan: warna berganti tiap 0,5 m/s dari 0 sampai ≥ 7 m/s; dipakai juga peta 3D (hulu-peta3d.js) dan gambar laporan
const LAJU={j:'Kecepatan (m/s)',s:.5,b:Array.from({length:15},(_,i)=>i/2),w:['#30429b','#2e5cb2','#2c75c9','#2a8fe0','#27a2d0','#25b6c0','#22c9b0','#69cb88','#b0ce60','#f7d038','#edae32','#e38b2d','#d86927','#ce4622','#c4241c']};
const KELAS={d:DALAM,hm:DALAM,vm:LAJU,
 tb:{j:'Tiba setelah (jam)',b:[0,1,3,6,12],w:['#6d0f3f','#b52166','#e7609a','#f7a5c6','#fde0ec'],t:['< 1','1–3','3–6','6–12','> 12']},
 bh:{j:'Tingkat bahaya',b:[1,2,3,4,5,6],w:['#fff3b0','#ffd166','#fb9a3c','#e2543a','#a81c4b','#4a0d4f'],t:['H1','H2','H3','H4','H5','H6']},
 // warna kelas lahan sama dengan peta tutupan lahan 10.1
 lh:{j:'Lahan tergenang',b:[],w:HidroMedan.LAHAN.map(k=>HidroPetaLahan.KELAS[k][1]),t:['Permukiman','Pertanian','Lahan terbuka','Hutan dan kebun','Bakau','Semak belukar','Padang rumput','Rawa','Sungai dan danau','Lainnya']}};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),kelas=(k,v)=>{let i=k.b.length-1;while(i>0&&v<k.b[i])i--;return i},T=t=>plTr(t);
const lokal=t=>LOC==='id-ID'?t:t.replace(/(\d),(\d)/g,'$1.$2'),legenda=(k,R)=>{const q=KELAS[k];return q.w.map((w,i)=>[w,lokal(T(q.t[i]))]).filter((_,i)=>k!=='lh'||R.lhAda[i])};
// legenda kecepatan: satu bilah dengan kotak sama lebar, angka tiap 1 m/s tepat di batas kotaknya
const angkaLaju=q=>q.b.map((v,i)=>[v,i/q.b.length]).filter(([v])=>v%1===0).map(([v,x],i,a)=>[(i===a.length-1?'≥ ':'')+v,x]);
// mulus = warna menerus, tiap warna tepat di tengah kelasnya (animasi di peta 2D/3D)
const bilah=(q,mulus)=>{const n=q.w.length,A=angkaLaju(q);return`<span class="hltg lj notr"><u style="background:linear-gradient(90deg,${q.w.map((w,i)=>mulus?`${w} ${((i+.5)/n*100).toFixed(2)}%`:`${w} ${(i/n*100).toFixed(2)}% ${((i+1)/n*100).toFixed(2)}%`).join(',')})"></u><span>${A.map(([t,x],i)=>`<em${i&&i<A.length-1?` style="left:${(x*100).toFixed(2)}%"`:''}>${t}</em>`).join('')}</span></span>`};
// ---------- gambar air pada ketelitian layar ----------
// Nilai antar pusat sel diinterpolasi bilinear untuk tiap piksel layar, jadi tepi genangan tetap tajam dan halus pada zum berapa pun.
// Hanya cara menggambar: angka di tabel, info titik, dan GeoTIFF tetap nilai asli tiap sel. Tepi air = kedalaman 0,1 m.
const CM=(()=>{const o=new Float32Array(256);for(let i=0;i<256;i++)o[i]=(i/255)**2;return o})();
// piksel (x, y) berada di kolom x0 + (x + ½)·s dan baris y0 + (y + ½)·s kisi; p = RGBA w×h
function piksel(R,k,j,x0,y0,s,w,h,p){p.fill(0);if(k==='lh'&&!R.L)return;const nx=R.nx,ny=R.ny,q=KELAS[k],C=q.w.map(rgb),al=k==='d'?[200,212,222,232,240]:Array(q.w.length).fill(230),B=q.b,n=C.length;
 const ca=Math.max(0,Math.floor(x0-.5)),cb=Math.min(nx-1,Math.ceil(x0+w*s+.5)),ra=Math.max(0,Math.floor(y0-.5)),rb=Math.min(ny-1,Math.ceil(y0+h*s+.5)),W=cb-ca+1,H=rb-ra+1;if(W<2||H<2)return;
 // kedalaman di jendela yang terlihat (m); animasi: campuran dua bingkai berurutan
 const M=R.hampar,D=new Float32Array(W*H),lt=k==='d'&&adaSebaran(R,j,true)?new Float32Array(W*H).fill(-1):null;if(k==='d'){const a=Math.min(R.F.length-1,Math.floor(j)),P=R.F[a].d,Q=R.F[Math.min(R.F.length-1,a+1)].d,t=j-a;for(let r=0;r<H;r++)for(let c=0;c<W;c++){const i=(ra+r)*nx+ca+c;if(M&&!M[i])continue;D[r*W+c]=(CM[P[i]]*(1-t)+CM[Q[i]]*t)*R.H}}
 else for(let r=0;r<H;r++)for(let c=0;c<W;c++){const i=(ra+r)*nx+ca+c;if(!M||M[i])D[r*W+c]=R.hm[i]/100}
 // sebaran di laut (ilustrasi): digambar satu warna dengan kepekatan F.l; −1 = bukan laut
 if(lt){const a=Math.min(R.F.length-1,Math.floor(j)),P=R.F[a].l,Q=R.F[Math.min(R.F.length-1,a+1)].l,t=j-a;R.laut.forEach((i,k)=>{const r=(i/nx|0)-ra,c=i%nx-ca;if(r<0||c<0||r>=H||c>=W)return;const v=(P?P[k]:0)*(1-t)+(Q?Q[k]:0)*t;lt[r*W+c]=v;if(v>0)D[r*W+c]=1})}
 const halus=k==='lh'&&s*3*R.k<=3,q3=3*R.k,V=k==='d'||k==='hm'||k==='lh'?null:R[k],sk=k==='tb'?1/60:k==='vm'?.01:1,L=new Int32Array(w),U=new Float32Array(w);for(let x=0;x<w;x++){const g=Math.max(0,Math.min(W-1.001,x0+(x+.5)*s-.5-ca));L[x]=x0+(x+.5)*s<0||x0+(x+.5)*s>nx?-1:g|0;U[x]=g-(g|0)}
 for(let y=0;y<h;y++){const Y=y0+(y+.5)*s;if(Y<0||Y>ny)continue;const g=Math.max(0,Math.min(H-1.001,Y-.5-ra)),r=g|0,v=g-r,o=r*W;
  for(let x=0;x<w;x++){const c=L[x];if(c<0)continue;const i=o+c,a=D[i],b=D[i+1],e=D[i+W],m=D[i+W+1];if(a+b+e+m<.1)continue;const u=U[x],A=(1-u)*(1-v),E=u*(1-v),F=(1-u)*v,G=u*v,d=a*A+b*E+e*F+m*G;if(d<.1)continue;let z=d;
   // lapisan lain: rata-rata berbobot sel yang basah saja; tingkat bahaya memakai sel basah terdekat karena berupa kelas
   if(V){const I=(ra+r)*nx+ca+c;let t=0,l=0,mx=-1;for(let f=0;f<4;f++){const jj=f===0?I:f===1?I+1:f===2?I+nx:I+nx+1,wt=f===0?A:f===1?E:f===2?F:G;if(R.hm[jj]<10)continue;if(k==='bh'){if(wt>mx){mx=wt;t=V[jj]}l=1}else{t+=wt*(V[jj]-(k==='tb'?1:0));l+=wt}}if(!(l>0))continue;z=t/l*sk}
   let K;if(k==='lh'){// kelas lahan 10 m bila cukup diperbesar; pada peta kecil kelas terluas di selnya, supaya tidak berbintik
    const X=x0+(x+.5)*s;K=halus?HidroMedan.KE[R.L[Math.min(ny*q3-1,Math.floor(Y*q3))*nx*q3+Math.min(nx*q3-1,Math.floor(X*q3))]]:R.dom[Math.min(ny-1,Y|0)*nx+Math.min(nx-1,X|0)];if(K<0)continue}
   else{K=n-1;while(K>0&&z<B[K])K--}const f=(y*w+x)*4;let Q=C[K],q=al[K];if(lt){const S=[lt[i],lt[i+1],lt[i+W],lt[i+W+1]],B=[A,E,F,G];let a=0,b=0;for(let u=0;u<4;u++)if(S[u]>=0){a+=B[u];b+=B[u]*S[u]}if(a>.5){Q=LAUT;q=Math.round(b/a*.9)}}p[f]=Q[0];p[f+1]=Q[1];p[f+2]=Q[2];p[f+3]=q}}}
// ---------- sebaran air banjir di laut (genangan-muara.js) ----------
// R.laut = sel laut, R.namaLaut = sel tempat namanya ditulis; keduanya hanya ada bila hasilnya punya sebaran (hasil tersimpan dari versi lama tidak)
const LAUT=[63,169,222],adaSebaran=(R,j,mulai)=>{if(!R.laut)return false;const a=R.F[Math.min(R.F.length-1,Math.floor(j))].l,b=R.F[Math.min(R.F.length-1,Math.floor(j)+1)].l;return mulai?!!(a||b):!!(a&&a[R.namaKe]>0)};
function siapLaut(R){const F=R.F&&R.F.filter(f=>f.l),l=F&&F.length?F[F.length-1].l:null;if(!l||!R.G.air)return;const L=[];for(let i=0;i<R.G.air.length;i++)if(R.G.air[i])L.push(i);if(L.length!==l.length)return;R.laut=Int32Array.from(L);
 let x=0,y=0,w=0;L.forEach((i,k)=>{x+=(i%R.nx)*l[k];y+=(i/R.nx|0)*l[k];w+=l[k]});x/=w;y/=w;let m=Infinity;L.forEach((i,k)=>{const d=(i%R.nx-x)**2+((i/R.nx|0)-y)**2;if(l[k]&&d<m){m=d;R.namaKe=k;R.namaLaut=i}})}
// ---------- alur sungai sebagai garis halus (kartu hulu bendungan, G.alur dari hulu-medan.js) ----------
// Di DAS hulu sungai hanya selebar satu sel, sehingga gambar per sel tampak seperti tangga. Warna garis = nilai sel yang sama; lebarnya menurut
// besar sungai (akar luas tampungan), bukan lebar sungai sebenarnya. Nilainya dirata-ratakan dengan sel hulu dan hilirnya supaya garis tidak terputus-putus. Hanya hamparan air ≥ 3×3 sel yang tetap digambar per sel (R.hampar).
const TINGKAT=8,lebarAlur=(b,sel)=>Math.max(1.1+4.4*b,sel*(.3+.6*b));
function hampar(R){const{nx,ny}=R,M=new Uint8Array(nx*ny),L=[-1,0,1].flatMap(y=>[-1,0,1].map(x=>y*nx+x));for(let r=1;r<ny-1;r++)for(let c=1;c<nx-1;c++){const i=r*nx+c;if(L.every(q=>R.hm[i+q]>=10))for(const q of L)M[i+q]=1}return M}
// ruas curam bisa berair < 8 cm padahal airnya masih mengalir dari hulu; garisnya diteruskan sampai titik keluar supaya sungai tidak terputus dan surutnya terlihat dari hulu dulu (h = urutan sel hilir, selalu lebih besar dari sel itu)
function sambung(h,Z){for(let s=0;s<Z.length;s++)if(Z[s]&&h[s]>=0)Z[h[s]]=1}
function alur(g,R,k,j,X,Y,m){const A=R.G.alur;if(!A||(k==='lh'&&!R.L))return;const n=A.i.length,q=KELAS[k],B=q.b,J=Math.min(R.F.length-1,Math.floor(j)),P=R.F[J].d,Q=R.F[Math.min(R.F.length-1,J+1)].d,t=j-J,G=new Map(),T=Array(TINGKAT).fill(null);
 const halus=v=>{for(let p=0;p<5;p++){const a=new Float32Array(n),w=new Float32Array(n);for(let s=0;s<n;s++){const o=A.h[s];if(o<0)continue;if(A.a[o]===s){a[s]+=v[o];w[s]++;a[o]+=v[s];w[o]++}}for(let s=0;s<n;s++)if(w[s])v[s]=v[s]/2+a[s]/w[s]/2}return v};
 const D=halus(Float32Array.from(A.i,i=>k==='d'?(CM[P[i]]*(1-t)+CM[Q[i]]*t)*R.H:R.hm[i]/100)),V=k==='vm'?halus(Float32Array.from(A.i,i=>R.vm[i]/100)):k==='tb'?halus(Float32Array.from(A.i,i=>Math.max(0,R.tb[i]-1)/60)):null;
 // U = panjang bagian basah di hulu tiap sel; cabang yang bertemu sungai lebih besar digambar bila panjangnya ≥ 6 sel
 const U=new Int32Array(n),Z=new Uint8Array(n);for(let s=0;s<n;s++)if(D[s]>=.08){U[s]++;const o=A.h[s];if(o>=0&&D[o]>=.08)U[o]=Math.max(U[o],U[s])}for(let s=n-1;s>=0;s--){const o=A.h[s];if(U[s])Z[s]=o>=0&&U[o]&&A.a[o]===s?Z[o]:U[s]>=6?(o>=0&&U[o]?Z[o]:1):0}sambung(A.h,Z);A.tampak=Z;
 // e = lebar × 100 + kelas warna (−1 = tidak digambar); sel berurutan yang sama digabung menjadi satu garis supaya ringan di HP
 const E=new Int16Array(n).fill(-1);for(let s=0;s<n;s++){if(A.h[s]<0||!Z[s])continue;const d=D[s];let K;if(k==='lh'){K=R.dom[A.i[s]];if(K<0)continue}else{const z=k==='d'||k==='hm'?d:V?V[s]:Math.max(1,R.bh[A.i[s]]);K=B.length-1;while(K>0&&z<B[K])K--}E[s]=Math.min(TINGKAT-1,A.b[s]*TINGKAT|0)*100+K}
 const ruas=(kunci,taruh)=>{for(let s=0;s<n;s++){const e=kunci(s),u=A.a[s];if(e<0||(u>=0&&kunci(u)===e))continue;const p=taruh(e);let q=s;p.moveTo(X(A.x[q]),Y(A.y[q]));do{const o=A.h[q];p.lineTo(X(A.x[o]),Y(A.y[o]));if(A.a[o]!==q)break;q=o}while(kunci(q)===e)}};
 ruas(s=>E[s],e=>{let p=G.get(e);if(!p)G.set(e,p=new Path2D());return p});ruas(s=>E[s]<0?-1:E[s]/100|0,w=>T[w]=T[w]||new Path2D());
 g.lineCap=g.lineJoin='round';const L=w=>lebarAlur((w+.5)/TINGKAT,R.dx*m);g.strokeStyle='#e6f4ffb3';T.forEach((p,w)=>{if(p){g.lineWidth=L(w)+Math.min(2.4,.5+.35*L(w));g.stroke(p)}});for(const[e,p]of[...G].sort((a,b)=>a[0]-b[0])){g.strokeStyle=q.w[e%100];g.lineWidth=L(e/100|0);g.stroke(p)}}
// batas DAS: di luar DAS digelapkan, garis luar jelas, batas antar sub-DAS tipis supaya tidak bersaing dengan air
function batasDas(g,R,X,Y,W,H,s=1){const jejak=(p,q)=>{q.forEach((v,i)=>p[i?'lineTo':'moveTo'](X(v[0]),Y(v[1])));p.closePath();return p},luar=jejak(new Path2D(),R.tepi),L=new Path2D();L.rect(0,0,W,H);L.addPath(luar);g.fillStyle='#07120d73';g.fill(L,'evenodd');
 g.save();g.clip(luar);g.strokeStyle='#ffffff52';g.lineWidth=s;const p=new Path2D();for(const q of R.garis)jejak(p,q);g.stroke(p);g.restore();g.lineJoin='round';g.strokeStyle='#fff';g.lineWidth=1.8*s;g.stroke(luar)}
// garis luar DAS dari sel-selnya (celah antar poligon sub-DAS sudah tertutup), dihaluskan
function tepiDas(m,nx,ny){const di=(c,r)=>c>=0&&r>=0&&c<nx&&r<ny&&m[r*nx+c],N=new Map(),k=(c,r)=>r*(nx+1)+c,tambah=(a,b)=>N.has(a)?N.get(a).push(b):N.set(a,[b]);
 for(let r=0;r<ny;r++)for(let c=0;c<nx;c++)if(di(c,r)){if(!di(c,r-1))tambah(k(c,r),k(c+1,r));if(!di(c+1,r))tambah(k(c+1,r),k(c+1,r+1));if(!di(c,r+1))tambah(k(c+1,r+1),k(c,r+1));if(!di(c-1,r))tambah(k(c,r+1),k(c,r))}
 let B=[];for(const a of N.keys()){const q=[];let i=a;while(N.has(i)&&N.get(i).length){q.push(i);i=N.get(i).pop()}if(q.length>B.length)B=q}
 let P=B.map(i=>[i%(nx+1),Math.floor(i/(nx+1))]);for(let t=0;t<4;t++)P=P.map((v,i)=>{const a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length];return[v[0]/2+(a[0]+b[0])/4,v[1]/2+(a[1]+b[1])/4]});return P.filter((_,i)=>i%2===0)}
const kanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function tulis(g,t,x,y,kanan,s=14){g.font=`600 ${s}px system-ui,sans-serif`;g.textAlign=kanan?'right':'left';g.lineJoin='round';g.lineWidth=s/3.5;g.strokeStyle='#06120dcc';g.strokeText(t,x,y);g.fillStyle='#fff';g.fillText(t,x,y)}
const noktah=(g,x,y,w,r=5)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=w;g.fill();g.lineWidth=2;g.strokeStyle='#06120d';g.stroke()};
// bendungan atau titik keluar (R.tanda), titik km, dan skala batang; X, Y = fungsi letak sel → piksel, m = piksel per meter
// garis batas masuk dan keluar (R.gb = [{n: nama, w: warna, g: [[kolom, baris], [kolom, baris]]}]); titik(x, y) = letak di layar
function garisBatas(g,R,titik){for(const q of R.gb||[]){const[a,b]=q.g;for(const[w,l]of[['#06120dcc',7],[q.w,4]]){g.strokeStyle=w;g.lineWidth=l;g.lineCap='round';g.beginPath();for(let k=0;k<=24;k++){const p=titik(a[0]+(b[0]-a[0])*k/24,a[1]+(b[1]-a[1])*k/24);k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.stroke()}}}
function tanda(g,R,X,Y,m,W,s=14,j=-1){garisBatas(g,R,(x,y)=>[X(x),Y(y)]);if(j>=0&&adaSebaran(R,j)){const t=T('Ilustrasi sebaran di laut'),i=R.namaLaut;g.font=`600 ${s*.92}px system-ui,sans-serif`;const l=g.measureText(t).width;tulis(g,t,Math.max(6,Math.min(W-l-6,X(i%R.nx+.5)-l/2)),Y((i/R.nx|0)+.5),false,s*.92)}const nama=(t,x,y,w,r)=>{noktah(g,x,y,w,r);const ki=x>W-s*(t.length*.62+1.5);tulis(g,t,ki?x-r-4:x+r+4,y+5,ki,s)};for(const p of R.titik)nama(p.km+' km',X(p.i%R.nx+.5),Y((p.i/R.nx|0)+.5),'#fff',5);
 for(const q of R.gb||[])if(q.n!==R.tanda)nama(T(q.n),X(q.g[1][0]),Y(q.g[1][1]),q.w,5);
 nama(T(R.tanda||'Bendungan'),X(R.awal%R.nx+.5),Y((R.awal/R.nx|0)+.5),'#ffd21f',6);
 const km=[.5,1,2,5,10,20].filter(v=>v*1000*m<=W*.35).pop()||.2,b=km*1000*m;g.fillStyle='#fff';g.strokeStyle='#06120d';g.lineWidth=1;g.fillRect(W-14-b,14,b,5);g.strokeRect(W-14-b,14,b,5);tulis(g,f(km,km%1?1:0)+' km',W-14,36,true,s)}
// bagian peta yang ditampilkan pertama kali: R.kotak bila ada, selain itu kotak sel yang pernah tergenang dengan pinggiran 8%; laut = ikut memuat sebaran di laut (hanya untuk peta animasi)
function bingkai(R,laut){if(R.kotak)return R.kotak;let a=R.nx,b=0,c=R.ny,d=0;const muat=i=>{const x=i%R.nx,y=(i/R.nx)|0;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)};for(const i of R.basah)if(R.hm[i]>=10)muat(i);if(laut&&R.laut){const l=R.F[R.F.length-1].l;if(l)R.laut.forEach((i,k)=>{if(l[k])muat(i)})}if(b<a){a=0;b=R.nx;c=0;d=R.ny}const p=Math.max(b-a,d-c)*.08+3;return[Math.max(0,a-p),Math.max(0,c-p),Math.min(R.nx,b+p),Math.min(R.ny,d+p)]}
function siap(R){siapLaut(R);if(R.G.alur){R.hampar=hampar(R);R.adaHampar=R.hampar.includes(1)}if(R.garis)R.tepi=tepiDas(R.G.das,R.nx,R.ny);const L=[];for(let i=0;i<R.hm.length;i++)if(R.hm[i])L.push(i);R.basah=Int32Array.from(L);const n=HidroMedan.LAHAN.length;R.lhAda=new Float64Array(n);if(R.L){R.dom=new Int8Array(R.hm.length).fill(-1);for(let i=0;i<R.hm.length;i++){let m=0;for(let q=0;q<n;q++){const v=R.G.lh[i*n+q];if(v>m){m=v;R.dom[i]=q}if(R.hm[i]>=10)R.lhAda[q]+=v}}}return R}
// keterangan titik yang diketuk; p = [kolom, baris], j = bingkai
function infoTitik(R,p,j){const i=Math.floor(p[1])*R.nx+Math.floor(p[0]);if(R.laut&&R.G.air[i])return'<span>Laut. Sebaran airnya hanya ilustrasi, bukan perhitungan.</span>';const d=(R.F[Math.floor(j)].d[i]/255)**2*R.H,b=R.bh[i];
  return R.hm[i]>=10?`<span>Sekarang ${f(d<.1?0:d,1)} m</span> · <span>terdalam ${f(R.hm[i]/100,1)} m</span> · <span>tiba ${f((R.tb[i]-1)/60,1)} jam</span> · <span>laju maks ${f(R.vm[i]/100,1)} m/s</span> · <span>bahaya H${b}</span>${R.L&&R.dom[i]>=0?` · <span>${KELAS.lh.t[R.dom[i]]}</span>`:''}`:'<span>Titik ini tidak tergenang.</span>';}
// ---------- peta di dalam kartu ----------
function buat(el,saatUbah,aria='Peta genangan 2D di hilir bendungan'){el.innerHTML=`<div class="gnpeta" role="img" aria-label="${aria}"><canvas></canvas><canvas></canvas><div class="gninf" hidden></div><div class="gnzum"><button type="button" aria-label="Perbesar peta">+</button><button type="button" aria-label="Perkecil peta">−</button></div></div>
 <div class="gnput"><button type="button" class="btn pri" data-gn="putar">Putar</button><input type="range" min="0" max="1" step="0.1" value="0" aria-label="Geser waktu"></div>
 <div class="gnleg"></div><div class="gnlap">${Object.entries(LAPIS).map(([k,t])=>`<button type="button" class="btn sg" data-gnlap="${k}" aria-pressed="false">${t}</button>`).join('')}</div>`;
 const Q=s=>el.querySelector(s),pt=Q('.gnpeta'),[c1,c2]=pt.querySelectorAll('canvas'),g1=c1.getContext('2d'),g2=c2.getContext('2d'),geser=Q('input'),main=Q('[data-gn=putar]');
 let R=null,dasar=null,rinciGbr=null,tr=0,saatRinci=null,k='d',j=0,jalan=false,W=0,H=0,dpr=1,m=0,m0=0,ox=0,oy=0,pilih=null,off=null,im=null,P=[],t0=0,tg=0,daf=null,rt=0,ringan=false,bawah=null,atas=null,kunciDiam=null,aliran=null;
 const X=c=>ox+c*R.dx*m,Y=r=>oy+r*R.dy*m,LW=()=>R.nx*R.dx*m,LH=()=>R.ny*R.dy*m;
 const batasi=()=>{const w=LW(),h=LH();ox=w<=W?(W-w)/2:Math.min(0,Math.max(W-w,ox));oy=h<=H?(H-h)/2:Math.min(0,Math.max(H-h,oy))};
 function ukur(pas){const b=pt.getBoundingClientRect();if(!b.width||!R)return;const w0=W;dpr=ringan?1:Math.min(2,devicePixelRatio||1);W=b.width;H=b.height;for(const c of[c1,c2]){c.width=W*dpr;c.height=H*dpr}m0=Math.min(W/(R.nx*R.dx),H/(R.ny*R.dy));
  if(pas||!w0){const[a,c,b,d]=bingkai(R,true);m=Math.max(m0,Math.min(W/((b-a)*R.dx),H/((d-c)*R.dy)));ox=W/2-(a+b)/2*R.dx*m;oy=H/2-(c+d)/2*R.dy*m}m=Math.max(m0,m);batasi();gambar();pertajam()}
 // citra (di bawah air) dan tanda (di atas air) hanya digambar ulang bila letak peta, ukuran, atau citranya berubah, bukan di tiap bingkai
 function diam(){const n=[R,dasar,rinciGbr,m,ox,oy,W,H,dpr,LOC,k==='d'&&adaSebaran(R,j)];if(kunciDiam&&n.every((v,i)=>v===kunciDiam[i]))return;kunciDiam=n;if(!bawah||bawah.width!==c1.width||bawah.height!==c1.height){bawah=kanvas(c1.width,c1.height);atas=kanvas(c1.width,c1.height)}
  const a=bawah.getContext('2d'),b=atas.getContext('2d');a.setTransform(dpr,0,0,dpr,0,0);a.fillStyle='#24343a';a.fillRect(0,0,W,H);if(dasar)a.drawImage(dasar,ox,oy,LW(),LH());if(rinciGbr){const k=rinciGbr.k;a.drawImage(rinciGbr.i,X(k[0]),Y(k[1]),(k[2]-k[0])*R.dx*m,(k[3]-k[1])*R.dy*m)}if(R.garis)batasDas(a,R,X,Y,W,H)
  b.setTransform(dpr,0,0,dpr,0,0);b.clearRect(0,0,W,H);tanda(b,R,X,Y,m,W,14,n[10]?j:-1)}
 // garis sungai: selama diputar cukup digambar ulang 4 kali per detik (1% dari lama animasi) supaya ringan di HP; saat diam selalu digambar ulang
 function sungai(){const n=[R,k,m,ox,oy,W,H,dpr],t=performance.now();if(jalan&&aliran&&t-aliran.t<250&&n.every((v,i)=>v===aliran.n[i]))return aliran.c;const c=aliran&&aliran.c.width===c1.width&&aliran.c.height===c1.height?aliran.c:kanvas(c1.width,c1.height),g=c.getContext('2d');
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);alur(g,R,k,j,X,Y,m);aliran={c,n,t};return c}
 function gambar(){if(!R||!W)return;// saat diputar cukup satu titik per piksel CSS; saat diam memakai ketelitian penuh layar
  const q=jalan?1:dpr,w=Math.round(W*q),h=Math.round(H*q);if(!off||off.width!==w||off.height!==h){off=kanvas(w,h);im=off.getContext('2d').createImageData(w,h)}const ras=!R.hampar||R.adaHampar;if(ras){piksel(R,k,j,-ox/(m*R.dx),-oy/(m*R.dy),1/(m*R.dx*q),w,h,im.data);off.getContext('2d').putImageData(im,0,0)}
  diam();g1.setTransform(1,0,0,1,0,0);g1.drawImage(bawah,0,0);g1.setTransform(dpr,0,0,dpr,0,0);if(ras)g1.drawImage(off,0,0,W,H);g1.setTransform(1,0,0,1,0,0);if(R.G.alur)g1.drawImage(sungai(),0,0);g1.drawImage(atas,0,0);g1.setTransform(dpr,0,0,dpr,0,0);
  if(pilih){noktah(g1,X(pilih[0]),Y(pilih[1]),'#ff4fa3');info()}
  const s=j*R.selang,J=Math.floor(s/3600+1e-6),jt=`${J} jam ${Math.round(s/60)-J*60} menit`,t=T(k==='d'?jt:LAPIS[k]);geser.value=j;if(saatUbah)saatUbah(s/3600);if(!jalan)geser.setAttribute('aria-valuetext',T(jt));
  // jam ditulis di kanvas: teks HTML yang berganti 12 kali per detik memicu pemeriksaan ulang seluruh halaman
  g1.font='700 15px system-ui,sans-serif';g1.textAlign='left';g1.fillStyle='#07120dd9';g1.beginPath();g1[g1.roundRect?'roundRect':'rect'](10,10,g1.measureText(t).width+24,32,8);g1.fill();g1.fillStyle='#fff';g1.fillText(t,22,31)}
 // citra yang lebih tajam untuk bagian yang terlihat, diminta seperempat detik sesudah peta berhenti digeser atau diperbesar
 function pertajam(){clearTimeout(tr);if(!R||!dasar||!saatRinci||LW()*dpr<dasar.width*1.4)return;tr=setTimeout(async()=>{const r=R,b=[Math.max(0,-ox/(m*R.dx)),Math.max(0,-oy/(m*R.dy)),Math.min(R.nx,(W-ox)/(m*R.dx)),Math.min(R.ny,(H-oy)/(m*R.dy))],[w,s,e,n]=R.bb,i=await saatRinci([w+b[0]/R.nx*(e-w),n-b[3]/R.ny*(n-s),w+b[2]/R.nx*(e-w),n-b[1]/R.ny*(n-s)],Math.round((b[2]-b[0])*R.dx*m*dpr),Math.round((b[3]-b[1])*R.dy*m*dpr)).catch(()=>null);if(i&&R===r){rinciGbr={i,k:b};gambar()}},250)}
 function info(){const e=Q('.gninf'),h=infoTitik(R,pilih,j);e.hidden=false;if(e.__h!==h){e.__h=h;e.innerHTML=h}}
 // partikel arus mengikuti kecepatan hasil hitungan, dipercepat supaya terlihat
 function arus(dt){if(R.G.alur)return arusAlur(dt);const nv=R.nx>>1,mv=R.ny>>1,a=Math.min(R.F.length-1,Math.round(j)),V=R.F[a].v;if(!daf||daf.a!==a){daf=[];daf.a=a;for(let i=0;i<nv*mv;i++)if(Math.abs(V[2*i])+Math.abs(V[2*i+1])>10)daf.push(i)}
  g2.setTransform(dpr,0,0,dpr,0,0);g2.globalCompositeOperation='destination-out';g2.fillStyle=`rgba(0,0,0,${Math.min(1,dt*3.2)})`;g2.fillRect(0,0,W,H);g2.globalCompositeOperation='source-over';if(!daf.length)return;
  P.length=Math.min(W<600?450:900,daf.length*2);g2.strokeStyle='#ffffffd9';g2.lineWidth=1.3;g2.beginPath();const q=w=>Math.sign(w)*(w/127)**2*20;
  for(let n=0;n<P.length;n++){const p=P[n]||(P[n]={u:0});if(!(p.u>0)){const i=daf[Math.random()*daf.length|0];p.x=(i%nv+Math.random())*2;p.y=((i/nv|0)+Math.random())*2;p.u=.5+Math.random()*1.5;continue}
   const i=(p.y>>1)*nv+(p.x>>1),a=q(V[2*i]||0),b=q(V[2*i+1]||0),l=Math.hypot(a,b);p.u-=dt;if(l<.03){p.u=0;continue}
   const s=dt*26*Math.sqrt(l)/l/(m*R.dx),x=p.x+a*s,y=p.y+b*s;g2.moveTo(X(p.x),Y(p.y));g2.lineTo(X(x),Y(y));p.x=x;p.y=y;if(x<=0||y<=0||x>=R.nx-1||y>=R.ny-1)p.u=0}g2.stroke()}
 // di DAS hulu: titik cahaya bergerak menyusuri garis alur ke hilir; lajunya menurut kecepatan air di sel itu
 function arusAlur(dt){const A=R.G.alur,F=R.F[Math.min(R.F.length-1,Math.round(j))],nv=R.nx>>1;if(!daf||daf.a!==F){daf=[];daf.a=F;const b=(.1/R.H)**.5*255;for(let s=0;s<A.i.length;s++)if(A.h[s]>=0&&F.d[A.i[s]]>=b&&A.tampak[s])for(let q=0;q<1+A.b[s]*4;q++)daf.push(s)}
  g2.setTransform(dpr,0,0,dpr,0,0);g2.globalCompositeOperation='destination-out';g2.fillStyle=`rgba(0,0,0,${Math.min(1,dt*5)})`;g2.fillRect(0,0,W,H);g2.globalCompositeOperation='source-over';if(!daf.length){P=[];return}
  P.length=Math.min(W<600?260:520,daf.length);g2.strokeStyle='#ffffffe6';g2.lineCap='round';g2.lineWidth=1.5;g2.beginPath();const q=w=>(w/127)**2*20;
  for(let n=0;n<P.length;n++){const p=P[n]||(P[n]={u:0});if(!(p.u>0)||A.h[p.s]<0||!A.tampak[p.s]){p.s=daf[Math.random()*daf.length|0];p.f=Math.random();p.u=.8+Math.random()*2;continue}
   p.u-=dt;const i=A.i[p.s],c=(((i/R.nx|0)>>1)*nv+((i%R.nx)>>1))*2,l=Math.max(.3,Math.hypot(q(F.v[c]||0),q(F.v[c+1]||0)));let s=dt*20*Math.sqrt(l)/(m*R.dx),x=A.x[p.s]+(A.x[A.h[p.s]]-A.x[p.s])*p.f,y=A.y[p.s]+(A.y[A.h[p.s]]-A.y[p.s])*p.f;g2.moveTo(X(x),Y(y));
   while(s>0){const o=A.h[p.s];if(o<0){p.u=0;break}const L=Math.hypot(A.x[o]-A.x[p.s],A.y[o]-A.y[p.s])||1e-3,r=(1-p.f)*L;if(s<r){p.f+=s/L;s=0}else{s-=r;p.s=o;p.f=0}const e=A.h[p.s]<0?p.s:A.h[p.s];x=A.x[p.s]+(A.x[e]-A.x[p.s])*p.f;y=A.y[p.s]+(A.y[e]-A.y[p.s])*p.f;g2.lineTo(X(x),Y(y))}}g2.stroke()}
 const bersih=()=>{g2.setTransform(1,0,0,1,0,0);g2.clearRect(0,0,c2.width,c2.height);P=[]};
 function putar(t){if(!jalan)return;if(!el.isConnected||!pt.offsetWidth)return setel(false);const dt=Math.max(0,Math.min(.1,(t-t0)/1000)),n=R.F.length-1;t0=t;
  rt=rt*.9+dt*.1;if(rt>.05&&dpr>1){ringan=true;ukur()}// HP lambat: kanvas 1 titik per piksel selama diputar, penuh lagi saat dijeda
  j=Math.min(n,j+dt*n/22);if(t-tg>80){tg=t;gambar()}arus(dt);if(j>=n){gambar();return setel(false)}requestAnimationFrame(putar)}
 function setel(v){if(v===jalan||!R)return;jalan=v;rt=0;if(!v){if(ringan){ringan=false;ukur()}else gambar()}main.textContent=v?'Jeda':'Putar';if(v){if(k!=='d')lapis('d');if(j>=R.F.length-1)j=0;t0=performance.now();requestAnimationFrame(putar)}}
 function lapis(q){k=q;if(R)bersih();if(q!=='d')setel(false);el.querySelectorAll('[data-gnlap]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.gnlap===q));Q('.gnleg').innerHTML=`<b>${KELAS[q].j}</b>`+(KELAS[q].s?bilah(KELAS[q]):legenda(q,R).map(([w,t])=>`<span class="notr"><i style="background:${w}"></i>${t}</span>`).join(''));gambar()}
 const zum=(q,x=W/2,y=H/2)=>{const a=m;m=Math.min(m0*24,Math.max(m0,m*q));const s=m/a;ox=x-(x-ox)*s;oy=y-(y-oy)*s;batasi();bersih();gambar();pertajam()},[zp,zm]=el.querySelectorAll('.gnzum button');zp.onclick=()=>zum(1.6);zm.onclick=()=>zum(1/1.6);
 main.onclick=()=>setel(!jalan);geser.oninput=()=>{const v=+geser.value;setel(false);if(k!=='d')lapis('d');j=v;bersih();gambar()};Q('.gnlap').onclick=e=>{const q=e.target.dataset.gnlap;if(q)lapis(q)};
 // satu jari menggulir halaman ke atas-bawah dan menggeser peta ke samping; dua jari atau tombol + memperbesar; ketuk = info titik
 const jr=new Map();let gs=0,jl=0;pt.onpointerdown=e=>{if(!R||e.target.closest('.gnzum'))return;jr.set(e.pointerId,[e.clientX,e.clientY]);gs=0;pt.setPointerCapture(e.pointerId)};
 pt.onpointermove=e=>{const a=jr.get(e.pointerId);if(!a)return;const x=e.clientX-a[0],y=e.clientY-a[1];jr.set(e.pointerId,[e.clientX,e.clientY]);gs+=Math.abs(x)+Math.abs(y);
  if(jr.size===2){const[p,q]=[...jr.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]),b=pt.getBoundingClientRect();if(jl)zum(d/jl,(p[0]+q[0])/2-b.left,(p[1]+q[1])/2-b.top);jl=d}else if(gs>6){ox+=x;oy+=y;batasi();bersih();gambar();pertajam()}};
 const lepas=e=>{if(jr.delete(e.pointerId)&&gs<=6&&e.type==='pointerup'){const b=pt.getBoundingClientRect(),c=(e.clientX-b.left-ox)/(R.dx*m),r=(e.clientY-b.top-oy)/(R.dy*m);if(c>=0&&r>=0&&c<R.nx&&r<R.ny){pilih=[c,r];gambar()}}jl=0};pt.onpointerup=lepas;pt.onpointercancel=lepas;
 pt.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();const b=pt.getBoundingClientRect();zum(e.deltaY<0?1.2:1/1.2,e.clientX-b.left,e.clientY-b.top)},{passive:false});
 new ResizeObserver(()=>ukur()).observe(pt);
 return{pas:()=>ukur(true),pasang(r,main_){R=r;rinciGbr=null;j=0;pilih=null;daf=null;P=[];Q('.gninf').hidden=true;Q('[data-gnlap=lh]').hidden=!R.L;geser.max=R.F.length-1;ukur(true);lapis('d');if(main_)setel(true)},dasar(i,minta){dasar=i;saatRinci=minta;gambar();pertajam()},henti:()=>setel(false),lapis:()=>k,saat:()=>j,ke(v){setel(false);if(k!=='d')lapis('d');j=Math.max(0,Math.min(R.F.length-1,v));bersih();gambar()}}}
// ---------- gambar untuk unduhan dan laporan: peta, tanda, legenda, sumber ----------
function lembar(R,k,j,dasar,judul,sumber,lebar=1600){const[a,c,b,d]=bingkai(R,k==='d'),m=lebar/((b-a)*R.dx),h=Math.round((d-c)*R.dy*m),s=Math.round(lebar/62),kaki=s*5.2,C=kanvas(lebar,h+s*2.6+kaki),g=C.getContext('2d'),q=KELAS[k];g.fillStyle='#fff';g.fillRect(0,0,C.width,C.height);g.fillStyle='#111827';g.font=`700 ${s*1.15}px system-ui,sans-serif`;g.fillText(judul,s*.6,s*1.7,lebar-s*1.2);
 g.save();g.translate(0,s*2.6);g.beginPath();g.rect(0,0,lebar,h);g.clip();g.fillStyle='#24343a';g.fillRect(0,0,lebar,h);const x=-a*R.dx*m,y=-c*R.dy*m,w=R.nx*R.dx*m,t=R.ny*R.dy*m;if(dasar)g.drawImage(dasar,x,y,w,t);const PX=v=>x+v*R.dx*m,PY=v=>y+v*R.dy*m;if(R.garis)batasDas(g,R,PX,PY,lebar,h,1.6);const L=kanvas(lebar,h),l=L.getContext('2d'),I=l.createImageData(lebar,h);piksel(R,k,j,a,c,1/(R.dx*m),lebar,h,I.data);l.putImageData(I,0,0);g.drawImage(L,0,0);alur(g,R,k,j,PX,PY,m);tanda(g,R,PX,PY,m,lebar,s*.9,k==='d'?j:-1);g.restore();
 let u=s*.6;const v=s*2.6+h+s*1.7;g.fillStyle='#111827';g.font=`600 ${s}px system-ui,sans-serif`;g.fillText(T(q.j),u,v);u+=g.measureText(T(q.j)).width+s;g.font=`${s}px system-ui,sans-serif`;
 if(q.s){const l=s*2.4,A=angkaLaju(q);q.w.forEach((w,i)=>{g.fillStyle=w;g.fillRect(u+i*l,v-s*1.3,l+1,s*.8)});g.strokeStyle='#6b7280';g.lineWidth=1;g.strokeRect(u,v-s*1.3,l*q.w.length,s*.8);g.fillStyle='#111827';A.forEach(([t,x],i)=>{const e=g.measureText(t).width;g.fillText(t,i?i<A.length-1?u+x*l*q.w.length-e/2:u+l*q.w.length-e:u,v+s*.55)})}
 else for(const[w,t]of legenda(k,R)){g.fillStyle=w;g.fillRect(u,v-s*.85,s*1.3,s);g.strokeStyle='#6b7280';g.lineWidth=1;g.strokeRect(u,v-s*.85,s*1.3,s);g.fillStyle='#111827';g.fillText(t,u+s*1.6,v);u+=s*2.6+g.measureText(t).width}
 g.fillStyle='#4b5563';g.font=`${s*.72}px system-ui,sans-serif`;sumber.slice(0,2).forEach((t,i)=>g.fillText(t,s*.6,v+s*(1.6+i*1.1),lebar-s*1.2));return C}
// GeoTIFF float32 satu pita, WGS84 geografis (EPSG:4326), −9999 = tidak tergenang; dibuka langsung oleh QGIS atau ArcGIS
function geotiff(v,nx,ny,bb){const E=[[256,4,1,nx],[257,4,1,ny],[258,3,1,32],[259,3,1,1],[262,3,1,1],[273,4,1,0],[277,3,1,1],[278,4,1,ny],[279,4,1,nx*ny*4],[339,3,1,3],[33550,12,3,[(bb[2]-bb[0])/nx,(bb[3]-bb[1])/ny,0]],[33922,12,6,[0,0,0,bb[0],bb[3],0]],[34735,3,16,[1,1,0,3,1024,0,1,2,1025,0,1,1,2048,0,1,4326]],[42113,2,6,'-9999\0']];
 const L=8+2+E.length*12+4,B=E.reduce((a,e)=>a+(Array.isArray(e[3])?e[3].length*(e[1]===12?8:2):typeof e[3]==='string'?6:0),0),awal=(L+B+7)&~7,b=new ArrayBuffer(awal+nx*ny*4),D=new DataView(b);D.setUint16(0,0x4949);D.setUint16(2,42,true);D.setUint32(4,8,true);D.setUint16(8,E.length,true);let x=L;
 E.forEach(([t,j,n,w],i)=>{const o=10+i*12;D.setUint16(o,t,true);D.setUint16(o+2,j,true);D.setUint32(o+4,n,true);if(t===273)w=awal;if(Array.isArray(w)){D.setUint32(o+8,x,true);for(const q of w){if(j===12){D.setFloat64(x,q,true);x+=8}else{D.setUint16(x,q,true);x+=2}}}else if(typeof w==='string'){D.setUint32(o+8,x,true);for(const q of w)D.setUint8(x++,q.charCodeAt(0))}else if(j===3)D.setUint16(o+8,w,true);else D.setUint32(o+8,w,true)});
 for(let i=0;i<nx*ny;i++)D.setFloat32(awal+i*4,v[i],true);return b}
window.HidroGenanganPeta={sambung,bingkai,buat,piksel,siap,lembar,geotiff,LAPIS,KELAS,legenda,bilah,tulis,noktah,infoTitik,adaSebaran,garisBatas};
})();
