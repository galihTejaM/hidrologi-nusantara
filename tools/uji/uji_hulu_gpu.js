// Uji hitungan GPU kartu 10.5 (hulu-gpu.js dan pilihan mesinnya di hulu-kerja.js), dijalankan di Web Worker aslinya dengan WebGPU tiruan (SwiftShader).
// 1. GPU = CPU: kedalaman, laju, waktu tiba, tingkat bahaya, bingkai animasi, luas, debit tiap menit, dan rentang debit, dengan dua ukuran sel dan dengan lebar sungai isian
// 2. pilihan mesin: tanpa WebGPU, GPU mati di tengah jalan, GPU salah hitung, GPU lebih lambat → CPU dengan angka yang sama; GPU lebih cepat → GPU
// 3. penghapusan simpul sungai = penyelesaian langsung (eliminasi Gauss) untuk pohon sungai acak
// Siapkan: python3 -m http.server 8790 -d www   lalu: node tools/uji/uji_hulu_gpu.js
const {chromium}=require('playwright');let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,900))}};
const GPU=['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan'];
// Lembah bercabang miring ke selatan dengan tanggul 6 m, 38 km²; hujan efektif 30, 60, 30 mm
const jalan=(pg,o)=>pg.evaluate(o=>new Promise((ok,no)=>{const nx=240,ny=240,s=1/3600,bb=[120,-1,120+nx*s,-1+ny*s],z=new Float32Array(nx*ny),L=new Uint8Array(9*nx*ny).fill(10),T=(c,r)=>[bb[0]+c*s,bb[3]-r*s];
 for(let r=0;r<ny;r++)for(let c=0;c<nx;c++)z[r*nx+c]=20+(ny-r)*.309+Math.abs(c-119.5)*1.5+40*Math.abs(Math.sin(r/37))*Math.min(1,Math.abs(c-119.5)/60)+(r>118&&r<123?6:0);
 const w=new Worker('js/hulu-kerja.js'),F=[],U=[];w.onerror=e=>no(new Error(e.message));w.onmessage=e=>{const m=e.data;if(m.galat){w.terminate();no(new Error(m.galat))}else if(m.ulang)U.push(F.splice(0).length);else if(m.b)F.push(m.b);else if(m.selesai)w.h=m.selesai;else if(m.rentang){w.terminate();const h=w.h,a=v=>Array.from(v);ok({cara:h.cara,ulang:U,rt:m.rentang,hm:a(h.hm),vm:a(h.vm),tb:a(h.tb),bh:a(h.bh),q:h.q,luas:h.luas,masuk:h.masuk,keluar:h.keluar,sisa:h.sisa,F:F.map(f=>[a(f.d),a(f.v)]),n:h.G.nx*h.G.ny})}};
 w.postMessage({medan:{z,L,nx,ny,k:o.k,bb,batas:[[[T(20,20),T(220,20),T(220,220),T(20,220)]]],keluar:T(119,222)},pe:[30,60,30],q2:60,lebar:o.lebar||0,akhir:6*3600,sel:1800,H:40,gpu:o.gpu})}),o);
const beda=(a,b)=>a.reduce((m,v,i)=>Math.max(m,Math.abs(v-b[i])),0),sama=(a,b)=>({hm:beda(a.hm,b.hm),vm:beda(a.vm,b.vm),tb:beda(a.tb,b.tb),bh:a.bh.filter((v,i)=>v!==b.bh[i]).length,q:beda(a.q.map(v=>v[1]),b.q.map(v=>v[1])),luas:beda(a.luas,b.luas),rt:beda(a.rt,b.rt),d:Math.max(...a.F.map((f,i)=>beda(f[0],b.F[i][0]))),v:a.F.reduce((n,f,i)=>n+f[1].filter((x,j)=>Math.abs(x-b.F[i][1][j])>2).length,0)/a.F.reduce((n,f)=>n+f[1].length,0),F:a.F.length===b.F.length});
(async()=>{const buka=async(args,tambahan='')=>{const br=await chromium.launch({args}),pg=await br.newPage();await pg.route('**/kosong-uji.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));if(tambahan)await br.contexts()[0].route('**/js/hulu-gpu.js',async r=>{const a=await r.fetch();await r.fulfill({response:a,body:await a.text()+'\n'+tambahan})});await pg.goto('http://127.0.0.1:8790/kosong-uji.html');return{pg,tutup:()=>br.close()}};
 console.log('1. GPU = CPU');let {pg,tutup}=await buka(GPU);let C;
 for(const o of[{k:3},{k:2,lebar:25}]){const c=await jalan(pg,o),t=await jalan(pg,{...o,gpu:'selalu'}),b=sama(t,c),qp=Math.max(...c.q.map(v=>v[1]));if(o.k===3)C=c;
  cek(`sel ${o.k}″: mesin GPU dipakai; debit puncak ${qp.toFixed(1)} m³/s, selisih debit terbesar ${b.q.toFixed(4)} m³/s, rentang ${c.rt.map(v=>v.toFixed(0)).join('–')} selisih ${b.rt.toFixed(4)}`,t.cara==='gpu'&&c.cara==='cpu'&&qp>100&&b.q<qp*1e-4&&b.rt<qp*1e-4&&c.rt[0]<c.rt[1],[t.cara,b]);
  cek(`  kedalaman berbeda ≤ ${b.hm} cm, laju ≤ ${b.vm} cm/s, waktu tiba ≤ ${b.tb} menit, tingkat bahaya berbeda di ${b.bh} sel, luas ≤ ${b.luas.toFixed(3)} km²`,b.hm<=1&&b.vm<=2&&b.tb<=1&&b.bh<=2&&b.luas<=.02,b);
  cek(`  ${t.F.length} bingkai animasi sama (kedalaman ±${b.d} dari 255, arah laju beda di ${(b.v*100).toFixed(3)}% titik); neraca air GPU ${((t.masuk-t.keluar-t.sisa)/t.masuk*100).toExponential(1)}%`,b.F&&b.d<=1&&b.v<.001&&Math.abs((t.masuk-t.keluar-t.sisa)/t.masuk)<1e-4,b)}
 console.log('2. Pilihan mesin');const tepat=(t,n)=>cek(n,t.cara==='cpu'&&JSON.stringify({...t,ulang:0})===JSON.stringify({...C,ulang:0}),[t.cara,t.ulang,sama(t,C)]);
 tepat(await jalan(pg,{k:3,gpu:false}),'mode Standar selalu memakai CPU');await tutup();
 ({pg,tutup}=await buka([]));tepat(await jalan(pg,{k:3,gpu:true}),'perangkat tanpa WebGPU: CPU, angka sama');await tutup();
 const G='const A_=HidroHuluGpu.Genangan;';
 ({pg,tutup}=await buka(GPU,G+'HidroHuluGpu.Genangan=async(a,...p)=>{const S=await A_(a,...p),m=S.maju;let n=0;S.maju=async t=>{if(++n===5)a.dev.destroy();return m(t)};return S};'));
 const m=await jalan(pg,{k:3,gpu:'selalu'});tepat(m,`GPU mati sesudah ${m.ulang[0]} bingkai: diulang dari awal dengan CPU, angka sama dan bingkai tidak dobel`);cek('  bingkai dari GPU dibuang satu kali',m.ulang.length===1&&m.ulang[0]===4,m.ulang);await tutup();
 // mesin CPU dibuat 3 detik lebih lambat supaya GPU pasti menang waktu
 const lambat='{const h=HidroHuluMesin.hujan;HidroHuluMesin.hujan=(...a)=>{const A=h(...a),m=A.maju;A.maju=t=>{const s=performance.now();while(performance.now()-s<3000);return m(t)};return A}}';
 ({pg,tutup}=await buka(GPU,lambat));let t=await jalan(pg,{k:3,gpu:true});cek('GPU lebih cepat di adu singkat: GPU dipakai',t.cara==='gpu',t.cara);await tutup();
 ({pg,tutup}=await buka(GPU,'const K_=HidroHuluMesin.hujan;HidroHuluMesin.hujan=(S,p)=>{const A=K_(S,p),m=A.maju;A.maju=t=>{m(t);if(t===3600&&p.length===1){const s=Date.now();while(Date.now()-s<3000);S.h[S.h.findIndex(v=>v>.001)]+=.002}};return A};'));
 tepat(await jalan(pg,{k:3,gpu:true}),'kedalaman GPU berbeda 2 mm dari CPU di adu singkat: GPU tidak dipakai walau lebih cepat');await tutup();
 console.log('3. Persamaan muka air sungai');({pg,tutup}=await buka([]));
 const e=await pg.evaluate(async()=>{const kode=await(await fetch('js/hulu-gpu.js')).text();(0,eval)(kode);let e=0,put=0;let b=7;const acak=()=>(b=(b*16807)%2147483647)/2147483647;
  for(let u=0;u<30;u++){const n=20+u*12,hl=Array.from({length:n},(_,a)=>a===n-1?-1:a+1+Math.floor(acak()**3*Math.min(n-a-1,40))),J=HidroHuluGpu.jadwal(hl,u%2?0:48),W=new Float64Array(J.nw+1),x=new Float64Array(n),y=new Float64Array(n),M=hl.map(()=>new Float64Array(n+1)),l=hl.map(()=>10+acak()*90),r=hl.map(()=>acak()-.5);put=Math.max(put,J.maju.length);
   for(let a=0;a<n-1;a++){const w=acak()*500,h=hl[a];W[a]=w;M[a][a]+=w+l[a];M[a][n]=r[a];if(hl[h]>=0){M[h][h]+=w;M[a][h]-=w;M[h][a]-=w}x[a]=l[a]+(hl[h]<0?w:0);y[a]=r[a]}x[n-1]=1;M[n-1][n-1]=1;
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const f=M[j][i]/M[i][i];if(f)for(let k=i;k<=n;k++)M[j][k]-=f*M[i][k]}const s=new Float64Array(n);for(let i=n-1;i>=0;i--){let v=M[i][n];for(let k=i+1;k<n;k++)v-=M[i][k]*s[k];s[i]=v/M[i][i]}
   const O=J.op,maju=([o,m])=>{for(let k=0;k<m;k++){const[g,c,d]=O.subarray(o+3*k,o+3*k+3);if(!c){const v=O[d],p=W[O[d+1]],q=W[O[d+2]];W[g]=p*q/(x[v]+p+q);continue}for(let q=0;q<c;q++){const v=O[d+3*q],p=W[O[d+3*q+1]],f=p/(x[v]+p+W[O[d+3*q+2]]);x[g]+=f*x[v];y[g]+=f*y[v]}}},mundur=([o,m])=>{for(let k=0;k<m;k++){const[v,p,c,q,d]=O.subarray(o+5*k,o+5*k+5);y[v]=(y[v]+W[p]*y[c]+W[q]*y[d])/(x[v]+W[p]+W[q])}};
   J.maju.forEach(maju);maju(J.ekor.slice(0,2));mundur(J.ekor.slice(2));J.mundur.forEach(mundur);for(let a=0;a<n-1;a++)e=Math.max(e,Math.abs(y[a]-s[a]))}return{e,put}});
 cek(`30 pohon sungai acak (20–368 simpul, paling banyak ${e.put} putaran) = eliminasi Gauss, selisih terbesar ${e.e.toExponential(1)} m`,e.e<1e-9,e);await tutup();
 console.log(`\n${ok} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})().catch(e=>{console.error(e);process.exit(1)});
