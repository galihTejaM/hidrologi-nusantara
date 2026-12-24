// Server perantara hujan GPM IMERG 30 menit (Cloudflare Workers).
// Alur: aplikasi -> POST /hujan (token login Firebase) -> periksa token, blokir, dan kuota -> layanan deret waktu NASA Giovanni -> laju hujan tiap 30 menit.
// Token NASA Earthdata hanya ada di rahasia Worker EARTHDATA_TOKEN, tidak pernah ke HP dan tidak ditulis di log.
// Permintaan: {titik:[[lintang,bujur],…] (≤ 10), mulai, selesai} (ISO UTC, ≤ 11 hari).
// segar:true = ambil lagi dari NASA walau ada di simpanan sementara server. Dengan alir:true jawabannya berbaris: {selesai,jumlah} tiap titik terbaca, lalu satu baris jawaban atau {galat}.
// GET /medan = potongan berkas elevasi Copernicus GLO-30 (src/medan.js), dengan pemeriksaan login dan blokir yang sama.
// Jawaban: {versi:"final"|"late", titik:[[mm/jam atau null tiap 30 menit],…]}; indeks 0 = mulai.
import { pakaiJatah, terblokir } from "../../bersama/pengaman.js";
export { PenghitungKuota } from "../../bersama/pengaman.js";
import { bacaMedan, ambilMedan } from "./medan.js";

const CORS = {
  "Access-Control-Allow-Origin": "*", // aman: tidak memakai cookie, setiap permintaan wajib membawa token login
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
};
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...CORS } });
const LAYANAN = "https://api.giovanni.earthdata.nasa.gov/timeseries";
const LANGKAH = 30 * 60e3, MAKS_TITIK = 10, MAKS_LANGKAH = 11 * 48;

// ---------- token login Firebase (cara yang sama dengan server/asisten-worker) ----------
const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
let JWK = { sampai: 0, kunci: [] };
async function kunciGoogle() {
  if (Date.now() < JWK.sampai) return JWK.kunci;
  const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
  if (!r.ok) throw new Error("kunci Google tidak terbaca");
  const umur = parseInt((/max-age=(\d+)/.exec(r.headers.get("Cache-Control") || "") || [])[1] || "3600", 10);
  JWK = { sampai: Date.now() + umur * 1000, kunci: (await r.json()).keys || [] };
  return JWK.kunci;
}
async function periksaToken(token, projectId) {
  const [h, p, s] = String(token || "").split(".");
  if (!h || !p || !s) return null;
  const head = JSON.parse(new TextDecoder().decode(b64url(h))), isi = JSON.parse(new TextDecoder().decode(b64url(p)));
  if (head.alg !== "RS256") return null;
  const jwk = (await kunciGoogle()).find((k) => k.kid === head.kid);
  if (!jwk) return null;
  const kunci = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const sah = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", kunci, b64url(s), new TextEncoder().encode(h + "." + p));
  const now = Math.floor(Date.now() / 1000);
  if (!sah || isi.aud !== projectId || isi.iss !== "https://securetoken.google.com/" + projectId) return null;
  if (!(isi.exp > now) || !(isi.iat <= now + 60) || !isi.sub || isi.email_verified !== true) return null;
  return isi.sub;
}

// ---------- kuota harian per akun ----------
const pakaiKuota = (env, uid) => pakaiJatah(env, "akun:" + uid, parseInt(env.KUOTA_HARIAN || "40", 10), true);
const kuotaMedan = (env, uid) => pakaiJatah(env, "medan:" + uid, parseInt(env.KUOTA_MEDAN || "400", 10), true);

// ---------- pemeriksaan permintaan ----------
export function baca(d) {
  const T = d && d.titik, a = Date.parse(d && d.mulai), b = Date.parse(d && d.selesai);
  if (!Array.isArray(T) || !T.length || T.length > MAKS_TITIK) return null;
  // Indonesia dengan sedikit pinggiran
  if (!T.every((t) => Array.isArray(t) && Number.isFinite(t[0]) && Number.isFinite(t[1]) && t[0] >= -12 && t[0] <= 7 && t[1] >= 94 && t[1] <= 142)) return null;
  const n = (b - a) / LANGKAH;
  if (!Number.isInteger(n) || n < 1 || n > MAKS_LANGKAH || a % LANGKAH || a < Date.UTC(1998, 0, 1) || b > Date.now()) return null;
  return { titik: T.map((t) => [+t[0].toFixed(4), +t[1].toFixed(4)]), a, b, n, alir: d.alir === true, segar: d.segar === true };
}

// Teks Giovanni: baris metadata "kunci,nilai", lalu baris "waktu,nilai". Nilai kosong (undef) atau negatif = null.
export function urai(teks, a, n) {
  const v = new Array(n).fill(null);
  let kosong = NaN, ada = 0;
  for (const baris of teks.split(/\r?\n/)) {
    const m = /^"?(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d(?::\d\d)?)(?:\.\d+)?Z?"?\s*,\s*([^,\s]+)/.exec(baris);
    if (!m) { const u = /^(?:undef|_?FillValue)\s*[,=]\s*(\S+)/i.exec(baris); if (u) kosong = parseFloat(u[1]); continue; }
    const i = Math.floor((Date.parse(`${m[1]}T${m[2]}Z`) - a) / LANGKAH), x = parseFloat(m[3]);
    if (i < 0 || i >= n) continue;
    ada++;
    if (Number.isFinite(x) && x >= 0 && x !== kosong) v[i] = +x.toFixed(3);
  }
  return ada ? v : null;
}

async function ambilTitik(env, ctx, produk, [lat, lon], q) {
  const iso = (t) => new Date(t).toISOString().slice(0, 19), u = new URL(LAYANAN);
  u.searchParams.set("data", produk);
  u.searchParams.set("location", `[${lat},${lon}]`);
  u.searchParams.set("time", `${iso(q.a)}/${iso(q.b - 1000)}`);
  const tembolok = globalThis.caches && caches.default, kunci = new Request(u.toString());
  const lama = tembolok && !q.segar && (await tembolok.match(kunci));
  if (lama) return lama.json();
  const r = await fetch(u, { headers: { Authorization: "Bearer " + env.EARTHDATA_TOKEN }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error("NASA " + r.status);
  const v = urai(await r.text(), q.a, q.n);
  if (!v) throw new Error("jawaban NASA tidak terbaca");
  // versi Final tidak berubah; deret yang belum lengkap tidak disimpan
  if (tembolok && v.every((x) => x !== null)) ctx.waitUntil(tembolok.put(kunci, new Response(JSON.stringify(v), { headers: { "Cache-Control": `max-age=${produk === env.PRODUK_FINAL ? 2592000 : 21600}` } })));
  return v;
}

export default {
  async fetch(req, env, ctx) {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    const url = new URL(req.url), medan = req.method === "GET" && url.pathname === "/medan";
    if (!medan && (req.method !== "POST" || url.pathname !== "/hujan")) return json({ galat: "Tidak ditemukan" }, 404);
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    let uid = null;
    try { uid = await periksaToken(token, env.FIREBASE_PROJECT_ID); } catch (_) {}
    if (!uid) return json({ galat: "Masuk ke akun dulu." }, 401);
    if (await terblokir(env, uid, token)) return json({ galat: "Akun Anda diblokir" }, 403);
    if (medan) {
      const m = bacaMedan(url.searchParams);
      if (!m) return json({ galat: "Permintaan tidak valid" }, 400);
      if (!(await kuotaMedan(env, uid))) return json({ galat: "Kuota harian habis" }, 429);
      return ambilMedan(m, ctx, CORS).catch((e) => { console.error("medan:", e.message); return json({ galat: "Elevasi belum bisa diambil" }, 502); });
    }
    let q = null;
    try { q = baca(await req.json()); } catch (_) {}
    if (!q) return json({ galat: "Permintaan tidak valid" }, 400);
    if (!env.EARTHDATA_TOKEN) return json({ galat: "Token NASA belum dipasang" }, 503);
    if (!(await pakaiKuota(env, uid))) return json({ galat: "Kuota harian habis" }, 429);
    // satu kejadian memakai satu versi: Final bila seluruhnya sudah terbit, selain itu Late
    const versi = q.b <= Date.parse(env.AKHIR_FINAL) ? "final" : "late", produk = versi === "final" ? env.PRODUK_FINAL : env.PRODUK_LATE;
    const ambil = async (maju) => {
      let i = 0;
      return { versi, titik: await Promise.all(q.titik.map(async (t) => { const v = await ambilTitik(env, ctx, produk, t, q); maju(++i); return v; })) };
    };
    const gagal = (e) => { console.error("hujan:", e.message); return { galat: "Hujan GPM belum bisa diambil" }; };
    if (!q.alir) return ambil(() => {}).then((o) => json(o), (e) => json(gagal(e), 502));
    const { readable, writable } = new TransformStream(), w = writable.getWriter(), teks = new TextEncoder();
    const baris = (o) => w.write(teks.encode(JSON.stringify(o) + "\n")).catch(() => {}); // pemakai menutup kartu: tulisan diabaikan
    ctx.waitUntil((async () => {
      baris({ selesai: 0, jumlah: q.titik.length });
      await baris(await ambil((i) => baris({ selesai: i, jumlah: q.titik.length })).catch(gagal));
      await w.close().catch(() => {});
    })());
    return new Response(readable, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", ...CORS } });
  },
};
