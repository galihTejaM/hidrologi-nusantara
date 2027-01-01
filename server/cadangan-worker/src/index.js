// Worker status cadangan malam Hidrologi Nusantara (paket gratis Cloudflare).
// Cadangan sendiri dibuat setiap malam oleh GitHub Actions di repo private terpisah (tools/cadangan/malam.mjs), karena jadwal
// Worker gratis hanya diberi 10 ms CPU dan 50 permintaan. Hasilnya disimpan di ruang KV yang sama dengan binding CADANGAN.
// - GET /status: tanggal, ukuran, dan jumlah dokumen cadangan terakhir untuk Panel admin. Tidak memuat isi data.
//   Isi cadangan tidak pernah bisa diunduh lewat Worker ini; hanya pemilik akun Cloudflare yang bisa mengambilnya.

const ASAL = ['https://hidrologinusantara.my.id', 'https://aplikasi-hidrologi.web.app', 'https://aplikasi-hidrologi.firebaseapp.com', 'https://localhost', 'capacitor://localhost'];

export default {
  async fetch(req, env) {
    const u = new URL(req.url), asal = req.headers.get('Origin') || '';
    const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (ASAL.includes(asal)) h['Access-Control-Allow-Origin'] = asal;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...h, 'Access-Control-Allow-Methods': 'GET' } });
    if (req.method !== 'GET' || u.pathname !== '/status') return new Response('{}', { status: 404, headers: h });
    const s = await env.CADANGAN.get('status', 'json').catch(() => null);
    // hanya keterangan ringkas; pesan galat dipotong
    const x = s ? { ok: !!s.ok, dibuat: s.dibuat || null, terakhirBerhasil: s.terakhirBerhasil || null, ukuran: s.ukuran || 0, dokumen: s.dokumen || 0,
      salinan: s.salinan || 0, galat: s.ok ? null : String(s.galat || '').slice(0, 60),
      // daftar salinan: hanya tanggal, ukuran, dan jumlah dokumen
      daftar: (Array.isArray(s.daftar) ? s.daftar : []).filter((d) => d && /^\d{4}-\d{2}-\d{2}$/.test(d.t)).slice(0, 31).map((d) => ({ t: d.t, u: +d.u || 0, n: +d.n || 0 })) } : { ok: false, dibuat: null, belum: true };
    return new Response(JSON.stringify(x), { headers: h });
  },
};
