# data/desa.txt

Titik tengah (centroid) 83.753 desa/kelurahan, kode Kepmendagri No. 300.2.2-2430 Tahun 2025.
Sumber: https://github.com/cahyadsn/wilayah_boundaries (lisensi MIT, (c) cahya dsn), folder db/kel.
Dipakai js/cuaca.js untuk mencari kode desa (adm4) terdekat dari GPS, lalu meminta prakiraan BMKG.

Format per baris (satu kecamatan): `PPKKCC:SSSS,lat,lon;SSSS,dlat,dlon;...`
lat/lon dikali 10^4 (presisi ~11 m); entri pertama nilai mutlak, berikutnya selisih terhadap entri sebelumnya.
