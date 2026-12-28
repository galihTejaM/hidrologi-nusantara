# Membangun APK dan menjalankan uji di komputer sendiri

Cara ini tidak memakai GitHub Actions, jadi tidak ada menit atau biaya GitHub. Semua alatnya gratis.

**Perlu komputer** (Windows, Linux, atau Mac) dengan RAM minimal 8 GB, ruang kosong sekitar 10 GB, dan internet.
HP Android tidak bisa dipakai untuk membangun APK. Bila hanya ada HP, minta Claude menjalankan perintah yang sama di
sesi Claude, lalu unduh APK yang dikirim.

## Bagian A. Persiapan (cukup sekali)

### Windows

1. Pasang **Git** dari https://git-scm.com/download/win (klik Next sampai selesai).
2. Pasang **Node.js 22 (LTS)** dari https://nodejs.org.
3. Pasang **JDK 21 (Temurin)** dari https://adoptium.net. Saat memasang, aktifkan pilihan **Set JAVA_HOME variable**.
4. Pasang **Android Studio** dari https://developer.android.com/studio, lalu buka sekali sampai unduhan awalnya selesai.
5. Di Android Studio buka **More Actions > SDK Manager**:
   - tab **SDK Platforms**: centang **Android API 36**;
   - tab **SDK Tools**: centang **Show Package Details**, lalu centang **Android SDK Build-Tools 35.0.0**;
   - klik **Apply** dan setujui lisensinya.
6. Untuk uji saja: pasang **Python 3** dari Microsoft Store (supaya perintah `python3` tersedia).

### Linux (Ubuntu)

1. Pasang Git, JDK 21, dan Python: `sudo apt install git openjdk-21-jdk python3-pip`
2. Pasang **Node.js 22** dari https://nodejs.org.
3. Pasang Android Studio dan lakukan langkah 4–5 di atas. Bila SDK tidak berada di `~/Android/Sdk`, isi `ANDROID_HOME` dengan letaknya.

## Bagian B. Mengambil kode

Buka **PowerShell** (Windows) atau **Terminal** (Linux), lalu ketik satu per satu:

```
git clone -b apk-android https://github.com/galihTejaM/hidrologi-nusantara.git
cd hidrologi-nusantara
npm run bangun:cek
```

Repositori ini publik, jadi tidak perlu masuk akun. Perintah terakhir memeriksa kelengkapan komputer:
tanda ✓ berarti siap, tanda ✗ berarti perlu dipasang dulu.

Bila PowerShell menolak dengan pesan "running scripts is disabled", tulis `npm.cmd` sebagai pengganti `npm`.

## Bagian C. Membangun APK

```
npm run bangun:apk
```

Yang pertama lebih lama karena mengunduh banyak berkas; berikutnya lebih cepat. Hasilnya ada di folder `bangun-lokal`,
misalnya `hidrologi-nusantara-ver0.4.54-lokal.apk`.

- **Kunci tanda tangan resmi tidak ada di repositori.** Tanpa kunci itu, APK hanya untuk percobaan: aplikasi resmi harus dicopot dulu,
  dan Masuk dengan Google tidak jalan. Pemilik kunci mengisi `KUNCI_APK_BERKAS` dengan letak berkas kuncinya sebelum membangun.
- **Tanda percobaan.** APK lokal bernama "Percobaan Hidrologi" di HP dan menampilkan "Versi percobaan" saat dibuka.
- **Nomor versi** mengikuti versi resmi terakhir, sehingga APK berkunci resmi bisa menimpa aplikasi yang ada tanpa menghapusnya.
  Bila website tidak terjangkau, tulis nomor build sendiri: `npm run bangun:apk -- --build 354`.
- **Tidak ada yang terbit.** APK hanya tersimpan di komputer; rilis publik dan website tidak berubah.
- Berkas kode tidak berubah, karena build dikerjakan pada salinan di `bangun-lokal/kerja`.

Memasang di HP: kirim APK ke HP (kabel USB atau Google Drive), ketuk berkasnya, lalu izinkan pemasangan dari sumber tersebut.

## Bagian D. Menjalankan uji

Sekali saja:

```
npm run uji:pasang
python3 -m pip install openpyxl
```

Di Linux, bila browser uji gagal dibuka, jalankan `npx playwright install-deps chromium`.
Di Ubuntu, bila pip menolak, pakai `sudo apt install python3-openpyxl`.

Setiap kali menguji:

```
npm test
```

Lamanya sekitar 7 menit. Hasil yang benar berakhir dengan `Pagar uji: 16 dari 16 lulus`.

## Bila gagal

| Pesan | Yang dilakukan |
|---|---|
| Lengkapi yang bertanda ✗ dulu | Pasang bagian yang disebut, tutup lalu buka lagi PowerShell/Terminal |
| JDK 21 ✗ padahal sudah dipasang | `JAVA_HOME` masih menunjuk versi lain; pasang ulang Temurin 21 dengan pilihan **Set JAVA_HOME variable** |
| Received status code 429 atau unduhan terputus | Server unduhan sedang sibuk; tunggu beberapa menit lalu ulangi perintahnya |
| SheetJS gagal diunduh | Periksa internet; situs `cdn.sheetjs.com` harus bisa dibuka |
| License not accepted | Buka SDK Manager di Android Studio, klik **Apply**, lalu setujui lisensi |
| Aplikasi tidak terpasang (di HP) | Versi di HP lebih baru dari APK lokal; bangun ulang dengan `--build` senilai nomor build di HP |

## Yang tidak digantikan build lokal

Menerbitkan APK resmi, memperbarui website, dan memasang aturan Firestore tetap lewat `.github/workflows/apk.yml`.
