// ===== Penunjuk isian di gambar panduan geometri: panah dan garis ukuran bernomor =====
// Letak yang ditunjuk (g.tanda, dalam meter) disiapkan geometri-gambar.js bersama gambarnya, jadi selalu tepat pada ukuran contoh.
// Bentuk tanda: ['p',x,y] satu titik; ['d',x1,y1,x2,y2,geser] ukuran dari titik ke titik, geser = jarak tegak di kertas;
// ['s',x,y,m,arah,tinggi] segitiga lereng dengan ujung bawah (x, y), mendatar m tiap 1 tegak, menuju arah +1 kanan atau -1 kiri.
(function(){'use strict';
const WN='#9d174d',n1=v=>+v.toFixed(1),HURUF='font-weight="700" paint-order="stroke" stroke="#fff" stroke-linejoin="round"';
const garis=(a,b,l=1.6,e='')=>`<path d="M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}" stroke="#fff" stroke-width="${l+2.4}" stroke-opacity=".85" fill="none"/><path d="M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}" stroke="${WN}" stroke-width="${l}" fill="none"${e}/>`;
const mata=(p,dari,q)=>`<path d="M0 0L${-q} ${-q*.5}V${q*.5}z" transform="translate(${n1(p[0])} ${n1(p[1])}) rotate(${n1(Math.atan2(p[1]-dari[1],p[0]-dari[0])*180/Math.PI)})" fill="${WN}" stroke="#fff" stroke-width=".8"/>`;
const jauh=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),tengah=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const silang=(a,b,c,d)=>{const s=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return s(a,b,c)*s(a,b,d)<0&&s(c,d,a)*s(c,d,b)<0};
// t = tata letak dari svg(); L = [{no, tanda}]; F = penulis angka
function lapis(L,t,h,F,tulisan=[]){const X=p=>[t.X(p[0]),t.Y(p[1])],r=h*.92,q=h*.8,s=[],nomor=[],ruas=[],sasaran=[];
 const U=L.map(({no,tanda:[j,...a]})=>{if(j==='p')return{no,ke:X(a)};
  if(j==='s'){const[x,y,m,ar,tg]=a,A=X([x,y]),C=X([x+ar*m*tg,y]),B=X([x+ar*m*tg,y+tg]);s.push(`<path d="M${[A,C,B].map(p=>n1(p[0])+' '+n1(p[1])).join('L')}Z" fill="#fff" fill-opacity=".75" stroke="${WN}" stroke-width="1.6"/>`,`<text x="${n1((A[0]+C[0])/2)}" y="${n1(A[1]+h)}" text-anchor="middle" font-size="${h}" fill="${WN}" stroke-width="${h*.3}" ${HURUF}>${F(m,2)}</text>`,`<text x="${n1(C[0]+ar*h*.35)}" y="${n1((C[1]+B[1])/2+h*.35)}" text-anchor="${ar>0?'start':'end'}" font-size="${h}" fill="${WN}" stroke-width="${h*.3}" ${HURUF}>1</text>`);ruas.push([A,C],[C,B],[A,B]);return{no,ke:tengah(A,B)}}
  const g=(a[4]||0)*h/11,A0=X(a),B0=X(a.slice(2)),A=[A0[0],A0[1]+g],B=[B0[0],B0[1]+g];if(g)s.push(garis(A0,A,.9),garis(B0,B,.9));const l=jauh(A,B);
  if(l>q*2.6)s.push(garis(A,B),mata(A,B,q),mata(B,A,q));else s.push(garis(A,B,2.6));ruas.push([A,B]);return l>r*2+q*2.6?{no,di:tengah(A,B)}:{no,ke:tengah(A,B)}});
 U.forEach(u=>{if(u.di)nomor.push(u.di);else sasaran.push(u.ke)});
 // nomor diletakkan di tempat kosong terdekat; garisnya tidak memotong garis penunjuk lain
 U.filter(u=>!u.di).forEach(u=>{let baik=null,nilai=1e9;for(const d of[2.6,3.4,4.4,5.6,7])for(let i=0;i<24;i++){const w=i*Math.PI/12,p=[u.ke[0]+Math.cos(w)*d*h,u.ke[1]+Math.sin(w)*d*h];if(p[0]<r+2||p[1]<r+2||p[0]>t.W-r-2||p[1]>t.H-r-2)continue;let c=(tulisan.some(k=>p[0]>k[0]-r&&p[0]<k[2]+r&&p[1]>k[1]-r&&p[1]<k[3]+r)?80:0)+d*3+(Math.sin(w)>.3?1:0)+Math.abs(Math.sin(2*w))*-.8;
   for(const m of nomor){const k=jauh(m,p);if(k<r*2.5)c+=200;else if(k<r*3.2)c+=6}for(const m of sasaran)if(m!==u.ke&&jauh(m,p)<r*1.7)c+=30;for(const[a,b]of ruas){if(silang(a,b,u.ke,p))c+=14;const m=tengah(a,b);if(jauh(m,p)<r*1.6||jauh(a,p)<r*1.4||jauh(b,p)<r*1.4)c+=12}if(c<nilai){nilai=c;baik=p}}
  u.di=baik||[Math.max(r+2,Math.min(t.W-r-2,u.ke[0])),Math.max(r+2,u.ke[1]-h*3)];nomor.push(u.di);ruas.push([u.ke,u.di]);s.push(garis(u.di,u.ke),mata(u.ke,u.di,q))});
 U.forEach(u=>s.push(`<circle cx="${n1(u.di[0])}" cy="${n1(u.di[1])}" r="${n1(r)}" fill="${WN}" stroke="#fff" stroke-width="1.6"/><text x="${n1(u.di[0])}" y="${n1(u.di[1]+h*.37)}" text-anchor="middle" font-size="${h}" font-weight="700" fill="#fff" class="pgn">${u.no}</text>`));
 return s.join('')}
// gambar tanpa tulisan asli, diberi penunjuk bernomor
function gambar(GB,v,L,o,F){const E=v.E.filter(e=>'gpc'.includes(e.k)||e.k==='t'&&e.lepas&&e.l!=='ukur'&&v.id!=='dekat'&&v.id!=='depan'),r=GB.svg({...v,E,box:v.kotak||v.box,bawah:3.4},o),h=o.huruf||11;
 const tulisan=[...r.s.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" text-anchor="(\w+)"[^>]*>([^<]*)</g)].map(([,x,y,a,s])=>{const l=[...s].reduce((q,c)=>q+(c.charCodeAt(0)>0x2e80?1:.6),0)*h,x0=+x-(a==='middle'?l/2:a==='end'?l:0);return[x0,+y-h,x0+l,+y+h*.3]});return r.s.replace(/<\/svg>$/,lapis(L,r.t,h,F,tulisan)+'</svg>')}
// penjelasan angka lereng: segitiga 1 m tegak dan jarak mendatarnya, hulu di kiri dan hilir di kanan; nomornya sama dengan di daftar isian
function lereng(mh,ml,W,h,T,F,no=[]){const g=Math.min(W*.4,250),tx=(x,y,s,a='middle',k=1)=>`<text x="${n1(x)}" y="${n1(y)}" text-anchor="${a}" font-size="${n1(h*k)}" fill="${WN}" stroke-width="${h*.3}" ${HURUF}>${s}</text>`,tm=g/Math.max(mh,ml),y1=h*4.4+tm,H=Math.round(y1+h*5.2);
 const satu=(m,ar,x0,nm,k)=>{const l=m*tm,x1=x0+ar*l,y0=y1-tm,kaki=x0-ar*W*.03,naik=x1+ar*W*.035,yn=y1-(ar*(naik-x0))/m;
  return`<path d="M${n1(kaki)} ${y1}L${n1(x0)} ${y1}L${n1(naik)} ${n1(yn)}V${n1(y1+h*1)}H${n1(kaki)}Z" fill="#e3c98f"/><path d="M${n1(kaki)} ${n1(y1)}H${n1(x0)}L${n1(naik)} ${n1(yn)}" fill="none" stroke="#7a5c00" stroke-width="2.4"/><path d="M${n1(x0)} ${n1(y1)}H${n1(x1)}V${n1(y0)}Z" fill="#fff" fill-opacity=".75"/>`+garis([x0,y1],[x1,y1])+mata([x0,y1],[x1,y1],h*.8)+mata([x1,y1],[x0,y1],h*.8)+garis([x1,y1],[x1,y0])+mata([x1,y0],[x1,y1],h*.8)+mata([x1,y1],[x1,y0],h*.8)
   +tx((x0+x1)/2,y1+h*2.3,`${F(m,2)} m ${T('mendatar')}`)+tx(x1-ar*h*.5,y1-tm*.32,'1 m',ar>0?'end':'start')+tx((x0+x1)/2,h*1.7,T(nm),'middle',1.05)+tx((x0+x1)/2,y1+h*3.9,`${T('diisi')} ${F(m,2)}`)+(k?`<circle cx="${n1(x0+ar*l*.3)}" cy="${n1(y0+tm*.12)}" r="${n1(h*.92)}" fill="${WN}" stroke="#fff" stroke-width="1.6"/><text x="${n1(x0+ar*l*.3)}" y="${n1(y0+tm*.12+h*.37)}" text-anchor="middle" font-size="${h}" font-weight="700" fill="#fff" class="pgn">${k}</text>`:'')};
 return`<svg viewBox="0 0 ${W} ${H}" width="100%" role="group" aria-label="${T('Arti angka lereng')}" font-family="Inter,Roboto,'Noto Sans',Arial,sans-serif"><rect width="${W}" height="${H}" fill="#f4f8fc"/>${satu(mh,1,W*.25-mh*tm/2,'Lereng hulu',no[0])}${satu(ml,-1,W*.75+ml*tm/2,'Lereng hilir',no[1])}</svg>`}
window.HidroPenunjuk={gambar,lereng};
})();
