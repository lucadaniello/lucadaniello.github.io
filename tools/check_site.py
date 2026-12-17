#!/usr/bin/env python3
"""Controlli automatici sul sito dopo l'aggiornamento mensile.

Uso (dalla radice del repo):  python3 tools/check_site.py
Esce con codice 1 se trova errori. Solo libreria standard.
"""
import os
import re
import sys
from collections import Counter
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
        "meta", "source", "track", "wbr", "path", "circle", "rect", "line",
        "polyline", "polygon", "ellipse", "stop", "use"}
errors, warnings = [], []


class TagChecker(HTMLParser):
    def __init__(self, name):
        super().__init__(convert_charrefs=True)
        self.name, self.stack, self.refs = name, [], []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        for k in ("src", "href"):
            v = a.get(k)
            if v and not re.match(r"^(https?:|mailto:|tel:|#|data:|javascript:)", v):
                self.refs.append(v.split("#")[0].split("?")[0])
        if tag not in VOID:
            self.stack.append((tag, self.getpos()[0]))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.stack.pop()

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                for t, line in self.stack[i + 1:]:
                    if t in ("div", "section", "article", "ul", "a", "span", "p"):
                        errors.append(f"{self.name}: <{t}> aperto a riga {line} non chiuso prima di </{tag}> (riga {self.getpos()[0]})")
                del self.stack[i:]
                return
        errors.append(f"{self.name}: </{tag}> senza apertura a riga {self.getpos()[0]}")


def html_files():
    for f in sorted(os.listdir(ROOT)):
        if f.endswith(".html"):
            yield f
    blog = os.path.join(ROOT, "blog")
    if os.path.isdir(blog):
        for d in sorted(os.listdir(blog)):
            p = os.path.join("blog", d, "index.html")
            if os.path.isfile(os.path.join(ROOT, p)):
                yield p


def read(p):
    with open(os.path.join(ROOT, p), encoding="utf-8") as fh:
        return fh.read()


# 1. Tag bilanciati e link locali esistenti
for f in html_files():
    text = read(f)
    c = TagChecker(f)
    c.feed(text)
    for t, line in c.stack:
        if t not in ("html", "body", "head"):
            errors.append(f"{f}: <{t}> aperto a riga {line} mai chiuso")
    if text.count("<div") != text.count("</div>"):
        errors.append(f"{f}: {text.count('<div')} <div> aperti e {text.count('</div>')} chiusi")
    base = os.path.dirname(os.path.join(ROOT, f))
    for r in set(c.refs):
        target = os.path.normpath(os.path.join(base, r))
        if r.endswith("/"):
            target = os.path.join(target, "index.html")
        if r and not os.path.exists(target):
            errors.append(f"{f}: link locale inesistente → {r}")

# 2. Pubblicazioni
res = read("research.html")
groups = re.split(r'data-pub-group="', res)[1:]
print("Pubblicazioni:")
for g in groups:
    name = g.split('"', 1)[0]
    n_cards = g.count('class="pub-card')
    print(f"  {name:<11} {n_cards} card")
dois = [d.lower().rstrip(".") for d in re.findall(r'DOI:\s*([^\s<·]+)', res)]
for d, n in Counter(dois).items():
    if n > 1:
        errors.append(f"research.html: DOI duplicato {d} ({n} volte)")
titles = [re.sub(r"\W+", " ", t).strip().lower() for t in re.findall(r'class="pub-title">(.*?)</h4>', res, re.S)]
for t, n in Counter(titles).items():
    if n > 1:
        errors.append(f"research.html: titolo duplicato «{t[:70]}»")
print(f"  badge Fascia A: {res.count('badge-fascia')}")
m = re.search(r"Metrics updated ([A-Za-z]+ \d{4})", res)
print(f"  metriche Scholar: {m.group(1) if m else 'riga non trovata'}")

# 3. Homepage: news
idx = read("index.html")
news = re.findall(r'<a href="([^"]+)" class="news-card"', idx)
print(f"News in homepage: {len(news)}")
if len(news) > 8:
    errors.append(f"index.html: {len(news)} news nel carousel (massimo 8)")
if re.search(r'class="news-card".*?<img', idx, re.S) and re.search(r'id="newsTrack".*?<img.*?</div>\s*</div>', idx, re.S):
    warnings.append("index.html: possibile immagine dentro una news-card (le anteprime devono essere solo testo)")

# 4. Blog
blog = read("blog.html")
types = set(re.findall(r'<article class="blog-post[^"]*" data-type="([a-z]+)"', blog))
filters = set(re.findall(r'data-filter="([a-z]+)"', blog))
for t in types - filters:
    errors.append(f"blog.html: tipo '{t}' senza bottone filtro")
css = read(os.path.join("css", "style.css"))
for t in types:
    if f".news-tag.tag-{t}" not in css:
        errors.append(f"css/style.css: manca il colore per il tipo '{t}'")
posts = re.findall(r'class="blog-post-title"><a href="([^"]+)"', blog)
dirs = sorted(d for d in os.listdir(os.path.join(ROOT, "blog")) if os.path.isdir(os.path.join(ROOT, "blog", d)))
for d in dirs:
    if f"blog/{d}/" not in posts:
        warnings.append(f"blog/{d}/ non ha una card in blog.html")
print(f"Post del blog: {len(dirs)} cartelle, {len(posts)} card")

# 5. Duplicati in teaching e outreach
tea = read("teaching.html")
for t, n in Counter(re.findall(r'teaching-card-title">([^<]+)', tea)).items():
    if n > 1:
        errors.append(f"teaching.html: corso duplicato «{t}»")
out = read("outreach.html")
confs = re.findall(r'conf-acronym">([^<]+)<.*?conf-name">([^<]+)', out, re.S)
for (acr, name), n in Counter(confs).items():
    if n > 1:
        errors.append(f"outreach.html: convegno duplicato «{acr} – {name[:60]}»")
for acr, n in Counter(a for a, _ in confs).items():
    if n > 1:
        warnings.append(f"outreach.html: {n} card con sigla «{acr}» (ok solo se sono eventi diversi)")

# 6. Dati personali da non pubblicare
for f in html_files():
    text = read(f)
    for pat, what in ((r"gmail\.com", "email gmail"), (r"DNLLCU", "codice fiscale"), (r"334\s?1490366", "numero di telefono")):
        if re.search(pat, text, re.I):
            errors.append(f"{f}: contiene {what}")

for w in warnings:
    print("AVVISO:", w)
for e in errors:
    print("ERRORE:", e)
print("OK" if not errors else f"{len(errors)} errori")
sys.exit(1 if errors else 0)
