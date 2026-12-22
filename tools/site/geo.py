"""Base map for the conference map (Outreach): three levels, World, Europe and
Italy, drawn in one Equal Earth projection so the page can zoom between them
by animating the SVG viewBox. Writes js/geo.js (window.GEO) and returns the
projected position of each city.

Sources (in _build/geo/): Natural Earth admin-0 countries 1:110m and 1:50m
(public domain); Italian regions by ISTAT via openpolis/geojson-italy (CC BY 4.0)."""
import json, math, os, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCES = {
    'ne_110m_admin_0_countries.geojson': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson',
    'ne_50m_admin_0_countries.geojson': 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson',
    'limits_IT_regions.geojson': 'https://raw.githubusercontent.com/openpolis/geojson-italy/master/geojson/limits_IT_regions.geojson',
}


def ensure_sources():
    """Download the boundary files the first time (they are not kept in git)."""
    os.makedirs(os.path.join(HERE, 'geo'), exist_ok=True)
    for f, url in SOURCES.items():
        p = os.path.join(HERE, 'geo', f)
        if not os.path.exists(p):
            urllib.request.urlretrieve(url, p)


def codes(names):
    """Country names as written on the site (e.g. Italy) -> Natural Earth codes (ITA)."""
    ensure_sources()
    feats = json.load(open(os.path.join(HERE, 'geo', 'ne_110m_admin_0_countries.geojson'), encoding='utf-8'))['features']
    by = {f['properties']['ADMIN']: f['properties']['ADM0_A3'] for f in feats}
    by.update({f['properties']['NAME']: f['properties']['ADM0_A3'] for f in feats})
    return {by[n] for n in names if n in by}
W = 960.0                      # world width in px; everything else follows
A1, A2, A3, A4 = 1.340264, -0.081106, 0.000893, 0.003796
M = math.sqrt(3) / 2
XMAX = math.pi / (M * A1)      # x of lon 180 on the equator, in projection units
S = W / (2 * XMAX)


def proj(lon, lat):
    l, p = math.radians(lon), math.radians(lat)
    t = math.asin(M * math.sin(p))
    t2, t6 = t * t, t ** 6
    x = l * math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)))
    y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))
    return (W / 2 + x * S, -y * S)          # y grows downwards; shifted later


# the three views (lon0, lon1, lat0, lat1) and the area each layer covers
VIEWS = {
    'world':  (-180, 180, -57, 83),
    'europe': (-6.5, 26.5, 36.6, 55.6),
    'italy':  (6.2, 19.2, 36.4, 47.3),
}
CLIP = {
    'europe': (-24, 46, 28.5, 66),
    'italy':  (-0.5, 26, 32, 50.8),
}


def bbox_px(lon0, lon1, lat0, lat1):
    pts = [proj(lon0 + (lon1 - lon0) * i / 40, lat0 + (lat1 - lat0) * j / 40) for i in range(41) for j in range(41)]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)


def clip_ring(ring, box):
    """Sutherland-Hodgman against a lon/lat rectangle."""
    x0, x1, y0, y1 = box
    edges = [(lambda p: p[0] >= x0, lambda a, b: (x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0]))),
             (lambda p: p[0] <= x1, lambda a, b: (x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0]))),
             (lambda p: p[1] >= y0, lambda a, b: (a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]), y0)),
             (lambda p: p[1] <= y1, lambda a, b: (a[0] + (b[0] - a[0]) * (y1 - a[1]) / (b[1] - a[1]), y1))]
    out = ring
    for inside, cut in edges:
        if not out:
            break
        src, out = out, []
        prev = src[-1]
        for cur in src:
            if inside(cur):
                if not inside(prev):
                    out.append(cut(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(cut(prev, cur))
            prev = cur
    return out


def simplify(pts, tol):
    """Douglas-Peucker on a closed ring of projected points."""
    if len(pts) < 5:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (ax, ay), (bx, by) = pts[a], pts[b]
        dx, dy = bx - ax, by - ay
        n = math.hypot(dx, dy) or 1e-9
        best, bi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs(dy * px - dx * py + bx * ay - by * ax) / n if (dx or dy) else math.hypot(px - ax, py - ay)
            if d > best:
                best, bi = d, i
        if best > tol:
            keep[bi] = True
            stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]


def rings_of(geom):
    if geom['type'] == 'Polygon':
        return geom['coordinates']
    if geom['type'] == 'MultiPolygon':
        return [r for poly in geom['coordinates'] for r in poly]
    return []


def path(rings, tol, g, oy, box=None, min_area=0.6):
    """Rings -> SVG path data on an integer grid of step g (the layer is drawn
    with transform=scale(g)); relative moves keep the numbers short."""
    out = []
    for ring in rings:
        if box:
            ring = clip_ring([tuple(p[:2]) for p in ring], box)
            if len(ring) < 3:
                continue
        pts = [proj(lon, lat) for lon, lat in ring]
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        if (max(xs) - min(xs)) * (max(ys) - min(ys)) < min_area * tol * tol:
            continue
        pts = simplify(pts + [pts[0]], tol)
        q = [(round(x / g), round((y - oy) / g)) for x, y in pts[:-1]]
        q = [p for i, p in enumerate(q) if i == 0 or p != q[i - 1]]
        if len(q) < 3:
            continue
        rel = ' '.join(f'{b[0] - a[0]} {b[1] - a[1]}' for a, b in zip(q, q[1:])).replace(' -', '-')
        out.append(f'M{q[0][0]} {q[0][1]}'.replace(' -', '-') + 'l' + rel + 'z')
    return ''.join(out)


def build(out_js, visited, cities=None):
    """visited: ADM0_A3 codes to tint; cities: {name: (lat, lon)} -> {name: (x, y)}."""
    ensure_sources()
    cities = cities or {}
    load = lambda f: json.load(open(os.path.join(HERE, 'geo', f), encoding='utf-8'))['features']
    c110, c50, regions = load('ne_110m_admin_0_countries.geojson'), load('ne_50m_admin_0_countries.geojson'), load('limits_IT_regions.geojson')
    views = {k: bbox_px(*v) for k, v in VIEWS.items()}
    oy = views['world'][1]                       # shift so the world view starts at y = 0
    zoom = {k: W / v[2] for k, v in views.items()}
    tol = {k: 0.55 / z for k, z in zoom.items()}
    grid = {k: 0.25 / z for k, z in zoom.items()}
    code = lambda f: f['properties'].get('ADM0_A3')
    G = {'w': W, 'proj': {'w': W, 's': round(S, 6), 'oy': round(oy, 6)}, 'views': {k: [round(v[0], 2), round(v[1] - oy, 2), round(v[2], 2), round(v[3], 2)] for k, v in views.items()}}
    world = [f for f in c110 if code(f) != 'ATA']
    T = lambda k: (tol[k], grid[k], oy)
    G['world'] = {
        'g': grid['world'],
        'land': path([r for f in world if code(f) not in visited for r in rings_of(f['geometry'])], *T('world')),
        'visited': path([r for f in world if code(f) in visited for r in rings_of(f['geometry'])], *T('world')),
    }
    eu = CLIP['europe']
    G['europe'] = {
        'g': grid['europe'],
        'land': path([r for f in c50 if code(f) not in visited for r in rings_of(f['geometry'])], *T('europe'), eu),
        'visited': path([r for f in c50 if code(f) in visited for r in rings_of(f['geometry'])], *T('europe'), eu),
    }
    it = CLIP['italy']
    G['italy'] = {
        'g': grid['italy'],
        'land': path([r for f in c50 if code(f) not in visited for r in rings_of(f['geometry'])], *T('italy'), it),
        'visited': path([r for f in c50 if code(f) in visited and code(f) != 'ITA' for r in rings_of(f['geometry'])], *T('italy'), it),
        'regions': ''.join(path(rings_of(f['geometry']), *T('italy'), it) for f in regions),
    }
    with open(out_js, 'w', encoding='utf-8') as fh:
        fh.write('/* Base map for the conference map (generated by tools/site/geo.py).\n'
                 '   Natural Earth (public domain); Italian regions: ISTAT via openpolis (CC BY 4.0).\n'
                 f'   visited: {",".join(sorted(visited))} */\n')
        fh.write('window.GEO = ' + json.dumps(G, separators=(',', ':')) + ';\n')
    pos = {}
    for name, (lat, lon) in cities.items():
        x, y = proj(lon, lat)
        pos[name] = (round(x, 2), round(y - oy, 2))
    return pos


if __name__ == '__main__':
    p = build('/tmp/geo-test.js', {'ITA', 'DEU', 'BEL'}, {'Naples': (40.8518, 14.2681)})
    print(p, os.path.getsize('/tmp/geo-test.js'))
