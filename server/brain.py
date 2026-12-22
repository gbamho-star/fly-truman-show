"""Leaky integrate-and-fire simulation of the whole fly brain.
Equations and constants: Shiu et al., Nature 2024 (philshiu/Drosophila_brain_model).
Difference: 0.5 ms time step instead of 0.1 ms, so delay is 2.0 (1.8) and refractory 2.5 (2.2) ms."""
import re, sys
from pathlib import Path
FROZEN = getattr(sys, 'frozen', False)          # running as the packaged .exe
ROOT = Path(sys._MEIPASS) if FROZEN else Path(__file__).resolve().parent.parent
import numpy as np
from numba import njit
D = ROOT / 'brain-data'
DT, DELAY, REFR = .5, 4, 5
TM, TS = 20., 5.
EM, EG = np.float32(np.exp(-DT/TM)), np.float32(np.exp(-DT/TS))
K = np.float32(TS/(TS-TM)*(np.exp(-DT/TS)-np.exp(-DT/TM)))   # exact effect of g on v over one step

@njit(cache=not FROZEN, fastmath=True, nogil=True)
def run(steps, v, g, ref, ptr, post, w, buf, cnt, head, stim_i, stim_p, counts, EM, EG, K):
    # v is measured relative to rest: threshold is +7 mV, reset is 0
    n = v.size; L = buf.shape[0]
    for _ in range(steps):
        for i in range(n):                       # frozen while refractory, as in the paper's model
            a = ref[i] == 0
            v[i] = v[i]*EM + g[i]*K if a else v[i]
            g[i] = g[i]*EG if a else g[i]
            ref[i] = 0 if a else ref[i]-1
            v[i] = v[i] if abs(v[i]) > 1e-6 else 0.   # drop vanishing values: the CPU is ~10x slower on them
            g[i] = g[i] if abs(g[i]) > 1e-6 else 0.
        for q in range(stim_i.size):             # sensory drive: random forced spikes
            if np.random.random() < stim_p[q]: v[stim_i[q]] = 99.
        c = 0
        for i in range(n):
            if v[i] > 7. and ref[i] == 0:
                buf[head, c] = i; c += 1
                v[i] = 0.; g[i] = 0.; ref[i] = REFR; counts[i] += 1
        cnt[head] = c
        d = (head - DELAY) % L                   # spikes arriving now
        for k in range(cnt[d]):
            s = buf[d, k]
            for e in range(ptr[s], ptr[s+1]): g[post[e]] += w[e]
        cnt[d] = 0
        head = (head+1) % L
    return head

class Brain:
    def __init__(self):
        z = np.load(D/'brain.npz'); self.ptr, self.post, self.w, self.pos = z['ptr'], z['post'], z['w'], z['pos']
        with np.load(D/'labels.npz') as f: self.names = {k: f[k] for k in f.files}      # code per neuron
        self.lists = {k: self.names.pop(k+'_list').tolist() for k in [k for k in self.names if not k.endswith('_list')]}
        self.n = len(self.ptr)-1
        self.reset()
    @property
    def lab(self):
        """Full label table, only for the scripts in experiments/."""
        import pandas as pd; return pd.read_pickle(D/'labels.pkl')
    def reset(self):
        n = self.n; self.v = np.zeros(n, np.float32); self.g = np.zeros(n, np.float32); self.ref = np.zeros(n, np.int32)
        self.buf = np.zeros((DELAY+1, n), np.int32); self.cnt = np.zeros(DELAY+1, np.int64); self.head = 0
        self.t = 0.
    def step(self, ms, stim):
        """stim: list of (neuron indices, Hz). Returns spike count per neuron."""
        rate = {}
        for idx, hz in stim:
            if hz > 0:
                for i in idx: rate[int(i)] = max(rate.get(int(i), 0), hz)
        si = np.fromiter(rate.keys(), np.int64, len(rate)); sp = np.fromiter(rate.values(), np.float64, len(rate))*DT/1000
        counts = np.zeros(self.n, np.int32); k = round(ms/DT)
        self.head = run(k, self.v, self.g, self.ref, self.ptr, self.post, self.w, self.buf, self.cnt, self.head, si, sp, counts, EM, EG, K)
        self.t += k*DT
        return counts
    def find(self, side=None, **kw):
        m = np.ones(self.n, bool)
        for c, pat in kw.items(): m &= np.isin(self.names[c], [i for i, s in enumerate(self.lists[c]) if re.fullmatch(pat, s)])
        if side: m &= np.isin(self.names['side'], [i for i, s in enumerate(self.lists['side']) if s == side])
        return np.flatnonzero(m)
