# Data CN otomatis (ubin 1° × 1°, Indonesia)

Dibaca oleh `www/js/cn-otomatis.js` dari Firebase Hosting (`/cn-data/`); tidak dimasukkan ke APK.
Dibuat dengan `tools/cn-data/bangun_cn_data.py` (format: zlib berisi uint8, baris dari utara, nama = sudut barat daya).

- `lc/`: ESA WorldCover 10 m 2021 v200, dikumpulkan ke 1/1200° (±93 m) dengan kelas terbanyak (modus 10 × 10 piksel).
  Kode 1–11 = WorldCover 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 100; 0 = tanpa data.
  © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.
  Lisensi CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Zanaga dkk. (2022), doi:10.5281/zenodo.7254221.
- `hsg/`: HYSOGs250m (Ross dkk. 2018, Scientific Data 5:180091; ORNL DAAC doi:10.3334/ORNLDAAC/1566), grid asli 1/480°,
  nilai asli 1–4 (A–D) dan 11–14 (A/D, B/D, C/D, D/D); 0 = tanpa data. Karya pemerintah AS (domain publik), sitasi diminta.
  Dibangun otomatis oleh `.github/workflows/cn-data.yml` dengan secret `EARTHDATA_TOKEN`.
