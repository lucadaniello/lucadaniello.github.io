"""Recompute the numbers and data that the pages derive from other pages.
Run it from the root of the repository after every update:

    python3 tools/site/refresh.py

It rewrites, in place and only where something changed:
- index.html: the thematic map data, the four figures under the hero, the "Latest" line;
- publications.html: the counter of publications, the theme patterns used by the map links;
- research.html: the author lists behind the co-author network;
- outreach.html: the conference counts (title, stamp, each year), the note on online talks;
- js/site.js: the blog posts in the quick search; js/geo.js when a new country appears;
- every page: "Last updated <month year>" in the footer.
Only the standard library is used (plus the two modules next to this file)."""
import datetime, glob, html, json, os, re, sys, unicodedata

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import themes, geo  # noqa: E402

changed = []


def rd(p):
    return open(os.path.join(ROOT, p), encoding='utf-8').read()


def wr(p, old, new):
    if new != old:
        open(os.path.join(ROOT, p), 'w', encoding='utf-8').write(new)
        changed.append(p)


def sub1(pat, rep, s, what):
    out, n = re.subn(pat, rep, s, count=1, flags=re.S)
    if n != 1:
        sys.exit(f'refresh: not found in the page: {what}')
    return out


def text(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s)).strip()


# ── publications ────────────────────────────────────────────────
pubs = rd('publications.html')
cards = []
for g in re.finditer(r'<div class="pub-group" data-pub-group="(\w+)">(.*?)(?=<div class="pub-group" data-pub-group=|<p class="pub-empty")', pubs, re.S):
    for c in re.finditer(r'<article class="pub-card"( data-med="1")?[^>]*>(.*?)</article>', g.group(2), re.S):
        body = c.group(2)
        f = lambda p: (re.search(p, body, re.S) or [None, ''])[1]
        cards.append(dict(group=g.group(1), med=bool(c.group(1)), year=f(r'<div class="pub-year">(.*?)</div>'),
                          title=f(r'<h3 class="pub-title">(.*?)</h3>'), meta=f(r'<p class="pub-meta">(.*?)</p>')))
n_pubs = sum(c['group'] in ('journal', 'book', 'conference') for c in cards)


# co-authors, parsed like the script of the page does (js/site.js, parseAuthors)
def norm(s):
    s = unicodedata.normalize('NFD', s)
    s = ''.join(ch for ch in s if not unicodedata.combining(ch))
    return re.sub(r'\s+', ' ', s.replace('’', "'").replace('`', "'")).strip()


def inits(t):
    t = re.sub(r'\s', '', t)
    t = re.sub(r'([A-Z])(?=[A-Z])', r'\1.', t)
    return re.sub(r'([A-Z])$', r'\1.', t)


def authors(raw):
    toks = [t.strip() for t in re.split(r',|&|…|\.\.\.', norm(text(raw))) if t.strip()]
    out, pending = [], None
    is_init = lambda t: re.fullmatch(r'([A-Z]\.?\s?-?){1,3}', re.sub(r'\s', '', t)) and len(re.sub(r'[.\s-]', '', t)) <= 3
    for t in toks:
        if re.search(r'^SIPMO|Society', t, re.I):
            continue
        one = re.match(r"^(.*[a-z'].*?)\s+((?:[A-Z]\.?\s?){1,3})$", t)
        if is_init(t) and pending:
            out.append(f'{pending}, {inits(t)}'); pending = None
        elif one and not pending:
            out.append(f'{one.group(1).strip()}, {inits(one.group(2))}')
        else:
            if pending:
                out.append(pending)
            pending = t
    if pending:
        out.append(pending)
    return [n for n in out if ',' in n]


keys = {re.sub(r"[^a-z,']", '', a.lower()) for c in cards for a in authors(c['meta'])}
n_coauthors = len(keys - {"d'aniello,l"})

s = pubs
s = sub1(r'(<div class="n" data-count=")\d+(">)[\d,]+(</div><div class="l">Publications)', rf'\g<1>{n_pubs}\g<2>{n_pubs}\g<3>', s, 'publication counter')
n_pre = sum(c['group'] == 'preprint' for c in cards)
s = re.sub(r'\d+ more working papers? below', f'{n_pre} more working {"paper" if n_pre == 1 else "papers"} below', s)
for grp in ('journal', 'book', 'conference', 'preprint'):
    n = sum(c['group'] == grp for c in cards)
    s = re.sub(rf'(<div class="pub-group" data-pub-group="{grp}">\s*<h3 class="pub-group-title">.*?<span class="count" data-group-count>)\d+', rf'\g<1>{n}', s, count=1, flags=re.S)
s = sub1(r'(<script type="application/json" id="theme-patterns">).*?(</script>)', lambda m: m.group(1) + json.dumps(themes.patterns(), ensure_ascii=False) + m.group(2), s, 'theme patterns')
wr('publications.html', pubs, s)

res = rd('research.html')
data = [{'m': c['meta'], 'd': 1 if c['med'] else 0, 'g': themes.topic(c['title'], c['med'])} for c in cards]
s = sub1(r'(<script type="application/json" id="coauthor-data">).*?(</script>)',
         lambda m: m.group(1) + json.dumps(data, ensure_ascii=False).replace('</', '<\\/') + m.group(2), res, 'co-author data')
wr('research.html', res, s)

# ── teaching: how many doctoral courses, schools and seminars ──
teach = rd('teaching.html')
n_sem = len(re.findall(r'<tr data-reveal>', teach))
wr('teaching.html', teach, re.sub(r'(<p class="stamp">)\d+ entries since', rf'\g<1>{n_sem} entries since', teach))

# ── outreach ────────────────────────────────────────────────────
out = rd('outreach.html')
lis = re.findall(r'<li data-year="(\d{4})" data-kind="(\w+)" data-city="([^"]*)"[^>]*>(.*?)</li>', out, re.S)
n_conf, n_int = len(lis), sum(k == 'intl' for _, k, _, _ in lis)
n_talks = sum(max(1, b.count('class="talk"')) for *_, b in lis)
n_online = sum(c == 'Online' for _, _, c, _ in lis)
s = sub1(r'(<h2 class="sec-title">)\d+ conferences, <em>\d+ international</em>', rf'\g<1>{n_conf} conferences, <em>{n_int} international</em>', out, 'conference title')
s = sub1(r'(<p class="stamp">)\d+ talks since (\d{4})', rf'\g<1>{n_talks} talks since \g<2>', s, 'talks stamp')
s = re.sub(r'; \d+ were online and are not on the map', f'; {n_online} were online and are not on the map', s)


def year_block(m):
    y, block = m.group(1), m.group(0)
    ks = re.findall(r'<li data-year="\d{4}" data-kind="(\w+)"', block)
    ni, nn = ks.count('intl'), len(ks) - ks.count('intl')
    kinds = ' · '.join(x for x in [f'{ni} international' if ni else '', f'{nn} national' if nn else ''] if x)
    block = re.sub(r'<span class="cy-n">.*?</span>', f'<span class="cy-n">{len(ks)} {"conference" if len(ks) == 1 else "conferences"}</span>', block, count=1)
    return re.sub(r'<span class="cy-k">.*?</span>', f'<span class="cy-k">{kinds}</span>', block, count=1)


s = re.sub(r'<details class="conf-year" data-year="(\d{4})">.*?</details>', year_block, s, flags=re.S)
wr('outreach.html', out, s)
countries = {c for c in re.findall(r'data-country="([^"]+)"', s)}
gj = rd('js/geo.js')
have = set((re.search(r'visited: ([A-Z,]*)', gj) or [None, ''])[1].split(',')) - {''}
want = geo.codes(countries) if countries else set()
if want and want != have:
    geo.build(os.path.join(ROOT, 'js/geo.js'), want)
    changed.append('js/geo.js')

# ── blog: latest news on the home page, posts in the quick search ──
blog = rd('blog.html')
posts = []
for m in re.finditer(r'<article class="post" data-type="(\w+)".*?<div class="post-meta"><span class="type [^"]*">(.*?)</span><span>(.*?)</span></div>\s*<h2><a href="([^"]+)">(.*?)</a></h2>', blog, re.S):
    t, label, date, href, title = m.groups()
    d = datetime.datetime.strptime(date.strip(), '%d %B %Y')
    posts.append(dict(label=text(label), date=d, href=href, title=title.strip()))
if posts:
    p = posts[0]
    home = rd('index.html')
    s = sub1(r'(<a class="latest hero-fade" href=")[^"]*(">.*?<span class="latest-t">).*?(</span><span class="latest-d">).*?(</span>)',
             lambda m: f'{m.group(1)}{p["href"]}{m.group(2)}{p["title"]}{m.group(3)}{p["date"].day} {p["date"]:%b %Y}{m.group(4)}', home, 'latest line')
    home = s
else:
    home = rd('index.html')

# ── home page: thematic map and the four figures ────────────────
d = themes.map_data(os.path.join(ROOT, 'publications.html'))
P = d['periods']['2024–26']
groups = {}
for t in P['themes']:
    groups.setdefault(t['q'], []).append(f"{t['theme']} ({t['n']})")
desc = 'Thematic map, 2024–26. ' + ' '.join(f"{q} themes: {', '.join(v)}." for q, v in groups.items())
s = home
s = sub1(r'(<script type="application/json" id="tmap-data">).*?(</script>)', lambda m: m.group(1) + json.dumps(d, ensure_ascii=False).replace('</', '<\\/') + m.group(2), s, 'map data')
s = sub1(r'(<p class="visually-hidden" id="tm-desc">).*?(</p>)', lambda m: m.group(1) + desc + m.group(2), s, 'map description')
s = sub1(r'(The topics of my )\d+( publications)', rf'\g<1>{d["total"]}\g<2>', s, 'map note')
n_pkgs = len(re.findall(r'<section class="pkg" id=', rd('software.html')))
figs = {'Publications': (n_pubs, ''), 'Co-authors': (n_coauthors // 10 * 10, '+'),
        'Conference talks': (n_conf // 5 * 5, '+'), 'Open-source R packages': (n_pkgs, '')}
for label, (n, suf) in figs.items():
    sfx = ' data-suffix="+"' if suf else ''
    s = sub1(rf'<span class="stat-n" data-count="\d+"(?: data-suffix="\+")?>[\d,]+\+?(</span><span class="stat-l">{re.escape(label)} )',
             lambda m: f'<span class="stat-n" data-count="{n}"{sfx}>{n}{suf}' + m.group(1), s, f'figure {label}')
wr('index.html', rd('index.html'), s)

# ── quick search: the blog posts ────────────────────────────────
js = rd('js/site.js')
q = lambda v: "'" + v.replace('\\', '\\\\').replace("'", "\\'") + "'"
entries = ''.join(f"            ['Post', {q(text(p['title']))}, '{p['date'].day} {p['date']:%b %Y} · {p['label']}', '{p['href']}'],\n" for p in posts)
s = sub1(r'(            /\* posts: rewritten by tools/site/refresh\.py from blog\.html \*/\n).*?(            /\* end of posts \*/)', lambda m: m.group(1) + entries + m.group(2), js, 'posts in js/site.js')
wr('js/site.js', js, s)

# ── footers: month of this update ───────────────────────────────
month = datetime.date.today().strftime('%B %Y')
for p in sorted(glob.glob(os.path.join(ROOT, '*.html')) + glob.glob(os.path.join(ROOT, 'blog', '*', 'index.html'))):
    rel = os.path.relpath(p, ROOT)
    old = rd(rel)
    wr(rel, old, re.sub(r'Last updated [A-Z][a-z]+ \d{4}', f'Last updated {month}', old))

print(f'{n_pubs} publications, {n_coauthors} co-authors, {n_conf} conferences ({n_int} international, {n_talks} talks, {n_online} online), {n_pkgs} packages, {len(posts)} posts')
print('changed:', ', '.join(sorted(set(changed))) if changed else 'nothing')
