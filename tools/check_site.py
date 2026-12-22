#!/usr/bin/env python3
"""Controlli automatici sul sito dopo l'aggiornamento mensile.

Uso (dalla radice del repo):  python3 tools/check_site.py
Esce con codice 1 se trova errori. Solo libreria standard.
"""
import json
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
        for k in ("href", "src"):
            if a.get(k):
                self.refs.append(a[k])
        if tag not in VOID:
            self.stack.append((tag, self.getpos()[0]))

    def handle_startendtag(self, tag, attrs):
        for k in ("href", "src"):
            if dict(attrs).get(k):
                self.refs.append(dict(attrs)[k])

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack or self.stack[-1][0] != tag:
            errors.append(f"{self.name}: </{tag}> alla riga {self.getpos()[0]} non chiude nulla"
                          + (f" (aperto <{self.stack[-1][0]}> alla riga {self.stack[-1][1]})" if self.stack else ""))
            return
        self.stack.pop()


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


def text(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", s)).strip()


# 1. Tag bilanciati, link e immagini locali esistenti, niente resti del prototipo
for f in html_files():
    page = read(f)
    tc = TagChecker(f)
    tc.feed(page)
    for tag, line in tc.stack:
        if tag not in ("html", "body", "head"):
            errors.append(f"{f}: <{tag}> aperto alla riga {line} e mai chiuso")
    for ref in tc.refs:
        if re.match(r"^(https?:|mailto:|tel:|#|data:|javascript:)", ref):
            continue
        p = os.path.normpath(os.path.join(ROOT, os.path.dirname(f), ref.split("#")[0].split("?")[0]))
        if ref.split("#")[0].split("?")[0].endswith("/"):
            p = os.path.join(p, "index.html")
        if not os.path.exists(p):
            errors.append(f"{f}: link o immagine inesistente «{ref}»")
    if 'class="proto"' in page or "noindex" in page:
        errors.append(f"{f}: contiene ancora la barra del prototipo o il noindex")

# 2. Pubblicazioni
pubs = read("publications.html")
groups = {}
for g in re.finditer(r'<div class="pub-group" data-pub-group="(\w+)">(.*?)(?=<div class="pub-group" data-pub-group=|<p class="pub-empty")', pubs, re.S):
    groups[g.group(1)] = re.findall(r'<article class="pub-card"[^>]*>(.*?)</article>', g.group(2), re.S)
cards = [c for v in groups.values() for c in v]
for c in cards:
    for part in ("pub-year", "pub-title", "pub-meta", "pub-venue"):
        if f'class="{part}"' not in c:
            errors.append(f"publications.html: una card senza {part}: «{text(c)[:70]}»")
dois = [d.lower().rstrip(".") for c in cards for d in re.findall(r"DOI:\s*(10\.[^\s<·]+)", c)]
for d, n in Counter(dois).items():
    if n > 1:
        errors.append(f"publications.html: DOI ripetuto {d}")
titles = [text(t).lower() for c in cards for t in re.findall(r'<h3 class="pub-title">(.*?)</h3>', c, re.S)]
for t, n in Counter(titles).items():
    if n > 1:
        errors.append(f"publications.html: titolo ripetuto «{t[:70]}»")
n_pubs = sum(len(groups.get(k, [])) for k in ("journal", "book", "conference"))
fascia = sum('class="badge-fascia"' in c for c in cards)

# 3. Dati derivati allineati (altrimenti: python3 tools/site/refresh.py)
home = read("index.html")
m = re.search(r'<span class="stat-n" data-count="(\d+)"[^>]*>[^<]*</span><span class="stat-l">Publications', home)
if not m or int(m.group(1)) != n_pubs:
    errors.append(f"index.html: la cifra Publications non è {n_pubs}: esegui python3 tools/site/refresh.py")
m = re.search(r'<script type="application/json" id="tmap-data">(.*?)</script>', home, re.S)
if not m or json.loads(m.group(1).replace("<\\/", "</"))["total"] != len(cards):
    errors.append("index.html: la mappa tematica non è aggiornata: esegui python3 tools/site/refresh.py")
m = re.search(r'<script type="application/json" id="coauthor-data">(.*?)</script>', read("research.html"), re.S)
if not m or len(json.loads(m.group(1).replace("<\\/", "</"))) != len(cards):
    errors.append("research.html: la rete dei coautori non è aggiornata: esegui python3 tools/site/refresh.py")

# 4. Didattica
teach = read("teaching.html")
courses = [text(t).lower() for t in re.findall(r'<div class="en">(.*?)(?:<span class="now">.*?</span>)?</div>', teach, re.S)]
for c, n in Counter(courses).items():
    if n > 1:
        errors.append(f"teaching.html: corso ripetuto «{c}»")
seminars = len(re.findall(r'<tr data-reveal>', teach))

# 5. Convegni
out = read("outreach.html")
confs = []
for y, block in re.findall(r'<details class="conf-year" data-year="(\d{4})">(.*?)</details>', out, re.S):
    for li in re.findall(r"<li [^>]*>.*?</li>", block, re.S):
        attrs = dict(re.findall(r'(data-[a-z]+)="([^"]*)"', li.split(">", 1)[0]))
        acr = text((re.search(r'<span class="acr">(.*?)<small>', li, re.S) or [None, ""])[1])
        name = text((re.search(r'<span class="nm">(.*?)(?:<em class="talk">|</span>)', li, re.S) or [None, ""])[1])
        confs.append((acr, name))
        if attrs.get("data-year") != y:
            errors.append(f"outreach.html: «{acr}» sta nel blocco {y} ma ha data-year={attrs.get('data-year')}")
        if attrs.get("data-kind") not in ("intl", "nat"):
            errors.append(f"outreach.html: «{acr}» senza data-kind intl/nat")
        if attrs.get("data-city") != "Online" and not ("data-lat" in attrs and "data-lon" in attrs and "data-country" in attrs):
            errors.append(f"outreach.html: «{acr}» senza data-lat, data-lon o data-country (non comparirebbe sulla mappa)")
years = re.findall(r'<details class="conf-year" data-year="(\d{4})">', out)
if years != sorted(years, reverse=True) or len(years) != len(set(years)):
    errors.append("outreach.html: i blocchi degli anni devono essere uno per anno, dal più recente")
for (acr, name), n in Counter(confs).items():
    if n > 1:
        errors.append(f"outreach.html: convegno duplicato «{acr} – {name[:60]}»")
for acr, n in Counter(a for a, _ in confs).items():
    if n > 1:
        warnings.append(f"outreach.html: {n} convegni con sigla «{acr}» (ok solo se sono eventi diversi)")

# 6. Blog: card, post, tipi, riga "Latest"
blog = read("blog.html")
listed = re.findall(r'<article class="post" data-type="(\w+)".*?<h2><a href="blog/([^/"]+)/">', blog, re.S)
folders = sorted(d for d in os.listdir(os.path.join(ROOT, "blog")) if os.path.isfile(os.path.join(ROOT, "blog", d, "index.html")))
for slug in set(folders) - {s for _, s in listed}:
    errors.append(f"blog.html: manca la card del post blog/{slug}/")
for slug in {s for _, s in listed} - set(folders):
    errors.append(f"blog.html: la card punta a blog/{slug}/ che non esiste")
css = read("css/site.css")
for t in sorted({t for t, _ in listed}):
    if f".type.t-{t}::before" not in css:
        errors.append(f"css/site.css: manca il colore del tipo «{t}» (.type.t-{t}::before)")
    if f'data-filter="{t}"' not in blog:
        errors.append(f"blog.html: manca il bottone filtro per il tipo «{t}»")
if listed:
    m = re.search(r'<a class="latest hero-fade" href="blog/([^/"]+)/"', home)
    if not m or m.group(1) != listed[0][1]:
        errors.append("index.html: la riga Latest non punta al post più recente: esegui python3 tools/site/refresh.py")

# 7. Dati personali da non pubblicare
for f in html_files():
    page = read(f)
    for pat, what in ((r"gmail\.com", "email gmail"), (r"DNLLCU", "codice fiscale"), (r"334\s?1490366", "numero di telefono")):
        if re.search(pat, page, re.I):
            errors.append(f"{f}: contiene {what}")

print(f"Pubblicazioni: {len(groups.get('journal', []))} articoli · {len(groups.get('book', []))} libri · "
      f"{len(groups.get('conference', []))} proceedings (totale {n_pubs}) · {len(groups.get('preprint', []))} working paper")
print(f"Badge Fascia A: {fascia}")
print(f"Didattica: {len(courses)} corsi, {seminars} tra corsi di dottorato, scuole e seminari")
print(f"Convegni: {len(confs)} in {len(years)} anni")
print(f"Post del blog: {len(folders)} cartelle, {len(listed)} card")
for w in warnings:
    print("AVVISO:", w)
for e in errors:
    print("ERRORE:", e)
print("OK" if not errors else f"{len(errors)} errori")
sys.exit(1 if errors else 0)
