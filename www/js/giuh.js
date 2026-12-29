// ===== GIUH: Ct dan Cp Snyder untuk DAS tanpa data debit (tab 3. DAS & hujan wilayah) =====
// Rodríguez-Iturbe & Valdés (1979): hidrograf satuan sesaat dari bentuk jaringan sungai.
//   qp = 1,31·RL^0,43·v / LΩ          (1/jam; LΩ km, v m/s)
//   tp = 0,44·(LΩ/v)·(RB/RA)^0,55·RL^−0,38  (jam)
// RB, RL, RA = rasio Horton (jumlah, panjang, luas) dari orde Strahler jaringan sungai KML/KMZ yang diimpor.
// Luas tiap sungai (dasar RA), urutan sumber:
//   1. DEM: arah aliran D8 (priority-flood, Barnes dkk. 2014); tiap sel DEM ikut ruas sungai pertama yang dicapainya ke hilir,
//      lalu luas tangkapan tiap ruas dijumlah ke hilir (luas tangkapan sebenarnya, tanpa menebak titik di sungai);
//   2. poligon Sub-DAS: luas tiap poligon dibagi ke ruas sungai di dalamnya menurut panjang, lalu dijumlah ke hilir;
//   3. tanpa keduanya: sebanding dengan panjang alur di hulunya (kerapatan aliran dianggap merata).
// Lalu Qp = qp·A/3,6 (m³/s per mm), Ct = tp/(F·(L·Lc)^n), Cp = Qp·tp/(0,278·A) — sama dengan kalibrasi teramati.
// Dihitung ulang otomatis setiap tab DAS digambar ulang (impor sungai, Sub-DAS, DEM, ganti outlet) dan saat A, L, Lc, F, n berubah.
(function(){
'use strict';
const $=id=>document.getElementById(id),fx=(v,d)=>isFinite(v)?(typeof f==='function'?f(v,d):(+v).toFixed(d)):'–';
const VS=[[1,'lambat'],[1.5,'sedang'],[2.5,'cepat']];
const KY=110.57,kxOf=la=>111.32*Math.cos(la*Math.PI/180);

// ---------- akumulasi aliran DEM (D8, priority-flood) ----------
function akumulasi(D){if(!D||!D.z)return null;const key=D.nx+'x'+D.ny+':'+(D.mask?D.mask.reduce((a,b)=>a+b,0):0)+':'+(D.name||'');if(D._acc&&D._acc.key===key)return D._acc;
 const nx=D.nx,ny=D.ny,n=nx*ny,z=D.z,M=D.mask,ok=new Uint8Array(n);for(let i=0;i<n;i++)ok[i]=isFinite(z[i])&&(!M||M[i])?1:0;
 const F=new Float64Array(n),dir=new Int32Array(n).fill(-1),vis=new Uint8Array(n),ord=new Int32Array(n);let no=0;
 // tumpukan minimum (elevasi terisi, indeks)
 const hv=new Float64Array(n),hi=new Int32Array(n);let hn=0;
 const push=(v,i)=>{let k=hn++;while(k>0){const p=(k-1)>>1;if(hv[p]<=v)break;hv[k]=hv[p];hi[k]=hi[p];k=p}hv[k]=v;hi[k]=i};
 const pop=()=>{const r=hi[0],v=hv[--hn],j=hi[hn];let k=0;while(true){let c=2*k+1;if(c>=hn)break;if(c+1<hn&&hv[c+1]<hv[c])c++;if(hv[c]>=v)break;hv[k]=hv[c];hi[k]=hi[c];k=c}hv[k]=v;hi[k]=j;return r};
 const DX=[-1,0,1,-1,1,-1,0,1],DY=[-1,-1,-1,0,0,1,1,1];
 for(let r=0;r<ny;r++)for(let c=0;c<nx;c++){const i=r*nx+c;if(!ok[i])continue;let tepi=r===0||c===0||r===ny-1||c===nx-1;
  if(!tepi)for(let k=0;k<8;k++)if(!ok[(r+DY[k])*nx+c+DX[k]]){tepi=true;break}
  if(tepi){vis[i]=1;F[i]=z[i];push(z[i],i)}}
 while(hn){const i=pop();ord[no++]=i;const r=(i/nx)|0,c=i-r*nx;
  for(let k=0;k<8;k++){const rr=r+DY[k],cc=c+DX[k];if(rr<0||cc<0||rr>=ny||cc>=nx)continue;const j=rr*nx+cc;if(!ok[j]||vis[j])continue;vis[j]=1;dir[j]=i;F[j]=Math.max(z[j],F[i]+1e-6);push(F[j],j)}}
 const acc=new Float32Array(n);for(let k=no-1;k>=0;k--){const i=ord[k];acc[i]+=1;if(dir[i]>=0)acc[dir[i]]+=acc[i]}
 const la=(D.s+D.n)/2,cw=(D.e-D.w)/nx*kxOf(la),ch=(D.n-D.s)/ny*KY;
 return D._acc={key,acc,ok,dir,ord,no,F,cellA:cw*ch,cell:Math.max(cw,ch)}}

// ---------- poligon Sub-DAS ----------
function dalam(p,ring){const x=p[0],y=p[1];let a=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const xi=ring[i][0],yi=ring[i][1],xj=ring[j][0],yj=ring[j][1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)a=!a}return a}
function polyLuas(E,la){const P=(typeof PG!=='undefined'&&PG.polys||[]).filter(p=>p.on&&p.rings&&p.rings.length);if(!P.length)return null;const kx=kxOf(la);
 const pol=P.map(p=>{let A=0,cx=0,cy=0,nv=0,w=1e9,s=1e9,e=-1e9,n=-1e9;p.rings.forEach(r=>{let a=0;for(let i=0;i<r.length;i++){const q=r[i],t=r[(i+1)%r.length];a+=q[0]*kx*t[1]*KY-t[0]*kx*q[1]*KY;w=Math.min(w,q[0]);e=Math.max(e,q[0]);s=Math.min(s,q[1]);n=Math.max(n,q[1]);cx+=q[0];cy+=q[1];nv++}A+=Math.abs(a)/2});
  return {p,A,bb:[w,s,e,n],c:[cx/nv,cy/nv],L:0,seg:[]}});
 // panjang tiap ruas di dalam tiap poligon (titik tengah segmen)
 E.forEach(ed=>{for(let j=1;j<ed.pts.length;j++){const a=ed.pts[j-1],b=ed.pts[j],m=[(a[0]+b[0])/2,(a[1]+b[1])/2],d=Math.hypot((b[0]-a[0])*kx,(b[1]-a[1])*KY);
  for(const q of pol){if(m[0]<q.bb[0]||m[0]>q.bb[2]||m[1]<q.bb[1]||m[1]>q.bb[3])continue;let k=false;q.p.rings.forEach(r=>{if(dalam(m,r))k=!k});if(k){q.L+=d;q.seg.push([ed,d]);break}}}});
 const lok=new Map(E.map(e=>[e,0]));
 pol.forEach(q=>{if(q.L>0)q.seg.forEach(([ed,d])=>lok.set(ed,lok.get(ed)+q.A*d/q.L));
  else{let b=null,bd=Infinity;E.forEach(ed=>ed.pts.forEach(v=>{const d=Math.hypot((v[0]-q.c[0])*kx,(v[1]-q.c[1])*KY);if(d<bd){bd=d;b=ed}}));if(b)lok.set(b,lok.get(b)+q.A)}});
 return {lok,A:pol.reduce((a,q)=>a+q.A,0),n:pol.length}}

// ---------- orde Strahler dan statistik Horton dari graf sungai rivNet() ----------
// sumber: 'auto' (DEM → Sub-DAS → panjang), atau paksa 'dem' | 'poly' | 'pjg' (null bila sumber itu tidak bisa dipakai)
function horton(N,sumber){sumber=sumber||'auto';const out=N.out,par=new Map(),kids=new Map(),ord=new Map(),up=new Map(),dnN=new Map();
 // pohon menuju outlet (BFS); tepi induk tiap simpul = tepi ke arah outlet; dnN = simpul hilir tiap tepi
 const seen=new Set([out.k]),q=[out],dn=new Map();
 while(q.length){const a=q.shift();a.adj.forEach(e=>{const b=e.a===a?e.b:e.a;if(seen.has(b.k))return;seen.add(b.k);par.set(e,dn.get(a.k)||null);dnN.set(e,a);dn.set(b.k,e);if(!kids.has(dn.get(a.k)||'root'))kids.set(dn.get(a.k)||'root',[]);kids.get(dn.get(a.k)||'root').push(e);q.push(b)})}
 const E=[...par.keys()];if(E.length<2)return null;
 let la=0,nv=0;E.forEach(e=>e.pts.forEach(v=>{la+=v[1];nv++}));la/=nv||1;
 // urutan dari hulu ke hilir: tepi tanpa anak lebih dulu
 const depth=new Map();E.forEach(e=>{let d=0,x=e;while(par.get(x)){d++;x=par.get(x)}depth.set(e,d)});
 const urut=[...E].sort((a,b)=>depth.get(b)-depth.get(a));
 urut.forEach(e=>{const ch=kids.get(e)||[];
  if(!ch.length){ord.set(e,1);up.set(e,e.L);return}
  const os=ch.map(c=>ord.get(c)),m=Math.max(...os);ord.set(e,os.filter(o=>o===m).length>1?m+1:m);up.set(e,e.L+ch.reduce((s,c)=>s+up.get(c),0))});
 const tot=E.reduce((s,e)=>s+e.L,0),O=Math.max(...E.map(e=>ord.get(e))),A=N.A;
 // satu "sungai" orde ω = rangkaian tepi berorde sama; kepala = tidak ada anak berorde sama
 const st=[];E.forEach(e=>{const o=ord.get(e);if((kids.get(e)||[]).some(c=>ord.get(c)===o))return;let L=0,x=e,last=e;while(x&&ord.get(x)===o){L+=x.L;last=x;x=par.get(x)}st.push({o,L,last})});
 let cara='pjg';const cat={};
 const pakaiPjg=()=>{st.forEach(s=>s.A=isFinite(A)?A*up.get(s.last)/tot:NaN);cara='pjg';return true};
 const pakaiPoly=()=>{const P=polyLuas(E,la);if(!P||!(P.A>0))return false;const ua=new Map();urut.forEach(e=>ua.set(e,P.lok.get(e)+(kids.get(e)||[]).reduce((s,c)=>s+ua.get(c),0)));
  const aa=st.map(s=>ua.get(s.last));if(!aa.every(a=>a>0))return false;st.forEach((s,i)=>s.A=aa[i]);cara='poly';cat.nPoly=P.n;return true};
 const pakaiDEM=()=>{const D=typeof PG!=='undefined'&&PG.dem;const Q=akumulasi(D);if(!Q)return false;const kx=kxOf(la),nx=D.nx,ny=D.ny;
  const sel=v=>{const c=Math.floor((v[0]-D.w)/(D.e-D.w)*nx),r=Math.floor((D.n-v[1])/(D.n-D.s)*ny);return c<0||r<0||c>=nx||r>=ny?-1:r*nx+c};
  // garis sungai dirapatkan (½ sel) lalu ditandai di grid DEM: sel sungai = nomor ruasnya
  const lab=new Int32Array(nx*ny).fill(-1),step=Q.cell/2;
  E.forEach((e,id)=>{const p=e.pts;for(let j=1;j<p.length;j++){const a=p[j-1],b=p[j],k=Math.max(1,Math.ceil(Math.hypot((b[0]-a[0])*kx,(b[1]-a[1])*KY)/step));for(let t=0;t<=k;t++){const i=sel([a[0]+t/k*(b[0]-a[0]),a[1]+t/k*(b[1]-a[1])]);if(i>=0&&lab[i]<0)lab[i]=id}}});
  // setiap sel DEM mengikuti arah aliran D8 ke hilir; sel itu milik ruas sungai pertama yang dicapainya (daerah tangkapan lokal tiap ruas)
  const raw=new Int32Array(nx*ny).fill(-1);for(let k=0;k<Q.no;k++){const i=Q.ord[k];raw[i]=lab[i]>=0?lab[i]:(Q.dir[i]>=0?raw[Q.dir[i]]:-1)}
  const lok=new Float64Array(E.length);let sisa=0;for(let k=0;k<Q.no;k++){const i=Q.ord[k];if(raw[i]>=0)lok[raw[i]]+=Q.cellA;else sisa+=Q.cellA}
  const idE=new Map(E.map((e,i)=>[e,i])),ua=new Map();urut.forEach(e=>ua.set(e,lok[idE.get(e)]+(kids.get(e)||[]).reduce((s,c)=>s+ua.get(c),0)));
  const aa=st.map(s=>ua.get(s.last));
  const ti=st.map((s,i)=>s.o===O?i:-1).filter(i=>i>=0);
  // DEM dan garis sungai harus sejalan: luas yang mengalir ke jaringan sungai ±50% dari luas batas DAS
  const Ab=isFinite(A)&&A>0?A:null,Ad=ti.reduce((m,i)=>Math.max(m,aa[i]),0);
  if(!aa.every(a=>a>0)||(Ab&&(Ad<0.5*Ab||Ad>1.5*Ab))){cat.demGagal=Ab?Ad/Ab:0;return false}
  st.forEach((s,i)=>s.A=aa[i]);cara='dem';cat.Ad=Ad;cat.Ab=Ab;cat.sisa=sisa;return true};
 if(sumber==='dem'){if(!pakaiDEM())return null}
 else if(sumber==='poly'){if(!pakaiPoly())return null}
 else if(sumber==='pjg')pakaiPjg();
 else if(!pakaiDEM()&&!pakaiPoly())pakaiPjg();
 const per=[];for(let w=1;w<=O;w++){const s=st.filter(x=>x.o===w);per.push({w,n:s.length,L:s.reduce((a,x)=>a+x.L,0)/(s.length||1),A:s.reduce((a,x)=>a+x.A,0)/(s.length||1)})}
 const reg=k=>{const p=per.filter(x=>x[k]>0);if(p.length<2)return NaN;const xm=p.reduce((a,x)=>a+x.w,0)/p.length,ym=p.reduce((a,x)=>a+Math.log(x[k]),0)/p.length;let sxy=0,sxx=0;p.forEach(x=>{sxy+=(x.w-xm)*(Math.log(x[k])-ym);sxx+=(x.w-xm)**2});return Math.exp(sxy/sxx)};
 return {O,per,RB:1/reg('n'),RL:reg('L'),RA:reg('A'),LO:per[O-1].L,tot,nE:E.length,cara,cat}}
function hitung(H,v,par){const tp=0.44*H.LO/v*Math.pow(H.RB/H.RA,0.55)*Math.pow(H.RL,-0.38),qp=1.31*Math.pow(H.RL,0.43)*v/H.LO,Qp=qp*par.A/3.6;
 return {v,tp,qp,Qp,Ct:tp/(par.F*Math.pow(par.L*par.Lc,par.n)),Cp:Qp*tp/(0.278*par.A)}}

// masukan kartu ini: jaringan sungai N, rasio Horton H, parameter DAS, dan kecepatan isian. H null bila orde sungai belum cukup.
function data(){let N=null;try{N=typeof PG!=='undefined'&&PG.rivers&&PG.rivers.length&&typeof rivNet==='function'?rivNet():null}catch(_){}if(!N)return null;
 const H=horton(N),num=id=>{const x=$(id);return x&&x.value!==''?+x.value:NaN},pil=(a,b)=>isFinite(a)&&a>0?a:b,ada=!!H&&H.O>=2&&[H.RB,H.RL,H.RA,H.LO].every(x=>isFinite(x)&&x>0);
 return{N,O:H?H.O:0,H:ada?H:null,vu:num('gV'),par:{A:pil(num('iA'),N.A),L:pil(num('iL'),N.L),Lc:pil(num('iLc'),N.Lc),F:pil(num('iF'),1),n:pil(num('iN'),0.3)}}}

// ---------- tampilan: kartu sendiri di akhir tab DAS ----------
function mount(){const p=$('p6');if(!p)return null;let el=$('giuhbox');
 // urutan kartu diatur flowOrder (kartu-ringkas.js, FORD[6])
 if(!el||!p.contains(el)){el=document.createElement('div');el.className='card';el.id='giuhbox';p.appendChild(el)}return el}
// tanda data masukan: bila sama dengan gambar terakhir, kartu tidak digambar ulang (hindari putaran dengan modul lain)
let sigL=null;const ref={r:null,p:null,d:null};
function tanda(){const g=id=>{const x=$(id);return x?x.value:''},P=typeof PG!=='undefined'?PG:{};
 return [P.rivers===ref.r,P.polys===ref.p,P.dem===ref.d,(P.rivers||[]).length,P.outlet,P.dem?P.dem.name+P.dem.nx:'',(P.polys||[]).map(q=>q.on?1:0).join(''),...['iA','iL','iLc','iF','iN','gV'].map(g)].join('|')}
function render(paksa){const p=$('p6');if(!p||!p.innerHTML.trim())return;const el=mount();if(!el)return;
 const sg=tanda();if(!paksa&&sg===sigL&&el.innerHTML)return;
 ref.r=typeof PG!=='undefined'?PG.rivers:null;ref.p=typeof PG!=='undefined'?PG.polys:null;ref.d=typeof PG!=='undefined'?PG.dem:null;sigL=tanda();
 const X=data(),N=X&&X.N;
 const head=`<h2>Ct dan Cp tanpa data debit</h2>
 <div class="sub kk">Perkirakan Ct dan Cp dari bentuk jaringan sungai bila tidak ada data debit.</div>`;el.dataset.nilai='Pilihan';
 if(!N){el.innerHTML=head+`<div class="nt mt">Perlu garis sungai lengkap dengan anak-anak sungainya (KML/KMZ) di 1.1 Impor data.</div>`;return}
 const H=X.H;
 if(!H){el.innerHTML=head+`<div class="nt mt">${X.O?'Jaringan sungai baru berorde '+X.O+'.':'Jaringan sungai baru satu ruas.'} <span>GIUH butuh minimal orde 2 (anak sungai yang bertemu). Unggah jaringan sungai yang lebih rinci.</span></div>`;return}
 const par=X.par;
 const beda=[['A',par.A,N.A],['L',par.L,N.L],['Lc',par.Lc,N.Lc]].filter(([,a,b])=>isFinite(a)&&isFinite(b)&&b>0&&Math.abs(a/b-1)>0.02).map(x=>x[0]);
 const vu=X.vu,rows=VS.map(([v,k])=>({...hitung(H,v,par),k}));if(vu>0&&!VS.some(x=>x[0]===vu))rows.push({...hitung(H,vu,par),k:'isian Anda'});
 const ok=(x,a,b)=>x>=a&&x<=b,c=H.cat||{},nSub=(PG.polys||[]).filter(p=>p.on).length;
 const src=H.cara==='dem'?`<b>Luas tiap sungai dari DEM</b> <span>(arah aliran D8: tiap sel ikut sungai pertama yang dicapainya).</span> <span>Luas yang mengalir ke jaringan sungai ${fx(c.Ad,1)} km².</span>${c.Ab?` <span>Luas batas DAS ${fx(c.Ab,1)} km².</span>`:''}`
  :H.cara==='poly'?`<b>Luas tiap sungai dari poligon Sub-DAS</b> <span>(luas poligon dibagi ke ruas sungai di dalamnya menurut panjang, lalu dijumlah ke hilir).</span>`
  :`<b>Luas tiap sungai didekati dari panjang alur di hulunya.</b> <span>Unggah batas Sub-DAS atau DEM agar lebih teliti.</span>`;
 const gagal=c.demGagal!==undefined?` <span class="w">DEM tidak digunakan: luas tangkapannya ${fx(c.demGagal*100,0)}% dari luas batas DAS. Periksa outlet atau sistem koordinat DEM.</span>`:'';
 el.innerHTML=head+`<div class="sm mt"><span>Data yang digunakan:</span> <span>${N.nE} ruas sungai</span>${PG.dem?' · DEM':''}${nSub?` · <span>${nSub} Sub-DAS</span>`:''} · <span>outlet ${N.out.v[1].toFixed(4)}, ${N.out.v[0].toFixed(4)}</span></div>
 <div class="sc mt"><table><tr><th>Orde</th><th>Sungai</th><th>Panjang (km)</th><th>Luas (km²)</th></tr>
 ${H.per.map(p=>`<tr><td>${p.w}</td><td>${p.n}</td><td>${fx(p.L,2)}</td><td>${fx(p.A,1)}</td></tr>`).join('')}</table></div>${gagal}${H.cara==='dem'?'':HidroDemPerangkat.catatan('Saran Ct dan Cp di kartu ini dihitung tanpa DEM, sehingga dapat berbeda.')}
 <div class="sm mt">Rasio Horton <b>RB ${fx(H.RB,2)}</b> · <b>RL ${fx(H.RL,2)}</b> · <b>RA ${fx(H.RA,2)}</b> · LΩ ${fx(H.LO,1)} km. ${ok(H.RB,3,5)&&ok(H.RL,1.5,3.5)&&ok(H.RA,3,6)?'<span>Dalam kisaran alami.</span>':'<b style="color:var(--warn,#b45309)">Di luar kisaran alami (RB 3–5, RL 1,5–3,5, RA 3–6); jaringan sungai mungkin kurang rinci.</b>'}</div>
 <div class="g mt"><div class="fld"><label for="gV">Kecepatan aliran saat banjir v <span class="un">(m/s)</span></label><input id="gV" type="number" step="0.1" min="0.3" max="6" value="${vu>0?vu:''}" placeholder="mis. 2"><small>Opsional. Sungai alami umumnya 1–3 m/s saat banjir</small></div></div>
 <div class="sc mt"><table><tr><th>v (m/s)</th><th>tp (jam)</th><th>Ct</th><th>Cp</th><th></th></tr>
 ${rows.map(r=>`<tr><td>${fx(r.v,1)} <small>${r.k}</small></td><td>${fx(r.tp,1)}</td><td><b>${fx(r.Ct,2)}</b></td><td><b>${fx(r.Cp,2)}</b></td><td><button class="btn" type="button" data-giuh="${r.Ct.toFixed(2)},${r.Cp.toFixed(2)}">Gunakan</button></td></tr>`).join('')}</table></div>
 <div class="sm" id="giuhmsg" role="status"></div>
 ${beda.length?`<div class="w mt"><span>Parameter DAS berbeda dengan hasil peta:</span> <b>${beda.join(', ')}</b>. <span>Kirim A, L, Lc di kartu Batas DAS dan sungai agar sama.</span></div>`:''}
 ${rinci('<b>Rujukan:</b> Rodríguez-Iturbe dan Valdés (1979), hidrograf satuan dari jaringan sungai (GIUH).',`<b>Rumus:</b> ${src} <span>Ct menggunakan A ${fx(par.A,2)} km², L ${fx(par.L,2)} km, Lc ${fx(par.Lc,2)} km, F ${fx(par.F,2)}, dan n ${fx(par.n,2)}.</span>`,'<b>Cara membaca:</b> Cp sama untuk semua v; makin besar v, makin kecil Ct dan makin cepat banjir datang. Bila ragu, gunakan baris "sedang".')}`}
let jadwal=0;const nanti=()=>{clearTimeout(jadwal);jadwal=setTimeout(()=>{try{render()}catch(e){console.warn('giuh',e)}},60)};
// hitung ulang setelah tab DAS digambar ulang (impor KML/KMZ, DEM, Sub-DAS, ganti outlet)
const p6=document.getElementById('p6');
if(p6)new MutationObserver(m=>{if(m.some(x=>[...x.addedNodes].some(n=>n.nodeType===1&&n.id!=='giuhbox')))nanti()}).observe(p6,{childList:true});
document.addEventListener('change',e=>{const id=e.target&&e.target.id;if(id==='gV'||['iA','iL','iLc','iF','iN'].includes(id))nanti()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-giuh],[data-giuhtab]');if(!b)return;
 if(b.dataset.giuhtab){const t=document.querySelector('#nv button[data-i="6"]');if(t)t.click();setTimeout(()=>{const g=$('giuhbox');if(!g)return;if(g.classList.contains('min')){const c=g.querySelector('h2 .ccb');if(c)c.click()}g.scrollIntoView({block:'start'});const hd=document.querySelector('#pjbar');window.scrollBy(0,-((hd&&hd.offsetHeight)||0)-8)},450);return}
 const [ct,cp]=b.dataset.giuh.split(',');if(typeof setP==='function'){setP('iCt',ct);setP('iCp',cp)}try{if(typeof calc==='function')calc()}catch(_){}
 const m=$('giuhmsg');if(m)m.innerHTML=`<span class="ok">Ct ${ct} dan Cp ${cp} digunakan di tab 5.</span>`});
window.HidroGiuh={render,horton,hitung,akumulasi,data,VS};
nanti();
})();
