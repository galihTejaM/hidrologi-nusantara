---
title: Panduan cadangan data Hidrologi Nusantara
subtitle: Memasang, merawat, dan memulihkan cadangan malam tanpa bantuan Claude
---

# 1. Ringkasnya

Setiap malam pukul 02.00 WIT, semua data cloud aplikasi (data semua akun di Firestore) dicadangkan secara otomatis.

- **Yang menjalankan:** GitHub Actions di repo private **hidrologi-cadangan** milikmu.
- **Tempat menyimpan:** Cloudflare Workers KV (ruang **cadangan-hidrologi**) di akun Cloudflare-mu.
- **Keamanan:** setiap salinan dipadatkan lalu dikunci AES-256. Tanpa **kunci cadangan** tidak ada yang bisa membukanya, termasuk Cloudflare dan GitHub.
- **Jumlah salinan:** 14 malam terakhir. Salinan lama baru dihapus sesudah cadangan baru berhasil, jadi cadangan yang gagal tidak pernah menghapus salinan yang baik.
- **Biaya:** gratis. Firebase Spark, Cloudflare Workers Free, dan GitHub Free (sekitar 2 menit per malam dari jatah 2.000 menit sebulan).
- **Akses ke data:** cadangan hanya membaca, memakai akun layanan Google yang tidak bisa mengubah apa pun.

Semua langkah di panduan ini bisa dilakukan dari **browser HP**. Pakai mode "Situs desktop" di Chrome supaya semua menu GitHub, Google Cloud, dan Cloudflare terlihat. Komputer hanya perlu kalau kamu ingin membuka isi cadangan menjadi berkas (bagian 11).

> Jangan pernah menempelkan kunci cadangan, isi berkas JSON akun layanan, atau token Cloudflare ke chat, email, atau dokumen. Tempatnya hanya di **Secrets** GitHub dan di tempat simpanmu sendiri (misalnya pengelola kata sandi).

# 2. Yang tersimpan dan yang tidak

**Tersimpan:** semua koleksi Firestore yang disebut di aturan keamanan (firestore.rules), untuk semua akun. Termasuk pekerjaan, publikasi dan komentarnya, chat privat dan chat tim, profil, izin, serta data admin. Bila suatu saat ada koleksi baru di aturan, uji otomatis di repo utama akan gagal sampai koleksi itu ikut dicadangkan.

**Tidak tersimpan:**

- Akun masuk Firebase (email, sandi, tautan Google). Ini ada di Firebase Authentication, bukan Firestore.
- Berkas di luar Firestore, misalnya website dan APK. Keduanya bisa dibangun ulang dari repo utama.
- Perubahan yang dibuat sesudah salinan terakhir.

# 3. Pemasangan pertama

Kerjakan berurutan. Catat di tempat aman setiap nilai yang diminta untuk disimpan.

## 3.1 Buat kunci cadangan

1. Buka aplikasi (website atau APK) dengan akun admin.
2. Buka **Setelan → Admin → Panel admin**, lalu gulir ke kartu **Cadangan data**.
3. Buka **Buat kunci cadangan**, ketuk **Buat kunci baru**, lalu **Salin**.
4. Simpan kunci itu di **dua tempat aman**, misalnya pengelola kata sandi dan catatan kertas di rumah.

Kunci dibuat di HP-mu sendiri dan tidak dikirim ke mana pun. **Kalau kunci ini hilang, semua cadangan yang dibuat dengannya tidak bisa dibuka lagi.**

## 3.2 Buat akun layanan baca-saja (Google Cloud)

1. Buka console.cloud.google.com dan pilih proyek **aplikasi-hidrologi**.
2. Buka **IAM & Admin → Service Accounts → Create service account**.
3. Nama: **cadangan-baca**. Ketuk **Create and continue**.
4. Peran (Role): **Cloud Datastore Viewer**. Ketuk **Continue**, lalu **Done**.
5. Buka akun **cadangan-baca** → tab **Keys** → **Add key → Create new key → JSON → Create**. Satu berkas JSON terunduh.

Peran ini hanya bisa membaca. Kalau tombol Create key ditolak karena "organization policy", akunmu berada di bawah organisasi yang melarang kunci akun layanan. Akun Google pribadi biasanya tidak terkena aturan ini.

## 3.3 Buat token Cloudflare dan catat Account ID

1. Buka dash.cloudflare.com → ikon profil → **My Profile → API Tokens → Create Token → Create Custom Token**.
2. Nama: **cadangan-kv**.
3. Permissions: **Account → Workers KV Storage → Edit**.
4. Account Resources: **Include → akunmu**.
5. **TTL: biarkan kosong**, supaya token tidak kedaluwarsa.
6. **Continue to summary → Create Token**, lalu salin tokennya. Token hanya ditampilkan sekali.
7. Catat **Account ID**. Tempatnya di halaman utama akun Cloudflare (menu "Copy account ID") atau di kolom kanan halaman **Workers & Pages**.

## 3.4 Buat repo private hidrologi-cadangan

1. Buka github.com/new.
2. Repository name: **hidrologi-cadangan**. Pilih **Private**. Centang **Add a README file**. Ketuk **Create repository**.
3. Tambahkan dua berkas jadwal. Untuk masing-masing, pilih **Add file → Create new file**, ketik namanya persis, tempel isinya, lalu **Commit changes**:
   - `.github/workflows/cadangan-malam.yml`
   - `.github/workflows/pulihkan.yml`

   Isi kedua berkas ada di repo utama **hidrologi-nusantara**, folder `tools/cadangan/repo-cadangan/.github/workflows/`. Buka berkasnya, ketuk ikon **Copy raw file**, lalu tempel.

Repo ini mengambil kode cadangan dari repo utama (cabang apk-android) setiap kali berjalan. Jadi daftar koleksi selalu ikut yang terbaru tanpa perlu disalin ulang.

## 3.5 Isi rahasia di repo hidrologi-cadangan

Buka repo **hidrologi-cadangan → Settings → Secrets and variables → Actions → New repository secret**. Buat empat rahasia ini:

| Nama rahasia | Isinya |
|---|---|
| `KUNCI_CADANGAN` | kunci dari langkah 3.1 |
| `FIREBASE_SA_BACA` | seluruh isi berkas JSON dari langkah 3.2, dari `{` sampai `}` |
| `CLOUDFLARE_API_TOKEN` | token dari langkah 3.3 |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID dari langkah 3.3 |

Sesudah itu, **hapus berkas JSON dari HP** (folder Download). Kalau nanti butuh lagi, buat kunci baru di akun layanan yang sama.

## 3.6 Jalankan cadangan pertama

1. Buka repo **hidrologi-cadangan → Actions → Cadangan malam → Run workflow → Run workflow**.
2. Tunggu 1–3 menit. Centang hijau berarti berhasil. Buka hasilnya: ringkasan menyebut tanggal, jumlah dokumen, dan ukuran.
3. Kalau merah, buka langkah **Buat cadangan** dan baca baris terakhir, lalu lihat bagian 6.

Mulai malam ini, cadangan berjalan sendiri pukul 02.00 WIT. Jadwal GitHub kadang terlambat beberapa menit sampai satu jam saat GitHub sibuk. Itu normal.

## 3.7 Baris status di Panel admin

Status cadangan bisa dibuka siapa pun yang tahu alamat servernya, tetapi isinya hanya tanggal, ukuran, jumlah dokumen, dan pesan gagal singkat, tidak pernah isi data.

Kartu **Cadangan data** di Panel admin membaca status dari server kecil di Cloudflare bernama **cadangan-hidrologi** (alamatnya berakhiran workers.dev). Server ini dipasang otomatis dari repo utama oleh workflow **Pasang server status cadangan**, memakai rahasia `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID` di repo utama (yang sudah dipakai server hujan).

Kalau kartu bertuliskan "Status cadangan tidak bisa dimuat":

1. Buka repo **hidrologi-nusantara → Actions → Pasang server status cadangan** dan lihat apakah jalannya terakhir merah.
2. Kalau pesannya tentang izin, tambahkan izin **Workers KV Storage: Edit** ke token Cloudflare yang dipakai repo utama (Cloudflare → My Profile → API Tokens → token itu → Edit), lalu **Run workflow** lagi.

Cadangannya tetap berjalan walaupun baris status belum tampil. Status itu hanya tampilan.

# 4. Pemeriksaan bulanan (2 menit)

1. Buka **Panel admin → Cadangan data**.
2. Pastikan tulisan **Terakhir:** menunjukkan tanggal kemarin atau hari ini, dan ada 14 salinan.
3. Kalau muncul "**Cadangan yang berhasil terakhir N hari lalu**", buka repo **hidrologi-cadangan → Actions → Cadangan malam** dan lihat jalannya yang merah (bagian 6).
4. Sekali-sekali (misalnya tiap 3 bulan), jalankan **Lihat dan pulihkan cadangan** dengan perintah **lihat** (bagian 7). Ini membuktikan kuncimu masih bisa membuka cadangan.

# 5. Perawatan yang jarang

- **Kunci cadangan:** jangan diganti tanpa alasan. Kalau diganti, salinan lama tetap hanya bisa dibuka dengan kunci lama, jadi simpan kunci lama sampai 14 hari sesudah pergantian.
- **Token Cloudflare:** dibuat tanpa masa berlaku, jadi tidak perlu diperbarui selama tidak dihapus.
- **Kunci akun layanan Google:** tidak kedaluwarsa, kecuali ada aturan organisasi. Jangan hapus akun **cadangan-baca**.
- **Repo utama dijadikan private:** repo cadangan tidak bisa lagi mengambil kodenya. Buat token GitHub baca-saja (Settings → Developer settings → Fine-grained tokens, akses **Contents: Read-only** ke hidrologi-nusantara), lalu simpan sebagai rahasia `BACA_REPO_UTAMA` di repo hidrologi-cadangan. Catat tanggal kedaluwarsa token itu.
- **Jatah GitHub Actions repo private:** cadangan memakai sekitar 60 menit dari 2.000 menit gratis sebulan. Jangan pindahkan uji aplikasi ke repo private, karena uji aplikasi memakai ribuan menit seminggu.

# 6. Arti pesan gagal dan tindakannya

| Pesan (Panel admin atau GitHub) | Artinya | Yang dilakukan |
|---|---|---|
| Dokumen melebihi batas bacaan harian | Lebih dari 20.000 dokumen, cadangan berhenti supaya jatah baca gratis Firestore (50.000 sehari) tidak habis | Data sudah besar. Naikkan `MAKS_BACA` di `server/cadangan-worker/wrangler.toml` repo utama dengan hati-hati, atau pertimbangkan paket berbayar |
| Cadangan melebihi 24 MB | Satu salinan terlalu besar untuk satu nilai KV | Perlu perubahan kode (membagi salinan); salinan lama tetap aman |
| kunci cadangan harus 32 byte | Rahasia `KUNCI_CADANGAN` kosong atau salah tempel | Tempel ulang kunci dari tempat simpanmu |
| token Google ditolak | Isi `FIREBASE_SA_BACA` salah, atau kunci akun layanan dihapus | Buat kunci JSON baru (langkah 3.2 nomor 5) dan ganti rahasianya |
| Firestore menjawab 403 | Akun layanan tidak punya peran **Cloud Datastore Viewer** | Tambahkan perannya di IAM |
| Cloudflare menolak (401/403): token perlu izin Workers KV Storage: Edit | Token Cloudflare salah, dihapus, atau kurang izin | Buat token baru (langkah 3.3) dan ganti rahasianya |
| Tidak ada jalan baru di Actions selama beberapa hari | Jadwal dimatikan, atau repo hidrologi-cadangan dinonaktifkan | Actions → Cadangan malam → kalau ada tombol **Enable workflow**, ketuk itu |
| Gagal saat mengambil kode (checkout) | Repo utama dijadikan private atau dipindah | Isi rahasia `BACA_REPO_UTAMA` (bagian 5) |

Cadangan yang gagal tidak menghapus salinan yang sudah ada.

# 7. Melihat salinan yang tersimpan

Cara tercepat: buka **Panel admin → Cadangan data → Salinan tersimpan**. Di sana tampil tanggal, ukuran, dan jumlah dokumen setiap salinan, dengan tombol **Salin tanggal**. Bagian **Pulihkan data** berisi tombol **Buka pemulihan di GitHub** dan **Lihat jalannya cadangan**. Tombol itu hanya membuka halaman GitHub; GitHub tetap meminta kamu masuk ke akunmu, dan orang lain hanya melihat halaman "tidak ditemukan".

Lewat GitHub:

1. Buka repo **hidrologi-cadangan → Actions → Lihat dan pulihkan cadangan → Run workflow**.
2. **perintah: daftar**, lalu **Run workflow**. Hasilnya (di ringkasan jalannya) memuat tanggal, jumlah dokumen, dan ukuran setiap salinan, yang terbaru di atas.
3. Untuk melihat isi satu salinan: **perintah: lihat**, **tanggal:** misalnya `2027-01-02`. Hasilnya jumlah dokumen per koleksi. Kalau muncul "kunci salah", rahasia `KUNCI_CADANGAN` tidak cocok dengan kunci saat salinan itu dibuat.

Perintah ini hanya membaca. Tidak ada data yang berubah.

# 8. Memulihkan satu akun

Pakai ini kalau data satu pengguna terhapus atau rusak.

> **Peringatan:** pemulihan **menimpa** data akun itu dengan isi salinan. Perubahan yang dibuat akun itu sesudah tanggal salinan akan hilang. Akun lain tidak disentuh.

1. **Cari uid akunnya:** di **Panel admin**, daftar pengguna, ketuk **Salin uid** pada akun itu. Bisa juga dari Firebase Console → proyek aplikasi-hidrologi → **Authentication → Users**, kolom **User UID**.
2. **Buat akun layanan penulis sementara:** seperti langkah 3.2, tetapi nama **cadangan-tulis** dan peran **Cloud Datastore User**. Buat kunci JSON.
3. Di repo **hidrologi-cadangan**, buat rahasia **`FIREBASE_SA_TULIS`** berisi seluruh isi JSON itu. Hapus berkas JSON dari HP.
4. **Uji kering dulu:** Run workflow dengan **perintah: pulihkan**, **tanggal:** salinan yang diinginkan, **akun:** uid tadi, **jalankan: jangan dicentang**. Hasilnya menyebut berapa dokumen yang akan ditulis. Belum ada yang berubah.
5. Kalau jumlahnya masuk akal, **ulangi dengan jalankan dicentang**. Hasilnya "Ditulis: N dokumen".
6. **Segera bersihkan:** hapus rahasia `FIREBASE_SA_TULIS`, lalu di Google Cloud hapus akun layanan **cadangan-tulis** (atau minimal kuncinya).
7. Minta pengguna itu membuka aplikasi dan memeriksa datanya.

Yang ikut dipulihkan: dokumen akun itu dan semua isinya (pekerjaan dan bagiannya), serta profil publiknya. **Yang tidak ikut:** publikasinya dan pesan chat privat atau tim yang pernah dikirimnya, karena letaknya di luar data akun. Untuk itu pakai pemulihan semua data (bagian 9), atau minta bantuan pengembang.

# 9. Memulihkan semua data

Pakai ini hanya kalau banyak data rusak atau terhapus sekaligus.

> **Peringatan keras:** semua dokumen yang ada di salinan akan **ditimpa** dengan isinya. Semua perubahan semua pengguna sesudah tanggal salinan pada dokumen-dokumen itu hilang. Dokumen yang dibuat sesudah tanggal salinan **tidak dihapus**, jadi hasilnya campuran data lama dan dokumen baru. Kalau ragu, pulihkan per akun.

1. Sebaiknya nyalakan pita pemeliharaan di Panel admin dulu dan minta pengguna tidak menyimpan data selama pemulihan. Pita itu hanya pemberitahuan, tidak mengunci aplikasi.
2. Siapkan akun layanan penulis dan rahasia `FIREBASE_SA_TULIS` seperti bagian 8 langkah 2–3.
3. Uji kering: **perintah: pulihkan**, **tanggal**, **akun: `SEMUA`** (huruf besar), **jalankan: jangan dicentang**.
4. Kalau jumlahnya cocok dengan hasil perintah **lihat**, ulangi dengan **jalankan dicentang**.
5. Bersihkan rahasia dan akun layanan penulis seperti bagian 8 langkah 6, lalu matikan pita pemeliharaan.

# 10. Kalau kunci cadangan hilang

Salinan yang sudah ada tidak bisa dibuka oleh siapa pun. Buat kunci baru (langkah 3.1), ganti rahasia `KUNCI_CADANGAN`, lalu jalankan **Cadangan malam** sekali. Salinan baru bisa dibuka dengan kunci baru. Salinan lama akan terhapus sendiri dalam 14 hari.

# 11. Membuka cadangan di komputer (pilihan)

Perlu Node.js versi 22 dan git. Perintah dijalankan di folder repo utama:

```
git clone https://github.com/galihTejaM/hidrologi-nusantara.git
cd hidrologi-nusantara
git checkout apk-android
export CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... KUNCI_CADANGAN=...
node tools/cadangan/salinan.mjs daftar
node tools/cadangan/salinan.mjs lihat 2027-01-02
node tools/cadangan/salinan.mjs pulihkan 2027-01-02 --uid <uid>
```

Perintah **pulihkan** tanpa `--jalankan` hanya menghitung. Dengan `--jalankan` ia menimpa data dan butuh `FIREBASE_SA_TULIS` (nama berkas atau isi JSON akun layanan penulis).

Untuk menyimpan isi cadangan sebagai berkas JSON biasa: ambil salinan dengan wrangler (`npx wrangler kv key get --remote --namespace-id <id> "cadangan/2027-01-02" > cadangan.bin`), lalu `node tools/cadangan/buka.mjs cadangan.bin --keluar cadangan.json`. Berkas JSON itu tidak terkunci, jadi simpan baik-baik dan hapus sesudah dipakai.

# 12. Tempat kode dan uji

- Kode cadangan: `tools/cadangan/` dan `server/cadangan-worker/` di repo utama.
- Contoh berkas repo cadangan: `tools/cadangan/repo-cadangan/`.
- Uji: `node tools/uji/uji_cadangan.mjs` (emulator Firestore dan API Cloudflare tiruan) dan bagian 5 di `tools/uji/uji_pemakaian_cloud.js` (kartu Panel admin).
