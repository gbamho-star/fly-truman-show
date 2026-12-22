"""Turns the raw FlyWire files into fast arrays (run once)."""
import json
from pathlib import Path
import numpy as np, pandas as pd, pyarrow.parquet as pq
D = Path(__file__).resolve().parent.parent / 'brain-data'

def save_labels(a):
    out = {}
    for c in ('super_class','cell_class','cell_sub_class','cell_type','hemibrain_type','side'):
        names, code = np.unique(a[c].to_numpy().astype(str), return_inverse=True); out[c] = code.astype(np.int32); out[c+'_list'] = names
    np.savez_compressed(D/'labels.npz', **out)

def main():
    ids = pd.read_csv(D/'Completeness_783.csv', index_col=0).index.to_numpy()
    n = len(ids)
    t = pq.read_table(D/'Connectivity_783.parquet')
    pre = t['Presynaptic_Index'].to_numpy(); post = t['Postsynaptic_Index'].to_numpy()
    w = t['Excitatory x Connectivity'].to_numpy()
    order = np.argsort(pre, kind='stable')
    ptr = np.zeros(n+1, np.int64); np.cumsum(np.bincount(pre, minlength=n), out=ptr[1:])
    a = pd.read_csv(D/'neuron_annotations.tsv', sep='\t', low_memory=False).drop_duplicates('root_id').set_index('root_id').reindex(ids)
    pos = a[['pos_x','pos_y','pos_z']].to_numpy(np.float32)
    np.savez(D/'brain.npz', ptr=ptr, post=post[order].astype(np.int32), w=(w[order]*.275).astype(np.float32), pos=pos)
    a = a[['super_class','cell_class','cell_sub_class','cell_type','hemibrain_type','side','synonyms']].fillna('').astype(str).reset_index(drop=True)
    a.to_pickle(D/'labels.pkl'); save_labels(a)
    print('neurons', n, 'connections', len(w), 'labelled', int((a.super_class!='').sum()))
if __name__ == '__main__': main()
