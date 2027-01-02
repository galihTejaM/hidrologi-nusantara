# Build, rilis, dan build lokal

Pindahan dari AGENTS.md (2 Jan 2027), isi catatan tidak diubah. Aturan umum, angka kunci, dan tabel kartu: [AGENTS.md](../../AGENTS.md).

**Wajib dibaca** sebelum menyentuh `.github/workflows/`, `android/`, `tools/bangun/`, kunci tanda tangan, versi, atau Hosting.

### Build dan rilis (`.github/workflows/apk.yml`)
1. Jalan pada **push ke cabang mana pun**: `npm ci` → pasang SheetJS 0.20.3 dari cdn.sheetjs.com (npm 0.18.5 kena CVE) →
   tulis `www/version.json` → `tools/bangun/buat_manifest.js` → `npx cap sync android` → `./gradlew assembleRelease` (gagal bila debuggable).
2. Nomor build = nomor run + 370 (melanjutkan repo lama). Versi dari nomor build: M = build/100 + 1, P = build % 100; sampai build 899 `0.M.P`, mulai build 900 `1.(M-10).P` (0.10.53 menjadi 1.0.53 atas persetujuan pengguna 1 Jan 2027). Angka depan (1 ke 2) hanya diubah atas permintaan pengguna. Nama berkas `hidrologi-nusantara-ver<versi>.apk`. versionCode = nomor build.
3. Repo ini publik: APK percobaan hanya menjadi artefak build 3 hari, tidak pernah menjadi rilis.
4. **Hanya `apk-android` / `main`**: APK ke repo publik `galihTejaM/analisa-hidrologi-rilis` (secret `RILIS_TOKEN`, simpan 5 rilis),
   deploy website resmi + `version.json` (berisi url APK; dibaca pemberi tahu pembaruan di APK) + coba deploy `firestore:rules`.
5. Cabang lain (PR): hanya website **pratinjau 14 hari** (alamat di Summary Actions). Tidak boleh terbit ke rilis publik.
   Build satu cabang berjalan **bergiliran** (`concurrency`, tidak dibatalkan), dan sebelum rilis APK dan website build memeriksa
   commitnya masih ujung cabang (`git ls-remote`); bila cabang sudah maju, rilis dan website dilewati (APK tetap artefak). Versi
   `firebase-tools` dikunci (naikkan dengan sengaja). Ketiganya dijaga `cek_statis` (kejadian 30 Des 2026: website mundur ±20 menit).
6. Deploy rules otomatis biasanya **gagal izin** (akun layanan hanya punya izin Hosting): setiap perubahan `firestore.rules`
   harus **ditempel manual** oleh pemilik di Firebase Console > Firestore > Rules. Sebutkan ini di laporan PR.
7. APK tidak boleh di Hosting (Spark melarang executable); APK diunduh dari rilis GitHub.
8. **Anti-mod APK:** saat dibuka, APK mencocokkan sertifikat tanda tangannya dengan sidik yang dicatat gradle dari kunci build (di HP, tanpa internet). Beda = layar
   "bukan versi resmi" dan aplikasi web tidak dimuat; gagal baca = tetap terbuka. Hanya mati di APK tanpa `KUNCI_APK_BERKAS`. `APK_RESMI=1` hanya di cabang utama;
   lainnya bernama "Percobaan Hidrologi" dan menampilkan "Versi percobaan". `apk.yml` berhenti bila sidik resmi tidak ada di APK. Bila nanti memakai Play App Signing,
   sidik kunci Google harus ditambahkan. Diuji di emulator Android 7 dan 14 oleh `uji-anti-mod.yml` (`tools/uji/uji_anti_mod_apk.js`).

### Build lokal
- **Build lokal** (`tools/bangun/apk_lokal.js`, panduan pengguna `docs/BUILD-LOKAL.md`): langkahnya sama dengan `apk.yml` sampai APK jadi, dikerjakan pada
  salinan di `bangun-lokal/kerja` (tidak masuk git). Nomor build = versi resmi terakhir, versi berakhiran `-lokal`. Butuh JDK 21, SDK Platform 36, Build-Tools 35.0.0.
  Kunci resmi lewat `KUNCI_APK_BERKAS`; tanpa itu APK hanya percobaan. Tidak boleh ditambah perintah terbit atau token. Bila `apk.yml`, `uji.yml`, atau versi SDK
  berubah, ubah skrip ini juga; `node tools/uji/uji_bangun_lokal.js` memeriksanya. Di lingkungan awan: izinkan `dl.google.com` dan `cdn.sheetjs.com`,
  dan isi `NODE_USE_ENV_PROXY=1` bila internet lewat proxy.
