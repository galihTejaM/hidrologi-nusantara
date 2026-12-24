// Tiruan ikatan Durable Object PENGHITUNG untuk uji server: kelas aslinya dijalankan di atas SQLite sungguhan (node:sqlite).
import { DatabaseSync } from "node:sqlite";
import { PenghitungKuota } from "../../server/bersama/pengaman.js";
export function penghitung() {
  const db = new DatabaseSync(":memory:");
  const sql = { exec: (q, ...v) => { const h = db.prepare(q).all(...v); return { toArray: () => h }; } };
  const o = new PenghitungKuota({ storage: { sql } });
  return {
    idFromName: (n) => n,
    get: () => ({ fetch: (u, i) => o.fetch(new Request(u, i)) }),
    isi: () => Object.fromEntries(db.prepare("SELECT kunci, n FROM hitung").all().map((b) => [b.kunci, b.n])),
    kosongkan: () => void db.exec("DELETE FROM hitung"),
    objek: o,
  };
}
