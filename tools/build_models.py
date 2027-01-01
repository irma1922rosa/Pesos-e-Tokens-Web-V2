# Constroi: (1) camadas gerais maiores a partir das contagens mescladas
# (v1 + Wikiquote/Wikiversidade/Wikisource PT); (2) modelos por dominio
# (conversa, poema, email, redacao, lista, frase, codigo-*) em 2 variantes.
# Formato PTM1 compativel com a v1.
import json, os, pickle, re, shutil
from collections import Counter
import numpy as np

ROOT = os.path.expanduser('~/workspace/pesos-e-tokens-web-v2/')
S = ROOT + '.scratch/'
OLD = os.path.expanduser('~/workspace/pesos-e-tokens-web/.scratch/')

def write_shard(path, order, contexts, starts, cnts, tokens, weights):
    with open(path, 'wb') as f:
        f.write(b'PTM1'); f.write(bytes([order, 0, 0, 0]))
        f.write(np.uint32(len(contexts)).tobytes()); f.write(np.uint32(len(tokens)).tobytes())
        f.write(contexts.astype('<u8').tobytes())
        f.write(starts.astype('<u4').tobytes())
        f.write(cnts.astype('u1').tobytes())
        if (len(starts) * 4 + len(cnts)) % 2: f.write(b'\0')
        f.write(tokens.astype('<u2').tobytes())
        f.write(weights.astype('u1').tobytes())
    return os.path.getsize(path)

def build_from_counts(outdir, vocab, unigram, get_counts, orders_cfg):
    """orders_cfg: {ordem: (minCount, topK, nShards)}; get_counts(ordem)->(uniq,counts)"""
    V = len(vocab)
    shutil.rmtree(outdir, ignore_errors=True); os.makedirs(outdir)
    with open(os.path.join(outdir, 'vocab.json'), 'w', encoding='utf-8') as f:
        json.dump(vocab, f, ensure_ascii=False, separators=(',', ':'))
    uni_w = np.clip(np.round(np.log2(unigram[:V].astype(np.float64) + 1) * 12), 0, 255).astype('u1')
    uni_w.tofile(os.path.join(outdir, 'unigram.bin'))
    info = {'vocab': V, 'orders': {}}
    for order, (minc, topk, nshards) in sorted(orders_cfg.items()):
        uniq, counts = get_counts(order)
        ctx = (uniq >> np.uint64(16)); tok = (uniq & np.uint64(0xFFFF)).astype(np.uint32)
        maxid = np.zeros(len(uniq), dtype=np.uint32); tmp = ctx.copy()
        for _ in range(order - 1):
            maxid = np.maximum(maxid, (tmp & np.uint64(0xFFFF)).astype(np.uint32)); tmp >>= np.uint64(16)
        mask = (counts >= minc) & (tok < V) & (maxid < V) & (tok != 1)
        ctx, tok, cnt = ctx[mask], tok[mask], counts[mask]
        del uniq, counts, maxid, tmp, mask
        srt = np.lexsort((-cnt.astype(np.int64), ctx))
        ctx, tok, cnt = ctx[srt], tok[srt], cnt[srt]; del srt
        first = np.ones(len(ctx), bool); first[1:] = ctx[1:] != ctx[:-1]
        starts_idx = np.flatnonzero(first)
        rank = np.arange(len(ctx)) - np.repeat(starts_idx, np.diff(np.append(starts_idx, len(ctx))))
        keep = rank < topk
        ctx, tok, cnt = ctx[keep], tok[keep], cnt[keep]
        del rank, keep, first, starts_idx
        contexts, starts, cnts = np.unique(ctx, return_index=True, return_counts=True)
        weights = np.clip(np.round(np.log2(cnt.astype(np.float64)) * 16), 1, 255).astype('u1')
        info['orders'][str(order)] = {'contexts': int(len(contexts)), 'transitions': int(len(tok)),
                                      'shards': nshards, 'minCount': minc, 'topK': topk}
        shift = 16 * (order - 2)
        first_tok = ((contexts >> np.uint64(shift)) & np.uint64(0xFFFF)).astype(np.uint32)
        shard_id = first_tok % nshards
        for sh in range(nshards):
            sel = np.flatnonzero(shard_id == sh)
            name = f'o{order}-{sh}.bin'
            if len(sel) == 0:
                write_shard(os.path.join(outdir, name), order, np.array([], np.uint64),
                            np.array([], np.uint32), np.array([], np.uint8),
                            np.array([], np.uint16), np.array([], np.uint8)); continue
            tsel = np.concatenate([np.arange(starts[i], starts[i] + cnts[i]) for i in sel])
            new_starts = np.zeros(len(sel), dtype=np.uint32)
            if len(sel) > 1: new_starts[1:] = np.cumsum(cnts[sel][:-1])
            write_shard(os.path.join(outdir, name), order, contexts[sel], new_starts,
                        cnts[sel].astype('u1'), tok[tsel].astype('u2'), weights[tsel])
        print(' ', outdir.split('/')[-2:], 'ordem', order, 'contextos', len(contexts), 'transicoes', len(tok), flush=True)
        del ctx, tok, cnt, contexts, starts, cnts, weights, first_tok, shard_id
    files = [{'name': fn, 'bytes': os.path.getsize(os.path.join(outdir, fn))}
             for fn in sorted(os.listdir(outdir))]
    info['files'] = files
    info['totalBytes'] = sum(x['bytes'] for x in files)
    info['largestFile'] = max(x['bytes'] for x in files)
    return info

manifest = {'general': {'tiers': {}}, 'modes': {}}

# ---------- modelo geral (camadas maiores que a v1) ----------
vocab_all = pickle.load(open(OLD + 'vocab_list.pkl', 'rb'))
unigram = np.load(S + 'unigram.npy')
TIERS = {
    'leve':   dict(vocab=16000, orders={3: (3, 8, 6), 2: (2, 10, 1)}),
    'media':  dict(vocab=32000, orders={4: (4, 8, 16), 3: (3, 10, 8), 2: (1, 16, 1)}),
    'grande': dict(vocab=50000, orders={4: (3, 10, 32), 3: (3, 14, 16), 2: (1, 24, 2)}),
    'maxima': dict(vocab=65536, orders={4: (2, 16, 48), 3: (2, 20, 24), 2: (1, 32, 2)}),
}
cache = {}
def merged_counts(order):
    if order not in cache:
        d = np.load(S + f'merged{order}.npz')
        cache[order] = (d['uniq'], d['counts'])
    return cache[order]
for tier, cfg in TIERS.items():
    info = build_from_counts(ROOT + 'model/' + tier, vocab_all[:cfg['vocab']],
                             unigram, merged_counts, cfg['orders'])
    manifest['general']['tiers'][tier] = info
    print(tier, 'MB', round(info['totalBytes'] / 1048576, 2), 'maior', round(info['largestFile'] / 1048576, 2), flush=True)
cache.clear()

# ---------- modelos por dominio ----------
TEXT_RE = re.compile(r"[a-zà-öø-ÿ]+(?:[-'][a-zà-öø-ÿ]+)*|\d+(?:[.,]\d+)?|[.!?…]+|[,;:()«»\"“”\-—]|\n")
CODE_RE = re.compile(r'"[^"\n]*"|\'[^\'\n]*\'|<!DOCTYPE|===|!==|==|!=|<=|>=|\+\+|--|\+=|-=|\*=|=>|</|/>|[A-Za-z_À-ÿ][\wÀ-ÿ-]*|\d+(?:\.\d+)?|\n|⇥|[^\s\w]')
def tok_text(t): return TEXT_RE.findall(t.lower())
def tok_code(t):
    out_lines = []
    for line in t.split('\n'):
        stripped = line.lstrip(' ')
        indent = (len(line) - len(stripped)) // 2
        out_lines.append('⇥' * indent + stripped)
    return CODE_RE.findall('\n'.join(out_lines))

MODES = ['conversa', 'poema', 'email', 'redacao', 'lista', 'frase',
         'codigo-html', 'codigo-css', 'codigo-js', 'codigo-python']
VARIANTS = {
    'pequeno': dict(vocab=8000, orders={4: (1, 10, 2), 3: (1, 14, 2), 2: (1, 18, 1)}),
    'grande':  dict(vocab=16000, orders={6: (1, 10, 4), 5: (1, 12, 4), 4: (1, 14, 4), 3: (1, 18, 2), 2: (1, 24, 1)}),
}

def write_shard2(path, order, ctx_ids, starts, cnts, tokens, weights):
    # PTM2: chaves como (order-1) ids u16 por contexto (suporta ordem ate 8)
    with open(path, 'wb') as f:
        f.write(b'PTM2'); f.write(bytes([order, order - 1, 0, 0]))
        f.write(np.uint32(len(ctx_ids)).tobytes()); f.write(np.uint32(len(tokens)).tobytes())
        f.write(ctx_ids.astype('<u2').tobytes())
        f.write(starts.astype('<u4').tobytes())
        f.write(cnts.astype('u1').tobytes())
        if (len(starts) * 4 + len(cnts)) % 2: f.write(b'\0')
        f.write(tokens.astype('<u2').tobytes())
        f.write(weights.astype('u1').tobytes())
    return os.path.getsize(path)

def build_mode(outdir, vocab, unigram, ids, orders_cfg):
    V = len(vocab)
    shutil.rmtree(outdir, ignore_errors=True); os.makedirs(outdir)
    with open(os.path.join(outdir, 'vocab.json'), 'w', encoding='utf-8') as f:
        json.dump(vocab, f, ensure_ascii=False, separators=(',', ':'))
    uni_w = np.clip(np.round(np.log2(unigram[:V].astype(np.float64) + 1) * 12), 0, 255).astype('u1')
    uni_w.tofile(os.path.join(outdir, 'unigram.bin'))
    info = {'vocab': V, 'orders': {}}
    for order, (minc, topk, nshards) in sorted(orders_cfg.items()):
        n = len(ids) - order + 1
        mat = np.stack([ids[k:k + n] for k in range(order)], axis=1)  # n x order
        valid = np.all(mat != 1, axis=1) & np.all(mat[:, 1:] != 0, axis=1) & (mat[:, -1] < V) & np.all(mat[:, :-1] < V, axis=1)
        mat = mat[valid]
        uniq, counts = np.unique(mat, axis=0, return_counts=True)
        del mat
        keep = counts >= minc
        uniq, counts = uniq[keep], counts[keep]
        ctx = uniq[:, :-1]; tok = uniq[:, -1].astype(np.uint32)
        # ordena por contexto (lexicografico) e contagem desc: unique ja ordena por contexto;
        # dentro do contexto, reordena por contagem usando ordenacao estavel em chaves compostas
        lex_keys = tuple([-counts.astype(np.int64)] + [ctx[:, k] for k in range(order - 2, -1, -1)])
        srt = np.lexsort(lex_keys)
        ctx, tok, counts = ctx[srt], tok[srt], counts[srt]
        first = np.ones(len(ctx), bool)
        if len(ctx) > 1: first[1:] = np.any(ctx[1:] != ctx[:-1], axis=1)
        starts_idx = np.flatnonzero(first)
        rank = np.arange(len(ctx)) - np.repeat(starts_idx, np.diff(np.append(starts_idx, len(ctx))))
        keep2 = rank < topk
        ctx, tok, counts = ctx[keep2], tok[keep2], counts[keep2]
        ctx_rows, starts, cnts = np.unique(ctx, axis=0, return_index=True, return_counts=True)
        contexts = ctx_rows
        weights = np.clip(np.round(np.log2(counts.astype(np.float64)) * 16), 1, 255).astype('u1')
        info['orders'][str(order)] = {'contexts': int(len(contexts)), 'transitions': int(len(tok)),
                                      'shards': nshards, 'minCount': minc, 'topK': topk}
        shard_id = ctx_rows[:, 0].astype(np.uint32) % nshards
        for sh in range(nshards):
            sel = np.flatnonzero(shard_id == sh)
            name = f'o{order}-{sh}.bin'
            if len(sel) == 0:
                write_shard2(os.path.join(outdir, name), order,
                             np.zeros((0, order - 1), np.uint16), np.array([], np.uint32),
                             np.array([], np.uint8), np.array([], np.uint16), np.array([], np.uint8))
                continue
            tsel = np.concatenate([np.arange(starts[i], starts[i] + cnts[i]) for i in sel])
            new_starts = np.zeros(len(sel), dtype=np.uint32)
            if len(sel) > 1: new_starts[1:] = np.cumsum(cnts[sel][:-1])
            write_shard2(os.path.join(outdir, name), order, ctx_rows[sel], new_starts,
                         cnts[sel].astype('u1'), tok[tsel].astype('u2'), weights[tsel])
        print(' ', outdir.split('/')[-2:], 'ordem', order, 'contextos', len(contexts), 'transicoes', len(tok), flush=True)
    files = [{'name': fn, 'bytes': os.path.getsize(os.path.join(outdir, fn))}
             for fn in sorted(os.listdir(outdir))]
    info['files'] = files
    info['totalBytes'] = sum(x['bytes'] for x in files)
    info['largestFile'] = max(x['bytes'] for x in files)
    return info

for mode in MODES:
    kind = 'code' if mode.startswith('codigo') else 'text'
    raw = open(S + 'corpora/' + mode + '.txt', encoding='utf-8').read()
    docs = raw.split('\n\n\f\n\n')
    tokenize = tok_code if kind == 'code' else tok_text
    doc_toks = [tokenize(d) for d in docs]
    freq = Counter()
    for dt in doc_toks: freq.update(dt)
    vocab = ['<s>', '<unk>'] + [t for t, _ in freq.most_common(16000 - 2)]
    idmap = {t: i for i, t in enumerate(vocab)}
    seqs = [np.array([0] + [idmap.get(t, 1) for t in dt], dtype=np.uint16) for dt in doc_toks]
    ids = np.concatenate(seqs)
    uni = np.bincount(ids, minlength=len(vocab)).astype(np.int64)
    manifest['modes'][mode] = {'kind': kind, 'trainTokens': int(len(ids)), 'variants': {}}
    for variant, cfg in VARIANTS.items():
        v = vocab[:cfg['vocab']]
        info = build_mode(ROOT + f'model/modes/{mode}/{variant}', v, uni, ids, cfg['orders'])
        manifest['modes'][mode]['variants'][variant] = info
        print(mode, variant, 'vocab', len(v), 'MB', round(info['totalBytes'] / 1048576, 2), flush=True)

with open(ROOT + 'model/manifest.json', 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=1)
print('manifest ok')
