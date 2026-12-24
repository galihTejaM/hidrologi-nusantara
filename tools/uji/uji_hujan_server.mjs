// Uji server hujan GPM IMERG (server/hujan-worker) tanpa jaringan: token Firebase, KV, dan layanan NASA ditiru.
// Bentuk jawaban NASA mengikuti pembaca pvlib (metadata "kunci,nilai", baris kosong, lalu waktu,Data).
// Jalankan: node tools/uji/uji_hujan_server.mjs
import { penghitung } from "./tiruan_penghitung.mjs";
import { webcrypto as crypto } from "node:crypto";
const { default: worker, baca, urai } = await import(new URL("../../server/hujan-worker/src/index.js", import.meta.url));
let lulus = 0, gagal = 0;
const cek = (n, ok, info = "") => { ok ? lulus++ : gagal++; console.log(`  ${ok ? "✓" : "✗"} ${n} ${ok ? "" : JSON.stringify(info)}`); };
const PROJ = "aplikasi-hidrologi", b64 = (b) => Buffer.from(b).toString("base64url");
const kunci = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", kunci.publicKey)), kid: "k1" };
async function token(isi = {}) {
  const now = Math.floor(Date.now() / 1000), h = b64(JSON.stringify({ alg: "RS256", kid: "k1" }));
  const p = b64(JSON.stringify({ aud: PROJ, iss: "https://securetoken.google.com/" + PROJ, sub: "u1", iat: now, exp: now + 3600, email_verified: true, ...isi }));
  return `${h}.${p}.${b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", kunci.privateKey, new TextEncoder().encode(h + "." + p)))}`;
}
let nasa = "ok", minta = [], aws = [], awsRusak = false, blokir = 404;
globalThis.fetch = async (url, o = {}) => {
  url = new URL(String(url));
  if (url.hostname === "www.googleapis.com") return Response.json({ keys: [jwk] });
  if (url.hostname === "firestore.googleapis.com") return new Response("{}", { status: blokir });
  if (/amazonaws\.com$/.test(url.hostname)) { aws.push([url.href, o.headers.Range, !!o.headers.Authorization]); return /S11_00_E100/.test(url.href) ? new Response("x", { status: 404 }) : awsRusak ? new Response("x", { status: 500 }) : new Response(new Uint8Array([1, 2, 3]), { status: 206 }); }
  if (url.hostname !== "api.giovanni.earthdata.nasa.gov") throw new Error("alamat tak dikenal " + url);
  minta.push({ data: url.searchParams.get("data"), loc: url.searchParams.get("location"), time: url.searchParams.get("time"), auth: o.headers.Authorization });
  if (nasa !== "ok") return new Response(nasa === "teks" ? "<html>masuk</html>" : "x", { status: nasa === "teks" ? 200 : 401 });
  const [a, b] = url.searchParams.get("time").split("/").map((s) => Date.parse(s + "Z")), L = ["prod_name,IMERG", "undef,-9999.9", "lat,-3.45", "", "time,Data"];
  for (let t = a, i = 0; t <= b; t += 18e5, i++) L.push(`${new Date(t).toISOString().slice(0, 19)},${i === 2 ? "-9999.9" : i * 0.5}`);
  return new Response(L.join("\n"));
};
const env = () => ({ FIREBASE_PROJECT_ID: PROJ, EARTHDATA_TOKEN: "RAHASIA", PRODUK_FINAL: "GPM_3IMERGHH_07_precipitation", PRODUK_LATE: "GPM_3IMERGHHL_07_precipitation", AKHIR_FINAL: "2025-10-01T00:00:00Z", KUOTA_HARIAN: "2", PENGHITUNG: penghitung() });
const kirim = async (e, isi, tok, jalur = "/hujan", method = "POST") => { const r = await worker.fetch(new Request("https://x" + jalur, { method, headers: tok ? { Authorization: "Bearer " + tok } : {}, body: method === "POST" ? JSON.stringify(isi) : undefined }), e, { waitUntil() {} }); return { s: r.status, d: await r.text(), h: r.headers }; };
const isi = { titik: [[-3.45, 126.65], [-3.55, 126.75]], mulai: "2012-07-26T15:00:00.000Z", selesai: "2012-07-27T15:00:00.000Z" }, tok = await token();

let e = env(), r = await kirim(e, isi, tok), d = JSON.parse(r.d);
cek("dua titik, 48 nilai tiap titik, versi Final", r.s === 200 && d.versi === "final" && d.titik.length === 2 && d.titik.every((v) => v.length === 48), d);
cek("nilai per 30 menit sesuai, data kosong = null", d.titik[0][1] === 0.5 && d.titik[0][2] === null && d.titik[0][47] === 23.5, d.titik[0]);
cek("permintaan ke NASA: produk, lokasi, waktu UTC, token", minta[0].data === "GPM_3IMERGHH_07_precipitation" && minta[0].loc === "[-3.45,126.65]" && minta[0].time === "2012-07-26T15:00:00/2012-07-27T14:59:59" && minta[0].auth === "Bearer RAHASIA", minta[0]);
cek("token NASA tidak ada di jawaban", !r.d.includes("RAHASIA"));
r = await kirim(e, isi, tok); r = await kirim(e, isi, tok);
cek("kuota harian: permintaan ketiga ditolak 429", r.s === 429, r);
{ const e = env(), n0 = minta.length, h = await Promise.all(Array.from({ length: 12 }, () => kirim(e, isi, tok)));
  cek("12 permintaan serentak, kuota 2: hanya 2 sampai ke NASA", h.filter((x) => x.s === 200).length === 2 && h.filter((x) => x.s === 429).length === 10 && minta.length - n0 === 4, h.map((x) => x.s).join()); }
{ blokir = 200; const n0 = minta.length; r = await kirim(env(), isi, tok); cek("akun terblokir 403, NASA tidak dihubungi", r.s === 403 && minta.length === n0, r); blokir = 404; }
for (const [n, a, b, v] of [["melewati akhir Final", "2025-09-30T15:00:00Z", "2025-10-01T15:00:00Z", "late"], ["tepat di akhir Final", "2025-09-30T00:00:00Z", "2025-10-01T00:00:00Z", "final"]]) { r = await kirim(env(), { ...isi, mulai: a, selesai: b }, tok); cek(`${n}: ${v}`, JSON.parse(r.d).versi === v && minta.at(-1).data.includes(v === "late" ? "HHL" : "HH_"), r); }
cek("tanpa token login 401", (await kirim(env(), isi)).s === 401);
cek("email belum terverifikasi 401", (await kirim(env(), isi, await token({ email_verified: false }))).s === 401);
cek("proyek lain dan token kedaluwarsa 401", (await kirim(env(), isi, await token({ aud: "lain" }))).s === 401 && (await kirim(env(), isi, await token({ exp: 1 }))).s === 401);
cek("tanda tangan diubah 401", (await kirim(env(), isi, tok.slice(0, -6) + "AAAAAA")).s === 401);
{ const S = new Map(); globalThis.caches = { default: { match: async (k) => S.get(k.url)?.clone(), put: async (k, v) => void S.set(k.url, v) } }; const u = { ...isi, titik: [[-3.45, 126.65]] }, n0 = minta.length, f0 = globalThis.fetch;
  globalThis.fetch = async (x, o) => { const j = await f0(x, o); return String(x).includes("giovanni") ? new Response((await j.text()).replace("-9999.9\n2012-07-26T16:30", "1\n2012-07-26T16:30")) : j; };
  await kirim(env(), u, tok); await kirim(env(), u, tok); const n1 = minta.length; await kirim(env(), { ...u, segar: true }, tok);
  cek("simpanan server dipakai ulang; segar:true mengambil lagi dari NASA", n1 === n0 + 1 && minta.length === n1 + 1, [n0, n1, minta.length]); delete globalThis.caches; globalThis.fetch = f0; }
const N = minta.length;
for (const [n, x] of [["11 titik", { titik: Array(11).fill([-3, 126]) }], ["di luar Indonesia", { titik: [[40, 10]] }], ["teks sebagai titik", { titik: [["-3", "126"]] }], ["lebih dari 11 hari", { selesai: "2012-08-20T15:00:00Z" }], ["terbalik", { selesai: "2012-07-01T00:00:00Z" }], ["sebelum 1998", { mulai: "1997-12-30T00:00:00Z", selesai: "1997-12-31T00:00:00Z" }], ["masa depan", { mulai: "2099-01-01T00:00:00Z", selesai: "2099-01-02T00:00:00Z" }], ["bukan kelipatan 30 menit", { mulai: "2012-07-26T15:10:00Z", selesai: "2012-07-27T15:10:00Z" }]]) cek(`ditolak 400: ${n}`, (await kirim(env(), { ...isi, ...x }, tok)).s === 400);
cek("permintaan salah tidak sampai ke NASA", minta.length === N);
r = await kirim(env(), { ...isi, alir: true }, tok); { const B = r.d.trim().split("\n").map((x) => JSON.parse(x)); cek("alir: kemajuan 0, 1, 2 dari 2 titik, lalu hujan yang sama", B.slice(0, 3).map((x) => x.selesai + "/" + x.jumlah).join() === "0/2,1/2,2/2" && JSON.stringify(B[3]) === JSON.stringify(d), B.slice(0, 3)); }
nasa = "401"; r = await kirim(env(), { ...isi, alir: true }, tok); cek("alir: NASA menolak = baris galat tanpa rincian", /"galat"/.test(r.d) && !/titik|NASA|RAHASIA/.test(r.d.split("\n").slice(-2)[0]), r.d);
nasa = "401"; r = await kirim(env(), isi, tok); cek("NASA menolak: 502 tanpa rincian", r.s === 502 && !/NASA|RAHASIA/.test(r.d), r);
nasa = "teks"; r = await kirim(env(), isi, tok); cek("jawaban NASA bukan data: 502, bukan hujan nol", r.s === 502, r); nasa = "ok";
r = await kirim({ ...env(), EARTHDATA_TOKEN: "" }, isi, tok); cek("token NASA belum dipasang: 503", r.s === 503, r);
cek("alamat lain 404, OPTIONS diizinkan", (await kirim(env(), isi, tok, "/lain")).s === 404 && (await kirim(env(), null, "", "/hujan", "OPTIONS")).h.get("Access-Control-Allow-Origin") === "*");
const a = Date.UTC(2020, 0, 1); cek("urai: waktu di tengah selang (15 menit) masuk ke selang yang benar", urai("undef=-1\n2020-01-01 00:15:00,1\n2020-01-01 00:45:00,2", a, 3).join() === "1,2,", urai("2020-01-01 00:15:00,1", a, 3));
cek("baca: koordinat dibulatkan 4 angka", baca({ ...isi, titik: [[-3.123456, 126.7]] }).titik[0][0] === -3.1235);
{ // rute /medan: potongan elevasi GLO-30 dan tutupan lahan WorldCover untuk genangan 2D
  const m = (q, e = env(), t = tok) => kirim(e, null, t, "/medan?" + q, "GET"), U = "ubin=S04E126&a=100&n=50"; aws.length = 0;
  let r = await m(U);
  cek("medan: potongan byte ubin GLO-30 yang diminta, token pengguna tidak ikut ke AWS", r.s === 200 && r.d.length === 3 && aws[0][0].endsWith("/Copernicus_DSM_COG_10_S04_00_E126_00_DEM/Copernicus_DSM_COG_10_S04_00_E126_00_DEM.tif") && aws[0][1] === "bytes=100-149" && !aws[0][2] && r.h.get("Access-Control-Allow-Origin") === "*", [r, aws]);
  r = await m("ubin=S06E126&a=0&n=9&isi=lahan"); cek("medan: ubin tutupan lahan WorldCover 2021", r.s === 200 && aws[1][0].endsWith("/v200/2021/map/ESA_WorldCover_10m_2021_v200_S06E126_Map.tif"), aws[1]);
  cek("medan: ubin yang tidak ada = laut (204)", (await m("ubin=S11E100&a=0&n=9")).s === 204);
  const n0 = aws.length, S = {};
  for (const q of ["ubin=S13E126&a=0&n=9", "ubin=N08E126&a=0&n=9", "ubin=S04E150&a=0&n=9", "ubin=S04E126/../x&a=0&n=9", "ubin=S04E126&a=-1&n=9", "ubin=S04E126&a=0&n=0", "ubin=S04E126&a=0&n=9999999", "ubin=S04E126&a=0", "ubin=S04E126&a=0&n=9&isi=lahan", "ubin=S00E110&a=0&n=9"]) S[q] = (await m(q)).s;
  cek("medan: di luar Indonesia, alamat lain, potongan terlalu besar, dan isian salah ditolak 400", Object.values(S).every((x) => x === 400), S);
  const tanpa = await m(U, env(), ""); blokir = 200; const bl = await m(U); blokir = 404;
  cek("medan: tanpa login 401, akun terblokir 403, AWS tidak dihubungi", tanpa.s === 401 && bl.s === 403 && aws.length === n0, [tanpa.s, bl.s, aws.length - n0]);
  const e = { ...env(), KUOTA_MEDAN: "2" }, h = [await m(U, e), await m(U, e), await m(U, e)].map((x) => x.s);
  cek("medan: kuota sendiri, tidak mengurangi kuota hujan", h.join() === "200,200,429" && (await kirim(e, isi, tok)).s === 200, h);
  awsRusak = true; r = await m(U); awsRusak = false; cek("medan: AWS gagal = 502 tanpa rincian", r.s === 502 && !/AWS|500/.test(r.d), r);
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
