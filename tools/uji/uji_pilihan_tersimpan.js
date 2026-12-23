// Uji: pilihan yang sudah tersimpan di pekerjaan tidak berubah setelah aplikasi dibuka ulang atau diperbarui.
// Mensimulasikan isi pekerjaan dari versi lama (nilai berbeda dari hitungan bawaan baru, kartu pindah tab, opsi yang
// belum ada), lalu memastikan semua pilihan kembali persis dan tidak tertimpa nilai bawaan saat simpan berikutnya.
// Siapkan: python3 -m http.server 8790 -d www
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ok=0,gagal=0;const cek=(n,v,info)=>{if(v){ok++;console.log('  ✓',n)}else{gagal++;console.log('  ✗',n,info===undefined?'':JSON.stringify(info).slice(0,600))}};
(async()=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:390,height:844}});
 await c.route('**/js/firebase-config.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
 await c.addInitScript(()=>{localStorage.setItem('hidro-bahasa','id');localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')});
 const pg=await c.newPage();const err=[];pg.on('pageerror',e=>err.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))err.push(m.text())});
 const siap=async()=>{await pg.waitForFunction(()=>typeof LAST!=='undefined'&&LAST&&!document.documentElement.classList.contains('restoring'),null,{timeout:180000});await sleep(4000)};
 const simpanan=()=>pg.evaluate(async()=>(await HidroProyek.get(HidroProyek.current().id)).fields);
 const tulis=f=>pg.evaluate(async f=>{const p=await HidroProyek.get(HidroProyek.current().id);p.fields=f;await HidroProyek.put(p)},f);
 const muatUlang=async()=>{await pg.reload();await sleep(1500);await siap()};
 await pg.goto('http://127.0.0.1:8790/index.html');await sleep(3000);
 await pg.evaluate(()=>HidroProyek.create({name:'Uji pilihan tersimpan',meta:{data:'contoh'}}));await sleep(1500);await siap();

 console.log('1. Semua daftar pilihan diganti ke opsi non-bawaan, lalu dibuka ulang');
 const diubah=await pg.evaluate(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms)),done={};
  for(let pass=0;pass<3;pass++){document.querySelectorAll('#nv button').forEach(b=>b.click());
   for(const s of document.querySelectorAll('main select')){if(!s.id||done[s.id]||s.disabled||s.options.length<2)continue;
    const o=[...s.options].filter(o=>!o.disabled&&o.value!==s.value);if(!o.length)continue;const v=o[Math.min(1,o.length-1)].value;done[s.id]=v;
    s.value=v;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));await sl(150)}}
  return Object.keys(done)});
 await sleep(2500);await pg.evaluate(()=>HidroProyek.save());await sleep(800);
 const f1=await simpanan();await muatUlang();
 const t1=await pg.evaluate(ids=>Object.fromEntries(ids.map(i=>[i,(document.getElementById(i)||{}).value])),diubah);
 const beda1=diubah.filter(i=>t1[i]!==undefined&&String(f1['#'+i])!==t1[i]).map(i=>[i,f1['#'+i],t1[i]]);
 cek(`${diubah.length} daftar pilihan diubah, semuanya kembali sama`,diubah.length>=50&&beda1.length===0,beda1);

 console.log('2. Isi pekerjaan versi lama: tabel sub-DAS berbeda dari hitungan bawaan versi baru');
 let f=await simpanan();const kSub=Object.keys(f).filter(k=>/^p\d+\|k=(L|Lc|S)&sb=\d+$/.test(k));
 kSub.forEach((k,i)=>{const b=+f[k];f[k]=String(+(b*(1.07+(i%5)*0.03)).toPrecision(4))});await tulis(f);const mauSub=Object.fromEntries(kSub.map(k=>[k,f[k]]));
 await muatUlang();let s=await pg.evaluate(()=>HidroProyek.snapshot());
 const bedaSub=kSub.filter(k=>String(s[k])!==mauSub[k]);
 cek(`${kSub.length} isian L/Lc/S sub-DAS tersimpan dipulihkan semua (tabel digambar ulang tiap isian)`,kSub.length>=30&&bedaSub.length===0,bedaSub.slice(0,6).map(k=>[k,mauSub[k],s[k]]));

 console.log('3. Kartu dipindah ke tab lain pada versi baru (kunci isian berganti bagian)');
 f=await simpanan();const pind={};Object.keys(f).filter(k=>/^p11\|k=(on|L)&sb=\d+$/.test(k)).forEach((k,i)=>{const v=/k=on/.test(k)?i%2===0:String(+(+f[k]+1.11).toFixed(2));pind[k]=v;delete f[k];f[k.replace(/^p11\|/,'p2|')]=v});
 await tulis(f);await muatUlang();s=await pg.evaluate(()=>HidroProyek.snapshot());
 const bedaP=Object.keys(pind).filter(k=>String(s[k])!==String(pind[k]));
 cek(`${Object.keys(pind).length} isian dari kunci bagian lama (p2) diterapkan ke kartu di p11`,Object.keys(pind).length>=20&&bedaP.length===0,bedaP.slice(0,6).map(k=>[k,pind[k],s[k]]));

 console.log('4. Nilai tersimpan yang belum bisa diterapkan tidak tertimpa nilai bawaan');
 f=await simpanan();const asliM=f['#iM'];f['#iM']='metode-belum-ada';await tulis(f);await muatUlang();
 await pg.evaluate(()=>{const e=document.getElementById('iCN');e.value=String(+e.value+1);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});
 await sleep(1500);await pg.evaluate(()=>HidroProyek.save());f=await simpanan();
 cek('simpan berikutnya tetap menyimpan pilihan lama (#iM)',f['#iM']==='metode-belum-ada',f['#iM']);
 // pengguna sendiri memilih metode lewat daftar "Metode dipakai" (Pemilihan metode, mengisi #iM lewat kode) → pilihan baru disimpan
 await pg.evaluate(()=>{const s=document.getElementById('mrM');document.querySelector('#nv button[data-i="1"]').click();const h=s.closest('.cc.min');if(h)h.querySelector('h2').click();for(let d=s.closest('details');d;d=d.parentElement.closest('details'))d.open=true;s.scrollIntoView({block:'center'})});await sleep(500);
 await pg.focus('#mrM');await pg.keyboard.press('Home');await pg.keyboard.press('ArrowDown');await sleep(1500);await pg.evaluate(()=>HidroProyek.save());
 const pilihUser=await pg.$eval('#iM',e=>e.value);f=await simpanan();
 cek('setelah pengguna memilih sendiri, pilihan baru yang disimpan',f['#iM']===pilihUser&&pilihUser!=='metode-belum-ada',[f['#iM'],pilihUser]);

 console.log('5. Pilihan lewat tombol "Pakai …" langsung tersimpan');
 const lain=await pg.evaluate(a=>{const s=document.getElementById('iM');return [...s.options].map(o=>o.value).find(v=>v!==s.value&&v!==a)},asliM);
 await pg.evaluate(v=>{const b=document.createElement('button');b.type='button';b.id='ujiPakai';b.dataset.mruse=v;b.textContent='Pakai';b.style.cssText='position:fixed;top:120px;left:10px;z-index:2147483647';document.querySelector('main').prepend(b)},lain);
 await pg.click('#ujiPakai');await sleep(1600);f=await simpanan();
 cek('tombol Pakai metode distribusi tersimpan tanpa isian lain',f['#iM']===lain,[f['#iM'],lain]);

 console.log('6. Pengguna lama: data tersimpan di HP utuh setelah dibuka ulang dua kali');
 const fA=await simpanan();await muatUlang();await pg.evaluate(()=>HidroProyek.save());const fB=await simpanan();
 const bedaU=Object.keys(fA).filter(k=>String(fA[k])!==String(fB[k]));
 cek('tidak ada isian tersimpan yang berubah',bedaU.length===0,bedaU.slice(0,8).map(k=>[k,fA[k],fB[k]]));

 cek('tanpa galat halaman',err.length===0,err.slice(0,5));
 console.log(`\n${ok} lulus, ${gagal} gagal`);await br.close();process.exit(gagal?1:0)})();
