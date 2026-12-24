# Server hujan GPM IMERG 30 menit

Perantara antara aplikasi dan layanan deret waktu NASA Giovanni, dipakai kartu Banjir kejadian nyata (tab 6).

`GET /medan` meneruskan potongan berkas elevasi Copernicus DEM GLO-30 dan tutupan lahan ESA WorldCover (data terbuka, tanpa kunci) untuk kartu 2D keruntuhan bendungan (tab 10), hanya untuk ubin di Indonesia, dengan kuota `KUOTA_MEDAN`.

Pemasangan lewat `.github/workflows/hujan-worker.yml`. Rahasia GitHub yang diperlukan:

| Nama | Isi |
|---|---|
| `EARTHDATA_TOKEN` | token dari urs.earthdata.nasa.gov (Generate Token), diperbarui sebelum kedaluwarsa |
| `CLOUDFLARE_API_TOKEN` | token Cloudflare, template "Edit Cloudflare Workers" |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID Cloudflare |

Sesudah terpasang, isi alamatnya di `www/js/hujan-config.js`. Token baru: ganti rahasianya, lalu jalankan ulang workflow.

Akun terblokir ditolak dan kuota dihitung dengan `server/bersama/pengaman.js`, sama dengan server Asisten AI.

Uji dengan layanan tiruan: `node tools/uji/uji_hujan_server.mjs`.
