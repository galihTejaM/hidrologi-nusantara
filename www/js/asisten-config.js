// ===== Setelan Asisten AI =====
// Kosong = Asisten AI tampil sebagai "Segera hadir" (tidak memanggil layanan apa pun).
// Untuk mengaktifkan: isi alamat server perantara (lihat server/asisten-worker/README.md), misalnya
//   server:'https://asisten-hidrologi.<akun>.workers.dev'
// JANGAN menaruh kunci API Claude di sini: berkas ini ikut masuk APK dan bisa dibaca siapa saja.
// uji:true  = server memakai AI gratis (Gemini / Workers AI): keterangan "Mode uji coba · AI gratis" + peringatan data pribadi
// uji:false = server sudah memakai Claude, keterangan "Didukung Claude dari Anthropic"
window.HIDRO_ASISTEN={server:'https://asisten-hidrologi.galih-teja121993.workers.dev',uji:true};
