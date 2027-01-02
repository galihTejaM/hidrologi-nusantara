# Uji dan audit

Pindahan dari AGENTS.md (2 Jan 2027), isi catatan tidak diubah. Aturan umum, angka kunci, dan tabel kartu: [AGENTS.md](../../AGENTS.md).

Baca sebelum menambah uji, menjalankan audit tingkat 2 ke atas, memakai emulator, atau menyelidiki uji yang gagal.

### Uji
- **Pagar uji `npm test`** (`tools/uji/jalankan_uji.js`): menyalakan server `www/` sendiri lalu menjalankan 83 uji angka dan rumus tanpa akun
  dan internet (±7 menit); juga otomatis di GitHub Actions (`.github/workflows/uji.yml`, dibagi 5 bagian) pada setiap push dan PR. Wajib lulus sebelum digabung.
  Satu uji saja: `npm test -- uji_angka_kunci`. `tools/uji/uji_angka_kunci.js` mencocokkan 58 besaran × 4 kondisi data contoh Way Apu dengan
  `tools/uji/acuan/angka-kunci.json` (toleransi relatif 1e-9); acuan hanya diperbarui (`--perbarui`) bila rumus sengaja diubah dengan persetujuan pengguna.
  Folder kerja uji (tangkapan layar, unduhan) = `UJI_TMP`, bawaan `/tmp`. Uji tampilan dan uji emulator tidak termasuk pagar: jalankan sendiri yang terkait perubahan.
- Uji emulator mengganti `js/firebase-config.js` lewat `route` dengan `projectId:"demo-hidro", emulator:true` (contoh: `tools/uji/uji_alur_inti.js`).
  Dependensi uji tambahan bila perlu: `npm i axe-core @firebase/rules-unit-testing firebase` di folder terpisah lalu `NODE_PATH`.
- `uji_xss_lanjut.js` menghapus semua akun/dokumen emulator: jangan jalankan paralel dengan uji lain.
- `uji_giuh`, `uji_sajian`, `uji_batas_ekor`, `uji_diagram_alur`, `uji_server`, dan `uji_ruang` diselaraskan 22 Des 2026 (letak kartu, waktu tunggu, aturan arsip) dan kini lulus.
  `uji_tampilan_bersih` kadang gagal acak "4.5" (ulangi). Uji yang sudah gagal sebelum perubahan dilaporkan apa adanya, toleransi dan angka acuan tidak diubah agar lulus.

### Audit 4 tingkat (disetujui pengguna 22 Des 2026)

Tiap tingkat memuat seluruh isi tingkat di bawahnya. Isi persisnya di `tools/audit/daftar.js`.
Tabel tingkat, perintah, dan waktunya ada di AGENTS.md §3.

- **Keparahan temuan:** Kritis (angka hasil salah, rahasia bocor, celah keamanan, data pengguna hilang), Tinggi (fitur utama gagal), Sedang (tampilan,
  terjemahan, kinerja), Rendah (kerapian, pembulatan, uji tidak stabil). Temuan Kritis dan Tinggi diselesaikan atau diputuskan pengguna sebelum PR digabung.
- **Laporan:** `UJI_TMP/audit/laporan-audit-<tingkat>.md` dan `.json` (bawaan `/tmp/audit/`). Kode keluar 0 bersih, 1 ada temuan, 2 tanpa temuan tetapi ada yang tidak dijalankan.
  Sampaikan ke pengguna jumlah lulus, temuan per keparahan, dan yang tidak dijalankan beserta alasannya.
- Uji yang gagal diulang sekali sendirian; bila lulus ditulis "tidak stabil". Mengulang yang gagal saja: `npm run audit:3 -- cek_excel uji_p1`.
- Uji server Asisten AI butuh `npm ci` di `server/asisten-worker`; HEC-HMS asli butuh `HMS=<folder HEC-HMS 4.14>`. Lama ukur (4 inti CPU): tingkat 1 ±1 menit, tingkat 4 ±45 menit.
- Port 8790 harus kosong: audit menolak memakai server lain, karena yang teruji bisa jadi kode dari folder lain. `UJI_PARALEL=1` bila mesin lambat.
- Audit hanya melaporkan. Temuan diperbaiki lewat PR sendiri; jangan mengubah toleransi, keparahan, atau `daftar.js` agar hasilnya bersih.
- Uji baru didaftarkan di `daftar.js` pada tingkat yang sesuai. Skrip puppeteer lama (`uji_menu.js`, `uji_kunci.js`, dan sejenisnya) sengaja tidak didaftarkan: memakai alur login yang sudah diganti.
