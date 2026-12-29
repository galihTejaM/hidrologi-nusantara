// Konfigurasi web Firebase (Project settings > General > Your apps > Web app "hidrologi").
// Nilai ini bukan rahasia: keamanan data diatur oleh firestore.rules.
// Ganti dengan null untuk menjalankan aplikasi tanpa login (proyek hanya tersimpan di perangkat).
// Akun penyusun aplikasi untuk tombol "Chat penyusun" di Tentang aplikasi (ID akun dari layar Profil).
window.HIDRO_PENYUSUN = { uid: "ZIp9P7VxHJXraPC9Xl5mgk6aBaw2", nama: "Galih Teja Mukti" };
// Alamat resmi website (tombol "Buka versi website" di APK), domain kustom di Firebase Hosting. Ganti di sini bila alamat berubah.
// Pemeriksa pembaruan (updater.js) dan ubin CN (cn-otomatis.js) sengaja tetap memakai aplikasi-hidrologi.web.app.
window.HIDRO_WEB_URL = "https://hidrologinusantara.my.id";
window.HIDRO_FIREBASE = {
  apiKey: "AIzaSyCTmPuY6oKREJn2vRUM7xrLy3co7Yvb83c",
  authDomain: "aplikasi-hidrologi.firebaseapp.com",
  projectId: "aplikasi-hidrologi",
  storageBucket: "aplikasi-hidrologi.firebasestorage.app",
  messagingSenderId: "962404497832",
  appId: "1:962404497832:web:9c1bf5d3d9c0c78823059d"
};
// Masuk dengan Google: Web client ID (Firebase Console > Authentication > Google > Web SDK configuration).
// Bukan rahasia. Android juga butuh SHA-1 kunci APK terdaftar di Project settings > aplikasi Android.
window.HIDRO_GOOGLE = { webClientId: "962404497832-d41h9ecf87bopqmuqdj22hj71ubfgfor.apps.googleusercontent.com" };
// Firebase App Check (reCAPTCHA Enterprise, gratis sampai 10.000 penilaian/bulan). Kunci situs bukan rahasia.
// Kosong = App Check tidak dipakai. Isi dengan "ID kunci" dari Google Cloud > Security > reCAPTCHA.
window.HIDRO_APPCHECK = { siteKey: "6Lf9aUcuAAAAAOcDCUVQ3mc-Jtjjbr47GEjSvIBL" };
