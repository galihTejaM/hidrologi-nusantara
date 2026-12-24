// Pecahan dari inti.js (perapian tahap E langkah 2, isi tidak diubah): Readme dan diagram alur (fungsi).
// Hanya deklarasi fungsi; dimuat sebelum inti.js sehingga sama dengan hoisting di inti.js. Status (let/const) dan
// perintah saat-buka tetap di inti.js dengan urutan asli.
function flowSvg(paper){const W=760,LH=14.5,g=[],T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||11}" ${o.b?'font-weight="700"':''} text-anchor="${o.a||'middle'}" style="fill:var(--${o.c||'tx'})">${esc(s)}</text>`;
 const node=(n)=>{n.h=n.h||(n.k==='pill'?30:n.k==='dec'?n.l.length*LH+44:n.l.length*LH+18);n.m=n.y+n.h/2;n.b=n.y+n.h;n.L=n.x-n.w/2;n.R=n.x+n.w/2;const st=`style="fill:var(--sf);stroke:var(--${n.c})" stroke-width="1.8"`;
  if(n.k==='box')g.push(`<rect x="${n.L}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" ${st}/>`);
  else if(n.k==='pill')g.push(`<rect x="${n.L}" y="${n.y}" width="${n.w}" height="${n.h}" rx="15" ${st}/>`);
  else if(n.k==='io'){const s=14;g.push(`<polygon points="${n.L+s},${n.y} ${n.R+s},${n.y} ${n.R-s},${n.b} ${n.L-s},${n.b}" ${st}/>`)}
  else g.push(`<polygon points="${n.x},${n.y} ${n.R},${n.m} ${n.x},${n.b} ${n.L},${n.m}" ${st}/>`);
  if(n.tab){const tw=Math.max(40,n.tab.length*7+8);g.push(`<rect x="${n.R-6-tw}" y="${n.y-8}" width="${tw}" height="16" rx="8" style="fill:var(--${n.c})"/><text x="${n.R-6-tw/2}" y="${n.y+4}" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">${n.tab}</text>`);}
  const t0=n.m-(n.l.length-1)*LH/2+4;n.l.forEach((s,j)=>g.push(T(n.x,t0+j*LH,s,{fs:j===0&&n.k!=='dec'?12:11,b:j===0&&n.k!=='dec',c:j===0&&n.k!=='dec'&&n.k!=='pill'?n.c:'tx'})));return n};
 const ar=(d,c)=>g.push(`<path d="${d}" fill="none" stroke-width="1.6" marker-end="url(#ar)" style="stroke:var(--${c||'mu'})"/>`);
 const CX=380,LX=200,RX=572,LW=300,RW=300;
 const s0=node({k:'pill',x:CX,y:8,w:100,c:'mu',l:['Mulai']});
 const pj=paper?s0:node({k:'box',x:CX,y:62,w:520,c:'c1',tab:'Awal',l:['Masuk akun, lalu buat Pekerjaan baru','Data awal: Mulai kosong atau Pakai data contoh']});if(!paper)ar(`M${CX},${s0.b}V${pj.y-2}`);
 const io=node({k:'io',x:CX,y:pj.b+(paper?24:28),w:520,c:'c1',tab:'1.1',l:['Impor data (semua berkas di 1.1)','GPM harian · stasiun hujan · KML/KMZ batas DAS dan sungai','DEM · tutupan lahan · jenis tanah · hujan jam-jaman','Template hujan otomatis dari batas DAS']});ar(`M${CX},${pj.b}V${io.y-2}`);
 const sy=io.b+30;const ln=d=>g.push(`<path d="${d}" fill="none" stroke-width="1.6" style="stroke:var(--mu)"/>`);g.push(`<path d="M${CX},${io.b}V${sy}" fill="none" stroke-width="1.6" style="stroke:var(--mu)"/><path d="M${LX},${sy}H${RX}" fill="none" stroke-width="1.6" style="stroke:var(--mu)"/>`);
 g.push(T(LX,sy-7,'ANALISIS HUJAN',{fs:10.5,b:1,c:'mu'}),T(RX,sy-7,'KARAKTERISTIK DAS',{fs:10.5,b:1,c:'mu'}));
 // kiri
 const l1=node({k:'box',x:LX,y:sy+44,w:LW,c:'c1',tab:'Tab 1',l:['Data hujan harian GPM','Pilih rentang tahun','Periksa kualitas dan kelengkapan data']});ar(`M${LX},${sy}V${l1.y-2}`);
 const l2=node({k:'box',x:LX,y:l1.b+28,w:LW,c:'c2',tab:'Tab 2',l:['Koreksi bias GPM','Bandingkan dengan stasiun hujan','Rasio, MAE, per interval, quantile mapping']});ar(`M${LX},${l1.b}V${l2.y-2}`);
 const d1=node({k:'dec',x:LX,y:l2.b+28,w:250,c:'c2',l:['Validitas','memadai?']});ar(`M${LX},${l2.b}V${d1.y-2}`);
 ar(`M${d1.L},${d1.m}H${LX-LW/2-26}V${l2.m}H${l2.L-2}`,'c2');g.push(T(LX-LW/2-22,d1.m+16,'Tidak:',{fs:10.5,b:1,c:'c2',a:'start'}),T(LX-LW/2-22,d1.m+29,'ubah metode',{fs:10.5,a:'start'}),T(LX-LW/2-22,d1.m+42,'atau periksa data',{fs:10.5,a:'start'}));
 const l3=node({k:'box',x:LX,y:d1.b+40,w:LW,c:'c1',tab:'Tab 3',l:['Hujan wilayah','Bobot % luas sub-DAS terhadap sel GPM','Centang “Pakai bobot”']});ar(`M${LX},${d1.b}V${l3.y-2}`,'c3');
 g.push(T(LX+8,d1.b+16,'Ya / bersyarat: centang',{fs:10.5,b:1,c:'c3',a:'start'}),T(LX+8,d1.b+29,'“Pakai GPM terkoreksi”',{fs:10.5,c:'c3',a:'start'}));
 const l4=node({k:'box',x:LX,y:l3.b+28,w:LW,c:'c3',tab:'Tab 4',l:['Analisis frekuensi','Hujan harian maksimum tahunan wilayah','Uji outlier Grubbs-Beck','Uji konsistensi, trend, stasioner, persistensi','Uji homogenitas Pettitt, SNHT','Uji Chi² dan Smirnov-Kolmogorov','Gumbel, LP III, Log Normal, GEV-Max (4 metode)']});ar(`M${LX},${l3.b}V${l4.y-2}`);
 const l5=node({k:'box',x:LX,y:l4.b+28,w:LW,c:'c3',tab:'Tab 4',l:['Hujan rencana wilayah R_T','Kala ulang 1,01–1000 tahun; PMP','ARF, faktor 1,13, selang kepercayaan, IDF']});ar(`M${LX},${l4.b}V${l5.y-2}`);
 const l6=node({k:'box',x:LX,y:l5.b+28,w:LW,c:'c1',tab:'Tab 5',l:['Hyetograf hujan rencana','Pola: Mononobe-ABM, Tanimoto, SCS I–III, Huff, empiris','Durasi kritis: ≥ tc, Qp terbesar']});ar(`M${LX},${l5.b}V${l6.y-2}`);
 // kanan
 const sw=92,ry=sy+44,subs=[['Topografi','DEM, sungai'],['Jenis tanah','→ HSG A–D'],['Tutupan lahan','→ kelas TR-55']].map((t,i)=>node({k:'box',x:RX+(i-1)*(sw+12),y:ry,w:sw,c:'c1',l:t}));
 ar(`M${RX},${sy}V${ry-2}`);ar(`M${RX},${sy+10}H${subs[0].x}V${ry-2}`);ar(`M${RX},${sy+10}H${subs[2].x}V${ry-2}`);
 const r1=node({k:'box',x:RX,y:subs[0].b+28,w:RW,c:'c1',tab:'Tab 3',l:['Parameter DAS','Batas DAS otomatis dari titik outlet (pilihan)','A, L, Lc, S dari KMZ dan DEM','CN otomatis: WorldCover dan HYSOGs250m','CN tertimbang luas (TR-55, AMC II)','Opsional: koreksi CN terhadap lereng']});
 subs.forEach(s=>ar(`M${s.x},${s.b}V${s.b+12}H${RX}V${r1.y-2}`));
 const r1g=node({k:'box',x:RX,y:r1.b+28,w:RW,c:'c3',tab:'Tab 3',l:['GIUH (pilihan)','Ct, Cp Snyder dari orde sungai','untuk DAS tanpa data debit']});ar(`M${RX},${r1.b}V${r1g.y-2}`);
 const r2=node({k:'box',x:RX,y:r1g.b+28,w:RW,c:'c1',tab:'Tab 5',l:['Estimasi parameter model','A, L, Lc, S, CN mengikuti tab 3, per sub-DAS','Ct, Cp (isi sendiri atau GIUH), AMC']});ar(`M${RX},${r1g.b}V${r2.y-2}`);
 // gabung
 const my=Math.max(l6.b,r2.b)+40;const m1=node({k:'box',x:CX,y:my,w:400,c:'c1',tab:'Tab 5',l:['Hidrograf banjir rencana','Hujan efektif SCS-CN','HSS SCS, Snyder, ITB, Nakayasu → Qp dan PMF','Per sub-DAS + Muskingum, atau DAS utuh','Cek kewajaran dan kurva Creager']});
 const an=node({k:'box',x:CX,y:m1.b+28,w:400,c:'c3',tab:'Tab 6',l:['Analisis lanjutan','Kepekaan parameter dan skenario otomatis','Banjir kejadian nyata (IMERG 30 menit)','Pasangan kedua: Green-Ampt + HSS Snyder','HSS Gama I, Rasional, rumus lama, program lain','Uji Anderson-Darling, PPCC, L-moment, MGBT','Selang kepercayaan; hujan rencana per titik']});ar(`M${CX},${m1.b}V${an.y-2}`);
 ln(`M${LX},${l6.b}V${my-16}H${CX}`);ln(`M${RX},${r2.b}V${my-16}H${CX}`);ar(`M${CX},${my-16}V${my-2}`);
 const d2=node({k:'dec',x:CX,y:an.b+28,w:270,c:'c2',l:['Ada data debit/TMA','teramati?']});ar(`M${CX},${an.b}V${d2.y-2}`);
 const k1=node({k:'box',x:CX,y:d2.b+38,w:330,c:'c2',tab:'Tab 7',l:['Kalibrasi parameter','CN dan faktor waktu kT, NSE, PBIAS, KGE','Kalibrasi otomatis terhadap debit atau TMA']});ar(`M${CX},${d2.b}V${k1.y-2}`,'c3');g.push(T(CX+8,d2.b+20,'Ya',{fs:10.5,b:1,c:'c3',a:'start'}));
 const d3=node({k:'dec',x:CX,y:k1.b+28,w:290,c:'c2',l:['Memenuhi fungsi objektif?','NSE > 0,5; |PBIAS| < 25%']});ar(`M${CX},${k1.b}V${d3.y-2}`);
 ar(`M${d3.L},${d3.m}H${CX-215}V${k1.m}H${k1.L-2}`,'c2');g.push(T(CX-211,d3.m+16,'Tidak:',{fs:10.5,b:1,c:'c2',a:'start'}),T(CX-211,d3.m+29,'ubah parameter',{fs:10.5,a:'start'}),T(CX-211,d3.m+42,'atau periksa data',{fs:10.5,a:'start'}));
 const k2=node({k:'box',x:CX,y:d3.b+38,w:330,c:'c3',tab:'Tab 7',l:['Validasi','Parameter terkalibrasi pada kejadian lain','Frekuensi debit teramati (AWLR)','Pakai parameter terkalibrasi di tab 5']});ar(`M${CX},${d3.b}V${k2.y-2}`,'c3');g.push(T(CX+8,d3.b+20,'Ya',{fs:10.5,b:1,c:'c3',a:'start'}));
 const w1=node({k:'box',x:CX,y:k2.b+40,w:360,c:'c1',tab:'Tab 8',l:['Penelusuran banjir waduk','Level pool (modified Puls), pelimpah','Outflow, TMA maksimum, semua kala ulang dan PMF','Banjir desain dan tinggi jagaan SNI 3432','Keruntuhan bendungan (pilihan)']});ar(`M${CX},${k2.b}V${w1.y-2}`);
 ar(`M${d2.R},${d2.m}H${CX+235}V${w1.y-14}H${CX+60}V${w1.y-2}`,'mu');g.push(T(CX+150,d2.m-20,'Tidak: pakai',{fs:10.5,b:1,c:'mu',a:'start'}),T(CX+150,d2.m-7,'parameter awal',{fs:10.5,a:'start'}));
 const da=node({k:'box',x:CX,y:w1.b+40,w:360,c:'c3',tab:'Tab 9',l:['Ketersediaan air','ET0 Penman-Monteith; F.J. Mock atau NRECA','Debit andalan Q80/Q90, kurva durasi debit','Perkiraan musim (BMKG)']});ar(`M${CX},${w1.b}V${da.y-2}`);
 const oy=da.b+40,o1=node({k:'box',x:CX-140,y:oy,w:240,c:'c1',tab:'Tab 10',l:['Plotting peta','Hujan, elevasi, tanah, tutupan lahan','A4/A3, legenda, lampiran data']}),o2=node({k:'box',x:CX+140,y:oy,w:240,c:'mu',tab:'Tab 11',l:['Export dan laporan','Excel berumus, Word, PDF, HEC-HMS','Narasi AI dan daftar cek analisa']});
 ar(`M${CX},${da.b}V${da.b+16}H${o1.x}V${oy-2}`);ar(`M${CX},${da.b+16}H${o2.x}V${oy-2}`);
 const sy2=Math.max(o1.b,o2.b)+34;ln(`M${o1.x},${o1.b}V${sy2-16}H${o2.x}V${o2.b}`);let e1;
 if(paper){e1=node({k:'pill',x:CX,y:sy2,w:100,c:'mu',l:['Selesai']});ar(`M${CX},${sy2-16}V${sy2-2}`)}
 else{const sb=node({k:'box',x:CX,y:sy2,w:400,c:'c3',tab:'Simpan',l:['Simpan dan bagikan','Tersimpan otomatis di HP dan cloud','Kerja bersama 2–4 orang, Ruang publikasi']});ar(`M${CX},${sy2-16}V${sy2-2}`);
  e1=node({k:'pill',x:CX,y:sb.b+30,w:100,c:'mu',l:['Selesai']});ar(`M${CX},${sb.b}V${e1.y-2}`)}
 const H=e1.b+10;
 return `<div class="sc"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagram alur: impor data, cabang analisis hujan (data GPM, koreksi bias, hujan wilayah, analisis frekuensi, hujan rencana, hyetograf) dan cabang karakteristik DAS (topografi, jenis tanah, tutupan lahan, parameter DAS, CN), bergabung menjadi hidrograf banjir rencana per sub-DAS atau DAS utuh, analisis lanjutan, lalu kalibrasi dan validasi bila ada data teramati, penelusuran waduk, plotting peta, serta ekspor dan laporan" style="width:100%;min-width:640px;max-width:${W}px;height:auto;display:block;margin:0 auto" font-family="inherit"><defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" style="fill:var(--mu)"/></marker></defs>${g.join('')}</svg></div>`}
// Diagram alur versi HP: satu kolom (lebar 360), tidak perlu digeser ke samping
function flowSvgN(){const W=360,LH=16,g=[],CX=180,BW=300,XL=12,XR=348,T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||12}" ${o.b?'font-weight="700"':''} text-anchor="${o.a||'middle'}" style="fill:var(--${o.c||'tx'})">${esc(s)}</text>`;
 const node=(n)=>{n.w=n.w||BW;n.x=n.x||CX;n.h=n.h||(n.k==='pill'?32:n.k==='dec'?n.l.length*LH+44:n.l.length*LH+20);n.m=n.y+n.h/2;n.b=n.y+n.h;n.L=n.x-n.w/2;n.R=n.x+n.w/2;const st=`style="fill:var(--sf);stroke:var(--${n.c})" stroke-width="1.8"`;
  if(n.k==='pill')g.push(`<rect x="${n.L}" y="${n.y}" width="${n.w}" height="${n.h}" rx="16" ${st}/>`);
  else if(n.k==='io'){const s=12;g.push(`<polygon points="${n.L+s},${n.y} ${n.R+s},${n.y} ${n.R-s},${n.b} ${n.L-s},${n.b}" ${st}/>`)}
  else if(n.k==='dec')g.push(`<polygon points="${n.x},${n.y} ${n.R},${n.m} ${n.x},${n.b} ${n.L},${n.m}" ${st}/>`);
  else g.push(`<rect x="${n.L}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" ${st}/>`);
  if(n.tab){const tw=Math.max(40,n.tab.length*7+8);g.push(`<rect x="${n.R-6-tw}" y="${n.y-8}" width="${tw}" height="16" rx="8" style="fill:var(--${n.c})"/><text x="${n.R-6-tw/2}" y="${n.y+4}" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">${n.tab}</text>`)}
  const hd=n.k!=='dec',t0=n.m-(n.l.length-1)*LH/2+4;n.l.forEach((s,j)=>g.push(T(n.x,t0+j*LH,s,{fs:j===0&&hd?(n.fs||13):(n.fs?n.fs-1:12),b:j===0&&hd,c:j===0&&hd&&n.k!=='pill'?n.c:'tx'})));return n};
 const ar=(d,c)=>g.push(`<path d="${d}" fill="none" stroke-width="1.6" marker-end="url(#arn)" style="stroke:var(--${c||'mu'})"/>`),ln=d=>g.push(`<path d="${d}" fill="none" stroke-width="1.6" style="stroke:var(--mu)"/>`);
 let cur=null;const nx=(o,gap,col)=>{const n=node({k:'box',...o,y:cur.b+(gap||26)});ar(`M${n.x},${cur.b}V${n.y-2}`,col);cur=n;return n};
 const lbl=(x,y,a,b,c,an)=>g.push(T(x,y,a,{fs:10.5,b:1,c,a:an||'start'}),T(x,y+13,b,{fs:10.5,a:an||'start'}));
 const grp=(y0,y1)=>g.unshift(`<rect x="22" y="${y0}" width="316" height="${y1-y0}" rx="12" fill="none" stroke-width="1.2" stroke-dasharray="5 4" style="stroke:var(--bd)"/>`);
 cur=node({k:'pill',y:8,w:110,c:'mu',l:['Mulai']});
 nx({c:'c1',tab:'Awal',l:['Pekerjaan baru','Masuk akun, lalu buat Pekerjaan baru','Data awal: kosong atau data contoh']});
 const io=nx({k:'io',w:288,c:'c1',tab:'1.1',l:['Impor data (semua berkas di 1.1)','GPM harian, stasiun hujan,','KML/KMZ batas DAS dan sungai,','DEM, tutupan lahan, jenis tanah,','hujan jam-jaman','Template hujan otomatis dari batas DAS']});
 // cabang 1: analisis hujan
 const fy=io.b+16,ga=fy+12;ln(`M${CX},${io.b}V${fy}H${XR}`);g.push(T(34,ga+18,'CABANG 1',{fs:10.5,b:1,c:'mu',a:'start'}),T(34,ga+31,'ANALISIS HUJAN',{fs:10.5,b:1,c:'mu',a:'start'}));
 cur={b:fy};const a1=nx({c:'c1',tab:'Tab 1',l:['Data hujan harian GPM','Pilih rentang tahun','Periksa kualitas dan kelengkapan']},ga+44-fy);
 const a2=nx({c:'c2',tab:'Tab 2',l:['Koreksi bias GPM','Bandingkan dengan stasiun hujan','Rasio, MAE, per interval,','quantile mapping']});
 const d1=nx({k:'dec',w:220,c:'c2',l:['Validitas','memadai?']});ar(`M${d1.L},${d1.m}H${XL}V${a2.m}H${a2.L-2}`,'c2');lbl(XL+4,d1.m+16,'Tidak:','ubah metode','c2');
 const a3=nx({c:'c1',tab:'Tab 3',l:['Hujan wilayah','Bobot % luas sub-DAS terhadap sel GPM','Centang “Pakai bobot”']},40,'c3');lbl(CX+8,d1.b+15,'Ya / bersyarat: centang','“Pakai GPM terkoreksi”','c3');
 nx({c:'c3',tab:'Tab 4',l:['Analisis frekuensi','Hujan harian maksimum tahunan wilayah','Uji outlier Grubbs-Beck','Uji konsistensi, trend, stasioner,','persistensi','Uji homogenitas Pettitt, SNHT','Uji Chi² dan Smirnov-Kolmogorov','Gumbel, LP III, Log Normal, GEV-Max']});
 nx({c:'c3',tab:'Tab 4',l:['Hujan rencana wilayah R_T','Kala ulang 1,01–1000 tahun; PMP','ARF, faktor 1,13, selang kepercayaan,','IDF']});
 const a6=nx({c:'c1',tab:'Tab 5',l:['Hyetograf hujan rencana','Mononobe-ABM, Tanimoto, SCS I–III,','Huff, empiris','Durasi kritis: ≥ tc, Qp terbesar']});grp(ga,a6.b+14);
 // cabang 2: karakteristik DAS (dikerjakan sejajar dengan cabang 1)
 const gb=a6.b+40,sy=gb+56;g.push(T(34,gb+18,'CABANG 2',{fs:10.5,b:1,c:'mu',a:'start'}),T(34,gb+31,'KARAKTERISTIK DAS',{fs:10.5,b:1,c:'mu',a:'start'}));
 const subs=[['Topografi','DEM, sungai'],['Jenis tanah','→ HSG A–D'],['Tutupan lahan','→ TR-55']].map((t,i)=>node({k:'box',x:CX+(i-1)*100,y:sy,w:94,fs:12,c:'c1',l:t}));
 ln(`M${XR},${fy}V${sy-14}H${subs[0].x}`);subs.forEach(q=>ar(`M${q.x},${sy-14}V${sy-2}`));
 cur=node({k:'box',y:subs[0].b+28,c:'c1',tab:'Tab 3',l:['Parameter DAS','Batas DAS otomatis dari titik outlet (pilihan)','A, L, Lc, S dari KMZ dan DEM','CN otomatis: WorldCover dan HYSOGs250m','CN tertimbang luas (TR-55, AMC II)','Opsional: koreksi CN terhadap lereng']});subs.forEach(q=>ar(`M${q.x},${q.b}V${q.b+12}H${CX}V${cur.y-2}`));
 nx({c:'c3',tab:'Tab 3',l:['GIUH (pilihan)','Ct, Cp Snyder dari orde sungai','untuk DAS tanpa data debit']});
 const b3=nx({c:'c1',tab:'Tab 5',l:['Estimasi parameter model','A, L, Lc, S, CN mengikuti tab 3, per sub-DAS','Ct, Cp (isi sendiri atau GIUH), AMC']});grp(gb,b3.b+14);
 // gabung
 const my=b3.b+46;ln(`M${CX},${a6.b}V${a6.b+20}H${XL}V${my-16}H${CX}`);ln(`M${CX},${b3.b}V${my-16}`);cur={b:my-16};
 nx({c:'c1',tab:'Tab 5',l:['Hidrograf banjir rencana','Hujan efektif SCS-CN','HSS SCS, Snyder, ITB, Nakayasu','→ Qp dan PMF','Per sub-DAS + Muskingum, atau DAS utuh','Cek kewajaran dan kurva Creager']},14);
 nx({c:'c3',tab:'Tab 6',l:['Analisis lanjutan','Kepekaan parameter dan skenario otomatis','Banjir kejadian nyata (IMERG 30 menit)','Pasangan kedua: Green-Ampt + HSS Snyder','HSS Gama I, Rasional, rumus lama,','program lain','Uji Anderson-Darling, PPCC, L-moment, MGBT','Selang kepercayaan; hujan rencana per titik']});
 const d2=nx({k:'dec',w:240,c:'c2',l:['Ada data debit/TMA','teramati?']});
 const k1=nx({c:'c2',tab:'Tab 7',l:['Kalibrasi parameter','CN dan faktor waktu kT','NSE, PBIAS, KGE','Kalibrasi otomatis terhadap','debit atau TMA']},38,'c3');g.push(T(CX+8,d2.b+20,'Ya',{fs:10.5,b:1,c:'c3',a:'start'}));
 const d3=nx({k:'dec',w:260,c:'c2',l:['Memenuhi fungsi objektif?','NSE > 0,5; |PBIAS| < 25%']});ar(`M${d3.L},${d3.m}H${XL}V${k1.m}H${k1.L-2}`,'c2');lbl(XL+4,d3.m+16,'Tidak:','ubah parameter','c2');
 nx({c:'c3',tab:'Tab 7',l:['Validasi','Parameter terkalibrasi pada','kejadian lain','Frekuensi debit teramati (AWLR)','Pakai parameter terkalibrasi di tab 5']},38,'c3');g.push(T(CX+8,d3.b+20,'Ya',{fs:10.5,b:1,c:'c3',a:'start'}));
 const w1=nx({c:'c1',tab:'Tab 8',l:['Penelusuran banjir waduk','Level pool (modified Puls), pelimpah','Outflow, TMA maksimum,','semua kala ulang dan PMF','Banjir desain, jagaan SNI 3432','Keruntuhan bendungan (pilihan)']},40);
 ar(`M${d2.R},${d2.m}H${XR}V${w1.y-14}H${CX+40}V${w1.y-2}`);lbl(XR-4,d2.m+16,'Tidak: pakai','parameter awal','mu','end');
 const da=nx({c:'c3',tab:'Tab 9',l:['Ketersediaan air','ET0 Penman-Monteith','Neraca air F.J. Mock atau NRECA','Debit andalan Q80/Q90, kurva durasi','Perkiraan musim (BMKG)']},30);
 const oy=da.b+34,o1=node({k:'box',x:CX-77,y:oy,w:146,fs:12,c:'c1',tab:'Tab 10',l:['Plotting peta','Hujan, elevasi,','tanah, lahan','A4/A3, legenda']}),o2=node({k:'box',x:CX+77,y:oy,w:146,fs:12,c:'mu',tab:'Tab 11',l:['Export, laporan','Excel, Word, PDF,','isian HEC-HMS','Narasi AI']});
 ar(`M${CX},${da.b}V${da.b+14}H${o1.x}V${oy-2}`);ar(`M${CX},${da.b+14}H${o2.x}V${oy-2}`);
 const sy2=Math.max(o1.b,o2.b)+30;ln(`M${o1.x},${o1.b}V${sy2-14}H${o2.x}V${o2.b}`);cur={b:sy2-14};
 nx({c:'c3',tab:'Simpan',l:['Simpan dan bagikan','Tersimpan otomatis di HP dan cloud','Kerja bersama 2–4 orang','Ruang publikasi']},14);
 const e1=nx({k:'pill',w:110,c:'mu',l:['Selesai']}),H=e1.b+10;
 return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagram alur (tampilan HP): masuk akun dan Pekerjaan baru, impor data, cabang analisis hujan dan cabang karakteristik DAS, hidrograf banjir rencana, kalibrasi dan validasi bila ada data teramati, penelusuran waduk, ketersediaan air, plotting peta, ekspor dan laporan, simpan dan bagikan" style="width:100%;max-width:440px;height:auto;display:block;margin:0 auto" font-family="inherit"><defs><marker id="arn" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" style="fill:var(--mu)"/></marker></defs>${g.join('')}</svg>`}
function readmeHtml(){const tb=(h,rows)=>`<div class="sc"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td style="white-space:normal">${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
 const sec=(ti,body,open)=>`<details class="card"${open?' open':''}><summary>${ti}</summary>${body}</details>`;
 return `<div class="card"><h2>Readme</h2><div class="sub">Panduan singkat penggunaan aplikasi Hidrologi Nusantara: hujan rencana, hidrograf banjir, dan ketersediaan air. Tersedia sebagai aplikasi Android dan website (aplikasi-hidrologi.web.app). Seluruh perhitungan dilakukan di perangkat Anda; isian Pekerjaan disimpan di perangkat dan, bila Anda masuk akun, juga di cloud.</div></div>`+
 sec('1. Tujuan aplikasi',`<p>Aplikasi ini mengolah data curah hujan satelit GPM IMERG harian untuk (a) memeriksa kualitas data, (b) mengoreksi bias terhadap stasiun hujan, (c) menghitung hujan rencana dengan beberapa distribusi probabilitas beserta uji kecocokannya, (d) menyusun hidrograf banjir rencana dengan hidrograf satuan sintetis (HSS) SCS, Snyder, ITB, dan Nakayasu, (e) menelusuri banjir di waduk, dan (f) menghitung debit andalan.</p><p>Metode mengikuti SNI 2415:2016 dan Modul Balai Teknik Bendungan 2022, dengan padanan HEC-HMS agar hasilnya dapat diperiksa ulang.</p>`,1)+
 sec('2. Diagram alur kegiatan',`<div class="flw">${flowSvg()}</div><div class="fln">${flowSvgN()}</div>`+`<div class="sm mt">Cabang analisis hujan menghasilkan hujan rencana, cabang karakteristik DAS menghasilkan parameter DAS; keduanya bertemu di hidrograf banjir (tab 5). Koreksi bias dan bobot hujan wilayah bersifat pilihan: bila tidak dicentang, analisis memakai GPM sebelum koreksi dan rata-rata aritmetik. GIUH hanya perlu bila tidak ada data debit. Label di pojok kotak menunjukkan tab tempat langkah itu dikerjakan.</div>`,1)+
 sec('3. Langkah penggunaan',`<p style="margin-top:0"><b>Awal. Pekerjaan baru.</b> Masuk akun, lalu buat Pekerjaan baru: nama, deskripsi, lokasi, pembuat, sistem koordinat, zona waktu, dan data awal (Mulai kosong, atau Pakai data contoh DAS Way Apu untuk belajar). Satu Pekerjaan untuk satu kegiatan; semua isian tersimpan otomatis sehingga tidak perlu diisi ulang.</p><ol style="padding-left:20px;margin:0;line-height:1.65">
 <li><b>Tab 1. Data.</b> Semua berkas diimpor di 1.1 Impor data (GPM, stasiun, batas DAS/sungai, DEM, tutupan lahan, jenis tanah); tanda ✓/✗ menunjukkan berhasil atau gagal dibaca. Gunakan data bawaan atau unggah berkas Excel atau CSV milik Anda. Pilih rentang tahun yang dipakai (misalnya 2000–2024), lalu periksa statistik dan kualitas data.</li>
 <li><b>Tab 2. Koreksi bias.</b> Tiga langkah berurutan: 2.1 pilih stasiun pembanding dan geser hari (lag), lalu periksa kecocokannya; 2.2 pilih metode koreksi (rasio, MAE, per interval, atau quantile mapping) dengan bantuan tabel perbandingan status validitas (VALID, VALID BERSYARAT, TIDAK VALID); 2.3 putuskan apakah GPM terkoreksi dipakai untuk tab 4 dan 5.</li>
 <li><b>Tab 3. DAS dan hujan wilayah.</b> Dari KML/KMZ batas DAS dan sungai (DEM opsional) dihitung A, L, Lc, dan S; dari tutupan lahan dan jenis tanah dihitung CN tertimbang (TR-55 atau CN Indonesia). Periksa kartu Parameter DAS (nilai tiap sub-DAS, penelusuran Muskingum atau Muskingum-Cunge, λ, AWC, % kedap air). GIUH memberi Ct dan Cp bila tidak ada data debit. Lalu pilih metode hujan wilayah (sel grid, Thiessen, isohyet, atau aritmetik) dan centang “Pakai bobot”.</li>
 <li><b>Tab 4. Hujan rencana.</b> <span>Periksa data (pencilan, konsistensi, trend), pilih distribusi yang lolos uji Chi² dan Smirnov-Kolmogorov, lalu baca hujan rencana kala ulang 1,01 sampai 1000 tahun, PMP Hershfield, ARF, dan kurva IDF.</span></li>
 <li><b>Tab 5. Hidrograf banjir rencana.</b> <span>Parameter DAS terisi dari tab 3. Pilih kala ulang (termasuk PMF) dan HSS di bilah atas, lalu durasi dan pola hujan jam-jaman, rumus tc, dan aliran dasar. Hasilnya hidrograf SCS, Snyder, ITB, dan Nakayasu beserta debit semua kala ulang.</span> <span>Cek kewajaran memeriksa kecepatan aliran, Δt terhadap lag, keseimbangan volume, urutan Q100 &lt; Q0,5PMF &lt; QPMF, dan kurva Creager (C20–C150).</span></li>
 <li><b>Tab 6. Analisis lanjutan.</b> <span>Kartu pembanding, boleh dilewati: uji sensitivitas, kepekaan CN dan waktu tunda, skenario otomatis, dua pasangan metode, HSS Gama I, hujan efektif (φ, Horton, Green-Ampt), metode Rasional, dan SNI 2415. Kelompok hujan rencana berisi pengaruh tahun tertentu, selang kepercayaan, uji statistik lanjutan, dan hujan rencana per titik GPM.</span> <span>Banjir kejadian nyata menghitung hidrograf dari hujan per jam yang benar-benar terjadi.</span></li>
 <li><b>Tab 7. Kalibrasi dan validasi.</b> Tempel kejadian banjir teramati (hujan, debit, dan/atau TMA). Kalibrasi otomatis mencari CN dan faktor waktu k<sub>T</sub>; hasil dinilai dengan NSE dan PBIAS (memenuhi bila NSE &gt; 0,5 dan |PBIAS| &lt; 25%), lalu diuji pada kejadian validasi. Bila memenuhi, pakai parameter terkalibrasi untuk tab 5. Tanpa data teramati, langkah ini dilewati. Bila ada debit maksimum tahunan (AWLR), analisis frekuensi debit membandingkan debit rencana teramati dengan Qp HSS. Kartu Saran HSS menilai keempat HSS: dengan data teramati lewat kalibrasi dan validasi, tanpa data lewat kewajaran waktu tunda, konsistensi antarmetode, debit spesifik, dan kepekaan.</li>
 <li><b>Tab 8. Penelusuran waduk.</b> Isi lengkung kapasitas, elevasi mercu, lebar pelimpah, dan pintu bila ada. Hidrograf inflow ditelusuri dengan modified Puls untuk mendapatkan outflow, TMA maksimum, dan reduksi puncak tiap kala ulang dan PMF. Kartu SNI 3432:2020 menentukan banjir desain dan tinggi jagaan.<span> Kartu Keruntuhan bendungan memperkirakan debit bila bendungan jebol.</span></li>
 <li><b>Tab 9. Debit andalan.</b> Hitung ET0 (Penman-Monteith, Hargreaves, atau isian), debit bulanan F.J. Mock atau NRECA dari hujan wilayah GPM, debit andalan Q80/Q90 tiap bulan, kurva durasi debit, dan perkiraan debit musim dari prakiraan musim BMKG. Ganti data iklim awal dengan data stasiun klimatologi.</li>
 <li><b>Tab 10. Plotting peta.</b> Pilih tema (hujan dan DAS, elevasi, jenis tanah, atau tutupan lahan), peta dasar, dan lapisan beserta opacity-nya, geser dan perbesar peta, lalu unduh lembar A4 atau A3 sebagai PDF, PNG, atau SVG.</li>
 <li><b>Tab 11. Export dan laporan.</b> Unduh seluruh hasil dalam satu berkas Excel berumus, isian HEC-HMS, serta laporan format jurnal dua kolom (Word dan PDF).</li>
 <li><b>Tab 12. Readme.</b> Panduan ini dan uji acuan perhitungan (benchmark).</li></ol>`)+
 sec('4. Pekerjaan, akun, dan berbagi',`<ul style="padding-left:20px;margin:0;line-height:1.65">
 <li><b>Simpan.</b> Masuk dengan email atau akun Google. Pekerjaan tersimpan otomatis di perangkat dan di cloud, sehingga dapat dibuka lagi di HP atau website tanpa input ulang. Ekspor dan impor berkas .hidro.json untuk cadangan.</li>
 <li><b>Kerja bersama.</b> Ajak 2–4 orang dengan kode undangan. Edit dilakukan bergiliran (anggota lain melihat), dengan ruang diskusi di setiap Pekerjaan.</li>
 <li><b>Ruang publikasi.</b> Bagikan ringkasan hasil (koreksi bias, uji data, hujan rencana, debit banjir, PMP) agar dapat dibandingkan, disukai, dan dikomentari pengguna lain.</li>
 <li><b>Ruang chat.</b> Obrolan umum antarpengguna. Tekan tahan nama atau pesan 2 detik untuk melihat profil atau mengirim pesan pribadi. Email dan nomor WA tidak ditampilkan.</li>
 <li><b>Peta DAS 2D/3D.</b> Menu Lainnya atau tombol di bawah peta tab 3: peta layar penuh dengan lapisan berkelompok (centang, transparansi, label, zoom ke lapisan, unduh GeoJSON/KML), info nilai saat objek diketuk, legenda, pencarian nama, koordinat dan elevasi, tombol 3D, dan simpan gambar. Peta dasar: Tanpa, Jalan, Satelit, Hibrida, Topografi, Citra Esri, Topografi Esri. Perlu internet.</li>
 <li><b>Website.</b> Buka aplikasi-hidrologi.web.app di Chrome desktop untuk layar lebar dengan menu langkah di kiri. Isinya sama dengan aplikasi Android; sidik jari hanya ada di aplikasi Android.</li>
 <li><b>Keamanan.</b> Aplikasi terkunci lagi bila ditinggal. Atur waktunya di Setelan, Keamanan, Kunci otomatis (bawaan, 10 detik, 1 menit, 5 menit, 15 menit, atau mati). Buka kunci dengan sidik jari atau kata sandi. Website dilindungi Firebase App Check dari akses otomatis.</li>
 <li><b>Bahasa.</b> Indonesia, English, 中文, dan 日本語. Excel dan laporan Word/PDF tetap berbahasa Indonesia.</li></ul>`)+
 sec('5. Format data masukan',tb(['Data','Format yang dibaca'],[
 ['GPM','Berkas .xlsx atau .csv. Satu kolom tanggal (harian) dan satu kolom untuk tiap titik GPM, dengan nama kolom diawali “GPM”. Satu sheet per titik juga dikenali, demikian pula format unduhan Giovanni. Satuan mm/hari. Sel kosong dianggap tidak ada data. Minimal 365 hari data.'],
 ['Stasiun hujan','Format sama seperti GPM: satu kolom tanggal dan satu kolom tiap stasiun. Sel kosong atau tanda “-” dianggap tidak ada data. Berkas gabungan GPM dan stasiun diperbolehkan, kolom bernama “GPM …” dipisahkan otomatis.'],
 ['Template hujan','Tombol Unduh template di 1.1 menyiapkan Excel untuk GPM (semua sel 0,1° yang menyentuh batas DAS, lengkap dengan koordinat) atau stasiun hujan. Satu berkas berlaku untuk semua sub-DAS. Tanggal hh/bb/tttt dan desimal koma dikenali khusus pada berkas template.'],
 ['Tutupan lahan dan jenis tanah','Tab 3 menerima KML/KMZ atau shapefile poligon. Shapefile dikemas dalam satu ZIP (berisi .shp, .dbf, .prj; .cpg bila ada), atau pilih berkas .shp, .dbf, .prj sekaligus. Sistem koordinat: WGS84 geografis, UTM, atau Transverse Mercator (TM-3) sesuai .prj. Pilih kolom atribut kelas, lalu periksa padanan kelas ke tabel CN (TR-55) dan kelompok hidrologi tanah A–D.'],
 ['Sub-DAS, batas DAS, dan sungai','Tiap data punya kolom impor sendiri di 1.1. Isi Sub-DAS atau Batas DAS, lalu Sungai. Debit dan CN dihitung dari sub-DAS; batas DAS dipakai untuk peta, pemotongan DEM, dan pemeriksaan luas. Berkas gabungan tetap bisa diimpor di kolom Sub-DAS.'],
 ['Peta: KMZ dan DEM','Tab 3 (DAS & hujan wilayah) menerima KML/KMZ (poligon = sub-DAS, garis = sungai, titik = koordinat GPM) dan DEM GeoTIFF (geografis, UTM WGS84/DGN95; tanpa kompresi, LZW, Deflate, PackBits) atau ASCII grid. DEM otomatis dipotong ke batas DAS (+3%) dan diperkecil sampai ukuran maksimum. Dari sungai dan DEM dihitung L, Lc, elevasi hulu/tengah/hilir, dan kemiringan; hasilnya dapat dikirim ke tab 5.'],
 ['Parameter DAS (opsional)','Sheet bernama “DAS” berisi pasangan nama dan nilai: A, L, S, Lc, CN, Ct, Cp, F, dan Td.']])+`<div class="sm mt">Pustaka pembaca Excel sudah ada di dalam aplikasi, sehingga impor berkas Excel tetap berfungsi tanpa internet.</div>`)+
 sec('6. Metode dan rumus',tb(['Tahap','Metode dan rumus','Keterangan'],[
 ['Hujan areal','Rata-rata aritmetik seluruh titik GPM pada hari yang sama, atau berbobot (sel grid, poligon Thiessen, isohyet IDW) bila “Pakai bobot” dicentang di tab 3','Dipakai untuk analisis frekuensi dan koreksi bias'],
 ['Deret maksimum tahunan','Hujan harian terbesar pada tiap tahun','Dasar seluruh analisis frekuensi'],
 ['Distribusi probabilitas','Gumbel (momen, Hydrognomon), Gumbel SNI 2415:2016 (Yn, Sn), Log Pearson III (skew positif maupun negatif), Pearson III, Log Normal 2 dan 3 parameter, GEV-Max (metode momen, L-moments, kappa specified, kappa specified L-moments)','Rumus mengikuti kode sumber Hydrognomon (stat2.pas dan prob.pas)'],
 ['Uji kecocokan','Smirnov-Kolmogorov, Chi-kuadrat, dan tabel Kolmogorov-Smirnov 27 distribusi pada α 1%, 5%, 10%','Hasil: diterima atau ditolak'],
 ['Koreksi: rasio','k = Σ hujan stasiun ÷ Σ hujan GPM pada hari berpasangan','Memperbaiki bias rata-rata'],
 ['Koreksi: trial and error MAE','k dicoba dari 0,30 sampai 3,00 (langkah 0,01). MAE = rata-rata |P<sub>stasiun</sub>(x) − P<sub>GPM×k</sub>(x)| pada x ≥ 1 mm, dengan P = i/(n+1) (Weibull)','Dipilih k dengan MAE terkecil'],
 ['Koreksi: per interval hujan','Satu koefisien untuk tiap interval hujan GPM, dicari dengan trial and error MAE (0,40 sampai 2,40), atau diisi sendiri (tersedia preset 2,5/5/10/15/20/40 mm dengan faktor 0/1/1,1/1,14/1,16/1,18/1,2; faktor 0 menghapus hujan ringan)','Berisiko overfit bila data tiap interval sedikit'],
 ['Koreksi per interval: ukuran Excel dan hujan ringan','Pilihan meminimumkan MAE peluang terlampaui pada 61 batas hujan (seperti Excel, k mulai 0). Usulan batas hujan ringan = kuantil GPM yang menyamakan frekuensi hari ≥ 1 mm dengan stasiun','Faktor dapat dipaksa tidak turun menurut kederasan hujan. Faktor 0 menghapus hujan ringan; periksa total hujan tahunan'],
 ['Generator koreksi otomatis','Batas interval dari kuantil hujan GPM; batas hujan ringan dari penyamaan frekuensi hari ≥ 1 mm; faktor dicari (tidak turun); empat kandidat dibandingkan dengan validasi silang dua arah (MAE peluang terlampaui pada data uji)','Memilih yang galat ujinya terkecil (bila selisih ≤ 10% dipilih yang lebih sederhana); menyarankan tanpa koreksi bila perbaikan kurang dari 5%'],
 ['MAE kurva peluang terlampaui','Rata-rata |peluang terlampaui GPM − stasiun| pada 61 batas hujan yang rentangnya menyesuaikan hujan terbesar pada data (langkah 5 mm bila maksimum ≤ 300 mm), sebelum dan sesudah koreksi','Ukuran kemiripan sebaran; lebih kecil lebih baik'],
 ['Validitas koreksi','Panjang data ≥ 1095 hari; |PBIAS| ≤ 10%; |PBIAS| data uji ≤ 15%; KGE ≥ 0,5; r ≥ 0,5; beda koefisien dua paruh data ≤ 25%; MAE turun; tidak ada stasiun berstatus TIDAK VALID','Ambang acuan umum, bukan standar baku'],
 ['PMP','PMP = 1,13·(Xn′ + Km·Sn′); Xn′ dan Sn′ dikoreksi pencilan (tanpa nilai maksimum) dan panjang data; Km = 10^((−0,00038·Xn′ + 1,108443)^(1/0,4)). Pilihan sederhana: X̄ + Km·S dengan Km tetap','Hershfield (1961), sesuai sheet PMP Excel; tidak bermakna untuk deret kurang dari 10 tahun'],
 ['Pola hujan lain','Tanimoto; SCS tipe I, IA, II, III; Huff kuartil 1–4; PSA-007 24, 48, 72 jam (Modul 1 BTB); seragam; empiris dari data jam-jaman. Reduksi durasi WMO bila durasi kurang dari 24 jam','Dipilih di tab 5; durasi kritis = durasi ≥ tc dengan Qp terbesar'],
 ['Hujan jam-jaman','Mononobe, disusun dengan Alternating Block Method. Bawaan: seluruh P<sub>24</sub> tersebar dalam Td jam, P<sub>t</sub> = P<sub>24</sub>·(t/Td)<sup>1/3</sup>. Pilihan lain: kurva IDF 24 jam, P<sub>t</sub> = P<sub>24</sub>·(t/24)<sup>1/3</sup>','Durasi hujan Td dapat diatur'],
 ['Hujan efektif','SCS-CN: S = 25400/CN − 254; Ia = λ·S (λ bawaan 0,2; Modul 2 BTB: 0,1–0,3); Pe = (P − Ia)² ÷ (P − Ia + S)','Mendukung AMC I, II, dan III, batas S oleh AWC, dan % kedap air'],
 ['HSS SCS','tc pilihan: Kirpich 0,0195·L<sup>0,77</sup>·S<sup>−0,385</sup> menit (L m); Bransby-Williams 58,5·L/(A<sup>0,1</sup>·S<sup>0,2</sup>) menit (L km, S m/km); NRCS lag l<sup>0,8</sup>(S′+1)<sup>0,7</sup>/(1900·Y<sup>0,5</sup>)/0,6 jam; Kerby–Kirpich (SNI 2415); NRCS kecepatan (sheet, shallow, alur); atau isian; Tp = D/2 + 0,6·tc; Qp = 0,208·A/Tp; Tb = 2,67·Tp','Segitiga, kurvilinier NEH-630 (SNI 2415 tabel 13), atau setara HEC-HMS; D = 1 jam'],
 ['HSS Snyder','tp = 0,6·tc atau F·Ct·(L·Lc)<sup>0,3</sup>; tr = tp/5,5; tpR = tp + 0,25·(D − tr); Qp = 0,278·Cp·A/tpR','Disederhanakan menjadi segitiga bervolume 1 mm; F = 1 untuk Snyder klasik'],
 ['HSS ITB','Natakusumah dkk. (2011): TL = Ct·0,81225·L<sup>0,6</sup>; Tp = TL + 0,5·Tr; ITB-1 atau ITB-2','Volume 1 mm'],
 ['HSS Nakayasu','tg = 0,21·L<sup>0,7</sup> (L &lt; 15 km) atau 0,4 + 0,058·L; Tp = tg + 0,8·tr; T<sub>0,3</sub> = α·tg; Qp = A·Ro/(3,6·(0,3·Tp + T<sub>0,3</sub>))','SNI 2415 mencatat cenderung terlalu besar'],
 ['HSS Gama I','Sri Harto (1993): TR, QP, TB, dan K dari L, A, S, SF, SN, JN, SIM, RUA','Pembanding di tab 6'],
 ['Hujan efektif pembanding','Green-Ampt (parameter tanah Rawls dari HSG dominan), indeks φ, Horton','Pembanding di tab 6'],
 ['Aliran dasar','Konstan, atau Recession: Q<sub>t</sub> = Q<sub>0</sub>·k<sup>t/24</sup>; setelah puncak mulai dari ambang r·Q<sub>p</sub>','Modul 2 BTB 2022 dan HEC-HMS; bawaan k = 0,5, r = 0,1'],
 ['Hidrograf banjir','Konvolusi hujan efektif dengan HSS, ditambah aliran dasar','Δt 1 jam'],
 ['Sub-DAS','Muskingum (K = L<sub>r</sub>/v, X) atau Muskingum-Cunge','Tab 6'],
 ['Kepekaan hidrograf','9 skenario: CN ±10%, lag ±20%, dan kombinasinya; hujan, pola, dan aliran dasar tetap','Tab 6; memakai rumus dan model DAS yang sama dengan Qp tab 5'],
 ['Keruntuhan bendungan','Froehlich (1995), diperiksa dengan MacDonald & Langridge-Monopolis (1984) dan Von Thun & Gillette (1990); hidrograf segitiga bervolume tetap; Muskingum-Cunge ke hilir','Tab 8; penapisan awal bendungan urugan'],
 ['Penelusuran waduk','Level pool (modified Puls), pelimpah dan pintu; banjir desain dan tinggi jagaan SNI 3432:2020','Tab 8'],
 ['Kewajaran debit puncak','Kurva Creager Q = 1,303·C·(0,386·A)^(0,936·A^−0,048), C20–C150 (satuan SI)','Rumus modul dalam cfs/mi² sudah dikonversi'],
 ['Cek kewajaran hidrograf','Kecepatan V = L/tc 0,5–2 m/s; Δt ≤ 0,29·lag; volume hidrograf ÷ (Pe·A) ≈ 1; Q100 &lt; Q0,5PMF &lt; QPMF','Peringatan, bukan koreksi otomatis'],
 ['Metode pembanding SNI 2415','Melchior, Weduwen, Haspers, metode Jepang, MAF × growth factor','Hanya pembanding, bukan pengganti HSS'],
 ['Debit andalan','ET0 Penman-Monteith atau Hargreaves; debit bulanan F.J. Mock atau NRECA; Q80/Q90; kurva durasi debit','Tab 9']]))+
 sec('7. Batasan dan peringatan',`<ul style="padding-left:20px;margin:0;line-height:1.65">
 <li>Data satelit memiliki bias dan korelasi harian yang terbatas terhadap stasiun. Koefisien pengali hanya memperbaiki bias rata-rata dan tidak memperbaiki korelasi.</li>
 <li>Koordinat stasiun tidak digunakan. Pembanding adalah hujan areal GPM, bukan titik GPM terdekat.</li>
 <li>Koefisien dari periode tumpang tindih dikenakan pada seluruh rentang tahun GPM yang dipilih. Ini mengasumsikan bias GPM stabil dari tahun ke tahun.</li>
 <li>Hujan rencana dengan kala ulang besar (di atas sekitar 50 tahun) merupakan ekstrapolasi jauh dari panjang data dan sangat tidak pasti, terlebih pada deret stasiun yang pendek.</li>
 <li>Tahun stasiun dengan data harian identik dengan tahun lain diabaikan secara bawaan karena kemungkinan salah salin. Periksa data asli.</li>
 <li>Nilai awal parameter DAS pada tab 3 (selain luas dan panjang sungai) hanyalah contoh dan harus diganti dengan data DAS Anda.</li>
 <li>Aliran dasar hanya ditambahkan bila diisi di tab 5. Kala ulang 1,01 tahun menghasilkan limpasan sangat kecil karena hujan belum melampaui abstraksi awal (Ia).</li>
 <li>Metode pembanding SNI 2415 dan kurva Creager hanya untuk memeriksa kewajaran, bukan pengganti hidrograf satuan.</li>
 <li>Peta DAS 2D/3D dan peta dasar memerlukan internet. Sentinel-2 cloudless hanya boleh dipakai untuk keperluan non-komersial.</li>
 <li>Hasil aplikasi merupakan alat bantu analisis. Verifikasi dengan data resmi dan penilaian ahli sebelum dipakai untuk desain.</li></ul>`)+
 sec('8. Istilah dan singkatan',tb(['Istilah','Arti'],[
 ['GPM IMERG','Global Precipitation Measurement, Integrated Multi-satellitE Retrievals for GPM (curah hujan satelit)'],
 ['DAS / DTA','Daerah aliran sungai / daerah tangkapan air'],
 ['Kala ulang (T)','Selang waktu rata-rata kejadian hujan atau debit terlampaui satu kali'],
 ['PBIAS','Bias persentase: (Σ GPM − Σ stasiun) ÷ Σ stasiun'],
 ['KGE','Kling-Gupta Efficiency, ukuran kecocokan menyeluruh (korelasi, bias, dan keragaman); nilai 1 berarti sempurna'],
 ['MAE','Mean Absolute Error, rata-rata selisih mutlak'],
 ['r','Koefisien korelasi Pearson harian'],
 ['CN, AMC','Curve Number SCS dan kondisi kelembapan tanah awal (Antecedent Moisture Condition)'],
 ['Ia','Abstraksi awal, hujan yang belum menghasilkan limpasan'],
 ['HSS','Hidrograf satuan sintetis'],
 ['Qp, Tp, Tb','Debit puncak, waktu menuju puncak, dan waktu dasar hidrograf'],
 ['PMP','Probable Maximum Precipitation (hujan maksimum boleh jadi)'],
 ['PMF','Probable Maximum Flood, banjir dari PMP'],
 ['NSE','Nash-Sutcliffe Efficiency; nilai 1 berarti sempurna'],
 ['λ, AWC','Rasio abstraksi awal (Ia = λ·S) dan kapasitas air tersedia tanah (Available Water Capacity)'],
 ['BTB','Balai Teknik Bendungan, Direktorat Jenderal Sumber Daya Air'],
 ['Pekerjaan','Satu kegiatan analisa beserta seluruh isian dan berkasnya']]))+
 sec('9. Padanan dengan HEC-HMS',`<p style="margin-top:0">HEC-HMS (US Army Corps of Engineers) adalah perangkat lunak acuan pemodelan hujan-limpasan. Tabel ini menunjukkan padanan tiap langkah aplikasi di HEC-HMS, sehingga hasil aplikasi dapat diperiksa ulang. Nilai isiannya tersedia di kartu <b>Isian HEC-HMS</b> (tab 5) dan dapat diunduh sebagai Excel.</p>`+tb(['Langkah','Aplikasi ini','Di HEC-HMS'],[
 ['Hujan rencana','Gumbel, Log Pearson III, Log Normal, GEV (tab 4)','Tidak ada di HEC-HMS; padanannya HEC-SSP. Hasil R<sub>T</sub> dipakai sebagai hujan masukan'],
 ['Hujan jam-jaman','Mononobe + ABM, Tanimoto, SCS, Huff, PSA-007, empiris','Meteorologic Model: Specified Hyetograph, hyetograf diisi per jam (Manual Entry)'],
 ['Intersepsi (canopy)','Tidak dihitung terpisah; sudah termasuk dalam abstraksi awal Ia = 0,2S','Canopy: None untuk banjir per kejadian dengan SCS-CN, agar intersepsi tidak dihitung dua kali'],
 ['Hujan efektif','SCS-CN, Ia = λS (bawaan 0,2), AMC II/III, % kedap air','Loss: SCS Curve Number (Initial Abstraction, Curve Number, Impervious)'],
 ['HSS SCS','T<sub>p</sub> = D/2 + 0,6t<sub>c</sub>; Q<sub>p</sub> = 0,208A/T<sub>p</sub>; segitiga atau kurvilinier','Transform: SCS Unit Hydrograph, Standard (PRF 484), Lag Time = 0,6t<sub>c</sub> dalam menit; setara dengan pilihan “Setara HEC-HMS”'],
 ['HSS Snyder','t<sub>p</sub> = 0,6·tc atau F·Ct·(L·Lc)<sup>n</sup>, Cp','Transform: Snyder Unit Hydrograph, Standard Lag = t<sub>p</sub>, Peaking Coefficient = Cp; bentuk kurva dari model Clark'],
 ['HSS ITB dan Nakayasu','Rumus HSS Indonesia','Tidak tersedia; dimasukkan sebagai User-Specified Unit Hydrograph (ordinat per 1 mm)'],
 ['Hujan efektif pasangan kedua','Green-Ampt','Loss: Green and Ampt'],
 ['Aliran dasar','Q<sub>b</sub> tetap atau Recession','Baseflow: Constant Monthly atau Recession (Initial Discharge, Recession Constant, Ratio to Peak)'],
 ['Sub-DAS','Muskingum, K = L<sub>r</sub>/v, X','Reach: Muskingum (K, X, Number of Subreaches)'],
 ['Waduk','Level pool (modified Puls), pelimpah','Reservoir: Outflow Curve atau Outflow Structures'],
 ['Kalibrasi','NSE, PBIAS, KGE','Optimization Trial (Nash-Sutcliffe, Percent Error)'],
 ['Debit andalan','F.J. Mock dan NRECA, bulanan','Simulasi menerus: Canopy dan Surface Simple, Loss Deficit and Constant atau Soil Moisture Accounting']])+
 `<div class="mt rmp"><b>Canopy di HEC-HMS.</b> Tampungan intersepsi tajuk, terutama untuk simulasi menerus. Untuk banjir rencana per kejadian dengan SCS-CN, canopy tidak dipakai karena Ia sudah mewakili intersepsi.<details class="nrc"><summary>Rincian</summary><div>Hujan ditahan daun sampai kapasitas penuh (Max Storage, mm), lalu sisanya jatuh ke tanah; air yang tertahan habis menguap menurut PET × koefisien tanaman. Pilihan di HEC-HMS: Simple, Dynamic, atau Gridded Simple Canopy. Tanpa canopy, HEC-HMS tidak menghitung evapotranspirasi pada subbasin.</div></details></div>
 <div class="rmp"><b>Perbedaan yang wajar.</b> Q<sub>p</sub> aplikasi bisa sedikit berbeda dari HEC-HMS. Centang “Setara HEC-HMS” pada HSS SCS dan HSS Snyder (tab 5) agar bentuk hidrografnya sama.<details class="nrc"><summary>Rincian</summary><div>HSS SCS bawaan aplikasi berbeda sedikit dari kurva Standard HEC-HMS. Snyder di HEC-HMS dibentuk dari model Clark, sehingga bentuk dan puncaknya dapat berbeda dari segitiga aplikasi, walaupun volumenya sama. HEC-HMS meminta Δt ≤ 0,29 × lag; pada DAS kecil pakai Δt lebih kecil di HEC-HMS dan bandingkan debit puncaknya saja.</div></details></div>
 <p class="mt"><b>Hasil validasi dengan HEC-HMS 4.14</b> (8 Desember 2026; DAS Way Apu, T = 2 tahun, R<sub>24</sub> 96,44 mm, Mononobe + ABM 6 jam, CN 75, Δt 1 jam; masukan sama persis dengan kartu Isian HEC-HMS):</p>`+tb(['Besaran','Aplikasi','HEC-HMS','Selisih'],[
 ['Hujan efektif total (mm)','38,51','38,51','0%; sama tiap jam'],
 ['Q<sub>p</sub> HSS SCS dicentang “Setara HEC-HMS” (m³/s), jam','672,0; jam 8','673,6; jam 8','−0,2%; waktu sama'],
 ['Q<sub>p</sub> HSS SCS kurvilinier (m³/s), jam','648,3; jam 8','673,6; jam 8','−3,8%; waktu sama'],
 ['Q<sub>p</sub> HSS SCS segitiga (m³/s), jam','636,7; jam 7','673,6; jam 8','−5,5%; 1 jam lebih awal'],
 ['Q<sub>p</sub> HSS Snyder dicentang “Setara HEC-HMS” (m³/s), jam','259,2; jam 14','260,0; jam 14','−0,3%; waktu sama'],
 ['Q<sub>p</sub> HSS Snyder segitiga (m³/s), jam','248,0; jam 14','260,0; jam 14','−4,6%; waktu sama'],
 ['Q<sub>p</sub> 17 sub-DAS SCS setara HEC-HMS + Muskingum (m³/s), jam','510,2; jam 8','510,3; jam 8','−0,02%; waktu sama'],
 ['Q<sub>p</sub> 17 sub-DAS SCS kurvilinier + Muskingum (m³/s), jam','502,2; jam 9','510,3; jam 8','−1,6%']])+
 `<div class="sm mt">Hujan efektif identik, sehingga perbedaan hanya berasal dari bentuk hidrograf satuan. Dengan pilihan “Setara HEC-HMS” (kurva NEH-4 Tabel 16-1), HSS SCS praktis sama dengan HEC-HMS; HSS Snyder setara HEC-HMS (model Clark dengan Tc dan R dicari dari tp dan Cp) berbeda 0,3%. Cara bawaan aplikasi berbeda kurang dari 6%, dengan waktu puncak sama kecuali SCS segitiga. Pada model sub-DAS, HEC-HMS memberi peringatan Δt &gt; 0,29 × lag untuk sub-DAS kecil.</div><div class="sm mt"><span>Kartu Hasil program lain (tab 6) menjalankan cara HEC-HMS di dalam aplikasi: rumus HEC-HMS 4.14 ditulis ulang (hujan dibagi rata ke Δt, SCS-CN, HSS SCS NEH-4, Snyder lewat Clark, Recession, Muskingum).</span> <span>Diuji terhadap HEC-HMS 4.14 asli pada 17 kasus (Δt 10–60 menit, DAS 12,5 dan 451 km², 17 sub-DAS): selisih Qp −0,7% sampai 0%, waktu puncak sama, NSE ≥ 0,9999.</span> <span>Kartu yang sama menerima hasil software lain yang ditempel atau diunggah, lalu menilai selisihnya (Layak ≤ 5%, Perlu dicek ≤ 10%) dan hidrograf dengan NSE dan PBIAS (Moriasi dkk., 2007).</span></div>`)+
 sec('10. Referensi',`<ul style="padding-left:20px;margin:0;line-height:1.65;font-size:13px">
 <li>Chow, V.T., Maidment, D.R., dan Mays, L.W. (1988). <i>Applied Hydrology</i>. McGraw-Hill.</li>
 <li>Moriasi, D.N., Arnold, J.G., Van Liew, M.W., Bingner, R.L., Harmel, R.D., dan Veith, T.L. (2007). Model evaluation guidelines for systematic quantification of accuracy in watershed simulations. <i>Transactions of the ASABE</i>, 50(3), 885–900.</li>
 <li>Hosking, J.R.M. dan Wallis, J.R. (1997). <i>Regional Frequency Analysis: An Approach Based on L-Moments</i>. Cambridge University Press.</li>
 <li>USDA-NRCS (1986). <i>Urban Hydrology for Small Watersheds, TR-55</i>.</li>
 <li>Snyder, F.F. (1938). Synthetic unit-graphs. <i>Transactions, American Geophysical Union</i>, 19(1), 447–454.</li>
 <li>Kirpich, Z.P. (1940). Time of concentration of small agricultural watersheds. <i>Civil Engineering</i>, 10(6), 362.</li>
 <li>Hershfield, D.M. (1961). Estimating the probable maximum precipitation. <i>Journal of the Hydraulics Division, ASCE</i>, 87(HY5), 99–116.</li>
 <li>Moriasi, D.N. dkk. (2007). Model evaluation guidelines for systematic quantification of accuracy in watershed simulations. <i>Transactions of the ASABE</i>, 50(3), 885–900.</li>
 <li>Gupta, H.V. dkk. (2009). Decomposition of the mean squared error and NSE performance criteria. <i>Journal of Hydrology</i>, 377, 80–91.</li>
 <li>US Army Corps of Engineers, Hydrologic Engineering Center. <i>HEC-HMS Technical Reference Manual</i> dan <i>User's Manual</i> (versi 4.x). Davis, California.</li>
 <li>Badan Standardisasi Nasional (2016). <i>SNI 2415:2016 Tata cara perhitungan debit banjir rencana</i>.</li>
 <li>Badan Standardisasi Nasional (2020). <i>SNI 3432:2020 Tata cara penetapan banjir desain dan kapasitas pelimpah untuk bendungan</i>.</li>
 <li>Balai Teknik Bendungan (2022). <i>Modul 1 Analisis Curah Hujan</i> dan <i>Modul 2 Analisis Debit Banjir</i>. Direktorat Jenderal Sumber Daya Air.</li>
 <li>Sri Harto, Br. (1993). <i>Analisis Hidrologi</i>. Gramedia Pustaka Utama.</li>
 <li>Natakusumah, D.K., Hatmoko, W., dan Harlan, D. (2011). Prosedur umum perhitungan hidrograf satuan sintetis dengan cara ITB dan beberapa contoh penerapannya. <i>Jurnal Teknik Sipil</i>, 18(3), 251–291.</li>
 <li>Green, W.H. dan Ampt, G.A. (1911). Studies on soil physics. <i>Journal of Agricultural Science</i>, 4(1), 1–24.</li>
 <li>Rawls, W.J., Brakensiek, D.L., dan Miller, N. (1983). Green-Ampt infiltration parameters from soils data. <i>Journal of Hydraulic Engineering</i>, 109(1), 62–70.</li>
 <li>Creager, W.P., Justin, J.D., dan Hinds, J. (1945). <i>Engineering for Dams</i>. Wiley.</li>
 <li>Dalrymple, T., dan Benson, M.A. (1960). <i>Flood-frequency analyses</i>. USGS Water-Supply Paper 1543-A.</li>
 <li>Allen, R.G. dkk. (1998). <i>Crop Evapotranspiration, FAO Irrigation and Drainage Paper 56</i>. FAO.</li>
 <li>Huffman, G.J. dkk. (2023). <i>GPM IMERG Final Precipitation L3 1 day 0.1° × 0.1° V07</i>. NASA GES DISC.</li>
 <li>Hydrognomon, kode sumber proyek thelma (stat2.pas dan prob.pas), sebagai acuan rumus distribusi dan uji kecocokan.</li></ul>`)+
 `<div class="sm">Data bawaan: berkas GPM_mentah_dan_Ground_Station.xlsx (8 titik GPM tahun 1998–2024 dan 5 stasiun hujan).</div>`}
function slCalc(){const o=$('#slout');if(!o)return;const L=+$('#iL').value*1000,h=parseFloat($('#eH').value),m=parseFloat($('#eM').value),d=parseFloat($('#eD').value);
 if(!(L>0)||!isFinite(h)||!isFinite(d)){o.innerHTML='<div class="sm">Isi elevasi hulu dan hilir (titik tengah dianjurkan).</div>';return}
 if(!(h>d)){o.innerHTML='<div class="er">Elevasi hulu harus lebih tinggi dari elevasi hilir.</div>';return}
 const S1=(h-d)/L;let rows=`<tr><td>Kemiringan rata-rata (hulu − hilir) / L</td><td>(${f(h,1)} − ${f(d,1)}) / ${f(L,0)}</td><td><b>${f(S1,5)}</b></td><td><button class="btn sg" type="button" data-sl="${S1}">Pakai</button></td></tr>`,note='';
 if(isFinite(m)){if(!(m<h&&m>d))note='<div class="er">Elevasi titik tengah harus di antara elevasi hilir dan hulu; kemiringan ekivalen tidak dihitung.</div>';else{const Lh=L/2,Sa=(m-d)/Lh,Sb=(h-m)/Lh,Se=Math.pow(L/(Lh/Math.sqrt(Sa)+Lh/Math.sqrt(Sb)),2);
  rows+=`<tr><td>Ruas hilir (hilir → tengah)</td><td>(${f(m,1)} − ${f(d,1)}) / ${f(Lh,0)}</td><td>${f(Sa,5)}</td><td></td></tr><tr><td>Ruas hulu (tengah → hulu)</td><td>(${f(h,1)} − ${f(m,1)}) / ${f(Lh,0)}</td><td>${f(Sb,5)}</td><td></td></tr><tr><td><b>Kemiringan ekivalen (Taylor–Schwarz)</b></td><td>[L / Σ(Li/√Si)]²</td><td><b>${f(Se,5)}</b></td><td><button class="btn sg" type="button" data-sl="${Se}">Pakai</button></td></tr>`;
  note=`<div class="sm">Disarankan memakai kemiringan ekivalen bila profil sungai cekung (hulu jauh lebih curam): ruas hulu ${f(Sb/Sa,1)}× ruas hilir. Kemiringan rata-rata sederhana cenderung terlalu curam sehingga tc lebih pendek dan debit puncak lebih besar.</div>`}}
 o.innerHTML=`<div class="sc"><table><tr><th>Cara</th><th>Hitungan (m/m)</th><th>S (m/m)</th><th></th></tr>${rows}</table></div>${note}`}
function dasX(){const ct=$('#iTpN')&&$('#iTpN').value==='ct';['iCt','iF','iN'].forEach(k=>{const e=$('#'+k);if(e)e.closest('.fld').hidden=!ct});const g=$('#iSN')&&$('#iSN').value=='gam';document.querySelectorAll('#p2 .dx').forEach(el=>{el.style.opacity=g?1:.45;el.querySelectorAll('input,select').forEach(i=>i.disabled=!g)})}
