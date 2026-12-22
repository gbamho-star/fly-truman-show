import sys,time; sys.path.insert(0,'server')
import numpy as np
from brain import Brain
b=Brain(); b.step(1,[]); L=b.lab
gf=L[L.synonyms.str.contains('giant fib|DNp01',case=False)|L.cell_type.str.contains('DNp01|Giant',case=False)|L.hemibrain_type.str.contains('Giant',case=False)]
print(gf.to_string())
e=lambda p,s=None:np.union1d(b.find(cell_type=p,side=s),b.find(hemibrain_type=p,side=s))
G={}
for s in ('left','right'):
  G['sugar '+s]=b.find(cell_sub_class='sugar.*',side=s); G['bitter '+s]=b.find(cell_sub_class='bitter',side=s)
  G['loomLC4 '+s]=e('LC4',s); G['loomLPLC2 '+s]=e('LPLC2',s); G['LC10a '+s]=e('LC10a',s); G['LC9 '+s]=e('LC9',s); G['LC6 '+s]=e('LC6',s)
  G['auditory '+s]=b.find(cell_sub_class='auditory',side=s); G['wind '+s]=b.find(cell_sub_class='wind_gravity',side=s)
  G['bristle '+s]=b.find(cell_sub_class='head bristle',side=s); G['groom '+s]=b.find(cell_sub_class='grooming',side=s)
  G['olf '+s]=b.find(cell_class='olfactory',side=s); G['phero '+s]=b.find(cell_sub_class='pheromone',side=s); G['eyebr '+s]=b.find(cell_sub_class='eye bristle',side=s)
  G['P9 '+s]=e('DNp09',s)
R={}
for s in ('left','right'):
  for t in ('DNa01','DNa02','DNp09','DNp10','DNp02','DNp04','DNp11','MDN','DNg100','DNg97','MN9','DNb05','DNg11','DNg12.*','DNg02.*'): R[t+s[0]]=e(t,s)
  R['GF'+s[0]]=np.intersect1d(gf.index.to_numpy(),b.find(side=s))
print({k:len(x) for k,x in R.items()})
which=sys.argv[1:] 
for k,i in G.items():
  if which and k.split()[0] not in which: continue
  b.reset(); t=time.time(); c=b.step(500,[(i,100)]); dt=time.time()-t
  dn=np.flatnonzero((L.super_class.isin(['descending','motor'])).to_numpy()&(c>0)); top=dn[np.argsort(-c[dn])][:9]
  print(f"{k} n={len(i)} {dt/.5:.2f}x-realtime-cost active={int((c>0).sum())} |",' '.join(f'{r}:{c[x].mean()*2:.0f}' for r,x in R.items() if len(x) and c[x].any()),'| top',' '.join(f'{(L.cell_type[j] or L.hemibrain_type[j])}{L.side[j][:1]}:{c[j]*2}' for j in top),flush=True)
