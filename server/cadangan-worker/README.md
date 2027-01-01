# Cadangan malam Firestore (Cloudflare Workers, paket gratis)

Setiap malam pukul 02.00 WIT Worker ini membaca seluruh data Firestore aplikasi, memadatkannya, menguncinya dengan AES-256-GCM,
lalu menyimpannya di Workers KV sebagai `cadangan/<tanggal WIT>`. Hanya 14 salinan terbaru yang disimpan.

- Akses ke Firestore memakai akun layanan yang **hanya bisa membaca** (peran Cloud Datastore Viewer).
- Bila jumlah dokumen melebihi `MAKS_BACA` (20.000), cadangan berhenti supaya jatah baca gratis 50.000/hari tidak habis.
- `GET /status` memberi tanggal, ukuran, dan jumlah dokumen cadangan terakhir untuk Panel admin. Isi cadangan tidak bisa diunduh lewat Worker.
- Ekspor bawaan Firestore tidak dipakai karena hanya tersedia di paket Blaze.

## Pemasangan (sekali)

1. **Kunci cadangan.** Buka Panel admin di aplikasi, lalu buka Cadangan data dan pilih Buat kunci cadangan. Ketuk Buat kunci baru, lalu Salin.
   Simpan salinannya di tempat aman (misalnya pengelola kata sandi). Tanpa kunci ini cadangan tidak bisa dibuka.
2. **Akun layanan baca-saja.** Di Google Cloud Console (proyek `aplikasi-hidrologi`): IAM & Admin → Service Accounts → Create service account,
   nama `cadangan-baca`, peran **Cloud Datastore Viewer**. Buka akun itu → Keys → Add key → Create new key → JSON. Berkas JSON terunduh.
3. **Rahasia GitHub** (repo → Settings → Secrets and variables → Actions → New repository secret):
   - `KUNCI_CADANGAN`: kunci dari langkah 1.
   - `FIREBASE_SA_BACA`: seluruh isi berkas JSON dari langkah 2. Sesudah itu hapus berkas JSON dari HP.
   - `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID` sudah ada (dipakai server hujan). Token perlu izin **Workers KV Storage: Edit**.
4. Jalankan workflow **Pasang cadangan malam Firestore** (Actions → Run workflow). Centang "Jalankan satu cadangan sekarang" untuk langsung mencoba.
   Panel admin lalu menampilkan tanggal dan ukuran cadangan terakhir.

## Membuka dan memulihkan (hanya atas perintah pemilik aplikasi)

```
cd server/cadangan-worker && npm install
npx wrangler kv key list --binding CADANGAN --remote --prefix cadangan/
npx wrangler kv key get --binding CADANGAN --remote "cadangan/2027-01-02" > /tmp/cadangan.bin
cd ../..
KUNCI_CADANGAN='...' node tools/cadangan/buka.mjs /tmp/cadangan.bin --keluar /tmp/cadangan.json
node tools/cadangan/pulihkan.mjs /tmp/cadangan.json --uid <uid>          # hanya menghitung
FIREBASE_SA_TULIS=sa-tulis.json node tools/cadangan/pulihkan.mjs /tmp/cadangan.json --uid <uid> --jalankan
```

Pemulihan menimpa dokumen yang dipilih dengan isi cadangan. Akun lain tidak disentuh. Akun layanan untuk menulis dibuat terpisah dan dihapus sesudah dipakai.

Uji: `node tools/uji/uji_cadangan.mjs` (emulator Firestore), `node tools/uji/uji_pemakaian_cloud.js` bagian 5 (Panel admin).
