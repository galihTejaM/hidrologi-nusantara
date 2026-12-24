// ===== Excel analisa: lembar "Kode VB" =====
// Beberapa angka berasal dari iterasi atau simulasi acak yang tidak bisa ditulis sebagai satu rumus. Selnya abu-abu dan bertautan ke lembar ini,
// yang memuat kode VBA-nya. Berkas tetap .xlsx karena makro tidak jalan di Excel Android dan Google Spreadsheet.
// KODE diuji di LibreOffice Basic terhadap aplikasi: tools/uji/uji_excel_banjir.js memeriksa isi lembar, tools/audit/cek_vb.js menjalankannya.
(function(root){'use strict';
const TEKS='Data ini menggunakan VB, klik di sini untuk melihatnya';
const KODE=[
['gev','k GEV (metode momen)','KGEV_MOMEN(Cs)','=KGEV_MOMEN(X_cs)','k dicari dengan membagi dua selang sampai kemencengan teoretis GEV sama dengan Cs data. Rujukan: Jenkinson (1955); Stedinger dkk. (1993).',`Function LnGama(ByVal x As Double) As Double
  ' Logaritma fungsi gamma, pendekatan Lanczos (g = 7, 9 suku), x > 0
  Dim c As Variant, i As Integer, s As Double, t As Double
  c = Array(0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 0.0000099843695780195716, 0.00000015056327351493116)
  x = x - 1
  s = c(0)
  For i = 1 To 8
    s = s + c(i) / (x + i)
  Next i
  t = x + 7.5
  LnGama = 0.91893853320467274 + (x + 0.5) * Log(t) - t + Log(s)
End Function

Function CsGEV(ByVal k As Double) As Double
  ' Kemencengan teoretis GEV; di sekitar k = 0 dipakai garis lurus
  Dim g1 As Double, g2 As Double, g3 As Double, a As Double, b As Double
  If Abs(k) < 0.001 Then
    a = CsGEV(-0.001001)
    b = CsGEV(0.001001)
    CsGEV = CsGEV(-0.001) + (b - a) * (k + 0.001) / 0.002
    Exit Function
  End If
  g1 = Exp(LnGama(1 - k))
  g2 = Exp(LnGama(1 - 2 * k))
  g3 = Exp(LnGama(1 - 3 * k))
  CsGEV = Sgn(k) * (g3 - 3 * g2 * g1 + 2 * g1 ^ 3) / (g2 - g1 ^ 2) ^ 1.5
End Function

Function KGEV_MOMEN(ByVal Cs As Double) As Double
  Dim a As Double, b As Double, t As Double, n As Integer
  a = -10
  b = 0.33333
  Do While Abs(a - b) > 0.0005 And n < 100
    n = n + 1
    t = 0.5 * (a + b)
    If Cs > CsGEV(t) Then a = t Else b = t
  Loop
  KGEV_MOMEN = t
End Function`],
['clark','HSS Snyder cara HEC-HMS (Clark)','CLARK_PARAMETER(A; tp; Cp; nomor) dan HSS_CLARK(A; Tc; R; t)','=CLARK_PARAMETER(A_DAS,tplag_Sny,Cp_Snyder,1)','Tc (nomor 1) dan R (nomor 2) dicari dengan cara simpleks Nelder-Mead sampai waktu dan debit puncak sama dengan Snyder. HSS_CLARK memberi ordinat jam ke-t (m³/s per mm). Rujukan: Clark (1945); USACE (2000).',`Sub OrdinatClark(ByVal A As Double, ByVal Tc As Double, ByVal R As Double, u() As Double, n As Long)
  ' Ordinat tiap jam: lengkung waktu-luas HEC-HMS, tampungan linear, volume dijaga 1 mm
  Dim k As Long, ca As Double, o As Double, o1 As Double, s As Double, f0 As Double, f1 As Double
  n = -Int(-(Tc + 12 * R)) + 10
  ReDim u(0 To n)
  ca = 1 / (R + 0.5)
  For k = 1 To n
    f1 = LuasClark(k / Tc)
    o1 = ca * (f1 - f0) * A * 1000 / 3600 + (1 - ca) * o
    u(k) = 0.5 * (o1 + o)
    s = s + u(k)
    o = o1
    f0 = f1
  Next k
  For k = 1 To n
    u(k) = u(k) * 1000 * A / (3600 * s)
  Next k
End Sub

Function LuasClark(ByVal x As Double) As Double
  If x >= 1 Then
    LuasClark = 1
  ElseIf x <= 0.5 Then
    LuasClark = 1.414 * x ^ 1.5
  Else
    LuasClark = 1 - 1.414 * (1 - x) ^ 1.5
  End If
End Function

Function GalatClark(ByVal A As Double, ByVal x As Double, ByVal y As Double, ByVal Tt As Double, ByVal Qt As Double) As Double
  ' Selisih kuadrat waktu puncak dan debit puncak terhadap sasaran Snyder
  Dim u() As Double, n As Long, k As Long, i As Long, d As Double, tp As Double, R As Double
  R = Exp(y)
  If R < 0.5 Then R = 0.5
  Call OrdinatClark(A, Exp(x), R, u, n)
  k = 1
  For i = 2 To n - 1
    If u(i) > u(k) Then k = i
  Next i
  d = u(k - 1) - 2 * u(k) + u(k + 1)
  tp = k
  If d < 0 Then tp = k + 0.5 * (u(k - 1) - u(k + 1)) / d
  GalatClark = (tp - Tt) ^ 2 + ((u(k) - Qt) / Qt) ^ 2
End Function

Function CLARK_PARAMETER(ByVal A As Double, ByVal tp As Double, ByVal Cp As Double, ByVal nomor As Integer) As Double
  Dim px(0 To 2) As Double, py(0 To 2) As Double, v(0 To 2) As Double
  Dim i As Integer, j As Integer, it As Integer, t As Double, tpR As Double, Tt As Double, Qt As Double
  Dim cx As Double, cy As Double, rx As Double, ry As Double, fr As Double, ex As Double, ey As Double, fe As Double, L0 As Double
  tpR = tp + 0.25 * (1 - tp / 5.5)
  Tt = tpR + 0.5
  Qt = Cp * A / (3.6 * tpR)
  L0 = tp
  If L0 < 0.3 Then L0 = 0.3
  L0 = Log(L0)
  px(0) = L0: py(0) = L0
  px(1) = L0 + 0.26: py(1) = L0
  px(2) = L0: py(2) = L0 + 0.26
  For i = 0 To 2
    v(i) = GalatClark(A, px(i), py(i), Tt, Qt)
  Next i
  For it = 1 To 300
    For i = 0 To 1
      For j = 0 To 1 - i
        If v(j) > v(j + 1) Then
          t = v(j): v(j) = v(j + 1): v(j + 1) = t
          t = px(j): px(j) = px(j + 1): px(j + 1) = t
          t = py(j): py(j) = py(j + 1): py(j + 1) = t
        End If
      Next j
    Next i
    If v(0) < 0.000000000001 Then Exit For
    cx = (px(0) + px(1)) / 2
    cy = (py(0) + py(1)) / 2
    rx = 2 * cx - px(2)
    ry = 2 * cy - py(2)
    fr = GalatClark(A, rx, ry, Tt, Qt)
    If fr < v(0) Then
      ex = 3 * cx - 2 * px(2)
      ey = 3 * cy - 2 * py(2)
      fe = GalatClark(A, ex, ey, Tt, Qt)
      If fe < fr Then
        px(2) = ex: py(2) = ey: v(2) = fe
      Else
        px(2) = rx: py(2) = ry: v(2) = fr
      End If
    ElseIf fr < v(1) Then
      px(2) = rx: py(2) = ry: v(2) = fr
    Else
      ex = (cx + px(2)) / 2
      ey = (cy + py(2)) / 2
      fe = GalatClark(A, ex, ey, Tt, Qt)
      If fe < v(2) Then
        px(2) = ex: py(2) = ey: v(2) = fe
      Else
        For i = 1 To 2
          px(i) = (px(0) + px(i)) / 2
          py(i) = (py(0) + py(i)) / 2
          v(i) = GalatClark(A, px(i), py(i), Tt, Qt)
        Next i
      End If
    End If
  Next it
  If nomor = 1 Then
    CLARK_PARAMETER = Exp(px(0))
  Else
    CLARK_PARAMETER = Exp(py(0))
    If CLARK_PARAMETER < 0.5 Then CLARK_PARAMETER = 0.5
  End If
End Function

Function HSS_CLARK(ByVal A As Double, ByVal Tc As Double, ByVal R As Double, ByVal t As Long) As Double
  Dim u() As Double, n As Long
  Call OrdinatClark(A, Tc, R, u, n)
  If t >= 0 And t <= n Then HSS_CLARK = u(t)
End Function`],
['snht','T0 kritis uji SNHT','SNHT_KRITIS(n; ulangan)','=SNHT_KRITIS(n_data,2000)','Batas 5% dari T0 banyak deret normal acak sepanjang data. Karena acak, hasilnya sedikit berbeda setiap dihitung. Rujukan: Alexandersson (1986); Khaliq & Ouarda (2007).',`Function SNHT_KRITIS(ByVal n As Long, ByVal ulangan As Long) As Double
  Dim T0() As Double, x() As Double, b As Long, i As Long, m As Double, s As Double, c As Double, q As Double, mk As Double, u As Double
  ReDim T0(1 To ulangan)
  ReDim x(1 To n)
  Randomize
  For b = 1 To ulangan
    m = 0
    For i = 1 To n
      Do
        u = Rnd()
      Loop While u = 0
      x(i) = Sqr(-2 * Log(u)) * Cos(6.2831853071795862 * Rnd())
      m = m + x(i) / n
    Next i
    s = 0
    For i = 1 To n
      s = s + (x(i) - m) ^ 2
    Next i
    s = Sqr(s / (n - 1))
    c = 0
    mk = 0
    For i = 1 To n - 1
      c = c + (x(i) - m) / s
      q = c ^ 2 / i + c ^ 2 / (n - i)
      If q > mk Then mk = q
    Next i
    T0(b) = mk
  Next b
  Call Urutkan(T0, 1, ulangan)
  SNHT_KRITIS = T0(-Int(-0.95 * ulangan))
End Function

Sub Urutkan(a() As Double, ByVal kiri As Long, ByVal kanan As Long)
  Dim i As Long, j As Long, p As Double, t As Double
  i = kiri
  j = kanan
  p = a((kiri + kanan) \\ 2)
  Do While i <= j
    Do While a(i) < p
      i = i + 1
    Loop
    Do While a(j) > p
      j = j - 1
    Loop
    If i <= j Then
      t = a(i): a(i) = a(j): a(j) = t
      i = i + 1
      j = j - 1
    End If
  Loop
  If kiri < j Then Call Urutkan(a, kiri, j)
  If i < kanan Then Call Urutkan(a, i, kanan)
End Sub`],
['selang','Selang kepercayaan hujan rencana (bootstrap)','SELANG_GUMBEL(data; T; bagian; ulangan)','=SELANG_GUMBEL(R_maks,100,0.05,1000)','Data diambil ulang secara acak, hujan rencana dihitung lagi, lalu diambil persentilnya (bagian 0,05 = batas bawah selang 90%). Kode ini untuk distribusi Gumbel; aplikasi memakai cara yang sama untuk distribusi terpilih. Pakai bersama Sub Urutkan di atas. Rujukan: Efron & Tibshirani (1993).',`Function SELANG_GUMBEL(data As Variant, ByVal T As Double, ByVal bagian As Double, ByVal ulangan As Long) As Double
  Dim x() As Double, q() As Double, v As Variant, n As Long, b As Long, i As Long, m As Double, m2 As Double, y As Double, al As Double, h As Double
  ReDim x(1 To 1000)
  For Each v In data
    If IsNumeric(v) Then
      n = n + 1
      x(n) = v
    End If
  Next v
  ReDim q(1 To ulangan)
  Randomize
  For b = 1 To ulangan
    m = 0
    m2 = 0
    For i = 1 To n
      y = x(Int(Rnd() * n) + 1)
      m = m + y / n
      m2 = m2 + y ^ 2
    Next i
    al = 0.78 * Sqr((m2 - n * m ^ 2) / (n - 1))
    q(b) = m - 0.5772 * al - al * Log(-Log(1 - 1 / T))
  Next b
  Call Urutkan(q, 1, ulangan)
  h = 1 + (ulangan - 1) * bagian
  i = Int(h)
  If i >= ulangan Then i = ulangan - 1
  SELANG_GUMBEL = q(i) + (q(i + 1) - q(i)) * (h - i)
End Function`]];

// penampung tautan: vb(lembar, sel, kode) dipanggil lembar lain, tautannya ditulis setelah letak kode diketahui
function penampung(){const L=[],f=(ws,a,id)=>{L.push([ws,a,id])};f.daftar=L;return f}
function isi({wb,set,head,title,sec},vb){const pakai=KODE.filter(k=>vb.daftar.some(x=>x[2]===k[0]));if(!pakai.length)return;
 const ws=wb.addWorksheet('Kode VB',{views:[{state:'frozen',ySplit:3}]});ws.columns=[{width:44},{width:40},{width:46},{width:80}];title(ws,'Kode VB untuk angka hasil iterasi dan simulasi','Sel bertautan "'+TEKS+'" memakai angka dari aplikasi. Kode di bawah menghitungnya lagi bila datanya berubah.');
 sec(ws,4,'Cara memakai (Excel di komputer)',4);['Tekan Alt + F11, pilih Insert lalu Module.','Salin baris kode dari lembar ini (kolom A) dan tempel di jendela Module.','Kembali ke lembar, ketik contoh rumus di bawah pada sel mana saja.','Simpan sebagai "Buku Kerja Excel dengan Makro (*.xlsm)".'].forEach((t,i)=>set(ws,'A'+(5+i),(i+1)+'. '+t));
 set(ws,'A9','Makro tidak jalan di Excel Android dan Google Spreadsheet, jadi berkas ini tidak bermakro dan tetap aman dibuka di mana saja.',{mu:1});
 head(ws,11,1,['Angka','Fungsi','Contoh rumus','Cara hitung dan rujukan'],20);const baris={};let z=13+KODE.length;
 // Sub Urutkan ada di bagian SNHT, jadi bagian itu ikut ditulis bila selang kepercayaan dipakai
 const tulis=KODE.filter(k=>pakai.includes(k)||k[0]==='snht'&&pakai.some(p=>p[0]==='selang'));
 tulis.forEach(([id,nm,fn,ct,ket,kode],i)=>{sec(ws,z,nm,4);baris[id]=z;kode.split('\n').forEach((t,j)=>{const c=ws.getCell('A'+(z+1+j));c.value=t||null;c.font={name:'Consolas',size:10}});const r=12+i;set(ws,'B'+r,fn,{b:1});set(ws,'C'+r,'',{b:1});ws.getCell('C'+r).value=ct;set(ws,'D'+r,ket,{b:1,wrap:1});ws.getRow(r).height=46;ws.getCell('A'+r).value={formula:`HYPERLINK("#'Kode VB'!A${z}","${nm}")`,result:nm};ws.getCell('A'+r).font={name:'Calibri',underline:true,color:{argb:'FF2F5D9B'}};z+=kode.split('\n').length+3});
 vb.daftar.forEach(([w,a,id])=>{const c=w.getCell(a);c.value={formula:`HYPERLINK("#'Kode VB'!A${baris[id]}","${TEKS}")`,result:TEKS};c.font={name:'Calibri',size:10,underline:true,color:{argb:'FF2F5D9B'}}})}
const API={KODE,TEKS,penampung,isi};root.HidroExcelVB=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
