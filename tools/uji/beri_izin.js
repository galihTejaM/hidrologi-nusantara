// Bantu uji emulator: memberi izin + Pekerjaan baru (izin/{uid}, 3 bulan) kepada akun uji menurut emailnya,
// karena sejak firestore.rules memuat izin/ akun tanpa izin tidak bisa membuat pekerjaan.
const OWN={Authorization:'Bearer owner','Content-Type':'application/json'},P='demo-hidro';
async function beriIzin(email,hari=90,at=Date.now()){
 const r=await (await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${P}/accounts:query`,{method:'POST',headers:OWN,body:'{}'})).json();
 const u=(r.userInfo||[]).find(x=>x.email===email);if(!u)throw new Error('akun uji tidak ada: '+email);await tulisIzin(u.localId,hari,at)}
async function tulisIzin(uid,hari,at){const r=await fetch(`http://127.0.0.1:8080/v1/projects/${P}/databases/(default)/documents/izin/${uid}`,{method:'PATCH',headers:OWN,
 body:JSON.stringify({fields:{hari:{integerValue:String(hari)},oleh:{stringValue:'uji'},at:{timestampValue:new Date(at).toISOString()}}})});if(!r.ok)throw new Error('izin uji gagal: '+await r.text())}
module.exports={beriIzin,tulisIzin};
