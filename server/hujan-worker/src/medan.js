// GET /medan?ubin=S04E126&a=0&n=32768: meneruskan potongan byte satu ubin elevasi Copernicus DEM GLO-30 (1°) dari AWS.
// Dengan &isi=lahan: ubin tutupan lahan ESA WorldCover 2021 10 m (3°, nama ubin = sudut barat daya kelipatan 3). Keduanya data terbuka tanpa kunci.
// Diperlukan karena penyimpanan aslinya tidak mengizinkan peramban membacanya langsung (tanpa CORS).
// Hanya ubin di wilayah Indonesia dan hanya dua jenis berkas itu yang bisa diminta, jadi rute ini tidak bisa dipakai untuk mengambil alamat lain.
const DEM = "https://copernicus-dem-30m.s3.amazonaws.com/", LAHAN = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/";
const MAKS = 6 * 1024 * 1024; // satu blok 1024 × 1024 piksel terkompresi paling besar sekitar 4 MB

export function bacaMedan(p) {
  const m = /^([NS])(\d{2})E(\d{3})$/.exec(p.get("ubin") || ""), a = p.get("a") || "", n = p.get("n") || "";
  if (!m || !/^\d{1,9}$/.test(a) || !/^[1-9]\d{0,7}$/.test(n) || +n > MAKS) return null;
  const lahan = p.get("isi") === "lahan", lat = (m[1] === "S" ? -1 : 1) * +m[2], lon = +m[3];
  if (lat < -12 || lat > 7 || lon < 93 || lon > 142 || (m[1] === "S" && !+m[2])) return null;
  if (lahan) return lat % 3 || lon % 3 ? null : { ubin: "L" + m[0], url: `${LAHAN}ESA_WorldCover_10m_2021_v200_${m[0]}_Map.tif`, a: +a, n: +n };
  const nama = `Copernicus_DSM_COG_10_${m[1]}${m[2]}_00_E${m[3]}_00_DEM`;
  return { ubin: m[0], url: `${DEM}${nama}/${nama}.tif`, a: +a, n: +n };
}

// 200 = potongan byte, 204 = ubin tidak ada (seluruhnya laut)
export async function ambilMedan(m, ctx, cors) {
  const tajuk = { ...cors, "Cache-Control": "private, max-age=2592000" };
  const tembolok = globalThis.caches && caches.default, kunci = new Request(`https://medan.simpanan/${m.ubin}/${m.a}/${m.n}`);
  const lama = tembolok && (await tembolok.match(kunci));
  if (lama) return new Response(lama.body, { headers: { ...tajuk, "Content-Type": "application/octet-stream" } });
  const r = await fetch(m.url, { headers: { Range: `bytes=${m.a}-${m.a + m.n - 1}` }, signal: AbortSignal.timeout(30000) });
  if (r.status === 404 || r.status === 403) return new Response(null, { status: 204, headers: tajuk });
  if (r.status !== 206) throw new Error("AWS " + r.status);
  const b = await r.arrayBuffer();
  if (tembolok) ctx.waitUntil(tembolok.put(kunci, new Response(b, { headers: { "Cache-Control": "max-age=2592000" } })));
  return new Response(b, { headers: { ...tajuk, "Content-Type": "application/octet-stream" } });
}
