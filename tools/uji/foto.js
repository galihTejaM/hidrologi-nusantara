// Tangkapan layar halaman yang menggambar peta WebGL terus-menerus. Di mesin tanpa kartu grafis, peramban bisa tidak sempat melayani tangkapan layar
// dalam 30 detik selama halaman-halamannya masih menggambar. Karena itu bingkai baru di semua halaman ditahan selama satu gambar diambil, bergantian,
// lalu dilanjutkan dari antreannya. Hitungan, isi halaman, dan syarat ujinya tidak disentuh.
// pasang(konteks) dipanggil sebelum halaman dibuka; foto(halaman, ambil) menjalankan ambil() saat bingkai tertahan dan mengembalikan hasilnya.
const pasang=c=>c.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window),caf=window.cancelAnimationFrame.bind(window),q=new Map();let tahan=false,no=-1;
 window.requestAnimationFrame=f=>{if(!tahan)return raf(f);q.set(no,f);return no--};window.cancelAnimationFrame=i=>{if(i<0)q.delete(i);else caf(i)};
 window.ujiTahan=v=>{tahan=v;if(!v){const a=[...q.values()];q.clear();a.forEach(f=>raf(f))}}});
let giliran=Promise.resolve();
const semua=(pg,v)=>Promise.all(pg.context().browser().contexts().flatMap(c=>c.pages()).map(p=>p.evaluate(v=>window.ujiTahan&&window.ujiTahan(v),v).catch(()=>{})));
const foto=(pg,ambil)=>{const g=giliran.then(async()=>{await semua(pg,true);try{return await ambil()}finally{await semua(pg,false)}});giliran=g.catch(()=>{});return g};
module.exports={pasang,foto};
