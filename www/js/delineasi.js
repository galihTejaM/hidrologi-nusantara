// ===== Batas DAS otomatis dari titik outlet (Des 2026, dari kajian perangkat lunak pembanding) =====
// Bagian di akhir kartu 3.1 "Batas DAS dan sungai" (tab 3). Tidak mengubah hasil apa pun sampai pengguna menekan
// "Pakai sebagai batas DAS"; saat itu batas dikirim sebagai berkas KML ke isian #kml (1.1 Impor data) sehingga ikut tersimpan
// dan bisa dikembalikan.
// Cara:
//   1. DEM: DEM pekerjaan (unggahan, PG.dem) atau DEM global Terrain Tiles AWS (Terrarium; SRTM ±30 m di Indonesia),
//      diubah ke grid lintang/bujur dengan sel bujur = sel lintang (derajat).
//   2. Arah aliran D8 priority-flood (Barnes dkk., 2014) — mesin yang sama dengan GIUH (HidroGiuh.akumulasi).
//   3. Outlet digeser ke sel dengan akumulasi terbesar dalam radius kecil (snap pour point, ±5 sel, maks. 500 m).
//   4. Daerah tangkapan = semua sel yang arah alirannya sampai ke outlet; luas = jumlah luas sel (lebar sel ikut cos lintang).
//   5. Batas = tepi sel terluar, disederhanakan Douglas–Peucker (toleransi 0,35 sel); luas poligon berbeda < 1% dari luas sel.
// Pemeriksaan kualitas: menyentuh tepi DEM/nodata, jarak geser outlet, jumlah sel, daerah datar/cekungan, kecocokan dengan
// batas DAS yang sudah ada (selisih luas dan IoU).
(function(){'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?(typeof f==='function'?f(v,d):(+v).toFixed(d)):'-',E=s=>typeof esc==='function'?esc(s):String(s);
const TT='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const KY=110.574,KX=la=>111.320*Math.cos(la*Math.PI/180);
const JAR=[10,20,40,60];
const DL={lat:NaN,lon:NaN,src:'',jar:20,res:null,msg:'',busy:false,pick:false,grid:null,gkey:'',backup:null,demSave:false,amb:0.05,tanya:'',asal:null};
window.HidroDelin=DL;

// ---------- DEM global Terrarium ----------
const lon2x=(lon,z)=>(lon+180)/360*Math.pow(2,z),lat2y=(lat,z)=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*Math.pow(2,z)};
async function ubin(z,x,y){const u=TT.replace('{z}',z).replace('{x}',x).replace('{y}',y);const ctl=typeof AbortController!=='undefined'?new AbortController():null,tm=setTimeout(()=>ctl&&ctl.abort(),20000);
 try{const r=await fetch(u,ctl?{signal:ctl.signal}:{});if(!r.ok)throw new Error('HTTP '+r.status);const b=await r.blob(),im=await createImageBitmap(b),cv=document.createElement('canvas');cv.width=256;cv.height=256;const c=cv.getContext('2d');c.drawImage(im,0,0);
  const d=c.getImageData(0,0,256,256).data,o=new Float32Array(65536);for(let i=0;i<65536;i++){const a=i*4;o[i]=d[a]*256+d[a+1]+d[a+2]/256-32768}return o}finally{clearTimeout(tm)}}
async function gridWeb(lat,lon,R,say){const dla=R/KY,dlo=R/KX(lat);return gridBox(lon-dlo,lat-dla,lon+dlo,lat+dla,say,R)}
async function gridBox(w,s,e,n,say,R){const lat=(s+n)/2,sisi=Math.max((e-w)*KX(lat),(n-s)*KY);
 const mpp=z=>40075.016686*Math.cos(lat*Math.PI/180)/(256*Math.pow(2,z));let z=13;while(z>8&&sisi/mpp(z)>1024)z--;
 const x0=Math.floor(lon2x(w,z)),x1=Math.floor(lon2x(e,z)),y0=Math.floor(lat2y(n,z)),y1=Math.floor(lat2y(s,z)),tw=x1-x0+1,th=y1-y0+1,W=tw*256,H=th*256,M=new Float32Array(W*H).fill(NaN);
 let k=0,gagal=0;const job=[];for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)job.push([tx,ty]);
 const kerja=async()=>{while(job.length){const [tx,ty]=job.shift();try{const t=await ubin(z,tx,ty),ox=(tx-x0)*256,oy=(ty-y0)*256;for(let r=0;r<256;r++)M.set(t.subarray(r*256,r*256+256),(oy+r)*W+ox)}catch(_){gagal++}k++;if(say)say(`Mengunduh DEM… ${k}/${tw*th}`)}};
 await Promise.all([kerja(),kerja(),kerja(),kerja()]);
 if(gagal>=tw*th)throw new Error('DEM global tidak dapat diunduh (perlu internet).');
 // grid lintang/bujur, sel persegi dalam derajat
 let d=360/(256*Math.pow(2,z));const nx0=Math.round((e-w)/d),ny0=Math.round((n-s)/d),kk=Math.max(1,Math.max(nx0,ny0)/1100);d*=kk;
 const nx=Math.round((e-w)/d),ny=Math.round((n-s)/d),zz=new Float32Array(nx*ny);
 for(let r=0;r<ny;r++){const la=n-(r+.5)*d,py=(lat2y(la,z)-y0)*256-.5,pr=Math.floor(py),fy=py-pr;for(let c=0;c<nx;c++){const lo=w+(c+.5)*d,px=(lon2x(lo,z)-x0)*256-.5,pc=Math.floor(px),fx=px-pc;
  if(pc<0||pr<0||pc>=W-1||pr>=H-1){zz[r*nx+c]=NaN;continue}const i=pr*W+pc,a=M[i],b=M[i+1],cc=M[i+W],dd=M[i+W+1];zz[r*nx+c]=a*(1-fx)*(1-fy)+b*fx*(1-fy)+cc*(1-fx)*fy+dd*fx*fy}}
 for(let i=0;i<zz.length;i++)if(!(zz[i]>-500&&zz[i]<9000))zz[i]=NaN;
 return{w,s,e:w+nx*d,n,nx,ny,z:zz,d,name:'terrarium-z'+z+'-'+[w,s,e,n].map(v=>v.toFixed(4)).join(','),sumber:'web',zoom:z,mpp:mpp(z)*1000,gagal,ntile:tw*th}}
function gridDem(){const D=PG.dem;if(!D||!D.z)return null;return{w:D.w,s:D.s,e:D.e,n:D.n,nx:D.nx,ny:D.ny,z:D.z,name:'dem-'+D.name+'-'+D.nx+'x'+D.ny,sumber:'dem',nama:D.name}}

// ---------- deliniasi ----------
function deliniasi(G,lat,lon){const Q=HidroGiuh.akumulasi(G);if(!Q)throw new Error('DEM tidak dapat diproses.');const {nx,ny}=G,{acc,ok,dir,ord,no,F}=Q,z=G.z;
 const dx=(G.e-G.w)/nx,dy=(G.n-G.s)/ny,rowLa=r=>G.n-(r+.5)*dy,cwK=r=>dx*KX(rowLa(r)),chK=dy*KY;
 let c0=Math.floor((lon-G.w)/dx),r0=Math.floor((G.n-lat)/dy);if(c0<0||r0<0||c0>=nx||r0>=ny)throw new Error('Titik outlet di luar jangkauan DEM.');
 // geser ke alur utama terdekat (±5 sel, maks. 500 m): sel terdekat yang akumulasinya ≥ 50% akumulasi terbesar di sekitar titik.
 // Tidak langsung ke sel akumulasi terbesar, karena itu selalu menggeser outlet ke hilir sejauh radius pencarian.
 const rs=Math.max(1,Math.min(5,Math.round(0.5/Math.max(cwK(r0),chK))));let amax=-1;
 for(let r=r0-rs;r<=r0+rs;r++)for(let c=c0-rs;c<=c0+rs;c++){if(r<0||c<0||r>=ny||c>=nx)continue;const i=r*nx+c;if(ok[i]&&acc[i]>amax)amax=acc[i]}
 if(amax<0)throw new Error('Tidak ada nilai elevasi di sekitar titik outlet (nodata).');
 let best=-1,bd=Infinity;for(let r=r0-rs;r<=r0+rs;r++)for(let c=c0-rs;c<=c0+rs;c++){if(r<0||c<0||r>=ny||c>=nx)continue;const i=r*nx+c;if(!ok[i]||acc[i]<0.5*amax)continue;const dd=Math.hypot((c-c0)*cwK(r0),(r-r0)*chK);if(dd<bd-1e-12||(Math.abs(dd-bd)<=1e-12&&acc[i]>acc[best])){bd=dd;best=i}}
 const ro=(best/nx)|0,co=best-ro*nx,geser=Math.hypot((co-c0)*cwK(r0),(ro-r0)*chK)*1000;
 // sel di hulu outlet: ord menyimpan urutan banjir, sel induk (hilir) selalu lebih dulu
 const IN=new Uint8Array(nx*ny);IN[best]=1;const jar=new Float64Array(nx*ny);
 for(let k=0;k<no;k++){const i=ord[k],j=dir[i];if(j>=0&&IN[j]){IN[i]=1;const r=(i/nx)|0,rj=(j/nx)|0;jar[i]=jar[j]+Math.hypot((i-r*nx-(j-rj*nx))*cwK(r),(r-rj)*chK)}}
 let n=0,A=0,zs=0,zmx=-Infinity,tepi=0,datar=0,Lm=0,iL=best,rmin=ny,rmax=-1,cmin=nx,cmax=-1;
 for(let r=0;r<ny;r++){const ca=cwK(r)*chK;for(let c=0;c<nx;c++){const i=r*nx+c;if(!IN[i])continue;n++;A+=ca;zs+=z[i];if(z[i]>zmx)zmx=z[i];if(F[i]-z[i]>1)datar++;if(jar[i]>Lm){Lm=jar[i];iL=i}
  if(r<rmin)rmin=r;if(r>rmax)rmax=r;if(c<cmin)cmin=c;if(c>cmax)cmax=c;
  // menyentuh tepi: tetangga di luar grid, sel kosong, atau sel tepi (titik keluar priority-flood, arah −1)
  if(i!==best)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const rr=r+a,cc=c+b;if(rr<0||cc<0||rr>=ny||cc>=nx||!ok[rr*nx+cc]||(dir[rr*nx+cc]<0&&rr*nx+cc!==best)){tepi++;a=2;break}}}}
 // tepi sel (ketidakpastian luas ≈ setengah sel di sepanjang batas)
 let kel=0;for(let r=rmin;r<=rmax;r++)for(let c=cmin;c<=cmax;c++){const i=r*nx+c;if(!IN[i])continue;for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]]){const rr=r+a,cc=c+b;if(rr<0||cc<0||rr>=ny||cc>=nx||!IN[rr*nx+cc])kel++}}
 const ring=batas(IN,nx,ny,G.w,G.n,dx,dy);
 const cmp=banding(IN,G,n);if(cmp)cmp.iou=cmp.iris/(A+cmp.Al-cmp.iris);
 return{G,IN,n,A,zo:z[best],zmx,zm:zs/n,L:Lm,zh:z[iL],S:Lm>0?(z[iL]-z[best])/(Lm*1000):NaN,outlet:[G.w+(co+.5)*dx,G.n-(ro+.5)*dy],asal:[lon,lat],geser,sel:Math.sqrt(cwK(ro)*chK)*1000,
  tepi,datar:datar/n,uA:kel/2/n,ring,cmp,box:[cmin,rmin,cmax,rmax],accO:acc[best],best,jar,Q}}
// tepi luar himpunan sel → cincin lon/lat (searah jarum jam di layar, belok kiri lebih dulu agar sel yang bersentuhan sudut ikut)
function batas(IN,nx,ny,w,n,dx,dy){const V=(c,r)=>r*(nx+1)+c,out=new Map(),add=(a,b)=>{let l=out.get(a);if(!l)out.set(a,l=[]);l.push(b)};
 const isIn=(r,c)=>r>=0&&c>=0&&r<ny&&c<nx&&IN[r*nx+c];
 for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){if(!IN[r*nx+c])continue;if(!isIn(r-1,c))add(V(c,r),V(c+1,r));if(!isIn(r,c+1))add(V(c+1,r),V(c+1,r+1));if(!isIn(r+1,c))add(V(c+1,r+1),V(c,r+1));if(!isIn(r,c-1))add(V(c,r+1),V(c,r))}
 const xy=v=>[v%(nx+1),(v/(nx+1))|0];let terbaik=null,ba=0;
 while(out.size){const s=out.keys().next().value;const L=[s];let p=s,q=out.get(s).shift();if(!out.get(s).length)out.delete(s);
  while(q!==s&&q!==undefined){L.push(q);const l=out.get(q);if(!l)break;let k=0;if(l.length>1){const [ax,ay]=xy(p),[bx,by]=xy(q),hx=bx-ax,hy=by-ay,kiri=[hy,-hx];
    k=l.findIndex(v=>{const [cx,cy]=xy(v);return cx-bx===kiri[0]&&cy-by===kiri[1]});if(k<0)k=l.findIndex(v=>{const [cx,cy]=xy(v);return cx-bx===hx&&cy-by===hy});if(k<0)k=0}
   const nq=l.splice(k,1)[0];if(!l.length)out.delete(q);p=q;q=nq}
  let a=0;for(let i=0;i<L.length;i++){const [x1,y1]=xy(L[i]),[x2,y2]=xy(L[(i+1)%L.length]);a+=x1*y2-x2*y1}if(Math.abs(a)>ba){ba=Math.abs(a);terbaik=L}}
 if(!terbaik)return[];
 // buang titik segaris, lalu Douglas–Peucker
 let P=terbaik.map(xy);P=P.filter((v,i)=>{const a=P[(i-1+P.length)%P.length],b=P[(i+1)%P.length];return (v[0]-a[0])*(b[1]-v[1])-(v[1]-a[1])*(b[0]-v[0])!==0});
 const dp=(pts,tol)=>{if(pts.length<3)return pts;const a=pts[0],b=pts[pts.length-1],L2=(b[0]-a[0])**2+(b[1]-a[1])**2;let im=-1,dm=0;
  for(let i=1;i<pts.length-1;i++){const p=pts[i];let d;if(!L2)d=Math.hypot(p[0]-a[0],p[1]-a[1]);else{const t=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/L2;d=Math.hypot(p[0]-a[0]-t*(b[0]-a[0]),p[1]-a[1]-t*(b[1]-a[1]))}if(d>dm){dm=d;im=i}}
  if(dm<=tol)return[a,b];return dp(pts.slice(0,im+1),tol).slice(0,-1).concat(dp(pts.slice(im),tol))};
 if(P.length>8){const h=P.length>>1;P=dp(P.slice(0,h+1),.35).slice(0,-1).concat(dp(P.slice(h).concat([P[0]]),.35).slice(0,-1))}
 return P.map(([c,r])=>[+(w+c*dx).toFixed(6),+(n-r*dy).toFixed(6)])}
// ---------- bagi DAS jadi sub-DAS (wajib sub-DAS) ----------
// Alur sungai = sel dengan akumulasi ≥ ambang (fr × jumlah sel DAS). Sub-DAS dipecah di setiap pertemuan alur (≥ 2 alur masuk):
// tiap ruas alur antara dua pertemuan beserta lereng yang mengalir ke ruas itu menjadi satu sub-DAS (cara HEC-GeoHMS/ArcHydro).
// Sub-DAS antara yang sangat kecil (< 25% ambang) digabung ke sub-DAS di hilirnya.
function pecah(R,fr){const G=R.G,{nx,ny}=G,{acc,dir,ord,no}=R.Q,IN=R.IN,z=G.z,thr=Math.max(4,fr*R.n),dx=(G.e-G.w)/nx,dy=(G.n-G.s)/ny;
 const st=new Uint8Array(nx*ny),nup=new Uint16Array(nx*ny);for(let k=0;k<no;k++){const i=ord[k];if(IN[i]&&acc[i]>=thr)st[i]=1}
 for(let k=0;k<no;k++){const i=ord[k];if(!st[i])continue;const j=dir[i];if(j>=0&&IN[j]&&st[j])nup[j]++}
 const lab=new Int32Array(nx*ny).fill(-1),head=[];lab[R.best]=0;head.push(R.best);
 for(let k=0;k<no;k++){const i=ord[k];if(!IN[i]||i===R.best)continue;const j=dir[i];if(j<0||lab[j]<0){lab[i]=0;continue}
  if(st[i]&&nup[j]>=2){lab[i]=head.length;head.push(i)}else lab[i]=lab[j]}
 // gabung sub-DAS kecil ke hilir (berulang dari hulu ke hilir)
 const nL=head.length,cnt=new Float64Array(nL),par=new Int32Array(nL).fill(-1),map=new Int32Array(nL);for(let i=0;i<nx*ny;i++)if(lab[i]>=0)cnt[lab[i]]++;
 for(let l=1;l<nL;l++){const j=dir[head[l]];par[l]=j>=0&&lab[j]>=0?lab[j]:0}for(let l=0;l<nL;l++)map[l]=l;
 const fin=l=>{while(map[l]!==l)l=map[l];return l};
 for(let l=nL-1;l>=1;l--){const a=fin(l);if(cnt[a]<0.25*thr){const b=fin(par[a]);if(b!==a){map[a]=b;cnt[b]+=cnt[a];cnt[a]=0}}}
 // sub-DAS paling hilir (outlet tepat di pertemuan alur) yang kecil digabung ke anak sungai terbesar yang bermuara ke sana
 if(cnt[0]<0.25*thr){let b=-1;for(let l=1;l<nL;l++){if(map[l]!==l||fin(par[l])!==0)continue;if(b<0||cnt[l]>cnt[b])b=l}if(b>0){map[0]=b;cnt[b]+=cnt[0];cnt[0]=0}}
 const ids=[...new Set([...Array(nL).keys()].map(fin))],no2=new Map(ids.map((l,i)=>[l,i]));for(let i=0;i<nx*ny;i++)if(lab[i]>=0)lab[i]=no2.get(fin(lab[i]));
 // poligon dan ruas sungai per sub-DAS
 const out=ids.map(()=>({c0:nx,r0:ny,c1:-1,r1:-1,n:0,top:-1,tj:-1}));for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const i=r*nx+c,l=lab[i];if(l<0)continue;const o=out[l];o.n++;if(c<o.c0)o.c0=c;if(c>o.c1)o.c1=c;if(r<o.r0)o.r0=r;if(r>o.r1)o.r1=r;if(st[i]&&R.jar[i]>o.tj){o.tj=R.jar[i];o.top=i}}
 const xy=i=>{const r=(i/nx)|0,c=i-r*nx;return[+(G.w+(c+.5)*dx).toFixed(6),+(G.n-(r+.5)*dy).toFixed(6)]};
 const subs=out.map((o,l)=>{const w=o.c1-o.c0+1,h=o.r1-o.r0+1,M=new Uint8Array(w*h);for(let r=o.r0;r<=o.r1;r++)for(let c=o.c0;c<=o.c1;c++)if(lab[r*nx+c]===l)M[(r-o.r0)*w+c-o.c0]=1;
  const ring=batas(M,w,h,G.w+o.c0*dx,G.n-o.r0*dy,dx,dy);let riv=null;
  if(o.top>=0){const pts=[];let i=o.top,zz=[];for(let g=0;g<1e6&&i>=0;g++){pts.push(xy(i));zz.push(z[i]);if(lab[i]!==l)break;i=dir[i];if(i<0||!IN[i])break}if(pts.length>1)riv={pts,z:zz[zz.length>>1]}}
  return{ring,riv,n:o.n,l}}).filter(s=>s.ring.length>=3);
 // urut dari terbesar, nama SD-1, SD-2, …
 subs.sort((a,b)=>b.n-a.n);subs.forEach((s,i)=>s.nama='SD-'+(i+1));return{subs,thr,A1:R.A/R.n,lab}}
// Sub-DAS impor yang diganti batas otomatis ikut disimpan di berkas KML hasilnya (ExtendedData "hidro-asal", JSON), supaya tombol
// "Tetap memakai sub-DAS impor 1.1" tetap bisa mengembalikannya setelah pekerjaan ditutup atau dibuka di perangkat lain.
const salin=o=>JSON.parse(JSON.stringify(o)),fotoBatas=()=>({polys:salin(PG.polys||[]),rivers:salin(PG.rivers||[]),das:window.HidroDasOto?HidroDasOto.foto():null,asal:DL.asal});
const asalKini=()=>{if(DL.asal)return DL.asal;if(!impor().length)return null;const f=fotoBatas();delete f.asal;f.polys=f.polys.map(p=>({name:p.name,rings:p.rings,on:p.on}));return f};
const sisip=(k,a)=>a?k.replace('<Document>','<Document><ExtendedData><Data name="hidro-asal"><value>'+JSON.stringify(a).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</value></Data></ExtendedData>'):k;
function bacaAsal(txts){DL.asal=null;for(const t of txts){if(!t.includes('"hidro-asal"'))continue;try{const e=[...new DOMParser().parseFromString(t,'text/xml').getElementsByTagName('Data')].find(x=>x.getAttribute('name')==='hidro-asal'),a=JSON.parse(e.textContent);if(a.polys.length>1&&a.polys.every(p=>typeof p.name==='string'&&p.rings.every(r=>r.every(v=>v.every(isFinite)))))DL.asal={polys:a.polys,rivers:Array.isArray(a.rivers)?a.rivers:[],das:a.das||null}}catch(_){}}}
// Sub-DAS yang sudah ada dari impor pengguna (bukan hasil pembagian otomatis sebelumnya)
const impor=()=>{const P=(PG.polys||[]).filter(p=>p.rings&&p.rings.length&&!/^SD-\d+$/.test(p.name));return P.length>1?P:[]};
// Nama sub-DAS hasil pembagian mengikuti sub-DAS impor yang paling banyak ditumpanginya (contoh sel maks. ±300 per sub-DAS).
// Nama yang sama untuk beberapa bagian: bagian terluas memakai nama aslinya, sisanya diberi akhiran -2, -3, …
function namai(P,G){const lama=DL.asal?DL.asal.polys:impor();if(!lama.length)return 0;const {nx,ny}=G,dx=(G.e-G.w)/nx,dy=(G.n-G.s)/ny,ke=new Map(P.subs.map((s,i)=>[s.l,i])),jarak=P.subs.map(s=>Math.max(1,Math.floor(s.n/300))),k=P.subs.map(()=>0),kena=P.subs.map(()=>lama.map(()=>0));
 for(let i=0;i<nx*ny;i++){const s=ke.get(P.lab[i]);if(s===undefined||k[s]++%jarak[s])continue;const r=(i/nx)|0,x=G.w+(i-r*nx+.5)*dx,y=G.n-(r+.5)*dy,j=lama.findIndex(p=>p.rings.some(q=>pip(x,y,q)));if(j>=0)kena[s][j]++}
 const pasang=P.subs.map((s,i)=>{const m=Math.max(...kena[i]);return{s,j:m>0?kena[i].indexOf(m):-1,n:m*jarak[i]}}).filter(q=>q.j>=0).map(q=>({s:q.s,a:lama[q.j].name,n:q.n}));
 beri(pasang,new Set(lama.map(p=>p.name)),(s,nm)=>s.nama=nm);return pasang.length}
// daftar [{s, a: nama impor, n: luas tumpang tindih}], pakai = nama yang sudah terpakai, isi(s, nama)
function beri(daftar,pakai,isi){const sudah=new Set();daftar.sort((a,b)=>b.n-a.n).forEach(({s,a})=>{let nm=a;if(sudah.has(a)){let u=2;while(pakai.has(nm=a+'-'+u))u++;pakai.add(nm)}sudah.add(a);isi(s,nm)})}
function kmlBagi(P,rivers){const X=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])),co=r=>r.map(v=>v[0]+','+v[1]+(v.length>2&&isFinite(v[2])?','+v[2]:'')).join(' ');
 return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${X((PG.pl&&PG.pl.das)||'Sub-DAS otomatis')}</name>\n`+
  P.subs.map(s=>`<Placemark><name>${X(s.nama)}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${co(s.ring.concat([s.ring[0]]))}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`).join('\n')+'\n'+
  rivers.map(r=>`<Placemark><name>${X(r.name)}</name><LineString><coordinates>${co(r.pts.map(v=>isFinite(r.z)?[v[0],v[1],r.z]:v))}</coordinates></LineString></Placemark>`).join('\n')+'\n</Document></kml>\n'}
async function bagi(){if(DL.busy)return;if(!DL.res){if(!isFinite(DL.lat)||!isFinite(DL.lon))awal();await buat();if(!DL.res)return}
 const R=DL.res;if(!R.Q||!R.jar){say('Buat ulang batas DAS terlebih dahulu, lalu bagi.');return}let P;try{P=pecah(R,+DL.amb||0.05)}catch(e){say('Gagal membagi: '+(e&&e.message||e));return}
 if(P.subs.length<2){say('DAS terlalu kecil untuk dibagi dengan ukuran ini. Pilih ukuran sub-DAS lebih kecil.');return}
 const nNama=namai(P,R.G);
 const rivers=(PG.rivers||[]).length?PG.rivers:P.subs.filter(s=>s.riv).map(s=>({name:'Sungai '+s.nama,pts:s.riv.pts,z:s.riv.z}));
 const asal=asalKini();DL.backup=fotoBatas();const nm=((PG.pl&&PG.pl.das)||'DAS').replace(/[\\/:*?"<>|]+/g,' ').trim()||'DAS';
 if(!kirim('kml',new File([sisip(kmlBagi(P,rivers),asal)],'sub-das-otomatis_'+nm+'.kml',{type:'application/vnd.google-earth.kml+xml'}))){say('Isian impor batas DAS tidak ditemukan.');return}
 await new Promise(r=>setTimeout(r,400));if(DL.demSave&&R.G.sumber==='web'){await new Promise(r=>setTimeout(r,300));kirim('dem',new File([asc(R)],'dem-global_'+nm+'.asc',{type:'text/plain'}))}
 DL.msg=`DAS dibagi menjadi ${P.subs.length} sub-DAS (ambang alur ${g(P.thr*P.A1,1)} km²).`+(nNama?' Namanya mengikuti sub-DAS impor.':'')+((PG.rivers||[]).length?' Tekan Kirim A, L, Lc di bawah agar Parameter DAS ikut berubah.':'');setTimeout(pasang,500)}
// kecocokan dengan batas DAS yang sudah ada (sel di dalam poligon aktif, digambar di kanvas)
function banding(IN,G,n){const P=(PG.polys||[]).filter(p=>p.on&&p.rings&&p.rings.length);if(!P.length)return null;
 const cv=document.createElement('canvas');cv.width=G.nx;cv.height=G.ny;const c=cv.getContext('2d');c.fillStyle='#000';c.beginPath();
 P.forEach(p=>p.rings.forEach(r=>{r.forEach((v,i)=>{const x=(v[0]-G.w)/(G.e-G.w)*G.nx,y=(G.n-v[1])/(G.n-G.s)*G.ny;i?c.lineTo(x,y):c.moveTo(x,y)});c.closePath()}));c.fill('nonzero');
 const a=c.getImageData(0,0,G.nx,G.ny).data,dx=(G.e-G.w)/G.nx,dy=(G.n-G.s)/G.ny;let iris=0;
 for(let r=0;r<G.ny;r++){const ca=dx*KX(G.n-(r+.5)*dy)*dy*KY;for(let c2=0;c2<G.nx;c2++){const i=r*G.nx+c2;if(IN[i]&&a[i*4+3]>127)iris+=ca}}
 // luas batas saat ini dari poligonnya (utuh, termasuk bagian di luar jendela DEM)
 let Al=0;P.forEach(p=>p.rings.forEach(r=>{let s=0;const la=r.reduce((t,v)=>t+v[1],0)/r.length,kx=KX(la);for(let i=0;i<r.length;i++){const q=r[i],t=r[(i+1)%r.length];s+=q[0]*kx*t[1]*KY-t[0]*kx*q[1]*KY}Al+=Math.abs(s)/2}));
 return{Al,iris}}
function mutu(R){const B=[],add=(s,t,v)=>B.push({s,t,v}),S=t=>`<span>${t}</span>`;
 add(R.tepi?'salah':'ok','Batas DEM',R.tepi?S(`${R.tepi} sel tepi menyentuh batas DEM atau sel kosong: DAS terpotong.`)+' '+S(R.G.sumber==='web'?'Perbesar jangkauan.':'Gunakan DEM global atau DEM yang lebih luas.'):S('DAS utuh di dalam DEM.'));
 const jauh=R.geser>Math.max(3*R.sel,250);add(jauh?'periksa':'ok','Geser outlet',S(`Outlet digeser ${g(R.geser,0)} m ke alur utama terdekat.`)+(jauh?' '+S('Pastikan titik outlet tepat di sungai.'):''));
 add(R.n<300?'periksa':'ok','Jumlah sel',S(`${g(R.n,0)} sel ±${g(R.sel,0)} m;`)+' '+S(`ketidakpastian luas akibat ukuran sel ±${g(R.uA*100,1)}%.`));
 add(R.datar>.1?'periksa':'ok','Daerah datar/cekungan',S(`${g(R.datar*100,1)}% luas berada di cekungan yang diisi DEM (> 1 m).`)+(R.datar>.1?' '+S('Arah aliran di rawa, sawah, atau dataran pasang surut kurang pasti; periksa dengan peta sungai.'):''));
 if(R.cmp){const C=R.cmp,dA=C.Al>0?(R.A/C.Al-1)*100:NaN,b=C.iou<.8||Math.abs(dA)>10;add(b?'periksa':'ok','Banding batas DAS yang ada',S(`Luas ${g(C.Al,2)} km² → selisih ${g(dA,1)}%; IoU ${g(C.iou,2)}.`)+(b?' '+S('Periksa outlet dan DEM sebelum mengganti batas.'):''))}
 return B}
const WS={ok:['OK','var(--c3)'],periksa:['PERIKSA','var(--warn,#b45309)'],salah:['SALAH','var(--err)']};

// ---------- tampilan ----------
function pratinjau(R){const [c0,r0,c1,r1]=R.box,G=R.G,m=Math.max(4,Math.round((c1-c0+r1-r0)*.06)),x0=Math.max(0,c0-m),y0=Math.max(0,r0-m),x1=Math.min(G.nx-1,c1+m),y1=Math.min(G.ny-1,r1+m),w=x1-x0+1,h=y1-y0+1;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d'),im=cx.createImageData(w,h);let mn=Infinity,mx=-Infinity;
 for(let r=y0;r<=y1;r++)for(let c=x0;c<=x1;c++){const v=G.z[r*G.nx+c];if(isFinite(v)){if(v<mn)mn=v;if(v>mx)mx=v}}
 for(let r=y0;r<=y1;r++)for(let c=x0;c<=x1;c++){const i=r*G.nx+c,v=G.z[i],o=((r-y0)*w+c-x0)*4;if(!isFinite(v)){im.data[o+3]=0;continue}const t=mx>mn?(v-mn)/(mx-mn):.5,k=R.IN[i]?1:.55;
  im.data[o]=(70+150*t)*k;im.data[o+1]=(120+100*t)*k;im.data[o+2]=(90+60*t)*k;im.data[o+3]=255}
 cx.putImageData(im,0,0);const dx=(G.e-G.w)/G.nx,dy=(G.n-G.s)/G.ny,X=lo=>((lo-G.w)/dx-x0),Y=la=>((G.n-la)/dy-y0),W=640,sk=W/w,H=Math.round(h*sk);
 const ln=r=>r.map(v=>`${(X(v[0])*sk).toFixed(1)},${(Y(v[1])*sk).toFixed(1)}`).join(' ');
 const lama=(PG.polys||[]).filter(p=>p.on).flatMap(p=>p.rings).map(r=>`<polygon points="${ln(r)}" fill="none" stroke="#6b7280" stroke-width="1.6" stroke-dasharray="6 4"/>`).join('');
 const riv=(PG.rivers||[]).map(r=>`<polyline points="${ln(r.pts)}" fill="none" stroke="#0284c7" stroke-width="1.4"/>`).join('');
 return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Batas DAS otomatis dari DEM" style="width:100%;max-width:${W}px;height:auto;display:block;border-radius:8px">
 <image href="${cv.toDataURL('image/png')}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" style="image-rendering:pixelated"/>${riv}${lama}
 <polygon points="${ln(R.ring)}" fill="rgba(220,38,38,.10)" stroke="#dc2626" stroke-width="2.4"/>
 <circle cx="${(X(R.outlet[0])*sk).toFixed(1)}" cy="${(Y(R.outlet[1])*sk).toFixed(1)}" r="6" fill="#dc2626" stroke="#fff" stroke-width="2"/></svg>
 <div class="sm"><span style="color:#dc2626">━</span> <span>Batas otomatis</span>${lama?' · <span style="color:#6b7280">┅</span> <span>Batas DAS saat ini</span>':''}${riv?' · <span style="color:#0284c7">━</span> <span>Sungai</span>':''} · <span style="color:#dc2626">●</span> <span>Outlet</span></div>`}
function html(){const R=DL.res,adaDem=!!PG.dem,src=DL.src||(adaDem?'dem':'web'),Q=R?mutu(R):[],ns=Q.filter(b=>b.s!=='ok').length,bad=Q.some(b=>b.s==='salah');
 const fv=v=>isFinite(v)?String(+(+v).toFixed(5)):'';
 let h=`<div id="delbox" style="margin-top:16px;padding-top:12px;border-top:1px solid var(--bd,#e5e7eb)"><h3 style="font-size:15px;margin:0 0 4px">Batas DAS otomatis dari titik outlet</h3>
 <div class="sm"><span>Batas DAS dibuat dari DEM dengan arah aliran D8.</span> <span>Hasil hanya pratinjau sampai Anda menekan "Gunakan".</span></div>
 <div class="g mt"><div class="fld"><label for="dlLat">Lintang outlet</label><input data-koordinat id="dlLat" type="number" step="0.0001" value="${fv(DL.lat)}" placeholder="mis. -3.2"></div>
 <div class="fld"><label for="dlLon">Bujur outlet</label><input data-koordinat id="dlLon" type="number" step="0.0001" value="${fv(DL.lon)}" placeholder="mis. 126.9"></div>
 <div class="fld"><label for="dlSrc">Sumber DEM</label><select id="dlSrc"><option value="web"${src==='web'?' selected':''}>DEM global (SRTM, unduh otomatis)</option><option value="dem"${src==='dem'?' selected':''}${adaDem?'':' disabled'}>DEM pekerjaan${adaDem?'':' (belum ada)'}</option></select></div>
 <div class="fld"><label for="dlAmb">Ukuran sub-DAS</label><select id="dlAmb">${[[0.02,'Kecil (alur dari 2% luas DAS)'],[0.05,'Sedang (5%)'],[0.1,'Besar (10%)']].map(([v,t])=>`<option value="${v}"${+DL.amb===v?' selected':''}>${t}</option>`).join('')}</select><small>Wajib sub-DAS agar CN dan tc tiap bagian terwakili</small></div>
 ${src==='web'?`<div class="fld"><label for="dlJar">Jangkauan dari outlet</label><select id="dlJar">${JAR.map(v=>`<option value="${v}"${+DL.jar===v?' selected':''}>${v} km</option>`).join('')}</select><small>Perbesar bila DAS terpotong</small></div>`:''}</div>
 <div class="mt" style="display:flex;flex-wrap:wrap;gap:8px">${(PG.rivers||[]).length?'<button type="button" class="btn" data-dl="sungai">Gunakan outlet sungai</button>':''}<button type="button" class="btn" data-dl="peta">${DL.pick?'Batal pilih di peta':'Pilih di peta'}</button><button type="button" class="btn pri" data-dl="buat"${DL.busy?' disabled':''}>${DL.busy?'Menghitung…':R?'Buat ulang':'Buat batas DAS'}</button></div>
 <div class="sm" id="dlmsg" role="status">${DL.msg?E(DL.msg):''}</div>`;
 if(R){h+=`<div class="k mt"><div><b>${g(R.A,2)} km²</b><span>luas DAS (D8)</span></div><div><b>${g(R.L,2)} km</b><span>panjang aliran terpanjang</span></div><div><b>${g(R.zo,0)}–${g(R.zmx,0)} m</b><span>elevasi outlet – tertinggi</span></div><div><b style="color:${bad?WS.salah[1]:ns?WS.periksa[1]:WS.ok[1]}">${bad?'TERPOTONG':ns?'PERIKSA':'BAIK'}</b><span>kualitas batas</span></div></div>
 ${pratinjau(R)}
 <div class="sc mt"><table><tr><th>Status</th><th style="text-align:left">Pemeriksaan</th><th style="text-align:left">Hasil</th></tr>${Q.map(b=>`<tr><td><b style="color:${WS[b.s][1]}">${WS[b.s][0]}</b></td><td style="text-align:left">${b.t}</td><td style="text-align:left;white-space:normal;min-width:200px">${b.v}</td></tr>`).join('')}</table></div>
 ${(PG.polys||[]).length>1&&!DL.backup&&!DL.asal&&!DL.tanya?`<div class="w mt"><span>${impor().length?`Batas dan luas ${impor().length} sub-DAS impor akan diganti.`:`Batas ${PG.polys.length} sub-DAS saat ini akan diganti.`}</span> <span>Tidak perlu ditekan bila sub-DAS yang ada sudah benar.</span></div>`:''}
 ${DL.tanya&&impor().length?`<div class="w mt" id="dltanya" role="alert"><b>Ganti ${impor().length} sub-DAS impor?</b> <span>${DL.tanya==='bagi'?'Batas dibagi ulang dari DEM, sehingga jumlah sub-DAS dan debit dapat berubah.':'Semua sub-DAS diganti satu batas DAS dari DEM, sehingga debit dapat berubah.'}</span><div class="mt dlpil"><button type="button" class="btn" data-dl="ganti">${DL.tanya==='bagi'?'Bagi otomatis menjadi sub-DAS baru':'Gunakan sebagai satu DAS'}</button><button type="button" class="btn pri" data-dl="tetap">Tetap menggunakan sub-DAS impor 1.1</button></div></div>`:''}
 <div class="mt" style="display:${DL.tanya?'none':'flex'};flex-wrap:wrap;gap:8px;align-items:center"><button type="button" class="btn${impor().length&&!DL.backup&&!DL.asal?'':' pri'}" data-dl="bagi"${bad?' disabled':''}>Bagi otomatis menjadi sub-DAS baru</button><button type="button" class="btn" data-dl="pakai"${bad?' disabled':''}>Gunakan sebagai satu DAS</button><button type="button" class="btn" data-dl="kml">Unduh KML</button>${R.G.sumber==='web'?`<label class="ck" style="margin:0"><input type="checkbox" id="dlDem"${DL.demSave?' checked':''}> <span>Simpan juga DEM ini sebagai DEM pekerjaan</span></label>`:''}</div>
 ${DL.backup?'<div class="mt"><button type="button" class="btn sg" data-dl="balik">Kembalikan batas sebelumnya</button></div>':DL.asal&&(PG.polys||[]).length>1?'<div class="mt"><button type="button" class="btn sg" data-dl="impor">Tetap menggunakan sub-DAS impor 1.1</button></div>':''}
 <div class="sm mt"><span>Outlet terpakai</span> <span class="notr">${R.outlet[1].toFixed(5)}, ${R.outlet[0].toFixed(5)}</span>. <span>Kemiringan rata-rata aliran terpanjang ${g(R.S,4)} m/m.</span> <span>Untuk menyunting batas, unduh KML, ubah di Google Earth atau QGIS, lalu impor lagi di 1.1 Impor data.</span></div>
 <details class="nrc"><summary>Rincian</summary><div><span>DEM:</span> ${R.G.sumber==='web'?`<span>Terrain Tiles (AWS Open Data, Terrarium), zoom ${R.G.zoom} (±${g(R.G.mpp,0)} m), dari SRTM 30 m untuk Indonesia; ketelitian tegak SRTM ±16 m (Rodríguez dkk., 2006), di hutan lebat elevasi mengikuti tajuk.</span>`:`<span>DEM pekerjaan</span> <span class="notr">${E(R.G.nama||'')}</span>.`} <span>Arah aliran D8 priority-flood (Barnes dkk., 2014), sama dengan GIUH.</span> <span>Outlet digeser ke alur utama terdekat (sel dengan aliran ≥ 50% aliran terbesar) dalam ±5 sel (maks. 500 m).</span> <span>Luas = jumlah luas sel; garis batas disederhanakan Douglas–Peucker 0,35 sel.</span> <span>IoU = luas irisan ÷ luas gabungan batas otomatis dan batas saat ini (1 = sama persis).</span></div></details>`}
 return h+'</div>'}

function kartu31(){const p=$('p6');if(!p)return null;for(const h2 of p.querySelectorAll('h2')){const t=(h2.dataset.k||h2.textContent.replace(/^\d+\.\d+\s*/,'')).trim();if(t.startsWith('Batas DAS dan sungai'))return h2.closest('.card')}return null}
function pasang(){const c=kartu31();if(!c)return;if(!isFinite(DL.lat)&&!isFinite(DL.lon))awal();const el=$('delbox'),h=html();if(el&&c.contains(el)){el.outerHTML=h}else{if(el)el.remove();c.insertAdjacentHTML('beforeend',h)}}
function awal(){try{const N=(PG.rivers||[]).length?(typeof RIV!=='undefined'&&RIV)||rivNet():null;if(N&&N.path&&N.path[0]){DL.lon=N.path[0][0];DL.lat=N.path[0][1]}}catch(_){}}
const say=m=>{DL.msg=m;const e=$('dlmsg');if(e)e.textContent=m};

// Tombol "Pakai" bertanya dulu (DL.tanya) bila sub-DAS impor akan hilang; batas hasil pembagian sebelumnya tidak ditanyakan
async function buat(){DL.tanya='';const lat=+DL.lat,lon=+DL.lon;if(!isFinite(lat)||!isFinite(lon)||Math.abs(lat)>60||Math.abs(lon)>180){say('Isi lintang dan bujur outlet (derajat desimal).');return}
 const src=DL.src||(PG.dem?'dem':'web');DL.busy=true;DL.msg='';pasang();
 try{let G;if(src==='dem'){G=gridDem();if(!G)throw new Error('DEM pekerjaan belum ada.')}else{const key=[lat.toFixed(5),lon.toFixed(5),DL.jar].join('|');G=DL.gkey===key&&DL.grid?DL.grid:await gridWeb(lat,lon,+DL.jar,say);DL.grid=G;DL.gkey=key}
  say('Menghitung arah aliran…');await new Promise(r=>setTimeout(r,20));
  let R=deliniasi(G,lat,lon),naik=0;
  // DEM global: bila DAS terpotong tepi jendela, jangkauan diperbesar otomatis
  while(src==='web'&&R.tepi&&JAR.indexOf(+DL.jar)<JAR.length-1){DL.jar=JAR[JAR.indexOf(+DL.jar)+1];naik=1;say(`DAS terpotong; jangkauan diperbesar ke ${DL.jar} km…`);
   G=await gridWeb(lat,lon,+DL.jar,say);DL.grid=G;DL.gkey=[lat.toFixed(5),lon.toFixed(5),DL.jar].join('|');await new Promise(r=>setTimeout(r,20));R=deliniasi(G,lat,lon)}
  // tahap 2: unduh ulang hanya sekitar DAS dengan resolusi lebih halus (zoom lebih besar), bila memungkinkan
  if(src==='web'&&!R.tepi){const [c0,r0,c1,r1]=R.box,d=G.d,m=.15,bw=G.w+c0*d,be=G.w+(c1+1)*d,bn=G.n-r0*d,bs=G.n-(r1+1)*d,px=(be-bw)*m+2*d,py=(bn-bs)*m+2*d;
   const sisi=Math.max((be-bw+2*px)*KX((bs+bn)/2),(bn-bs+2*py)*KY),mpp=z=>40075.016686*Math.cos((bs+bn)/2*Math.PI/180)/(256*Math.pow(2,z));let z2=13;while(z2>8&&sisi/mpp(z2)>1024)z2--;
   if(z2>G.zoom){try{say('Memperhalus resolusi DEM di sekitar DAS…');const G2=await gridBox(bw-px,bs-py,be+px,bn+py,say);const R2=deliniasi(G2,lat,lon);if(!R2.tepi&&Math.abs(R2.A/R.A-1)<.1){R=R2;G=G2}}catch(_){}}}
  DL.res=R;DL.msg=(naik?`Jangkauan diperbesar otomatis ke ${DL.jar} km agar DAS tidak terpotong. `:'')+(G.gagal?`${G.gagal} dari ${G.ntile} ubin DEM gagal diunduh; sel itu dianggap kosong.`:'')}
 catch(e){DL.res=null;DL.msg='Gagal: '+(e&&e.message||e)}
 DL.busy=false;pasang();lfLapis();
 // sungai utama dan profil memanjang di kartu yang sama mengikuti DEM dan outlet terkoreksi ini (profil-sungai.js)
 if(DL.res&&(PG.rivers||[]).length)HidroProfil.baru()}
function kml(ring,rivers){const X=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])),co=r=>r.map(v=>v[0]+','+v[1]+(v.length>2&&isFinite(v[2])?','+v[2]:'')).join(' ');
 const pm=(PG.pl&&PG.pl.das)||'DAS otomatis';const cl=ring.concat([ring[0]]);
 return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${X(pm)}</name>\n<Placemark><name>${X(pm)}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${co(cl)}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>\n`+
  (rivers||[]).map(r=>`<Placemark><name>${X(r.name)}</name><LineString><coordinates>${co(r.pts.map(v=>isFinite(r.z)?[v[0],v[1],r.z]:v))}</coordinates></LineString></Placemark>`).join('\n')+'\n</Document></kml>\n'}
function kmlLama(B){const X=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])),co=r=>r.map(v=>v.join(',')).join(' ');
 return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document>\n`+B.polys.map(p=>`<Placemark><name>${X(p.name)}</name><MultiGeometry>${p.rings.map(r=>`<Polygon><outerBoundaryIs><LinearRing><coordinates>${co(r.concat([r[0]]))}</coordinates></LinearRing></outerBoundaryIs></Polygon>`).join('')}</MultiGeometry></Placemark>`).join('\n')+'\n'+
  B.rivers.map(r=>`<Placemark><name>${X(r.name)}</name><LineString><coordinates>${co(r.pts.map(v=>isFinite(r.z)?[v[0],v[1],r.z]:v))}</coordinates></LineString></Placemark>`).join('\n')+'\n</Document></kml>\n'}
function kirim(id,file){const el=$(id);if(!el)return false;const dt=new DataTransfer();dt.items.add(file);el.files=dt.files;el.dispatchEvent(new Event('change',{bubbles:true}));return true}
function asc(R){const G=R.G,[c0,r0,c1,r1]=R.box,m=Math.max(3,Math.round((c1-c0+r1-r0)*.05)),x0=Math.max(0,c0-m),y0=Math.max(0,r0-m),x1=Math.min(G.nx-1,c1+m),y1=Math.min(G.ny-1,r1+m),st=Math.max(1,Math.ceil(Math.max(x1-x0+1,y1-y0+1)/600)),d=(G.e-G.w)/G.nx,nc=Math.floor((x1-x0+1)/st),nr=Math.floor((y1-y0+1)/st);
 const L=[`ncols ${nc}`,`nrows ${nr}`,`xllcorner ${(G.w+x0*d).toFixed(8)}`,`yllcorner ${(G.n-(y0+nr*st)*d).toFixed(8)}`,`cellsize ${(d*st).toFixed(10)}`,'NODATA_value -9999'];
 for(let r=0;r<nr;r++){const a=[];for(let c=0;c<nc;c++){const v=G.z[(y0+r*st)*G.nx+x0+c*st];a.push(isFinite(v)?v.toFixed(1):'-9999')}L.push(a.join(' '))}return L.join('\n')+'\n'}
async function pakai(){const R=DL.res;if(!R||!R.ring.length)return;const asal=asalKini();DL.backup=fotoBatas();
 const nm=((PG.pl&&PG.pl.das)||'DAS').replace(/[\\/:*?"<>|]+/g,' ').trim()||'DAS';
 if(!kirim('kml',new File([sisip(kml(R.ring,PG.rivers),asal)],'batas-otomatis_'+nm+'.kml',{type:'application/vnd.google-earth.kml+xml'}))){say('Isian impor batas DAS tidak ditemukan.');return}
 await new Promise(r=>setTimeout(r,400));
 if(DL.demSave&&R.G.sumber==='web'){await new Promise(r=>setTimeout(r,300));kirim('dem',new File([asc(R)],'dem-global_'+nm+'.asc',{type:'text/plain'}))}
 DL.msg=`Batas otomatis ${g(R.A,2)} km² digunakan sebagai batas DAS.`+((PG.rivers||[]).length?' Tekan Kirim A, L, Lc di bawah agar Parameter DAS ikut berubah.':' Isi luas A di Parameter DAS bila ingin menggunakan luas ini.');setTimeout(pasang,500)}
// Kembali ke sub-DAS impor. Pekerjaan lama tidak menyimpannya: pilih lagi berkas KML/KMZ-nya (isian 1.1 Impor data)
function pakaiImpor(){if(!DL.asal){const e=$('kml');if(e)e.click();return}DL.backup=DL.asal;balik()}
function balik(){const B=DL.backup;if(!B)return;if(B.das&&window.HidroDasOto)HidroDasOto.kembali(B.das);kirim('kml',new File([sisip(kmlLama(B),B.asal)],'batas-sebelumnya.kml',{type:'application/vnd.google-earth.kml+xml'}));DL.backup=null;DL.msg='Batas DAS sebelumnya dikembalikan.';setTimeout(pasang,500)}
async function unduh(){const R=DL.res;if(!R)return;const nm=((PG.pl&&PG.pl.das)||'DAS').replace(/[\\/:*?"<>|]+/g,' ').trim()||'DAS',b=new Blob([kml(R.ring,[])],{type:'application/vnd.google-earth.kml+xml'}),fn='batas-otomatis_'+nm+'.kml';
 try{if(window.HidroSimpan){await HidroSimpan.save({filename:fn,data:b});return}}catch(_){}
 const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}

// ---------- peta Leaflet di kartu Hujan wilayah: lapisan pratinjau + pilih outlet ----------
let lapis=[];
function lfLapis(){if(typeof LF==='undefined'||!LF.map||!window.L)return;lapis.forEach(l=>{try{l.remove()}catch(_){}});lapis=[];const R=DL.res;if(!R)return;
 try{lapis.push(L.polygon(R.ring.map(v=>[v[1],v[0]]),{color:'#dc2626',weight:2.5,fillOpacity:.06}).bindTooltip('Batas DAS otomatis '+g(R.A,2)+' km²',{sticky:true}).addTo(LF.map));lapis.push(L.circleMarker([R.outlet[1],R.outlet[0]],{radius:6,color:'#fff',weight:2,fillColor:'#dc2626',fillOpacity:1}).bindTooltip('Outlet batas otomatis').addTo(LF.map))}catch(_){}}
if(typeof window.lfDraw==='function'){const asli=window.lfDraw;window.lfDraw=function(){const r=asli.apply(this,arguments);try{if(LF.map&&!LF.map.__dl){LF.map.__dl=1;LF.map.on('click',e=>{if(!DL.pick)return;DL.pick=false;DL.lat=+e.latlng.lat.toFixed(5);DL.lon=+e.latlng.lng.toFixed(5);DL.msg='Outlet dipilih dari peta.';const n=$('lfnote');if(n)n.textContent='';pasang();const b=$('delbox');b&&b.scrollIntoView({block:'center'})})}lapis=[];lfLapis()}catch(_){}return r}}

document.addEventListener('change',e=>{const t=e.target;if(!t||!t.id)return;
 if(t.id==='dlLat'||t.id==='dlLon'){DL[t.id==='dlLat'?'lat':'lon']=t.value===''?NaN:+t.value;return}
 if(t.id==='dlSrc'){DL.src=t.value;pasang();return}if(t.id==='dlAmb'){DL.amb=+t.value||0.05;return}if(t.id==='dlJar'){DL.jar=+t.value;return}if(t.id==='dlDem'){DL.demSave=t.checked}});
document.addEventListener('input',e=>{const t=e.target;if(t&&(t.id==='dlLat'||t.id==='dlLon'))DL[t.id==='dlLat'?'lat':'lon']=t.value===''?NaN:+t.value});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-dl]');if(!b)return;const k=b.dataset.dl;
 if(k==='buat')buat();else if((k==='pakai'||k==='bagi')&&impor().length&&!DL.backup&&!DL.asal){DL.tanya=k;pasang();setTimeout(()=>{const t=$('dltanya');if(t){t.querySelector('.pri').focus({preventScroll:true});t.scrollIntoView({block:'center'})}},300)}
 else if(k==='tetap'){DL.tanya='';DL.msg='Sub-DAS impor tetap digunakan.';pasang()}else if(k==='ganti'){const t=DL.tanya;DL.tanya='';if(t==='bagi')bagi();else pakai()}
 else if(k==='pakai')pakai();else if(k==='bagi')bagi();else if(k==='impor')pakaiImpor();else if(k==='balik')balik();else if(k==='kml')unduh();
 else if(k==='sungai'){DL.lat=NaN;DL.lon=NaN;awal();DL.msg=isFinite(DL.lat)?'Outlet diambil dari ujung hilir sungai utama.':'Jaringan sungai belum dapat dibaca.';pasang()}
 else if(k==='peta'){DL.pick=!DL.pick;pasang();if(DL.pick){const m=$('lfmap'),n=$('lfnote');if(n)n.textContent='Ketuk lokasi outlet di peta ini.';if(m)m.scrollIntoView({block:'center',behavior:'smooth'})}}});
let TJ=0;const nanti=()=>{clearTimeout(TJ);TJ=setTimeout(()=>{try{if(!$('delbox'))pasang()}catch(er){console.warn('delineasi',er)}},80)};
const p6=$('p6');if(p6)new MutationObserver(()=>{if(!$('delbox'))nanti()}).observe(p6,{childList:true,subtree:false});
window.HidroDelineasi={bacaAsal,deliniasi,batas,pecah,namai,beri,bagi,kmlBagi,mutu,gridWeb,gridDem,buat,pakai,balik,kml,asc,pasang,state:DL};
nanti();
})();
