# Server perantara Asisten AI

Aplikasi **tidak pernah** menyimpan kunci API. Semua permintaan AI lewat server kecil ini
(Cloudflare Workers, paket gratis: 100.000 permintaan/hari). Selama alamat server belum diisi di aplikasi,
menu **Asisten AI** tampil sebagai "Segera hadir" dan tidak memanggil apa pun.

Server punya empat penyedia (atur `PENYEDIA` di `wrangler.toml`, tanpa membuat APK baru):

| PENYEDIA | Model | Biaya | Kunci API (rahasia Worker) |
|---|---|---|---|
| `gemini` (bawaan) | Gemini Flash (`MODEL_GEMINI`) | Paket gratis Gemini API; batas harian dilihat di Google AI Studio | `GEMINI_API_KEY` |
| `workers-ai` | Gemma 4 26B di Cloudflare Workers AI | Gratis 10.000 Neuron/hari (kira-kira 300 pertanyaan), direset 07.00 WIB | Tidak perlu |
| `claude` | Claude Haiku 5.5 (`MODEL`) | Bayar per pemakaian (perlu donatur) | `ANTHROPIC_API_KEY` |
| `hostlinku` | DeepSeek V4.1 Flash (`MODEL_HOSTLINKU`) lewat HostLinku, format OpenAI (`HOSTLINKU_BASE_URL`) | Saldo dari reseller | `HOSTLINKU_API_KEY` |

`PENYEDIA` boleh berupa urutan berkoma. Bawaan sekarang `hostlinku,gemini,workers-ai`: dicoba dari kiri,
bila gagal (saldo/kuota habis, kunci salah, macet) pindah ke berikutnya, dan label jawaban menulis
"· cadangan (alasan)". Selama `HOSTLINKU_API_KEY` belum diisi, HostLinku dilewati tanpa catatan.

### Mengisi kunci HostLinku (dari HP)

Kunci ditempel langsung di Cloudflare, jangan di GitHub atau chat:
dash.cloudflare.com > **Workers & Pages** > `asisten-hidrologi` > **Settings** > **Variables and Secrets** >
**Add** > Type **Secret**, Variable name `HOSTLINKU_API_KEY`, Value = kunci > **Deploy**.
Berlaku seketika, tanpa APK baru. Ganti model/alamat cukup di `wrangler.toml` (`MODEL_HOSTLINKU`, `HOSTLINKU_BASE_URL`).

Penting: di paket gratis, Google memakai isi pertanyaan untuk meningkatkan produknya. Aplikasi sudah
menampilkan peringatan agar pengguna tidak menulis data pribadi.

## Uji coba gratis (Gemini + cadangan Workers AI), cukup dari HP

Server dipasang otomatis oleh GitHub Actions (`.github/workflows/asisten-worker.yml`), tanpa komputer.

1. Daftar gratis di dash.cloudflare.com (tanpa kartu kredit), lalu buka menu **Workers & Pages** sekali
   agar alamat `<nama>.workers.dev` terbentuk.
2. Salin **Account ID** (halaman Workers & Pages, kolom kanan).
3. Buat token: **Manage account > Account API tokens > Create Token**, template **Edit Cloudflare Workers**,
   tambah izin **Account · Workers AI · Edit**, lalu Create Token dan salin tokennya.
4. Di GitHub: repositori > **Settings > Secrets and variables > Actions > New repository secret**:
   `CLOUDFLARE_API_TOKEN` (token langkah 3) dan `CLOUDFLARE_ACCOUNT_ID` (langkah 2).
5. Workflow **Pasang server Asisten AI** berjalan otomatis setiap perubahan di folder ini masuk ke cabang `apk-android`; cabang lain tidak memasang apa pun (tombol Run workflow di tab Actions hanya muncul bila berkas workflow sudah ada di branch main). Workflow memasang Worker
   dan menulis **ALAMAT SERVER** di ringkasan hasil.
6. Kunci Gemini (gratis, aistudio.google.com > Get API key) ditempel **langsung di Cloudflare**, bukan di GitHub:
   Workers & Pages > `asisten-hidrologi` > Settings > Variables and Secrets > Add > tipe **Secret**,
   nama `GEMINI_API_KEY`. Sebelum kunci diisi, server otomatis memakai Workers AI (Gemma).
7. Isi alamat server di `www/js/asisten-config.js` (`server:'https://…workers.dev'`, biarkan `uji:true`), lalu buat APK baru.

Cara komputer (pilihan lain): `npm install`, `npx wrangler login`,
`npx wrangler secret put GEMINI_API_KEY`, `npx wrangler deploy`.

Uji server tanpa jaringan: `node tools/uji_asisten_server.mjs` (setelah `npm install` di folder ini).

## Pindah ke Claude (setelah ada dana)

1. Buat akun di console.anthropic.com, isi saldo, buat API key.
2. `npx wrangler secret put ANTHROPIC_API_KEY` (tempel API key).
3. Ubah `PENYEDIA = "claude"` di `wrangler.toml`, lalu `npx wrangler deploy`.
4. Di aplikasi ubah `uji:false` di `asisten-config.js` agar keterangan berubah menjadi "Didukung Claude dari Anthropic" dan peringatan Google hilang.

## Pengaman yang sudah ada

- Hanya akun aplikasi yang sudah masuk dan emailnya terverifikasi (token login Firebase diperiksa di server).
- `POST /narasi` (draf kalimat laporan): urutan penyedia `PENYEDIA_NARASI`, instruksi tiap bab di `BAB_NARASI`; satu kali susun = satu kuota. `penyedia` di isi permintaan = hanya model itu yang dipakai, tanpa cadangan.
- Akun yang diblokir superadmin (`blokir/{uid}` di Firestore) ditolak 403. Dibaca dengan token login akun itu sendiri; bila Firestore terganggu layanan tetap jalan.
- Kuota per akun per hari (`KUOTA_HARIAN`, bawaan 20 pertanyaan), tepat walau permintaan dikirim serentak.
- Batas panggilan penyedia berbayar untuk semua akun per hari (`KUOTA_BERBAYAR`, bawaan 200). Sesudah itu dipakai penyedia gratis, label jawaban menulis sebabnya.
- Riwayat chat dibatasi 12 pesan × 2.000 karakter; ringkasan Pekerjaan maksimal 8.000 karakter.

Hitungan kuota disimpan di Durable Object SQLite `PenghitungKuota` (`server/bersama/pengaman.js`), dibuat otomatis saat pemasangan.
Paket gratis: 100.000 permintaan dan 100.000 baris tertulis per hari. Hitungan mulai lagi pukul 00.00 UTC (07.00 WIB).

## Aliran jawaban dan batas topik (Des 2026)
- Aplikasi mengirim `alir: true`: server membalas `text/event-stream` berisi `data: {"t":"potongan"}`, diakhiri
  `data: {"selesai":true,"model":"..."}` atau `data: {"galat":"..."}`. Tanpa `alir` (APK lama) tetap JSON sekaligus.
  Kuota dihitung sekali sebelum aliran dimulai. Pindah ke penyedia cadangan hanya bila belum ada potongan terkirim.
- Instruksi sistem memuat BATAS TOPIK: hanya hidrologi dan bidang pendukungnya serta pemakaian aplikasi; di luar itu
  ditolak sopan. Data Pekerjaan dibungkus `<data_pekerjaan>` dan diperlakukan sebagai data, bukan perintah.
- Field `konteks.pemandu` (dari tombol pemandu langkah 1–5) menambah arahan jawaban ringkas.
- Uji: `node tools/uji_asisten_server.mjs` (48 cek, termasuk aliran dan batas topik).

## Hemat token (Des 2026)

- Prompt sistem dipadatkan (±530 → ±340 token) tanpa mengurangi aturan batas topik dan larangan mengubah/mengarang hasil.
- Pengetahuan aplikasi ada di `www/js/asisten-pengetahuan.js` (dipakai juga oleh aplikasi). Server hanya menyertakan
  2–3 bagian yang cocok dengan pertanyaan dan langkah aktif, dibungkus `<pengetahuan_aplikasi>`. Mengubah berkas itu
  juga memicu workflow pemasangan Worker.
- Riwayat maks 8 pesan; jawaban AI lama dipotong 600 karakter (jawaban terakhir utuh). Data Pekerjaan diubah ke baris
  `kunci: nilai`, maks 3.000 karakter.
- Batas keluaran: Gemini 1.280 (termasuk token berpikir), HostLinku 1.024, Workers AI 800, Claude 1.200; jawaban ±180 kata
  (pemandu ±120 kata).
- Cache jawaban umum (pertanyaan pertama tanpa data Pekerjaan) di Cache API Cloudflare 7 hari: tanpa token dan tanpa
  memotong kuota. Jawaban model cadangan tidak disimpan.
- Uji: `node tools/uji_asisten_server.mjs` (server), `node tools/uji_asisten_hemat.js` (aplikasi, perlu http-server di 8790).
