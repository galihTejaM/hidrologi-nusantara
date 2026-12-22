from hec.heclib.dss import HecDss
from hec.io import TimeSeriesContainer
from hec.heclib.util import HecTime
v=[7.703860719173264,13.79521272163688,53.074626803856255,9.677018176594615,6.505616792175488,5.6866621087313405]
t=HecTime(); t.set('01JAN2000 01:00')
tsc=TimeSeriesContainer()
tsc.fullName='//WAYAPU/PRECIP-INC/01JAN2000/1HOUR/APP/'
tsc.interval=60
tsc.times=[t.value()+60*i for i in range(len(v))]
tsc.values=v
tsc.numberValues=len(v)
tsc.units='MM'
tsc.type='PER-CUM'
f=HecDss.open('/tmp/hmsrun/wa/hujan.dss'); f.put(tsc); f.done()
from hms.model import Project
from hms import Hms
p=Project.open('/tmp/hmsrun/wa/wayapu.hms')
p.computeRun('Validasi')
p.close()
Hms.shutdownEngine()
