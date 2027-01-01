// Melihat dan memulihkan cadangan langsung dari Workers KV, tanpa wrangler. Dipakai workflow "Lihat dan pulihkan cadangan"
// di repo cadangan (bisa dijalankan dari browser HP), atau dari komputer:
//   node tools/cadangan/salinan.mjs daftar
//   node tools/cadangan/salinan.mjs lihat 2027-01-02                      (butuh KUNCI_CADANGAN)
//   node tools/cadangan/salinan.mjs pulihkan 2027-01-02 --uid <uid>        (hanya menghitung, tidak menulis)
//   node tools/cadangan/salinan.mjs pulihkan 2027-01-02 --semua --jalankan (MENIMPA data; butuh FIREBASE_SA_TULIS)
// Rahasia: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, KUNCI_CADANGAN, FIREBASE_SA_TULIS (isi JSON atau nama berkas).
import { readFileSync, appendFileSync } from 'node:fs';
import { buka, kunciDari, tokenGoogle } from '../../server/cadangan-worker/src/inti.js';
import { bukaKV } from './kv-rest.mjs';
import { pilih, tulis } from './pulihkan.mjs';

export async function daftar(kv) {
  const out = [];let c;
  do { const l = await kv.list({ prefix: 'cadangan/', cursor: c });out.push(...l.keys);c = l.list_complete ? null : l.cursor; } while (c);
  return out.map((k) => ({ tanggal: k.name.slice(9), ...(k.metadata || {}) })).sort((a, b) => a.tanggal < b.tanggal ? 1 : -1);
}
export async function ambil(kv, tanggal, kunciB64) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal || '')) throw new Error('tanggal harus seperti 2027-01-02');
  const b = await kv.get('cadangan/' + tanggal);
  if (!b) throw new Error('tidak ada cadangan tanggal ' + tanggal);
  return buka(b, await kunciDari(kunciB64));
}
export const perKoleksi = (data) => { const p = {};for (const d of data.dokumen) { const k = d.n.split('/')[0];p[k] = (p[k] || 0) + 1; }return p; };
const saTulis = (s) => JSON.parse(String(s || '').trim().startsWith('{') ? s : readFileSync(s, 'utf8'));

if (import.meta.url === 'file://' + process.argv[1]) {
  const E = process.env, a = process.argv.slice(2), ambilArg = (k) => { const i = a.indexOf(k);return i >= 0 ? a[i + 1] : null; };
  const cetak = (s) => { console.log(s);if (E.GITHUB_STEP_SUMMARY) appendFileSync(E.GITHUB_STEP_SUMMARY, s + '\n'); };
  try {
    const kv = await bukaKV({ token: E.CLOUDFLARE_API_TOKEN, akun: E.CLOUDFLARE_ACCOUNT_ID, api: E.CLOUDFLARE_API });
    const perintah = a[0];
    if (perintah === 'daftar') {
      const l = await daftar(kv);
      cetak(l.length ? l.map((x) => `- ${x.tanggal}: ${x.dokumen ?? '?'} dokumen, ${((x.ukuran || 0) / 1048576).toFixed(1)} MB`).join('\n') : 'Belum ada cadangan.');
    } else if (perintah === 'lihat' || perintah === 'pulihkan') {
      const data = await ambil(kv, a[1], E.KUNCI_CADANGAN);
      cetak(`Cadangan ${a[1]} (dibuat ${data.dibuat}): ${data.dokumen.length} dokumen.`);
      if (perintah === 'lihat') cetak(Object.entries(perKoleksi(data)).map(([k, n]) => `- ${k}: ${n}`).join('\n'));
      else {
        const dok = pilih(data, { uid: ambilArg('--uid'), semua: a.includes('--semua') });
        if (!dok.length) throw new Error('tidak ada dokumen akun itu di cadangan ' + a[1]);
        cetak(`${dok.length} dokumen akan ditulis ke ${data.proyek}.`);
        if (!a.includes('--jalankan')) cetak('Belum ditulis (uji kering). Pilih "jalankan" untuk menulis.');
        else {
          const token = E.FIRESTORE_TOKEN || await tokenGoogle(saTulis(E.FIREBASE_SA_TULIS));
          cetak(`Ditulis: ${await tulis(data, dok, { url: E.FIRESTORE_URL, token })} dokumen.`);
        }
      }
    } else throw new Error('perintah: daftar | lihat <tanggal> | pulihkan <tanggal> --uid <uid>|--semua [--jalankan]');
  } catch (e) { cetak('Gagal: ' + String(e.message || e).slice(0, 200));process.exit(1); }
}
