import openpyxl,json,sys
f=sys.argv[1] if len(sys.argv)>1 else '/tmp/xl/out/uji.xlsx';D=json.load(open(sys.argv[2] if len(sys.argv)>2 else '/tmp/xl/D.json'))
wb=openpyxl.load_workbook(f,data_only=True);u=wb['Uji data'];g=wb['Uji kecocokan']
names={dn.name:dn for dn in wb.defined_names.values()} if hasattr(wb.defined_names,'values') else {}
def nv(nm):
  dn=wb.defined_names[nm];dest=list(dn.destinations)[0];return wb[dest[0]][dest[1].replace('$','')].value
worst=0
for i,r in enumerate(D['uji'].get('ud',[])):
  v=nv('UJ_%d'%i);d=abs(v-r['v'])/max(1e-9,abs(r['v']));worst=max(worst,d)
  if d>1e-6:print('UD beda',r['u'],v,r['v'])
print('uji data maks selisih relatif %.1e'%worst)
gb=D['uji'].get('gb');print('Grubbs Kn',nv('GB_Kn'),gb and gb['Kn'],'atas',nv('GB_atas'),gb and gb['hi'])
for row in g.iter_rows(min_row=1,max_row=20,values_only=True):
  if row[1] in (2,3) and isinstance(row[2],(float,int)):
    dm,chi,adm,achi=row[2],row[4],row[8],row[9]
    print('%-22s dm %.5f/%s  chi %s/%s  %s %s'%(row[0],dm,adm if adm is None else round(adm,5),chi if isinstance(chi,str) else round(chi,3),achi if achi is None else round(achi,3),row[3],row[7]))
