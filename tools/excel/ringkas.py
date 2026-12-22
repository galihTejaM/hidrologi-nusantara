import openpyxl,sys
wb=openpyxl.load_workbook(sys.argv[1],data_only=True);r=wb['Ringkasan'];worst=0;w=('-',);bad=[]
R=list(r.iter_rows(values_only=True));i0=next(i for i,x in enumerate(R) if x[4]=='Selisih') # tabel banding ada di bawah debit desain bila model sub-DAS dipakai
for row in R[i0+1:i0+21]:
  if row[4] is None or isinstance(row[4],str):bad.append((row[0],row[1],row[2]));continue
  if abs(row[4])>worst:worst=abs(row[4]);w=row
err=sum(1 for ws in wb.worksheets for rr in ws.iter_rows(values_only=True) for v in rr if isinstance(v,str) and (v.startswith('#') or v.startswith('Err:')))
print('maks selisih %.2e'%worst, w[0], '| sel error',err, bad[:3])
