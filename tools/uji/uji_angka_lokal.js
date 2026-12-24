// Angka di kotak isian menurut bahasa (www/js/angka-lokal.js): baca/tulis, ketikan sungguhan, simpan, hitungan tetap, 4 bahasa.
// Browser sengaja berbahasa Inggris karena di sana kotak angka bawaan membuang koma. CPU=4 atau 6 untuk HP lambat.
const {chromium}=require('playwright');
const URL_UJI=process.env.URL_UJI||'http://127.0.0.1:8790/index.html',CPU=+process.env.CPU||1;
let lulus=0,gagal=0;const cek=(n,ok,x)=>{ok?lulus++:gagal++;console.log(`  ${ok?'✓':'✗'} ${n}`,ok?'':JSON.stringify(x))};
async function buka(br,bahasa,hp){
 const c=await br.newContext({viewport:hp?{width:360,height:640}:{width:1280,height:800},isMobile:!!hp,hasTouch:!!hp,locale:'en-US'});
 await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.HIDRO_FIREBASE=null;'}));
 await c.addInitScript(b=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');sessionStorage.setItem('hidro-contoh','1');window.jeda=t=>new Promise(r=>setTimeout(r,t))},bahasa);
 const p=await c.newPage(),galat=[];p.on('pageerror',e=>galat.push(e.message));await p.goto(URL_UJI);
 await p.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&!document.getElementById('boot'),null,{timeout:90000});await p.waitForTimeout(1000);
 if(CPU>1)await(await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:CPU});return{c,p,galat}}
const tab=(p,i)=>p.evaluate(async i=>{document.querySelector(`#nv button[data-i="${i}"]`).click();await jeda(600)},i);
const tabDari=async(p,s)=>tab(p,await p.$eval(s,e=>e.closest('section[id]').id.replace(/\D/g,'')));
const lihat=(p,s)=>p.$eval(s,e=>({v:e.value,t:e.teksAngka,jenis:e.type,salah:e.classList.contains('angka-salah')}));
async function ketik(p,s,t){await p.$eval(s,e=>{for(let d=e.closest('details');d;d=d.parentElement.closest('details'))d.open=true;e.scrollIntoView({block:'center'})});await p.click(s);await p.keyboard.press('Control+A');await p.keyboard.type(t)}
const selesai=async p=>{await p.evaluate(async()=>{document.activeElement.blur();await jeda(700)})};
(async()=>{const br=await chromium.launch({args:['--lang=en-US']});
 {const {c,p,galat}=await buka(br,'id');console.log('Bahasa Indonesia, laptop');
  const T=[['0,95','0.95'],['0.95','0.95'],['1.250,5','1250.5'],['1.250','1250'],['1250,5','1250.5'],['1.250.000','1250000'],['0.950','0.950'],['0.123','0.123'],['-3,2','-3.2'],['12.5','12.5'],['1.2505','1.2505'],
   ['1,250.5','1250.5'],['1,250,000','1250000'],[' 1 250,5 ','1250.5'],['5,','5'],[',5','.5'],['1e-7','1e-7'],['','' ],['1.25,5',''],['1,2,3',''],['abc',''],['-',''],['1.2.3','']];
  const H=await p.evaluate(T=>T.map(([a])=>HidroAngka.baca(a)),T);cek(`membaca ${T.length} cara menulis`,H.every((h,i)=>h===T[i][1]),T.map((t,i)=>[t,H[i]]).filter(([t,h])=>t[1]!==h));
  cek('batas atas mencegah salah baca: ARF 1.000 = 1, CN 80.125 = 80,125',await p.evaluate(()=>HidroAngka.baca('1.000',{max:1})==='1.000'&&HidroAngka.baca('80.125',{max:100})==='80.125'));
  cek('koordinat: titik selalu desimal',await p.evaluate(()=>HidroAngka.baca('126.925',{koordinat:true})==='126.925'&&HidroAngka.baca('-3,225',{koordinat:true})==='-3.225'));
  const B=await p.evaluate(()=>{const r=[];let x=7;const acak=()=>(x=x*16807%2147483647)/2147483647;for(let i=0;i<20000;i++){const v=String(+((acak()-.3)*10**Math.floor(acak()*9)).toFixed(Math.floor(acak()*7))),o=i%3?{}:{max:[1,100,1000][i%9/3]};for(const k of [true,false]){const h=HidroAngka.baca(HidroAngka.tulis(v,o,k),o);if(h!==v&&r.length<5)r.push([v,o,k,HidroAngka.tulis(v,o,k),h])}}return r});
  // tanpa titik ribuan pun "14.125" ditulis dengan koma, jadi bolak-balik harus tepat
  cek('20.000 angka acak: tulis lalu baca kembali persis sama',!B.length,B);
  const q0=await p.evaluate(()=>JSON.stringify(qAll(LAST).map(q=>[q.T,q.S,q.N])));
  let sisa=[],n=0,rusak=[],lama={};for(const i of [0,4,6,1,2,11,8,9,10,7,3]){await tab(p,i);const r=await p.evaluate(()=>({s:[...document.querySelectorAll('input[type=number]:not([inputmode=numeric])')].map(e=>e.id||e.outerHTML.slice(0,80)),k:[...document.querySelectorAll('input.angka')].map(e=>[e.id,e.value,e.teksAngka,e.getAttribute('value')])}));sisa.push(...r.s);n+=r.k.length;rusak.push(...r.k.filter(([,v,t])=>/\d\.\d/.test(t)&&!/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)&&v!==t||t!==''&&v===''))}
  cek(`semua kotak angka di 11 tab memakai format baru (${n} pemeriksaan)`,!sisa.length&&n>100,sisa.slice(0,5));cek('tidak ada kotak yang memakai titik desimal atau tidak terbaca',!rusak.length,rusak.slice(0,8));
  cek('hitungan tidak berubah',q0===await p.evaluate(()=>JSON.stringify(qAll(LAST).map(q=>[q.T,q.S,q.N]))));
  await tabDari(p,'#dalat');await ketik(p,'#dalat','-3.739');await selesai(p);const la=await p.evaluate(()=>[document.querySelector('#dalat').value,DA.lat]);cek('lintang -3.739 tetap -3,739, bukan -3739',la[0]==='-3.739'&&+la[1]===-3.739,la);
  await tabDari(p,'#iA');const A=await p.evaluate(()=>document.querySelector('#iA').value);
  await ketik(p,'#iA','1.250,5');const saat=await lihat(p,'#iA');await selesai(p);let h=await lihat(p,'#iA');cek('mengetik 1.250,5 terbaca 1250.5 dan tampil 1.250,5',saat.v==='1250.5'&&h.v==='1250.5'&&h.t==='1.250,5'&&!h.salah,[saat,h]);
  await p.click('#iA');h=await lihat(p,'#iA');cek('titik ribuan dilepas saat diisi',h.t==='1250,5',h);await p.keyboard.press('End');await p.keyboard.type('5');await selesai(p);h=await lihat(p,'#iA');cek('menambah satu angka tidak mengubah arti titik',h.v==='1250.55'&&h.t==='1.250,55',h);
  await ketik(p,'#iA','1.25,5');await selesai(p);h=await lihat(p,'#iA');cek('angka salah tulis ditandai dan tidak dibaca',h.salah&&h.v==='',h);
  await ketik(p,'#iA','12ab,5');h=await lihat(p,'#iA');cek('huruf tidak bisa diketik',h.t==='12,5'&&!h.salah,h);
  await p.keyboard.press('ArrowUp');h=await lihat(p,'#iA');cek('panah atas menambah satu',h.v==='13.5',h);
  await ketik(p,'#iA',A.replace('.',','));await selesai(p);await p.waitForTimeout(900);
  cek('angka semula diisikan kembali: hitungan kembali persis sama',q0===await p.evaluate(()=>JSON.stringify(qAll(LAST).map(q=>[q.T,q.S,q.N]))));
  cek('tidak ada galat halaman',!galat.length,galat);await c.close()}
 {const {c,p,galat}=await buka(br,'id',true);console.log('Bahasa Indonesia, HP 360 px');await tab(p,6);
  await p.$eval('[data-sb="0"][data-k="S"]',e=>e.scrollIntoView({block:'center'}));await p.tap('[data-sb="0"][data-k="S"]');await p.keyboard.press('Control+A');await p.keyboard.type('0,0');await p.waitForTimeout(100);await p.keyboard.type('125');
  await p.tap('[data-sb="1"][data-k="S"]');await p.waitForTimeout(CPU>1?4000:1200);const r=await p.evaluate(()=>({s:String(SB.rows[0].S),t:document.querySelector('[data-sb="0"][data-k="S"]').teksAngka,f:document.activeElement.dataset.sb,im:document.activeElement.inputMode,l:document.documentElement.scrollWidth}));
  cek('kemiringan 0,0125 dihitung 0.0125, kursor pindah ke baris berikutnya',r.s==='0.0125'&&r.t==='0,0125'&&r.f==='1',r);cek('papan ketik angka, halaman tidak melebar',r.im==='decimal'&&r.l<=360,r);
  const u=await p.evaluate(()=>{const o=[];document.querySelectorAll('#sbbox input.angka').forEach(e=>{if(e.scrollWidth>e.clientWidth+1)o.push([e.dataset.k,e.teksAngka,e.scrollWidth,e.clientWidth])});return o});cek('angka tabel sub-DAS tampil utuh',!u.length,u.slice(0,4));cek('tidak ada galat halaman',!galat.length,galat);await c.close()}
 for(const b of ['en','zh','ja']){const {c,p}=await buka(br,b);await tabDari(p,'#iA');await ketik(p,'#iA','1,250.5');await selesai(p);const h=await lihat(p,'#iA');await ketik(p,'#iA','1,2,3');await selesai(p);const s=await p.$eval('#iA',e=>e.title);
  cek(`${b}: 1,250.5 terbaca 1250.5, pesan kesalahan diterjemahkan`,h.v==='1250.5'&&h.t==='1,250.5'&&/1,250\.5/.test(s)&&!/Angka/.test(s),[h,s]);await c.close()}
 await br.close();console.log(`${lulus} lulus, ${gagal} gagal`);process.exit(gagal?1:0)})();
