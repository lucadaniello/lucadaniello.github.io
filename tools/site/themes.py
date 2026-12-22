"""A small thematic map (strategic diagram) of Luca's own publications.
Themes are groups of title keywords; positions follow Callon's centrality
and density on the keyword co-occurrence network, as in bibliometrix's
thematicMap: centrality = 10 * sum of equivalence indexes with keywords of
other themes, density = 100 * sum of internal equivalence indexes / n."""
import re, html, json, itertools, statistics

THEMES = [
  ('Science mapping', ['science mapping', r'thematic evolution', r'conceptual structure', r'thematic atlas',
                       r'\bmapping\b', r'intellectual structure', r'evolution(ary)?', r'longitudinal']),
  ('Bibliometrics', [r'bibliometri', r'scientometric', r'reference matching', r'scientific production',
                     r'scientific productivity', r'research trends', r'literature review', r'scientific literature',
                     r'scientific publication']),
  ('Text mining & NLP', [r'text analysis', r'textual', r'word2vec', r'semantic', r'\bframes?\b', r'language',
                         r'keyword', r'computational', r'multilayer network', r'thematic analysis', r'evocation']),
  ('Social representations', [r'social representations?', r'discourse', r'climate', r'energy', r'digital',
                               r'social media', r'culturomic', r'\bnews\b', r'public (debate|sphere)']),
  ('Academic health centres', [r'academic (health|medical)', r'academic hospitals', r'health science cent',
                               r'healthcare', r'\baous?\b', r'irccs', r'\bhealth\b', r'oncological']),
  ('Research evaluation', [r'evaluation', r'\bimpact\b', r'quality', r'indicators', r'decision-making',
                           r'dashboard', r'knowledge claims', r'contributions?', r'performance', r'larsen']),
  ('Knowledge synthesis', [r'knowledge', r'conoscenza', r'summari[sz]ation', r'extract']),
  ('Open-source tools', [r'shiny', r'\bapp\b', r'application', r'workflow', r'pipeline', r'algorithm', r'\btall\b', r'reproducible']),
  ('AI & machine learning', [r'random forest', r'machine learning', r'artificial intelligence', r'\bai\b', r'pls-sem']),
  ('Tourism & sustainability', [r'tourism', r'sustainability', r'\brail\b', r'conservation']),
  ('Oral medicine', [r'burning mouth', r'oral lichen planus', r'orofacial', r'dentistry', r'dental', r'\bpain\b',
                     r'anxiety', r'depression', r'cognitive', r'hypertension', r'patients', r'case[- ]control',
                     r'cross-sectional', r'multicentric', r'covid-19']),
]


def load(path):
    src = open(path, encoding='utf-8').read()
    out = []
    for y, t in re.findall(r'<div class="pub-year">(\d{4})</div>.*?<h[34] class="pub-title">(.*?)</h[34]>', src, re.S):
        out.append((int(y), html.unescape(re.sub('<[^>]+>', '', t)).lower()))
    return out


def strategic(works):
    kw_theme = {}
    for th, pats in THEMES:
        for p in pats:
            kw_theme[(th, p)] = th
    occ = {}  # keyword -> set(work idx)
    for i, (_, t) in enumerate(works):
        for (th, p) in kw_theme:
            if re.search(p, t):
                occ.setdefault((th, p), set()).add(i)
    kws = list(occ)
    c = {k: len(occ[k]) for k in kws}
    def e(a, b):
        cij = len(occ[a] & occ[b])
        return cij * cij / (c[a] * c[b]) if cij else 0.0
    res = []
    for th, _ in THEMES:
        K = [k for k in kws if k[0] == th]
        if not K:
            continue
        docs = set().union(*(occ[k] for k in K))
        cen = 10 * sum(e(a, b) for a in K for b in kws if b[0] != th)
        den = 100 * sum(e(a, b) for a, b in itertools.combinations(K, 2)) / len(K)
        res.append(dict(theme=th, n=len(docs), centrality=round(cen, 2), density=round(den, 2),
                        keywords=[k[1] for k in sorted(K, key=lambda k: -c[k])][:4]))
    return res


def quadrants(res, min_n=2):
    res = [r for r in res if r['n'] >= min_n]
    mc = statistics.median(r['centrality'] for r in res)
    md = statistics.median(r['density'] for r in res)
    for r in res:
        hi_c, hi_d = r['centrality'] >= mc, r['density'] >= md
        r['quadrant'] = {(True, True): 'Motor', (False, True): 'Niche', (False, False): 'Emerging or declining', (True, False): 'Basic'}[(hi_c, hi_d)]
    return res, mc, md


if __name__ == '__main__':
    import sys
    works = load(sys.argv[1])
    for label, sel in [('All', works), ('2021-23', [w for w in works if w[0] <= 2023]), ('2024-26', [w for w in works if w[0] >= 2024])]:
        res, mc, md = quadrants(strategic(sel))
        print(f'\n== {label}: {len(sel)} works · median centrality {mc:.2f} · median density {md:.2f}')
        for r in sorted(res, key=lambda r: (-r['centrality'])):
            print(f"  {r['theme']:26s} n={r['n']:2d}  C={r['centrality']:6.2f}  D={r['density']:7.2f}  {r['quadrant']:22s} {', '.join(r['keywords'][:3])}")


READABLE = {r'\bmapping\b': 'mapping', r'evolution(ary)?': 'evolution', r'social representations?': 'social representations',
            r'academic (health|medical)': 'academic health', r'health science cent': 'health science centres',
            r'\baous?\b': 'AOU', r'summari[sz]ation': 'summarization', r'case[- ]control': 'case-control',
            r'bibliometri': 'bibliometrics', r'scientometric': 'scientometrics', r'\bimpact\b': 'impact',
            r'\bframes?\b': 'frames', r'\bnews\b': 'news', r'\bhealth\b': 'health', r'\bai\b': 'AI', r'\bapp\b': 'app',
            r'\btall\b': 'TALL', r'\bpain\b': 'pain', r'\brail\b': 'rail', r'public (debate|sphere)': 'public debate',
            r'contributions?': 'contributions', r'extract': 'extraction', r'irccs': 'IRCCS', r'covid-19': 'COVID-19',
            r'pls-sem': 'PLS-SEM', r'word2vec': 'Word2Vec', r'shiny': 'Shiny', r'conoscenza': 'conoscenza'}


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def map_data(path):
    works = load(path)
    periods = [('2021–23', 2021, 2023), ('2024–26', 2024, 2026), ('All years', 0, 9999)]
    out = {'periods': {}, 'order': [p[0] for p in periods], 'total': len(works)}
    for label, a, b in periods:
        sel = [w for w in works if a <= w[0] <= b]
        res, mc, md = quadrants(strategic(sel))
        out['periods'][label] = {
            'from': min(w[0] for w in sel), 'to': max(w[0] for w in sel), 'works': len(sel),
            'mc': mc, 'md': md,
            'themes': [{'theme': r['theme'], 'slug': slug(r['theme']), 'n': r['n'], 'c': r['centrality'],
                        'd': r['density'], 'q': r['quadrant'],
                        'kw': [READABLE.get(k, k) for k in r['keywords'][:3]]} for r in res]}
    return out


def patterns():
    return {slug(t): {'name': t, 'p': p} for t, p in THEMES}


# broad topic of a paper, used to colour the co-authors in the network
MACRO = {'Science mapping': 'bib', 'Bibliometrics': 'bib', 'Research evaluation': 'bib', 'Knowledge synthesis': 'bib',
         'AI & machine learning': 'bib', 'Text mining & NLP': 'txt', 'Social representations': 'txt', 'Open-source tools': 'txt',
         'Academic health centres': 'hlt', 'Tourism & sustainability': 'tour', 'Oral medicine': 'med'}


def topic(title, med):
    if med:
        return 'med'
    t = html.unescape(re.sub('<[^>]+>', '', title)).lower()
    order = ['med', 'hlt', 'tour', 'txt', 'bib']
    sc = {}
    for th, pats in THEMES:
        sc[MACRO[th]] = sc.get(MACRO[th], 0) + sum(1 for p in pats if re.search(p, t))
    best = max(order, key=lambda g: (sc.get(g, 0), -order.index(g)))
    return best if sc.get(best) else 'oth'
