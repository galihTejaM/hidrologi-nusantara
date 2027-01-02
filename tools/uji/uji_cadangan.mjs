// Uji cadangan malam (server/cadangan-worker) dan alat buka/pulihkan (tools/cadangan) dengan emulator Firestore dan data uji.
// Emulator harus menyala (firebase emulators:start --only firestore --project demo-hidro); audit.js menyalakannya sendiri.
// Jalankan: node tools/uji/uji_cadangan.mjs
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
const AKAR = new URL('../../', import.meta.url);
const I = await import(new URL('server/cadangan-worker/src/inti.js', AKAR));
const { default: worker } = await import(new URL('server/cadangan-worker/src/index.js', AKAR));
const P = await import(new URL('tools/cadangan/pulihkan.mjs', AKAR));
let lulus = 0, gagal = 0;
const cek = (n, ok, info = '') => { ok ? lulus++ : gagal++;console.log(`  ${ok ? '✓' : '✗'} ${n} ${ok ? '' : JSON.stringify(info).slice(0, 400)}`); };
const PID = 'demo-hidro', HOST = 'http://127.0.0.1:8080', DASAR = `${HOST}/v1/projects/${PID}/databases/(default)/documents`, OWN = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
const NAMA = `projects/${PID}/databases/(default)/documents`;
const kunciB64 = Buffer.from(webcrypto.getRandomValues(new Uint8Array(32))).toString('base64');

// KV tiruan dengan perilaku Workers KV yang dipakai (get json, put dengan metadata, list berhalaman, delete)
function kvTiruan() {
  const m = new Map();
  return { m, async get(k, t) { if (!m.has(k)) return null;const v = m.get(k).v;return t === 'json' ? JSON.parse(v) : v; },
    async put(k, v, o = {}) { m.set(k, { v, meta: o.metadata }); }, async delete(k) { m.delete(k); },
    async list({ prefix = '', cursor }) { const semua = [...m.keys()].filter((k) => k.startsWith(prefix)).sort(), i = +(cursor || 0), s = semua.slice(i, i + 5);
      return { keys: s.map((name) => ({ name, metadata: m.get(name).meta })), list_complete: i + 5 >= semua.length, cursor: String(i + 5) }; } };
}
const commit = async (writes) => { const r = await fetch(DASAR + ':commit', { method: 'POST', headers: OWN, body: JSON.stringify({ writes }) });if (!r.ok) throw new Error('commit ' + r.status + ' ' + await r.text()); };
const dok = (p, fields) => ({ update: { name: NAMA + '/' + p, fields } });
const s = (v) => ({ stringValue: v }), n = (v) => ({ integerValue: String(v) });
const ambilDok = async (p) => (await fetch(DASAR + '/' + p, { headers: OWN })).json();

try { await fetch(HOST + '/'); } catch (_) { console.log('Emulator Firestore tidak menyala di 127.0.0.1:8080');process.exit(1); }
await fetch(`${HOST}/emulator/v1/projects/${PID}/databases/(default)/documents`, { method: 'DELETE' });

console.log('1. Daftar koleksi');
{ const rules = readFileSync(new URL('firestore.rules', AKAR), 'utf8'), ada = new Set();
  for (const m of rules.matchAll(/match\s+(\/[^{]*\{[^}]+\}(?:\/[^{]*\{[^}]+\})*)/g)) for (const x of m[1].matchAll(/\/([A-Za-z_]+)\/\{/g)) if (x[1] !== 'databases') ada.add(x[1]);
  const a = [...ada].sort(), b = [...I.KOLEKSI].sort();
  cek('daftar koleksi cadangan sama dengan semua koleksi di firestore.rules', JSON.stringify(a) === JSON.stringify(b), { rules: a.filter((x) => !b.includes(x)), lebih: b.filter((x) => !a.includes(x)) }); }

console.log('2. Cadangan dari emulator');
const isi = [dok('users/ujiSatu01', { nama: s('Ani Uji'), cloud: { mapValue: { fields: { b: n(1200) } } } }), dok('users/ujiSatu01/projects/p1', { name: s('DAS Uji'), fields: s('{"a":1}') }),
  dok('users/ujiSatu01/projects/p1/chunks/c0', { d: s('AAAA') }), dok('users/ujiSatu01/projects/p1/chunks/c1', { d: s('BBBB') }), dok('profilPublik/ujiSatu01', { nama: s('Ani Uji') }),
  dok('users/ujiDua002', { nama: s('Budi Uji') }), dok('users/ujiDua002/projects/q1', { name: s('Proyek Budi') }), dok('publik/ujiSatu01_p1', { judul: s('Publikasi uji') }),
  dok('publik/ujiSatu01_p1/komentar/k1', { teks: s('bagus') }), dok('dm/ujiDua002_ujiSatu01', { anggota: { arrayValue: { values: [s('ujiDua002'), s('ujiSatu01')] } } }),
  dok('dm/ujiDua002_ujiSatu01/pesan/m1', { teks: s('halo') }), dok('tim/t1', { pemilik: s('ujiSatu01') }), dok('tim/t1/pesan/m1', { teks: s('rapat') }), dok('status/aplikasi', { pemeliharaan: { booleanValue: false } })];
const laju = Array.from({ length: 650 }, (_, i) => dok('laju/u' + String(i).padStart(4, '0'), { n: n(i) }));
for (let i = 0; i < isi.length + laju.length; i += 400) await commit([...isi, ...laju].slice(i, i + 400));
const TOTAL = isi.length + laju.length;
const minta = [], f = async (u, o = {}) => { minta.push([String(u), o.method || 'GET']);return fetch(u, o); };
const env = (x = {}) => ({ FIREBASE_PROJECT_ID: PID, FIRESTORE_URL: DASAR, FIRESTORE_TOKEN: 'owner', KUNCI_CADANGAN: kunciB64, MAKS_BACA: '20000', SIMPAN: '14', ...x });
const kv = kvTiruan(), T0 = Date.parse('2027-01-01T17:00:00Z');
const r1 = await I.cadangkan(env(), { fetch: f, kv, sekarang: T0 });
cek('cadangan berhasil dengan semua dokumen (termasuk subkoleksi dan 650 dokumen lebih dari dua halaman)', r1.ok && r1.dokumen === TOTAL, r1);
cek('nama salinan memakai tanggal WIT (02.00 WIT tanggal 2 Januari)', kv.m.has('cadangan/2027-01-02'), [...kv.m.keys()]);
cek('cadangan hanya membaca: tidak ada permintaan tulis ke Firestore', minta.every(([u, m]) => m === 'POST' && /:(runQuery|runAggregationQuery)$/.test(u)), minta.filter(([u]) => !/:run(Aggregation)?Query$/.test(u)).slice(0, 3));
const berkas = kv.m.get('cadangan/2027-01-02').v, meta = kv.m.get('cadangan/2027-01-02').meta;
cek('berkas bukan teks terbaca (terkunci), metadata tanpa isi data', !Buffer.from(berkas).toString('latin1').includes('Ani Uji') && meta.dokumen === TOTAL && !JSON.stringify(meta).includes('Ani'), meta);
const data = await I.buka(berkas, await I.kunciDari(kunciB64));
const d1 = data.dokumen.find((d) => d.n === 'users/ujiSatu01/projects/p1/chunks/c1'), asli = await ambilDok('users/ujiSatu01/projects/p1/chunks/c1');
cek('dibuka dengan kunci yang benar: isi dokumen sama persis dengan Firestore', d1 && JSON.stringify(d1.f) === JSON.stringify(asli.fields) && data.dokumen.length === TOTAL && new Set(data.dokumen.map((d) => d.n)).size === TOTAL, d1);
cek('pesan di dm dan di tim sama-sama tercadangkan (nama koleksi sama, tempat berbeda)', ['dm/ujiDua002_ujiSatu01/pesan/m1', 'tim/t1/pesan/m1'].every((p) => data.dokumen.some((d) => d.n === p)));
const kunciLain = await I.kunciDari(Buffer.from(webcrypto.getRandomValues(new Uint8Array(32))).toString('base64'));
cek('kunci lain tidak bisa membuka', await I.buka(berkas, kunciLain).then(() => false, (e) => /kunci salah/.test(e.message)));
const rusak = new Uint8Array(berkas);rusak[rusak.length - 5] ^= 1;
cek('satu byte berubah: ditolak, bukan dibuka dengan isi salah', await I.buka(rusak, await I.kunciDari(kunciB64)).then(() => false, () => true));
cek('kunci yang bukan 32 byte ditolak', await I.kunciDari('YWJj').then(() => false, () => true));
const st = await kv.get('status', 'json');
cek('status: berhasil, ukuran, jumlah dokumen, tanpa isi', st.ok && st.ukuran === berkas.length && st.dokumen === TOTAL && st.terakhirBerhasil === st.dibuat && !('f' in st), st);

console.log('3. Simpan 14 malam');
for (let h = 1; h <= 16; h++) await I.cadangkan(env(), { kv, sekarang: T0 + h * 864e5 });
const sisa = [...kv.m.keys()].filter((k) => k.startsWith('cadangan/')).sort();
cek('hanya 14 salinan terbaru yang disimpan', sisa.length === 14 && sisa[0] === 'cadangan/2027-01-05' && sisa[13] === 'cadangan/2027-01-18', sisa);
{ const st3 = await kv.get('status', 'json'), d = st3.daftar || [];
  cek('status memuat daftar 14 salinan, terbaru dulu, dengan ukuran dan jumlah dokumen (tanpa kv.list saat Panel admin dibuka)', d.length === 14 && d[0].t === '2027-01-18' && d[13].t === '2027-01-05' && d.every((x) => x.u > 0 && x.n === TOTAL) && st3.salinan === 14, d.slice(0, 2)); }

console.log('4. Batas bacaan dan kegagalan');
const sebelum = [...kv.m.keys()].length;
const r2 = await I.cadangkan(env({ MAKS_BACA: '100' }), { kv, sekarang: T0 + 20 * 864e5 });
const st2 = await kv.get('status', 'json');
cek('dokumen lebih dari batas bacaan: berhenti sebelum membaca isi, tidak ada salinan baru', !r2.ok && r2.galat === 'terlalu-banyak' && [...kv.m.keys()].length === sebelum, r2);
cek('status gagal tetap menyebut cadangan terakhir yang berhasil dan daftar salinan yang masih ada', !st2.ok && st2.galat === 'terlalu-banyak' && st2.terakhirBerhasil && st2.terakhirBerhasil < st2.dibuat && (st2.daftar || []).length === 14, st2);
const r3 = await I.cadangkan(env({ KUNCI_CADANGAN: '' }), { kv, sekarang: T0 + 21 * 864e5 });
cek('kunci cadangan belum diisi: gagal dengan pesan jelas', !r3.ok && /kunci cadangan/.test(r3.galat), r3);
const r4 = await I.cadangkan(env({ FIRESTORE_URL: HOST + '/v1/projects/tidak-ada/databases/(default)/documents', FIRESTORE_TOKEN: 'salah' }), { kv, sekarang: T0 + 22 * 864e5 });
const st4 = await kv.get('status', 'json');
cek('galat tidak memuat kunci atau token', !JSON.stringify(st4).includes(kunciB64) && !JSON.stringify(r4).includes('salah'), st4);

console.log('5. Akses Google dengan akun layanan');
{ const k = await webcrypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  // kunci sekali pakai buatan uji; kepala PEM dirangkai supaya pemindai rahasia (cek_statis) tidak salah menandai
  const KP = ['PRIVATE', 'KEY'].join(' '), pem = `-----BEGIN ${KP}-----\n` + Buffer.from(await webcrypto.subtle.exportKey('pkcs8', k.privateKey)).toString('base64').replace(/(.{64})/g, '$1\n') + `\n-----END ${KP}-----\n`;
  let klaim = null, sah = false;
  const ft = async (u, o) => { const a = new URLSearchParams(o.body).get('assertion').split('.');klaim = JSON.parse(Buffer.from(a[1], 'base64url'));
    sah = await webcrypto.subtle.verify('RSASSA-PKCS1-v1_5', k.publicKey, Buffer.from(a[2], 'base64url'), new TextEncoder().encode(a[0] + '.' + a[1]));
    return Response.json({ access_token: 'tok-uji' }); };
  const t = await I.tokenGoogle({ client_email: 'cadangan-baca@demo.iam.gserviceaccount.com', private_key: pem }, ft, T0);
  cek('token diminta dengan tanda tangan RS256 yang sah, izin datastore, berlaku 1 jam', t === 'tok-uji' && sah && klaim.scope === 'https://www.googleapis.com/auth/datastore' && klaim.exp - klaim.iat === 3600 && klaim.aud === 'https://oauth2.googleapis.com/token', klaim);
  cek('token ditolak Google: gagal dengan pesan, tanpa isi kunci', await I.tokenGoogle({ client_email: 'x', private_key: pem }, async () => new Response('{}', { status: 400 })).then(() => false, (e) => /ditolak \(400\)/.test(e.message) && !e.message.includes('PRIVATE'))); }

console.log('6. Status untuk Panel admin');
{ const e = { CADANGAN: kv }, tanya = (p, asal, m = 'GET') => worker.fetch(new Request('https://cadangan.example' + p, { method: m, headers: asal ? { Origin: asal } : {} }), e);
  const a = await tanya('/status', 'https://hidrologinusantara.my.id'), j = await a.json();
  cek('GET /status: daftar salinan hanya tanggal, ukuran, jumlah dokumen', Array.isArray(j.daftar) && j.daftar.length === 14 && j.daftar.every((x) => Object.keys(x).sort().join() === 'n,t,u'), j.daftar && j.daftar[0]);
  cek('GET /status: ringkasan tanpa isi data, boleh dibaca website aplikasi', a.status === 200 && a.headers.get('Access-Control-Allow-Origin') === 'https://hidrologinusantara.my.id' && 'terakhirBerhasil' in j && !JSON.stringify(j).includes('Ani') && !('jumlah' in j), j);
  const b = await tanya('/status', 'https://situs-lain.example');
  cek('situs lain tidak diberi izin CORS', !b.headers.get('Access-Control-Allow-Origin'));
  cek('alamat lain dan cara lain ditolak (isi cadangan tidak bisa diunduh lewat Worker)', (await tanya('/cadangan/2027-01-05')).status === 404 && (await tanya('/status', '', 'POST')).status === 404);
  const kosong = await worker.fetch(new Request('https://cadangan.example/status'), { CADANGAN: kvTiruan() });
  cek('belum pernah mencadangkan: status "belum"', (await kosong.json()).belum === true);
  cek('Worker tidak punya jadwal (jadwal gratis hanya 10 ms CPU dan 50 permintaan); cadangan dibuat GitHub Actions', !('scheduled' in worker) && !/crons|\[triggers\]/.test(readFileSync(new URL('server/cadangan-worker/wrangler.toml', AKAR), 'utf8'))); }

console.log('7. Pulihkan');
await commit([dok('users/ujiSatu01', { nama: s('DIRUSAK') }), dok('users/ujiDua002', { nama: s('Budi diubah sesudah cadangan') })]);
await fetch(DASAR + '/users/ujiSatu01/projects/p1/chunks/c1', { method: 'DELETE', headers: OWN });
const pilihan = P.pilih(data, { uid: 'ujiSatu01' });
cek('memilih satu akun: akun, semua subkoleksinya, dan profil publiknya saja', pilihan.length === 5 && pilihan.every((d) => /ujiSatu01/.test(d.n)) && !pilihan.some((d) => d.n.startsWith('publik/')), pilihan.map((d) => d.n));
cek('tanpa --uid atau --semua ditolak', (() => { try { P.pilih(data, {});return false; } catch (_) { return true; } })());
const nTulis = await P.tulis(data, pilihan, { url: DASAR, token: 'owner' });
const u1 = await ambilDok('users/ujiSatu01'), c1 = await ambilDok('users/ujiSatu01/projects/p1/chunks/c1'), u2 = await ambilDok('users/ujiDua002');
cek('akun yang dipilih kembali seperti saat dicadangkan, termasuk dokumen yang terhapus', nTulis === 5 && u1.fields.nama.stringValue === 'Ani Uji' && c1.fields && c1.fields.d.stringValue === 'BBBB', [u1.fields, c1]);
cek('akun lain tidak disentuh', u2.fields.nama.stringValue === 'Budi diubah sesudah cadangan', u2.fields);

console.log('8. Dijalankan GitHub Actions lewat API Cloudflare (malam.mjs, salinan.mjs)');
{ // API Cloudflare tiruan: ruang KV, nilai (multipart dengan metadata), daftar kunci berhalaman 5, hapus; token salah ditolak 403
  const ruang = new Map(), diminta = [];
  const srv = createServer(async (q, res) => {
    const u = new URL(q.url, 'http://x'), kirim = (kode, j, mentah) => { res.writeHead(kode, { 'Content-Type': mentah ? 'application/octet-stream' : 'application/json' });res.end(mentah || JSON.stringify(j)); };
    const potong = [];for await (const c of q) potong.push(c);const body = Buffer.concat(potong);diminta.push(q.method + ' ' + u.pathname);
    if (q.headers.authorization !== 'Bearer tok-cf') return kirim(403, { success: false, errors: [{ code: 10000, message: 'Authentication error' }] });
    const m = /^\/client\/v4\/accounts\/akun-uji\/storage\/kv\/namespaces(?:\/([^/]+)(?:\/(values|keys)(?:\/(.+))?)?)?$/.exec(u.pathname);
    if (!m) return kirim(404, { success: false });
    const [, id, jenis, k0] = m, k = k0 && decodeURIComponent(k0);
    if (!id) { if (q.method === 'POST') { const t = JSON.parse(body).title;ruang.set('ns-' + t, { title: t, m: new Map() });return kirim(200, { success: true, result: { id: 'ns-' + t, title: t } }); }
      return kirim(200, { success: true, result: [...ruang].map(([i, r]) => ({ id: i, title: r.title })) }); }
    const r = ruang.get(id);if (!r) return kirim(404, { success: false });
    if (jenis === 'keys') { const semua = [...r.m.keys()].filter((x) => x.startsWith(u.searchParams.get('prefix') || '')).sort(), i = +(u.searchParams.get('cursor') || 0), s = semua.slice(i, i + 5);
      return kirim(200, { success: true, result: s.map((name) => ({ name, metadata: r.m.get(name).meta })), result_info: { count: s.length, cursor: i + 5 < semua.length ? String(i + 5) : '' } }); }
    if (q.method === 'GET') return r.m.has(k) ? kirim(200, null, r.m.get(k).v) : kirim(404, { success: false });
    if (q.method === 'DELETE') { r.m.delete(k);return kirim(200, { success: true }); }
    if (q.method === 'PUT') { let v = body, meta;
      if (/multipart/.test(q.headers['content-type'] || '')) { const f = await new Request('http://x', { method: 'PUT', headers: { 'content-type': q.headers['content-type'] }, body }).formData();v = Buffer.from(await f.get('value').arrayBuffer());meta = JSON.parse(f.get('metadata')); }
      r.m.set(k, { v, meta });return kirim(200, { success: true }); }
    kirim(405, {});
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const API = `http://127.0.0.1:${srv.address().port}/client/v4`, skrip = (n) => new URL('tools/cadangan/' + n, AKAR).pathname;
  const jalan = (n, args, x = {}) => new Promise((ok) => { const c = spawn(process.execPath, [skrip(n), ...args], { env: { PATH: process.env.PATH, CLOUDFLARE_API: API, CLOUDFLARE_ACCOUNT_ID: 'akun-uji', CLOUDFLARE_API_TOKEN: 'tok-cf', FIRESTORE_URL: DASAR, FIRESTORE_TOKEN: 'owner', KUNCI_CADANGAN: kunciB64, ...x } });
    let o = '';c.stdout.on('data', (d) => o += d);c.stderr.on('data', (d) => o += d);c.on('close', (kode) => ok({ kode, o })); });
  await fetch(`${HOST}/emulator/v1/projects/${PID}/databases/(default)/documents`, { method: 'DELETE' });
  for (let i = 0; i < isi.length + laju.length; i += 400) await commit([...isi, ...laju].slice(i, i + 400));
  const a = await jalan('malam.mjs', []), kv = ruang.get('ns-cadangan-hidrologi'), hari = I.tanggalWIT(Date.now());
  cek('malam.mjs: ruang KV dibuat bila belum ada, satu salinan hari ini tersimpan, status berhasil', a.kode === 0 && kv && kv.m.has('cadangan/' + hari) && JSON.parse(kv.m.get('status').v).ok === true, a.o);
  const meta = kv && kv.m.get('cadangan/' + hari).meta;
  cek('metadata salinan terkirim lewat API (tanggal, ukuran, jumlah dokumen), tanpa isi data', meta && meta.dokumen === TOTAL && meta.ukuran > 0 && !JSON.stringify(meta).includes('Ani'), meta);
  const isiKV = kv && await I.buka(new Uint8Array(kv.m.get('cadangan/' + hari).v), await I.kunciDari(kunciB64));
  cek('salinan di KV terbuka dengan kunci dan isinya lengkap', isiKV && isiKV.dokumen.length === TOTAL);
  // 20 salinan lama dan satu kunci lain: daftar berhalaman, hanya 14 terbaru yang tersisa, kunci lain tidak disentuh
  for (let h = 1; h <= 20; h++) kv.m.set('cadangan/2026-11-' + String(h).padStart(2, '0'), { v: Buffer.from('lama'), meta: { dokumen: 1 } });kv.m.set('lain/x', { v: Buffer.from('x') });
  const b = await jalan('malam.mjs', []), sisa = [...kv.m.keys()].filter((x) => x.startsWith('cadangan/')).sort();
  cek('malam kedua: daftar berhalaman terbaca semua, tersisa 14 salinan terbaru, kunci lain tetap', b.kode === 0 && sisa.length === 14 && sisa[13] === 'cadangan/' + hari && kv.m.has('lain/x'), [b.o, sisa.length]);
  { const d = JSON.parse(kv.m.get('status').v).daftar || [];cek('lewat API: daftar salinan di status = 14 salinan yang tersisa, hari ini paling atas', d.length === 14 && d[0].t === hari && d[0].n === TOTAL && d[13].t === sisa[0].slice(9), d.slice(0, 2)); }
  const sebelumGagal = sisa.join();
  const c = await jalan('malam.mjs', [], { KUNCI_CADANGAN: '' });
  cek('malam gagal (kunci kosong): keluar dengan galat, tidak ada salinan yang dihapus, status gagal tetap menyebut yang terakhir berhasil',
    c.kode === 1 && [...kv.m.keys()].filter((x) => x.startsWith('cadangan/')).sort().join() === sebelumGagal && JSON.parse(kv.m.get('status').v).terakhirBerhasil, c.o);
  const d = await jalan('malam.mjs', [], { CLOUDFLARE_API_TOKEN: 'salah-token-123' });
  cek('token Cloudflare tanpa izin: pesan menyebut izin yang dibutuhkan, token tidak tercetak', d.kode === 1 && /Workers KV Storage: Edit/.test(d.o) && !d.o.includes('salah-token-123'), d.o);
  const e1 = await jalan('salinan.mjs', ['daftar']);
  cek('salinan.mjs daftar: 14 salinan terbaru dulu, dengan jumlah dokumen', e1.kode === 0 && e1.o.trim().split('\n').length === 14 && e1.o.startsWith('- ' + hari) && e1.o.includes(TOTAL + ' dokumen'), e1.o.slice(0, 200));
  const e2 = await jalan('salinan.mjs', ['lihat', hari]);
  cek('salinan.mjs lihat: jumlah per koleksi', e2.kode === 0 && /- laju: 650/.test(e2.o) && /- users: /.test(e2.o), e2.o);
  const e3 = await jalan('salinan.mjs', ['lihat', hari], { KUNCI_CADANGAN: Buffer.from(webcrypto.getRandomValues(new Uint8Array(32))).toString('base64') });
  cek('salinan.mjs dengan kunci lain: ditolak', e3.kode === 1 && /kunci salah/.test(e3.o), e3.o);
  await commit([dok('users/ujiSatu01', { nama: s('DIRUSAK') }), dok('users/ujiDua002', { nama: s('Budi diubah sesudah cadangan') })]);
  const f1 = await jalan('salinan.mjs', ['pulihkan', hari, '--uid', 'ujiSatu01']);
  cek('pulihkan tanpa "jalankan": hanya menghitung, data tidak berubah', f1.kode === 0 && /5 dokumen akan ditulis/.test(f1.o) && /Belum ditulis/.test(f1.o) && (await ambilDok('users/ujiSatu01')).fields.nama.stringValue === 'DIRUSAK', f1.o);
  const f2 = await jalan('salinan.mjs', ['pulihkan', hari, '--uid', 'ujiSatu01', '--jalankan']);
  cek('pulihkan satu akun dengan "jalankan": akun itu kembali, akun lain tidak disentuh', f2.kode === 0 && /Ditulis: 5/.test(f2.o) && (await ambilDok('users/ujiSatu01')).fields.nama.stringValue === 'Ani Uji' && (await ambilDok('users/ujiDua002')).fields.nama.stringValue === 'Budi diubah sesudah cadangan', f2.o);
  const f3 = await jalan('salinan.mjs', ['pulihkan', hari, '--uid', 'tidakAda99']);
  cek('uid yang tidak ada di cadangan: ditolak, tidak menulis apa pun', f3.kode === 1 && /tidak ada dokumen akun itu/.test(f3.o), f3.o);
  const f4 = await jalan('salinan.mjs', ['pulihkan', hari, '--semua']);
  cek('pulihkan SEMUA tanpa "jalankan": menghitung semua dokumen', f4.kode === 0 && f4.o.includes(TOTAL + ' dokumen akan ditulis'), f4.o);
  const f5 = await jalan('salinan.mjs', ['pulihkan', hari, '--uid', 'ujiSatu01;rm', '--jalankan']);
  cek('isian akun yang aneh ditolak', f5.kode === 1, f5.o);
  srv.close(); }

await fetch(`${HOST}/emulator/v1/projects/${PID}/databases/(default)/documents`, { method: 'DELETE' });
console.log(`\n${lulus} lulus, ${gagal} gagal`);process.exit(gagal ? 1 : 0);
