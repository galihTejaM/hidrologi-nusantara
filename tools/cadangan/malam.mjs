// Cadangan malam Firestore, dijalankan GitHub Actions dari repo private terpisah (lihat tools/cadangan/repo-cadangan).
// Worker gratis Cloudflare tidak cukup (10 ms CPU dan 50 permintaan per jadwal), jadi pekerjaan berat dilakukan di runner:
// baca semua dokumen dengan akun layanan baca-saja, padatkan, kunci AES-256-GCM, simpan ke Workers KV lewat API.
// Rahasia (variabel lingkungan): FIREBASE_SA_BACA, KUNCI_CADANGAN, CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID.
// Uji: FIRESTORE_URL/FIRESTORE_TOKEN (emulator) dan CLOUDFLARE_API (tiruan API) di tools/uji/uji_cadangan.mjs.
import { readFileSync, appendFileSync } from 'node:fs';
import { cadangkan } from '../../server/cadangan-worker/src/inti.js';
import { bukaKV } from './kv-rest.mjs';

export const SETELAN = (() => {
  const t = readFileSync(new URL('../../server/cadangan-worker/wrangler.toml', import.meta.url), 'utf8'), v = (n) => (new RegExp(n + ' = "([^"]*)"').exec(t) || [])[1];
  return { FIREBASE_PROJECT_ID: v('FIREBASE_PROJECT_ID'), MAKS_BACA: v('MAKS_BACA'), SIMPAN: v('SIMPAN') };
})();

if (import.meta.url === 'file://' + process.argv[1]) {
  const E = process.env, ringkas = (s) => { console.log(s);if (E.GITHUB_STEP_SUMMARY) appendFileSync(E.GITHUB_STEP_SUMMARY, s + '\n'); };
  let r;
  try {
    const kv = await bukaKV({ token: E.CLOUDFLARE_API_TOKEN, akun: E.CLOUDFLARE_ACCOUNT_ID, api: E.CLOUDFLARE_API, buat: true });
    r = await cadangkan({ ...SETELAN, FIREBASE_SA_BACA: E.FIREBASE_SA_BACA, KUNCI_CADANGAN: E.KUNCI_CADANGAN, FIRESTORE_URL: E.FIRESTORE_URL, FIRESTORE_TOKEN: E.FIRESTORE_TOKEN }, { kv });
  } catch (e) { r = { ok: false, galat: String(e.message || e).slice(0, 160) }; }
  if (r.ok) ringkas(`### Cadangan berhasil: ${r.nama}, ${r.dokumen} dokumen, ${(r.ukuran / 1048576).toFixed(1)} MB, ${r.salinan} salinan tersimpan`);
  else { ringkas('### Cadangan gagal: ' + r.galat);process.exit(1); }
}
