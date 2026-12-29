// ===== Kartu Keruntuhan bendungan (tab 8) =====
// Tampilan untuk mesin keruntuhan.js: isian bendungan, titik hilir, hasil, grafik, tabel, dan penilaian.
// Berdiri sendiri: tidak membaca atau mengubah hidrograf banjir rencana tab 5.
// Kartu tanpa isian lengkap diberi kelas norc sehingga tidak masuk laporan Word/PDF.
(function(){
'use strict';
const $=id=>document.getElementById(id),g=(v,d=1)=>isFinite(v)?f(v,d):'-',KOSONG='[data perlu dilengkapi]',MAKS=8;
const num=v=>{const s=String(v??'').trim().replace(',','.');return s===''?NaN:+s},isi=id=>num(($(id)||{}).value);
const NQ={f:'Froehlich (1995)',m:'MacDonald & Langridge-Monopolis (1984)',v:'Von Thun & Gillette (1990)',b:'Lebar dan waktu bukaan isian'};
const KOL=[['nm','Nama titik','mis. Desa A','text'],['x','Jarak dari bendungan (km)','mis. 5'],['S0','Kemiringan dasar sungai (m/m)','mis. 0.002'],['B','Lebar dasar sungai (m)','mis. 40'],['z','Kemiringan tebing z (H:V)','1'],['n','Kekasaran Manning n','0.035'],['el','Elevasi dasar sungai (m), opsional','mis. 120']];
let TK=[];// titik hilir: teks isian apa adanya, disimpan di #krbdata (JSON)
const bersih=o=>{const r={};KOL.forEach(([k])=>r[k]=String((o&&o[k])??'').slice(0,40));return r};
const inp=(id,lab,ph,sm)=>`<div class="fld"><label for="${id}">${lab}</label><input id="${id}" type="number" step="any" min="0" inputmode="decimal" placeholder="${ph}">${sm?`<small>${sm}</small>`:''}</div>`;
const sel=(id,lab,O)=>`<div class="fld"><label for="${id}">${lab}</label><select id="${id}">${O.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></div>`;
// ukuran bendungan diisi di kartu Geometri bangunan (geometri-kartu.js); di sini tersisa isian tersembunyi ber-id lama
const ikut=(id,lab,ket)=>HidroIkut.fld(id,lab,'belum diisi','',[9,'Geometri bangunan','8.1'],ket),HGk=()=>window.HidroGeometri||{};
function kerangka(){return `<h2>Keruntuhan bendungan</h2><div class="sub kk">Perkirakan debit di hilir bila bendungan runtuh.</div>
 <div class="g">${ikut('krbhw','Tinggi air di atas dasar bukaan hw (m)')}${ikut('krbv','Volume tampungan saat runtuh Vw (juta m³)')}${ikut('krbas','Luas muka air waduk (km²)','Kosong = 2·Vw/hw')}</div>
 <div class="wdkt norc" id="krbwd"></div>
 <details class="lip" id="krbopsi"><summary>Debit awal dan rumus yang digunakan</summary><div class="g">
 ${inp('krbq0','Debit sungai awal (m³/s)','0')}
 ${sel('krbq','Debit puncak yang digunakan',Object.entries(NQ).map(([k,v])=>[k,k==='f'?v+', bawaan':v]))}</div></details>
 <input type="hidden" id="krbdata" value="[]">
 <div class="norc" id="krbtitik"></div><div id="krbres"></div>`}
function titikHtml(){return `<h3 class="krbh">Titik tinjau di hilir</h3>${TK.map((p,i)=>`<fieldset class="krbp" name="krb${i}"><legend>${`Titik ${i+1}`}</legend><div class="g">${KOL.map(([k,l,ph,t])=>`<div class="fld"><label>${l}</label><input name="krb_${i}_${k}" aria-label="${l}" type="${t||'number'}" ${t?'maxlength="40"':'step="any" inputmode="decimal"'} placeholder="${ph}" value="${esc(p[k])}"></div>`).join('')}</div><button type="button" class="btn sg" name="krbdel" value="${i}">Hapus titik</button></fieldset>`).join('')}
 ${TK.length<MAKS?'<button type="button" class="btn" id="krbadd">+ Tambah titik hilir</button>':''}`}
function gambarTitik(){const e=$('krbtitik');if(e)e.innerHTML=titikHtml()}
// bendungan beton: lebar dan waktu runtuh wajib isian, karena rumus Froehlich hanya untuk urugan
function parameter(){const G=HGk(),j=G.jenis?G.jenis():'',beton=!!j&&!G.urugan(j),tidak=!!j&&G.tanpaRuntuh(),p=isian();p.beton=beton;p.tidak=tidak;if(beton){p.pilih='b';if(!(p.B>0&&p.t>0)){p.kurangB=true;p.V=NaN}}if(tidak)p.V=NaN;return p}
function isian(){return{hw:isi('krbhw'),hb:isi('krbhb'),V:isi('krbv')*1e6,limpas:$('krbmode').value!=='piping',inti:$('krbmat').value==='inti',B:isi('krbb'),t:isi('krbt'),As:isi('krbas')*1e6,pilih:$('krbq').value,Q0:Math.max(0,isi('krbq0')||0)}}
// titik lengkap bila jarak, kemiringan, dan lebar terisi; z kosong = 1 dan n kosong = 0,035 (sama dengan bawaan Muskingum-Cunge tab 6)
function titikSah(){const ok=[],kurang=[];TK.forEach((t,i)=>{const o={nm:t.nm.trim()||'Titik '+(i+1),x:num(t.x),S0:num(t.S0),B:num(t.B),z:t.z.trim()===''?1:num(t.z),n:t.n.trim()===''?0.035:num(t.n),el:num(t.el)};
 (o.x>0&&o.S0>0&&o.B>0&&o.z>=0&&o.n>0?ok:kurang).push(o)});return{ok:ok.sort((a,b)=>a.x-b.x),kurang}}
HidroRuntuh.isian=parameter;// dipakai kartu 2D genangan banjir (tab 10)
function hitung(){const p=parameter(),R=HidroRuntuh.bobol(p);if(!R)return null;R.beton=p.beton;const T=titikSah();return{p,R,T,H:HidroRuntuh.telusur(R,T.ok,p.Q0,{mcKX,muskingum})}}
const jam=v=>g(v,v<10?2:1),tr=(c,b)=>`<tr${b?' class="krbd"':''}>${c.map((x,i)=>`<td${i?'':' style="text-align:left"'}>${x}</td>`).join('')}</tr>`,th=c=>`<tr>${c.map((x,i)=>`<th${i?'':' style="text-align:left"'}>${x}</th>`).join('')}</tr>`;
function grafik(D){const{R,H}=D,akhir=Math.max(R.tb,...H.titik.map(t=>{let i=t.q.length-1;const a=D.p.Q0+0.01*(t.qp-D.p.Q0);while(i>0&&t.q[i]<a)i--;return i*H.dt})),n=Math.min(H.n,Math.ceil(akhir/H.dt)+1),
  // ±240 titik gambar; titik puncak tiap kurva selalu ikut agar puncak di grafik sama dengan tabel
  st=Math.max(1,Math.floor(n/240)),ix=new Set([Math.round(R.tp/H.dt),...H.titik.map(t=>Math.round(t.tp/H.dt))]);for(let i=0;i<n;i+=st)ix.add(i);const I=[...ix].filter(i=>i<H.n).sort((a,b)=>a-b),C=['c2','c3','c4','tx'],pil=H.titik.length>4?[0,Math.floor((H.titik.length-1)/3),Math.floor(2*(H.titik.length-1)/3),H.titik.length-1].map(i=>H.titik[i]):H.titik;
 return chart({t:'Hidrograf keruntuhan bendungan',k:'krb',mode:'lin',xl:'Waktu sejak bukaan mulai (jam)',yl:'Debit Q (m³/s)',x:I.map(i=>i*H.dt),xp:'Jam ke-',xf:v=>f(v,2),u:' m³/s',s:[{type:'line',c:'c1',n:'Di bendungan',y:I.map(i=>H.hulu[i]),area:1,pk:1},...pil.map((t,j)=>({type:'line',c:C[j],n:t.p.nm+' ('+f(t.p.x,1)+' km)',tn:t.p.nm,y:I.map(i=>t.q[i])}))]})}
function hasil(D){if(!D){const p=parameter();if(p.tidak)return '<div class="nt mt">Keruntuhan tidak dihitung karena di kartu Geometri bangunan dipilih tidak runtuh.</div>';if(p.kurangB)return `<div class="nt mt"><span>Isi lebar rekahan dan waktu runtuh di kartu Geometri bangunan; rumus bawaan hanya untuk bendungan urugan.</span> <b>${KOSONG}</b> ${HidroLokasi.isi('bangunan')}</div>`;return `<div class="nt mt"><span>Isi tinggi air dan volume tampungan untuk menghitung debit bobol.</span> <b>${KOSONG}</b> ${HidroLokasi.isi('bangunan')}</div>`}
 const{R,H,T,p}=D,[lo,hi]=R.r95,cek=k=>R.Q[k]>=lo&&R.Q[k]<=hi,luar=['m','v'].filter(k=>!cek(k)),st=k=>cek(k)?'<span class="pbs l">Sejalan</span>':'<span class="pbs c">Perlu dicek</span>',
  akhir=H&&H.titik.length?H.titik[H.titik.length-1]:null,evol=H?Math.max(...[H.volHulu,...H.titik.map(t=>t.vol)].map(v=>Math.abs(v/R.V-1)*100)):NaN,adaB=p.B>0||p.t>0,landai=H?H.titik.filter(t=>(t.qh-t.qp)/t.qh>0.05):[];
 return `<h3 class="krbh">Hasil</h3><div class="k"><div class="kmx"><b>${g(R.Qp+p.Q0,0)} m³/s</b><span>Qp bobol</span></div><div><b>${jam(R.tp)} jam</b><span>waktu puncak</span></div><div><b>${jam(R.tb)} jam</b><span>lama pengosongan</span></div>${p.beton?'':`<div><b>${g(lo,0)}–${g(hi,0)} m³/s</b><span>rentang 95% Froehlich</span></div>`}</div>
 ${p.beton?'<div class="nt mt">Bendungan beton: debit dihitung dari lebar dan waktu runtuh isian, tanpa pembanding Froehlich.</div>':`<div class="${luar.length?'w':'ok'} mt">${luar.length?'<b>Perlu dicek.</b> <span>Ada rumus pemeriksa di luar rentang 95% Froehlich. Gunakan rentang debit, bukan satu angka, dan periksa data bendungan.</span>':'<b>Sejalan.</b> <span>Kedua rumus pemeriksa berada di dalam rentang 95% Froehlich.</span>'}</div>`}
 ${R.Qp>R.maks?'<div class="w mt">Qp melebihi batas atas aliran melalui bukaan yang terbentuk seketika. Periksa lebar bukaan dan tinggi air.</div>':''}
 ${R.potong?`<div class="nt mt"><span>Waktu bukaan ${jam(R.t0)} jam terlalu panjang untuk volume dan Qp ini.</span> <span>Waktu puncak dibatasi ${jam(R.tp)} jam agar volume tetap terjaga.</span></div>`:''}
 ${p.beton?'':lip('krbrm','Perbandingan rumus',`<div class="sc"><table>${th(['Rumus','Qp (m³/s)','Hasil','Lebar B (m)','Waktu tf (jam)'])}
 ${tr([NQ.f,g(R.Q.f,0),R.k==='f'?'<b>Dipakai</b>':'Acuan',g(R.F.B),jam(R.F.t)],R.k==='f')}${tr([NQ.m,g(R.Q.m,0),(R.k==='m'?'<b>Digunakan</b> ':'')+st('m'),'-',jam(R.M.t)],R.k==='m')}${tr([NQ.v,g(R.Q.v,0),(R.k==='v'?'<b>Digunakan</b> ':'')+st('v'),g(R.G.B),jam(R.G.t)],R.k==='v')}${adaB||R.k==='b'?tr([NQ.b,g(R.Q.b,0),(R.k==='b'?'<b>Digunakan</b> ':'')+st('b'),g(R.B),jam(R.t)],R.k==='b'):''}</table></div>`)}
 ${H?grafik(D):''}
 <h3 class="krbh">Debit dan muka air di hilir</h3>${akhir?`<div class="sc"><table>${th(['Titik','Qp (m³/s)','Tiba (jam)','Kedalaman (m)','Puncak (jam)','Elevasi muka air (m)','Kecepatan (m/s)','Jarak (km)','Reduksi Qp (%)'])}
 ${H.titik.map(t=>tr([`<span class="notr">${esc(t.p.nm)}</span>`,g(t.qp,0),jam(t.ta),g(t.h,2),jam(t.tp),isFinite(t.p.el)?g(t.p.el+t.h,2):'-',g(t.v,1),g(t.p.x,2),g(t.red*100,1)])).join('')}</table></div>
 ${landai.length?`<div class="w mt"><b>Sungai landai.</b> <span>Qp Muskingum-Cunge di hilir dapat terlalu kecil. Qp pembanding gelombang difusi:</span> <span class="notr">${landai.map(t=>`${esc(t.p.nm)} ${g(t.qh,0)} m³/s`).join('; ')}</span></div>`:''}
 <div class="sm">Tiba = saat kenaikan debit mencapai 5% dari kenaikan puncaknya.</div>`:`<div class="nt"><span>Tambahkan titik hilir untuk melihat waktu tiba dan tinggi muka air.</span> <b>${KOSONG}</b> <span>Isi pada kartu ini.</span></div>`}
 ${T.kurang.length?`<div class="w mt"><span>Titik belum dihitung karena jarak, kemiringan, atau lebar belum terisi:</span> <span class="notr">${T.kurang.map(t=>esc(t.nm)).join(', ')}</span> <b>${KOSONG}</b> <span>Isi pada kartu ini.</span></div>`:''}
 ${rinci(`<b>Rumus:</b> hidrograf segitiga dengan waktu dasar 2·Vw/Qp; Qp dari lebar dan waktu bukaan menggunakan Wetmore &amp; Fread (1984); penelusuran Muskingum-Cunge dan kedalaman Manning pada penampang trapesium${R.AsKira?`; <span>luas muka air diperkirakan 2·Vw/hw = ${g(R.As/1e6,2)} km²</span>`:''}.`,'<b>Rujukan:</b> <span class="notr">Froehlich (1995a, 1995b); MacDonald &amp; Langridge-Monopolis (1984); Von Thun &amp; Gillette (1990); Wahl (1998, 2004); Cunge (1969); Hayami (1951); Ponce (1989); HEC TD-39 (2014).</span>',`<b>Catatan:</b> hanya penapisan awal; bantaran, jembatan, dan aliran balik tidak dihitung, sehingga peta genangan perlu model 2D dan data survei.${H?` <span>Selisih volume penelusuran terbesar ${g(evol,2)}%.</span>`:''}`)}`}
function segarkan(){const b=$('krbox'),e=$('krbres');if(!b||!e)return;let D=null;try{D=hitung();const h=hasil(D);if(e.__h!==h){e.__h=h;isiUlang(e,h)}}catch(err){console.error(err);e.__h='';e.innerHTML='<div class="er mt">Perhitungan gagal. Periksa isian.</div>'}
 b.classList.toggle('norc',!D);try{ccApply(9)}catch(_){}}
let TM=0;const nanti=()=>{clearTimeout(TM);TM=setTimeout(segarkan,180)};
function simpan(){const h=$('krbdata');if(h){h.value=JSON.stringify(TK);h.dispatchEvent(new Event('input',{bubbles:true}))}}
function baca(t){let a=[];try{a=JSON.parse(t.value||'[]')}catch(_){}TK=(Array.isArray(a)?a:[]).slice(0,MAKS).map(bersih);gambarTitik();nanti()}
function ubah(e){const t=e.target;if(!t||!t.closest||!t.closest('#krbox,#gbbox'))return;
 if(t.id==='krbdata'){if(e.type==='change')baca(t);return}
 const m=/^krb_(\d+)_(\w+)$/.exec(t.name||'');if(m&&TK[+m[1]]){TK[+m[1]][m[2]]=t.value;if(e.type==='input'){simpan()}}nanti()}
document.addEventListener('input',ubah);document.addEventListener('change',ubah);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#krbox button');if(!b)return;
 if(b.id==='krbadd'){const a=TK[TK.length-1]||{};TK.push(bersih({S0:a.S0,B:a.B,z:a.z,n:a.n}));simpan();gambarTitik();nanti();const i=document.querySelector(`#krbox [name="krb_${TK.length-1}_nm"]`);if(i)i.focus()}
 else if(b.name==='krbdel'){TK.splice(+b.value,1);simpan();gambarTitik();nanti()}});
(function pasang(){const p2=$('p2');if(!p2||$('krbox'))return;const c=document.createElement('div');c.className='card norc';c.id='krbox';c.innerHTML=kerangka();($('p9')||p2).appendChild(c);gambarTitik();segarkan()})();
})();
