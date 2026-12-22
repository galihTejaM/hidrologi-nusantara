// Prapemuat untuk alat uji lama (puppeteer, dibuat sebelum slide Pengenalan/Pembaruan fitur ada):
// sebelum halaman pertama dibuka, tandai pengenalan sudah dilihat agar slide tidak menutupi tombol.
// Pakai: node -r ./tools/uji/lewati_pengenalan.js tools/uji/uji_xxx.js
const tandai=()=>{try{localStorage.setItem('hidro-kenal','1');localStorage.setItem('hidro-kenal-baru','9999')}catch(_){}};
try{const pp=require('puppeteer-core'),P=pp.Page.prototype,asli=P.goto;
 P.goto=async function(...a){if(!this.__kenal){this.__kenal=1;await this.evaluateOnNewDocument(tandai)}return asli.apply(this,a)}}catch(e){console.error('lewati_pengenalan:',e.message)}
