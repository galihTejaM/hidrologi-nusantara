#!/usr/bin/env python3
"""Bangun ubin data CN otomatis untuk Indonesia (dijalankan sekali, hasil di cn-data/).

Sumber (gratis, boleh dipakai non-komersial maupun komersial dengan atribusi):
- Tutupan lahan: ESA WorldCover 10 m 2021 v200, CC BY 4.0
  (https://esa-worldcover.org; s3://esa-worldcover, AWS Open Data). Dikumpulkan ke
  grid 1/1200 derajat (~93 m) dengan kelas terbanyak (modus) dari 10 x 10 piksel.
- Kelompok hidrologi tanah: HYSOGs250m (Ross dkk. 2018, ORNL DAAC,
  doi:10.3334/ORNLDAAC/1566), karya pemerintah AS (domain publik). Grid asli
  1/480 derajat (~250 m), TIDAK diresampel; nilai asli 1-4, 11-14 disalin apa adanya.

Format ubin: berkas biner zlib (deflate) berisi uint8 baris demi baris dari utara ke
selatan, 1 derajat x 1 derajat. Nama ubin = sudut barat daya, mis. S07E110.bin
mencakup 110-111 BT, 7-6 LS. Nilai 0 = tanpa data (laut / di luar cakupan).
Tutupan lahan: kode ubin 1..11 = WorldCover 10, 20, ..., 90, 95, 100 (lihat KODE_LC).
HSG: kode HYSOGs (1-4, 11-14), 255 -> 0.

Pemakaian:
  python3 bangun_cn_data.py --lc  --keluar cn-data            # butuh akses s3 WorldCover
  python3 bangun_cn_data.py --hsg HYSOGs250m.tif --keluar cn-data
  python3 bangun_cn_data.py --lc --kotak 105,-7,107,-5 ...    # sebagian (uji)
"""
import argparse, json, os, sys, zlib, math
import numpy as np
import rasterio
from rasterio.windows import from_bounds

WC = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{}_Map.tif'
# kode WorldCover -> kode ubin (1..11), 0 = tanpa data
KODE_LC = {10: 1, 20: 2, 30: 3, 40: 4, 50: 5, 60: 6, 70: 7, 80: 8, 90: 9, 95: 10, 100: 11}
KOTAK_ID = (94, -12, 142, 7)  # Indonesia + tepi (BT barat, LS, BT timur, LU)
NLC, NHSG = 1200, 480


def nama(lon, lat):
    return ('S%02d' % -lat if lat < 0 else 'N%02d' % lat) + ('E%03d' % lon if lon >= 0 else 'W%03d' % -lon)


def tulis(path, arr):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(zlib.compress(np.ascontiguousarray(arr, dtype=np.uint8).tobytes(), 9))


def wc_ubin(lon, lat):
    """Nama berkas WorldCover 3x3 derajat yang memuat ubin 1 derajat (sudut barat daya kelipatan 3)."""
    return nama(int(math.floor(lon / 3) * 3), int(math.floor(lat / 3) * 3))


def lc_satu(lon, lat, ada):
    key = wc_ubin(lon, lat)
    if key not in ada:
        return None
    with rasterio.open('/vsicurl/' + WC.format(key)) as d:
        w = from_bounds(lon, lat, lon + 1, lat + 1, d.transform).round_offsets().round_lengths()
        a = d.read(1, window=w)
    if a.shape != (12000, 12000) or not a.any():
        return None
    lut = np.zeros(256, np.uint8)
    for k, v in KODE_LC.items():
        lut[k] = v
    a = lut[a].reshape(NLC, 10, NLC, 10).transpose(0, 2, 1, 3).reshape(NLC, NLC, 100)
    hit = np.zeros((NLC, NLC, 12), np.uint8)
    for c in range(1, 12):
        hit[:, :, c] = (a == c).sum(axis=2)
    # modus; seri -> kode terkecil (deterministik). Sel tanpa satu pun piksel berdata -> 0
    out = hit[:, :, 1:].argmax(axis=2).astype(np.uint8) + 1
    out[hit[:, :, 1:].max(axis=2) == 0] = 0
    return out


def daftar_wc():
    import urllib.request, re
    ada, mk = set(), ''
    while True:
        u = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/?prefix=v200/2021/map/&max-keys=1000' + ('&marker=' + mk if mk else '')
        t = urllib.request.urlopen(u, timeout=60).read().decode()
        ks = re.findall(r'<Key>([^<]+)</Key>', t)
        for k in ks:
            m = re.search(r'_v200_([NS]\d\d[EW]\d\d\d)_Map\.tif$', k)
            if m:
                ada.add(m.group(1))
        if '<IsTruncated>true</IsTruncated>' not in t or not ks:
            return ada
        mk = ks[-1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lc', action='store_true')
    ap.add_argument('--hsg')
    ap.add_argument('--keluar', default='cn-data')
    ap.add_argument('--kotak', default=','.join(map(str, KOTAK_ID)))
    a = ap.parse_args()
    W, S, E, N = map(int, a.kotak.split(','))
    idx_path = os.path.join(a.keluar, 'indeks.json')
    idx = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
    idx.setdefault('versi', 1)
    if a.lc:
        ada = daftar_wc()
        print('ubin WorldCover tersedia:', len(ada), file=sys.stderr)
        lst = set(idx.get('lc', {}).get('ubin', []))
        for lat in range(S, N):
            for lon in range(W, E):
                n = nama(lon, lat)
                if os.path.exists(os.path.join(a.keluar, 'lc', n + '.bin')):
                    lst.add(n)
                    continue
                o = lc_satu(lon, lat, ada)
                if o is None:
                    continue
                tulis(os.path.join(a.keluar, 'lc', n + '.bin'), o)
                lst.add(n)
                print('lc', n, file=sys.stderr)
        idx['lc'] = {'n': NLC, 'sumber': 'ESA WorldCover 10 m 2021 v200', 'lisensi': 'CC BY 4.0',
                     'atribusi': '© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium',
                     'olah': 'modus 10 x 10 piksel 10 m -> 1/1200 derajat', 'kode': {str(v): k for k, v in KODE_LC.items()},
                     'ubin': sorted(lst)}
    if a.hsg:
        lst = set(idx.get('hsg', {}).get('ubin', []))
        with rasterio.open(a.hsg) as d:
            for lat in range(S, N):
                for lon in range(W, E):
                    w = from_bounds(lon, lat, lon + 1, lat + 1, d.transform).round_offsets().round_lengths()
                    x = d.read(1, window=w, boundless=True, fill_value=255)
                    assert x.shape == (NHSG, NHSG), x.shape
                    x = np.where(np.isin(x, [1, 2, 3, 4, 11, 12, 13, 14]), x, 0).astype(np.uint8)
                    if not x.any():
                        continue
                    n = nama(lon, lat)
                    tulis(os.path.join(a.keluar, 'hsg', n + '.bin'), x)
                    lst.add(n)
                    print('hsg', n, file=sys.stderr)
        idx['hsg'] = {'n': NHSG, 'sumber': 'HYSOGs250m (Ross dkk. 2018), ORNL DAAC doi:10.3334/ORNLDAAC/1566',
                      'lisensi': 'Karya pemerintah AS (domain publik); sitasi diminta',
                      'olah': 'tanpa resampel, grid asli 1/480 derajat', 'ubin': sorted(lst)}
    os.makedirs(a.keluar, exist_ok=True)
    json.dump(idx, open(idx_path, 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
