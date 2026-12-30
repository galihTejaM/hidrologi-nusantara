// ===== Geometri bangunan melintang sungai: bendungan, check dam, sabodam (tanpa DOM) =====
// Dipakai kartu 8.1 (geometri-kartu.js) dan gambarnya (geometri-gambar.js). Satuan meter, juta m³, derajat.
// Kanan dan kiri selalu menurut arah menghadap hilir. s = jarak sepanjang puncak dari sandaran kiri, n = jarak ke hilir dari as.
// Rujukan:
//  lengkung as: lingkaran lewat dua sandaran, R = L²/(8f) + f/2, θ = 2·asin(L/2R), panjang busur R·θ (geometri tali busur)
//  taksiran lebar puncak urugan: b = 3,6·H^(1/3) − 3 (Sosrodarsono & Takeda, Bendungan Tipe Urugan)
//  taksiran tebal pelat muka beton: t = 0,3 + 0,003·H (ICOLD Bulletin 70/141)
// Taksiran hanya untuk menggambar dan selalu ditandai; taksiran tidak pernah masuk ke hitungan debit.
(function(){'use strict';
const KEL={urugan:'Bendungan urugan',beton:'Bendungan beton',checkdam:'Check dam',sabo:'Sabodam'};
const JENIS={homogen:['urugan','Tanah homogen'],zonal:['urugan','Zonal, inti tegak'],miring:['urugan','Zonal, inti miring'],cfrd:['urugan','Batu, lapisan muka beton'],
 gaya:['beton','Gaya berat, beton biasa'],rcc:['beton','Gaya berat, beton padat gilas'],busur:['beton','Busur'],penopang:['beton','Berpenopang'],checkdam:['checkdam','Check dam'],sabo:['sabo','Sabodam']};
const BUMI=6371008.8,rad=Math.PI/180,ada=v=>typeof v==='number'&&isFinite(v),pos=v=>ada(v)&&v>0;
const kel=j=>JENIS[j]?JENIS[j][0]:'',urugan=j=>kel(j)==='urugan',rendah=j=>j==='checkdam'||j==='sabo';

// jarak dua sandaran [bujur, lintang] (haversine), m
function jarak(a,b){const h=Math.sin((b[1]-a[1])*rad/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin((b[0]-a[0])*rad/2)**2;return 2*BUMI*Math.asin(Math.sqrt(h))}
// lengkung as dari tali busur L dan salah satu ukuran: f tinggi lengkung, R jari-jari, t sudut pusat (derajat)
function lengkung(L,ukuran,v){if(!pos(L)||!pos(v))return null;let R,f;
 if(ukuran==='f'){f=v;R=L*L/(8*f)+f/2}else if(ukuran==='R'){R=v;if(R<L/2)return null;f=R-Math.sqrt(R*R-L*L/4)}else{if(v>=360)return null;R=L/2/Math.sin(v*rad/2);f=R*(1-Math.cos(v*rad/2))}
 if(f>L/2+1e-9)return null;/* lebih dari setengah lingkaran */const t=2*Math.asin(Math.min(1,L/2/R));return{L,R,f,sudut:t/rad,S:R*t}}
// titik (s, n) ke bidang gambar: x ke hilir, y negatif ke arah sandaran kanan
function titikAs(L,B,arah,s,n){if(!B)return[n,-s];const p=(s-B.S/2)/B.R,k=B.R-B.f,r=arah==='hilir'?B.R+n:B.R-n;return arah==='hilir'?[r*Math.cos(p)-k,-L/2-r*Math.sin(p)]:[k-r*Math.cos(p),-L/2-r*Math.sin(p)]}

// tampungan pada elevasi e dari lengkung kapasitas (interpolasi lurus, sama dengan penelusuran waduk)
function tampung(E,S,e){const n=E.length;if(n<2)return NaN;let i=1;while(i<n-1&&e>E[i])i++;return S[i-1]+(S[i]-S[i-1])*(e-E[i-1])/(E[i]-E[i-1])}
const sahKurva=(E,S)=>E.length>=2&&E.every((v,i)=>!i||v>E[i-1])&&S.every((v,i)=>!i||v>=S[i-1]);

// Daun pintu dan alat pengangkatnya, hanya untuk gambar 2D dan 3D. u = jarak ke hilir dari bibir daun saat tertutup.
// Daun radial = busur berpusat di engsel; bukaan yang digambar 0,35 tinggi pintu. Ukuran rumah pengangkat ditaksir dari ukuran pintu.
// Letak: pintu sorong di hulu jalan puncak, pintu radial di hilirnya, supaya lengan tidak menembus jalan dan daun bebas berputar naik.
// Mesin radial di hulu daun (o.depan: rumah di hulu daun, atau lantai sejajar jalan): lantai, tromol, dan rumah seluruhnya di hulu titik paling hulu lintasan daun, jadi daun tidak pernah menyentuhnya.
// Tali radial: tegak dari tromol, menyinggung lalu menempel di muka hulu daun, terikat dekat tepi bawah (USACE EM 1110-2-2702 par. 3-2).
function pengangkat(G,D,air,bt){const {a,e}=D,datar=G.lantaiRumah==='sejajar',tl=.45,tb=Math.max(.12,Math.min(.25,D.b*.025)),o={rumah:G.rumahPintu!=='tidak',tiapPilar:G.rumahPintu==='pilar',tebal:Math.max(3.2,Math.min(7,2.4+a*.5)),tebalTali:tb,datar,dinding:Math.min(air,G.puncak)>e+a*1.3},h=o.tebal/2,rt=o.jariTromol=Math.max(.35,o.tebal*.1);o.depan=!!D.radial&&(datar||G.rumahPintu==='hulu');o.tinggiRumah=Math.max(2.6,Math.min(4.2,o.tebal*.75));
 let atas,daun,ujung=0,uB=0;o.rumah0=-h;o.rumah1=h;
 if(D.radial){const T=D.engsel-e,r=pos(G.jariPintu)&&G.jariPintu>Math.abs(T)?G.jariPintu:Math.max(a*1.25,Math.abs(T)*1.15),jp=v=>Math.max(-1,Math.min(1,v)),sn=v=>Math.asin(jp(v)),ut=Math.sqrt(r*r-T*T),lebar=sn(T/r)-sn((T-a*1.04)/r),uT=ujung=ut-r-tb/2;
  const letak=(f,R)=>[ut-R*Math.cos(f),D.engsel-R*Math.sin(f)];o.jari=r;o.poros=[ut,D.engsel];o.rumah0=uT-.4;o.rumah1=o.rumah0+2*h;if(o.depan){o.rumah1=uT-tb;o.rumah0=o.rumah1-2*h*(o.rumah&&!o.tiapPilar?1:.75)}o.uDinding=uT-.1;
  // titik tertinggi daun yang berada di bawah lantai rumah bila bibirnya setinggi w di atas ambang; mesin di hulu daun: letak ikatan talinya
  atas=w=>o.depan?letak(sn((T-w)/r)-lebar*.08,r)[1]:D.engsel+r*Math.sin(Math.min(Math.PI/2,lebar-sn((T-w)/r),Math.acos(jp((ut-o.rumah1)/r))));
  daun=w=>{const f0=sn((T-w)/r),fk=f0-lebar*.08,R=r+tb/2;o.daun=[...Array(11)].map((_,i)=>letak(f0-lebar*i/10,r));o.tali=fk>0?[...Array(9)].map((_,i)=>letak(fk*(1-i/8),R)):[letak(fk,R)];o.kait=o.tali[o.tali.length-1];o.ikat=o.tali[0];o.uTali=uT};
  o.garis=D.samping?0:bt/2+.5-o.rumah0;uB=D.samping?0:-o.garis-bt/2}
 else{atas=w=>e+w+a*1.04;daun=w=>{o.daun=[[0,e+w],[0,e+w+a*1.04]];o.uDinding=null;o.uTali=Math.max(.3,a*.07)/2;o.kait=o.ikat=[o.uTali,o.daun[1][1]];o.tali=[o.kait]};o.garis=D.samping?0:-bt/2-h}
 o.jalan=D.samping?null:[-o.garis-bt/2,-o.garis+bt/2];o.tengahRumah=(o.rumah0+o.rumah1)/2;o.uMulai=uB-(D.radial&&!D.samping?h:Math.max(h,-o.rumah0));o.uAmbang=uB;
 o.lantaiRumah=datar?G.puncak+.05:Math.max(G.puncak+2.5,e+a*(D.radial?1.45:2.1),atas(a)+tl+.2)+.3;o.sumbuTromol=o.lantaiRumah+rt*1.7;o.uTromol=(D.radial?ujung:Math.max(.3,a*.07)/2)+(o.depan?-rt:rt);const batas=o.depan?o.sumbuTromol:o.lantaiRumah-tl;o.sempit=datar&&atas(a)>batas;
 // pelat lantai [dari u, sampai u]: bercelah di jalur tali, atau berhenti tepat di hulu tali
 o.lantai=o.depan?[[o.rumah0,o.rumah1]]:[[o.rumah0,o.uTromol-rt*1.5],[o.uTromol+rt*.2,o.rumah1]];
 let w=a*.35;while(w>a*.02&&atas(w)>batas-.1)w-=a*.03;o.buka=Math.max(a*.02,w);daun(o.buka);
 // ujung hilir pilar; lantai di bawah pintu datar sampai di sini
 o.uPilar=D.radial?Math.max(o.poros[0]+a*.18,o.rumah1):h;o.puncakPilar=D.radial?Math.min(G.puncak-.6,D.engsel+a*.25):0;o.datarSampai=D.samping?0:Math.max(bt/2,o.garis+o.uPilar);return o}

// G = isian lengkap (angka NaN bila kosong). Hasil: ukuran yang dipakai gambar, dengan daftar kira = nama ukuran yang ditaksir
function ukuran(G){const kira=[],pakai=(nm,v,t)=>{if(ada(v))return v;kira.push(nm);return t},j=G.jenis,U={kira};
 U.siap=!!JENIS[j]&&ada(G.dasar)&&ada(G.puncak)&&G.puncak>G.dasar;if(!U.siap)return U;
 const H=U.H=G.puncak-G.dasar,ur=urugan(j);
 U.bt=pakai('bt',pos(G.bt)?G.bt:NaN,ur?Math.max(3,3.6*Math.cbrt(H)-3):rendah(j)?Math.max(1.5,H*.25):Math.max(3,H*.1));
 const [mh,ml]=j==='cfrd'?[1.4,1.4]:ur?[3,2.5]:j==='penopang'?[.9,.1]:rendah(j)?[.4,.2]:[0,j==='busur'?0:.8];
 U.mh=j==='busur'?0:pakai('mh',G.mh,mh);// busur: muka hulu tegak, tebalnya dari tebal puncak dan dasar
 U.ml=j==='busur'?(pakai('tb',pos(G.tb)?G.tb:NaN,Math.max(U.bt,H*.2))-U.bt)/H:pakai('ml',G.ml,ml);
 U.lb=U.bt+(U.mh+U.ml)*H;// lebar bawah
 // panjang as: koordinat sandaran lebih dulu, lalu isian panjang, lalu taksiran
 const k=[G.loK,G.laK,G.loR,G.laR].every(ada)?jarak([G.loK,G.laK],[G.loR,G.laR]):NaN;U.dariKoordinat=pos(k);U.L=pos(k)?k:pakai('L',pos(G.panjang)?G.panjang:NaN,Math.max(H*5,(pos(G.lebar)?G.lebar:0)*2.5,rendah(j)?20:60));
 U.B=(G.as==='lengkung'||j==='busur')?lengkung(U.L,G.ukur,G.nilaiLengkung):null;
 if(j==='busur'&&!U.B){kira.push('lengkung');U.B=lengkung(U.L,'t',100)}
 U.S=U.B?U.B.S:U.L;U.lembah=Math.min(pakai('lembah',pos(G.lembah)?G.lembah:NaN,U.S*.3),U.S*.95);
 // muka tanah asli di sepanjang as: lembah trapesium dari puncak ke dasar
 const a=(U.S-U.lembah)/2;U.tanah=s=>{const d=Math.min(s,U.S-s);return d>=a?G.dasar:G.puncak-H*Math.max(0,d)/a};
 U.hulu=s=>U.bt/2+U.mh*(G.puncak-U.tanah(s));U.hilir=s=>U.bt/2+U.ml*(G.puncak-U.tanah(s));
 U.titik=(s,n)=>{const q=Math.min(U.S,Math.max(0,s)),p=titikAs(U.L,U.B,G.cembung,q,q===s?n:0);return q===s?p:[p[0]+n,p[1]-(s-q)]};// di luar sandaran: lurus
 U.air=ada(G.air)?G.air:ada(G.mercu)?G.mercu:G.puncak-H*.1;if(!ada(G.air)&&!ada(G.mercu))kira.push('air');
 // bangunan pada tubuh: pelimpah dan pintu
 const P=U.P=G.pelimpah==='tidak'||!pos(G.lebar)||!ada(G.mercu)?null:{w:G.lebar,e:G.mercu,samping:G.pelimpah==='samping',pisah:G.pelimpah==='pisah',sisi:G.sisiPelimpah,jarak:G.jarakPelimpah,serong:G.serongPelimpah};
 const D=U.D=G.pintu==='tidak'||!pos(G.lebarPintu)||!pos(G.bukaan)||!ada(G.ambang)?null:{n:Math.max(1,Math.round(pos(G.jumlahPintu)?G.jumlahPintu:1)),b:G.lebarPintu,a:G.bukaan,e:G.ambang,radial:G.pintu==='radial',samping:G.letakPintu==='lengan',pisah:G.letakPintu==='pisah',sisi:G.sisiPintu,jarak:G.jarakPintu,serong:G.serongPintu};
 if(D){D.pilar=Math.max(1,D.b*.15);D.w=D.n*D.b+(D.n+1)*D.pilar;if(D.radial)D.engsel=pakai('engsel',G.engsel,D.e+D.a*.8);Object.assign(D,pengangkat(G,D,U.air,U.bt))}
 if(P){P.kolam=pakai('kolam',pos(G.kolam)?G.kolam:NaN,Math.max(8,H*.5));P.olak=pakai('olak',G.olak,G.dasar-Math.min(4,H*.06));P.jatuh=Math.max(.5,P.e-P.olak);
  P.peluncur=pakai('peluncur',pos(G.peluncur)?G.peluncur:NaN,Math.max(P.jatuh*(rendah(j)?.3:ur?U.ml:.8),U.ml*(P.e-G.dasar)+U.bt/2));P.m=P.peluncur/P.jatuh;
  if(P.samping){P.ws=pakai('salLebar',pos(G.salLebar)?G.salLebar:NaN,Math.max(6,P.w*.25));P.es=pakai('salDasar',G.salDasar,P.e-Math.max(3,H*.12))}}
 // serong lengan samping dari arah tegak lurus as, menjauhi pintu; lantai hulu 1 m di bawah ambang (hanya gambar)
 // pelataran = halaman beton rata di ujung jalan puncak, di sisi pintu (pindah sisi bila di sana ada spillway terpisah); ukurannya ditaksir dari tinggi bendungan (hanya gambar)
 U.pelataran=D&&!D.pisah&&!rendah(j)&&G.pelataran==='ada'?{sisi:(D.sisi==='kiri')!==!!(P&&P.pisah&&(P.sisi==='kiri')===(D.sisi==='kiri'))?'kiri':'kanan',p:Math.min(35,Math.max(15,H*.5))}:null;
 U.miring=P&&P.samping&&ada(G.serongLengan)?Math.min(30,Math.max(0,G.serongLengan)):0;U.turun=1;
 // terpisah dari tubuh: di luar sandaran, s < 0 (kiri) atau s > S (kanan); serong = sudut peluncur dari arah tegak lurus as ke arah sungai
 [P,D].forEach(o=>{if(!o)return;if(o.pisah&&o.sisi==='tengah')o.sisi='kanan';o.serong=o.pisah&&ada(o.serong)?Math.min(60,Math.max(-60,o.serong)):0;o.grup=o.sisi+(o.pisah?'-pisah':'')});
 // letak sepanjang as: u = jarak dari sandaran di sisinya; yang di lengan samping berada paling dekat sandaran
 const satu=P&&D&&P.grup===D.grup,jepit=v=>Math.min(U.S,Math.max(0,v)),tepi=Math.min(U.S*.08,Math.max(5,a*.35));
 const taruh=(o,mulai)=>{const w=o.samping?o.lengan:o.w;if(o.pisah){o.s0=o.sisi==='kiri'?-mulai-w:U.S+mulai;o.s1=o.s0+w;o.s=o.s0+w/2;return}o.s0=o.sisi==='kiri'?mulai:o.sisi==='kanan'?U.S-mulai-w:mulai;o.s1=jepit(o.s0+w);o.s0=jepit(o.s0);o.s=(o.s0+o.s1)/2};
 if(P)P.lengan=P.samping?P.ws+2:P.w;if(D)D.lengan=D.samping?Math.max(6,D.b*.8)+2:D.w;
 const lebar=o=>o.samping?o.lengan:o.w,jarakan=2,awal=o=>o.pisah?pakai(o===P?'jarakPelimpah':'jarakPintu',o.jarak>=0?o.jarak:NaN,Math.max(10,U.S*.12)):o.jarak>=0?o.jarak:tepi;
 if(satu){const X=[P,D].sort((x,y)=>(y.samping?1:0)-(x.samping?1:0)||(x===D?-1:1)*(P.pisah?-1:1)),tot=lebar(X[0])+jarakan+lebar(X[1]);
  if(P.sisi==='tengah'){let m=U.S/2-tot/2;taruh(X[1],m);taruh(X[0],m+lebar(X[1])+jarakan)}else{const m=awal(P);D.serong=P.serong;taruh(X[0],m);taruh(X[1],m+lebar(X[0])+jarakan);if(!P.pisah&&P.jarak>=0)U.ujung=m+tot}U.pakai=P.pisah?0:tot}
 else{[P,D].forEach(o=>{if(o)taruh(o,o.sisi==='tengah'?U.S/2-lebar(o)/2:awal(o));if(o&&!o.pisah&&o.sisi!=='tengah'&&o.jarak>=0)U.ujung=Math.max(U.ujung||0,o.jarak+lebar(o))});U.pakai=[P,D].reduce((q,o)=>q+(o&&!o.pisah?lebar(o):0),0)}
 // rekahan
 if(G.runtuh!=='tidak'){const zb=ada(G.dasarRekahan)?G.dasarRekahan:G.dasar,B=pos(G.lebarRekahan)?G.lebarRekahan:NaN;U.R={cara:G.runtuh,zb,B,z:pakai('tebing',ada(G.tebing)&&G.tebing>=0?G.tebing:NaN,ur?(G.runtuh==='limpas'?1.4:.9):0),
  s:G.sisiRekahan==='kiri'?a+U.lembah*.2:G.sisiRekahan==='kanan'?U.S-a-U.lembah*.2:U.S/2,lubang:G.runtuh==='limpas'?NaN:pakai('lubang',G.lubang,G.dasar+H*{atas:.75,tengah:.5,bawah:.2}[G.runtuh])}}
 return U}

// keadaan saat runtuh untuk kartu keruntuhan dan 2D: hw di atas dasar rekahan, Vw (juta m³), luas muka air (km²)
function saatRuntuh(G){const limpas=G.runtuh==='limpas'||G.runtuh==='tidak',z=ada(G.dasarRekahan)?G.dasarRekahan:G.dasar,e=ada(G.airRuntuh)?G.airRuntuh:limpas?G.puncak:ada(G.air)?G.air:G.mercu,o={e,z,hw:NaN,V:NaN,A:NaN};
 if(!ada(e)||!ada(z)||!(e>z))return o;o.hw=e-z;const K=sahKurva(G.E,G.S)&&e>G.E[0];
 if(K){const S=x=>tampung(G.E,G.S,x),b=G.E[0],h=Math.min(.01,(e-b)/2);o.V=S(e)-S(Math.max(z,b));o.A=(S(e+h)-S(e-h))/(2*h);o.lewat=e>G.E[G.E.length-1]}
 if(pos(G.volume)){o.V=G.volume;o.sendiri=K}if(!pos(o.V))o.V=NaN;if(!pos(o.A))o.A=NaN;return o}

// Daftar kelengkapan: {id isian, t kalimat, k: 'wajib' | 'salah' | 'kira'}. wajib = belum terisi, salah = ukuran tidak mungkin atau tidak lazim.
const NAMA={bt:'Lebar atas',mh:'Lereng hulu',ml:'Lereng hilir',tb:'Tebal dasar',L:'Panjang antar sandaran',lengkung:'Ukuran lengkung as',lembah:'Lebar dasar lembah',air:'Muka air awal',kolam:'Panjang kolam olak',olak:'Elevasi dasar kolam olak',peluncur:'Panjang peluncur',salLebar:'Lebar saluran samping',salDasar:'Elevasi dasar saluran samping',engsel:'Elevasi engsel pintu',jarakPelimpah:'Jarak spillway dari sandaran',jarakPintu:'Jarak pintu dari sandaran',tebing:'Kemiringan tebing rekahan',lubang:'Elevasi awal rembesan'};
const KE={L:'panjang',lengkung:'nilaiLengkung'};
function periksa(G){const o=[],w=(id,t)=>o.push({id,t,k:'wajib'}),x=(id,t)=>o.push({id,t,k:'salah'}),j=G.jenis;
 if(!JENIS[j])w('jenis','Pilih jenis bangunan');
 if(!ada(G.dasar))w('dasar','Isi elevasi dasar bangunan');if(!ada(G.puncak))w('puncak','Isi elevasi puncak bangunan');
 if(G.E.length<2&&!pos(G.volume))w('kurva','Isi lengkung tampungan atau volume tampungan');
 if(G.pelimpah&&G.pelimpah!=='tidak'){if(!ada(G.mercu))w('mercu','Isi elevasi mercu spillway');if(!pos(G.lebar))w('lebar','Isi lebar spillway')}
 if(G.pintu&&G.pintu!=='tidak'){if(!ada(G.ambang))w('ambang','Isi elevasi ambang pintu');if(!pos(G.lebarPintu))w('lebarPintu','Isi lebar pintu');if(!pos(G.bukaan))w('bukaan','Isi tinggi bukaan pintu');
  // rumus pintu radial memerlukan tinggi engsel dan jari-jari daun; selama belum lengkap dipakai rumus sluice gate
  if(G.pintu==='radial'&&ada(G.ambang)){if(G.rumusPintu==='radial'&&!ada(G.engsel))w('engsel','Isi elevasi engsel pintu');if(G.rumusPintu==='radial'&&!pos(G.jariPintu))w('jariPintu','Isi jari-jari daun pintu');
   if(ada(G.engsel)&&G.engsel<=G.ambang)x('engsel','Engsel harus lebih tinggi dari ambang pintu');else if(pos(G.jariPintu)&&G.jariPintu<=G.engsel-G.ambang)x('jariPintu','Jari-jari daun harus lebih panjang dari tinggi engsel di atas ambang')}}
 if(kel(j)==='beton'&&G.runtuh!=='tidak'){if(!pos(G.lebarRekahan))w('lebarRekahan','Isi lebar rekahan; rumus bawaan hanya untuk urugan');if(!pos(G.waktuRekahan))w('waktuRekahan','Isi waktu runtuh; rumus bawaan hanya untuk urugan')}
 if(ada(G.dasar)&&ada(G.puncak)){if(G.puncak<=G.dasar)x('puncak','Elevasi puncak harus di atas elevasi dasar');else{
  const di=(id,v,nm)=>{if(ada(v)&&(v<G.dasar||v>G.puncak))x(id,nm+' di luar tubuh bangunan')};
  if(G.pelimpah!=='tidak'&&ada(G.mercu)&&(G.mercu>=G.puncak||G.mercu<=G.dasar))x('mercu','Mercu spillway harus di antara dasar dan puncak');
  if(ada(G.air)&&G.air>G.puncak)x('air','Muka air awal di atas puncak');
  if(G.pintu!=='tidak'&&ada(G.ambang)){di('ambang',G.ambang,'Ambang pintu');if(pos(G.bukaan)&&G.ambang<=G.puncak&&G.ambang+G.bukaan>G.puncak)x('bukaan','Pintu lebih tinggi dari puncak')}
  if(G.runtuh!=='tidak'){di('dasarRekahan',G.dasarRekahan,'Dasar rekahan');if(G.runtuh!=='limpas')di('lubang',G.lubang,'Awal rembesan')}
  const H=G.puncak-G.dasar;if(urugan(j)){if(pos(G.bt)&&(G.bt<3||G.bt>20))x('bt','Lebar atas urugan lazimnya 3–20 m');[['mh','hulu'],['ml','hilir']].forEach(([k,n])=>{if(ada(G[k])&&(G[k]<1.2||G[k]>6))x(k,`Lereng ${n} urugan lazimnya 1,2–6`)})}
  if(rendah(j)&&H>15)x('puncak','Tinggi di atas 15 m tidak lazim untuk check dam dan sabodam');
  if(G.E.length>=2&&G.E[G.E.length-1]<G.puncak)x('kurva','Lengkung tampungan belum sampai puncak; sisanya diteruskan lurus')}}
 if(G.E.length>=2&&!sahKurva(G.E,G.S))x('kurva','Lengkung tampungan harus naik');
 const kb=[G.laK,G.loK,G.laR,G.loR],n=kb.filter(ada).length;if(n&&n<4)w(['laK','loK','laR','loR'][kb.findIndex(v=>!ada(v))],'Lengkapi koordinat kedua sandaran');
 if(n===4&&kb.some((v,i)=>i%2?Math.abs(v)>180:Math.abs(v)>90))x('laK','Koordinat sandaran di luar batas');
 const U=ukuran(G);if(U.siap){
  if(U.dariKoordinat&&(U.L<3||U.L>20000))x('laK','Jarak antar sandaran tidak wajar');
  if((G.as==='lengkung'||j==='busur')&&pos(G.nilaiLengkung)&&!lengkung(U.L,G.ukur,G.nilaiLengkung))x('nilaiLengkung','Ukuran lengkung tidak cocok dengan jarak antar sandaran');
  if(G.as==='lengkung'&&j!=='busur'&&!pos(G.nilaiLengkung))w('nilaiLengkung','Isi satu ukuran lengkung as');
  if((U.P||U.D)&&U.pakai>U.S*.9)x(U.P?'lebar':'lebarPintu','Spillway dan pintu lebih lebar dari puncak bangunan');
  if(U.ujung>U.S)x(ada(G.jarakPelimpah)&&U.P?'jarakPelimpah':'jarakPintu','Jarak dari sandaran melewati panjang puncak');
  if(U.P&&U.P.samping&&U.P.es>=U.P.e)x('salDasar','Dasar saluran samping harus di bawah mercu');
  if(U.D&&U.D.sempit)x('lantaiRumah','Lantai sejajar jalan terlalu rendah untuk mengangkat daun pintu; pilih lantai tinggi');
  U.kira.forEach(k=>o.push({id:KE[k]||k,t:NAMA[k],k:'kira'}))}
 return o}

// Debit pintu radial, aliran bebas: Q = n·δ·w·b·√(2g·(H − δ·w)); b lebar, w bukaan, H tinggi air dari ambang.
// δ = 1,001 − 0,2349θ − 0,1843θ² + 0,1133θ³ (penyusutan pancaran), θ = arccos((T − w)/r) radian = sudut bibir daun; T tinggi engsel dari ambang, r jari-jari daun.
// Rujukan: Clemmens, Strelkoff & Replogle (2003), J. Hydraul. Eng. 129(9), dan USBR PAP-1063. Kehilangan energi (1–12% di laboratorium, mengecil pada pintu besar) tidak dihitung.
// θ dibatasi 90° (bibir di atas engsel). Air di bawah tepi bukaan: Q(w)·(H/w)^1,5, sama dengan cara pintu sorong, jadi menyambung tepat di H = w.
const penyusutan=(T,w,r)=>{const a=Math.acos(Math.max(0,Math.min(1,(T-w)/r)));return 1.001-.2349*a-.1843*a*a+.1133*a**3};
const debitRadial=(p,H)=>{if(!(H>0))return 0;const d=penyusutan(p.T,p.w,p.r),q=h=>p.n*d*p.w*p.b*Math.sqrt(2*9.81*(h-d*p.w));return H<p.w?q(p.w)*Math.pow(H/p.w,1.5):q(H)};
// T dan r pintu radial, atau null bila datanya belum lengkap atau tidak mungkin (hitungan memakai rumus sluice gate)
const dataRadial=G=>{const T=G.engsel-G.ambang;return G.pintu==='radial'&&G.rumusPintu==='radial'&&T>0&&G.jariPintu>T?{T,r:G.jariPintu}:null};

// contoh isian tiap kelompok, angka rekaan untuk belajar (bukan bangunan nyata)
const kurva=(z,h,V)=>[0,.2,.4,.6,.8,1].map(k=>`${+(z+h*k).toFixed(2)}\t${+(V*k**2.5).toFixed(4)}`).join('\n');
const CONTOH={urugan:{jenis:'zonal',dasar:50,puncak:100,bt:10,mh:3,ml:2.5,panjang:400,lembah:120,pelimpah:'samping',sisiPelimpah:'kanan',mercu:94,lebar:60,cd:2.1,pintu:'sorong',letakPintu:'as',sisiPintu:'kanan',jumlahPintu:2,lebarPintu:6,bukaan:4,ambang:86,runtuh:'limpas',kurva:kurva(50,52,60)},
 beton:{jenis:'gaya',dasar:50,puncak:110,bt:8,mh:0,ml:.8,panjang:260,lembah:80,pelimpah:'as',sisiPelimpah:'tengah',mercu:102,lebar:60,cd:2.1,pintu:'radial',letakPintu:'as',sisiPintu:'kanan',jumlahPintu:2,lebarPintu:6,bukaan:6,ambang:80,engsel:86.5,jariPintu:8,rumusPintu:'radial',runtuh:'tidak',kurva:kurva(50,62,45)},
 checkdam:{jenis:'checkdam',dasar:100,puncak:107,bt:2,mh:.4,ml:.2,panjang:45,lembah:20,pelimpah:'as',sisiPelimpah:'tengah',mercu:105,lebar:18,cd:1.8,pintu:'tidak',runtuh:'tidak',kurva:kurva(100,8,.05)},
 sabo:{jenis:'sabo',dasar:200,puncak:212,bt:3,mh:.5,ml:.2,panjang:70,lembah:30,pelimpah:'as',sisiPelimpah:'tengah',mercu:209,lebar:26,cd:1.8,pintu:'tidak',runtuh:'tidak',kurva:kurva(200,13,.2)}};
const API={KEL,JENIS,NAMA,CONTOH,kel,urugan,rendah,jarak,lengkung,titikAs,tampung,sahKurva,ukuran,saatRuntuh,periksa,penyusutan,debitRadial,dataRadial};
if(typeof window!=='undefined')window.HidroGeometri=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})();
