# Cadangan Hidrologi Nusantara

Repo private ini hanya menjalankan cadangan malam data Firestore aplikasi Hidrologi Nusantara.
Kodenya ada di repo publik `galihTejaM/hidrologi-nusantara` (`tools/cadangan`); repo ini hanya berisi jadwal dan rahasia.

- **Cadangan malam** (`.github/workflows/cadangan-malam.yml`): setiap malam 02.00 WIT, 14 salinan terkunci disimpan di Cloudflare Workers KV.
- **Lihat dan pulihkan cadangan** (`.github/workflows/pulihkan.yml`): dijalankan sendiri dari tab Actions.

Panduan lengkap: `docs/panduan-cadangan.md` di repo publik (juga tersedia sebagai PDF).
