// Pengaman yang dipakai bersama server/asisten-worker dan server/hujan-worker:
// penghitung kuota yang tidak bisa ditembus permintaan serentak, dan pemeriksaan akun terblokir.

// ---------- penghitung kuota harian (Durable Object SQLite, tersedia di paket gratis Cloudflare) ----------
// Satu objek melayani semua permintaan. Baca dan tulis di jatah() berjalan tanpa jeda (SQL sinkron), sehingga 60 permintaan
// bersamaan tetap dihitung satu per satu. Penyimpanan KV yang dipakai sebelumnya baca-lalu-tulis: hitungannya bisa tertinggal.
export class PenghitungKuota {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS hitung (hari TEXT, kunci TEXT, n INTEGER NOT NULL, PRIMARY KEY (hari, kunci)) WITHOUT ROWID");
    this.hari = "";
  }
  // true = masih ada jatah, dan satu jatah langsung dipakai. Permintaan yang ditolak tidak menulis apa pun.
  jatah(hari, kunci, batas) {
    if (hari !== this.hari) { this.sql.exec("DELETE FROM hitung WHERE hari < ?", hari); this.hari = hari; }
    const n = this.sql.exec("SELECT n FROM hitung WHERE hari = ? AND kunci = ?", hari, kunci).toArray()[0]?.n || 0;
    if (n >= batas) return false;
    this.sql.exec("INSERT INTO hitung VALUES (?, ?, 1) ON CONFLICT (hari, kunci) DO UPDATE SET n = n + 1", hari, kunci);
    return true;
  }
  async fetch(req) {
    const { kunci, batas } = await req.json();
    return Response.json({ boleh: this.jatah(new Date().toISOString().slice(0, 10), kunci, batas) });
  }
}

// Memakai satu jatah milik kunci. bilaGagal = jawaban bila penghitung tidak bisa dihubungi.
export async function pakaiJatah(env, kunci, batas, bilaGagal) {
  try {
    const p = env.PENGHITUNG.get(env.PENGHITUNG.idFromName("kuota"));
    const r = await p.fetch("https://penghitung/", { method: "POST", body: JSON.stringify({ kunci, batas }) });
    return (await r.json()).boleh === true;
  } catch (e) {
    console.error("penghitung kuota:", e && e.message);
    return bilaGagal;
  }
}

// ---------- akun diblokir superadmin: dokumen Firestore blokir/{uid} ----------
// Dibaca dengan token login pemilik akun sendiri (firestore.rules mengizinkan pemilik membaca blokirnya).
// Hanya jawaban 200 yang berarti diblokir; 404 = tidak diblokir. Firestore terganggu tidak ikut mematikan layanan.
export async function terblokir(env, uid, token) {
  try {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/blokir/${encodeURIComponent(uid)}`,
      { headers: { Authorization: "Bearer " + token }, signal: AbortSignal.timeout(4000) });
    if (r.status !== 200 && r.status !== 404) console.warn("blokir tidak terbaca:", r.status);
    return r.status === 200;
  } catch (e) {
    console.warn("blokir tidak terbaca:", e && e.message);
    return false;
  }
}
