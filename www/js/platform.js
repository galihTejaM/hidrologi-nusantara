// ===== Penyimpan unduhan lintas platform =====
// Kode aplikasi memanggil claude.use('downloads').save({filename,data}). Di luar lingkungan Claude,
// objek itu tidak ada, sehingga unduhan gagal di browser biasa dan di APK. Lapisan ini menyediakannya:
// - APK (Capacitor): file ditulis ke cache aplikasi lalu dibuka lewat lembar Bagikan Android
//   (simpan ke Files/Drive, kirim WhatsApp/email).
// - Browser: unduhan biasa lewat tautan.
(function(){
'use strict';
const cap=window.Capacitor,native=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform());
const plug=n=>cap&&((cap.Plugins&&cap.Plugins[n])||(cap.registerPlugin&&cap.registerPlugin(n)));
const MIME={xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',csv:'text/csv',json:'application/json',zip:'application/zip',kml:'application/vnd.google-earth.kml+xml',txt:'text/plain'};
function toBlob(data,name){if(data instanceof Blob)return data;const ext=String(name).split('.').pop().toLowerCase(),type=MIME[ext]||'application/octet-stream';
 if(data instanceof ArrayBuffer||ArrayBuffer.isView(data))return new Blob([data],{type});return new Blob([String(data)],{type})}
const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>no(r.error);r.readAsDataURL(blob)});
async function saveNative(name,blob){const fs=plug('Filesystem'),sh=plug('Share');if(!fs||!sh)throw new Error('plugin penyimpan file tidak tersedia');
 const safe=String(name).replace(/[\\/:*?"<>|]+/g,'_');
 // ditulis per potongan 3 MB (kelipatan 3 agar base64 tiap potongan utuh) supaya berkas besar tidak dimuat sekaligus
 const POT=3*1024*1024;let w=await fs.writeFile({path:safe,data:await b64(blob.slice(0,POT)),directory:'CACHE'});
 for(let o=POT;o<blob.size;o+=POT)await fs.appendFile({path:safe,data:await b64(blob.slice(o,o+POT)),directory:'CACHE'});
 await sh.share({title:safe,files:[w.uri],dialogTitle:'Simpan atau bagikan '+safe})}
function saveWeb(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
async function save(o){const name=o.filename||'unduhan',blob=toBlob(o.data,name);if(native){if(window.HidroNoLock)window.HidroNoLock();return saveNative(name,blob)}return saveWeb(name,blob)}
window.HidroSimpan={save,native};
if(typeof window.claude==='undefined')window.claude={use:async k=>k==='downloads'?{save}:null};
})();
