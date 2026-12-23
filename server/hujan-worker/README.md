# Server hujan GPM IMERG 30 menit

Perantara antara aplikasi dan layanan deret waktu NASA Giovanni, dipakai kartu Banjir kejadian nyata (tab 5).

Pemasangan lewat `.github/workflows/hujan-worker.yml`. Rahasia GitHub yang diperlukan:

| Nama | Isi |
|---|---|
| `EARTHDATA_TOKEN` | token dari urs.earthdata.nasa.gov (Generate Token), diperbarui sebelum kedaluwarsa |
| `CLOUDFLARE_API_TOKEN` | token Cloudflare, template "Edit Cloudflare Workers" |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID Cloudflare |

Sesudah terpasang, isi alamatnya di `www/js/hujan-config.js`. Token baru: ganti rahasianya, lalu jalankan ulang workflow.

Uji dengan layanan tiruan: `node tools/uji/uji_hujan_server.mjs`.
