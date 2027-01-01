# Junta as contagens de n-gramas do corpus novo (.scratch/new_ids.npy)
# com as contagens da v1, salvando em .scratch/merged{ordem}.npz
import os
import numpy as np

ROOT = os.path.expanduser('~/workspace/pesos-e-tokens-web-v2/')
S = ROOT + '.scratch/'
OLD = os.path.expanduser('~/workspace/pesos-e-tokens-web/.scratch/')
ids = np.load(S + 'new_ids.npy')
print('ids novos', len(ids), flush=True)

uni_old = np.load(OLD + 'unigram.npy').astype(np.int64)
uni_new = np.bincount(ids, minlength=len(uni_old)).astype(np.int64)
np.save(S + 'unigram.npy', uni_old + uni_new)
print('unigram total', int((uni_old + uni_new).sum()), flush=True)

for order in (2, 3, 4):
    keys = np.zeros(len(ids) - order + 1, dtype=np.uint64)
    valid = np.ones(len(keys), dtype=bool)
    for k in range(order):
        part = ids[k:k + len(keys)].astype(np.uint64)
        keys = keys * np.uint64(65536) + part
        valid &= part != 1                      # sem <unk>
        if k > 0:
            valid &= part != 0                  # <s> so no inicio
    keys = keys[valid]
    del valid
    uniq_new, cnt_new = np.unique(keys, return_counts=True)
    del keys
    print('ordem', order, 'novos unicos', len(uniq_new), flush=True)
    uniq_old = np.load(OLD + f'uniq{order}.npy')
    cnt_old = np.load(OLD + f'counts{order}.npy').astype(np.int64)
    all_keys = np.concatenate([uniq_old, uniq_new])
    all_cnt = np.concatenate([cnt_old, cnt_new.astype(np.int64)])
    del uniq_old, uniq_new, cnt_old, cnt_new
    merged, inv = np.unique(all_keys, return_inverse=True)
    del all_keys
    counts = np.bincount(inv, weights=all_cnt).astype(np.int32)
    del inv, all_cnt
    np.savez(S + f'merged{order}.npz', uniq=merged, counts=counts)
    print('ordem', order, 'mesclados', len(merged), 'total', int(counts.sum()), flush=True)
    del merged, counts
print('ok')
