// ===== Grafik waktu di bawah peta genangan 2D: debit masuk dan luas tergenang, dengan garis waktu yang mengikuti animasi =====
// Digambar di kanvas: garis dan angkanya berganti sampai 12 kali per detik tanpa mengubah teks HTML (lihat genangan-peta.js).
// Bisa memuat garis kedua sebagai pembanding (putus-putus) atau batang per jam (hujan).
// Ketuk atau geser grafik untuk memindahkan waktu animasi.
(function(){'use strict';
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
// jarak garis bantu yang bulat: 1, 2, 5 × 10ⁿ untuk nilai; kelipatan jam yang lazim untuk waktu
const langkah=(m,n)=>{const p=10**Math.floor(Math.log10(m/n));return[1,2,5,10].map(v=>v*p).find(v=>m/v<=n)},langkahJam=m=>[1,2,3,6,12,24].find(v=>m/v<=4.5)||24;
const nilai=(x,y,t)=>{if(t<=x[0])return y[0];for(let i=1;i<x.length;i++)if(t<=x[i])return x[i]===x[i-1]?y[i]:y[i-1]+(y[i]-y[i-1])*(t-x[i-1])/(x[i]-x[i-1]);return y[y.length-1]};
// o = {x (jam), y, akhir (jam), des (angka di belakang koma), ubah(jam) saat grafik disentuh, dua: {x, y, n: namanya, a: nama garis utama (bawaan 2D)} garis pembanding, batang: true bila y[i] berlaku dari x[i] sampai jam berikutnya, minus: true bila nilainya bisa di bawah nol, banding: true bila garis tunggalnya memang garis pembanding (warna dan putus-putusnya sama), rapat: true bila sumbu tegak mulai dekat nilai terkecil}
function buat(c,o){const g=c.getContext('2d'),mx=Math.max(1e-9,...o.y,...(o.dua?o.dua.y:[])),dt=o.rapat?Math.max(.3,(mx-Math.min(...o.y))*.1):0,at=o.rapat?mx+dt:mx*1.06,mn=o.rapat?Math.min(...o.y)-dt:o.minus?Math.min(0,...o.y)*1.06:0,sy=langkah(mx-mn,3.5);let L=66,A=12,W1=o.banding?'--c2':'--c1',B=30,K=14,kecil=false,diam=null,W=0,H=0,d=1,jam=null;
 const X=t=>L+t/o.akhir*(W-L-K),Y=v=>H-B-(v-mn)/(at-mn)*(H-A-B);
 function dasar(){W=c.clientWidth;H=c.clientHeight;if(!W)return;// sempit (tiga grafik berjajar di HP): sumbu di dalam bidang, nilai saat ini ditulis di atasnya
  kecil=W<230;[L,A,B,K]=kecil?[5,o.dua?38:22,20,5]:[66,12,H<150?22:30,14];d=Math.min(2,devicePixelRatio||1);c.width=W*d;c.height=H*d;diam=document.createElement('canvas');diam.width=c.width;diam.height=c.height;const q=diam.getContext('2d');q.scale(d,d);q.font='13px system-ui,sans-serif';q.lineWidth=1;q.strokeStyle=css('--bd');q.fillStyle=css('--mu');q.textAlign='right';q.textBaseline='middle';let atasnya=null;
  for(let v=Math.ceil(mn/sy)*sy;v<=at;v+=sy){q.beginPath();q.moveTo(L,Y(v));q.lineTo(W-K,Y(v));q.stroke();if(!kecil)q.fillText(f(v,sy<1?1:0),L-8,Y(v));else if(v+sy>at){q.font='12px system-ui,sans-serif';q.textBaseline='bottom';atasnya=[f(v,sy<1?1:0),W-K,Y(v)-1]}}
  q.textAlign='center';q.textBaseline='alphabetic';const s=kecil?o.akhir:langkahJam(o.akhir);for(let t=0;t<=o.akhir+1e-6;t+=s){const u=t+s>o.akhir+1e-6;q.textAlign=u?'right':kecil?'left':'center';q.fillText(f(t,0)+(u?' '+plTr('jam'):''),u?Math.min(W-2,X(t)+12):X(t),H-(H<150?5:8))}
  const jejak=(x,y)=>{const P=new Path2D();x.forEach((t,i)=>t<=o.akhir&&P[i?'lineTo':'moveTo'](X(t),Y(y[i])));const n=x.filter(t=>t<=o.akhir).length;if(n<x.length)P.lineTo(X(o.akhir),Y(nilai(x,y,o.akhir)));else P.lineTo(X(o.akhir),Y(y[n-1]));return P};
  q.lineWidth=2.5;q.lineJoin='round';if(o.batang){q.fillStyle=css('--c1');o.x.forEach((t,i)=>{if(o.y[i]>0&&t<o.akhir){const a=X(t)+.5,w=X(Math.min(o.akhir,t+1))-X(t)-1;q.fillRect(a,Y(o.y[i]),Math.max(1,w),Y(0)-Y(o.y[i]))}})}
  else{if(o.dua){q.setLineDash([7,5]);q.strokeStyle=css('--c2');q.stroke(jejak(o.dua.x,o.dua.y));q.setLineDash([])}if(o.banding)q.setLineDash([7,5]);q.strokeStyle=css(W1);q.stroke(jejak(o.x,o.y));q.setLineDash([])}
  if(atasnya){q.textAlign='right';q.textBaseline='bottom';q.lineWidth=3;q.strokeStyle=css('--sf');q.strokeText(...atasnya);q.fillStyle=css('--mu');q.fillText(...atasnya)}lukis()}
 function lukis(){if(!diam)return;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.drawImage(diam,0,0);if(jam==null)return;g.setTransform(d,0,0,d,0,0);const v=o.batang?(o.y[Math.floor(jam+1e-6)]||0):nilai(o.x,o.y,jam),v2=o.dua?nilai(o.dua.x,o.dua.y,jam):NaN,x=X(Math.min(o.akhir,jam)),t=o.dua?`${o.dua.a||'2D'} ${f(v,o.des)} | ${o.dua.n} ${f(v2,o.des)}`:f(v,o.des),ki=x>W*(o.dua?.5:.72);
  g.strokeStyle=css('--tx');g.lineWidth=1.5;g.beginPath();g.moveTo(x,kecil?A:4);g.lineTo(x,H-B);g.stroke();for(const[n,w]of o.batang?[]:[[v2,'--c2'],[v,W1]])if(isFinite(n)){g.beginPath();g.arc(x,Y(n),5.5,0,7);g.fillStyle=css(w);g.fill();g.lineWidth=2;g.strokeStyle=css('--sf');g.stroke()}
  if(kecil){g.textAlign='left';g.font='700 13px system-ui,sans-serif';(o.dua?[['--c1','2D',v],['--c2',o.dua.n,v2]]:[[W1,'',v]]).forEach(([w,n,a],i)=>{const y=14+i*17;g.fillStyle=css(w);g.fillRect(L,y-9,9,9);g.fillStyle=css('--tx');g.fillText((n?n+' ':'')+f(a,o.des),L+14,y,W-L-16)});return}
  g.font='700 14px system-ui,sans-serif';g.textAlign=ki?'right':'left';g.lineWidth=4;g.lineJoin='round';g.strokeStyle=css('--sf');g.strokeText(t,x+(ki?-9:9),16);g.fillStyle=css('--tx');g.fillText(t,x+(ki?-9:9),16)}
 const sentuh=e=>{if(!o.ubah||(e.type==='pointermove'&&!e.buttons))return;o.ubah(Math.max(0,Math.min(o.akhir,(e.clientX-c.getBoundingClientRect().left-L)/(W-L-K)*o.akhir)))};c.addEventListener('pointerdown',sentuh);c.addEventListener('pointermove',sentuh);
 new ResizeObserver(dasar).observe(c);dasar();return{saat(t){jam=t;lukis()},ulang:dasar}}
window.HidroGenanganGrafik={buat,nilai};
})();
