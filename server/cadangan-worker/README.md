# Server status cadangan (Cloudflare Workers, paket gratis)

Worker ini hanya melayani `GET /status` untuk kartu Cadangan data di Panel admin: tanggal, ukuran, dan jumlah dokumen cadangan terakhir.
Isi cadangan tidak bisa diunduh lewat Worker ini.

Cadangan sendiri dibuat setiap malam 02.00 WIT oleh GitHub Actions di repo private terpisah (`tools/cadangan/malam.mjs`),
karena jadwal Worker gratis hanya diberi 10 ms CPU dan 50 permintaan. `src/inti.js` berisi inti cadangan (baca Firestore,
gzip + AES-256-GCM, simpan ke KV, sisakan 14) yang dipakai runner.

- Pemasangan Worker: `.github/workflows/cadangan-worker.yml` (rahasia CLOUDFLARE_API_TOKEN dengan izin Workers KV Storage: Edit).
- Berkas repo cadangan: `tools/cadangan/repo-cadangan/`.
- Panduan lengkap untuk pemilik aplikasi: `docs/panduan-cadangan.md`.
- Uji: `node tools/uji/uji_cadangan.mjs`, `node tools/uji/uji_pemakaian_cloud.js` bagian 5.
