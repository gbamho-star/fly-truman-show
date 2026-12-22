import sys; sys.path.insert(0,'server')
import numpy as np
from brain import Brain
b=Brain(); L=b.lab
e=lambda p,s=None:np.union1d(b.find(cell_type=p,side=s),b.find(hemibrain_type=p,side=s))
S=('left','right'); mode=sys.argv[1]
st={s:np.concatenate([e(t,s) for t in ('DNa01','DNa02','DNa06')]) for s in S}
gf={s:b.find(cell_type='DNp01',side=s) for s in S}; p9={s:e('DNp09',s) for s in S}; sugar={s:b.find(cell_sub_class='sugar.*',side=s) for s in S}
walk=np.concatenate([e('DNg100'),e('DNp09'),e('DNg97')])
def rep(name,stim,ms=400,quiet=None):
    b.reset(); c=b.step(ms,stim); h=1000/ms
    after=(b.step(100,[]),b.step(150,[]))[1]
    print(f"{name:26s} active={int((c>0).sum()):6d} still-firing-after={int((after>0).sum()):6d} steerL={c[st['left']].mean()*h:5.1f} steerR={c[st['right']].mean()*h:5.1f} GF={c[gf['left']].mean()*h:4.0f}/{c[gf['right']].mean()*h:4.0f} walk={c[walk].mean()*h:5.1f}",flush=True); return c
if mode=='sugar':
    import pandas as pd
    ids=pd.read_csv('brain-data/Completeness_783.csv',index_col=0).index.to_numpy()
    for i in (720575940660219265,720575940618238523): print('paper MN9',i,np.flatnonzero(ids==i), [L.iloc[j].to_dict() for j in np.flatnonzero(ids==i)])
    print(L[L.synonyms.str.contains(r'MN9',case=False)][['cell_type','side','synonyms']].to_string()[:1500])
    both=np.concatenate(list(sugar.values()))
    m=np.flatnonzero(np.isin(ids,[720575940660219265,720575940618238523]))
    for hz in (30,60,100,150): c=rep(f'sugar both {hz}',[(both,hz)]); print('   MN9',c[m]*2.5)
    c=rep('sugar both 100 again',[(both,100)]); act=c>0
    print(L[act].groupby(['super_class','cell_class']).size().sort_values(ascending=False).head(8).to_string())
    orn=b.find(cell_class='olfactory'); keep=b.w.copy()
    for i in orn: b.w[b.ptr[i]:b.ptr[i+1]]=0
    for k in range(3): c=rep('NO SMELL sugar 100',[(both,100)]); print('   MN9',c[m]*2.5)
    c=rep('NO SMELL sugar 150',[(both,150)]); print('   MN9',c[m]*2.5)
if mode=='loom':
    for s in S:
        for hz in (10,20,30,50): rep(f'LPLC2 {s} {hz}',[(e('LPLC2',s),hz)])
        rep(f'LC4+LPLC2 {s} 80',[(e('LPLC2',s),80),(e('LC4',s),80)])
if mode=='walk':
    p=np.concatenate(list(p9.values()))
    for hz in (30,60,100): rep(f'P9 both {hz}',[(p,hz)],1000)
    for s in S:
        for hz in (15,30,60): rep(f'P9 60 + LC10a {s} {hz}',[(p,60),(e('LC10a',s),hz)])
        rep(f'P9 60 + LPLC2 {s} 25',[(p,60),(e('LPLC2',s),25)])
