// Membuka berkas cadangan malam (server/cadangan-worker) menjadi JSON biasa, di komputer sendiri.
// Kunci dibaca dari variabel lingkungan KUNCI_CADANGAN (bukan argumen, supaya tidak tercatat di riwayat perintah).
//   1. Ambil berkas dari Cloudflare:  npx wrangler kv key get --binding CADANGAN --remote "cadangan/2027-01-02" > cadangan.bin
//      (jalankan di server/cadangan-worker; daftar salinan: npx wrangler kv key list --binding CADANGAN --remote --prefix cadangan/)
//   2. KUNCI_CADANGAN='...' node tools/cadangan/buka.mjs cadangan.bin --keluar cadangan.json
import { readFileSync, writeFileSync } from 'node:fs';
import { buka, kunciDari } from '../../server/cadangan-worker/src/inti.js';

const a = process.argv.slice(2), masuk = a.find((x) => !x.startsWith('--') && a[a.indexOf(x) - 1] !== '--keluar'), i = a.indexOf('--keluar'), keluar = i >= 0 ? a[i + 1] : null;
if (!masuk) { console.error('Pakai: KUNCI_CADANGAN=... node tools/cadangan/buka.mjs <berkas.bin> [--keluar hasil.json]'); process.exit(2); }
if (!process.env.KUNCI_CADANGAN) { console.error('Variabel KUNCI_CADANGAN belum diisi.'); process.exit(2); }
try {
  const data = await buka(readFileSync(masuk), await kunciDari(process.env.KUNCI_CADANGAN));
  console.log(`Cadangan ${data.proyek}, dibuat ${data.dibuat}: ${data.dokumen.length} dokumen.`);
  const per = {};for (const d of data.dokumen) { const k = d.n.split('/')[0];per[k] = (per[k] || 0) + 1; }
  console.log(Object.entries(per).map(([k, n]) => `  ${k}: ${n}`).join('\n'));
  if (keluar) { writeFileSync(keluar, JSON.stringify(data, null, 1));console.log('Ditulis ke ' + keluar); }
} catch (e) { console.error('Gagal: ' + e.message);process.exit(1); }
