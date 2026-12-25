// ===== Mesin banjir 2D di hulu bendungan dengan chip grafis (WebGPU; tanpa DOM, dimuat Web Worker hulu-kerja.js hanya untuk mode Performa tinggi) =====
// Rumus, urutan, dan langkah waktunya sama dengan hulu-mesin.js + tools/wasm/hulu-inti.c; bila salah satu diubah, yang lain wajib ikut (dijaga uji_hulu_gpu):
// Bates dkk. (2010, J. Hydrol. 387) untuk lereng dan bantaran, Neal dkk. (2012, WRR 48) untuk sungai di dalam sel, Jarrett (1984) untuk kekasaran sungai.
// Yang berbeda hanya cara menyelesaikan persamaan muka air sungai: CPU menyapu pohon sungai simpul demi simpul, di sini banyak simpul dihapus sekaligus (lihat jadwal()).
(function(akar){'use strict';
const G=9.81,NMIN=.04,KS=8,TUNGGU=20000;// kotak kerja 8 × 8 sel; GPU yang tidak menjawab selama 20 detik dianggap gagal
const f=v=>{const s=String(Math.fround(v));return /[.e]/.test(s)?s:s+'.0'};// angka JavaScript → tetapan f32 WGSL
// ak3 = akar pangkat tiga, cara yang sama dengan inti WebAssembly
const UMUM=`const G=9.81;const HM=1e-3;
fn ak3(x:f32)->f32{let i=i32(f32(bitcast<i32>(x))*0.33333333)+709921077;var y=bitcast<f32>(i);y=(2.0*y+x/(y*y))*0.33333333;return (2.0*y+x/(y*y))*0.33333333;}
struct Ruas{ci:u32,hl:i32,c0:u32,c1:u32,L:f32,w:f32,zc:f32,D:f32,vb:f32,ao:f32,ks:f32,x:f32};`;
// kendali waktu (64 byte). mk = kedalaman terbesar di lereng pada langkah terakhir, disimpan sebagai bit f32: untuk nilai positif urutannya sama dengan bilangan bulat
const kendali=mk=>`struct Kendali{jalan:u32,menit:u32,sampai:u32,langkah:u32,tl:f32,dt:f32,hujan:f32,kel:f32,ganti:u32,catat:u32,t:f32,mk:${mk},a:u32,b:u32,c:u32,d:u32};`;
const BACA=kendali('u32')+'@group(0) @binding(0) var<storage,read> P:Kendali;',TULIS=kendali('atomic<u32>')+'@group(0) @binding(0) var<storage,read_write> P:Kendali;';
const ikat=L=>L.map(([n,t,rw],i)=>`@group(0) @binding(${i+1}) var<storage,${rw?'read_write':'read'}> ${n}:array<${t}>;`).join('');

// ---------- jadwal penghapusan simpul sungai ----------
// Persamaan muka air sungai bercabang seperti pohon. Tiap putaran memilih simpul bertetangga paling banyak dua yang tidak bersebelahan; menghapusnya memindahkan pengaruhnya
// ke tetangganya dan, bila tetangganya dua, menghubungkan keduanya dengan ruas pengganti. Simpul satu putaran dikerjakan serentak; bila sisanya ≤ ekor, dikerjakan berurutan.
// op berisi baris maju [tujuan, n, letak] dengan isi n × [simpul, W ke tujuan, W lainnya] (n = 0: ruas pengganti), dan baris mundur [simpul, W1, tetangga 1, W2, tetangga 2]
function jadwal(hl,ekor=48){const na=hl.length,T=Array.from({length:na},()=>new Map()),NOL=-1,put=[];let nw=na,sisa=[];
 for(let a=0;a<na;a++){const b=hl[a];if(b<0)continue;sisa.push(a);if(hl[b]>=0){T[a].set(b,a);T[b].set(a,a)}}// titik keluar bermuka air tetap, jadi tidak ikut
 while(sisa.length){const tanda=new Uint8Array(na),pilih=[],lagi=[];for(const v of sisa)if(T[v].size<=2&&!tanda[v]){pilih.push(v);for(const u of T[v].keys())tanda[u]=1}else lagi.push(v);
  const tuju=new Map(),baru=[],mundur=[],kirim=(p,isi)=>{if(!tuju.has(p))tuju.set(p,[]);tuju.get(p).push(isi)};
  for(const v of pilih){const E=[...T[v]],[p,w1]=E[0]||[v,NOL],[s,w2]=E[1]||[v,NOL];mundur.push([v,w1,p,w2,s]);if(E.length){kirim(p,[v,w1,w2]);T[p].delete(v)}if(E.length>1){kirim(s,[v,w2,w1]);T[s].delete(v);baru.push([nw,v,w1,w2]);T[p].set(s,nw);T[s].set(p,nw);nw++}}
  put.push({tuju,baru,mundur,awal:sisa.length});sisa=lagi}
 const op=[],w=x=>x===NOL?nw:x;let k=put.findIndex(q=>q.awal<=ekor);if(k<0)k=put.length;// W[nw] selalu nol
 const susunMaju=Q=>{const o=op.length,L=Q.flatMap(q=>[...[...q.tuju].map(([g,C])=>[g,C.length,C.flatMap(c=>[c[0],w(c[1]),w(c[2])])]),...q.baru.map(([g,v,a,b])=>[g,0,[v,w(a),w(b)]])]);for(const l of L)op.push(l[0],l[1],0);L.forEach((l,i)=>{op[o+3*i+2]=op.length;op.push(...l[2])});return[o,L.length]},
  susunMundur=Q=>{const o=op.length,L=Q.flatMap(q=>q.mundur);for(const m of L)op.push(m[0],w(m[1]),m[2],w(m[3]),m[4]);return[o,L.length]};
 const maju=put.slice(0,k).map(q=>susunMaju([q])).filter(b=>b[1]),akhir=[...susunMaju(put.slice(k)),...susunMundur(put.slice(k).reverse())],mundur=put.slice(0,k).reverse().map(q=>susunMundur([q]));
 return{op:Uint32Array.from(op),nw,maju,ekor:akhir,mundur}}

// alat = hasil siap(); p sama dengan HidroHuluMesin.Genangan (nx, ny, dx, dy, z, n, das, sungai, kn, alfa); pe = hujan efektif mm tiap jam; akhir = detik
async function Genangan(alat,p,pe,akhir){const dev=alat.dev,U=p.sungai,{nx,ny,dx,dy}=p,N0=nx*ny,X=nx+2,N=X*(ny+2),A=dx*dy,na=U.i.length,al=p.alfa||.5,kn=p.kn||1,B=GPUBufferUsage;
 const semua=[],buat=(d,u=0)=>{const larik=typeof d!=='number',b=dev.createBuffer({size:Math.max(16,(larik?d.byteLength:d)+3&~3),usage:B.STORAGE|B.COPY_DST|B.COPY_SRC|u,mappedAtCreation:larik});if(larik){new Uint8Array(b.getMappedRange()).set(new Uint8Array(d.buffer,d.byteOffset,d.byteLength));b.unmap()}semua.push(b);return b};
 // ---------- sel: kisi diberi satu baris dan kolom pengaman di sekelilingnya ----------
 const ke=i=>((i/nx|0)+1)*X+i%nx+1,st=new Float32Array(N*4),sd=new Float32Array(N).fill(-1);let sel=0;for(let i=0;i<N;i++)st[i*4]=1e6;
 for(let i=0;i<N0;i++){const j=ke(i)*4;st[j]=p.z[i];st[j+1]=(p.n[i]*kn)**2;st[j+2]=st[j+3]=1;sel+=p.das[i]}// st = elevasi, n², bagian sisi barat dan utara yang bukan sungai
 for(let r=0;r<ny;r++){let a=nx,b=-1;for(let c=0;c<nx;c++)if(p.das[r*nx+c]){if(a===nx)a=c;b=c}for(let c=a;c<=b;c++)sd[ke(r*nx+c)]=p.das[r*nx+c]}// sd = −1 tidak dihitung, 0–1 bagian yang kena hujan, +2 sel sungai
 // ---------- simpul sungai ----------
 const rb=new ArrayBuffer(na*48),rf=new Float32Array(rb),ru=new Uint32Array(rb),ri=new Int32Array(rb),anak=Array.from({length:na},()=>[]),daf=[];for(let a=0;a<na;a++)if(U.h[a]>=0)anak[U.h[a]].push(a);
 for(let a=0;a<na;a++){const i=ke(U.i[a]),w=U.w[a],L=U.L[a],D=U.D[a],o=a*12;ru[o]=i;ri[o+1]=U.h[a];ru[o+2]=daf.length;daf.push(...anak[a]);ru[o+3]=daf.length;rf.set([L,w,st[i*4]-D,D,w*L*D,Math.max(A,w*L),U.n||.32*Math.pow(Math.min(.09,Math.max(.002,U.s[a])),.38)],o+4);sd[i]+=2;
  if(U.h[a]<0)continue;const j=ke(U.i[U.h[a]]),d=j-i,sisa=q=>Math.max(0,1-w/q);if(d===-1)st[i*4+2]=sisa(dy);else if(d===1)st[j*4+2]=sisa(dy);else if(d===-X)st[i*4+3]=sisa(dx);else if(d===X)st[j*4+3]=sisa(dx)}
 const J=jadwal(U.h),kt=[];for(let r=0;r<ny+2;r+=KS)for(let c=0;c<X;c+=KS){let ada=false;for(let y=r;y<Math.min(ny+2,r+KS)&&!ada;y++)for(let x=c;x<Math.min(X,c+KS);x++)if(sd[y*X+x]>=0){ada=true;break}if(ada)kt.push(r*X+c)}
 const rec0=new Float32Array(N*4);for(let i=3;i<N*4;i+=4)rec0[i]=-1;
 const bP=buat(64),bSt=buat(st),bSd=buat(sd),bH=buat(N*4),bQ=buat(N*8),bA=buat(N*8),bR=buat(N*4),bRec=buat(rec0),bK=buat(Uint32Array.from(kt)),bPe=buat(Float32Array.from(pe,v=>v/3.6e6)),bKel=buat(4*(Math.ceil(akhir/60)+2)),
  bRs=buat(new Uint8Array(rb)),bC=buat(Uint32Array.from(daf.length?daf:[0])),bT=buat(Float32Array.from({length:258},(_,i)=>U.n?1:Math.pow(.15+i/256*1.95,-.16))),bV=buat(na*8),bE=buat(na*8),bQC=buat(na*8),bQs=buat(na*4),bX=buat(na*8),bW=buat(J.nw*4+4),bOp=buat(J.op);
 // ---------- program ----------
 const pip=[],tambah=async(nama,kode,L,n)=>{const pl=await dev.createComputePipelineAsync({label:nama,layout:'auto',compute:{module:dev.createShaderModule({label:nama,code:UMUM+kode}),entryPoint:'main'}});
  // n = banyak kelompok kerja, atau daftar {b: tetapan, n} untuk program yang dijalankan beberapa putaran
  pip.push({pl,g:(Array.isArray(n)?n:[{n}]).map(u=>({n:u.n,bg:dev.createBindGroup({layout:pl.getBindGroupLayout(0),entries:[...L,...(u.b?[u.b]:[])].map((buffer,binding)=>({binding,resource:{buffer}}))})}))})};
 const SAH=`if((i%${X}u)<l.x||i>=${N}u){`,KOTAK=`@compute @workgroup_size(${KS},${KS}) fn main(@builtin(workgroup_id) wg:vec3u,@builtin(local_invocation_id) l:vec3u){if(P.jalan==0u){return;}let i=kotak[wg.x]+l.y*${X}u+l.x;${SAH}return;}let s=sd[i];if(s<0.0){return;}`,
  SIMPUL=`@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) gi:vec3u){let a=gi.x;if(P.jalan==0u||a>=${na}u){return;}let r=rs[a];`,nk=kt.length,ns=Math.ceil(na/64),kx=`(P.dt/${f(dx)})`,ky=`(P.dt/${f(dy)})`;
 const sk=['kotak','u32'],sst=['st','vec4f'],ssd=['sd','f32'],rs=['rs','Ruas'],san=['anak','u32'];
 // waktu: menutup langkah lalu, memilih dt ≤ α·dx/√(g·h), dan berhenti tepat di tiap menit; debit keluar dijumlahkan per menit
 await tambah('waktu',TULIS+ikat([['pe','f32'],['kel','f32',1]])+`@compute @workgroup_size(1) fn main(){var mk=0.0;if(P.jalan==1u){P.tl+=P.dt;if(P.ganti==1u){kel[P.menit]=P.kel;P.kel=0.0;P.menit++;P.tl=0.0;}}
  if(P.menit>=P.sampai){P.jalan=0u;P.dt=0.0;return;}mk=bitcast<f32>(atomicLoad(&P.mk));P.jalan=1u;atomicStore(&P.mk,0u);
  var dt=min(20.0,${f(al*Math.min(dx,dy))}/sqrt(G*max(mk*1.05,0.5)));P.ganti=0u;if(P.tl+dt>=60.0-1e-4){dt=60.0-P.tl;P.ganti=1u;}
  P.dt=dt;P.langkah++;P.catat=select(0u,1u,P.langkah%8u==0u||P.ganti==1u);P.t=f32(P.menit)*60.0+P.tl+dt;let j=P.menit/60u;P.hujan=0.0;if(j<${pe.length}u){P.hujan=pe[j]*dt;}}`,[bP,bPe,bKel],1);
 // debit di sisi barat dan utara tiap sel, gesekan implisit penuh
 await tambah('sisi',BACA+ikat([sk,sst,ssd,['h','f32'],['q','vec2f'],['A','vec2f',1]])+`fn sisi(i:u32,j:u32,q:f32,g:f32)->f32{let a=st[i];let b=st[j];let hi=h[i];let hj=h[j];if(hi<=0.0&&hj<=0.0){return 0.0;}let ei=a.x+hi;let ej=b.x+hj;let hf=max(ei,ej)-max(a.x,b.x);if(hf<=HM){return 0.0;}
  let v=q-g*hf*(ei-ej);let m=hf*sqrt(G*hf);let w=clamp(2.0*v/(1.0+sqrt(1.0+2.0*G*P.dt*(a.y+b.y)*abs(v)/(hf*hf*ak3(hf)))),-m,m);return select(0.0,w,select(hi,hj,w>0.0)>0.0);}
  ${KOTAK}A[i]=vec2f(sisi(i,i-1u,q[i].x,G*${kx}),sisi(i,i-${X}u,q[i].y,G*${ky}));}`,[bP,bK,bSt,bSd,bH,bQ,bA],nk);
 // air yang keluar dari satu sel tidak boleh melebihi isinya
 await tambah('batas',BACA+ikat([sk,sst,ssd,['h','f32'],['A','vec2f'],['R','f32',1]])+`${KOTAK}let a=A[i];let c=st[i];let k=(max(-a.x,0.0)*c.z+max(A[i+1u].x,0.0)*st[i+1u].z)*${kx}+(max(-a.y,0.0)*c.w+max(A[i+${X}u].y,0.0)*st[i+${X}u].w)*${ky};R[i]=min(1.0,h[i]*0.999999/max(k,1e-20));}`,[bP,bK,bSt,bSd,bH,bA,bR],nk);
 // kedalaman baru; yang terbesar dikumpulkan per kotak dulu supaya tidak berebut satu alamat
 await tambah('isi',TULIS+ikat([sk,sst,ssd,['A','vec2f'],['R','f32'],['h','f32',1],['q','vec2f',1]])+`var<workgroup> mw:atomic<u32>;
  fn isi(i:u32,l:vec3u)->f32{${SAH}return 0.0;}let s=sd[i];if(s<0.0||P.jalan==0u){return 0.0;}let a=A[i];let t=A[i+1u].x;let b=A[i+${X}u].y;let k=R[i];let c=st[i];
   let w=a.x*select(k,R[i-1u],a.x>0.0);let n=a.y*select(k,R[i-${X}u],a.y>0.0);let e=t*select(R[i+1u],k,t>0.0);let u=b*select(R[i+${X}u],k,b>0.0);
   let d=max(0.0,h[i]+(w*c.z-e*st[i+1u].z)*${kx}+(n*c.w-u*st[i+${X}u].w)*${ky}+P.hujan*select(s,s-2.0,s>=2.0));h[i]=d;q[i]=vec2f(w,n);return d;}
  @compute @workgroup_size(${KS},${KS}) fn main(@builtin(workgroup_id) wg:vec3u,@builtin(local_invocation_id) l:vec3u,@builtin(local_invocation_index) li:u32){atomicMax(&mw,bitcast<u32>(isi(kotak[wg.x]+l.y*${X}u+l.x,l)));workgroupBarrier();if(li==0u){atomicMax(&P.mk,atomicLoad(&mw));}}`,[bP,bK,bSt,bSd,bA,bR,bH,bQ],nk);
 // ---------- sungai, muka air implisit ----------
 // V = (volume, kedalaman di atas tebing sesudah langkah lalu), E = (muka air, luas permukaan), QC = (debit, kepekaannya terhadap beda muka air)
 await tambah('sungai-isi',BACA+ikat([rs,['h','f32'],['V','vec2f',1],['E','vec2f',1]])+`${SIMPUL}let v=max(0.0,V[a].x+(h[r.ci]-V[a].y)*${f(A)});V[a].x=v;let l=r.w*r.L;if(v<=r.vb){E[a]=vec2f(r.zc+v/l,l);}else{E[a]=vec2f(r.zc+r.D+(v-r.vb)/r.ao,r.ao);}}`,[bP,bRs,bH,bV,bE],ns);
 await tambah('sungai-debit',BACA+ikat([rs,['E','vec2f'],['T','f32'],['Qs','f32'],['QC','vec2f',1]])+`${SIMPUL}QC[a]=vec2f(0.0);if(r.hl<0){return;}let b=rs[r.hl];let ea=E[a].x;let eb=E[r.hl].x;let hf=max(ea,eb)-max(r.zc,b.zc);if(hf<=HM){return;}
  let l=(r.w+b.w)*0.5;let S=l*hf;let R=S/(l+2.0*min(hf,max(r.D,0.0)));let x=(min(2.1,max(0.15,R))-0.15)*131.2820513;let k=min(u32(x),255u);let n=max(${f(NMIN)},r.ks*(T[k]+(T[k+1u]-T[k])*(x-f32(k))))*${f(kn)};
  let c=G*S*P.dt/r.L;let v=Qs[a]-c*(eb-ea);let B=2.0/(1.0+sqrt(1.0+4.0*G*P.dt*n*n*abs(v)/(S*R*ak3(R))));QC[a]=vec2f(v*B,c*B);}`,[bP,bRs,bE,bT,bQs,bQC],ns);
 // persamaan kenaikan muka air: x = (luas + W ke titik keluar, ruas kanan), W = dt·C; diagonal = x.x + jumlah W di sekelilingnya, jadi tidak ada pengurangan dua bilangan besar
 await tambah('sungai-susun',BACA+ikat([rs,san,['E','vec2f'],['QC','vec2f'],['x','vec2f',1],['W','f32',1]])+`${SIMPUL}if(r.hl<0){x[a]=vec2f(1.0,0.0);W[a]=0.0;return;}let w=P.dt*QC[a].y;W[a]=w;var s=E[a].y;if(rs[r.hl].hl<0){s+=w;}var b=-P.dt*QC[a].x;for(var k=r.c0;k<r.c1;k++){b+=P.dt*QC[anak[k]].x;}x[a]=vec2f(s,b);}`,[bP,bRs,bC,bE,bQC,bX,bW],ns);
 const HAPUS=BACA+ikat([['op','u32'],['x','vec2f',1],['W','f32',1]])+`@group(0) @binding(4) var<uniform> u:vec4u;
  fn maju(o:u32){let g=op[o];let n=op[o+1u];let c=op[o+2u];if(n==0u){let v=op[c];let a=W[op[c+1u]];let b=W[op[c+2u]];W[g]=a*b/(x[v].x+a+b);return;}var y=x[g];for(var k=0u;k<n;k++){let d=c+3u*k;let v=op[d];let a=W[op[d+1u]];y+=a/(x[v].x+a+W[op[d+2u]])*x[v];}x[g]=y;}
  fn mundur(o:u32){let v=op[o];let a=W[op[o+1u]];let b=W[op[o+3u]];x[v].y=(x[v].y+a*x[op[o+2u]].y+b*x[op[o+4u]].y)/(x[v].x+a+b);}`,PUT='@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) gi:vec3u){if(P.jalan==0u||gi.x>=u.y){return;}',
  put=L=>L.map(([o,n])=>({b:buat(Uint32Array.of(o,n,0,0),B.UNIFORM),n:Math.ceil(n/64)})),Lh=[bP,bOp,bX,bW];
 if(J.maju.length)await tambah('sungai-maju',HAPUS+PUT+'maju(u.x+3u*gi.x);}',Lh,put(J.maju));
 await tambah('sungai-ekor',HAPUS+'@compute @workgroup_size(1) fn main(){if(P.jalan==0u){return;}for(var k=0u;k<u.y;k++){maju(u.x+3u*k);}for(var k=0u;k<u.w;k++){mundur(u.z+5u*k);}}',Lh,[{b:buat(Uint32Array.from(J.ekor),B.UNIFORM),n:1}]);
 if(J.mundur.length)await tambah('sungai-mundur',HAPUS+PUT+'mundur(u.x+5u*gi.x);}',Lh,put(J.mundur));
 // debit akhir, dibatasi laju kritis dan isi sungainya
 await tambah('sungai-jepit',BACA+ikat([rs,['V','vec2f'],['E','vec2f'],['x','vec2f'],['QC','vec2f',1]])+`${SIMPUL}if(r.hl<0||QC[a].y<=0.0){return;}let b=rs[r.hl];let hf=max(E[a].x,E[r.hl].x)-max(r.zc,b.zc);let m=(r.w+b.w)*0.5*hf*sqrt(G*hf);let xb=select(x[r.hl].y,0.0,b.hl<0);
  var q=clamp(QC[a].x+QC[a].y*(x[a].y-xb),-m,m);if(select(V[r.hl].x,V[a].x,q>0.0)<=0.0){q=0.0;}QC[a].x=q;}`,[bP,bRs,bV,bE,bX,bQC],ns);
 await tambah('sungai-batas',BACA+ikat([rs,san,['V','vec2f'],['QC','vec2f'],['x','vec2f',1]])+`${SIMPUL}var o=max(QC[a].x,0.0);for(var k=r.c0;k<r.c1;k++){o+=max(-QC[anak[k]].x,0.0);}x[a].x=min(1.0,V[a].x*0.999999/max(o*P.dt,1e-12));}`,[bP,bRs,bC,bV,bQC,bX],ns);
 await tambah('sungai-alir',TULIS+ikat([rs,san,['QC','vec2f'],['x','vec2f'],['V','vec2f',1],['Qs','f32',1],['h','f32',1]])+`${SIMPUL}let c=x[a].x;var v=V[a].x;for(var k=r.c0;k<r.c1;k++){let j=anak[k];let q=QC[j].x;v+=P.dt*q*select(c,x[j].x,q>0.0);}
  if(r.hl<0){Qs[a]=0.0;P.kel+=v;v=0.0;}else{let q=QC[a].x*select(x[r.hl].x,c,QC[a].x>0.0);Qs[a]=q;v-=P.dt*q;}let d=select(0.0,(v-r.vb)/r.ao,v>r.vb);h[r.ci]=d;V[a]=vec2f(v,d);}`,[bP,bRs,bC,bQC,bX,bV,bQs,bH],ns);
 // ---------- catatan: rec = (kedalaman, kuadrat laju, kuadrat h·v terbesar, waktu tiba) ----------
 const REC='c.x=max(c.x,d);if(d>=0.1){if(c.w<0.0){c.w=P.t;}c.y=max(c.y,s);c.z=max(c.z,s*d*d);}';
 await tambah('catat',BACA+ikat([sk,ssd,['h','f32'],['q','vec2f'],['rec','vec4f',1]])+KOTAK.replace('P.jalan==0u','P.jalan==0u||P.catat==0u').replace('let s=sd[i];if(s<0.0)','if(sd[i]<0.0||sd[i]>=2.0)')+`let d=h[i];if(d<=0.0){return;}var c=rec[i];var s=0.0;if(d>=0.1){let u=(q[i].x+q[i+1u].x)*0.5/d;let v=(q[i].y+q[i+${X}u].y)*0.5/d;s=u*u+v*v;}${REC}rec[i]=c;}`,[bP,bK,bSd,bH,bQ,bRec],nk);
 await tambah('sungai-catat',BACA+ikat([rs,['V','vec2f'],['E','vec2f'],['Qs','f32'],['rec','vec4f',1]])+`${SIMPUL}if(P.catat==0u){return;}let v=V[a].x;let d=select(r.D+V[a].y,v/(r.w*r.L),v<=r.vb);var s=0.0;if(r.hl>=0){let b=rs[r.hl];let hf=max(E[a].x,E[r.hl].x)-max(r.zc,b.zc);if(hf>0.02){s=abs(Qs[a])/((r.w+b.w)*0.5*hf);}}s=s*s;var c=rec[r.ci];${REC}rec[r.ci]=c;}`,[bP,bRs,bV,bE,bQs,bRec],ns);
 // ---------- menjalankan: dua kiriman bergantian supaya GPU tidak menganggur; besar kiriman diatur agar selesai ±30 ms ----------
 const st3=[0,1,2].map(()=>dev.createBuffer({size:64,usage:B.COPY_DST|B.MAP_READ})),S={t:0,langkah:0,q:[]};let menit=0,dt=1,isi=16,habis=0;semua.push(...st3);
 const tunggu=j=>{let w;return Promise.race([j,new Promise((_,no)=>{w=setTimeout(()=>no(new Error('GPU tidak menjawab')),TUNGGU)})]).finally(()=>clearTimeout(w)).then(v=>{if(alat.salah)throw new Error(alat.salah);return v})};
 const status=async s=>{await s.mapAsync(GPUMapMode.READ);const b=s.getMappedRange().slice(0);s.unmap();const u=new Uint32Array(b),v=new Float32Array(b);return{jalan:u[0],menit:u[1],langkah:u[3],tl:v[4],dt:v[5]}};
 const kirim=(n,s)=>{const e=dev.createCommandEncoder(),c=e.beginComputePass();for(let k=0;k<n;k++)for(const q of pip){c.setPipeline(q.pl);for(const g of q.g){c.setBindGroup(0,g.bg);c.dispatchWorkgroups(g.n)}}c.end();e.copyBufferToBuffer(bP,0,s,0,64);dev.queue.submit([e.finish()]);const j=status(s);j.catch(()=>{});return j};
 S.maju=async detik=>{const sampai=Math.round(detik/60);if(sampai<=menit)return;dev.queue.writeBuffer(bP,8,Uint32Array.of(sampai));const antre=[];let sisa=(sampai-menit)*60/Math.max(.05,dt),k=0;
  for(;;){while(antre.length<2&&(sisa>0||!antre.length)){const penuh=Math.round(isi),n=Math.min(penuh,Math.ceil(Math.max(1,sisa))+2);sisa-=n;antre.push({n,penuh:n===penuh,t:performance.now(),j:kirim(n,st3[k++%3])})}
   const a=antre.shift(),r=await tunggu(a.j),kini=performance.now(),ms=kini-Math.max(a.t,habis);habis=kini;if(r.jalan&&a.penuh)isi=Math.max(4,Math.min(1024,isi*Math.max(.5,Math.min(2,30/Math.max(1,ms)))));
   S.langkah=r.langkah;menit=r.menit;if(r.dt)dt=r.dt;if(!r.jalan)break;sisa=((sampai-menit)*60-r.tl)/Math.max(.05,dt)-antre.reduce((x,y)=>x+y.n,0)}
  for(const a of antre)await tunggu(a.j);S.t=menit*60};
 const baca=async L=>{const o=L.map(b=>dev.createBuffer({size:b.size,usage:B.COPY_DST|B.MAP_READ})),e=dev.createCommandEncoder();L.forEach((b,i)=>e.copyBufferToBuffer(b,0,o[i],0,b.size));dev.queue.submit([e.finish()]);
  try{await tunggu(Promise.all(o.map(b=>b.mapAsync(GPUMapMode.READ))));return o.map(b=>new Float32Array(b.getMappedRange().slice(0)))}finally{for(const b of o)b.destroy()}};
 const lepas=(a,m=1,o=0,lebih=0)=>{const r=new Float32Array(N0+lebih);for(let y=0,i=0;y<ny;y++)for(let x=0,j=((y+1)*X+1)*m+o;x<nx;x++,i++,j+=m)r[i]=a[j];return r};
 const adaAlur=new Uint8Array(N0);for(const i of U.i)adaAlur[i]=1;
 // keadaan saat ini dalam bentuk yang sama dengan mesin CPU: b = kedalaman di atas tebing, h = kedalaman tampil (di sungai dari dasarnya)
 async function kini(){const[a,q,V,E,Q]=await baca([bH,bQ,bV,bE,bQs]),b=lepas(a),h=b.slice(),vb=k=>U.w[k]*U.L[k]*U.D[k];let vol=0;for(let k=0;k<na;k++){const v=V[2*k];vol+=v;h[U.i[k]]=v<=vb(k)?v/(U.w[k]*U.L[k]):U.D[k]+V[2*k+1]}for(let i=0;i<N0;i++)if(!adaAlur[i])vol+=b[i]*A;
  const zc=k=>rf[k*12+6],laju=k=>{const c=U.h[k];if(c<0)return 0;const d=Math.max(E[2*k],E[2*c])-Math.max(zc(k),zc(c));return d>.02?Math.abs(Q[k])/((U.w[k]+U.w[c])/2*d):0};
  return{vol,h,b,qx:lepas(q,2,0,1),qy:lepas(q,2,1,nx),Q,laju}}
 S.kedalaman=async()=>(await kini()).h;S.bingkai=async H=>akar.HidroHuluMesin.bingkai({nx,ny,dx,dy,sungai:U,adaAlur,...await kini()},H);
 // debit tiap menit (m³/s), catatan terbesar, dan neraca air
 S.debit=async()=>{const[k]=await baca([bKel]);return Array.from(k.subarray(0,menit),v=>v/60)};
 S.hasil=async()=>{const[[r],q,{vol}]=[await baca([bRec]),await S.debit(),await kini()];let masuk=0;for(let m=0;m<menit;m++)masuk+=(pe[m/60|0]||0)/6e4*sel*A;return{hm:lepas(r,4),vm:lepas(r,4,1),bm:lepas(r,4,2),tiba:lepas(r,4,3),q,masuk,keluar:q.reduce((a,b)=>a+b*60,0),sisa:vol}};
 S.tutup=()=>{for(const b of semua)b.destroy()};return S}

// ---------- GPU perangkat; null bila tidak ada ----------
async function siap(){if(typeof navigator==='undefined'||!navigator.gpu)return null;const a=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});if(!a)return null;const alat={dev:await a.requestDevice(),salah:''};
 alat.dev.addEventListener('uncapturederror',e=>{alat.salah=alat.salah||e.error.message});alat.dev.lost.then(e=>{alat.salah=alat.salah||'GPU berhenti: '+e.message});return alat}
// ---------- adu singkat ----------
// Kedua mesin menghitung hujan 20 mm/jam selama 1 jam di DAS yang sama; 40 menit terakhir, saat lereng sudah basah, diukur waktunya.
// true hanya bila GPU lebih cepat dan semua kedalamannya sama dengan CPU (selisih < 1 mm), jadi GPU yang salah hitung tidak pernah dipakai.
async function menang(alat,p,wasm){const X=akar.HidroHuluMesin,pe=[20],S=await Genangan(alat,p,pe,3600);
 try{await S.maju(1200);let t=performance.now();await S.maju(3600);const gpu=performance.now()-t,C=X.Genangan({...p,wasm}),A=X.hujan(C,pe);A.maju(1200);t=performance.now();A.maju(3600);const cpu=performance.now()-t,h=await S.kedalaman();
  return gpu<cpu&&h.every((v,i)=>Math.abs(v-C.h[i])<1e-3)}finally{S.tutup()}}
akar.HidroHuluGpu={Genangan,siap,menang,jadwal};
})(self);
