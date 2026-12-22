import openpyxl,json,sys
wb=openpyxl.load_workbook(sys.argv[1],data_only=True);D=json.load(open(sys.argv[2]))
d=wb['Data hujan'];x=[d.cell(6+i,3).value for i in range(len(D['am']))]
print('am beda >0.0051:',[(D['years'][i],x[i],D['am'][i]) for i in range(len(x)) if abs(x[i]-D['am'][i])>0.0051][:5])
if 'Debit andalan' in wb.sheetnames:
  a=wb['Debit andalan'];hdr=None;Q=[]
  for r in a.iter_rows(values_only=True):
    if r[0]=='Tahun':hdr=r;continue
    if hdr and isinstance(r[0],(int,float)) and isinstance(r[1],(int,float)):Q.append(r[22])
  appQ=[r['Q'] for r in D['da']['rows']]
  print('Mock: n',len(Q),len(appQ),'maks selisih relatif',max(abs(p-q)/max(abs(q),1e-6) for p,q in zip(Q,appQ)))
if 'NRECA' in wb.sheetnames:
  a=wb['NRECA'];hdr=None;Q=[];QA=[]
  for r in a.iter_rows(values_only=True):
    if r[0]=='Tahun':hdr=list(r);continue
    if hdr and isinstance(r[0],(int,float)) and isinstance(r[1],(int,float)):Q.append(r[hdr.index('Q (m³/s)')]);QA.append(r[hdr.index('Q aplikasi')])
  appQ=[r.get('Qn') for r in D['da']['rows']]
  print('NRECA: n',len(Q),'maks selisih relatif',max(abs(p-q)/max(abs(q),1e-6) for p,q in zip(Q,appQ) if q is not None))
a=wb['Debit andalan'];rows=list(a.iter_rows(values_only=True))
h=[n for n,r in enumerate(rows) if r and 'Q andalan aplikasi' in r][0];hdr=list(rows[h]);i=hdr.index('Q andalan (m³/s)');j=hdr.index('Q andalan aplikasi');k=hdr.index('Q90 (m³/s)');l=hdr.index('Q90 aplikasi');mx=0
for r in rows[h+1:h+13]:
  if r[j] is not None:mx=max(mx,abs(r[i]-r[j])/max(1e-6,abs(r[j])),abs(r[k]-r[l])/max(1e-6,abs(r[l])))
print('Q andalan & Q90 12 bulan: maks selisih relatif',mx,' model:',[c for r in rows for c in r if c in ('F.J. Mock','NRECA')][:1])
