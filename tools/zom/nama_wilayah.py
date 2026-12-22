# Nama kabupaten/kota dan kecamatan untuk mencocokkan lokasi DAS dengan uraian ZOM BMKG.
# Sumber: https://github.com/cahyadsn/wilayah (MIT), berkas db/wilayah.sql (Kepmendagri 2025).
# Pakai: python3 -I tools/zom/nama_wilayah.py wilayah.sql www/data/wilayah-nama.txt
import sys, re
sql = open(sys.argv[1], encoding='utf-8').read()
out = []
for k, n in re.findall(r"\('(\d{2}\.\d{2}(?:\.\d{2})?)','([^']*)'\)", sql):
    out.append(k.replace('.', '') + '|' + n)
open(sys.argv[2], 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(len(out), 'nama')
