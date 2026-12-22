// Memeriksa bentuk rahasia FIREBASE_SERVICE_ACCOUNT (env SA) tanpa menampilkan isinya. Dipakai apk.yml sebelum menerbitkan.
// Kosong = dilewati (penerbitan website juga dilewati); bentuk salah = gagal dengan petunjuk perbaikan.
const crypto=require('crypto');
const s=(process.env.SA||'').trim();
const gagal=m=>{console.log('::error::FIREBASE_SERVICE_ACCOUNT: '+m+' Salin ulang seluruh isi berkas .json, dari { sampai }.');process.exit(1)};
if(!s){console.log('FIREBASE_SERVICE_ACCOUNT belum diisi, dilewati.');process.exit(0)}
if(s[0]!=='{')gagal('tanda { di awal tidak ada.');
if(s[s.length-1]!=='}')gagal('tanda } di akhir tidak ada (teks terpotong).');
let j;try{j=JSON.parse(s)}catch(_){gagal('bukan JSON yang sah.')}
const kurang=['type','project_id','private_key','client_email','token_uri'].filter(k=>!j[k]);
if(kurang.length)gagal('bagian yang hilang: '+kurang.join(', ')+'.');
if(j.type!=='service_account')gagal('bukan kunci akun layanan.');
if(j.project_id!=='aplikasi-hidrologi')gagal('kunci milik proyek Firebase lain.');
try{crypto.createPrivateKey(j.private_key)}catch(_){gagal('private_key rusak.')}
console.log('Kunci layanan website: bentuknya benar.');
