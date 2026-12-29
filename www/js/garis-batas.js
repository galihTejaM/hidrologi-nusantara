// ===== Garis batas masuk dan keluar sungai untuk genangan 2D (tanpa DOM; dipakai genangan-medan.js, genangan-mesin.js, kartu 10.4, dan uji Node) =====
// Garis masuk: hidrograf dibagi sepanjang garis menurut daya alirnya (Manning, K = L·h^(5/3)/n); di hulu garis tidak ada hitungan.
// Garis keluar: hitungan sungai berakhir di sana. Muka airnya mengikuti kedalaman normal (kemiringan muka air = kemiringan sungai, Chow, 1959) atau muka air isian.
(function(akar){'use strict';
// garis [[lon, lat], [lon, lat]] → satuan sel; sisi(i) = tanda letak pusat sel terhadap garis (1 atau −1)
function ukuran(garis,K){const p=garis.map(([x,y])=>[(x-K.bb[0])/(K.bb[2]-K.bb[0])*K.nx,(K.bb[3]-y)/(K.bb[3]-K.bb[1])*K.ny]),a=p[0],d=[p[1][0]-a[0],p[1][1]-a[1]],l2=d[0]*d[0]+d[1]*d[1];
 return{p,l2,sisi:(x,y)=>(d[0]*(y-a[1])-d[1]*(x-a[0]))>=0?1:-1,t:(x,y)=>((x-a[0])*d[0]+(y-a[1])*d[1])/l2}}
// Dinding bertangga di sepanjang garis: sisi sel (f; t = 1 sisi utara, larik qy) di antara dua sel yang pusatnya berseberangan. a = sel di sisi +1, b = sel di sisi −1, u = letak sepanjang garis (0–1)
function dinding(garis,K){const G=ukuran(garis,K),o=[],[p,q]=G.p,c0=Math.max(0,Math.floor(Math.min(p[0],q[0]))-1),c1=Math.min(K.nx-1,Math.ceil(Math.max(p[0],q[0]))+1),r0=Math.max(0,Math.floor(Math.min(p[1],q[1]))-1),r1=Math.min(K.ny-1,Math.ceil(Math.max(p[1],q[1]))+1);
 for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const i=r*K.nx+c,s=G.sisi(c+.5,r+.5);for(const[t,j,x,y,L]of[[0,i-1,c,r+.5,K.dy],[1,i-K.nx,c+.5,r,K.dx]]){const u=G.t(x,y);if(t?!r:!c)continue;if(u<0||u>1||G.sisi(t?c+.5:c-.5,t?r-.5:r+.5)===s)continue;o.push({f:i,t,a:s>0?i:j,b:s>0?j:i,L,u})}}
 return{sisi:i=>G.sisi(i%K.nx+.5,(i/K.nx|0)+.5),X:o.sort((x,y)=>x.u-y.u)}}
// titik terendah di sepanjang garis pada kisi 1″: di sana sungainya mulai ditelusuri
function terendah(garis,z,nx,ny,bb){const G=ukuran(garis,{nx,ny,bb}),[a,b]=G.p,n=Math.max(2,Math.ceil(2*Math.sqrt(G.l2)));let m=Infinity,o=null;for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n,c=Math.floor(x),r=Math.floor(y);if(c<0||r<0||c>=nx||r>=ny)continue;const v=z[r*nx+c];if(v<m){m=v;o=[bb[0]+(c+.5)/nx*(bb[2]-bb[0]),bb[3]-(r+.5)/ny*(bb[3]-bb[1])]}}return o}
const bagian=(U,a,b)=>{const V={};for(const k in U)V[k]=U[k].slice(a,b);V.h=V.i.map((_,q)=>q<V.i.length-1?q+1:-1);const d=V.jarak[0];V.jarak=V.jarak.map(v=>v-d);return V};
const F=(o,k,J)=>J.from(o,v=>v[k]);
// U = sungai dari genangan-palung.js; g = {masuk, keluar (garis), muka (m, muka air isian di garis keluar; null = kemiringan sungai)}; K = {nx, ny, dx, dy, bb, laut}
// Hasil: U yang dipotong di kedua garis dan garis untuk mesin. Simpul terakhir U = sel pertama di hilir garis keluar.
function pasang(U,g,K){const o={};
 if(g.masuk){const D=dinding(g.masuk,K),n=U.i.length;let q=0;while(q<n-1&&U.jarak[q]<4*Math.max(K.dx,K.dy))q++;const s=D.sisi(U.i[q]);let a=0;while(a<n&&D.sisi(U.i[a])!==s)a++;U=bagian(U,a,n);
  const X=D.X.map(e=>({...e,j:s>0?e.a:e.b})),J=[...new Set(X.map(e=>e.j))].filter(j=>!K.laut[j]);if(!X.length)throw new Error('Garis masuk terlalu pendek.');
  o.masuk={f:F(X,'f',Int32Array),t:F(X,'t',Uint8Array),j:Int32Array.from(J),L:Float32Array.from(J,j=>Math.min(Math.hypot(K.dx,K.dy),X.reduce((l,e)=>e.j===j?l+e.L:l,0))),ujung:[X[0].j,X[X.length-1].j]}}
 if(g.keluar){const D=dinding(g.keluar,K),ke=new Set(D.X.map(e=>e.a+'_'+e.b));let a=0;const n=U.i.length;while(a<n-1&&!ke.has(U.i[a]+'_'+U.i[a+1])&&!ke.has(U.i[a+1]+'_'+U.i[a]))a++;
  if(a>=n-1)throw new Error('Garis keluar tidak memotong sungai yang dihitung. Geser garisnya atau pilih jarak sungai yang lebih panjang.');if(a<4)throw new Error('Garis masuk dan garis keluar terlalu berdekatan.');
  const s=D.sisi(U.i[a]),S=U.s[a],X=D.X.map(e=>({...e,i:s>0?e.a:e.b})).filter(e=>!K.laut[e.i]);U=bagian(U,0,a+2);
  o.keluar={f:F(X,'f',Int32Array),t:F(X,'t',Uint8Array),i:F(X,'i',Int32Array),L:F(X,'L',Float32Array),S,muka:g.muka===undefined?null:g.muka,ujung:[X[0].i,X[X.length-1].i]}}
 return{U,garis:o}}
// debit per lebar (m²/s) dari kedalaman h menurut Manning, dengan kemiringan muka air S
const manning=(h,n,S)=>h>0?Math.pow(h,5/3)*Math.sqrt(S)/n:0;
const API={dinding,terendah,pasang,manning};if(typeof module!=='undefined'&&module.exports)module.exports=API;else akar.HidroGarisBatas=API;
})(typeof self!=='undefined'?self:this);
