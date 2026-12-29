// Uji pilihan tampilan Original/Timbul (tampilan-gaya.js, css/timbul.css): tombol palet di kiri ikon info, pilihan diingat, bawaan Original,
// angka dan isian tidak berubah, kartu debit puncak mengikuti #hssp dan #iT, tanpa garis tepi, tulisan hijau, menu bawah menempel,
// kontras 12 tab, HP 360 px dan laptop, cerah dan gelap, 4 bahasa, pekerjaan kosong, kontras tinggi.
// Siapkan: npx http-server www -p 8790 -s   lalu: node tools/uji/uji_tampilan_timbul.js   (tangkapan di UJI_TMP/pt/timbul_*.png)
const {chromium}=require('playwright'),fs=require('fs');const PT=require('./folder').TMP+'/pt/';fs.mkdirSync(PT,{recursive:true});
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,1500))}};
const HP={viewport:{width:360,height:780},isMobile:true,hasTouch:true},LP={viewport:{width:1366,height:820}},TAB=[0,4,6,1,2,11,8,9,10,7,3,5];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const br=await chromium.launch(),err=[];
 const buka=async({opsi=HP,bhs='id',tema='cerah',gaya=null,contoh=true,awal=null}={})=>{const c=await br.newContext(opsi);
  await c.route(/^https?:\/\/(?!127)/,r=>r.abort());await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await c.addInitScript(([b,t,g,k,a])=>{localStorage.setItem('hidro-bahasa',b);localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999');localStorage.setItem('hidro-cuaca','off');localStorage.setItem('hidro-tema',t);if(g)localStorage.setItem('hidro-gaya',g);if(k)sessionStorage.setItem('hidro-contoh','1');if(a)new Function(a)()},[bhs,tema,gaya,contoh,awal]);
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto('http://127.0.0.1:8790/index.html');
  await p.waitForFunction(k=>!document.getElementById('boot')&&(k?typeof LAST!=='undefined'&&LAST:document.querySelector('#home [data-ui="gaya"]')),contoh,{timeout:90000});await sleep(1500);return p};
 const tab=(p,t)=>p.evaluate(t=>document.querySelector(`#nv button[data-i="${t}"]`).click(),t).then(()=>sleep(900));
 const foto=p=>p.evaluate(()=>JSON.stringify({s:HidroProyek.snapshot(),q:[LAST.mS,LAST.mN,LAST.mI,LAST.mK,LAST.P24]}));
 const lebih=p=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);

 const beranda=async()=>{const p=await buka({contoh:false});
  const u=await p.evaluate(()=>{const r=q=>document.querySelector('#home '+q).getBoundingClientRect(),g=r('[data-ui="gaya"]'),a=r('[data-ui="about"]'),h=r('h1');return{kelas:document.documentElement.classList.contains('timbul'),sebaris:Math.abs(g.top-a.top)<2,kiri:g.right<=a.left,h1:document.querySelector('#home h1').scrollWidth<=document.querySelector('#home h1').clientWidth,sentuh:Math.min(g.width,g.height)}});
  cek('beranda: bawaan Original, tombol palet tepat di kiri ikon info, judul utuh',!u.kelas&&u.sebaris&&u.kiri&&u.h1&&u.sentuh>=40,u);
  await p.click('[data-ui="gaya"]');const m=await p.evaluate(()=>{const m=document.querySelector('.gymenu'),r=m.getBoundingClientRect();return{t:[...m.querySelectorAll('button')].map(b=>b.textContent+b.getAttribute('aria-pressed')),dalam:r.left>=0&&r.right<=innerWidth}});
  cek('menu: Original (terpilih) dan Timbul, muat di layar',m.t.join()==='Originaltrue,Timbulfalse'&&m.dalam,m);await p.screenshot({path:PT+'timbul_menu.png'});
  await p.keyboard.press('Escape');cek('Escape menutup menu dan fokus kembali ke tombol',await p.evaluate(()=>!document.querySelector('.gymenu')&&document.activeElement.dataset.ui==='gaya'));
  await p.click('[data-ui="gaya"]');await p.click('[data-gaya="timbul"]');cek('Timbul dipakai langsung dan disimpan',await p.evaluate(()=>document.documentElement.classList.contains('timbul')&&localStorage.getItem('hidro-gaya')==='timbul'&&!document.querySelector('.gymenu')));
  cek('beranda HP 360 px tidak meluap',await lebih(p)<=0);await p.screenshot({path:PT+'timbul_beranda.png'});
  await p.reload();await p.waitForFunction(()=>!document.getElementById('boot')&&document.querySelector('#home .hlist'));cek('pilihan diingat sesudah aplikasi dibuka lagi',await p.evaluate(()=>document.documentElement.classList.contains('timbul')));
  await p.click('[data-ui="gaya"]');await p.click('[data-gaya="original"]');cek('kembali ke Original',await p.evaluate(()=>!document.documentElement.classList.contains('timbul')&&localStorage.getItem('hidro-gaya')==='original'));await p.context().close()};

 const angka=async()=>{const p=await buka();await tab(p,2);const a=await foto(p),teks=()=>p.evaluate(()=>document.querySelector('#hgbox').textContent+document.querySelector('#qabox').textContent),t0=await teks();
  const nav=()=>p.evaluate(()=>innerHeight-document.getElementById('bnav').getBoundingClientRect().bottom);cek('Original: menu bawah menempel ke tepi layar',await nav()===0,await nav());
  cek('Original: tanpa kartu debit puncak',await p.evaluate(()=>!document.querySelector('.gyseg')));
  await p.evaluate(()=>HidroGaya.set('timbul'));await sleep(600);cek('Timbul: menu bawah menempel ke tepi layar',await nav()===0,await nav());
  cek('ganti tampilan: semua isian tersimpan dan Qp sama, isi tabel sama',await foto(p)===a&&await teks()===t0);
  const besar=()=>p.evaluate(()=>[document.querySelector('.gyqp b').textContent,document.querySelector('.gyseg [aria-pressed="true"]').textContent,document.querySelector('#hgbox .kmx b').textContent,document.querySelector('.gyket').innerText.replace(/\n/g,'|')]);
  let b=await besar();cek('kartu debit puncak: 518,9 m³/s, SCS, kala ulang, hujan, jam',b[0]==='518,9'&&b[1]==='SCS'&&/T 2 th\|Hujan 96,4 mm\|jam ke-8/.test(b[3]),b);
  await p.screenshot({path:PT+'timbul_tab5.png'});
  await p.click('[data-gyhss="N"]');await sleep(1500);b=await besar();cek('tombol geser Snyder: #hssp dan angka ikut',b[0]==='516,2'&&b[1]==='Snyder'&&b[2].startsWith('516,2')&&await p.evaluate(()=>document.getElementById('hssp').value==='N'),b);
  await p.click('[data-gyhss="S"]');await p.selectOption('#iT','7');await sleep(1800);b=await besar();const q=await p.evaluate(()=>LAST.mS);cek('kala ulang 100 tahun: angka besar = hitungan',b[0]===q.toLocaleString('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1}),[b,q]);
  await p.selectOption('#iT','pmf');await sleep(1800);b=await besar();cek('PMF: angka tetap utuh di 360 px',await lebih(p)<=0&&/^9\.2\d\d,\d$/.test(b[0]),b);await p.screenshot({path:PT+'timbul_pmf.png'});
  await p.evaluate(()=>HidroGaya.set('original'));await sleep(300);cek('kembali Original: kartu debit puncak hilang, pilihan HSS tampil',await p.evaluate(()=>!document.querySelector('.gyseg')&&document.getElementById('hssp').offsetHeight>0));await p.context().close()};

 const dua=async(nm,opsi,tema)=>{const p=await buka({opsi,tema,gaya:'timbul'});
  const r=await p.evaluate(async TAB=>{const jeda=t=>new Promise(r=>setTimeout(r,t)),k1=document.createElement('canvas');k1.width=k1.height=1;const x1=k1.getContext('2d',{willReadFrequently:true}),px=c=>{x1.clearRect(0,0,1,1);x1.fillStyle=c;x1.fillRect(0,0,1,1);const d=x1.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]},L=c=>{const v=c.map(a=>{a/=255;return a<=.03928?a/12.92:((a+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
   const kon=e=>{const st=[];for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(/gradient|url/.test(s.backgroundImage))return 99;const b=px(s.backgroundColor);st.push(b);if(b[3]>.99)break}let bg=[255,255,255];st.reverse().forEach(b=>{bg=bg.map((q,i)=>q*(1-b[3])+b[i]*b[3])});const f=px(getComputedStyle(e).color),a=L(f.slice(0,3).map((v,i)=>v*f[3]+bg[i]*(1-f[3]))),z=L(bg);return(Math.max(a,z)+.05)/(Math.min(a,z)+.05)};
   const K=[],G=[],M=[];let n=0,hijau=0;for(const t of TAB){document.querySelector(`#nv button[data-i="${t}"]`).click();await jeda(500);const s=document.getElementById('p'+t);s.querySelectorAll('.cc.min>h2').forEach(h=>h.parentElement.classList.remove('min'));s.querySelectorAll('details').forEach(d=>d.open=true);await jeda(600);
    const w=document.documentElement.scrollWidth-document.documentElement.clientWidth;if(w>0)M.push([t,w]);
    [...s.querySelectorAll('*'),...document.querySelectorAll('#flow *,#fakhir *,#bnav *,#nv *,#pjbar *')].forEach(e=>{if(!e.offsetHeight||e.closest('svg')||e.closest('[disabled]'))return;
     if(!e.closest('table')&&e.offsetWidth){const c=getComputedStyle(e);if(['Top','Right','Bottom','Left'].filter(z=>parseFloat(c['border'+z+'Width'])&&c['border'+z+'Style']!=='none'&&px(c['border'+z+'Color'])[3]>0).length>2)G.push([t,e.tagName+'.'+e.className+'#'+e.id])}
     if(e.matches('.dpk'))hijau+=getComputedStyle(e).color===getComputedStyle(document.querySelector('.fbtn')||e).color?1:0;
     const tx=[...e.childNodes].filter(q=>q.nodeType===3).map(q=>q.nodeValue).join('').trim();if(!/[\p{L}\p{N}]/u.test(tx))return;n++;const cs=getComputedStyle(e),fs=parseFloat(cs.fontSize),k=kon(e),min=fs>=24||fs>=18.66&&+cs.fontWeight>=700?3:4.5;if(k<min)K.push([t,+k.toFixed(2),tx.slice(0,30),e.className])})}
   return{n,K,G,M,hijau}},TAB);
  cek(`${nm} ${tema}: kontras ${r.n} teks di 12 tab`,r.n>1500&&!r.K.length,r.K);cek(`${nm} ${tema}: semua kotak dan tombol tanpa garis tepi`,!r.G.length,r.G);cek(`${nm} ${tema}: 12 tab tidak meluap ke samping`,!r.M.length,r.M);cek(`${nm} ${tema}: tulisan (dipakai) hijau`,r.hijau>=1,r.hijau);
  await tab(p,2);await p.evaluate(()=>scrollTo(0,0));await sleep(300);await p.screenshot({path:PT+`timbul_${nm}_${tema}.png`});await p.context().close()};

 // efek tekan: ditahan dengan tetikus sungguhan, bayangan harus masuk ke dalam, lalu kembali timbul sesudah dilepas; Original tidak ikut
 const tekan=async()=>{for(const [nm,opsi,tema] of [['HP',HP,'cerah'],['laptop',LP,'gelap']]){const p=await buka({opsi,tema,gaya:'timbul'});await tab(p,2);
   const coba=async(q,simpan)=>{const e=p.locator(q).first();await e.scrollIntoViewIfNeeded();const b=await e.boundingBox(),b0=()=>e.evaluate(x=>getComputedStyle(x).boxShadow);const diam=await b0();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await sleep(60);const t=await e.evaluate(x=>[getComputedStyle(x).boxShadow,getComputedStyle(x).transform]);if(simpan)await p.screenshot({path:PT+simpan});await p.mouse.move(2,300);await p.mouse.up();await sleep(400);return{q,diam:/inset/.test(diam),tekan:/inset/.test(t[0]),kecil:t[1]!=='none',lepas:(await b0())===diam}};
   const r=[await coba('.tbi','timbul_tekan_'+nm+'.png'),await coba('#p5 .btn:visible, .fwr .btn:visible'),await coba('.gyseg button:nth-child(3)')];
   cek(`${nm} ${tema}: tombol tenggelam saat ditekan, kembali saat dilepas`,r.every(x=>!x.diam&&x.tekan&&x.kecil&&x.lepas),r);
   const g=await p.evaluate(async()=>{const s=document.querySelector('.gyseg'),i=s.querySelector('.gypil'),B=[...s.querySelectorAll('button')],x=()=>i.getBoundingClientRect().left,j=t=>new Promise(r=>setTimeout(r,t));
    const tepi=B.map(b=>{const r=document.createRange();r.selectNodeContents(b);const t=r.getBoundingClientRect(),k=b.getBoundingClientRect();return Math.min(t.left-k.left,k.right-t.right)});
    const a=x();B[3].click();const L=[];for(let n=0;n<40;n++){await new Promise(r=>requestAnimationFrame(r));L.push(x())}await j(2500);const b=B[3].getBoundingClientRect(),z=x(),v=document.getElementById('hssp').value;B[1].click();B[0].click();await j(2500);
    const t2=(()=>{const r=document.createRange();r.selectNodeContents(B[3]);return b.right-r.getBoundingClientRect().right})();
    return{tepi:Math.min(...tepi),t2,antara:L.filter(q=>q>a+3&&q<z-3).length,pas:Math.abs(z-b.left)<1&&Math.abs(i.offsetWidth-B[0].offsetWidth)<1,nk:v===B[3].dataset.gyhss,balik:document.getElementById('hssp').value===B[0].dataset.gyhss}});
   cek(`${nm} ${tema}: pil HSS meluncur, berhenti pas, hasil ikut; tulisan ≥ 8 px dari tepi`,g.tepi>=8&&g.antara>=2&&g.pas&&g.nk&&g.balik,g);
   await p.evaluate(()=>HidroGaya.set('original'));await sleep(200);const o=await coba('.tbi');cek(`${nm} ${tema}: Original tanpa efek tekan baru`,!o.tekan&&!o.kecil,o);await p.context().close()}};
 // kop beranda dengan cuaca (dulu melayang di atas foto), lembar dan formulir tanpa garis tepi, panah pilihan tidak mepet tepi
 const susunan=async()=>{for(const g of ['original','timbul'])for(const [nm,opsi] of [['HP',HP],['laptop',LP]]){const p=await buka({opsi,contoh:false,gaya:g,awal:"localStorage.removeItem('hidro-cuaca')"});await p.waitForSelector('.hhead .wxc');
   const u=await p.evaluate(()=>{const r=q=>document.querySelector('.hhead '+q).getBoundingClientRect(),w=r('.wxc'),h=r('h1'),s=r('p'),T=[...document.querySelectorAll('.hhead .hicon,.hhead .hlogo')].map(e=>e.getBoundingClientRect()),tindih=T.some(t=>w.left<t.right&&w.right>t.left&&w.top<t.bottom&&w.bottom>t.top),y=(w.top+w.bottom)/2;return{tindih,sebaris:Math.max(...T.map(t=>t.top))-Math.min(...T.map(t=>t.top))<4,judul:y>h.top-4&&y<s.bottom+4,kanan:w.left>=h.left+60,lebih:document.documentElement.scrollWidth-innerWidth}});
   cek(`${nm} ${g}: cuaca sejajar judul, tidak menindih tombol`,!u.tindih&&u.sebaris&&u.judul&&u.kanan&&u.lebih<=0,u);
   if(g==='timbul'){const garis=()=>p.evaluate(()=>[...document.querySelectorAll('#sheet *,#npf *')].filter(e=>{if(!e.offsetHeight||e.closest('svg,.tpv')||e.matches('.tpv'))return 0;const c=getComputedStyle(e);return['Top','Right','Bottom','Left'].filter(z=>parseFloat(c['border'+z+'Width'])&&c['border'+z+'Style']!=='none').length>2}).map(e=>e.tagName+'.'+e.className)),G={};
    const klik=q=>p.evaluate(q=>document.querySelector(q).click(),q).then(()=>sleep(600));
    await klik('[data-ui="set"]');G.setelan=await garis();await klik('[data-ui="tema"]');G.tema=await garis();const pilih=await p.evaluate(()=>/inset/.test(getComputedStyle(document.querySelector('.tcard.on')).boxShadow));await p.reload();await p.waitForSelector('.fab');await sleep(1500);
    await klik('.fab');G.formulir=await garis();const f=await p.evaluate(()=>[document.querySelector('.npseg input:checked+span'),document.querySelector('.npseg input:not(:checked)+span')].map(e=>/inset/.test(getComputedStyle(e).boxShadow)));
    cek(`${nm}: setelan, tema, formulir tanpa garis tepi; pilihan aktif cekung`,!Object.values(G).flat().length&&pilih&&f[0]&&!f[1],{G,pilih,f})}
   await p.context().close()}
  for(const [nm,opsi] of [['HP',HP],['laptop',LP]]){const p=await buka({opsi,gaya:'timbul'}),S=[];for(const t of [1,2,7,9]){await tab(p,t);S.push(...await p.evaluate(()=>{document.querySelectorAll('main section .cc.min').forEach(c=>c.classList.remove('min'));document.querySelectorAll('main details').forEach(d=>d.open=true);return[...document.querySelectorAll('main select')].filter(e=>e.offsetWidth&&!e.closest('table')).map(e=>{const c=getComputedStyle(e);return[e.id,parseFloat(c.paddingRight),/svg/.test(c.backgroundImage)]})}))}
   cek(`${nm}: panah ${S.length} pilihan berjarak dari tepi`,S.length>=8&&S.every(x=>x[1]>=36&&x[2]),S.filter(x=>x[1]<36||!x[2]));
   const G=await p.evaluate(async()=>{document.querySelector('#nv button[data-i="7"]').click();await new Promise(r=>setTimeout(r,700));const a=['gnjar','gnsel'].map(i=>document.getElementById(i)).filter(Boolean);return a.length===2?a.map(e=>Math.round(e.getBoundingClientRect().top)):[...document.querySelectorAll('#gnbox .g>.fld>select')].map(e=>e.id)});cek(`${nm}: isian sebaris sama tinggi`,typeof G[0]==='number'&&G[0]===G[1],G);await p.context().close()}};
 // kolom pertama tabel yang diam saat digeser harus pekat, juga pada baris yang disentuh (dulu teks bertumpuk di tabel metode tab Bias)
 const kolomDiam=async(gaya,tema)=>{const p=await buka({gaya,tema}),ada=[],n=await p.evaluate(()=>[...document.querySelectorAll('#nv button[data-i]')].map(b=>+b.dataset.i));let jml=0;
  const c=await p.context().newCDPSession(p);await c.send('DOM.enable');await c.send('CSS.enable');
  for(const i of n){await tab(p,i);await p.evaluate(()=>HidroTabelHP.run());const {root}=await c.send('DOM.getDocument',{depth:0}),{nodeIds}=await c.send('DOM.querySelectorAll',{nodeId:root.nodeId,selector:`#p${i} table.tsk tr`});
   for(const nodeId of nodeIds)await c.send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['hover']});
   const r=await p.evaluate(i=>{const t=[...document.querySelectorAll(`#p${i} table.tsk`)],x=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),pekat=w=>{x.clearRect(0,0,1,1);x.fillStyle='#0000';x.fillStyle=w;x.fillRect(0,0,1,1);return x.getImageData(0,0,1,1).data[3]===255};
    return[t.length,t.flatMap(e=>[...e.rows].filter(b=>b.cells[0]&&!pekat(getComputedStyle(b.cells[0]).backgroundColor)).map(b=>i+': '+b.cells[0].textContent.slice(0,30)))]},i);jml+=r[0];ada.push(...r[1])}
  cek(`${gaya} ${tema}: kolom diam ${jml} tabel pekat, juga saat baris disentuh`,jml>10&&!ada.length,[ada.length,...ada.slice(0,6)]);await p.context().close()};
 // layar lebar: tombol Buka semua/Ringkas bawaan sebaris judul langkah di semua tab (dulu memakan baris sendiri), tidak menindih teks
 const barisJudul=async(gaya,bhs,lebar)=>{const p=await buka({opsi:{viewport:{width:lebar,height:760}},gaya,bhs}),X=[];
  for(const i of [0,4,6,1,2,11,8,9,10,7,3]){await tab(p,i);const x=await p.evaluate(()=>{const F=document.getElementById('flow'),q=F.querySelector('.fcc>span').getBoundingClientRect(),h=F.querySelector('.fhd').getBoundingClientRect(),R=document.createRange();let t=0;
    for(const e of F.querySelectorAll('.fhd b,.fkt,#sub,.fwr,.frb')){R.selectNodeContents(e);for(const r of R.getClientRects())if(r.width&&r.right>q.left-4&&r.left<q.right&&r.bottom>q.top+1&&r.top<q.bottom-1)t++}
    return[Math.round(q.top-h.top),q.height>=36,t,document.documentElement.scrollWidth-innerWidth]});if(Math.abs(x[0])>4||!x[1]||x[2]||x[3]>0)X.push([i,...x])}
  const w=await p.evaluate(()=>{const d=document.createElement('div');d.className='ppita';d.textContent='x';document.querySelector('main').prepend(d);const g=parseFloat(getComputedStyle(d).borderTopWidth);d.remove();const b=document.querySelector('#nv button.on');return[g,getComputedStyle(b.querySelector('svg')).color===getComputedStyle(b).color]});
  cek(`${gaya} ${bhs} ${lebar} px: tombol buka/ringkas sebaris judul di 11 tab`,!X.length,X);if(gaya==='timbul')cek(`${lebar} px: pita pemeliharaan tanpa garis tepi, ikon langkah aktif terbaca`,w[0]===0&&w[1],w);await p.context().close()};
 const lain=async()=>{for(const b of ['en','zh','ja']){const p=await buka({bhs:b,gaya:'timbul'});await tab(p,2);const r=await p.evaluate(()=>[document.querySelector('.gyqp').innerText.replace(/\n/g,'|'),document.querySelector('.gyseg').innerText.replace(/\n/g,'|')]);
   cek(`${b}: kartu debit puncak diterjemahkan dan tidak meluap`,!/Debit|Hujan|jam|tahun/.test(r[0])&&/518[.,]9/.test(r[0])&&await lebih(p)<=0,r);await p.context().close();
   const h=await buka({bhs:b,gaya:'timbul',contoh:false});await h.click('[data-ui="gaya"]');const m=await h.evaluate(()=>document.querySelector('.gymenu').innerText);cek(`${b}: menu tampilan diterjemahkan`,!/Timbul|Tampilan/.test(m)&&await lebih(h)<=0,m);await h.context().close()}};
 const kosong=async()=>{const p=await buka({contoh:false,gaya:'timbul'});await Promise.all([p.waitForNavigation({waitUntil:'commit'}),p.evaluate(()=>{HidroProyek.create({name:'DAS Uji',meta:{awal:'kosong'}})})]);
  await p.waitForFunction(()=>window.HidroProyek&&HidroProyek.current()&&!document.getElementById('boot')&&!document.documentElement.classList.contains('restoring'),null,{timeout:60000});await sleep(2500);await tab(p,2);
  const r=await p.evaluate(()=>({kartu:!!document.querySelector('.gyseg'),teks:document.querySelector('#qbar').innerText.match(/518|96,4|NaN|undefined/)}));cek('pekerjaan kosong: tanpa angka debit puncak, tidak meluap',!r.kartu&&!r.teks&&await lebih(p)<=0,r);const k=await p.evaluate(()=>{const g=q=>getComputedStyle(document.querySelector(q));return[g('.kgc').borderTopWidth,g('.kgc [data-kg]').color]});cek('pekerjaan kosong: kartu tanpa garis tepi, tulisan Pakai hijau',k.join()==='0px,rgb(10, 107, 67)',k);
  await p.screenshot({path:PT+'timbul_kosong.png'});await p.context().close()};
 const kontras=async()=>{const p=await buka({gaya:'timbul',awal:"localStorage.setItem('hidro-kontras','1')"});await tab(p,2);cek('kontras tinggi: kartu dan isian kembali bergaris',await p.evaluate(()=>[document.getElementById('hgbox'),document.getElementById('iT')].every(e=>parseFloat(getComputedStyle(e).borderTopWidth)>=1)));await p.context().close()};
 const jam=async()=>{const p=await buka({gaya:'timbul',contoh:true,awal:"window.__sb=[];window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{SystemBars:{setStyle:o=>{__sb.push(o.style);return Promise.resolve()}}}}"}).catch(e=>{err.push('jam: '+e.message);return null});if(!p)return;
  await p.evaluate(()=>{HidroTema.set('gelap');HidroTema.set('cerah');HidroGaya.set('original')});const s=await p.evaluate(()=>__sb);cek('APK: ikon jam gelap di Timbul cerah, terang di gelap, semula di Original',s.slice(-3).join()==='DARK,LIGHT,DEFAULT',s);await p.context().close()};

 await Promise.all([beranda(),angka()]);await Promise.all([dua('HP',HP,'cerah'),dua('HP',HP,'gelap')]);await Promise.all([dua('laptop',LP,'cerah'),dua('laptop',LP,'gelap')]);await susunan();await Promise.all([kolomDiam('original','cerah'),kolomDiam('timbul','gelap')]);await Promise.all([barisJudul('timbul','id',1366),barisJudul('original','en',1366),barisJudul('timbul','ja',800)]);await Promise.all([lain(),kosong(),kontras(),jam(),tekan()]);
 cek('tidak ada galat JavaScript',!err.length,err);
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
