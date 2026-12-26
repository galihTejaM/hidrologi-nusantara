(function(){'use strict';
// ===== Langit 24 jam (timelapse) untuk halaman muka dan latar layar masuk =====
// Langit 24 jam seperti timelapse: matahari, bulan, bintang, awan, kabut, hujan, petir, satelit GPM, dan pegunungan bertekstur.
// Satu putaran hari = SIKLUS detik, lalu berulang. Berhenti saat hero tidak terlihat atau tab disembunyikan.
let cv=null,g=null,heroEl=null;
const SIKLUS=72,MULAI=5.4;
const diam=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=0,H=0,dpr=1,det=0,jam=MULAI,jalan=false,tLalu=0,HP=false,mutu=1,ukurN=0,ukurT=0,ukurS=0,tJeda=0;

const acak=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const lerp=(a,b,k)=>a+(b-a)*k;
const mix=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];
const rgb=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a==null?1:a})`;
const hx=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
const sm=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)};
const jepit=(x,a,b)=>Math.min(b,Math.max(a,x));
function bingkai(tab,h){for(let i=0;i<tab.length-1;i++){const[a,va]=tab[i],[b,vb]=tab[i+1];if(h>=a&&h<=b)return mix(va,vb,(h-a)/(b-a))}return tab[0][1]}

// derau gradien 2D (Perlin); P = periode mendatar agar tekstur kabut bisa disambung tanpa garis
const PERM=(()=>{const r=acak(1234),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=(r()*(i+1))|0;[p[i],p[j]]=[p[j],p[i]]}return Uint8Array.from(p.concat(p))})();
const fd=t=>t*t*t*(t*(t*6-15)+10);
function gr(h,x,y){switch(h&7){case 0:return x+y;case 1:return -x+y;case 2:return x-y;case 3:return -x-y;case 4:return x;case 5:return -x;case 6:return y;default:return -y}}
function derau(x,y,P){const X=Math.floor(x),Y=Math.floor(y),xf=x-X,yf=y-Y,u=fd(xf),v=fd(yf);
 const p=P||256,xi=((X%p)+p)%p&255,xj=((xi+1)%p)&255,yi=Y&255,yj=(Y+1)&255;
 return lerp(lerp(gr(PERM[PERM[xi]+yi],xf,yf),gr(PERM[PERM[xj]+yi],xf-1,yf),u),lerp(gr(PERM[PERM[xi]+yj],xf,yf-1),gr(PERM[PERM[xj]+yj],xf-1,yf-1),u),v)}
function fbm(x,y,o,P){let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*derau(x*f,y*f,P&&P*f);a*=.5;f*=2}return s}
function bergerigi(x,y,o){let s=0,a=.5,f=1,w=1;for(let i=0;i<o;i++){let n=1-Math.abs(derau(x*f,y*f));n*=n*w;s+=n*a;w=jepit(n*1.6,0,1);a*=.5;f*=2}return s/.9}

// warna langit: atas, tengah, cakrawala
const LANGIT=[[0,'#050a1c','#0b1633','#18223f'],[4.6,'#050a1c','#0c1734','#1b2543'],[5.4,'#0e1a3c','#3b3f6c','#b4655d'],[6.1,'#2a4c88','#d98a6c','#ffc677'],[7.2,'#3e78c6','#a9c6e6','#f6e3c2'],[9,'#3a7bd2','#8dbbee','#dcecfb'],[11.5,'#3b7ccf','#8ab6e6','#d2e2f2'],[13,'#4d5a6c','#6f7b8b','#98a3b0'],[15,'#4f627a','#7f93a8','#b6c2cc'],[16.6,'#3c6fb3','#9cb7d6','#efd7b0'],[17.7,'#26427f','#c27a72','#ffb066'],[18.5,'#16244f','#4c406a','#b25f58'],[19.4,'#070e24','#121c3a','#24304c'],[24,'#050a1c','#0b1633','#18223f']].map(r=>[r[0],[hx(r[1]),hx(r[2]),hx(r[3])]]);
function warnaLangit(h){for(let i=0;i<LANGIT.length-1;i++){const[a,A]=LANGIT[i],[b,B]=LANGIT[i+1];if(h>=a&&h<=b){const k=(h-a)/(b-a);return[mix(A[0],B[0],k),mix(A[1],B[1],k),mix(A[2],B[2],k)]}}return LANGIT[0][1]}
const GELAP=[[0,'#05080d'],[5,'#090c15'],[6.4,'#1f2b25'],[8.5,'#1c3527'],[13,'#22302c'],[16.5,'#1d3426'],[18.2,'#1a2320'],[19.4,'#070a12'],[24,'#05080d']].map(r=>[r[0],hx(r[1])]);
// cuaca menurut jam (pola tropis: pagi berkabut, hujan dan petir siang, senja cerah)
const terang=h=>sm(5,7,h)*(1-sm(17.6,19.6,h));
const mendung=h=>sm(11.2,12.8,h)*(1-sm(15.2,16.6,h));
const hujan=h=>sm(12.6,13.2,h)*(1-sm(15,15.6,h));
const senja=h=>Math.exp(-(((h-6)/.75)**2))+Math.exp(-(((h-18.1)/.75)**2));
const kabut=h=>.35+.65*Math.exp(-(((h-6.8)/1.6)**2))+.5*Math.exp(-(((h-16.2)/1.1)**2))+.15*(1-terang(h));
// petir: empat sambaran jarang selama hujan (jarak >= 1,5 detik, tidak berkedip cepat)
const PETIR=[{j:13.3,x:.62,s:11},{j:13.85,x:.8,s:23},{j:14.4,x:.52,s:37},{j:14.9,x:.72,s:51}],LAMA=.11;
const kilat=h=>{for(const p of PETIR){const d=h-p.j;if(d>=0&&d<LAMA){const k=d/LAMA;return{p,a:k<.12?k/.12:(1-k)**1.6}}}return null};

// pegunungan: punggung bergerigi dari derau ridged; satuan dunia = tinggi layar, jadi bentuk sama di HP dan laptop
// meniru foto: langit lapang, beberapa barisan gunung landai yang memudar ke kabut biru, lembah berkabut, kaki bukit hijau di depan
const LAPIS=[{yb:.6,amp:.13,f:2.1,s:3,haze:.88},{yb:.635,amp:.15,f:2.5,s:9,haze:.74},{yb:.68,amp:.15,f:2.9,s:17,haze:.57},
 {yb:.75,amp:.12,f:3.4,s:25,haze:.36,hutan:.55},{yb:.9,amp:.15,f:1.1,s:41,haze:.06,hutan:1,teras:1}];
const tinggiPunggung=(L,xw)=>{let v=L.teras?.4+1.5*fbm(xw*.75+L.s,.5,3)+.25*Math.sin(xw*2.2+1):.1+.95*Math.pow(bergerigi(xw*L.f+L.s,L.s*.37,5),1.25)+.3*fbm(xw*L.f*.35+L.s,1.3,2);
 if(L.hutan)v+=.1*L.hutan*(fbm(xw*L.f*30+L.s,2.1,2)+.3);   // tajuk pohon di punggung bukit dekat
 return L.yb-L.amp*jepit(v,0,1.25)};
function jalurPunggung(L,langkahPx){const p=new Path2D(),n=Math.ceil(W/langkahPx);p.moveTo(0,H);for(let j=0;j<=n;j++){const x=j/n*W;p.lineTo(x,tinggiPunggung(L,x/H)*H)}p.lineTo(W,H);p.closePath();return p}

// bayangan lereng dan cahaya dari kiri/kanan untuk tiap lapis (resolusi rendah, dihitung sekali per ukuran layar)
function petaLapis(L){const s=Math.min(1,(HP?520:1200)/W),top=Math.max(0,Math.floor((L.yb-L.amp*1.15)*H)),w=Math.max(3,Math.round(W*s)),h=Math.max(3,Math.round((H-top)*s));
 const z=new Float32Array(w*h),rid=new Float32Array(w);
 for(let x=0;x<w;x++)rid[x]=tinggiPunggung(L,x/s/H)*H;
 for(let y=0;y<h;y++){const yw=(y/s+top)/H;for(let x=0;x<w;x++){const xw=x/s/H;z[y*w+x]=.45*fbm(xw*L.f*2.6+L.s,yw*L.f*1.4,4)+.55*derau(xw*L.f*.9+9,yw*L.f*.6)}}
 const mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const cs=mk(),cl=mk(),cr=mk(),ds=cs.getContext('2d').createImageData(w,h),dl=cl.getContext('2d').createImageData(w,h),dr=cr.getContext('2d').createImageData(w,h);
 const k=.16/(L.f*2.6),dxw=1/(s*H),LL=[-.7,-.45,.55],LR=[.7,-.45,.55],nl=Math.hypot(...LL),fl=.55/nl;
 for(let y=1;y<h-1;y++){const py=y/s+top;for(let x=1;x<w-1;x++){const i=y*w+x,d=(py-rid[x])/H;if(d<0)continue;
  const gx=(z[i+1]-z[i-1])/(2*dxw)*k,gy=(z[i+w]-z[i-w])/(2*dxw)*k,nn=Math.hypot(gx,gy,1),nx=-gx/nn,ny=-gy/nn,nz=1/nn;
  const pl=(nx*LL[0]+ny*LL[1]+nz*LL[2])/nl,pr=(nx*LR[0]+ny*LR[1]+nz*LR[2])/nl,lem=1-.55*sm(0,L.amp*1.2,d),tepi=sm(0,1.5/s/H,d);
  let gel=sm(.1,1,d/L.amp)*.22;
  if(L.hutan)gel+=Math.max(0,derau(x/s/H*160,py/H*160))*.55*L.hutan+Math.max(0,derau(x/s/H*70,py/H*70))*.2*L.hutan;
  if(L.teras)gel+=.14*sm(.55,1,Math.sin((py-rid[x])/(H*.009)+derau(x/s/H*6,py/H*6)*3))*sm(.01,.04,d);   // garis teras kebun
  ds.data[i*4]=8;ds.data[i*4+1]=12;ds.data[i*4+2]=22;ds.data[i*4+3]=jepit(gel*lem,0,1)*235*tepi;
  dl.data[i*4]=255;dl.data[i*4+1]=232;dl.data[i*4+2]=200;dl.data[i*4+3]=Math.max(0,derau(x/s/H*190+3,py/H*190))*90*lem*tepi*(L.teras?1:.6);
  dr.data[i*4]=255;dr.data[i*4+1]=232;dr.data[i*4+2]=200;dr.data[i*4+3]=dl.data[i*4+3]}}
 cs.getContext('2d').putImageData(ds,0,0);cl.getContext('2d').putImageData(dl,0,0);cr.getContext('2d').putImageData(dr,0,0);
 L.top=top;L.peta={bay:cs,kiri:cl,kanan:cr};L.jalur=jalurPunggung(L,3)}

// awan bervolume dari derau fbm: dasar rata, puncak bergumpal, tepi selalu memudar (tidak ada potongan tegak)
function bentukAwan(seed,w,h){const dens=new Float32Array(w*h),al=new Float32Array(w*h);
 for(let y=0;y<h;y++){const v=y/h;for(let x=0;x<w;x++){const u=x/w,dx=(u-.5)/.47,dyt=(.62-v)/.58,e=1-dx*dx-Math.max(0,dyt)**2*1.1-(v>.62?((v-.62)/.42)**2*.4:0);
  const n=fbm(u*4.2+seed,v*4.2+seed*.7,5)*.5+.5,i=y*w+x;dens[i]=n;al[i]=sm(.4,.64,n*.62+e*.58)*sm(0,.16,e)*sm(.97,.82,v)}}
 return{w,h,dens,al}}
function warnaiAwan(B,terangC,gelapC,aMax){const c=document.createElement('canvas');c.width=B.w;c.height=B.h;const x=c.getContext('2d'),d=x.createImageData(B.w,B.h);
 for(let y=0;y<B.h;y++){const v=y/B.h;for(let xx=0;xx<B.w;xx++){const i=y*B.w+xx,up=y>6?B.dens[i-6*B.w]:B.dens[i],l=jepit(.28+.72*sm(.92,.28,v)+(B.dens[i]-up)*1.6,0,1),c2=mix(gelapC,terangC,l);
  d.data[i*4]=c2[0];d.data[i*4+1]=c2[1];d.data[i*4+2]=c2[2];d.data[i*4+3]=B.al[i]*255*aMax}}
 x.putImageData(d,0,0);return c}
let BENTUK,AWAN,KABUT,SAT;
function siapkanSprite(){
BENTUK=[0,1,2].map(i=>bentukAwan(i*7.3+2,420,180));
AWAN={siang:BENTUK.map(b=>warnaiAwan(b,hx('#ffffff'),hx('#b3bdcb'),.9)),badai:BENTUK.map(b=>warnaiAwan(b,hx('#8c96a6'),hx('#343c4c'),1)),
 senja:BENTUK.map(b=>warnaiAwan(b,hx('#ffd2a4'),hx('#9a8090'),.9)),kilat:BENTUK.map(b=>warnaiAwan(b,hx('#e6ecff'),hx('#7b86b8'),1))};
// kabut: tekstur fbm yang berulang mendatar tanpa sambungan
KABUT=(()=>{const w=512,h=72,P=8,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),d=x.createImageData(w,h);
 for(let y=0;y<h;y++){const v=y/h,env=sm(0,.45,v)*sm(1,.6,v);for(let xx=0;xx<w;xx++){const n=fbm(xx/w*P,v*2.2,5,P)*.5+.5,i=(y*w+xx)*4;d.data[i]=236;d.data[i+1]=240;d.data[i+2]=246;d.data[i+3]=sm(.3,.75,n)*env*150}}
 x.putImageData(d,0,0);return c})();
}
const ra=acak(31),AWANS=Array.from({length:7},(_,i)=>({x:ra(),y:.03+ra()*.24,s:.6+ra()*.7,v:.6+ra()*.8,k:i%3}));

const rb=acak(99),BINTANG=Array.from({length:180},()=>({x:rb(),y:rb()*.6,r:.4+rb()*1.1,f:rb()*6.28,v:1+rb()*2.5}));
const rh=acak(5),TETES=Array.from({length:260},()=>({x:rh(),y:rh(),l:.02+rh()*.03,v:.9+rh()*.6}));

// bentuk petir: garis bercabang dari dasar awan ke punggung gunung (midpoint displacement)
function bentukPetir(p){const r=acak(p.s),x0=W*p.x,y0=H*.3,x1=x0+(r()-.5)*W*.08,y1=tinggiPunggung(LAPIS[1],x1/H)*H+4;
 const bagi=(a,b,n,kasar)=>{let pts=[a,b];for(let k=0;k<n;k++){const q=[pts[0]];for(let i=1;i<pts.length;i++){const A=pts[i-1],B=pts[i],l=Math.hypot(B[0]-A[0],B[1]-A[1]);q.push([(A[0]+B[0])/2+(r()-.5)*l*kasar,(A[1]+B[1])/2+(r()-.5)*l*kasar*.3],B)}pts=q}return pts};
 const utama=bagi([x0,y0],[x1,y1],7,.42),cabang=[];
 for(let c=0;c<4;c++){const i=6+((r()*(utama.length*.6))|0),A=utama[i],l=(y1-y0)*(.18+r()*.25),ar=(r()<.5?-1:1)*(.35+r()*.6);
  cabang.push(bagi(A,[A[0]+Math.sin(ar)*l,A[1]+Math.cos(ar)*l*.9],5,.5))}
 return{utama,cabang,x0,y0}}
const jalurGaris=pts=>{const p=new Path2D();p.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)p.lineTo(pts[i][0],pts[i][1]);return p};
function gambarPetir(b,a){g.save();g.lineCap='round';g.lineJoin='round';
 const U=b.U||(b.U=jalurGaris(b.utama)),C=b.C||(b.C=b.cabang.map(jalurGaris));
 for(const[w,al,warna]of[[14,.06,'170,190,255'],[7,.16,'190,205,255'],[3,.55,'220,228,255'],[1.3,1,'255,255,255']]){
  g.strokeStyle=`rgba(${warna},${al*a})`;g.lineWidth=w;g.stroke(U);g.lineWidth=Math.max(.7,w*.45);for(const c of C)g.stroke(c)}
 g.restore()}

let tunda=0;
function ukur(){const b=heroEl.getBoundingClientRect();if(!b.width)return;const baru=Math.abs(b.width-W)>2||Math.abs(b.height-H)>2;W=b.width;H=b.height;HP=W<700;
 dpr=Math.min(devicePixelRatio||1,2)*mutu;const maks=Math.sqrt(8.3e6/Math.max(1,W*H));if(dpr>maks)dpr=maks;   // paling banyak setara 4K (3840x2160)
 cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);g.setTransform(dpr,0,0,dpr,0,0);
 if(baru){LAPIS.forEach(L=>{L.peta=null;L.jalur=null});PETIR.forEach(p=>p.b=null);clearTimeout(tunda);hitungLapis(0)}gambar()}
// peta lapis dihitung satu per satu agar gambar pertama langsung tampil
function hitungLapis(i){if(i>=LAPIS.length)return;if(!LAPIS[i].hutan)return hitungLapis(i+1);tunda=setTimeout(()=>{petaLapis(LAPIS[i]);if(!jalan)gambar();hitungLapis(i+1)},i?16:0)}

// satelit GPM digambar sekali dengan detail (panel surya bersel, badan berlapis foil emas, piringan radiometer, radar di bawah), lalu ditampilkan kecil
function buatSatelit(){const c=document.createElement('canvas'),S=2;c.width=320*S;c.height=160*S;const x=c.getContext('2d');x.scale(S,S);const r=acak(77);
 const sayap=(x0)=>{const w=104,y0=63,h=34,seg=3,gap=3,sw=(w-gap*(seg-1))/seg;
  for(let k=0;k<seg;k++){const sx=x0+k*(sw+gap),gr=x.createLinearGradient(sx,y0,sx+sw,y0+h);gr.addColorStop(0,'#1d3f8c');gr.addColorStop(.55,'#0e2457');gr.addColorStop(1,'#16336f');
   x.fillStyle=gr;x.fillRect(sx,y0,sw,h);x.strokeStyle='rgba(120,150,210,.55)';x.lineWidth=.45;x.beginPath();
   for(let i=1;i<6;i++){x.moveTo(sx+i*sw/6,y0);x.lineTo(sx+i*sw/6,y0+h)}for(let j=1;j<5;j++){x.moveTo(sx,y0+j*h/5);x.lineTo(sx+sw,y0+j*h/5)}x.stroke();
   const kil=x.createLinearGradient(sx,y0,sx+sw*.8,y0+h);kil.addColorStop(0,'rgba(255,255,255,.32)');kil.addColorStop(.45,'rgba(255,255,255,.04)');kil.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=kil;x.fillRect(sx,y0,sw,h);
   x.strokeStyle='#c9ced6';x.lineWidth=1;x.strokeRect(sx+.5,y0+.5,sw-1,h-1)}
  x.fillStyle='#a9b0bb';x.fillRect(x0+w*.48,y0+h,2,0)};
 sayap(12);sayap(204);
 // lengan penyangga panel
 x.fillStyle='#b8bec8';x.fillRect(116,78.5,22,3);x.fillRect(182,78.5,22,3);x.fillStyle='#8c939e';x.fillRect(116,81,22,1);x.fillRect(182,81,22,1);
 // badan: sisi atas perak, muka depan foil emas berkerut, sisi kanan emas gelap (cahaya dari kiri)
 x.fillStyle='#e7eaef';x.beginPath();x.moveTo(136,52);x.lineTo(146,44);x.lineTo(194,44);x.lineTo(184,52);x.closePath();x.fill();
 const gf=x.createLinearGradient(136,0,184,0);gf.addColorStop(0,'#f3d27a');gf.addColorStop(.45,'#d7a943');gf.addColorStop(1,'#9c7425');x.fillStyle=gf;x.fillRect(136,52,48,56);
 x.fillStyle='#6b4f17';x.beginPath();x.moveTo(184,52);x.lineTo(194,44);x.lineTo(194,100);x.lineTo(184,108);x.closePath();x.fill();
 for(let i=0;i<70;i++){const px=137+r()*46,py=53+r()*54,l=2+r()*6,a=r()*3.1;x.strokeStyle=r()<.5?'rgba(255,240,190,.45)':'rgba(90,60,10,.35)';x.lineWidth=.5;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}
 x.fillStyle='rgba(230,234,240,.85)';x.fillRect(136,84,48,4);              // sabuk perak
 x.strokeStyle='rgba(60,40,8,.5)';x.lineWidth=.7;x.strokeRect(136.4,52.4,47.2,55.2);
 // radar presipitasi (piringan datar di bawah)
 x.fillStyle='#a5aebb';x.fillRect(138,108,52,8);x.fillStyle='#7d8694';x.fillRect(138,114,52,2);x.strokeStyle='rgba(60,68,80,.6)';x.lineWidth=.5;x.beginPath();for(let i=1;i<10;i++){x.moveTo(138+i*5.2,108);x.lineTo(138+i*5.2,114)}x.stroke();
 // radiometer GMI: tiang dan piringan besar di atas
 x.fillStyle='#9aa1ac';x.fillRect(163,30,3.5,15);
 x.save();x.translate(166,26);x.rotate(-.18);const gd=x.createRadialGradient(-6,-2,1,0,0,22);gd.addColorStop(0,'#ffffff');gd.addColorStop(.6,'#d9dee6');gd.addColorStop(1,'#98a1af');
 x.fillStyle=gd;x.beginPath();x.ellipse(0,0,22,7.5,0,0,6.283);x.fill();x.strokeStyle='#7f8898';x.lineWidth=.9;x.stroke();
 x.fillStyle='rgba(80,90,105,.35)';x.beginPath();x.ellipse(3,1.5,14,4.2,0,0,6.283);x.fill();x.restore();
 // antena kecil dan pelacak bintang
 x.strokeStyle='#c4cad3';x.lineWidth=1.2;x.beginPath();x.moveTo(194,62);x.lineTo(207,52);x.stroke();x.fillStyle='#2a2f38';x.fillRect(140,46,7,5);
 return c}
function satelit(x,y,lebar,rot,cahaya,kilau,balik){const k=lebar/320;g.save();g.translate(x,y);g.rotate(rot);if(balik)g.scale(-1,1);
 g.globalAlpha=.35+.65*cahaya;g.drawImage(SAT,-160*k,-80*k,320*k,160*k);g.globalAlpha=1;
 // kilau cermin sesaat di panel surya saat bergerak
 if(kilau>.02){g.globalCompositeOperation='lighter';const px=-70*k,gr=g.createRadialGradient(px,0,0,px,0,20*k);gr.addColorStop(0,`rgba(255,250,232,${kilau})`);gr.addColorStop(1,'rgba(255,250,232,0)');g.fillStyle=gr;g.beginPath();g.arc(px,0,20*k,0,6.283);g.fill();g.globalCompositeOperation='source-over'}
 g.restore();
 // malam: hanya titik terang samar (masih terkena matahari di ketinggian)
 if(cahaya<.35){const a=(.35-cahaya)/.35;g.fillStyle=`rgba(235,240,255,${.7*a})`;g.beginPath();g.arc(x,y,1.4,0,6.283);g.fill()}}

function gambar(){if(!W)return;const h=jam,dt=det;
 const[Ca,Ct,Cc]=warnaLangit(h),tr=terang(h),md=mendung(h),hj=hujan(h),sj=Math.min(1,senja(h)),kb=kabut(h),hor=H*.62,dk=bingkai(GELAP,h),kl=diam?null:kilat(h);
 const gl=g.createLinearGradient(0,0,0,hor*1.15);gl.addColorStop(0,rgb(Ca));gl.addColorStop(.55,rgb(Ct));gl.addColorStop(1,rgb(Cc));g.fillStyle=gl;g.fillRect(0,0,W,H);
 // bintang berkedip
 const malam=(1-tr)**2*(1-md*.9);
 if(malam>.02){const s=performance.now()/1000;for(const b of BINTANG){const a=malam*(.45+.55*Math.sin(s*b.v+b.f))*(1-b.y*.8);if(a<=0)continue;g.fillStyle=`rgba(255,255,255,${a})`;g.beginPath();g.arc(b.x*W,b.y*H,b.r,0,6.283);g.fill()}}
 // matahari
 let sx=W*.8;
 if(h>5.3&&h<18.7){const p=(h-6)/12,x=W*(.3+.62*p),y=hor-Math.sin(Math.PI*jepit(p,0,1))*H*.46+(p<0?-p:p>1?p-1:0)*H*.6;sx=x;
  const rendah=1-jepit((hor-y)/(H*.3),0,1),tutup=1-md*.85,R=H*(.35+.35*rendah);
  const gs=g.createRadialGradient(x,y,0,x,y,R);gs.addColorStop(0,`rgba(255,${(232-60*rendah)|0},${(170-90*rendah)|0},${.85*tutup})`);gs.addColorStop(.25,`rgba(255,${(190-40*rendah)|0},110,${.35*tutup})`);gs.addColorStop(1,'rgba(255,150,90,0)');
  g.fillStyle=gs;g.fillRect(0,0,W,H);g.fillStyle=`rgba(255,${(250-40*rendah)|0},${(225-90*rendah)|0},${tutup})`;g.beginPath();g.arc(x,y,Math.max(6,H*.022),0,6.283);g.fill()}
 // bulan
 if(h>18.3||h<5.7){const p=((h-18.5+24)%24)/11,x=W*(.25+.6*p),y=hor-Math.sin(Math.PI*jepit(p,0,1))*H*.4,a=(1-tr)*(1-md*.8),r=H*.12;
  const gm=g.createRadialGradient(x,y,0,x,y,r);gm.addColorStop(0,`rgba(220,230,255,${.25*a})`);gm.addColorStop(1,'rgba(220,230,255,0)');g.fillStyle=gm;g.beginPath();g.arc(x,y,r,0,6.283);g.fill();
  g.fillStyle=`rgba(236,240,250,${a})`;g.beginPath();g.arc(x,y,Math.max(5,H*.016),0,6.283);g.fill()}
 // satelit GPM kecil, melintas tinggi setiap 4 jam semu
 const fs=(h%4)/4;if(fs<.5){const s=fs/.5,x=W*(1.06-1.12*s),y=H*(.08+.05*Math.sin(Math.PI*s));
  if(hj>.15){g.fillStyle=`rgba(210,225,255,${.07*hj})`;g.beginPath();g.moveTo(x,y+6);g.lineTo(x-W*.07,H*.4);g.lineTo(x+W*.07,H*.4);g.closePath();g.fill()}
  // jejak orbit tipis di belakang satelit, memudar setelah beberapa jarak
  const pos=u=>[W*(1.06-1.12*u),H*(.08+.05*Math.sin(Math.PI*u))],n=28,pj=.32,aJ=.22+.25*(1-tr);g.lineWidth=1;g.lineCap='round';
  for(let i=0;i<n;i++){const u0=s-pj*i/n,u1=s-pj*(i+1)/n;if(u1<-.05)break;const[a0,b0]=pos(u0),[a1,b1]=pos(u1);g.strokeStyle=`rgba(220,232,255,${aJ*(1-i/n)**1.6})`;g.beginPath();g.moveTo(a0,b0);g.lineTo(a1,b1);g.stroke()}
  satelit(x,y,HP?54:72,-.12+.06*Math.sin(s*3),tr,tr*Math.pow(Math.max(0,Math.sin(s*Math.PI*2.5)),60),sx>W*.55)}
 // awan bervolume, bergerak cepat seperti timelapse; saat petir, awan menyala dari dalam
 const cw=Math.min(W*.42,500),aS=(.32+.25*tr)*(1-md)*(1-sj*.6),aB=Math.min(1,md*1.1+(1-tr)*.15),aJ=sj*(1-md)*.7;
 const xk=kl?W*kl.p.x:0;
 for(const a of AWANS){const w=cw*a.s,hh=w*180/420,x=((a.x*(W+w)+dt*a.v*W*.035)%(W+w))-w,y=H*a.y,gelapMalam=.25+.75*Math.max(tr,.15);
  if(aB>.02){g.globalAlpha=aB*gelapMalam;g.drawImage(AWAN.badai[a.k],x-w*.1,y,w*1.25,hh*1.25)}
  if(aS>.02){g.globalAlpha=aS*gelapMalam;g.drawImage(AWAN.siang[a.k],x,y,w,hh)}
  if(aJ>.02){g.globalAlpha=aJ;g.drawImage(AWAN.senja[a.k],x,y,w,hh)}
  if(kl){const dekat=1-jepit(Math.abs(x+w*.55-xk)/(W*.45),0,1);if(dekat>.02){g.globalAlpha=kl.a*dekat*aB*.85;g.drawImage(AWAN.kilat[a.k],x-w*.1,y,w*1.25,hh*1.25)}}}
 g.globalAlpha=1;
 if(md>.02){g.fillStyle=`rgba(40,50,64,${.25*md})`;g.fillRect(0,0,W,H)}
 if(kl){const r=H*.55,gk=g.createRadialGradient(xk,H*.28,0,xk,H*.28,r);gk.addColorStop(0,`rgba(205,215,255,${.32*kl.a})`);gk.addColorStop(1,'rgba(205,215,255,0)');g.fillStyle=gk;g.fillRect(0,0,W,H)}
 // pegunungan: warna kabut udara, bayangan lereng, cahaya dari arah matahari, kabut melayang di lembah
 const kuat=tr*(1-.7*md)*(.75+.5*sj),kiri=1-sm(W*.45,W*.55,sx);
 LAPIS.forEach((L,i)=>{if(!L.jalur){L.jalur=jalurPunggung(L,6);L.top=Math.floor((L.yb-L.amp*1.15)*H)}
  // petir menyambar di balik lapis ketiga, jadi kakinya tertutup gunung yang lebih dekat
  if(i===2&&kl){const p=kl.p;if(!p.b)p.b=bentukPetir(p);gambarPetir(p.b,kl.a)}
  const hz=mix(Ct,Cc,.55),gl2=g.createLinearGradient(0,L.top,0,L.yb*H+H*.06);gl2.addColorStop(0,rgb(mix(dk,hz,L.haze*.92)));gl2.addColorStop(1,rgb(mix(dk,hz,Math.min(1,L.haze*1.15+.05))));
  g.fillStyle=gl2;g.fill(L.jalur);
  if(L.peta){g.save();g.clip(L.jalur);const hh=H-L.top;
   g.globalAlpha=(.45+.55*Math.max(tr,.2))*(1-L.haze*.8);g.drawImage(L.peta.bay,0,L.top,W,hh);
   const a=Math.min(1,kuat)*(1-L.haze*.65);if(a>.02){if(kiri>.02){g.globalAlpha=a*kiri;g.drawImage(L.peta.kiri,0,L.top,W,hh)}if(kiri<.98){g.globalAlpha=a*(1-kiri);g.drawImage(L.peta.kanan,0,L.top,W,hh)}}
   if(kl){g.globalAlpha=kl.a*.35*(1-L.haze*.3);g.drawImage(xk<W/2?L.peta.kiri:L.peta.kanan,0,L.top,W,hh)}
   g.restore();g.globalAlpha=1}
  if(i<LAPIS.length-1){const B=LAPIS[i+1],kk=kb*(.45+.55*Math.max(tr,.2)),y=(B.yb-B.amp*.85)*H,hh=H*.12,w=Math.max(W*1.3,1000),off=(dt*W*(.03+i*.012))%w;
   // tepian kabut lembah: gradasi lembut selebar layar (tanpa sambungan), lalu tekstur kabut yang melayang
   const kc=mix(Cc,[236,240,246],.45),y0=(B.yb-B.amp*1.4)*H,y1=(B.yb-B.amp*.15)*H,gk=g.createLinearGradient(0,y0,0,y1);
   gk.addColorStop(0,rgb(kc,0));gk.addColorStop(1,rgb(kc,Math.min(.85,kk*.8)));g.fillStyle=gk;g.fillRect(0,y0,W,y1-y0+H*.03);
   if(kk>.02){g.globalAlpha=Math.min(1,kk);g.drawImage(KABUT,-off,y,w,hh);g.drawImage(KABUT,w-off,y,w,hh);if(2*w-off<W)g.drawImage(KABUT,2*w-off,y,w,hh);g.globalAlpha=1}}});
 // hujan
 if(hj>.02){const n=Math.round(TETES.length*(HP?.55:1)*hj);g.strokeStyle=`rgba(205,218,236,${.38+.2*tr})`;g.lineWidth=1.1;g.beginPath();
  for(let i=0;i<n;i++){const d=TETES[i],x=d.x*W,y=d.y*H,l=d.l*H;g.moveTo(x,y);g.lineTo(x-l*.28,y+l)}g.stroke();
  g.fillStyle=`rgba(18,26,38,${.18*hj})`;g.fillRect(0,0,W,H)}
 // cahaya petir menerangi seluruh pemandangan sebentar (lembut, tidak putih penuh)
 if(kl){g.fillStyle=`rgba(200,212,255,${.13*kl.a})`;g.fillRect(0,0,W,H)}
}

function langkah(now){if(!jalan)return;requestAnimationFrame(langkah);const tgt=HP?40:33;if(now-tLalu<tgt)return;if(now<tJeda){tLalu=now;return}const sela=now-tLalu,d=Math.min(.1,sela/1000);tLalu=now;
 det+=d;jam=(jam+d*24/SIKLUS)%24;for(const t of TETES){t.y+=t.v*d*1.6;t.x-=t.v*d*.35;if(t.y>1){t.y-=1.05;t.x=Math.random()}if(t.x<0)t.x+=1}
 const t0=performance.now();gambar();ukurT+=performance.now()-t0;ukurS+=Math.min(sela,250);if(++ukurN===30){if((ukurT/30>18||ukurS/30>tgt*1.6)&&mutu>.55){mutu*=.8;ukur()}ukurN=0;ukurT=0;ukurS=0}}

let heroRO=null,lihat=null;
function mulai(){if(diam||jalan||!heroEl)return;jalan=true;tLalu=performance.now();requestAnimationFrame(langkah)}
function siapkan(){cv=document.createElement('canvas');cv.className='hn-langit';cv.setAttribute('aria-hidden','true');g=cv.getContext('2d');siapkanSprite();SAT=buatSatelit();
 heroRO=new ResizeObserver(()=>ukur());if(diam)jam=6.2;
 if(!diam){lihat=new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting&&!document.hidden;if(v)mulai();else jalan=false});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)jalan=false;else if(heroEl&&heroEl.isConnected)mulai()})}}
// satu pemandangan untuk dua tempat (halaman muka dan layar masuk): kanvasnya dipindah, bukan dibuat dua
window.HNLangit={pasang(el){if(!el)return;if(!cv)siapkan();if(el===heroEl&&cv.parentNode===el)return;
  if(heroEl){heroRO.unobserve(heroEl);if(lihat)lihat.unobserve(heroEl)}heroEl=el;el.prepend(cv);cv.style.transform='';   // geser/skala parallax halaman muka tidak ikut ke layar masuk
  heroRO.observe(el);if(lihat)lihat.observe(el);W=0;ukur();if(diam)gambar()},
 jam:()=>jam,mutu:()=>mutu,
 // jeda gambar sebentar (mis. saat halaman digulir) agar gulir tetap mulus di HP
 jeda(ms){tJeda=performance.now()+ms}};
})();
