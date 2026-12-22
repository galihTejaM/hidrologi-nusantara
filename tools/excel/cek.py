import openpyxl,json,sys,math
wb=openpyxl.load_workbook(sys.argv[1] if len(sys.argv)>1 else '/tmp/xl/out/uji.xlsx',data_only=True)
D=json.load(open(sys.argv[2] if len(sys.argv)>2 else '/tmp/xl/D.json'))
r=wb['Ringkasan']
print('--- Ringkasan')
for row in r.iter_rows(min_row=5,max_row=36,values_only=True):
  print(row)
# frekuensi
f=wb['Frekuensi'];hdr=None
for row in f.iter_rows(values_only=True):
  if row[0]=='Kala ulang T (tahun)':hdr=row;continue
  if hdr and isinstance(row[0],(int,float)):
    T=row[0];i=D['T'].index(T)
    out=[]
    for j,(k,lab) in enumerate([('gumbel',1),('gumbelS',1),('logn',1),('lp3',1),('gev',1),('gevL',1),('gevK',1),('gevKL',1)]):
      ex=row[4+j];ap=D['app'][k][i]
      d=None if (ex is None or ap is None or isinstance(ex,str)) else ex-ap
      out.append(f"{k}:{ex if not isinstance(ex,float) else round(ex,3)}/{ap if ap is None else round(ap,3)}" + ('' if d is None or abs(d)<0.051 else ' <<'))
    print(T,' '.join(out))
# error cells
bad=0
for ws in wb.worksheets:
  for row in ws.iter_rows():
    for c in row:
      if isinstance(c.value,str) and c.value.startswith('#') or (isinstance(c.value,str) and c.value in('Err:502','Err:504','Err:508')):
        bad+=1
        if bad<15:print('ERR',ws.title,c.coordinate,c.value)
print('sel error',bad)
