from hec.heclib.dss import HecDss
import json
f=HecDss.open('/tmp/hmsrun/wa/Validasi.dss')
out={}
for p in f.getCatalogedPathnames():
    if '/FLOW/' in p or '/EXCESS-PRECIP/' in p or '/PRECIP-INC/' in p or '/PRECIP-LOSS/' in p:
        c=f.get(p,True)
        out[p]=list(c.values)
f.done()
open('/tmp/hmsrun/hasil.json','w').write(json.dumps(out))
from hms import Hms
Hms.shutdownEngine()
