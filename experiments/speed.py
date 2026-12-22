import sys,time; sys.path.insert(0,'server')
from brain import Brain
b=Brain(); i=b.find(hemibrain_type='DNp09'); b.step(1,[])
for k in range(8):
    t=time.time(); b.step(1000,[(i,60)]); print(f"second {k+1}: {time.time()-t:.2f}s per brain-second",flush=True)
