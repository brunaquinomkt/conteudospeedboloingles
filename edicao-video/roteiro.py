"""Roteiro da edição: correções de legenda, palavras-chave, títulos e efeitos sonoros.
Gera props.json (para o Remotion) e sfx.json (para a mixagem de áudio)."""
import json, unicodedata, re

words = json.load(open('words.json'))
DUR = 73.63

# Correções de transcrição
CORR = {'botoxes': 'botox', 'Nutri': 'Nutri', 'Reconstrução': 'Reconstrução'}
for w in words:
    w['w'] = re.sub(r'^botoxes', 'botox', w['w'])

def norm(s):
    return re.sub(r'[^\w]', '', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode())

def t(palavra, depois=0.0):
    """Início da primeira ocorrência de `palavra` depois de `depois` segundos."""
    for w in words:
        if w['start'] >= depois and norm(w['w']) == norm(palavra):
            return w['start']
    raise ValueError(palavra)

KEYWORDS = ['fino', 'ralo', 'quebradiço', 'ressecado', 'solução', 'massa', 'proteínas', 'lipídios',
            'pontas', 'hidratação', 'encorpado', 'Reconstrução', 'danificados', 'maciez', 'constância',
            'maravilhosa', 'incrível', 'cupom']

V, M, N = '#6E1F2F', '#4A2C1F', '#E6D2BF'
S = lambda txt, s='sans', **k: {'t': txt, 's': s, **k}

blocos = [
    # Gancho
    dict(start=0.0, end=5.7, pos='topo', linhas=[
        {'segs': [S('progressiva, luzes, botox…')]},
        {'segs': [S('cabelo ', 'serif'), S('fino', 'serifI')]},
        {'segs': [S('& ressecado', 'serif'), S('?', 'serifI')]},
    ], delays=[0.1, t('fino') - 0.0, t('ressecado') - 0.0]),
    # Tem solução (selo)
    dict(start=t('sim') - 0.1, end=9.0, pos='topo', caixa=M, linhas=[
        {'segs': [S('sim, tem', 'sansB')]},
        {'segs': [S('solução', 'serifI')], 'pop': True},
    ], delays=[0, t('solução') - t('sim') + 0.1]),
    # Reposição de massa
    dict(start=9.2, end=14.6, pos='topo', linhas=[
        {'segs': [S('cabelo com química pede mais')]},
        {'segs': [S('reposição de ', 'serif'), S('massa', 'serifI')]},
    ], delays=[0.1, t('massa') - 9.2]),
    # Lista de perdas -> essenciais
    dict(start=t('perda'), end=24.8, pos='topo', align='left', linhas=[
        {'segs': [S('ESSENCIAIS PARA', 'caps')]},
        {'segs': [S('resistência', 'serifP')]},
        {'segs': [S('elasticidade', 'serifP')]},
        {'segs': [S('proteção', 'serifP')]},
    ], delays=[0, t('resistência') - t('perda'), t('elasticidade') - t('perda'), t('proteção') - t('perda')]),
    # Fino, ralo, ressecado (repetição)
    dict(start=27.3, end=31.0, pos='topo', linhas=[
        {'segs': [S('cada vez mais')]},
        {'segs': [S('fino', 'serifI'), S(', ralo', 'serif')]},
    ], delays=[0, t('fino', 27) - 27.3]),
    # Pontas
    dict(start=31.3, end=34.9, pos='topo', linhas=[
        {'segs': [S('principalmente nas', 'sans')]},
        {'segs': [S('pontas', 'serifI')], 'pop': True},
    ], delays=[0, t('pontas') - 31.3]),
    # Hidratação não basta (selo vinho)
    dict(start=35.1, end=37.3, pos='topo', caixa=V, linhas=[
        {'segs': [S('não adianta só', 'sansB')]},
        {'segs': [S('hidratação', 'serifI')], 'pop': True},
    ], delays=[0, t('hidratação') - 35.1]),
    # Máscara de nutrição/reconstrução
    dict(start=t('incluir'), end=47.1, pos='topo', linhas=[
        {'segs': [S('MÁSCARA DE', 'caps')]},
        {'segs': [S('Nutri', 'serif')]},
        {'segs': [S('Reconstrução', 'serifI')], 'pop': True},
    ], delays=[0, t('Nutri') - t('incluir'), t('Reconstrução') - t('incluir')]),
    # Constância (script, como "empresa" na referência)
    dict(start=52.7, end=56.7, pos='topo', linhas=[
        {'segs': [S('não basta fazer uma vez')]},
        {'segs': [S('constância', 'script')], 'pop': True},
    ], delays=[0, t('constância') - 52.7]),
    # Indicação do produto
    dict(start=56.7, end=63.7, pos='topo', linhas=[
        {'segs': [S('MINHA INDICAÇÃO', 'caps')]},
        {'segs': [S('Serra Minas', 'serifI')], 'pop': True},
    ], delays=[0, t('Serra') - 56.7]),
    # Cheiro incrível
    dict(start=63.8, end=66.9, pos='topo', linhas=[
        {'segs': [S('e o cheiro é')]},
        {'segs': [S('incrível', 'serifI')], 'pop': True},
    ], delays=[0, t('incrível') - 63.8]),
    # Cupom (selo marrom)
    dict(start=t('cupom') - 0.3, end=70.5, pos='topo', caixa=M, linhas=[
        {'segs': [S('tem cupom de', 'sansB')]},
        {'segs': [S('desconto', 'serifI')], 'pop': True},
        {'segs': [S('BRUNAQUINO10', 'cupom')], 'pop': True},
    ], delays=[0, 0.5, 1.0]),
    # Encerramento
    dict(start=70.5, end=DUR, pos='topo', linhas=[
        {'segs': [S('até a próxima,', 'serif')]},
        {'segs': [S('divas', 'script')], 'pop': True},
        {'segs': [S('BRUNAQUINO10', 'cupom')]},
    ], delays=[0.1, t('divas') - 70.5, 0.6]),
]

# Efeitos sonoros: whoosh na entrada de cada título, pop nos destaques, brilho/ding em momentos-chave
sfx = []
for b in blocos:
    sfx.append({'file': 'whoosh', 'at': round(b['start'], 3), 'vol': 0.35})
    for l, d in zip(b['linhas'], b['delays']):
        if l.get('pop'):
            sfx.append({'file': 'pop', 'at': round(b['start'] + d, 3), 'vol': 0.5})
sfx += [
    {'file': 'brilho', 'at': t('solução'), 'vol': 0.45},
    {'file': 'brilho', 'at': t('Serra') - 0.1, 'vol': 0.45},
    {'file': 'ding', 'at': t('cupom'), 'vol': 0.4},
    {'file': 'brilho', 'at': t('divas'), 'vol': 0.4},
]

json.dump({'video': 'video.mp4', 'duracao': DUR, 'words': [{k: w[k] for k in ('w', 'start', 'end')} for w in words],
           'keywords': KEYWORDS, 'blocos': blocos}, open('props.json', 'w'), ensure_ascii=False, indent=1)
json.dump(sfx, open('sfx.json', 'w'), indent=1)
print(len(blocos), 'blocos,', len(sfx), 'efeitos')
