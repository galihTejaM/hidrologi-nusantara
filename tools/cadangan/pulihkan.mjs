// Memulihkan data dari cadangan yang sudah dibuka (buka.mjs --keluar cadangan.json) ke Firestore. Hanya dijalankan atas perintah pemilik aplikasi.
// Tanpa --jalankan hanya menghitung dokumen yang akan ditulis (aman). Dokumen yang dipilih ditimpa dengan isi cadangan; dokumen lain tidak disentuh.
//   Pilih:  --uid <uid>  (users/<uid>, semua subkoleksinya, dan profilPublik/<uid>)   atau   --semua
//   Akses tulis: FIREBASE_SA_TULIS=<berkas kunci akun layanan dengan izin tulis> (bukan akun baca-saja milik Worker)
//   Contoh: FIREBASE_SA_TULIS=sa-tulis.json node tools/cadangan/pulihkan.mjs cadangan.json --uid abc123 --jalankan
// Uji: FIRESTORE_URL dan FIRESTORE_TOKEN menunjuk emulator (tools/uji/uji_cadangan.mjs).
import { readFileSync } from 'node:fs';
import { tokenGoogle, alamatFirestore } from '../../server/cadangan-worker/src/inti.js';

export function pilih(data, o) {
  if (o.semua) return data.dokumen;
  if (!o.uid || !/^[\w-]{6,128}$/.test(o.uid)) throw new Error('pilih --uid <uid> atau --semua');
  return data.dokumen.filter((d) => d.n === 'users/' + o.uid || d.n.startsWith('users/' + o.uid + '/') || d.n === 'profilPublik/' + o.uid);
}
export async function tulis(data, dok, o) {
  const dasar = o.url || alamatFirestore(data.proyek), nama = dasar.replace(/^https?:\/\/[^/]+\/v1\//, '');
  let n = 0;
  for (let i = 0; i < dok.length; i += 400) {
    const writes = dok.slice(i, i + 400).map((d) => ({ update: { name: nama + '/' + d.n, fields: d.f } }));
    const r = await fetch(dasar + ':commit', { method: 'POST', headers: { Authorization: 'Bearer ' + o.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ writes }) });
    if (!r.ok) throw new Error('Firestore menolak tulisan (' + r.status + ') sesudah ' + n + ' dokumen');
    n += writes.length;
  }
  return n;
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const a = process.argv.slice(2), ambil = (k) => { const i = a.indexOf(k);return i >= 0 ? a[i + 1] : null; };
  try {
    const data = JSON.parse(readFileSync(a[0], 'utf8'));
    if (data.format !== 1) throw new Error('bukan hasil buka.mjs');
    const dok = pilih(data, { uid: ambil('--uid'), semua: a.includes('--semua') });
    console.log(`${dok.length} dokumen dari cadangan ${data.dibuat} akan ditulis ke ${data.proyek}.`);
    if (!a.includes('--jalankan')) { console.log('Belum ditulis. Tambahkan --jalankan untuk menulis.');process.exit(0); }
    const token = process.env.FIRESTORE_TOKEN || await tokenGoogle(JSON.parse(String(process.env.FIREBASE_SA_TULIS || '').trim().startsWith('{') ? process.env.FIREBASE_SA_TULIS : readFileSync(process.env.FIREBASE_SA_TULIS || '', 'utf8')));
    console.log(`Ditulis: ${await tulis(data, dok, { url: process.env.FIRESTORE_URL, token })} dokumen.`);
  } catch (e) { console.error('Gagal: ' + e.message);process.exit(1); }
}
