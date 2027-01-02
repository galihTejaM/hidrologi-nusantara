// ===== Debit yang dialirkan ke peta genangan 2D (kartu 10.4): hidrograf sendiri dan air yang melewati waduk =====
// Tanpa DOM; neraca air waduknya di pengosongan-waduk.js. Waktu dalam detik, debit m³/s, elevasi m.
(function(){'use strict';
const P=typeof window!=='undefined'?window.HidroPengosongan:require('./pengosongan-waduk.js'),ada=v=>typeof v==='number'&&isFinite(v);
// tabel teks "waktu debit" → {t (detik dari baris pertama), q, lewat: jumlah baris yang tidak terbaca}. Waktu berupa jam ke- (0; 1; 2,5) atau tanggal dan jam (28/12/2026 13:00).
const SAAT=/^\s*(\d{1,4})[\/.-](\d{1,2})[\/.-](\d{1,4})[ T]+(\d{1,2})[:.](\d{2})(?:[:.]\d{2}(?:\.\d+)?)?\s*[\t;, ]\s*(.+)$/;
function baca(teks,angka){const B=[];let lewat=0;for(const[i,l]of String(teks||'').trim().split(/\r?\n/).entries()){if(!l.trim())continue;const m=SAAT.exec(l);let t,q;
  if(m){const[y,d]=m[1].length===4?[+m[1],+m[3]]:[+m[3]<100?2000+ +m[3]:+m[3],+m[1]];t=+m[2]>=1&&+m[2]<=12&&d>=1&&d<=31&&+m[4]<24&&+m[5]<60?Date.UTC(y,m[2]-1,d,+m[4],+m[5])/1000:NaN;q=angka(m[6].split(/[\t;]/)[0])}
  else{const c=l.trim().split(/\t|;|\s+/).filter(Boolean);t=c.length>1?angka(c[0])*3600:NaN;q=angka(c[1])}
  if(ada(t)&&ada(q)&&q>=0)B.push([t,q]);else if(i)lewat++/* baris pertama boleh judul kolom */}
 B.sort((a,b)=>a[0]-b[0]);if(B.length<2)return{kurang:'sedikit',lewat};if(B.some((b,i)=>i&&b[0]<=B[i-1][0]))return{kurang:'ganda',lewat};return{t:B.map(b=>Math.round(b[0]-B[0][0])),q:B.map(b=>b[1]),lewat}}
// Air lewat waduk. o: {E, S, h0, puncak, panjang (NaN bila belum diketahui), keluar(h), masuk: {t, q} atau null, q0, akhir, R: null | {B, z, tf, zb, lubang?, picu}, saatTertinggi: rekahan mulai pada muka air tertinggi}
// hasil: {t, q (titik seperlunya), W: {h0, hm, puncak, lama (jam melimpas), qi, qk, qp, qr (debit terbesar tiap jalan), mulai (jam) atau null, ht: [[jam, muka air]]}, galat}
function waduk(o){const H=o.masuk,akhir=Math.max(o.akhir,H?H.t[H.t.length-1]:0),dasar={E:o.E,S:o.S,akhir,h0:o.h0,puncak:o.puncak,panjang:ada(o.panjang)?o.panjang:0,keluar:o.keluar},jalan=(R,dt)=>P.telusur({...dasar,R,dt,I:H?P.masukDari(H.t,H.q):()=>o.q0||0});
 let R=o.R,utuh=null;if(R&&o.saatTertinggi){utuh=jalan(null,60);R={...R,mulai:utuh.tmaks}}
 const r=jalan(R,R?Math.max(5,Math.min(20,R.tf/180)):30),mak=a=>a.reduce((m,v)=>v>m?v:m,0),qm=mak(r.q),I=P.ringkas(r.t,r.q,Math.max(.01,qm*.0003)),J=P.ringkas(r.t,r.h,Math.max(.01,(r.hmaks-Math.min(...r.h))*.01));
 return{t:I.map(i=>r.t[i]),q:I.map(i=>r.q[i]),W:{h0:o.h0,hm:r.hmaks,puncak:o.puncak,lama:r.lamaLimpas/3600,qi:H?mak(H.q):o.q0||0,qk:mak(r.qk),qp:mak(r.qp),qr:mak(r.qr),mulai:r.mulai===null?null:r.mulai/3600,ht:J.map(i=>[+(r.t[i]/3600).toFixed(3),+r.h[i].toFixed(2)])},galat:Math.abs(r.masuk-r.keluar-r.dS)/Math.max(1,r.masuk,r.keluar)}}
// Kapan hidrograf tab 5 (debit total tiap jam q, aliran dasar B dari qbPar di inti-dasar.js) tinggal aliran dasarnya. Hanya untuk keterangan di peta; debitnya tidak diubah.
// Recession: {m: 'rec', t: jam sejak debit total persis mengikuti ambang·k^(Δt/24) sampai hidrograf berakhir}; Konstan: {m: 'k', Q}; null bila tidak ada.
function dasar(q,B){if(!B||!q||q.length<2)return null;if(B.m!=='rec')return B.Q0>0?{m:'k',Q:B.Q0}:null;const m=Math.max(...q),th=B.r*m,n=q.length;let c=q.indexOf(m)+1;while(c<n&&q[c]>th*(1+1e-9))c++;if(!(m>0)||c>=n)return null;
 let t=n;while(t>c&&Math.abs(q[t-1]/(th*Math.pow(B.k,(t-1-c)/24))-1)<1e-6)t--;return t<n?{m:'rec',t}:null}
// Keterangan di layar peta dari ringkasan hasil d (#gndata): {rencana: kala ulang atau '', dasar: m³/s dan jam, habis: [jam, debit terakhir yang diteruskan debitDari()]}
function asal(d){const o={rencana:d.air!=='runtuh'&&!d.sendiri&&d.T||'',sendiri:!!d.sendiri};if(d.air!=='banjir'||!Array.isArray(d.Qt)||d.Qt.length<2)return o;const[te,qe]=d.Qt[d.Qt.length-1],b=d.qb;
 const akhir=()=>{for(let i=1;i<d.Qt.length;i++){const[a,p]=d.Qt[i-1],[c,q]=d.Qt[i];if(d.jam<=c)return p+(q-p)*(d.jam-a)/(c-a)}return qe};
 if(b&&b.m==='rec'&&b.t<d.jam)o.resesi=[b.t,akhir()];else if(b&&b.m==='k')o.tetap=b.Q;if(te<d.jam&&qe>=.5)o.habis=[te,qe];return o}
const API={baca,waduk,dasar,asal};
if(typeof window!=='undefined')window.HidroGenanganDebit=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})();
