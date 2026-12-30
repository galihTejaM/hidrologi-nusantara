// ===== Gambar PNG prakiraan cuaca (potret dan lanskap), dipakai lembar cuaca di cuaca.js =====
// Hanya menggambar: semua angka dan teks sudah jadi di D, warna di C diambil dari tema yang sedang dipakai.
// D: judul, tgl, ikon, suhu, ket, lok, kini[[nama, nilai]×3], jam{judul, ket, baris[{h, sel[{jam, ikon, suhu, hujan, ada, peluang, kini}]}]}, sumber[]
// C: bg sf tx mu bd c1 gelap terang (variabel CSS), timbul, garis (kotak bergaris tepi), huruf (font-family)
(function(){'use strict';
// isi SVG ikon (path dan circle) → Path2D
const jalur=s=>{const p=new Path2D();for(const m of s.matchAll(/ d="([^"]+)"/g))p.addPath(new Path2D(m[1]));
 for(const m of s.matchAll(/cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)){const q=new Path2D();q.arc(+m[1],+m[2],+m[3],0,7);p.addPath(q)}return p};
const SEL=8,TINGGI={potret:268,lanskap:282}; // sel per baris; jarak antarbaris prakiraan (piksel)
function lukis(D,C,lanskap){const L=lanskap,n=D.jam.baris.length,W=L?1920:1080,H=L?1080:1500-(3-n)*TINGGI.potret,cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const g=cv.getContext('2d');g.fillStyle=C.bg;g.fillRect(0,0,W,H);
 const huruf=(z,w)=>{g.font=`${w} ${z}px ${C.huruf}`};
 // teks satu baris; diperkecil bila melebihi lebar maks
 const muat=(s,z,w,maks)=>{huruf(z,w);while(z>12&&g.measureText(s).width>maks)huruf(--z,w);return g.measureText(s).width};
 const teks=(s,x,y,z,w,c,a,maks)=>{muat(s,z,w,maks||W);g.fillStyle=c;g.textAlign=a||'left';g.fillText(s,x,y)};
 // pecah menjadi beberapa baris; huruf Mandarin dan Jepang boleh terpotong di mana saja
 const pecah=(s,z,maks)=>{huruf(z,400);const R=[];let b='';for(const k of s.match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+\s*|\s+/g)||[]){if(b&&g.measureText((b+k).trimEnd()).width>maks){R.push(b.trimEnd());b=''}b+=k}if(b)R.push(b.trimEnd());return R};
 const ikon=(s,x,y,z,c)=>{g.save();g.translate(x,y);g.scale(z/24,z/24);g.strokeStyle=c;g.lineWidth=1.8;g.lineCap=g.lineJoin='round';g.stroke(jalur(s));g.restore()};
 // arcTo, bukan roundRect, supaya WebView lama tetap bisa
 const sudut=(x,y,w,h,r)=>{g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
 const bentuk=(x,y,w,h,r)=>{g.beginPath();sudut(x,y,w,h,r)};
 const bayang=(o,b,c)=>{g.shadowOffsetX=g.shadowOffsetY=o;g.shadowBlur=b;g.shadowColor=c};
 function kotak(x,y,w,h,r,kini){g.save();g.fillStyle=C.timbul&&kini?C.bg:C.sf;
  if(C.timbul&&!kini)for(const a of [[6,14,C.gelap],[-5,12,C.terang]]){bayang(...a);bentuk(x,y,w,h,r);g.fill()}
  bayang(0,0,'transparent');bentuk(x,y,w,h,r);g.fill();
  if(C.timbul&&kini){g.clip();for(const a of [[6,12,C.gelap],[-6,12,C.terang]]){bayang(...a);g.beginPath();g.rect(x-60,y-60,w+120,h+120);sudut(x,y,w,h,r);g.fill('evenodd')}}
  g.restore();if(C.garis){bentuk(x,y,w,h,r);g.strokeStyle=kini?C.c1:C.bd;g.lineWidth=kini?4:2;g.stroke()}}
 const M=L?64:56,lk=L?500:W-2*M,cx=M+lk/2,jarak=L?14:12;
 // cuaca saat ini
 teks(D.judul,M,L?104:92,L?44:42,700,C.tx,'left',lk);teks(D.tgl,M,L?148:132,25,400,C.mu,'left',lk);
 {const z=L?150:140,y=L?220:158,zs=L?96:92,a=muat(D.suhu,zs,700,lk),b=muat(D.ket,30,400,lk-z-40),x=cx-(z+30+Math.max(a,b))/2;
  ikon(D.ikon,x,y,z,C.c1);teks(D.suhu,x+z+30,y+z*.55,zs,700,C.tx);teks(D.ket,x+z+33,y+z*.55+44,30,400,C.mu,'left',lk-z-40)}
 if(D.lok){const y=L?450:350,l=muat(D.lok,28,400,lk-40);ikon(D.pin,cx-l/2-38+19,y-25,30,C.mu);teks(D.lok,cx-l/2+19,y,28,400,C.mu,'left',lk-40)}
 const w3=(lk-48)/3;D.kini.forEach(([a,b],i)=>{if(L){const y=500+i*116;kotak(M,y,lk,92,26);teks(a,M+34,y+57,28,400,C.mu,'left',lk*.5);teks(b,M+lk-34,y+58,34,700,C.tx,'right',lk*.4)}
  else{const x=M+i*(w3+24);kotak(x,384,w3,116,26);teks(a,x+w3/2,430,25,400,C.mu,'center',w3-24);teks(b,x+w3/2,474,34,700,C.tx,'center',w3-24)}});
 // prakiraan per jam
 const x0=L?M+lk+72:M,lg=W-M-x0,ls=(lg-(SEL-1)*jarak)/SEL,st=L?TINGGI.lanskap:TINGGI.potret,hs=L?212:204;let y=L?104+(3-n)*st/2:560;
 teks(D.jam.judul,x0,y,24,700,C.mu,'left',lg);y+=L?46:42;
 for(const b of D.jam.baris){teks(b.h,x0,y,24,600,C.mu,'left',lg);b.sel.forEach((s,j)=>{const x=x0+j*(ls+jarak),a=y+14,m=x+ls/2,mk=ls-8;kotak(x,a,ls,hs,20,s.kini);
   teks(s.jam,m,a+36,L?25:24,s.kini?700:400,s.kini?C.c1:C.mu,'center',mk);ikon(s.ikon,m-23,a+46,46,C.c1);teks(s.suhu,m,a+126,L?36:33,700,C.tx,'center',mk);
   teks(s.hujan,m,a+158,L?25:24,s.ada?700:400,s.ada?C.c1:C.mu,'center',mk);if(s.peluang)teks(s.peluang,m,a+187,L?24:23,400,C.mu,'center',mk)});y+=st}
 teks(D.jam.ket,x0+lg/2,y-4,L?24:23,400,C.mu,'center',lg);
 // sumber data
 const zs=L?22:21,S=D.sumber.flatMap(s=>pecah(s,zs,L?lk+40:lk)),ys=(L?1000:H-36)-(S.length-1)*31;S.forEach((s,i)=>teks(s,L?M:W/2,ys+i*31,zs,400,C.mu,L?'left':'center'));
 return cv}
const png=(D,C,lanskap)=>new Promise((ok,no)=>lukis(D,C,lanskap).toBlob(b=>b?ok(b):no(new Error('PNG kosong')),'image/png'));
window.HidroCuacaGambar={png};
})();
