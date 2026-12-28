#!/usr/bin/env python3
"""Bangun www/data/pasut.bin: tetapan harmonik pasang surut di titik pantai Indonesia (dijalankan sekali).

Sumber: NOAA STOFS-2D-Global (s3://noaa-gestofs-pds, berkas fields.htp.nc = muka air pasang surut tiap jam).
Izin: "NOAA data disseminated through NODD are open to the public and can be used as desired"
(https://registry.opendata.aws/noaa-gestofs); sumbernya disebut, tanpa kesan didukung NOAA.

Langkah: (1) ambil muka air pada jam acak dari banyak hari (174 saat, 16 Agu-24 Des 2026, versi V3.1.0),
(2) cocokkan 10 komponen di tiap simpul (kuadrat terkecil, argumen Meeus 1998, koreksi nodal Schureman 1958),
(3) ambil simpul pantai yang selalu basah, satu per petak 0,1 derajat, yang sisa pencocokannya terkecil.
Simpul dengan sisa > 10 cm dan > 15% simpangan bakunya tidak dipakai (muara dangkal yang pasangnya tidak harmonik).

Format: 'PSUT', uint32 jumlah titik n, uint16 bujur[n] dan lintang[n] (0,001 derajat dari 94 BT dan 12 LS),
uint16 amplitudo[n][10] (mm), uint8 fase Greenwich[n][10] (256 = 360 derajat); little endian.

Pemakaian: python3 bangun_pasut.py --sementara FOLDER --keluar www/data/pasut.bin   (unduhan +-18 GB, butuh numpy dan curl)
"""
import argparse, concurrent.futures as cf, glob, os, random, re, subprocess
import numpy as np

B = 'https://noaa-gestofs-pds.s3.amazonaws.com/stofs_2d_glo.%s/stofs_2d_glo.t00z.fields.htp.nc'
N, NE = 12785004, 24875336                      # simpul dan segitiga jaring V3.1.0
AX, AY, AE, AD, AT = 4800, 102284832, 204564864, 503468468, 605748500  # letak x, y, element, depth, dan rekaman waktu di berkas CDF-1
KOTAK = (94.0, 142.1, -12.0, 8.0)
r = np.pi / 180
# Doodson (waktu bulan, s, h, p) dan tetapan fase; urutannya sama dengan HidroPasut.KOMPONEN
K = {'M2': (2, 0, 0, 0, 0), 'S2': (2, 2, -2, 0, 0), 'N2': (2, -1, 0, 1, 0), 'K2': (2, 2, 0, 0, 0), 'K1': (1, 1, 0, 0, 90),
     'O1': (1, -1, 0, 0, -90), 'P1': (1, 1, -2, 0, -90), 'Q1': (1, -2, 0, 1, -90), 'M4': (4, 0, 0, 0, 0), 'MS4': (4, 2, -2, 0, 0)}


def ambil(u, a, n):
    return subprocess.run(['curl', '-sS', '--retry', '4', '--max-time', '120', '-r', f'{a}-{a + n - 1}', u], capture_output=True, check=True).stdout


def nodal(k, n):
    c, s = np.cos(n * r), np.sin(n * r)
    return {'M2': (1 - .037 * c, -2.1 * s), 'M4': ((1 - .037 * c) ** 2, -4.2 * s), 'K2': (1.024 + .286 * c, -17.7 * s),
            'K1': (1.006 + .115 * c, -8.9 * s), 'O1': (1.009 + .187 * c, 10.8 * s)}.get({'N2': 'M2', 'MS4': 'M2', 'Q1': 'O1'}.get(k, k), (1 + 0 * c, 0 * s))


def matriks(t):
    d = (t - np.datetime64('2000-01-01T12:00:00')) / np.timedelta64(1, 's') / 86400
    c = d / 36525
    s, h, p, n = 218.3164477 + 481267.88123421 * c, 280.46646 + 36000.76983 * c, 83.3532465 + 4069.0137287 * c, 125.04452 - 1934.136261 * c
    tau, A = ((d + .5) % 1) * 360 - s + h, [np.ones(len(t))]
    for k, (a, b, e, g, o) in K.items():
        f, u = nodal(k, n)
        v = (a * tau + b * s + e * h + g * p + o + u) * r
        A += [f * np.cos(v), f * np.sin(v)]
    return np.column_stack(A)


def unduh(tmp, awal, hari, jumlah, S):
    acak = random.Random(5)
    H = [np.datetime64(awal) + np.timedelta64(int(i * hari / jumlah + acak.random()), 'D') for i in range(jumlah)]

    def satu(k):
        f = f'{tmp}/snap/{k:03d}.npz'
        if os.path.exists(f):
            return
        u = B % str(H[k]).replace('-', '')
        h = ambil(u, 0, 4800)
        if h.find(b'node' + N.to_bytes(4, 'big')) < 0:
            return print(H[k], 'jaringnya lain, dilewati')
        q = ambil(u, AT + random.Random(k).randrange(24) * (N * 8 + 8), N * 8 + 8)
        t0 = re.search(rb'seconds since (\S+ \S+)', h)[1].decode().replace(' ', 'T')
        np.savez(f, t=np.datetime64(t0) + np.timedelta64(int(round(np.frombuffer(q[:8], '>f8')[0])), 's'), z=np.frombuffer(q, '>f8', offset=8)[S].astype('f4'))
    os.makedirs(f'{tmp}/snap', exist_ok=True)
    with cf.ThreadPoolExecutor(5) as p:
        list(p.map(satu, range(jumlah)))


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--sementara', required=True)
    a.add_argument('--keluar', required=True)
    a.add_argument('--awal', default='2026-08-16')
    a.add_argument('--hari', type=int, default=131)
    a.add_argument('--jumlah', type=int, default=175)
    o = a.parse_args()
    tmp, u = o.sementara, B % '20261220'
    os.makedirs(tmp, exist_ok=True)
    for f, s, n in (('x', AX, 8 * N), ('y', AY, 8 * N), ('d', AD, 8 * N), ('e', AE, 12 * NE)):
        if not os.path.exists(f'{tmp}/{f}.bin'):
            open(f'{tmp}/{f}.bin', 'wb').write(ambil(u, s, n))
    x, y, d = (np.fromfile(f'{tmp}/{f}.bin', '>f8').astype('f8') for f in 'xyd')
    S = np.where((x > KOTAK[0]) & (x < KOTAK[1]) & (y > KOTAK[2]) & (y < KOTAK[3]))[0]
    unduh(tmp, o.awal, o.hari, o.jumlah, S)
    F = sorted(glob.glob(f'{tmp}/snap/*.npz'))
    T, i = np.unique(np.array([np.load(f)['t'] for f in F]).astype('M8[s]'), return_index=True)
    Z = np.stack([np.load(f)['z'] for f in F]).astype('f8')[i]
    x, y, d, n = x[S], y[S], d[S], len(S)
    basah, A = (Z > -90).all(0), matriks(T)
    c, sisa, sb = np.full((A.shape[1], n), np.nan), np.full(n, np.nan), np.full(n, np.nan)
    c[:, basah] = np.linalg.lstsq(A, Z[:, basah], rcond=None)[0]
    sisa[basah], sb[basah] = np.sqrt(((Z[:, basah] - A @ c[:, basah]) ** 2).mean(0)), Z[:, basah].std(0)
    # simpul pantai = selalu basah dan bersebelahan dengan simpul kering, atau di tepi jaring
    ke = np.full(N, -1)
    ke[S] = np.arange(n)
    e = ke[np.fromfile(f'{tmp}/e.bin', '>i4').astype('i8').reshape(-1, 3) - 1]
    e = e[(e >= 0).all(1)]
    kering, P = ~basah | (d <= 0), np.zeros(n, bool)
    P[e[kering[e].any(1)].ravel()] = 1
    s = np.concatenate([e[:, [0, 1]], e[:, [1, 2]], e[:, [2, 0]]])
    s.sort(1)
    q, m = np.unique(s[:, 0] * n + s[:, 1], return_counts=True)
    b = np.unique(np.r_[q[m == 1] // n, q[m == 1] % n])
    P[b[(x[b] > 94.1) & (x[b] < 142) & (y[b] > -11.9) & (y[b] < 7.9)]] = 1
    P &= basah & ~kering & ~((sisa > .10) & (sisa > .15 * sb)) & (y > -11.3) & (y < 6.6) & (x > 94.7) & (x < 141.6)
    I = np.where(P)[0]
    petak = np.floor(x[I] / .1).astype(int) * 100000 + np.floor((y[I] + 20) / .1).astype(int)
    u = np.lexsort((sisa[I] / sb[I], petak))
    J = I[u[np.unique(petak[u], return_index=True)[1]]]
    J = J[np.lexsort((x[J], y[J]))]
    am, fs = np.hypot(c[1::2], c[2::2])[:, J].T, np.degrees(np.arctan2(c[2::2], c[1::2]))[:, J].T % 360
    out = b'PSUT' + np.array([len(J)], '<u4').tobytes() + np.round((x[J] - 94) * 1000).astype('<u2').tobytes() + np.round((y[J] + 12) * 1000).astype('<u2').tobytes()
    out += np.round(am * 1000).astype('<u2').tobytes() + (np.round(fs / 360 * 256).astype(int) % 256).astype('u1').tobytes()
    open(o.keluar, 'wb').write(out)
    print(len(T), 'saat', T[0], T[-1], '|', len(J), 'titik', len(out), 'byte | sisa cm (50, 90, 99%)', np.percentile(sisa[J] * 100, [50, 90, 99]).round(1))


if __name__ == '__main__':
    main()
