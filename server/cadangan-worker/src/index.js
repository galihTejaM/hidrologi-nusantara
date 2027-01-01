// Worker cadangan malam Hidrologi Nusantara (paket gratis Cloudflare).
// - Terjadwal (wrangler.toml, 02.00 WIT): seluruh data Firestore dibaca dengan akun layanan baca-saja, dipadatkan, dikunci AES-256-GCM,
//   lalu disimpan di KV sebagai cadangan/<tanggal WIT>. Hanya 14 salinan terbaru yang disimpan. Lihat inti.js.
// - GET /status: tanggal, ukuran, dan jumlah dokumen cadangan terakhir untuk Panel admin. Tidak memuat isi data.
//   Isi cadangan tidak pernah bisa diunduh lewat Worker ini; hanya pemilik akun Cloudflare yang bisa mengambilnya (wrangler).
import { cadangkan } from './inti.js';

const ASAL = ['https://hidrologinusantara.my.id', 'https://aplikasi-hidrologi.web.app', 'https://aplikasi-hidrologi.firebaseapp.com', 'https://localhost', 'capacitor://localhost'];

export default {
  async scheduled(_e, env, ctx) { ctx.waitUntil(cadangkan(env)); },
  async fetch(req, env) {
    const u = new URL(req.url), asal = req.headers.get('Origin') || '';
    const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (ASAL.includes(asal)) h['Access-Control-Allow-Origin'] = asal;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...h, 'Access-Control-Allow-Methods': 'GET' } });
    if (req.method !== 'GET' || u.pathname !== '/status') return new Response('{}', { status: 404, headers: h });
    const s = await env.CADANGAN.get('status', 'json').catch(() => null);
    // hanya keterangan ringkas; pesan galat dipotong
    const x = s ? { ok: !!s.ok, dibuat: s.dibuat || null, terakhirBerhasil: s.terakhirBerhasil || null, ukuran: s.ukuran || 0, dokumen: s.dokumen || 0,
      salinan: s.salinan || 0, galat: s.ok ? null : String(s.galat || '').slice(0, 60) } : { ok: false, dibuat: null, belum: true };
    return new Response(JSON.stringify(x), { headers: h });
  },
};
