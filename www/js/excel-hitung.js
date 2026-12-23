// ===== Penghitung rumus Excel untuk buku kerja ExcelJS =====
// Semua rumus dihitung di aplikasi sebelum berkas diunduh, sehingga hasilnya bisa diuji dan ikut tersimpan di sel.
// Hanya membaca rumus dan nilai sel; tidak memakai hasil aplikasi, jadi menjadi pembanding yang mandiri.
// Fungsi khusus: Press dkk. (2007) Numerical Recipes 6.1-6.4 (gamma dan beta tak lengkap); deret Lanczos g = 7, n = 9.
(function(root){'use strict';
class Galat{constructor(k){this.k=k}}
const NA=new Galat('#N/A'),NILAI=new Galat('#VALUE!'),BAGI=new Galat('#DIV/0!'),NUM=new Galat('#NUM!'),TAKADA=new Galat('#N/A'),ACU=new Galat('#REF!'),NAMA=new Galat('#NAME?');
class Larik{constructor(b,k,v){this.b=b;this.k=k;this.v=v}}// b baris, k kolom, v isi berurutan per baris
class Rentang{constructor(s,r1,c1,r2,c2){this.s=s;this.r1=r1;this.c1=c1;this.r2=r2;this.c2=c2}get b(){return this.r2-this.r1+1}get k(){return this.c2-this.c1+1}}
const G=x=>x instanceof Galat;

// ---------- fungsi khusus ----------
const LZ=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
function lnGamma(x){if(x<.5)return Math.log(Math.PI/Math.abs(Math.sin(Math.PI*x)))-lnGamma(1-x);x-=1;let a=LZ[0];const t=x+7.5;for(let i=1;i<9;i++)a+=LZ[i]/(x+i);return .5*Math.log(2*Math.PI)+(x+.5)*Math.log(t)-t+Math.log(a)}
// [P(a,x), Q(a,x)]: keduanya dihitung agar ekor kecil tetap teliti
function gammaTak(a,x){if(!(x>0))return[0,1];const f=Math.exp(-x+a*Math.log(x)-lnGamma(a));
 if(x<a+1){let n=a,d=1/a,s=d;for(let i=0;i<5000;i++){n++;d*=x/n;s+=d;if(Math.abs(d)<Math.abs(s)*1e-17)break}const p=s*f;return[p,1-p]}
 let b=x+1-a,c=1e300,d=1/b,h=d;for(let i=1;i<5000;i++){const an=-i*(i-a);b+=2;d=an*d+b;if(Math.abs(d)<1e-300)d=1e-300;c=b+an/c;if(Math.abs(c)<1e-300)c=1e-300;d=1/d;const e=d*c;h*=e;if(Math.abs(e-1)<1e-16)break}const q=f*h;return[1-q,q]}
const fNorm=z=>{const[p,q]=gammaTak(.5,z*z/2);return z<0?q/2:.5+p/2};
function betaTak(x,a,b){if(x<=0)return 0;if(x>=1)return 1;const f=Math.exp(lnGamma(a+b)-lnGamma(a)-lnGamma(b)+a*Math.log(x)+b*Math.log(1-x));
 const cf=(x,a,b)=>{let c=1,d=1-(a+b)*x/(a+1);d=1/(Math.abs(d)<1e-300?1e-300:d);let h=d;for(let m=1;m<3000;m++){for(const an of [m*(b-m)*x/((a+2*m-1)*(a+2*m)),-(a+m)*(a+b+m)*x/((a+2*m)*(a+2*m+1))]){d=1+an*d;d=1/(Math.abs(d)<1e-300?1e-300:d);c=1+an/c;if(Math.abs(c)<1e-300)c=1e-300;h*=d*c;if(an<0&&Math.abs(d*c-1)<1e-16)return h}}return h};
 return x<(a+1)/(a+b+2)?f*cf(x,a,b)/a:1-f*cf(1-x,b,a)/b}
// akar fungsi naik pada [a,b] dengan bagi dua sampai batas ketelitian bilangan
function akar(f,a,b){for(let i=0;i<400;i++){const m=(a+b)/2;if(m<=a||m>=b)break;if(f(m)<0)a=m;else b=m}return(a+b)/2}
const balik=new Map(),ingat=(k,f)=>{let v=balik.get(k);if(v===undefined){v=f();balik.set(k,v)}return v};
const invNorm=p=>ingat('n'+p,()=>p===.5?0:p<.5?akar(z=>fNorm(z)-p,-40,0):-akar(z=>fNorm(z)-(1-p),-40,0));
const invGamma=(p,a)=>ingat('g'+p+'|'+a,()=>{let b=a+1;while(gammaTak(a,b)[0]<p&&b<1e9)b*=2;return p>.5?akar(x=>(1-p)-gammaTak(a,x)[1],0,b):akar(x=>gammaTak(a,x)[0]-p,0,b)});
const ekorT=(t,n)=>betaTak(n/(n+t*t),n/2,.5),ekorF=(x,m,n)=>betaTak(n/(n+m*x),n/2,m/2);

// ---------- aturan nilai Excel ----------
const d15=x=>Number.isFinite(x)?+x.toPrecision(15):x;
const angka=v=>{if(typeof v==='number')return v;if(v==null)return 0;if(typeof v==='boolean')return v?1:0;if(G(v))return v;const t=String(v).trim();return t!==''&&isFinite(t)?+t:NILAI};
const teks=v=>v==null?'':typeof v==='boolean'?(v?'TRUE':'FALSE'):typeof v==='number'?String(d15(v)).toUpperCase():String(v);
const benar=v=>{if(typeof v==='string'){const u=v.toUpperCase();return u==='TRUE'?true:u==='FALSE'?false:NILAI}return G(v)?v:!!v};
const hsl=x=>Number.isFinite(x)?(x===0?0:x):NUM;
const jenis=v=>typeof v==='number'?0:typeof v==='string'?1:2;
// angka dibandingkan pada 15 digit seperti Excel; angka < teks < logika; teks tanpa beda huruf besar
function banding(a,b){if(a==null)a=typeof b==='string'?'':typeof b==='boolean'?false:0;if(b==null)b=typeof a==='string'?'':typeof a==='boolean'?false:0;const p=jenis(a),q=jenis(b);if(p!==q)return p-q;
 if(p===0){if(a===b)return 0;const d=a-b;return Math.abs(d)<=1e-15*Math.max(Math.abs(a),Math.abs(b))&&d15(a)===d15(b)?0:d}if(p===1){a=a.toLowerCase();b=b.toLowerCase();return a<b?-1:a>b?1:0}return a-b}
const tambah=(a,b)=>{const s=a+b;return s!==0&&Math.abs(s)<4e-16*Math.max(Math.abs(a),Math.abs(b))?0:s};
const hit=f=>(a,b)=>{a=angka(a);if(G(a))return a;b=angka(b);return G(b)?b:f(a,b)},bdg=f=>(a,b)=>G(a)?a:G(b)?b:f(banding(a,b));
const OP={'+':hit((a,b)=>hsl(tambah(a,b))),'-':hit((a,b)=>hsl(tambah(a,-b))),'*':hit((a,b)=>hsl(a*b)),'/':hit((a,b)=>b===0?BAGI:hsl(a/b)),'^':hit((a,b)=>a===0&&b<=0?(b<0?BAGI:NUM):hsl(Math.pow(a,b))),
 '&':(a,b)=>G(a)?a:G(b)?b:teks(a)+teks(b),'=':bdg(d=>d===0),'<>':bdg(d=>d!==0),'<':bdg(d=>d<0),'>':bdg(d=>d>0),'<=':bdg(d=>d<=0),'>=':bdg(d=>d>=0)};
const bulat=(x,n)=>{const p=Math.pow(10,n),s=Math.floor(d15(Math.abs(x)*p)+.5)/p;return x<0?-s:s};

// syarat COUNTIF/SUMIFS: ">=1", "<=2.5", "Konsisten", atau nilai biasa
function syarat(k){if(G(k))return()=>false;let op='=',v=k;if(typeof k==='string'){const m=/^(<=|>=|<>|<|>|=)([\s\S]*)$/.exec(k);if(m){op=m[1];v=m[2]}if(v!==''&&isFinite(v))v=+v}
 if(typeof v==='number'){const f={'=':x=>x===0,'<>':x=>x!==0,'<':x=>x<0,'>':x=>x>0,'<=':x=>x<=0,'>=':x=>x>=0}[op];return x=>typeof x==='number'?f(banding(x,v)):op==='<>'}
 if(v==null)return x=>x===0;const t=String(v).toLowerCase(),sama=x=>(typeof x==='string'?x:x==null?'':teks(x)).toLowerCase()===t;return op==='<>'?x=>!sama(x):x=>typeof x==='string'&&sama(x)}

// ---------- mesin ----------
function mesin(wb){
 const S=[],noS={},NM={},pola=new Map(),simpan=new Map(),kosong=[];let dalam=0;
 const kol=t=>{let n=0;for(const c of t)n=n*26+c.charCodeAt(0)-64;return n};
 wb.worksheets.forEach((w,i)=>{const s={ws:w,nama:w.name,v:[],f:[],n:0,sel:[]};S.push(s);noS[w.name.toLowerCase()]=i;
  w.eachRow((row,r)=>{const v=s.v[r]=[],f=s.f[r]=[];row.eachCell((c,k)=>{if(c.master!==c)return;const x=c.value;if(x==null)return;
   if(typeof x==='object'){if(x.formula!=null){f[k]=x.formula;s.sel.push(c);s.n++}else if(x instanceof Date)v[k]=x.getTime()/864e5+25569;else if(x.richText)v[k]=x.richText.map(t=>t.text).join('');else if(x.error)v[k]=new Galat(x.error)}
   else v[k]=x})})});
 wb.definedNames.model.forEach(d=>{const m=/^(?:'((?:[^']|'')+)'|([^'!]+))!\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/.exec(d.ranges[0]||'');if(!m)return;const s=noS[(m[1]||m[2]).replace(/''/g,"'").toLowerCase()],c=kol(m[3]),r=+m[4];if(s!=null)NM[d.name.toLowerCase()]=new Rentang(s,r,c,m[6]?+m[6]:r,m[5]?kol(m[5]):c)});
 const HITUNG={};
 function ambil(s,r,c){const f=S[s].f[r],t=f&&f[c];if(t===undefined){const v=S[s].v[r];return v?v[c]:undefined}
  if(t===HITUNG)return ACU;// rumus berputar
  f[c]=HITUNG;let h;if(++dalam>1500){dalam--;f[c]=t;throw new RangeError('rantai rumus terlalu panjang')}
  try{h=susun(t,r,c)(s,r,c);h=tunggal(h,r,c)}catch(e){if(e instanceof RangeError){f[c]=t;throw e}h=NAMA;S[s].pesan=e.message}finally{dalam--}
  if(h==null)h=0;f[c]=undefined;(S[s].v[r]||(S[s].v[r]=[]))[c]=h;return h}
 const isi=x=>{if(x instanceof Larik)return x.v;if(!(x instanceof Rentang))return[x];const n=x.b*x.k,k=n>60?x.s+'|'+x.r1+'|'+x.c1+'|'+x.r2+'|'+x.c2:null;let v=k&&simpan.get(k);if(v)return v;
  v=new Array(n);let i=0;for(let r=x.r1;r<=x.r2;r++)for(let c=x.c1;c<=x.c2;c++)v[i++]=ambil(x.s,r,c);if(k)simpan.set(k,v);return v};
 // acuan banyak sel di tempat satu nilai: irisan baris/kolom (implicit intersection)
 function tunggal(x,r,c){if(x instanceof Rentang){if(x.b===1&&x.k===1)return ambil(x.s,x.r1,x.c1);if(x.k===1&&r>=x.r1&&r<=x.r2)return ambil(x.s,r,x.c1);if(x.b===1&&c>=x.c1&&c<=x.c2)return ambil(x.s,x.r1,c);return NILAI}return x instanceof Larik?x.v[0]:x}
 const banyak=x=>(x instanceof Larik||x instanceof Rentang)&&x.b*x.k>1,satu=x=>x instanceof Rentang?ambil(x.s,x.r1,x.c1):x instanceof Larik?x.v[0]:x;
 // terapkan fungsi satu nilai ke larik (dipakai di dalam SUMPRODUCT dan AGGREGATE)
 function petakan(fn,A){if(!A.some(banyak))return fn(...A.map(satu));let b=1,k=1;A.forEach(x=>{if(banyak(x)){b=Math.max(b,x.b);k=Math.max(k,x.k)}});
  const V=A.map(x=>banyak(x)?{v:isi(x),b:x.b,k:x.k}:{t:satu(x)}),h=new Array(b*k),a=new Array(A.length);
  for(let i=0,p=0;i<b;i++)for(let j=0;j<k;j++,p++){for(let q=0;q<V.length;q++){const x=V[q];a[q]=x.v?(i<x.b||x.b===1)&&(j<x.k||x.k===1)?x.v[(x.b===1?0:i)*x.k+(x.k===1?0:j)]:NA:x.t}h[p]=fn(...a)}
  return new Larik(b,k,h)}
 // angka dari argumen: di rentang hanya angka yang dibaca, nilai langsung diubah ke angka; galat diteruskan
 function daftar(A){const o=[];for(const x of A){if(x instanceof Rentang||x instanceof Larik){for(const v of isi(x)){if(typeof v==='number')o.push(v);else if(G(v))return v}}else{const v=angka(x);if(G(v))return v;o.push(v)}}return o}
 const agr=(f,min=0)=>(...A)=>{const v=daftar(A);return G(v)?v:v.length<min?BAGI:hsl(f(v))},jml=v=>v.reduce((a,b)=>a+b,0),rt=v=>jml(v)/v.length,m2=v=>{const m=rt(v);return v.reduce((a,b)=>a+(b-m)**2,0)};
 const pasangan=(x,y)=>{const a=isi(x),b=isi(y),P=[],Q=[];if(a.length!==b.length)return NA;for(let i=0;i<a.length;i++){if(G(a[i]))return a[i];if(G(b[i]))return b[i];if(typeof a[i]==='number'&&typeof b[i]==='number'){P.push(a[i]);Q.push(b[i])}}return[P,Q]};
 const saring=(A)=>{const n=isi(A[0]).length,ok=new Uint8Array(n).fill(1);for(let i=0;i<A.length;i+=2){const v=isi(A[i]),f=syarat(satu(A[i+1]));if(v.length!==n)return null;for(let j=0;j<n;j++)if(ok[j]&&!f(v[j]))ok[j]=0}return ok};
 const urut=(naik)=>(x,k)=>{const v=daftar([x]);k=angka(satu(k));if(G(v))return v;if(G(k))return k;k=Math.ceil(k);if(k<1||k>v.length)return NUM;return v.slice().sort((a,b)=>naik?a-b:b-a)[k-1]};
 const tgl=x=>new Date((Math.floor(x)-25569)*864e5),n1=f=>a=>{a=angka(a);return G(a)?a:f(a)},n_=f=>(...A)=>{const v=A.map(angka),g=v.find(G);return g||f(...v)};
 // fungsi satu nilai: otomatis diterapkan per unsur bila argumennya larik
 const SATU={ABS:n1(Math.abs),SQRT:n1(x=>x<0?NUM:Math.sqrt(x)),EXP:n1(x=>hsl(Math.exp(x))),LN:n1(x=>x>0?Math.log(x):NUM),LOG10:n1(x=>x>0?Math.log10(x):NUM),SIGN:n1(Math.sign),INT:n1(x=>Math.floor(d15(x))),
  SIN:n1(Math.sin),COS:n1(Math.cos),TAN:n1(Math.tan),ACOS:n1(x=>Math.abs(x)>1?NUM:Math.acos(x)),TANH:n1(Math.tanh),ROUND:n_((x,n)=>bulat(x,Math.trunc(n))),
  FLOOR:n_((x,s)=>s===0?BAGI:Math.floor(d15(x/s))*s),CEILING:n_((x,s)=>s===0?0:Math.ceil(d15(x/s))*s),
  YEAR:n1(x=>tgl(x).getUTCFullYear()),MONTH:n1(x=>tgl(x).getUTCMonth()+1),DAY:n1(x=>tgl(x).getUTCDate()),DATE:n_((y,m,d)=>Date.UTC(y,m-1,d)/864e5+25569),
  GAMMALN:n1(x=>x>0?lnGamma(x):NUM),NORMSDIST:n1(fNorm),NORMSINV:n1(p=>p>0&&p<1?invNorm(p):NUM),GAMMAINV:n_((p,a,b)=>p<0||p>=1||a<=0||b<=0?NUM:p===0?0:invGamma(p,a)*b),
  GAMMADIST:n_((x,a,b,k)=>x<0||a<=0||b<=0?NUM:k?gammaTak(a,x/b)[0]:hsl(Math.exp((a-1)*Math.log(x/b)-x/b-lnGamma(a))/b)),
  TINV:n_((p,n)=>p<=0||p>1||n<1?NUM:akar(t=>p-ekorT(t,Math.floor(n)),0,1e7)),FINV:n_((p,m,n)=>p<=0||p>1||m<1||n<1?NUM:akar(x=>p-ekorF(x,Math.floor(m),Math.floor(n)),0,1e7)),
  ISNUMBER:x=>typeof x==='number'};
 const POL={PI:()=>Math.PI,NA:()=>TAKADA,TRUE:()=>true,FALSE:()=>false,SUM:agr(jml),AVERAGE:agr(rt,1),MAX:agr(v=>v.length?v.reduce((a,b)=>a>b?a:b):0),MIN:agr(v=>v.length?v.reduce((a,b)=>a<b?a:b):0),
  VAR:agr(v=>m2(v)/(v.length-1),2),STDEV:agr(v=>Math.sqrt(m2(v)/(v.length-1)),2),STDEVP:agr(v=>Math.sqrt(m2(v)/v.length),1),DEVSQ:agr(m2,1),
  SKEW:agr(v=>{const n=v.length,m=rt(v),s=Math.sqrt(m2(v)/(n-1));return n/((n-1)*(n-2))*v.reduce((a,x)=>a+((x-m)/s)**3,0)},3),
  KURT:agr(v=>{const n=v.length,m=rt(v),s=Math.sqrt(m2(v)/(n-1));return n*(n+1)/((n-1)*(n-2)*(n-3))*v.reduce((a,x)=>a+((x-m)/s)**4,0)-3*(n-1)**2/((n-2)*(n-3))},4),
  COUNT:(...A)=>A.reduce((n,x)=>n+isi(x).filter(v=>typeof v==='number').length,0),SMALL:urut(true),LARGE:urut(false),
  RANK:(x,a,naik)=>{x=angka(satu(x));if(G(x))return x;const v=daftar([a]),n=angka(satu(naik));if(G(v))return v;return v.includes(x)?1+v.filter(y=>n?y<x:y>x).length:NA},
  CORREL:(x,y)=>{const p=pasangan(x,y);if(G(p))return p;const[a,b]=p,ma=rt(a),mb=rt(b);let q=0;a.forEach((v,i)=>q+=(v-ma)*(b[i]-mb));const n=Math.sqrt(m2(a)*m2(b));return n?q/n:BAGI},
  SUMXMY2:(x,y)=>{const p=pasangan(x,y);return G(p)?p:p[0].reduce((s,v,i)=>s+(v-p[1][i])**2,0)},
  SUMPRODUCT:(...A)=>{const V=A.map(isi);let s=0;for(let i=0;i<V[0].length;i++){let t=1;for(const v of V){const x=v[i];if(G(x))return x;t*=typeof x==='number'?x:0}s+=t}return V.some(v=>v.length!==V[0].length)?NILAI:hsl(s)},
  COUNTIF:(x,k)=>{const f=syarat(satu(k));let n=0;for(const v of isi(x))if(f(v))n++;return n},COUNTIFS:(...A)=>{const o=saring(A);return o?o.reduce((a,b)=>a+b,0):NILAI},
  SUMIFS:(x,...A)=>{const o=saring(A),v=isi(x);if(!o||o.length!==v.length)return NILAI;let s=0;for(let i=0;i<v.length;i++)if(o[i]){if(G(v[i]))return v[i];if(typeof v[i]==='number')s+=v[i]}return s},
  AVERAGEIF:(x,k,y)=>{const o=saring([x,k]),v=isi(y===undefined?x:y);let s=0,n=0;for(let i=0;i<v.length;i++)if(o[i]){if(G(v[i]))return v[i];if(typeof v[i]==='number'){s+=v[i];n++}}return n?s/n:BAGI},
  AGGREGATE:(f,o,x,k)=>{if(satu(f)!==14||satu(o)!==6)throw new Error('AGGREGATE hanya 14,6');return urut(false)(new Larik(1,1,isi(x).filter(v=>!G(v))),k)},
  MATCH:(x,a,j)=>{x=satu(x);if(G(x))return x;const v=isi(a),t=j===undefined?1:angka(satu(j));if(t===0){for(let i=0;i<v.length;i++)if(v[i]!=null&&!G(v[i])&&jenis(v[i])===jenis(x)&&banding(v[i],x)===0)return i+1;return NA}
   let h=0;for(let i=0;i<v.length;i++){if(v[i]==null||G(v[i])||jenis(v[i])!==jenis(x))continue;const d=banding(v[i],x);if(t>0?d<=0:d>=0)h=i+1;else break}return h||NA},
  INDEX:(x,i,j)=>{i=angka(satu(i));if(G(i))return i;j=j===undefined?undefined:angka(satu(j));if(G(j))return j;if(G(x))return x;const b=x.b||1,k=x.k||1;if(j===undefined){if(b===1&&k>1){j=i;i=1}else j=k===1?1:0}i=Math.trunc(i);j=Math.trunc(j);if(i<0||j<0||i>b||j>k)return ACU;
   if(x instanceof Rentang)return new Rentang(x.s,i?x.r1+i-1:x.r1,j?x.c1+j-1:x.c1,i?x.r1+i-1:x.r2,j?x.c1+j-1:x.c2);if(!(x instanceof Larik))return x;if(i&&j)return x.v[(i-1)*k+j-1];return !i&&!j?x:i?new Larik(1,k,x.v.slice((i-1)*k,i*k)):new Larik(b,1,x.v.filter((_,q)=>q%k===j-1))},
  OFFSET:(x,b,k,t,l)=>{const n=v=>angka(satu(v));b=n(b);k=n(k);t=t===undefined?x.b:n(t);l=l===undefined?x.k:n(l);const g=[b,k,t,l].find(G);if(g)return g;return new Rentang(x.s,x.r1+b,x.c1+k,x.r1+b+t-1,x.c1+k+l-1)},
  AND:(...A)=>{let h=true;for(const x of A)for(const v of isi(x)){if(v==null)continue;const b=benar(v);if(G(b))return b;if(!b)h=false}return h},OR:(...A)=>{let h=false;for(const x of A)for(const v of isi(x)){if(v==null)continue;const b=benar(v);if(G(b))return b;if(b)h=true}return h},
  HYPERLINK:(a,b)=>satu(b===undefined?a:b)};

 // ---------- rumus -> fungsi (s, r, c); acuan relatif disimpan sebagai jarak agar satu susunan dipakai banyak sel ----------
 const TK=/\s+|"(?:[^"]|"")*"|(?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!|\$?[A-Z]{1,3}\$?\d+(?![\w(.])|(?:\d+\.?\d*|\.\d+)(?:E[+-]?\d+)?|[A-Za-z_][\w.]*|<=|>=|<>|[-+*\/^&=<>(),:{}%;]/gy;
 const ACUAN=/"(?:[^"]|"")*"|'(?:[^']|'')+'|(?<![\w.$])(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\w(.])/g;
 function susun(t,r,c){const k=t.replace(ACUAN,(m,a,b,d,e)=>b?(a?'$'+b:'~'+(kol(b)-c))+(d?'$'+e:'~'+(e-r))+' ':m);let f=pola.get(k);if(!f){f=urai(t,r,c);pola.set(k,f)}return f}
 function urai(t,r0,c0){const T=[];TK.lastIndex=0;for(let m;TK.lastIndex<t.length;){const p=TK.lastIndex;m=TK.exec(t);if(!m)throw new Error('rumus tidak terbaca: '+t.slice(p,p+30));if(m[0].trim())T.push(m[0])}
  let i=0;const lihat=()=>T[i],mau=x=>{if(T[i++]!==x)throw new Error('kurang '+x+' pada '+t.slice(0,60))};
  const sel=x=>{const m=/^(\$?)([A-Z]+)(\$?)(\d+)$/.exec(x);return m&&{c:kol(m[2])-(m[1]?0:c0),ca:!!m[1],r:+m[4]-(m[3]?0:r0),ra:!!m[3]}};
  const biner=(op,a,b)=>{const f=OP[op];return(s,r,c)=>{const x=a(s,r,c),y=b(s,r,c);return banyak(x)||banyak(y)?petakan(f,[x,y]):f(satu(x),satu(y))}};
  const tingkat=(ops,bawah)=>()=>{let a=bawah();while(ops.includes(lihat())){const o=T[i++];a=biner(o,a,bawah())}return a};
  const tekan=()=>{const x=lihat();if(x==='-'||x==='+'){i++;const a=tekan();return x==='+'?a:(s,r,c)=>petakan(n1(v=>v===0?0:-v),[a(s,r,c)])}let a=pokok();while(lihat()==='%'){i++;const b=a;a=(s,r,c)=>petakan(n1(v=>v/100),[b(s,r,c)])}return a};
  const pangkat=tingkat(['^'],tekan),kali=tingkat(['*','/'],pangkat),jumlah=tingkat(['+','-'],kali),sambung=tingkat(['&'],jumlah),ungkap=tingkat(['=','<>','<','>','<=','>='],sambung);
  function acuan(sh,x){const a=sel(x);let b=a;if(lihat()===':'){i++;b=sel(T[i++]);if(!b)throw new Error('rentang tidak terbaca')}
   return(s,r,c)=>new Rentang(sh==null?s:sh,a.ra?a.r:a.r+r,a.ca?a.c:a.c+c,b.ra?b.r:b.r+r,b.ca?b.c:b.c+c)}
  function pokok(){const x=T[i++];if(x===undefined)throw new Error('rumus terputus');
   if(x==='('){const a=ungkap();mau(')');return a}
   if(x[0]==='"'){const v=x.slice(1,-1).replace(/""/g,'"');return()=>v}
   if(/^[\d.]/.test(x)){const v=+x;return()=>v}
   if(x==='{'){const v=[];let k=0,b=1;for(;;){let y=T[i++],g=1;if(y==='-'){g=-1;y=T[i++]}v.push(y[0]==='"'?y.slice(1,-1).replace(/""/g,'"'):g*+y);if(b===1)k++;y=T[i++];if(y==='}')break;if(y===';')b++;else if(y!==',')throw new Error('larik tidak terbaca')}const L=new Larik(b,k,v);return()=>L}
   if(x.endsWith('!')){const n=x.slice(0,-1).replace(/^'|'$/g,'').replace(/''/g,"'"),sh=noS[n.toLowerCase()];if(sh==null)throw new Error('lembar tidak ada: '+n);return acuan(sh,T[i++])}
   if(lihat()==='('){i++;const A=[];if(lihat()===')')i++;else for(;;){A.push(lihat()===','||lihat()===')'?()=>undefined:ungkap());if(T[i]===','){i++;continue}mau(')');break}return fungsi(x.replace(/^_xlfn\./i,'').toUpperCase(),A)}
   if(sel(x))return acuan(null,x);
   if(/^(TRUE|FALSE)$/i.test(x)){const v=/^t/i.test(x);return()=>v}
   const R=NM[x.toLowerCase()];if(!R)throw new Error('nama tidak dikenal: '+x);return()=>R}
  const h=ungkap();if(i<T.length)throw new Error('sisa rumus: '+T.slice(i,i+3).join(''));return h}
 function fungsi(n,A){
  if(n==='IF')return(s,r,c)=>{const q=A[0](s,r,c),y=()=>A[1](s,r,c),t=()=>A[2]?A[2](s,r,c):false;if(banyak(q))return petakan((a,b,d)=>{a=benar(a);return G(a)?a:a?b:d},[q,y(),t()]);const b=benar(satu(q));return G(b)?b:b?y():t()};
  if(n==='IFERROR')return(s,r,c)=>{const v=A[0](s,r,c);if(banyak(v))return petakan((a,b)=>G(a)?b:a,[v,A[1](s,r,c)]);return G(satu(v))?A[1](s,r,c):v};
  if(n==='CHOOSE')return(s,r,c)=>{const k=angka(satu(A[0](s,r,c)));return G(k)?k:k>=1&&k<A.length?A[Math.trunc(k)](s,r,c):NILAI};
  if(n==='FORMULATEXT')return(s,r,c)=>{const x=A[0](s,r,c),k=x instanceof Rentang&&S[x.s].ws.getRow(x.r1).getCell(x.c1).formula;return k?'='+k.replace(/_xlfn\./g,''):NA};
  const f=SATU[n];if(f)return(s,r,c)=>petakan(f,A.map(a=>a(s,r,c)));const g=POL[n];if(!g)throw new Error('fungsi belum dikenal: '+n);return(s,r,c)=>g(...A.map(a=>a(s,r,c)))}
 return{S,ambil}}

// Hitung semua rumus dan simpan hasilnya di sel. #N/A dari fungsi NA() adalah hasil yang disengaja, jadi tidak dicatat sebagai galat.
// lapor(bagian 0..1) dipanggil berkala; layar diberi giliran tiap ±40 ms.
async function hitung(wb,lapor){const M=mesin(wb),tot=M.S.reduce((a,s)=>a+s.n,0),galat=[];let n=0,t=Date.now();
 for(const[i,s]of M.S.entries())for(const c of s.sel){const r=c.row,k=c.col;let v;
  try{v=M.ambil(i,+r,+k)}catch(e){if(!(e instanceof RangeError))throw e;v=ACU}
  if(v instanceof Galat){if(v!==TAKADA)galat.push({lembar:s.nama,sel:c.address,galat:v.k,sebab:s.pesan});c.value={formula:c.formula,result:{error:v.k}}}else c.value={formula:c.formula,result:v};
  if(!(++n&255)&&Date.now()-t>40){if(lapor)lapor(n/tot);await new Promise(r=>setTimeout(r));t=Date.now()}}
 return{n,galat}}
const api={hitung,mesin,fNorm,gammaTak,betaTak,invNorm,invGamma,ekorT,ekorF,lnGamma,bulat};root.HidroExcelHitung=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
