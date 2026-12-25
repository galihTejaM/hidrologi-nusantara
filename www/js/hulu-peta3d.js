// ===== Peta 2D/3D banjir di hulu bendungan (kartu 10.5), WebGL2 tanpa pustaka =====
// Hanya tampilan: data dari hulu-kerja.js. Bila perangkat tidak mendukung WebGL2, kartu memakai peta kanvas genangan-peta.js.
// Satuan ruang = satu sel; x ke timur, y ke selatan, z ke atas. Tampilan 2D = kamera tegak lurus dengan tinggi medan nol.
(function(){'use strict';
const P0=HidroGenanganPeta,T=t=>plTr(t),SUDUT=17*Math.PI/180;// setengah sudut pandang kamera
// ---------- mesin gambar ----------
function mesin(kv,R,opsi){
 const gl=kv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)return null;
 const nx=R.nx,ny=R.ny,ry=R.dy/R.dx,das=R.G.das,Z=R.G.rupa,AL=R.G.alur,nA=AL.i.length,CM=Float32Array.from({length:256},(_,i)=>(i/255)**2);
 const VS=`#version 300 es
precision highp float;uniform vec3 eye,kn,at,dp;uniform vec2 F;uniform float ex;
vec4 proj(vec3 p){vec3 q=p-eye;float w=dot(q,dp);return vec4(dot(q,kn)*F.x,dot(q,at)*F.y,w*1.0002-2.,w);}
`;
 const program=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS+v],[gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 o;'+f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n.replace('[0]','')]=gl.getUniformLocation(p,n)}return{p,u}};
 const TANGGA=`uniform vec3 W[10];uniform float B[5],kls;vec3 tangga(float v){if(kls>.5)return W[int(clamp(v,1.,10.)-.5)];vec3 c=W[0];for(int i=0;i<4;i++)c=mix(c,W[i+1],clamp((v-B[i])/(B[i+1]-B[i]),0.,1.));return c;}`;
 // medan: citra + hamparan air. Tepi air dihaluskan dengan pembobot B-spline 3×3 atas sel basah.
 const pM=program(`layout(location=0)in vec2 a;layout(location=1)in float z;out vec2 uv;out float jr;void main(){vec4 g=proj(vec3(a.x,a.y*${ry.toFixed(6)},z*ex));gl_Position=g;uv=a;jr=g.w;}`,
 `in vec2 uv;in float jr;uniform sampler2D cit,air,msk,rin,rlf;uniform vec4 kr;uniform float t,sk,luar,redup,ada;uniform vec3 langit;${TANGGA}
void main(){vec2 n=vec2(${nx}.,${ny}.);vec3 c=texture(cit,uv/n).rgb;vec2 k=(uv-kr.xy)/(kr.zw-kr.xy);if(kr.z>0.&&k.x>=0.&&k.y>=0.&&k.x<=1.&&k.y<=1.)c=texture(rin,k).rgb;c=mix(vec3(.24,.33,.25),pow(c,vec3(.72)),ada)*(.45+.9*texture(rlf,uv/n).r);float m=texture(msk,uv/n).r;if(luar>.5){vec2 e=min(uv,n-uv)/n;c=mix(c*vec3(.34,.38,.37),langit,max(redup,1.-smoothstep(0.,.07,min(e.x,e.y))));}
 else{vec2 g=floor(uv),f=uv-g-.5;vec2 w0=.5*(.5-f)*(.5-f),w2=.5*(.5+f)*(.5+f),w1=1.-w0-w2;float s=0.,d=0.,dekat=0.,wm=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=texelFetch(air,clamp(ivec2(g)+ivec2(x,y),ivec2(0),ivec2(n)-1),0).rg;float v=kls>.5?floor(q.r*255.+.5):mix(q.r*q.r,q.g*q.g,t)*sk,b=step(kls>.5?.5:max(B[0],1e-4),v)*(x<0?w0.x:x>0?w2.x:w1.x)*(y<0?w0.y:y>0?w2.y:w1.y);s+=b;d+=v*b;if(b>wm){wm=b;dekat=v;}}
  float e=fwidth(s)+.04,a=smoothstep(.36-e,.36+e,s);if(a>0.)c=mix(c,mix(c,tangga(kls>.5?dekat:d/max(s,1e-4)),.84),a);}
 o=vec4(c,1);}`);
 const pD=program(`layout(location=0)in vec3 a;out float h;void main(){gl_Position=proj(vec3(a.x,a.y*${ry.toFixed(6)},a.z*ex));h=a.z;}`,`in float h;void main(){o=vec4(.23,.20,.16,1);}`);
 // garis sungai: tiap ruas berupa kapsul selebar satu sel, atau lebih tebal bila peta diperkecil supaya tetap terlihat
 const pS=program(`layout(location=0)in vec2 q;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in float bs;layout(location=4)in vec2 v;uniform vec2 L;uniform float tepi,dpr;out vec2 l;flat out float pj,hw,n0;out float nl;
void main(){vec4 A=proj(vec3(a.x,a.y*${ry.toFixed(6)},a.z*ex)),C=proj(vec3(b.x,b.y*${ry.toFixed(6)},b.z*ex));if(v.x<0.||A.w<3.||C.w<3.){gl_Position=vec4(2,2,2,1);return;}
 vec2 s=A.xy/A.w*L,e=C.xy/C.w*L,d=e-s;pj=length(d);d=pj>1e-3?d/pj:vec2(1,0);float sel=F.y*L.y/mix(A.w,C.w,.5);hw=max((.55+2.1*bs)*dpr,sel*(.42+.35*bs))+tepi*dpr;float g=hw+1.;
 vec2 p=(q.x<0.?s-d*g:e+d*g)+vec2(-d.y,d.x)*q.y*g;vec4 M=q.x<0.?A:C;l=vec2(q.x<0.?-g:pj+g,q.y*g);nl=q.x<0.?v.x:v.y;n0=v.x;gl_Position=vec4(p/L*M.w,M.z-.004*M.w-.6,M.w);}`,
 `in vec2 l;flat in float pj,hw,n0;in float nl;uniform float tepi;${TANGGA}void main(){float x=l.x-clamp(l.x,0.,pj),r=length(vec2(x,l.y)),a=clamp(hw-r+.5,0.,1.);if(a<=0.)discard;o=tepi>0.?vec4(.07,.13,.20,a*.35):vec4(tangga(kls>.5?n0:nl),a*.93);}`);
 // jejak partikel arus
 const pP=program(`layout(location=0)in vec2 q;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in float al;uniform vec2 L;uniform float dpr;out float y;out float t;
void main(){vec4 A=proj(vec3(a.x,a.y*${ry.toFixed(6)},a.z*ex)),C=proj(vec3(b.x,b.y*${ry.toFixed(6)},b.z*ex));if(al<=0.||A.w<3.||C.w<3.){gl_Position=vec4(2,2,2,1);return;}vec2 s=A.xy/A.w*L,e=C.xy/C.w*L,d=e-s;float p=length(d);d=p>1e-3?d/p:vec2(1,0);float g=.75*dpr+.5;vec2 P=(q.x<0.?s:e)+vec2(-d.y,d.x)*q.y*g;vec4 M=q.x<0.?A:C;y=q.y*g;t=al;gl_Position=vec4(P/L*M.w,M.z-.006*M.w-.9,M.w);}`,
 `in float y,t;uniform float dpr;void main(){o=vec4(1,1,1,t*clamp(.55*dpr-abs(y)+.5,0.,1.));}`);
 // ---- geometri ----
 const buf=(d,jenis=gl.ARRAY_BUFFER,pk=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(jenis,b);gl.bufferData(jenis,d,pk);return b},at=(l,b,n,st=0,of=0,div=0)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st,of);gl.vertexAttribDivisor(l,div)};
 let zmin=1e9,zmax=0;for(let i=0;i<nx*ny;i++)if(das[i]){zmin=Math.min(zmin,Z[i]);zmax=Math.max(zmax,Z[i])}
 const zs=Float32Array.from(Z,v=>(v-zmin)/R.dx),z0=-9,tinggi=(x,y)=>{x=Math.max(0,Math.min(nx-1.001,x-.5));y=Math.max(0,Math.min(ny-1.001,y-.5));const c=x|0,r=y|0,u=x-c,v=y-r,i=r*nx+c;return(zs[i]*(1-u)+zs[i+1]*u)*(1-v)+(zs[i+nx]*(1-u)+zs[i+nx+1]*u)*v};
 const no=new Int32Array(nx*ny).fill(-1),V=[],I=[],Dd=[],sisi=new Set();const ada=(c,r)=>c>=0&&r>=0&&c<nx-1&&r<ny-1&&das[r*nx+c]&&das[r*nx+c+1]&&das[r*nx+nx+c]&&das[r*nx+nx+c+1],titik=(c,r)=>{const i=r*nx+c;if(no[i]<0){no[i]=V.length/3;V.push(c+.5,r+.5,zs[i])}return no[i]};
 const dinding=(a,b,c,d)=>{const p=zs[b*nx+a],q=zs[d*nx+c];Dd.push(a+.5,b+.5,p,c+.5,d+.5,q,a+.5,b+.5,p-1.1,c+.5,d+.5,q,c+.5,d+.5,q-1.1,a+.5,b+.5,p-1.1)};
 for(let r=0;r<ny-1;r++)for(let c=0;c<nx-1;c++)if(ada(c,r)){const a=titik(c,r),b=titik(c+1,r),e=titik(c,r+1),g=titik(c+1,r+1);I.push(a,b,e,b,g,e);if(!ada(c,r-1))dinding(c,r,c+1,r);if(!ada(c,r+1))dinding(c,r+1,c+1,r+1);if(!ada(c-1,r))dinding(c,r,c,r+1);if(!ada(c+1,r))dinding(c+1,r,c+1,r+1)}
 const vM=gl.createVertexArray();gl.bindVertexArray(vM);const bV=buf(new Float32Array(V));at(0,bV,2,12,0);at(1,bV,1,12,8);buf(new Uint32Array(I),gl.ELEMENT_ARRAY_BUFFER);
 const vL=gl.createVertexArray();gl.bindVertexArray(vL);const bL=buf(new Float32Array([0,0,-.02,nx,0,-.02,0,ny,-.02,nx,ny,-.02]));at(0,bL,2,12,0);at(1,bL,1,12,8);
 const vD=gl.createVertexArray();gl.bindVertexArray(vD);at(0,buf(new Float32Array(Dd)),3);
 const sudut=buf(new Float32Array([-1,-1,1,-1,-1,1,1,1])),Sg=new Float32Array(nA*7);for(let s=0;s<nA;s++){const o=AL.h[s]<0?s:AL.h[s];Sg.set([AL.x[s],AL.y[s],tinggi(AL.x[s],AL.y[s]),AL.x[o],AL.y[o],tinggi(AL.x[o],AL.y[o]),AL.b[s]],s*7)}
 const vS=gl.createVertexArray();gl.bindVertexArray(vS);at(0,sudut,2);const bS=buf(Sg);at(1,bS,3,28,0,1);at(2,bS,3,28,12,1);at(3,bS,1,28,24,1);const nilai=new Float32Array(nA*2).fill(-1),bN=buf(nilai,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);at(4,bN,2,8,0,1);
 const EKOR=16,PMAX=2600,Pj=new Float32Array(PMAX*EKOR*7),vP=gl.createVertexArray();gl.bindVertexArray(vP);at(0,sudut,2);const bP=buf(Pj,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);at(1,bP,3,28,0,1);at(2,bP,3,28,12,1);at(3,bP,1,28,24,1);gl.bindVertexArray(null);
 const teks=(u,f)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f===gl.NEAREST?f:gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t};
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);const tC=teks(0,gl.LINEAR_MIPMAP_LINEAR),anis=gl.getExtension('EXT_texture_filter_anisotropic'),MX=gl.getParameter(gl.MAX_TEXTURE_SIZE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array(3));gl.generateMipmap(gl.TEXTURE_2D);
 const isiCitra=(u,t,i)=>{if(Math.max(i.width,i.height)>MX){const c=document.createElement('canvas'),q=MX/Math.max(i.width,i.height);c.width=i.width*q|0;c.height=i.height*q|0;c.getContext('2d').drawImage(i,0,0,c.width,c.height);i=c}gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);if(anis)gl.texParameterf(gl.TEXTURE_2D,anis.TEXTURE_MAX_ANISOTROPY_EXT,4)};
 const tR=teks(3,gl.LINEAR_MIPMAP_LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array(3));gl.generateMipmap(gl.TEXTURE_2D);teks(4,gl.LINEAR_MIPMAP_LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,R.G.relief.nx,R.G.relief.ny,0,gl.RED,gl.UNSIGNED_BYTE,R.G.relief.s);gl.generateMipmap(gl.TEXTURE_2D);let adaCitra=0,kotakR=[0,0,-1,-1];
 const tA=teks(1,gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,nx,ny,0,gl.RG,gl.UNSIGNED_BYTE,null);const tK=teks(2,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,nx,ny,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from(das,v=>v*255));
 // ---- keadaan ----
 const Q=R.kotak||[0,0,nx,ny],K={x:(Q[0]+Q[2])/2,y:(Q[1]+Q[3])/2*ry,D:1,D0:1,ar:0,mi:0,ex:0},S={W:1,H:1,dpr:1,arus:true,rapat:1,laju:1,skala:1};let lap='d',j=0,hampar=null,kunci='',tN=0,tampak=null,U=null,aN=null,P=[];const FV=1/Math.tan(SUDUT);
 const RG=new Uint8Array(nx*ny*2);
 function kamera(){const s=Math.sin(K.mi),c=Math.cos(K.mi),a=Math.sin(K.ar),b=Math.cos(K.ar),g=[a,-b,0],zt=S.tz||0;U={kn:[b,a,0],at:[g[0]*c,g[1]*c,s],dp:[g[0]*s,g[1]*s,-c],eye:[K.x-g[0]*K.D*s,K.y-g[1]*K.D*s,zt+K.D*c],F:[FV*S.H/S.W,FV]}}
 const layar=(x,y,z=tinggi(x,y))=>{const p=[x-U.eye[0],y*ry-U.eye[1],z*K.ex-U.eye[2]],d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],w=d(p,U.dp);return[(d(p,U.kn)*U.F[0]/w*.5+.5)*S.W,(.5-d(p,U.at)*U.F[1]/w*.5)*S.H,w]};
 function pas(){const a=S.W/S.H;K.D0=FV*Math.max((Q[3]-Q[1])*ry/2,(Q[2]-Q[0])/2/a)*1.02;}
 // sinar dari titik layar ke medan; hasil letak sel atau null
 function tunjuk(sx,sy){const a=(sx/S.W*2-1)/U.F[0],b=(1-sy/S.H*2)/U.F[1],v=[0,1,2].map(i=>U.dp[i]+U.kn[i]*a+U.at[i]*b);if(v[2]>=0)return null;const zt=K.ex*zs.reduce((m,q)=>q>m?q:m,0);let t=Math.max(0,(U.eye[2]-zt)/-v[2]),te=U.eye[2]/-v[2],n=K.ex<.01?1:600,d=(te-t)/n;for(let i=0;i<=n;i++){const x=U.eye[0]+v[0]*t,y=(U.eye[1]+v[1]*t)/ry,z=U.eye[2]+v[2]*t;if(n===1){t=te;return[U.eye[0]+v[0]*te,(U.eye[1]+v[1]*te)/ry]}if(x>=0&&y>=0&&x<nx&&y<ny&&das[(y|0)*nx+(x|0)]&&z<=tinggi(x,y)*K.ex)return[x,y];t+=d}return null}
{const M=new Uint8Array(nx*ny),L=[-1,0,1].flatMap(y=>[-1,0,1].map(x=>y*nx+x));for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const i=y*nx+x;if(L.every(q=>R.hm[i+q]>=10))for(const q of L)M[i+q]=1}
  // hanya hamparan yang bersambung dengan sungai (tampungan ≥ 0,25 km²)
  const T=new Uint8Array(nx*ny),q=[];for(const i of AL.i)if(M[i]&&!T[i]){T[i]=1;q.push(i)}while(q.length){const i=q.pop();for(const e of L){const k=i+e;if(M[k]&&!T[k]){T[k]=1;q.push(k)}}}hampar=T}
 // nilai tiap sel menurut lapisan; bahaya dan lahan = nomor kelas mulai 1
 const kls=()=>lap==='bh'||lap==='lh',skl=()=>lap==='vm'?20:lap==='tb'?Math.max(12,R.jam||(R.F.length-1)*R.selang/3600):R.H,nilaiSel=i=>lap==='vm'?R.vm[i]/100:lap==='tb'?Math.max(0,R.tb[i]-1)/60:lap==='bh'?Math.max(1,R.bh[i]):lap==='lh'?R.dom[i]+1:R.hm[i]/100;
 function data(){const a=Math.min(R.F.length-1,Math.floor(j)),b=Math.min(R.F.length-1,a+1),k=lap+(lap==='d'?a:'');if(k!==kunci){kunci=k;if(lap==='d'){const A=R.F[a].d,B=R.F[b].d;for(let i=0,n=nx*ny;i<n;i++){const h=hampar[i];RG[2*i]=h?A[i]:0;RG[2*i+1]=h?B[i]:0}}else{const s=skl(),q=kls();for(let i=0,n=nx*ny;i<n;i++)RG[2*i]=RG[2*i+1]=hampar[i]&&R.hm[i]>=10?q?nilaiSel(i):Math.max(1,Math.round(Math.sqrt(Math.min(1,nilaiSel(i)/s))*255)):0}
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tA);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,nx,ny,gl.RG,gl.UNSIGNED_BYTE,RG);tN=0}
  const t=performance.now();if(t-tN<160&&aN===j)return;if(t-tN<160)return;tN=t;aN=j;const A=R.F[a].d,B=R.F[b].d,u=j-a,halus=v=>{for(let p=0;p<5;p++){const s=new Float32Array(nA),w=new Float32Array(nA);for(let i=0;i<nA;i++){const o=AL.h[i];if(o>=0&&AL.a[o]===i){s[i]+=v[o];w[i]++;s[o]+=v[i];w[o]++}}for(let i=0;i<nA;i++)if(w[i])v[i]=v[i]/2+s[i]/w[i]/2}return v};
  const d=halus(Float32Array.from(AL.i,i=>lap==='d'?(CM[A[i]]*(1-u)+CM[B[i]]*u)*R.H:R.hm[i]/100)),v=lap==='d'||lap==='hm'?d:kls()?Float32Array.from(AL.i,nilaiSel):halus(Float32Array.from(AL.i,nilaiSel)),pj=new Int32Array(nA),T=new Uint8Array(nA);
  for(let s=0;s<nA;s++)if(d[s]>=.08){pj[s]++;const o=AL.h[s];if(o>=0&&d[o]>=.08)pj[o]=Math.max(pj[o],pj[s])}for(let s=nA-1;s>=0;s--){const o=AL.h[s];if(pj[s])T[s]=o>=0&&pj[o]&&AL.a[o]===s?T[o]:pj[s]>=8?(o>=0&&pj[o]?T[o]:1):0}
  tampak=AL.tampak=T;for(let s=0;s<nA;s++){const o=AL.h[s],y=T[s]&&o>=0&&(lap!=='lh'||v[s]>0);nilai[2*s]=y?v[s]:-1;nilai[2*s+1]=y?v[o]:-1}gl.bindBuffer(gl.ARRAY_BUFFER,bN);gl.bufferSubData(gl.ARRAY_BUFFER,0,nilai);daf=null}
 // ---- partikel: di sungai mengikuti garis alur, di hamparan lebar mengikuti medan kecepatan hasil hitungan ----
 const puncakF=R.luas.reduce((a,v,i)=>v>R.luas[a]?i:a,0);let daf=null,luasAir=0;const nv=nx>>1,kec=w=>Math.sign(w)*(w/127)**2*20;
 function arus(dt){const F=R.F[lap==='d'?Math.min(R.F.length-1,Math.round(j)):puncakF];if(!daf){daf=[];luasAir=0;const px=S.H*FV/2/K.D;for(let s=0;s<nA;s++)if(tampak[s]&&AL.h[s]>=0){const p=layar(AL.x[s],AL.y[s]);if(p[0]>-20&&p[1]>-20&&p[0]<S.W+20&&p[1]<S.H+20){luasAir+=px*2*Math.max(.55+2.1*AL.b[s],px*(.42+.35*AL.b[s]));for(let q=0;q<1+AL.b[s]*5;q++)daf.push(s)}}}
  const px=S.H*FV/2/K.D,n=Math.min(PMAX*S.skala|0,(S.W<600?1100:2200)*S.skala|0,luasAir/48*S.rapat*S.skala|0);if(!daf.length){P=[];return 0}P.length=n;const g=22*S.laju/px;let m=0;
  for(let k=0;k<n;k++){let p=P[k];if(!p)p=P[k]={u:0,t:[]};if(!(p.u>0)){p.s=daf[Math.random()*daf.length|0];p.f=Math.random();p.o=(Math.random()-.5)*(.5+.6*AL.b[p.s]);p.u=p.u0=1.4+Math.random()*2.6;p.t=[];p.w=0;p.b=false;const i=AL.i[p.s];if(hampar[i]&&Math.random()<.7){p.b=true;p.x=AL.x[p.s]+(Math.random()-.5)*7;p.y=AL.y[p.s]+(Math.random()-.5)*7}}
   p.u-=dt;let x,y;if(p.b){const i=(p.y|0)*nx+(p.x|0);if(!(hampar[i]&&(lap==='d'?CM[F.d[i]]*R.H>=.1:1))){p.u=0;continue}const q=((p.y|0)>>1)*nv+((p.x|0)>>1),a=kec(F.v[2*q]||0),b=kec(F.v[2*q+1]||0),l=Math.hypot(a,b);if(l<.05){p.u=0;continue}const e=dt*g*Math.sqrt(l)/l;p.x+=a*e;p.y+=b*e;x=p.x;y=p.y;if(x<1||y<1||x>=nx-1||y>=ny-1){p.u=0;continue}}
   else{const i=AL.i[p.s],q=(((i/nx|0)>>1)*nv+((i%nx)>>1))*2,l=Math.max(.3,Math.hypot(kec(F.v[q]||0),kec(F.v[q+1]||0)));let s=dt*g*Math.sqrt(l);while(s>0){const o=AL.h[p.s];if(o<0||!tampak[p.s]){p.u=0;break}const L=Math.hypot(AL.x[o]-AL.x[p.s],AL.y[o]-AL.y[p.s])||1e-3,r=(1-p.f)*L;if(s<r){p.f+=s/L;s=0}else{s-=r;p.s=o;p.f=0}}if(p.u<=0||AL.h[p.s]<0){p.u=0;continue}
    const o=AL.h[p.s],e=AL.h[o]<0?o:AL.h[o],w=AL.a[p.s]<0?p.s:AL.a[p.s];x=AL.x[p.s]+(AL.x[o]-AL.x[p.s])*p.f;y=AL.y[p.s]+(AL.y[o]-AL.y[p.s])*p.f;const ax=(AL.x[o]-AL.x[w])*(1-p.f)+(AL.x[e]-AL.x[p.s])*p.f,ay=(AL.y[o]-AL.y[w])*(1-p.f)+(AL.y[e]-AL.y[p.s])*p.f,h=Math.hypot(ax,ay)||1;x-=ay/h*p.o;y+=ax/h*p.o}
   p.w+=dt;const t=p.t;if(p.w>.05||!t.length){p.w=0;t.unshift([x,y,tinggi(x,y)]);if(t.length>EKOR)t.pop()}let c=[x,y,tinggi(x,y)];const te=Math.min(1,p.u*2.5,(p.u0-p.u)*4);for(let i=0;i<t.length;i++){const b=t[i];Pj.set(b,m*7);Pj.set(c,m*7+3);Pj[m*7+6]=te*.8*(1-i/t.length);c=b;m++}}
  return m}
 function gambar(dt){if(S.W<2)return;kamera();data();const w=kv.width,h=kv.height,q=Math.min(1,K.ex/.6);gl.viewport(0,0,w,h);const G=opsi.langit();gl.clearColor(...G,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
  const dasar=o=>{gl.useProgram(o.p);gl.uniform3fv(o.u.eye,U.eye);gl.uniform3fv(o.u.kn,U.kn);gl.uniform3fv(o.u.at,U.at);gl.uniform3fv(o.u.dp,U.dp);gl.uniform2fv(o.u.F,U.F);gl.uniform1f(o.u.ex,K.ex);if(o.u.W){const k=opsi.kelas(lap);gl.uniform3fv(o.u.W,k.w);gl.uniform1fv(o.u.B,k.b);gl.uniform1f(o.u.kls,kls()?1:0)}if(o.u.L)gl.uniform2f(o.u.L,w/2,h/2);if(o.u.dpr)gl.uniform1f(o.u.dpr,w/S.W)};
  dasar(pM);gl.uniform1i(pM.u.cit,0);gl.uniform1i(pM.u.air,1);gl.uniform1i(pM.u.msk,2);gl.uniform1i(pM.u.rin,3);gl.uniform1i(pM.u.rlf,4);gl.uniform4fv(pM.u.kr,kotakR);gl.uniform1f(pM.u.ada,adaCitra);gl.uniform1f(pM.u.t,lap==='d'?j-Math.floor(j):0);gl.uniform1f(pM.u.sk,skl());gl.uniform3fv(pM.u.langit,G);
  if(q<1){gl.uniform1f(pM.u.luar,1);gl.uniform1f(pM.u.redup,q);gl.depthMask(false);gl.bindVertexArray(vL);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.depthMask(true)}
  gl.uniform1f(pM.u.luar,0);gl.bindVertexArray(vM);gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_INT,0);
  if(K.ex>.02){dasar(pD);gl.bindVertexArray(vD);gl.drawArrays(gl.TRIANGLES,0,Dd.length/3)}
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE);gl.depthMask(false);dasar(pS);gl.bindVertexArray(vS);for(const t of[.7,0]){gl.uniform1f(pS.u.tepi,t);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,nA)}
  if(S.arus&&dt>=0){const m=arus(Math.min(.06,dt));if(m){gl.bindBuffer(gl.ARRAY_BUFFER,bP);gl.bufferSubData(gl.ARRAY_BUFFER,0,Pj.subarray(0,m*7));dasar(pP);gl.bindVertexArray(vP);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,m)}}gl.bindVertexArray(null);gl.depthMask(true)}
 // tinggi rata-rata medan (satuan sel) = pusat putaran kamera 3D
 let tengah=0,nt=0;for(let i=0;i<nx*ny;i++)if(das[i]){tengah+=zs[i];nt++}tengah/=nt||1;
 return{K,S,tengah,gambar,layar,tunjuk,atur(l,t){if(l!==lap){lap=l;kunci='';P=[]}j=t},bersih(){daf=null},ukur(w,h,d){S.W=w;S.H=h;kv.width=Math.round(w*d);kv.height=Math.round(h*d);pas()},
  citra(i){isiCitra(0,tC,i);adaCitra=1},rinci(i,k){if(i){isiCitra(3,tR,i);kotakR=k}else kotakR=[0,0,-1,-1]},partikel:()=>P.length,buang(){const e=gl.getExtension('WEBGL_lose_context');if(e)e.loseContext()}}}
// ---------- peta di dalam kartu; antarmukanya sama dengan HidroGenanganPeta.buat ----------
// tangga warna menerus; warna kelas bahaya dan lahan sama dengan kartu 10.4
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),DALAM={j:'Kedalaman (m)',b:[.1,.5,1.5,4,8],w:['#c3d8e2','#9dbbd3','#6d93bd','#3f6399','#1d3663']},KT=P0.KELAS;
const KELAS={d:DALAM,hm:DALAM,vm:{j:KT.vm.j,b:[0,1,2,4,7],w:KT.vm.w},tb:KT.tb,bh:KT.bh,lh:KT.lh},WARNA={};for(const k in KELAS)WARNA[k]={w:new Float32Array(30),b:new Float32Array(5)},WARNA[k].w.set(KELAS[k].w.slice(0,10).flatMap(rgb)),WARNA[k].b.set(KELAS[k].b.slice(0,5));
let bisa_=null;const bisa=()=>{if(bisa_===null){const g=document.createElement('canvas').getContext('webgl2');bisa_=!!g;const e=g&&g.getExtension('WEBGL_lose_context');if(e)e.loseContext()}return bisa_};
const lunak=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,gelap=()=>{const t=document.documentElement.dataset.theme;return t==='dark'||t!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches};
const desimal=v=>f(v,v%1?1:0);
const legenda=(k,R)=>{const q=KELAS[k];if(k==='bh'||k==='lh')return P0.legenda(k,R).map(([w,t])=>`<span class="notr"><i style="background:${w}"></i>${t}</span>`).join('');
 return`<span class="hltg notr"><u style="background:linear-gradient(90deg,${q.w.join(',')})"></u><span>${q.b.map((v,i)=>`<em>${i===4?'≥ ':''}${desimal(v)}</em>`).join('')}</span></span>`};
function buat(el,saatUbah,aria){if(!bisa())return P0.buat(el,saatUbah,aria);
 el.innerHTML=`<div class="gnpeta" role="img" aria-label="${aria}"><canvas></canvas><canvas></canvas><div class="gninf" hidden></div><div class="gnzum"><button type="button" data-hl3="tiga" class="notr" aria-pressed="false" aria-label="Tampilan 3D">3D</button><button type="button" data-hl3="awal" aria-label="Kembali ke letak awal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l5 18-5-4-5 4z"/></svg></button><button type="button" data-hl3="dekat" aria-label="Perbesar peta">+</button><button type="button" data-hl3="jauh" aria-label="Perkecil peta">−</button></div></div>
  <div class="gnput"><button type="button" class="btn pri" data-gn="putar">Putar</button><input type="range" min="0" max="1" step="0.1" value="0" aria-label="Geser waktu"></div>
  <div class="gnleg"></div><div class="gnlap" role="group" aria-label="Lapisan peta">${Object.entries(P0.LAPIS).map(([k,t])=>`<button type="button" class="btn" data-gnlap="${k}">${t}</button>`).join('')}</div>
  <div class="hlatur"><label class="ck"><input type="checkbox" data-hl3="arus" checked> <span>Partikel arus</span></label><label><span>Kerapatan</span><input type="range" data-hl3="rapat" min="0.3" max="2" step="0.1" value="1"></label><label><span>Kecepatan</span><input type="range" data-hl3="laju" min="0.3" max="2.5" step="0.1" value="1"></label><label data-hl3="lbtinggi" hidden><span>Tinggi medan</span><input type="range" data-hl3="tinggi" min="1" max="4" step="0.5" value="2"><output class="notr">2×</output></label></div>
  <div class="sm gnsum" data-hl3="petunjuk"></div>`;
 const Q=s=>el.querySelector(s),B=k=>Q(`[data-hl3=${k}]`),pt=Q('.gnpeta'),c2=pt.querySelectorAll('canvas')[1],g2=c2.getContext('2d'),main=Q('[data-gn=putar]'),geser=Q('.gnput input');
 let c1=pt.querySelector('canvas'),M=null,R=null,k='d',j=0,jalan=false,W=0,H=0,dpr=1,turun=1,tiga=false,pilih=null,gerak=null,minta_=0,tl=0,tg=0,tu=0,rata=16,tampil=true,saatRinci=null,citra=null,tr=0,langit=[0,0,0];
 const cerah=()=>{langit=gelap()?[.075,.11,.105]:[.80,.875,.915];minta()},latar=()=>{const q=M?Math.min(1,M.K.ex/.6):0,d=[.14,.2,.22];return langit.map((v,i)=>d[i]+(v-d[i])*q)};
 const px=()=>H/2/Math.tan(SUDUT)/M.K.D;// piksel layar per sel di titik tengah
 function ukur(){const w=pt.clientWidth,h=pt.clientHeight;if(!w||!M)return;W=w;H=h;dpr=Math.min(2,devicePixelRatio||1);const p=M.K.D/M.K.D0;M.ukur(W,H,dpr*turun);M.K.D=M.K.D0*(p>0&&isFinite(p)?p:1);c2.width=W*dpr;c2.height=H*dpr;M.bersih();minta()}
 function batasi(){const K=M.K,a=tiga?.5:Math.max(0,.5-.5*K.D/K.D0),q=R.kotak,r=R.dy/R.dx,jepit=(v,lo,hi)=>{const t=(lo+hi)/2,b=(hi-lo)*a;return Math.max(t-b,Math.min(t+b,v))};K.D=Math.max(K.D0/16,Math.min(K.D0*(tiga?1.25:1),K.D));K.x=jepit(K.x,q[0],q[2]);K.y=jepit(K.y,q[1]*r,q[3]*r);K.mi=Math.max(0,Math.min(1.35,K.mi));M.S.tz=K.ex*M.tengah;pt.style.touchAction=!tiga&&K.D>K.D0*.98?'pan-y':'none';M.bersih();pertajam()}
 const ke=t=>{const K=M.K,a={x:K.x,y:K.y,ar:K.ar,mi:K.mi,ex:K.ex,D:K.D};gerak={t:performance.now(),ms:lunak()?1:900,a,b:{...a,...t}};minta()};
 function langkah(t){const u=Math.max(0,Math.min(1,(t-gerak.t)/gerak.ms)),e=u*u*(3-2*u),{a,b}=gerak;for(const q of['x','y','ar','mi','ex'])M.K[q]=a[q]+(b[q]-a[q])*e;M.K.D=a.D*(b.D/a.D)**e;if(u>=1)gerak=null;batasi()}
 function petunjuk(){B('petunjuk').innerHTML=tiga?'<span>Geser satu jari untuk memutar dan memiringkan, dua jari untuk memperbesar.</span> <span>Ketuk peta untuk melihat kedalaman.</span>':'<span>Perbesar dengan tombol + atau dua jari.</span> <span>Ketuk peta untuk melihat kedalaman.</span>'}
 const jauh3=()=>W>1.5*H?.9:1;// medan miring lebih pendek di layar, jadi kamera boleh lebih dekat di layar lebar
 const miring=()=>({mi:.98,ex:+B('tinggi').value});
 function mode(v){tiga=v;const b=B('tiga');b.setAttribute('aria-pressed',v);b.textContent=v?'2D':'3D';b.setAttribute('aria-label',v?'Tampilan 2D':'Tampilan 3D');B('lbtinggi').hidden=!v;petunjuk();const p=Math.min(1,M.K.D/M.K.D0);ke(v?{...miring(),ar:-.35,D:M.K.D0*Math.min(jauh3(),p)}:{mi:0,ex:0,ar:0,D:M.K.D0*(p>=jauh3()?1:p)})}
 // ---- tulisan dan tanda di atas peta; digambar di kanvas supaya tidak memicu pemeriksaan ulang seluruh halaman tiap bingkai ----
 function tanda(){g2.setTransform(dpr,0,0,dpr,0,0);g2.clearRect(0,0,W,H);const isi=[],nama=(t,x,y,w)=>{const p=M.layar(x,y);if(p[0]<0||p[1]<0||p[0]>W||p[1]>H)return;g2.font='600 14px system-ui,sans-serif';const l=g2.measureText(t).width,ki=p[0]>W-l-20,a=ki?p[0]-l-10:p[0]+10;if(t&&isi.some(q=>a<q[0]+q[2]+6&&q[0]<a+l+6&&Math.abs(p[1]-q[1])<19))return;if(t)isi.push([a,p[1],l]);P0.noktah(g2,p[0],p[1],w,5);if(t)P0.tulis(g2,t,ki?p[0]-10:a,p[1]+5,ki,14)},kr=i=>[i%R.nx+.5,(i/R.nx|0)+.5];
  nama(T(R.tanda||'Bendungan'),...kr(R.awal),'#ffd21f');for(const p of R.titik)nama(p.km+' km',...kr(p.i),'#fff');if(pilih)nama('',...pilih,'#ff4fa3');
  const s=j*R.selang,J=Math.floor(s/3600+1e-6),t=T(k==='d'?`${J} jam ${Math.round(s/60)-J*60} menit`:P0.LAPIS[k]);g2.font='700 15px system-ui,sans-serif';g2.textAlign='left';const l=g2.measureText(t).width+24;g2.fillStyle='#07120dd9';g2.beginPath();g2[g2.roundRect?'roundRect':'rect'](10,10,l,32,8);g2.fill();g2.fillStyle='#fff';g2.fillText(t,22,31);
  if(!tiga&&!gerak){const m=px()/R.dx,km=[.2,.5,1,2,5,10,20].filter(v=>v*1000*m<W*.3).pop()||.2,b=km*1000*m;g2.fillRect(W-14-b,14,b,4);g2.lineWidth=1;g2.strokeStyle='#06120d';g2.strokeRect(W-14-b,14,b,4);P0.tulis(g2,desimal(km)+' km',W-14,35,true,13)}}
 function info(){const e=Q('.gninf'),h=P0.infoTitik(R,pilih,j);e.hidden=false;if(e.__h!==h){e.__h=h;e.innerHTML=h}}
 function keadaan(){geser.value=j;if(saatUbah)saatUbah(j*R.selang/3600);if(!jalan){const s=j*R.selang,J=Math.floor(s/3600+1e-6);geser.setAttribute('aria-valuetext',T(k==='d'?`${J} jam ${Math.round(s/60)-J*60} menit`:P0.LAPIS[k]))}if(pilih)info()}
 // ---- putaran gambar; berhenti bila peta tidak terlihat ----
 function minta(){if(!minta_&&M)minta_=requestAnimationFrame(bingkai)}
 function bingkai(t){minta_=0;if(!M||!W||!tampil||document.hidden||!pt.offsetWidth){tl=0;return}const dt=tl?Math.min(.1,(t-tl)/1000):.016;if(tl)rata=rata*.92+(t-tl)*.08;tl=t;if(gerak)langkah(t);
  if(jalan){j=Math.min(R.F.length-1,j+dt*(R.F.length-1)/22);if(j>=R.F.length-1){setel(false)}else if(t-tg>90){tg=t;keadaan()}}
  // HP lambat: ketajaman lalu jumlah partikel dikurangi sampai lancar
  if(rata>42&&t-tu>1200){tu=t;if(turun>.5){turun=Math.max(.5,turun*.7);ukur()}else if(M.S.skala>.3)M.S.skala*=.7}
  M.atur(k,j);M.gambar(dt);tanda();if(jalan||gerak||M.S.arus||jr.size)minta();else tl=0}
 const segar=()=>{if(R)keadaan();minta()};
 function setel(v){if(v===jalan||!R)return;jalan=v;main.textContent=v?'Jeda':'Putar';if(v){if(k!=='d')lapis('d');if(j>=R.F.length-1)j=0}segar()}
 function lapis(q){k=q;if(q!=='d')setel(false);el.querySelectorAll('[data-gnlap]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.gnlap===q));Q('.gnleg').innerHTML=`<b>${KELAS[q].j}</b>`+legenda(q,R);segar()}
 // citra yang lebih tajam untuk bagian yang terlihat, diminta seperempat detik sesudah peta diam
 function pertajam(){clearTimeout(tr);if(!citra||!saatRinci||px()*R.nx*dpr<citra.width*1.4)return;tr=setTimeout(async()=>{const r=R,m=M,s=px(),l=W/2/s*(tiga?1.5:1),t=H/2/s*(tiga?2:1),x=M.K.x,y=M.K.y,q=R.dx/R.dy,b=[Math.max(0,x-l),Math.max(0,(y-t)*q),Math.min(R.nx,x+l),Math.min(R.ny,(y+t)*q)],[w,S,e,n]=R.bb,u=Math.min(1,2048/((b[2]-b[0])*s*dpr),2048/((b[3]-b[1])/q*s*dpr));
   const i=await saatRinci([w+b[0]/R.nx*(e-w),n-b[3]/R.ny*(n-S),w+b[2]/R.nx*(e-w),n-b[1]/R.ny*(n-S)],Math.round((b[2]-b[0])*s*dpr*u),Math.round((b[3]-b[1])/q*s*dpr*u)).catch(()=>null);if(i&&R===r&&M===m){M.rinci(i,b);minta()}},250)}
 // ---- jari dan tetikus ----
 const jr=new Map();let gs=0,jk=null;
 const pindah=(dx,dy)=>{const K=M.K,s=1/px(),c=Math.cos(K.ar),n=Math.sin(K.ar),e=dy/Math.max(.35,Math.cos(K.mi));gerak=null;K.x-=(dx*c-e*n)*s;K.y-=(dx*n+e*c)*s;batasi();minta()},putarKamera=(dx,dy)=>{gerak=null;M.K.ar-=dx*.008;M.K.mi-=dy*.006;batasi();minta()};
 const zum=(q,x=W/2,y=H/2)=>{if(!M)return;const K=M.K,a=1/px();gerak=null;K.D/=q;batasi();if(!tiga){const s=a-1/px();K.x+=(x-W/2)*s;K.y+=(y-H/2)*s;batasi()}minta()};
 pt.onpointerdown=e=>{if(!M||e.target.closest('.gnzum'))return;jr.set(e.pointerId,[e.clientX,e.clientY]);if(jr.size===1)gs=0;jk=null;pt.setPointerCapture(e.pointerId)};
 pt.onpointermove=e=>{const a=jr.get(e.pointerId);if(!a||!M)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];jr.set(e.pointerId,[e.clientX,e.clientY]);
  if(jr.size===2){const[p,q]=[...jr.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]),x=(p[0]+q[0])/2,y=(p[1]+q[1])/2,b=pt.getBoundingClientRect();if(jk){pindah(x-jk[1],y-jk[2]);zum(d/jk[0],x-b.left,y-b.top)}jk=[d,x,y];gs=99;return}
  gs+=Math.abs(dx)+Math.abs(dy);if(gs>6){if(tiga&&!e.shiftKey)putarKamera(dx,dy);else pindah(dx,dy)}};
 const lepas=e=>{if(jr.delete(e.pointerId)&&gs<=6&&e.type==='pointerup'&&M){const b=pt.getBoundingClientRect(),q=M.tunjuk(e.clientX-b.left,e.clientY-b.top);if(q&&q[0]>=0&&q[1]>=0&&q[0]<R.nx&&q[1]<R.ny){pilih=q;segar()}}jk=null};pt.onpointerup=lepas;pt.onpointercancel=lepas;
 pt.addEventListener('wheel',e=>{if(!M||!e.ctrlKey)return;e.preventDefault();const b=pt.getBoundingClientRect();zum(e.deltaY<0?1.2:1/1.2,e.clientX-b.left,e.clientY-b.top)},{passive:false});
 B('dekat').onclick=()=>zum(1.6);B('jauh').onclick=()=>zum(1/1.6);B('tiga').onclick=()=>M&&mode(!tiga);B('awal').onclick=()=>M&&ke({x:(R.kotak[0]+R.kotak[2])/2,y:(R.kotak[1]+R.kotak[3])/2*R.dy/R.dx,ar:0,D:M.K.D0*(tiga?jauh3():1),...(tiga?miring():{})});
 const setelan=()=>{if(M){M.S.arus=B('arus').checked;M.S.rapat=+B('rapat').value;M.S.laju=+B('laju').value}minta()};B('arus').onchange=B('rapat').oninput=B('laju').oninput=setelan;
 B('tinggi').oninput=()=>{const v=+B('tinggi').value;Q('.hlatur output').textContent=desimal(v)+'×';if(tiga&&M){gerak=null;M.K.ex=v;batasi();minta()}};
 main.onclick=()=>setel(!jalan);geser.oninput=()=>{const v=+geser.value;setel(false);if(k!=='d')lapis('d');j=v;segar()};Q('.gnlap').onclick=e=>{const q=e.target.closest('[data-gnlap]');if(q)lapis(q.dataset.gnlap)};
 new ResizeObserver(ukur).observe(pt);new IntersectionObserver(q=>{tampil=q[q.length-1].isIntersecting;minta()}).observe(pt);document.addEventListener('visibilitychange',minta);new MutationObserver(cerah).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme']});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',cerah);if(lunak())B('arus').checked=false;
 // mesin baru untuk tiap hasil: kanvas diganti supaya memori kartu grafis yang lama dilepas
 function pasangMesin(){if(M)M.buang();const c=document.createElement('canvas');c1.replaceWith(c);c1=c;c.addEventListener('webglcontextlost',e=>{if(c!==c1||!M)return;e.preventDefault();M=null;setTimeout(()=>{if(c===c1&&R)try{pasangMesin()}catch(x){console.error(x)}},500)});const K=M&&M.K;M=null;const m=mesin(c,R,{langit:latar,kelas:q=>WARNA[q]});if(!m)throw new Error('WebGL2');M=m;turun=1;rata=16;tu=performance.now()+1500;if(citra)M.citra(citra);setelan();ukur();M.K.D=M.K.D0;if(tiga)Object.assign(M.K,miring(),{ar:-.35});batasi();cerah()}
 return{pas(){},pasang(r,main_){R=r;j=0;pilih=null;jalan=false;gerak=null;main.textContent='Putar';Q('.gninf').hidden=true;Q('[data-gnlap=lh]').hidden=!R.L;geser.max=R.F.length-1;pasangMesin();petunjuk();lapis('d');if(main_)setel(true)},
  dasar(i,minta2){citra=i;saatRinci=minta2;if(i&&M&&R){M.citra(i);pertajam();minta()}},henti:()=>setel(false),lapis:()=>k,saat:()=>j,ke(v){setel(false);if(k!=='d')lapis('d');j=Math.max(0,Math.min(R.F.length-1,v));segar()},mesin:()=>M}}
window.HidroHuluPeta={buat,bisa};
})();
