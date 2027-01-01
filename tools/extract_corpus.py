# Extrai texto limpo dos dumps Wikimedia PT (CC BY-SA) em .scratch/dumps/
# e gera .scratch/new_ids.npy (ids no vocabulario da v1) + estatisticas.
import bz2, os, pickle, re, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tokenizar import tokens, normalize_old

ROOT = os.path.expanduser('~/workspace/pesos-e-tokens-web-v2/')
S = ROOT + '.scratch/'
OLD = os.path.expanduser('~/workspace/pesos-e-tokens-web/.scratch/')
vocab = pickle.load(open(OLD + 'vocab_list.pkl', 'rb'))
idmap = {t: i for i, t in enumerate(vocab)}

TEXT_RE = re.compile(r'<text[^>]*>(.*?)</text>', re.S)
TITLE_RE = re.compile(r'<title>(.*?)</title>', re.S)
NS_RE = re.compile(r'<ns>(\d+)</ns>')

def clean(wiki):
    t = wiki
    t = re.sub(r'<!--.*?-->', ' ', t, flags=re.S)
    t = re.sub(r'<ref[^>]*/>', ' ', t)
    t = re.sub(r'<ref[^>]*>.*?</ref>', ' ', t, flags=re.S)
    t = re.sub(r'\{\|.*?\|\}', ' ', t, flags=re.S)          # tabelas
    for _ in range(6):                                        # templates aninhados
        t2 = re.sub(r'\{\{[^{}]*\}\}', ' ', t)
        if t2 == t: break
        t = t2
    t = re.sub(r'\[\[(?:Categoria|Category|Ficheiro|Arquivo|File|Imagem|Image):[^\]]*\]\]', ' ', t, flags=re.I)
    t = re.sub(r'\[\[[^\]|]*\|([^\]]*)\]\]', r'\1', t)       # [[a|b]] -> b
    t = re.sub(r'\[\[([^\]]*)\]\]', r'\1', t)                # [[a]] -> a
    t = re.sub(r'\[https?://\S+\s+([^\]]*)\]', r'\1', t)
    t = re.sub(r'https?://\S+', ' ', t)
    t = re.sub(r'<[^>]+>', ' ', t)
    t = re.sub(r"'''?", '', t)
    t = re.sub(r'={2,}[^=]+={2,}', '. ', t)                  # titulos de secao
    t = re.sub(r'^[*#;:]+', ' ', t, flags=re.M)
    t = t.replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>').replace('&quot;', '"').replace('&nbsp;', ' ')
    return t

all_ids = []
stats = {}
for name in ['ptwikiquote', 'ptwikiversity', 'ptwikisource']:
    path = S + 'dumps/' + name + '.xml.bz2'
    pages = kept = ntok = known = 0
    buf = ''
    with bz2.open(path, 'rt', encoding='utf-8', errors='ignore') as f:
        while True:
            chunk = f.read(1 << 22)
            if not chunk: break
            buf += chunk
            while True:
                m = TEXT_RE.search(buf)
                if not m: break
                page = buf[:m.end()]; buf = buf[m.end():]
                pages += 1
                ns = NS_RE.search(page)
                if ns and ns.group(1) != '0':
                    continue
                text = clean(m.group(1))
                if len(text) < 200:
                    continue
                toks = tokens(text)
                if len(toks) < 30:
                    continue
                kept += 1
                ids = [0]
                for t in toks:
                    i = idmap.get(t)
                    if i is None:
                        i = idmap.get(normalize_old(t), 1)
                    ids.append(i)
                    if i != 1: known += 1
                ntok += len(toks)
                all_ids.append(np.array(ids, dtype=np.uint16))
    stats[name] = dict(pages=pages, kept=kept, tokens=ntok, known=known)
    print(name, stats[name], flush=True)

ids = np.concatenate(all_ids)
np.save(S + 'new_ids.npy', ids)
print('total ids', len(ids), 'unk frac', float((ids == 1).mean()))
import json
json.dump(stats, open(S + 'corpus_stats.json', 'w'), indent=1)
