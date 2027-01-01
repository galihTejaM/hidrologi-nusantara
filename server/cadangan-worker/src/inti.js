// Inti cadangan Firestore: dipakai Worker (index.js), alat buka/pulihkan (tools/cadangan), dan uji (tools/uji/uji_cadangan.mjs).
// Tidak memakai pustaka luar: hanya fetch, WebCrypto, dan CompressionStream (ada di Cloudflare Workers dan Node 22).
//
// Cara kerja: semua dokumen dibaca lewat kueri grup koleksi (satu per nama koleksi di firestore.rules), dipadatkan (gzip),
// lalu dikunci AES-256-GCM. Berkas cadangan = "HNC1" + iv 12 byte + isi terkunci. Kunci 32 byte hanya ada di rahasia Worker
// dan salinan milik pemilik aplikasi.
// Ekspor bawaan Firestore tidak dipakai karena hanya tersedia di paket Blaze (berbayar).

// Nama koleksi di firestore.rules, termasuk subkoleksi. uji_cadangan.mjs memeriksa daftar ini sama dengan firestore.rules.
export const KOLEKSI = ['admin', 'ajakan', 'arsip', 'berkas', 'bisu', 'blokir', 'chunks', 'data', 'detail', 'dihapus', 'dm', 'izin', 'kode',
  'komentar', 'laju', 'pakai', 'pesan', 'profilPublik', 'projects', 'publik', 'reaksi', 'ruang', 'ruangInfo', 'skor', 'status', 'tim',
  'undangan', 'users'];
const SIHIR = [72, 78, 67, 49]; // "HNC1"
const HALAMAN = 300, MAKS_KV = 24 * 1024 * 1024; // batas nilai KV 25 MiB

const te = new TextEncoder(), td = new TextDecoder();
const b64url = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dariB64 = (s) => Uint8Array.from(atob(String(s).trim().replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

// ---------- akses Google dengan akun layanan (JWT RS256 ditukar token OAuth) ----------
export async function tokenGoogle(sa, f = fetch, sekarang = Date.now()) {
  if (!sa || !sa.client_email || !sa.private_key) throw new Error('kunci akun layanan tidak lengkap');
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const kunci = await crypto.subtle.importKey('pkcs8', dariB64(pem), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const t = Math.floor(sekarang / 1000), aud = sa.token_uri || 'https://oauth2.googleapis.com/token';
  const kepala = b64url(te.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const isi = b64url(te.encode(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud, iat: t, exp: t + 3600 })));
  const tanda = b64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kunci, te.encode(kepala + '.' + isi)));
  const r = await f(aud, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + kepala + '.' + isi + '.' + tanda });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error('token Google ditolak (' + r.status + ')');
  return j.access_token;
}

// ---------- membaca Firestore ----------
export const alamatFirestore = (pid) => `https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents`;
async function minta(f, url, token, isi) {
  const r = await f(url, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(isi) });
  if (!r.ok) throw new Error('Firestore menjawab ' + r.status);
  return r.json();
}
// jumlah dokumen satu nama koleksi di semua tempat (kueri hitung: 1 bacaan tiap 1000 entri indeks)
export async function hitung(f, dasar, token, id) {
  const j = await minta(f, dasar + ':runAggregationQuery', token, { structuredAggregationQuery: {
    structuredQuery: { from: [{ collectionId: id, allDescendants: true }] }, aggregations: [{ alias: 'n', count: {} }] } });
  return +(((j[0] || {}).result || {}).aggregateFields || {}).n?.integerValue || 0;
}
// semua dokumen satu nama koleksi, per halaman berurut nama dokumen
export async function ambil(f, dasar, token, id) {
  const hasil = [];let akhir = null;
  for (;;) {
    const q = { from: [{ collectionId: id, allDescendants: true }], orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }], limit: HALAMAN };
    if (akhir) q.startAt = { values: [{ referenceValue: akhir }], before: false };
    const j = await minta(f, dasar + ':runQuery', token, { structuredQuery: q });
    const d = j.filter((x) => x.document).map((x) => x.document);
    hasil.push(...d);
    if (d.length < HALAMAN) return hasil;
    akhir = d[d.length - 1].name;
  }
}

// ---------- kunci dan padatkan ----------
export async function kunciDari(b64) {
  const b = dariB64(b64 || '');
  if (b.length !== 32) throw new Error('kunci cadangan harus 32 byte (base64)');
  return crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function alir(bytes, aliran) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(aliran)).arrayBuffer()); }
export async function bungkus(obj, kunci) {
  const padat = await alir(te.encode(JSON.stringify(obj)), new CompressionStream('gzip'));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const isi = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, kunci, padat));
  const out = new Uint8Array(4 + 12 + isi.length);out.set(SIHIR, 0);out.set(iv, 4);out.set(isi, 16);
  return out;
}
export async function buka(bytes, kunci) {
  bytes = new Uint8Array(bytes);
  if (bytes.length < 17 || SIHIR.some((v, i) => bytes[i] !== v)) throw new Error('bukan berkas cadangan Hidrologi Nusantara');
  let padat;
  try { padat = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(4, 16) }, kunci, bytes.slice(16)); }
  catch (_) { throw new Error('kunci salah atau berkas rusak'); }
  return JSON.parse(td.decode(await alir(new Uint8Array(padat), new DecompressionStream('gzip'))));
}

// ---------- satu kali cadangan ----------
// tanggal WIT (UTC+9), dipakai sebagai nama salinan: cadangan/2027-01-02
export const tanggalWIT = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
export async function cadangkan(env, o = {}) {
  const f = o.fetch || fetch, kv = o.kv || env.CADANGAN, sekarang = o.sekarang || Date.now();
  const dibuat = new Date(sekarang).toISOString(), lama = await kv.get('status', 'json').catch(() => null) || {};
  // daftar salinan ikut disimpan di status supaya Panel admin tidak perlu kv.list (jatah list gratis dipakai bersama tugas malam)
  const simpanStatus = (s) => kv.put('status', JSON.stringify({ ...s, daftar: s.daftar || lama.daftar || [], terakhirBerhasil: s.ok ? dibuat : lama.ok ? lama.dibuat : lama.terakhirBerhasil || null }));
  let baca = 0;
  try {
    if (!env.FIREBASE_PROJECT_ID) throw new Error('FIREBASE_PROJECT_ID kosong');
    const kunci = await kunciDari(env.KUNCI_CADANGAN);
    const dasar = env.FIRESTORE_URL || alamatFirestore(env.FIREBASE_PROJECT_ID);
    const token = env.FIRESTORE_TOKEN || await tokenGoogle(JSON.parse(env.FIREBASE_SA_BACA || '{}'), f, sekarang);
    const maks = +env.MAKS_BACA || 20000, simpan = Math.max(1, +env.SIMPAN || 14);
    const jumlah = {};for (const id of KOLEKSI) { jumlah[id] = await hitung(f, dasar, token, id);baca++; }
    const total = Object.values(jumlah).reduce((a, b) => a + b, 0);
    if (total > maks) { await simpanStatus({ ok: false, dibuat, galat: 'terlalu-banyak', dokumen: total, maks });return { ok: false, galat: 'terlalu-banyak', total }; }
    // nama lengkap dokumen dipendekkan menjadi alamat di dalam basis data (users/abc/projects/p1); grup koleksi bisa mengembalikan dokumen yang sama sekali saja
    const potong = dasar.replace(/^https?:\/\/[^/]+\/v1\//, '') + '/', dok = new Map();
    for (const id of KOLEKSI) for (const d of await ambil(f, dasar, token, id)) { baca++;dok.set(d.name.split(potong).pop(), d); }
    const data = { format: 1, proyek: env.FIREBASE_PROJECT_ID, dibuat, jumlah,
      dokumen: [...dok].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([n, d]) => ({ n, f: d.fields || {}, u: d.updateTime || null })) };
    const mentah = te.encode(JSON.stringify(data)).length, berkas = await bungkus(data, kunci);
    if (berkas.length > MAKS_KV) { await simpanStatus({ ok: false, dibuat, galat: 'terlalu-besar', ukuran: berkas.length });return { ok: false, galat: 'terlalu-besar' }; }
    const nama = 'cadangan/' + tanggalWIT(sekarang), meta = { dibuat, ukuran: berkas.length, mentah, dokumen: data.dokumen.length };
    await kv.put(nama, berkas, { metadata: meta });
    // simpan hanya salinan terbaru; nama berurut tanggal
    const kunci2 = [];let c;
    do { const l = await kv.list({ prefix: 'cadangan/', cursor: c });kunci2.push(...l.keys);c = l.list_complete ? null : l.cursor; } while (c);
    // salinan yang baru saja ditulis mungkin belum terlihat di daftar (KV konsisten belakangan)
    if (!kunci2.some((k) => k.name === nama)) kunci2.push({ name: nama, metadata: meta });
    kunci2.sort((a, b) => a.name < b.name ? -1 : 1);
    const daftar = kunci2.map((k) => k.name), hapus = daftar.slice(0, Math.max(0, daftar.length - simpan));
    for (const k of hapus) await kv.delete(k);
    const sisa = kunci2.slice(hapus.length).reverse().map((k) => ({ t: k.name.slice(9), u: (k.name === nama ? meta : k.metadata || {}).ukuran || 0, n: (k.name === nama ? meta : k.metadata || {}).dokumen || 0 }));
    const s = { ok: true, ...meta, nama, baca, salinan: sisa.length, daftar: sisa };
    await simpanStatus(s);
    return s;
  } catch (e) {
    // pesan galat dibuat sendiri di atas atau dari platform; tidak memuat kunci atau token
    const galat = String(e && e.message || e).slice(0, 120);
    await simpanStatus({ ok: false, dibuat, galat, baca }).catch(() => {});
    return { ok: false, galat };
  }
}
