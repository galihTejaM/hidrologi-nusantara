// Hitung ukuran 1 pekerjaan di HP dan di Firestore (rumus ukuran resmi Firestore + indeks satu-field). Jalankan: node tools/ukur/ukur_penyimpanan.js
// Ukuran simpan Firestore menurut rumus resmi (doc name + field + 32) + entri indeks satu-field (asc+desc, nilai string dipotong 1500 B)
const uid='x'.repeat(28),pid='p'.repeat(20);
const sz=v=>v===null?1:typeof v=='string'?Buffer.byteLength(v)+1:typeof v=='number'||typeof v=='boolean'?8:Array.isArray(v)?v.reduce((a,x)=>a+sz(x),0):Object.entries(v).reduce((a,[k,x])=>a+k.length+1+sz(x),0);
const name=(...seg)=>seg.reduce((a,s)=>a+Buffer.byteLength(s)+1,0)+16;
function idx(nm,v,path=''){let t=0;for(const [k,x] of Object.entries(v)){const p=path+k;if(x&&typeof x=='object'&&!Array.isArray(x))t+=idx(nm,x,p+'.');else{const val=typeof x=='string'?Math.min(Buffer.byteLength(x),1500)+1:Array.isArray(x)?0:8;t+=2*(nm+p.length+1+val+32);if(Array.isArray(x))t+=x.reduce((a,e)=>a+nm+p.length+1+Math.min(sz(e),1500)+32,0)}}return t}
function doc(seg,data){const nm=name(...seg);return {doc:nm+sz(data)+32,idx:idx(nm,data)}}
const CHUNK=700000;
function proyek(fieldsLen,files){ // files: [{k,size}]
 let tot={doc:0,idx:0,n:0};const add=r=>{tot.doc+=r.doc;tot.idx+=r.idx;tot.n++};
 const order=files.map(f=>f.k),fs={},sig={};files.forEach(f=>{fs[f.k]=[f.k+'.csv'];sig[f.k]=f.k+'.csv:'+f.size+':1733600000000'});
 add(doc(['users',uid,'projects',pid],{meta:{lokasi:'Pulau Buru, Maluku',luas:'350'},name:'DAS Way Apu',desc:'',created:'2026-12-08T10:00:00.000Z',updated:'2026-12-08T10:00:00.000Z',tab:3,order,files:fs,fields:'x'.repeat(fieldsLen),fileSig:sig,at:1}));
 for(const f of files){if(f.size>25*1024*1024){continue}const n=Math.max(1,Math.ceil(Math.ceil(f.size/3)*4/CHUNK));let sisa=Math.ceil(f.size/3)*4;
  for(let i=0;i<n;i++){const d=Math.min(CHUNK,sisa);sisa-=d;add(doc(['users',uid,'projects',pid,'chunks',f.k+'_'+i],{k:f.k,i:i,d:'A'.repeat(d),at:1}))}
  add(doc(['users',uid,'projects',pid,'chunks',f.k+'_meta'],{k:f.k,meta:[{name:f.k+'.csv',type:'text/csv',last:1,n}],parts:n}))}
 return tot}
const F=7589; // panjang JSON isian nyata (396 isian) dari HidroProyek.snapshot()
const sk={
 'Kecil (isian saja, P24 manual)':[],
 'Sedang (GPM harian 1 titik 25 th + KML)':[{k:'fg',size:200000},{k:'kml',size:31541}],
 'Way Apu (GPM harian 8 titik 27 th + KML)':[{k:'fg',size:600487},{k:'kml',size:31541}],
 'Besar (GPM 8 titik + KML + DEM 10 MB + tata guna lahan 2 MB + hidrograf)':[{k:'fg',size:600487},{k:'kml',size:31541},{k:'dem',size:10e6},{k:'lcf',size:2e6},{k:'hrf',size:27611}],
};
for(const [n,f] of Object.entries(sk)){const r=proyek(F,f);const raw=f.reduce((a,x)=>a+x.size,0)+F;console.log(n.padEnd(70),'HP',(raw/1024).toFixed(0).padStart(6),'KB | cloud dok',(r.doc/1024).toFixed(0).padStart(6),'KB + indeks',(r.idx/1024).toFixed(1).padStart(5),'KB = ',((r.doc+r.idx)/1024).toFixed(0).padStart(6),'KB,',r.n,'dok (tulis saat unggah)')}
