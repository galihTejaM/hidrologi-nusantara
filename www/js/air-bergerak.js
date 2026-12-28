// ===== Gerakan permukaan air di peta banjir 2D/3D (kartu 10.4 dan 10.5), dipakai hulu-peta3d.js =====
// Hanya tampilan. Medan riak (.r = tinggi, .g = buih) pada bagian peta yang terlihat dihanyutkan tiap bingkai oleh kecepatan hasil hitungan
// (adveksi semi-Lagrange dengan titik tengah, Stam 1999), lalu disinari. Kedalaman, kecepatan, warna, batas air, dan waktu tiba tidak disentuh.
(function(){'use strict';
// nx, ty = ukuran medan dalam satuan sel; tekstur: kcp = kecepatan dua bingkai, ris = pola riak yang berulang
const HANYUT=(nx,ty)=>`in vec2 u;uniform sampler2D lama,kcp,ris;uniform vec4 w0,w1;uniform vec2 ac;uniform float dt,t,g,s1,waktu,awal;
const vec2 n=vec2(${nx}.,${ty});
vec2 kec(vec2 p){vec4 k=texture(kcp,p/n);return mix(k.xy,k.zw,t);}
// kelokan kecil bebas divergen (kemiringan pola riak diputar 90°) sebanding laju air; sengaja lemah supaya tidak tampak seperti pusaran sungguhan
vec2 kelok(vec2 p,float l){vec2 a=texture(ris,p/(s1*900.)+vec2(waktu*.011,-waktu*.008)).rg-.502,b=texture(ris,p/(s1*380.)+vec2(-waktu*.021,waktu*.017)).rg-.502,c=a*.75+b*.55;return vec2(-c.y,c.x)*l;}
vec2 laju(vec2 p){vec2 v=kec(p);float l=length(v);return(l>.01?v/l:vec2(0))*sqrt(l)*g+kelok(p,sqrt(l+.03)*g);}
// interpolasi kubik Catmull-Rom supaya riak tidak kabur karena dihanyutkan berulang kali
vec2 kubik(vec2 q){vec2 z=vec2(textureSize(lama,0)),x=q*z-.5,f=fract(x);x-=f;vec2 a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),c=f*(.5+f*(2.-1.5*f)),d=f*f*(-.5+.5*f),e=b+c,p0=(x-.5)/z,p1=(x+.5+c/e)/z,p2=(x+2.5)/z;
 vec2 r=texture(lama,vec2(p1.x,p0.y)).rg*e.x*a.y+texture(lama,vec2(p0.x,p1.y)).rg*a.x*e.y+texture(lama,p1).rg*e.x*e.y+texture(lama,vec2(p2.x,p1.y)).rg*d.x*e.y+texture(lama,vec2(p1.x,p2.y)).rg*e.x*d.y;return r/(e.x*a.y+a.x*e.y+e.x*e.y+d.x*e.y+e.x*d.y);}
float bintik(vec2 p,float s,vec2 o){return texture(ris,p/(s1*s)+o).r-.502;}
void main(){vec2 p=mix(w1.xy,w1.zw,u),a=p-dt*laju(p-.5*dt*laju(p)),q=(a-w0.xy)/(w0.zw-w0.xy),h;float l=length(kec(p)),kr=smoothstep(.05,2.2,l);
 float acak=bintik(p,1500.,ac)*1.6+bintik(p,760.,ac.yx)*1.1+bintik(p,390.,ac+.4)*.6,tetap=bintik(p,1100.,vec2(.13,.71))+bintik(p,520.,vec2(.63,.21))*.7;
 h=awal>.5||any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1)))?vec2(acak*.9,0.):kubik(q);
 // riak pudar dan lahir terus-menerus; makin deras makin kasar
 h.r=clamp(h.r*exp(-dt*mix(.35,.62,kr))+acak*sqrt(dt)*mix(.42,1.05,kr)+tetap*dt*mix(.15,1.5,kr),-3.,3.);
 // buih lahir di punggung riak pada air yang deras, lalu hanyut dan pudar
 h.g=clamp(h.g*exp(-dt*.75)+dt*smoothstep(3.2,7.5,l)*smoothstep(.25,1.1,h.r)*2.6,0.,1.);o=vec4(h,0.,1.);}`;
// potongan shader penempel: c = warna gambar, x = letak (sel), ba = bagian air, z = kedalaman pandang; hasilnya c yang sudah disinari
const SINAR=`uniform sampler2D jj;uniform vec4 wj;
vec3 sinari(vec3 c,vec2 x,vec3 E,float ba,float l,vec2 halus,float s1){vec2 q=(x-wj.xy)/(wj.zw-wj.xy),e=vec2(1.3/float(textureSize(jj,0).x),0);float tepi=smoothstep(0.,.04,min(min(q.x,q.y),min(1.-q.x,1.-q.y))),sj=(wj.z-wj.x)*e.x/s1;
 vec2 r=vec2(texture(jj,q+e.xy).r-texture(jj,q-e.xy).r,texture(jj,q+e.yx).r-texture(jj,q-e.yx).r)/max(sj,.8);float g=ba*tepi*mix(.55,1.,smoothstep(.1,3.,l));vec2 G=(-r*4.2*mix(.6,1.15,smoothstep(.2,4.,l))+halus*.16)*g;
 vec3 N=normalize(vec3(G,1.)),S=normalize(vec3(-.55,-.60,.62)),H=normalize(S+E);float df=dot(N,S)-S.z,kilap=pow(max(dot(N,H),0.),38.),F=pow(1.-max(dot(N,E),0.),4.);
 c=pow(c,vec3(2.2))*clamp(1.+1.55*df,.32,1.9);c=mix(c,mix(vec3(.30,.42,.55),vec3(.75,.85,.95),clamp(.5-N.y*.6,0.,1.)),clamp(.10*g+.55*F*g,0.,.5)*(.45+.55*smoothstep(-.5,.7,df)));
 c+=vec3(1.,.98,.92)*.30*kilap*smoothstep(.02,.25,length(G))*g;c=mix(c,vec3(.86,.92,.95),.72*smoothstep(.12,.8,texture(jj,q).g)*tepi*ba);return pow(clamp(c,0.,1.),vec3(.4545));}
`;
// o: gl, program, teks (pembuat tekstur), nx, ty, unit = dua unit tekstur kosong mulai dari nomor ini, kcp dan ris = unit teksturnya, kotak = VAO segi empat
// null bila kartu grafis tidak bisa menggambar ke tekstur pecahan; peta lalu memakai riak sederhana
function buat({gl,program,teks,nx,ty,unit,kcp,ris,kotak}){if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return null;
 const n=Math.min(screen.width,screen.height)<700?640:896,F=[0,1].map(i=>{const t=teks(unit+i,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,n,n,0,gl.RGBA,gl.HALF_FLOAT,null);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f}),bisa=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!bisa)return null;
 const P=program('layout(location=0)in vec2 q;out vec2 u;void main(){u=q*.5+.5;gl_Position=vec4(q,0.,1.);}',HANYUT(nx,ty)),u=P.u;let w0=null,i=0;
 // b = bagian peta yang terlihat [barat, utara, timur, selatan] (satuan sel), s1 = sel per piksel layar di tengah peta, t = letak di antara dua bingkai hitungan
 return{langkah(dt,b,s1,t,waktu){const x=(b[0]+b[2])/2,y=(b[1]+b[3])/2,h=Math.max(b[2]-b[0],b[3]-b[1],1e-3)*.53,w=[x-h,y-h,x+h,y+h],r=w0?(w0[2]-w0[0])/(2*h):0;
   gl.useProgram(P.p);gl.uniform1i(u.lama,unit+i);gl.uniform1i(u.kcp,kcp);gl.uniform1i(u.ris,ris);gl.uniform4fv(u.w0,w0||w);gl.uniform4fv(u.w1,w);gl.uniform1f(u.dt,dt);gl.uniform1f(u.t,t);gl.uniform1f(u.g,34*s1);gl.uniform1f(u.s1,s1);gl.uniform1f(u.waktu,waktu);gl.uniform1f(u.awal,r>.33&&r<3?0:1);gl.uniform2f(u.ac,Math.random(),Math.random());
   i=1-i;gl.bindFramebuffer(gl.FRAMEBUFFER,F[i]);gl.viewport(0,0,n,n);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(kotak);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);w0=w},
  pasang(v){gl.uniform1i(v.jj,unit+i);gl.uniform4fv(v.wj,w0)}}}
window.HidroAirBergerak={buat,SINAR};
})();
