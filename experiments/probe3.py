import sys; sys.path.insert(0,'server')
import numpy as np
from brain import Brain
b=Brain(); L=b.lab; cc=L.cell_class
cuts={'none':[], 'ALPN':['ALPN'],'KC':['Kenyon_Cell'],'ALLN':['ALLN'],'KC+ALPN':['Kenyon_Cell','ALPN'],'ORN+ALPN':['olfactory','ALPN'],'ORN+ALLN+ALPN':['olfactory','ALLN','ALPN']}
su=b.find(cell_sub_class='sugar.*'); mn=b.find(cell_type='CB0701'); keep=b.w.copy()
for name in sys.argv[1].split(','):
    b.w[:]=keep; idx=np.flatnonzero(cc.isin(cuts[name]))
    for i in idx: b.w[b.ptr[i]:b.ptr[i+1]]=0
    storms=0; m=[]
    for k in range(10):
        b.reset(); c=b.step(500,[(su,150)]); storms+=(b.step(50,[])>0).sum()>1000; m.append(c[mn].mean()*2)
    print(name,'cut',len(idx),'storms',storms,'/10  MN9',np.round(np.mean(m)),flush=True)
