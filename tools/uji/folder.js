// Folder kerja alat uji (tangkapan layar, unduhan, JSON hasil). Bawaan: folder sementara sistem (/tmp di Linux).
// Ganti dengan variabel lingkungan UJI_TMP, mis.  UJI_TMP=$HOME/hasil-uji npm test
const fs=require('fs'),os=require('os'),path=require('path');
const TMP=process.env.UJI_TMP?path.resolve(process.env.UJI_TMP):os.tmpdir();
fs.mkdirSync(path.join(TMP,'pt'),{recursive:true});
module.exports={TMP};
