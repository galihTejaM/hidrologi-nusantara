// Workers KV lewat API Cloudflare (dipakai dari GitHub Actions, bukan dari Worker).
// Bentuknya sama dengan binding KV di Worker (get/put/list/delete), supaya inti.js bisa dipakai apa adanya.
// Alamat dan cara tulis sama dengan yang dipakai wrangler: PUT .../values/<kunci> (multipart value + metadata bila ada).
export const JUDUL_KV = 'cadangan-hidrologi';
export async function bukaKV({ token, akun, judul = JUDUL_KV, buat = false, api = 'https://api.cloudflare.com/client/v4' }) {
  if (!token || !akun) throw new Error('CLOUDFLARE_API_TOKEN dan CLOUDFLARE_ACCOUNT_ID belum diisi');
  const dasar = api.replace(/\/$/, '') + '/accounts/' + encodeURIComponent(akun) + '/storage/kv/namespaces';
  const tanya = async (jalur, o = {}, mentah = false) => {
    const r = await fetch(dasar + jalur, { ...o, headers: { Authorization: 'Bearer ' + token, ...(o.headers || {}) } });
    if (mentah) return r;
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.success === false) {
      // pesan Cloudflare hanya kode dan teks singkat; token tidak pernah ikut dicetak
      const e = (j.errors || [])[0] || {};
      throw new Error('Cloudflare menolak (' + r.status + (e.code ? ', ' + e.code : '') + ')' + (r.status === 403 || r.status === 401 ? ': token perlu izin Workers KV Storage: Edit' : ''));
    }
    return j;
  };
  let ns = null;
  for (let p = 1; !ns; p++) {
    const j = await tanya('?per_page=100&page=' + p);
    ns = (j.result || []).find((x) => x.title === judul) || null;
    if ((j.result || []).length < 100) break;
  }
  if (!ns) {
    if (!buat) throw new Error('ruang KV ' + judul + ' belum ada');
    ns = (await tanya('', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: judul }) })).result;
  }
  const v = (k) => '/' + ns.id + '/values/' + encodeURIComponent(k);
  return {
    id: ns.id,
    async get(k, jenis) {
      const r = await tanya(v(k), {}, true);
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('Cloudflare menolak (' + r.status + ')');
      if (jenis === 'json') return r.json();
      if (jenis === 'text') return r.text();
      return new Uint8Array(await r.arrayBuffer());
    },
    async put(k, nilai, o = {}) {
      let body = nilai;
      if (o.metadata) { body = new FormData();body.append('value', new Blob([nilai]));body.append('metadata', JSON.stringify(o.metadata)); }
      await tanya(v(k), { method: 'PUT', body });
    },
    async delete(k) { await tanya(v(k), { method: 'DELETE' }); },
    async list({ prefix = '', cursor } = {}) {
      const j = await tanya('/' + ns.id + '/keys?limit=1000&prefix=' + encodeURIComponent(prefix) + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''));
      const c = j.result_info && j.result_info.cursor;
      return { keys: j.result || [], list_complete: !c, cursor: c || undefined };
    },
  };
}
