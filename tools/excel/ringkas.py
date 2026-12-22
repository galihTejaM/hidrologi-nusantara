import openpyxl,sys
wb=openpyxl.load_workbook(sys.argv[1],data_only=True);r=wb['Ringkasan'];worst=0;w=('-',);bad=[]
for row in r.iter_rows(min_row=5,max_row=24,values_only=True):
  if row[4] is None or isinstance(row[4],str):bad.append((row[0],row[1],row[2]));continue
  if abs(row[4])>worst:worst=abs(row[4]);w=row
err=sum(1 for ws in wb.worksheets for rr in ws.iter_rows(values_only=True) for v in rr if isinstance(v,str) and (v.startswith('#') or v.startswith('Err:')))
print('maks selisih %.2e'%worst, w[0], '| sel error',err, bad[:3])
