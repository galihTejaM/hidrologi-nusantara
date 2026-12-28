// Memastikan anti-mod (PemeriksaKunci.java) benar-benar menyala di APK: sidik kunci resmi harus tertanam di kode Android.
//   node tools/bangun/periksa_anti_mod.js <berkas.apk>     kode keluar 1 bila tidak ada
const fs=require('fs'),zlib=require('zlib');
const SHA256_KUNCI='a8240f244d425dac8dbc531ea6aafc64f6ae586202c97b66b576603e7a53f7f6'; // sidik publik sertifikat resmi (SHA-1-nya 2458b74f…)

// Isi classes*.dex dari APK (berkas ZIP), dibaca lewat daftar isi di akhir berkas.
function dex(apk){
 const b=fs.readFileSync(apk),akhir=b.lastIndexOf(Buffer.from('504b0506','hex')),hasil=[];
 if(akhir<0)throw Error('bukan berkas APK');
 for(let i=0,p=b.readUInt32LE(akhir+16);i<b.readUInt16LE(akhir+10);i++){
  const cara=b.readUInt16LE(p+10),besar=b.readUInt32LE(p+20),n=b.readUInt16LE(p+28),lok=b.readUInt32LE(p+42),nama=b.toString('utf8',p+46,p+46+n);
  if(/^classes\d*\.dex$/.test(nama)){const d=lok+30+b.readUInt16LE(lok+26)+b.readUInt16LE(lok+28),isi=b.subarray(d,d+besar);hasil.push(cara?zlib.inflateRawSync(isi):isi)}
  p+=46+n+b.readUInt16LE(p+30)+b.readUInt16LE(p+32)}
 return hasil}
const menyala=(apk,sidik=SHA256_KUNCI)=>dex(apk).some(d=>d.includes(sidik));

module.exports={menyala,SHA256_KUNCI};
if(require.main===module){
 if(menyala(process.argv[2]))console.log('✓ Anti-mod menyala: sidik kunci resmi ada di APK.');
 else{console.error('::error::Anti-mod mati: sidik kunci resmi tidak ada di APK.');process.exit(1)}}
