# Ambil tabel prediksi musim per Zona Musim (ZOM) dari buku PDF BMKG menjadi www/data/zom-pmh.json.
# Pakai: python3 -I tools/zom/ambil_zom.py "Buku Prediksi Musim.pdf" www/data/zom-pmh.json "Pemutakhiran Prediksi Musim Hujan 2026/2027" 2026
# Butuh: pip install pdfplumber. Lihat tools/zom/README.md.
import sys, json, re, collections
import pdfplumber
pdf_path, out, judul, th = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
rows = []
with pdfplumber.open(pdf_path) as pdf:
    for p in pdf.pages:
        t = p.extract_text() or ''
        if 'No. ZOM Per' not in t.replace('\n', ' ') and 'ZONA HANYA 1 MUSIM' not in t:
            continue
        for tb in p.extract_tables():
            for r in tb:
                if r and r[0] and re.fullmatch(r'\d+', r[0].strip()) and len(r) >= 13:
                    rows.append([(c or '').replace('\n', ' ').strip() for c in r[:13]])
seen = set(); d = []
for r in rows:
    if r[0] in seen: continue
    seen.add(r[0])
    # no, kode, daerah, awal, awal vs normal, sifat, puncak, puncak vs normal, panjang (dasarian), panjang vs normal,
    # sifat 1 musim (Sep-Feb), puncak 1 musim, puncak 1 musim vs normal
    d.append([int(r[0]), re.sub(r'\s+', '', r[1])] + r[2:13])
d.sort(key=lambda x: x[0])
nums = [x[0] for x in d]
hilang = [n for n in range(1, max(nums) + 1) if n not in seen and str(n) not in seen]
s = collections.Counter((x[5] or x[10]) for x in d)
print(len(d), 'ZOM; nomor hilang:', hilang[:20], '; sifat:', dict(s))
json.dump({'judul': judul, 'sumber': 'BMKG, Direktorat Perubahan Iklim', 'tahun': th, 'd': d}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
