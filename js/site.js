/* ============================================================
   Luca D'Aniello: prototype of the new website
   site.js: theme, navigation, reveals, the thematic map, publication
   tools, co-authorship network, talks strip, quick find.
   ============================================================ */
(function () {
    'use strict';

    const root = document.documentElement;
    const body = document.body;
    const BASE = body.dataset.root || '';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const store = {
        get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
        set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
        sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
        sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } }
    };
    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => [...el.querySelectorAll(s)];

    /* ── Theme ──────────────────────────────────────────────── */
    function isDark() {
        const t = root.dataset.theme;
        if (t) return t === 'dark';
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    $$('[data-theme-toggle]').forEach(btn => {
        const sync = () => btn.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode');
        sync();
        btn.addEventListener('click', () => {
            const next = isDark() ? 'light' : 'dark';
            root.dataset.theme = next;
            store.set('ld-theme', next);
            sync();
        });
    });

    /* ── Masthead ───────────────────────────────────────────── */
    const head = $('#masthead');
    const onScroll = () => head && head.classList.toggle('is-stuck', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const navBtn = $('.nav-toggle');
    const nav = $('#nav');
    if (navBtn && nav) {
        navBtn.addEventListener('click', () => {
            const open = nav.classList.toggle('is-open');
            navBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            navBtn.textContent = open ? 'Close' : 'Menu';
        });
    }

    /* ── Reveal on scroll ───────────────────────────────────── */
    const io = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (!e.isIntersecting) return;
            const el = e.target;
            const siblings = el.parentElement ? $$(':scope > [data-reveal]', el.parentElement) : [];
            const i = Math.max(0, siblings.indexOf(el));
            el.style.transitionDelay = Math.min(i, 6) * 70 + 'ms';
            el.classList.add('is-in');
            io.unobserve(el);
        });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-reveal]').forEach(el => io.observe(el));

    requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('is-loaded')));

    /* ── Counters ───────────────────────────────────────────── */
    const fmt = n => n.toLocaleString('en-US');
    function countUp(el) {
        const target = parseInt(el.dataset.count, 10);
        const suffix = el.dataset.suffix || '';
        if (reduceMotion || !target) { el.textContent = fmt(target) + suffix; return; }
        const dur = 1400, t0 = performance.now();
        const step = t => {
            const p = Math.min((t - t0) / dur, 1);
            const e = 1 - Math.pow(1 - p, 4);
            el.textContent = fmt(Math.round(target * e)) + (p === 1 ? suffix : '');
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }
    const cio = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    $$('[data-count]').forEach(el => cio.observe(el));

    /* ── Copy buttons ───────────────────────────────────────── */
    function copyText(text, btn) {
        const done = () => {
            const old = btn.textContent;
            btn.textContent = 'Copied';
            btn.classList.add('is-done');
            setTimeout(() => { btn.textContent = old; btn.classList.remove('is-done'); }, 1600);
        };
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(done, () => fallback(text) && done());
        } else if (fallback(text)) { done(); }
    }
    function fallback(text) {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        ta.remove(); return ok;
    }
    document.addEventListener('click', e => {
        const btn = e.target.closest('[data-copy]');
        if (!btn) return;
        const src = btn.dataset.copy;
        const text = src.startsWith('#') ? ($(src)?.textContent || '') : src;
        copyText(text.trim(), btn);
    });

    /* ── Thematic map (hero) ─────────────────────────────────────
       A strategic diagram of my own publications: the data is computed
       at build time from the titles (see the note under the map). On the
       first visit of the session it opens on 2021–23 and then moves to
       2024–26, so the themes travel across the quadrants. */
    (function initTmap() {
        const fig = $('#tmap');
        if (!fig) return;
        const D = JSON.parse($('#tmap-data', fig).textContent);
        const svg = $('svg', fig), tip = $('.tm-tip', fig), plot = $('.tm-plot', fig);
        const btns = $$('.tm-seg button', fig);
        const ns = 'http://www.w3.org/2000/svg';
        const W = 600, H = 440, PAD = { l: 12, r: 12, t: 30, b: 30 };
        const CX = (PAD.l + W - PAD.r) / 2, CY = (PAD.t + H - PAD.b) / 2;
        const AX = CX - PAD.l - 40, AY = CY - PAD.t - 22;
        const QCLS = { 'Motor': 'q-motor', 'Basic': 'q-basic', 'Niche': 'q-niche', 'Emerging or declining': 'q-emerging' };
        const QTXT = {
            'Motor': 'Motor theme · central and well developed',
            'Basic': 'Basic theme · central and transversal',
            'Niche': 'Niche theme · developed but peripheral',
            'Emerging or declining': 'Emerging or declining · peripheral, still small'
        };
        const mk = (tag, attrs = {}) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
        const txt = (attrs, t) => { const e = mk('text', attrs); e.textContent = t; return e; };
        const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
        // on narrow screens the whole drawing shrinks: enlarge text and bubbles a little
        let k = 1;
        const scaleK = () => clamp(540 / (svg.getBoundingClientRect().width || 600), 1, 1.8);
        const setK = () => { k = scaleK(); fig.style.setProperty('--tm-k', k.toFixed(2)); };
        setK();

        // frame: a wash on the motor quadrant, the two axes, the quadrant names
        const frame = mk('g', { class: 'tm-frame' });
        frame.append(mk('rect', { class: 'tm-wash', x: CX, y: PAD.t, width: W - PAD.r - CX, height: CY - PAD.t, rx: 6 }));
        frame.append(mk('line', { class: 'tm-axis', x1: PAD.l, y1: CY, x2: W - PAD.r, y2: CY }));
        frame.append(mk('line', { class: 'tm-axis', x1: CX, y1: H - PAD.b, x2: CX, y2: PAD.t }));
        frame.append(mk('path', { class: 'tm-arrow', d: `M${W - PAD.r - 7} ${CY - 4} L${W - PAD.r} ${CY} L${W - PAD.r - 7} ${CY + 4}` }));
        frame.append(mk('path', { class: 'tm-arrow', d: `M${CX - 4} ${PAD.t + 7} L${CX} ${PAD.t} L${CX + 4} ${PAD.t + 7}` }));
        frame.append(txt({ class: 'tm-axl', x: W - PAD.r, y: CY + 18, 'text-anchor': 'end' }, 'Centrality'));
        frame.append(txt({ class: 'tm-axl', x: CX + 9, y: PAD.t + 4 }, 'Density'));
        frame.append(txt({ class: 'tm-ql', x: W - PAD.r, y: PAD.t - 12, 'text-anchor': 'end' }, 'Motor themes'));
        frame.append(txt({ class: 'tm-ql', x: PAD.l, y: PAD.t - 12 }, 'Niche themes'));
        frame.append(txt({ class: 'tm-ql', x: PAD.l, y: H - 8 }, 'Emerging or declining'));
        frame.append(txt({ class: 'tm-ql', x: W - PAD.r, y: H - 8, 'text-anchor': 'end' }, 'Basic themes'));
        svg.append(frame);
        const layer = mk('g', { class: 'tm-nodes' });
        svg.append(layer);

        // positions: signed power transform around the medians. Each label
        // sits on the outer side of its bubble, so bubble and label stay in the
        // bubble's own quadrant; a few rounds of collision handling keep boxes
        // apart and away from the axis names.
        function positions(period) {
            const P = D.periods[period];
            const dc = Math.max(1e-6, ...P.themes.map(t => Math.abs(t.c - P.mc)));
            const dd = Math.max(1e-6, ...P.themes.map(t => Math.abs(t.d - P.md)));
            const f = z => Math.sign(z) * Math.pow(Math.abs(z), 0.6);
            const rk = Math.min(k, 1.3);
            const pts = P.themes.map(t => {
                const qx = t.c >= P.mc ? 1 : -1;
                return {
                    t, qx, qy: t.d >= P.md ? 1 : -1,
                    r: (10 + 4 * Math.sqrt(t.n)) * rk,
                    x: CX + f((t.c - P.mc) / dc) * AX, y: CY - f((t.d - P.md) / dd) * AY,
                    lw: t.theme.length * 6.5 * k + 8, left: qx < 0
                };
            });
            const half = p => Math.max(p.r, 11 * k);
            const box = p => p.left
                ? [p.x - p.r - p.lw, p.x + p.r, p.y - half(p), p.y + half(p)]
                : [p.x - p.r, p.x + p.r + p.lw, p.y - half(p), p.y + half(p)];
            const fixed = [
                [CX - 2, CX + 62 * k, PAD.t - 4, PAD.t + 14 * k],            // "Density"
                [W - PAD.r - 74 * k, W - PAD.r + 2, CY + 2, CY + 24 * k]     // "Centrality"
            ];
            const overlap = (A, B) => [Math.min(A[1], B[1]) - Math.max(A[0], B[0]), Math.min(A[3], B[3]) - Math.max(A[2], B[2])];
            const keepIn = p => {
                const x0 = p.left ? PAD.l + p.lw + p.r : CX + p.r + 8;
                const x1 = p.left ? CX - p.r - 8 : W - PAD.r - p.r - p.lw;
                p.x = x0 <= x1 ? clamp(p.x, x0, x1) : (x0 + x1) / 2;
                p.y = p.qy > 0 ? clamp(p.y, PAD.t + half(p) + 2, CY - half(p) - 6) : clamp(p.y, CY + half(p) + 6, H - PAD.b - half(p) - 4);
            };
            pts.forEach(keepIn);
            for (let it = 0; it < 260; it++) {
                for (let a = 0; a < pts.length; a++) {
                    for (let b = a + 1; b < pts.length; b++) {
                        const [ox, oy] = overlap(box(pts[a]), box(pts[b]));
                        if (ox > 0 && oy > 0) {
                            const dir = pts[a].y <= pts[b].y ? -1 : 1;
                            const m = Math.min(oy, 8) / 2 + 0.4;
                            pts[a].y += dir * m; pts[b].y -= dir * m;
                            if (oy > 2 * half(pts[a])) { const dx = pts[a].x <= pts[b].x ? -1 : 1; pts[a].x += dx * 2; pts[b].x -= dx * 2; }
                        }
                    }
                    fixed.forEach(F => {
                        const [ox, oy] = overlap(box(pts[a]), F);
                        if (ox > 0 && oy > 0) pts[a].y += (pts[a].y < (F[2] + F[3]) / 2 ? -1 : 1) * Math.min(oy, 8);
                    });
                }
                pts.forEach(keepIn);
            }
            return { P, pts };
        }

        const nodes = new Map();
        let current = null, pinned = null;
        function create(t) {
            const g = mk('g', { class: 'tm-node', tabindex: '0', role: 'link' });
            const fl = mk('g', { class: 'tm-float' });
            fl.style.setProperty('--fx', (Math.random() * 5 - 2.5).toFixed(1) + 'px');
            fl.style.setProperty('--fy', (Math.random() * 5 - 2.5).toFixed(1) + 'px');
            fl.style.animationDelay = (-Math.random() * 7).toFixed(1) + 's';
            const dot = mk('circle', { class: 'tm-dot', r: 20 });
            const num = mk('text', { class: 'tm-n' });
            const lab = mk('g', { class: 'tm-lab' });
            const name = txt({ class: 'tm-name', y: 4.5 }, t.theme);
            lab.append(name);
            fl.append(dot, num, lab);
            g.append(fl);
            layer.append(g);
            const n = { g, dot, num, lab, name, data: null, pos: null };
            const go = () => {
                const d = n.data, P = d.P;
                window.location.href = `publications.html?theme=${d.t.slug}&from=${P.from}&to=${P.to}#publications`;
            };
            g.addEventListener('mouseenter', () => show(n));
            g.addEventListener('mouseleave', hide);
            g.addEventListener('focus', () => show(n));
            g.addEventListener('blur', hide);
            g.addEventListener('click', go);
            g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
            return n;
        }
        function show(n) {
            const { t, P } = n.data, p = n.pos;
            fig.classList.add('has-focus');
            nodes.forEach(m => m.g.classList.toggle('on', m === n));
            const b = svg.getBoundingClientRect(), w = plot.getBoundingClientRect();
            tip.innerHTML = `<b>${t.theme}</b><span class="tq">${QTXT[t.q]}</span>` +
                `<span>${t.n} ${t.n === 1 ? 'work' : 'works'}, ${P.from}–${P.to} · ${t.kw.join(', ')}</span>` +
                `<span class="tgo">Click to see the papers →</span>`;
            const below = p.y < H * 0.42;
            tip.classList.toggle('below', below);
            tip.style.left = clamp(b.left - w.left + p.x / W * b.width, 120, w.width - 120) + 'px';
            tip.style.top = (b.top - w.top + (below ? p.y + p.r : p.y - p.r) / H * b.height) + 'px';
            tip.classList.add('is-on');
        }
        function hide() {
            fig.classList.remove('has-focus');
            nodes.forEach(m => m.g.classList.remove('on'));
            tip.classList.remove('is-on');
        }

        function render(period, grow) {
            const { P, pts } = positions(period);
            const seen = new Set();
            pts.forEach((p, i) => {
                const t = p.t;
                seen.add(t.slug);
                let n = nodes.get(t.slug);
                const isNew = !n;
                if (isNew) { n = create(t); nodes.set(t.slug, n); n.g.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; }
                n.data = { t, P }; n.pos = p;
                n.g.setAttribute('class', 'tm-node ' + QCLS[t.q]);
                n.g.style.pointerEvents = '';
                n.num.textContent = t.n;
                n.name.setAttribute('text-anchor', p.left ? 'end' : 'start');
                n.lab.style.transform = `translate(${(p.left ? -(p.r + 7) : p.r + 7).toFixed(1)}px, 0)`;
                const apply = () => {
                    n.g.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
                    n.dot.style.transform = `scale(${(p.r / 20).toFixed(3)})`;
                    n.g.style.opacity = '1';
                };
                if (isNew || grow) {
                    n.dot.style.transform = 'scale(0)'; n.g.style.opacity = '0';
                    setTimeout(apply, (grow ? 400 : 200) + i * 130);
                } else apply();
            });
            nodes.forEach((n, slug) => {
                if (seen.has(slug)) return;
                n.dot.style.transform = 'scale(0)'; n.g.style.opacity = '0'; n.g.style.pointerEvents = 'none';
            });
            btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.period === period ? 'true' : 'false'));
            current = period;
        }

        btns.forEach(b => b.addEventListener('click', () => { if (b.dataset.period !== current) { hide(); render(b.dataset.period, false); } }));
        let rzT = 0;
        window.addEventListener('resize', () => {
            clearTimeout(rzT);
            rzT = setTimeout(() => { const old = k; setK(); if (Math.abs(old - k) > 0.08 && current) render(current, false); }, 200);
        });

        if (reduceMotion) {
            render('2024–26', false);
        } else if (!store.sget('ld-tmap')) {
            store.sset('ld-tmap', '1');
            fig.classList.add('is-intro');
            render('2021–23', true);
            setTimeout(() => { if (current === '2021–23') render('2024–26', false); }, 4800);
        } else {
            render('2024–26', true);
        }
    })();


    /* ── Publications: filters, search, co-author filter, cite ── */
    function normName(s) {
        return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'")
            .replace(/\s+/g, ' ').trim();
    }
    // "Aria, M., D'Aniello, L., & Spano, M." / "Aria M., Mignogna MD & Adamo D."  →  ["Aria, M.", ...]
    function parseAuthors(raw) {
        const txt = normName(raw.replace(/&amp;/g, '&'));
        const toks = txt.split(/,|&|…|\.\.\./).map(t => t.trim()).filter(Boolean);
        const out = [];
        let pending = null;
        const isInit = t => /^([A-Z]\.?\s?-?){1,3}$/.test(t.replace(/\s/g, '')) && t.replace(/[.\s-]/g, '').length <= 3;
        toks.forEach(t => {
            if (/^SIPMO|Society/i.test(t)) return;
            const inOne = t.match(/^(.*[a-z'].*?)\s+((?:[A-Z]\.?\s?){1,3})$/);
            if (isInit(t) && pending) {
                out.push(`${pending}, ${t.replace(/\s/g, '').replace(/([A-Z])(?=[A-Z])/g, '$1.').replace(/([A-Z])$/, '$1.')}`);
                pending = null;
            } else if (inOne && !pending) {
                const ini = inOne[2].replace(/\s/g, '').replace(/([A-Z])(?=[A-Z])/g, '$1.').replace(/([A-Z])$/, '$1.');
                out.push(`${inOne[1].trim()}, ${ini}`);
            } else {
                if (pending) out.push(pending);
                pending = t;
            }
        });
        if (pending) out.push(pending);
        return out.filter(n => /,/.test(n));
    }
    const keyOf = name => name.toLowerCase().replace(/[^a-z,']/g, '');

    const list = $('#pubList');
    let coauthorFilter = null;
    if (list) {
        const cards = $$('.pub-card', list);
        cards.forEach(c => {
            const names = parseAuthors($('.pub-meta', c)?.textContent || '');
            c._authors = names;
            c._keys = new Set(names.map(keyOf));
            c._type = c.closest('[data-pub-group]')?.dataset.pubGroup || 'other';
            c._text = c.textContent.toLowerCase();
        });

        const params = new URLSearchParams(window.location.search);
        let themeFilter = null;
        const tp = $('#theme-patterns');
        if (tp && params.get('theme')) {
            const T = JSON.parse(tp.textContent)[params.get('theme')];
            if (T) themeFilter = { name: T.name, res: T.p.map(x => new RegExp(x)), from: +params.get('from') || 0, to: +params.get('to') || 9999 };
        }
        if (params.get('coauthor')) coauthorFilter = { key: params.get('coauthor'), name: params.get('name') || params.get('coauthor') };
        cards.forEach(c => {
            c._title = ($('.pub-title', c)?.textContent || '').toLowerCase();
            c._year = parseInt($('.pub-year', c)?.textContent || '0', 10);
        });

        const chips = $$('.chip[data-filter]');
        const search = $('#pubSearch');
        const empty = $('#pubEmpty');
        const note = $('#filterNote');
        let type = 'all';

        chips.forEach(ch => {
            const f = ch.dataset.filter;
            const n = f === 'all' ? cards.length : cards.filter(c => c._type === f).length;
            const c = document.createElement('span'); c.className = 'c'; c.textContent = n; ch.appendChild(c);
            ch.addEventListener('click', () => {
                type = f;
                chips.forEach(x => x.setAttribute('aria-pressed', x === ch ? 'true' : 'false'));
                apply();
            });
        });
        if (search) search.addEventListener('input', apply);

        function apply() {
            const q = (search?.value || '').trim().toLowerCase();
            let shown = 0;
            cards.forEach(c => {
                const okT = type === 'all' || c._type === type;
                const okQ = !q || c._text.includes(q);
                const okA = !coauthorFilter || c._keys.has(coauthorFilter.key);
                const okTh = !themeFilter || (themeFilter.res.some(re => re.test(c._title)) && c._year >= themeFilter.from && c._year <= themeFilter.to);
                const show = okT && okQ && okA && okTh;
                c.classList.toggle('is-hidden', !show);
                if (show) { shown++; c.classList.add('is-in'); }
            });
            $$('.pub-group', list).forEach(g => {
                const vis = $$('.pub-card:not(.is-hidden)', g).length;
                g.classList.toggle('is-hidden', vis === 0);
                const cnt = $('[data-group-count]', g); if (cnt) cnt.textContent = vis;
                // hide sub-headings with nothing under them
                $$('.pub-sub', g).forEach(sub => {
                    let el = sub.nextElementSibling, any = false;
                    while (el && !el.classList.contains('pub-sub')) { if (el.classList.contains('pub-card') && !el.classList.contains('is-hidden')) any = true; el = el.nextElementSibling; }
                    sub.classList.toggle('is-hidden', !any);
                });
            });
            if (empty) empty.classList.toggle('is-on', shown === 0);
            if (note) {
                note.classList.toggle('is-on', !!(coauthorFilter || themeFilter));
                const w = `${shown} ${shown === 1 ? 'work' : 'works'}`;
                if (coauthorFilter) $('span', note).textContent = `Showing ${w} co-authored with ${coauthorFilter.name}`;
                else if (themeFilter) {
                    const span = themeFilter.from && themeFilter.to < 9999 ? `, ${themeFilter.from}–${themeFilter.to}` : '';
                    $('span', note).textContent = `Showing ${w} on “${themeFilter.name}”${span}`;
                }
            }
        }
        if (note) $('button', note).addEventListener('click', () => {
            if (themeFilter || params.get('coauthor')) {
                themeFilter = null;
                history.replaceState(null, '', window.location.pathname + window.location.hash);
            }
            setCoauthor(null);
        });
        window.__setCoauthor = setCoauthor;
        function setCoauthor(a) {
            coauthorFilter = a;
            apply();
            document.dispatchEvent(new CustomEvent('coauthor', { detail: a }));
            if (a) $('#publications')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        }

        initCite(cards);
        initNetwork(cards, setCoauthor);
        apply();
    }

    const cdata = $('#coauthor-data');
    if (!list && cdata) {
        const rows = JSON.parse(cdata.textContent).map(r => ({ _authors: parseAuthors(r.m), dataset: { med: r.d ? '1' : '' }, g: r.g }));
        initNetwork(rows, a => {
            if (a) window.location.href = `publications.html?coauthor=${encodeURIComponent(a.key)}&name=${encodeURIComponent(a.name)}#publications`;
        });
    }

    /* Cite: same parsing rules as the current site (venue line format) */
    function initCite(cards) {
        const strip = html => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent.trim(); };
        function parse(card) {
            const year = ($('.pub-year', card)?.textContent || '').trim();
            const title = ($('.pub-title', card)?.textContent || '').trim();
            const authors = strip($('.pub-meta', card)?.innerHTML || '');
            const venueEl = $('.pub-venue', card);
            const venue = strip(venueEl?.innerHTML || '');
            const journal = (venueEl?.querySelector('em')?.textContent || '').trim();
            const doi = (venue.match(/DOI:\s*(10\.[^\s·,)]+)/) || [])[1]?.replace(/\.$/, '') || '';
            const isbn = (venue.match(/ISBN:\s*([\d\-X]+)/) || [])[1] || '';
            const vm = venue.match(/,\s*(\d+)(?:\((\d+)\))?,\s*([\d–\-]+\d)/);
            const parts = venue.split('·'); const di = parts.findIndex(p => /DOI:|ISBN:/.test(p));
            const publisher = di > 0 ? parts[di - 1].trim() : '';
            const t = card._type === 'book' ? 'book' : card._type === 'conference' ? 'inproceedings' : card._type === 'preprint' ? 'misc' : 'article';
            return { year, title, authors, journal, doi, isbn, volume: vm ? vm[1] : '', issue: vm ? vm[2] || '' : '', pages: vm ? vm[3] : '', publisher, type: t };
        }
        const apa = d => {
            let s = `${d.authors} (${d.year}). ${d.title}.`;
            if (d.type === 'article' && d.journal) { s += ` ${d.journal}`; if (d.volume) s += `, ${d.volume}`; if (d.issue) s += `(${d.issue})`; if (d.pages) s += `, ${d.pages}`; s += '.'; }
            else if (d.type === 'book') { if (d.publisher) s += ` ${d.publisher}.`; }
            else if (d.type === 'inproceedings' && d.journal) s += ` In ${d.journal}.`;
            if (d.doi) s += ` https://doi.org/${d.doi}`;
            return s;
        };
        const mla = d => {
            let s = `${d.authors}. "${d.title}."`;
            if (d.type === 'article' && d.journal) { s += ` ${d.journal}`; if (d.volume) s += `, vol. ${d.volume}`; if (d.issue) s += `, no. ${d.issue}`; s += `, ${d.year}`; if (d.pages) s += `, pp. ${d.pages}`; s += '.'; }
            else s += ` ${d.year}.`;
            if (d.doi) s += ` DOI: ${d.doi}.`;
            return s;
        };
        const bib = d => {
            const key = (d.authors.split(',')[0].trim().split(' ').pop() || 'x').toLowerCase().replace(/[^a-z]/g, '') + d.year;
            const au = d.authors.replace(/,?\s*&\s*/g, ' and ').replace(/…/g, 'others').replace(/([A-Z]\.),\s+(?!and|others)/g, '$1 and ');
            let b = `@${d.type}{${key},\n  author    = {${au}},\n  title     = {${d.title}},\n`;
            if (d.journal) b += `  ${(d.type === 'article' ? 'journal' : 'booktitle').padEnd(9)} = {${d.journal}},\n`;
            b += `  year      = {${d.year}}`;
            if (d.volume) b += `,\n  volume    = {${d.volume}}`;
            if (d.issue) b += `,\n  number    = {${d.issue}}`;
            if (d.pages) b += `,\n  pages     = {${d.pages}}`;
            if (d.publisher) b += `,\n  publisher = {${d.publisher}}`;
            if (d.doi) b += `,\n  doi       = {${d.doi}}`;
            if (d.isbn) b += `,\n  isbn      = {${d.isbn}}`;
            return b + '\n}';
        };
        cards.forEach((card, i) => {
            const actions = $('.pub-actions', card);
            if (!actions) return;
            const btn = document.createElement('button');
            btn.type = 'button'; btn.setAttribute('aria-expanded', 'false');
            btn.innerHTML = 'Cite';
            const link = $('.pub-link', actions);
            link ? link.after(btn) : actions.appendChild(btn);
            let panel = null;
            btn.addEventListener('click', () => {
                if (panel) { panel.remove(); panel = null; btn.setAttribute('aria-expanded', 'false'); return; }
                const d = parse(card);
                const f = { APA: apa(d), MLA: mla(d), BibTeX: bib(d) };
                panel = document.createElement('div');
                panel.className = 'cite-panel';
                const id = 'cite-' + i;
                panel.innerHTML = `<div class="cite-tabs" role="tablist">${Object.keys(f).map((k, j) => `<button type="button" role="tab" aria-selected="${j === 0}">${k}</button>`).join('')}</div>
                    <div class="cite-body"><pre id="${id}"></pre><button type="button" class="copy" data-copy="#${id}">Copy</button></div>`;
                $('pre', panel).textContent = f.APA;
                $$('.cite-tabs button', panel).forEach(tb => tb.addEventListener('click', () => {
                    $$('.cite-tabs button', panel).forEach(x => x.setAttribute('aria-selected', x === tb ? 'true' : 'false'));
                    $('pre', panel).textContent = f[tb.textContent];
                }));
                $('.pub-body', card).appendChild(panel);
                btn.setAttribute('aria-expanded', 'true');
            });
        });
    }

    /* ── Co-authorship network (computed from the list above) ──
       Drawn like the network of lucrezialaccetti.github.io: I sit in the middle and
       a curved line runs to every co-author; topics take turns around me and names
       never overlap. The drawing opens out of the centre when it comes into view,
       drifts gently, and every dot can be dragged: the people who wrote with it
       follow, and everything springs back when it is let go. */
    function initNetwork(cards, setCoauthor) {
        const fig = $('#netfig');
        if (!fig) return;
        const svg = $('.net-svg', fig), tip = $('.net-tip', fig), frameEl = $('.net-wrap', fig);
        const ns = 'http://www.w3.org/2000/svg';
        const mk = (tag, attrs = {}) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
        const f1 = v => v.toFixed(1);
        const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
        const ME = "d'aniello,l";
        const still = reduceMotion;

        // count joint works, and who wrote with whom
        const nodes = new Map(), pairs = new Set();
        cards.forEach(c => {
            const ks = [...new Set(c._authors.map(keyOf))];
            c._authors.forEach(n => {
                const k = keyOf(n);
                if (!nodes.has(k)) nodes.set(k, { key: k, name: n.replace(/\s+/g, ' '), w: 0, med: 0, stat: 0, gc: {} });
            });
            const med = c.dataset.med === '1';
            const tg = c.g || (med ? 'med' : 'oth');
            ks.forEach(k => { const nd = nodes.get(k); nd.w++; med ? nd.med++ : nd.stat++; nd.gc[tg] = (nd.gc[tg] || 0) + 1; });
            ks.forEach(a => ks.forEach(b => { if (a !== b) pairs.add(a + '|' + b); }));
        });

        // each co-author takes the broad topic of most of our joint papers
        const GROUPS = [
            ['bib', 'Bibliometrics & research evaluation'], ['txt', 'Text mining & digital discourse'],
            ['hlt', 'Health systems & academic hospitals'], ['tour', 'Tourism & sustainability'],
            ['oth', 'Other topics'], ['med', 'Oral medicine']
        ];
        const GORDER = GROUPS.map(g => g[0]), GNAME = Object.fromEntries(GROUPS);
        // in oral medicine only these names are written; the others stay small and quiet
        const SHOW_MED = new Set(['adamo,d', 'calabria,e', 'canfora,f', 'celentano,a']);
        const people = [...nodes.values()].filter(n => n.key !== ME);
        people.forEach(n => {
            // oral medicine only for people whose joint papers are mostly medical
            if (n.med && n.med >= n.stat) { n.g = 'med'; return; }
            const own = GORDER.filter(g => g !== 'med');
            n.g = own.reduce((best, g) => ((n.gc[g] || 0) > (n.gc[best] || 0) ? g : best), own[0]);
            if (!n.gc[n.g]) n.g = 'oth';
        });

        // the drawing starts from the filter pressed in the page (Everyone)
        let W = 960, H = 620, narrow = false, minW = +($('.seg button[aria-pressed="true"]', fig)?.dataset.min || 1), chosen = null;
        let N = [], ties = [], gTies = null, hovered = null, drag = null, justDragged = false;
        const hub = { ox: 0, oy: 0, vx: 0, vy: 0 };
        // phones get a portrait drawing, with oral medicine at the bottom
        function dims() {
            narrow = (svg.getBoundingClientRect().width || 960) < 620;
            W = narrow ? 600 : 960; H = narrow ? 760 : 620;
            svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
            svg.classList.toggle('narrow', narrow);
        }

        // names are measured in the font of the page, so that the layout can keep them apart
        const FONT = getComputedStyle(fig).getPropertyValue('--f-text').trim() || 'sans-serif';
        const ctx = document.createElement('canvas').getContext('2d');
        const textW = (s, px) => { ctx.font = `${px}px ${FONT}`; return ctx.measureText(s).width; };

        // the line from the centre to (x, y): a cubic that bends to one side
        const BENDS = [.3, -.3, .5, -.5, .72, -.72, .12, -.12];
        function ctrl(x, y, bend, cx, cy) {
            const dx = x - cx, dy = y - cy;
            return [cx + .42 * (dx - bend * dy), cy + .42 * (dy + bend * dx), cx + .8 * dx - .34 * bend * dy, cy + .8 * dy + .34 * bend * dx];
        }

        function layout() {
            const s = narrow ? 1.35 : 1, fs = narrow ? 21 : 14;
            const CX = W / 2, CY = H * .49;
            Object.assign(hub, { bx: CX, by: CY, r: 40 * s, fs: narrow ? 20 : 15 });
            let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
            const wmin = Math.min(...N.map(n => n.w)), wmax = Math.max(wmin + 1, ...N.map(n => n.w));
            N.forEach(n => {
                const med = n.g === 'med';
                n.r = (med ? 3 + 2.1 * Math.sqrt(n.w) : 5 + 3 * Math.sqrt(n.w)) * s;
                // on phones the people with a single joint work are dots without a name
                n.named = med ? SHOW_MED.has(n.key) : !(narrow && n.w < 2);
                n.label = n.name.replace(/,.*/, '');
                n.fs = fs; n.ty = n.r + fs;
                n.hw = n.named ? Math.max(n.r, textW(n.label, fs) / 2) + 6 * s : n.r + 2.5 * s;
                n.hh = n.named ? n.r + fs + 2 : n.r + 2.5 * s;
            });
            // around the circle: one topic after the other, the most frequent co-authors in the middle of theirs
            const order = [];
            GORDER.forEach(g => {
                const line = [];
                N.filter(n => n.g === g).sort((a, b) => b.w - a.w || a.label.localeCompare(b.label))
                    .forEach((n, i) => (i % 2 ? line.unshift(n) : line.push(n)));
                order.push(...line);
            });
            // each person takes an arc as wide as their name, and oral medicine at most a third of the circle
            const topics = GORDER.filter(g => order.some(n => n.g === g));
            const gap = .8 * order.reduce((t, n) => t + n.hw, 0) / Math.max(1, order.length);
            const medR = order.filter(n => n.g === 'med').reduce((t, n) => t + n.hw, 0);
            const othR = order.filter(n => n.g !== 'med').reduce((t, n) => t + n.hw, 0) + gap * topics.length;
            const squeeze = order.some(n => n.g !== 'med') && medR / (medR + othR) > .34 ? .34 * othR / (.66 * medR) : 1;
            const room = n => n.hw * (n.g === 'med' ? squeeze : 1);
            let at = 0, last = null, medFrom = null;
            order.forEach(n => {
                if (n.g !== last) { at += gap; last = n.g; if (n.g === 'med') medFrom = at; }
                n.mid = at + room(n) / 2; at += room(n);
            });
            const k = 2 * Math.PI / at;
            // turn the circle so that oral medicine sits on the right (at the bottom on phones)
            const a0 = medFrom === null ? 2.06 : (narrow ? Math.PI / 2 : 0) - k * (medFrom + medR * squeeze / 2);
            const RX = W / 2 * .93, RY = H / 2 * .9;
            order.forEach((n, i) => {
                const a = a0 + k * n.mid + (rnd() - .5) * Math.min(.18, k * room(n));
                // the more joint works, the closer to me; the others spread out to fill the space
                const near = Math.log(n.w / wmin) / Math.log(wmax / wmin);
                const f = .36 + .64 * (1 - near) * (.15 + .85 * ((i * .618034 + rnd() * .25) % 1));
                n.hx = CX + RX * f * Math.cos(a); n.hy = CY + RY * f * Math.sin(a);
                n.bx = n.hx; n.by = n.hy;
            });
            // a few hundred rounds: everybody keeps near their spot, boxes (dot and name) push each other apart
            const IT = 420;
            for (let it = 0; it < IT; it++) {
                const cool = 1 - it / IT;
                order.forEach(n => { n.bx += .05 * cool * (n.hx - n.bx); n.by += .05 * cool * (n.hy - n.by); });
                for (let i = 0; i < order.length; i++) {
                    const a = order[i];
                    for (let j = i + 1; j < order.length; j++) {
                        const b = order[j], dx = b.bx - a.bx, dy = b.by - a.by;
                        const ox = a.hw + b.hw - Math.abs(dx), oy = a.hh + b.hh - Math.abs(dy);
                        if (ox <= 0 || oy <= 0) continue;
                        if (ox * .8 < oy) { const m = (dx < 0 ? -1 : 1) * ox * .26; a.bx -= m; b.bx += m; }
                        else { const m = (dy < 0 ? -1 : 1) * oy * .26; a.by -= m; b.by += m; }
                    }
                }
                order.forEach(n => {
                    const dx = n.bx - CX, dy = n.by - CY, d = Math.hypot(dx, dy) || 1;
                    const need = hub.r + 34 * s + Math.max(n.r, n.hw * Math.abs(dx) / d);
                    if (d < need) { n.bx = CX + dx / d * need; n.by = CY + dy / d * need; }
                    n.bx = Math.min(Math.max(n.bx, n.hw + 4), W - n.hw - 4);
                    n.by = Math.min(Math.max(n.by, n.hh), H - n.hh - 8);
                });
            }
            // with few people the drawing is stretched around me, so that it fills the box
            let fit = 1.35;
            order.forEach(n => {
                const dx = n.bx - CX, dy = n.by - CY;
                if (Math.abs(dx) > 1) fit = Math.min(fit, (dx > 0 ? W - n.hw - 4 - CX : CX - n.hw - 4) / Math.abs(dx));
                if (Math.abs(dy) > 1) fit = Math.min(fit, (dy > 0 ? H - n.hh - 8 - CY : CY - n.hh) / Math.abs(dy));
            });
            if (fit > 1) order.forEach(n => { n.bx = CX + (n.bx - CX) * fit; n.by = CY + (n.by - CY) * fit; });
            // a name that still overlaps a busier co-author loses its label (the tooltip still has it)
            const clash = (a, b) => Math.abs(a.bx - b.bx) < a.hw + b.hw - 2 && Math.abs(a.by - b.by) < a.hh + b.hh - 2;
            const placed = [];
            order.slice().sort((a, b) => b.w - a.w).forEach(n => {
                if (n.named && !SHOW_MED.has(n.key) && placed.some(m => clash(n, m))) { n.named = false; n.hw = n.hh = n.r + 2.5 * s; }
                placed.push(n);
            });
            // each line bends the way that crosses the fewest other people
            order.forEach(n => {
                let best = null;
                BENDS.forEach((b, j) => {
                    const c = ctrl(n.bx, n.by, b, CX, CY);
                    let hits = j * .12;
                    for (let q = 3; q < 24; q++) {
                        const t = q / 25, u = 1 - t;
                        const qx = u * u * u * CX + 3 * u * u * t * c[0] + 3 * u * t * t * c[2] + t * t * t * n.bx;
                        const qy = u * u * u * CY + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * n.by;
                        order.forEach(o => {
                            if (o === n || Math.abs(qx - o.bx) >= (o.named ? o.hw - 6 * s : o.r + 3)) return;
                            const dy = qy - o.by;
                            if (dy > -o.r - 3 && dy < (o.named ? o.ty + 5 : o.r + 3)) hits++;
                        });
                    }
                    if (!best || hits < best[0]) best = [hits, b];
                });
                n.bend = best[1];
            });
            N.forEach(n => { n.team = new Set(N.filter(m => m !== n && pairs.has(n.key + '|' + m.key))); });
        }

        function render() {
            svg.innerHTML = '';
            hovered = null; ties = [];
            tip && tip.classList.remove('is-on');
            const s = narrow ? 1.35 : 1;
            gTies = mk('g');
            const gE = mk('g'), gN = mk('g');
            hub.el = mk('g', { class: 'hub' });
            hub.el.appendChild(mk('circle', { r: f1(hub.r) }));
            ['Luca', 'D’Aniello'].forEach((t, i) => {
                const e = mk('text', { y: f1(hub.fs * (i ? .93 : -.2)), 'font-size': hub.fs });
                e.textContent = t; hub.el.appendChild(e);
            });
            // the busiest co-authors are drawn last, on top; I sit above everybody, so the opening starts under me
            svg.append(gTies, gE, gN, hub.el);
            N.forEach((n, i) => {
                n.edge = mk('path', { class: `edge g-${n.g}`, 'stroke-width': ((1 + .8 * Math.sqrt(n.w)) * s).toFixed(2) });
                gE.appendChild(n.edge);
                n.el = mk('g', { class: `node g-${n.g}${n.named ? ' named' : ''}`, tabindex: '0', role: 'button',
                    'aria-label': `${n.name}: ${n.w} joint ${n.w === 1 ? 'work' : 'works'}` });
                n.el.appendChild(mk('circle', { r: f1(n.r) }));
                if (n.named) { const t = mk('text', { y: f1(n.ty), 'font-size': n.fs }); t.textContent = n.label; n.el.appendChild(t); }
                gN.appendChild(n.el);
                Object.assign(n, { x: n.bx, y: n.by, ox: 0, oy: 0, vx: 0, vy: 0, wait: 0, reveal: 0, opening: false, phase: i * 2.4, pace: .00042 + (i % 7) * .00005 });
                n.el.addEventListener('pointerenter', () => { if (!drag) show(n); });
                n.el.addEventListener('pointerleave', hide);
                n.el.addEventListener('focus', () => { if (!drag) show(n); });
                n.el.addEventListener('blur', hide);
                const pick = () => setCoauthor({ key: n.key, name: n.name });
                n.el.addEventListener('click', () => { if (!justDragged) pick(); });
                n.el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } });
                draggable(n);
            });
            Object.assign(hub, { x: hub.bx, y: hub.by, ox: 0, oy: 0, vx: 0, vy: 0 });
            draggable(hub);
            legend();
            paint();
        }

        // ── motion: springs, a gentle drift, and the loop that runs only while the drawing is on screen
        function draw(t) {
            hub.x = hub.bx + hub.ox; hub.y = hub.by + hub.oy;
            hub.el.setAttribute('transform', `translate(${f1(hub.x)} ${f1(hub.y)})`);
            const ax = narrow ? 8 : 5.5, ay = narrow ? 7 : 4.5;
            N.forEach(n => {
                const held = still || (drag && drag.moved && drag.n === n);
                n.x = n.bx + n.ox + (held ? 0 : ax * Math.sin(t * n.pace + n.phase));
                n.y = n.by + n.oy + (held ? 0 : ay * Math.cos(t * n.pace * 1.3 + n.phase));
                n.el.setAttribute('transform', `translate(${f1(n.x)} ${f1(n.y)})`);
                const c = ctrl(n.x, n.y, n.bend, hub.x, hub.y);
                n.edge.setAttribute('d', `M${f1(hub.x)} ${f1(hub.y)}C${f1(c[0])} ${f1(c[1])} ${f1(c[2])} ${f1(c[3])} ${f1(n.x)} ${f1(n.y)}`);
            });
            ties.forEach(l => {
                const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y;
                l.el.setAttribute('d', `M${f1(l.a.x)} ${f1(l.a.y)}Q${f1(l.a.x + dx / 2 - dy * .16)} ${f1(l.a.y + dy / 2 + dx * .16)} ${f1(l.b.x)} ${f1(l.b.y)}`);
            });
        }
        // the opening uses a softer spring, about a fifth slower than the one after a drag
        function spring(o, tx, ty) {
            const k = o.opening ? .0135 : .02, fr = o.opening ? .856 : .83;
            o.vx = (o.vx + (tx - o.ox) * k) * fr;
            o.vy = (o.vy + (ty - o.oy) * k) * fr;
            o.ox += o.vx; o.oy += o.vy;
            if (o.opening && Math.abs(o.ox) + Math.abs(o.oy) + Math.abs(o.vx) + Math.abs(o.vy) < .5) o.opening = false;
        }
        function step() {
            const d = drag && drag.moved ? drag.n : null;
            if (d !== hub) spring(hub, 0, 0);
            N.forEach(n => {
                if (n === d) return;
                // the name appears a few steps after the dot has set off
                if (n.wait > 0) { if (--n.wait === 0) n.reveal = 9; return; }
                if (n.reveal > 0 && --n.reveal === 0) n.el.classList.remove('away');
                // the co-authors of the dot being dragged follow it, everybody else a little
                const pull = !d ? 0 : d === hub ? .45 : n.team.has(d) ? .3 : .05;
                spring(n, d ? d.ox * pull : 0, d ? d.oy * pull : 0);
            });
        }
        let running = false, onScreen = false, opened = still, last = 0, debt = 0, clock = 0;
        const calm = o => Math.abs(o.ox) + Math.abs(o.oy) + Math.abs(o.vx) + Math.abs(o.vy) < .1;
        function loop(t) {
            if (!onScreen) { running = false; return; }
            debt = Math.min(debt + (last ? t - last : 16), 60);
            last = t; clock = t;
            while (debt >= 16) { step(); debt -= 16; }
            draw(t);
            if (still && !drag && calm(hub) && N.every(calm)) { running = false; return; }
            requestAnimationFrame(loop);
        }
        function run() { if (!running && onScreen) { running = true; last = 0; requestAnimationFrame(loop); } }
        // before the opening everybody waits inside the centre; then they leave it, the nearest first
        function close() {
            N.forEach(n => { n.ox = hub.bx - n.bx; n.oy = hub.by - n.by; n.vx = n.vy = 0; n.wait = Infinity; n.el.classList.add('away'); });
        }
        function open() {
            opened = true;
            const unit = W / 75;
            N.forEach(n => { n.opening = true; n.wait = 5 + Math.round(Math.hypot(n.bx - hub.bx, n.by - hub.by) / unit); });
        }

        // ── highlight: hover a dot to see who else wrote with it, or pick a topic in the legend
        function paint() {
            ties.forEach(l => l.el.remove());
            ties = [];
            const h = hovered;
            N.forEach(n => {
                const main = h === n, mate = !!h && h.team.has(n);
                const on = h ? main || mate : !chosen || n.g === chosen;
                n.el.classList.toggle('dim', !on);
                n.edge.classList.toggle('dim', h ? !main : !on);
                n.edge.classList.toggle('lit', main || (!h && !!chosen && on));
                if (mate) { const el = mk('path', { class: 'tie' }); gTies.appendChild(el); ties.push({ el, a: h, b: n }); }
            });
            if (!running) draw(clock);
        }
        function show(n) {
            hovered = n;
            if (tip) {
                tip.innerHTML = `<b>${esc(n.name)}</b><span>${esc(GNAME[n.g])}</span><span>${n.w} joint ${n.w === 1 ? 'work' : 'works'} · click to see them</span>`;
                tip.classList.add('is-on');
                // the tooltip opens towards the centre, clear of the name
                const f = frameEl.getBoundingClientRect(), c = $('circle', n.el).getBoundingClientRect();
                const x = c.left + c.width / 2 < f.left + f.width / 2 ? c.right - f.left + 12 : c.left - f.left - tip.offsetWidth - 12;
                tip.style.left = Math.min(Math.max(4, x), Math.max(4, f.width - tip.offsetWidth - 4)) + 'px';
                tip.style.top = Math.max(4, c.top + c.height / 2 - f.top - tip.offsetHeight - 6) + 'px';
            }
            paint();
        }
        function hide() {
            if (drag && drag.moved) return;
            hovered = null;
            tip && tip.classList.remove('is-on');
            paint();
        }

        // ── dragging with the mouse or a pen (on touch screens the finger scrolls the page)
        function point(ev) {
            const m = svg.getScreenCTM();
            return { x: (ev.clientX - m.e) / m.a, y: (ev.clientY - m.f) / m.d };
        }
        function draggable(n) {
            n.el.addEventListener('pointerdown', ev => {
                if (ev.pointerType === 'touch' || ev.button) return;
                ev.preventDefault();
                const p = point(ev);
                drag = { n, dx: n.x - p.x, dy: n.y - p.y, sx: ev.clientX, sy: ev.clientY, moved: false };
                n.el.setPointerCapture(ev.pointerId);
            });
            n.el.addEventListener('pointermove', ev => {
                if (!drag || drag.n !== n) return;
                if (!drag.moved) {
                    if (Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 4) return;
                    drag.moved = true;
                    svg.classList.add('dragging');
                    tip && tip.classList.remove('is-on');
                    run();
                }
                const p = point(ev);
                n.ox = p.x + drag.dx - n.bx; n.oy = p.y + drag.dy - n.by;
                n.vx = n.vy = 0;
            });
            ['pointerup', 'pointercancel'].forEach(type => n.el.addEventListener(type, () => {
                if (!drag || drag.n !== n) return;
                const moved = drag.moved;
                drag = null;
                svg.classList.remove('dragging');
                // a drag is not a click
                if (moved) { justDragged = true; setTimeout(() => { justDragged = false; }, 0); hide(); }
            }));
        }

        function legend() {
            const lg = $('.net-groups', fig);
            if (!lg) return;
            const here = GROUPS.filter(([g]) => N.some(n => n.g === g));
            if (!here.some(([g]) => g === chosen)) chosen = null;
            lg.innerHTML = here.map(([g, t]) => `<button type="button" data-g="${g}" aria-pressed="${g === chosen}"><i class="g-${g}"></i>${esc(t)}</button>`).join('');
            $$('button', lg).forEach(b => b.addEventListener('click', () => {
                chosen = chosen === b.dataset.g ? null : b.dataset.g;
                $$('button', lg).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.g === chosen)));
                paint();
            }));
        }

        // build the drawing; with `replay` it opens out of the centre again
        function build(replay) {
            N = people.filter(n => n.w >= minW).sort((a, b) => a.w - b.w);
            layout();
            render();
            if (!still && (replay || !opened)) {
                close();
                if (onScreen) open(); else opened = false;
            }
            draw(clock);
            run();
        }

        const segBtns = $$('.seg button', fig);
        segBtns.forEach(b => b.addEventListener('click', () => {
            if (+b.dataset.min === minW) return;
            minW = +b.dataset.min;
            segBtns.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
            build(true);
        }));
        let rT = 0;
        window.addEventListener('resize', () => {
            clearTimeout(rT);
            rT = setTimeout(() => { const was = narrow; dims(); if (was !== narrow) build(false); }, 200);
        });
        const cap = $('#netCount');
        if (cap) cap.textContent = `${people.length} co-authors · ${cards.length} works`;

        dims();
        // wait for the fonts, so that the names are measured right
        (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
            build(false);
            new IntersectionObserver(entries => {
                onScreen = entries[entries.length - 1].isIntersecting;
                if (onScreen) { if (!opened) open(); run(); }
            }, { threshold: .08 }).observe(svg);
        });
    }

    /* ── Conference map (outreach) ──────────────────────────────
       One Equal Earth map seen at three levels (World, Europe, Italy): the base
       map zooms by animating its viewBox, while the dots live in a pixel overlay
       so they keep their size, and dots that would overlap at a level merge.
       The chart below drives the map: hover a year to see where it took me,
       or play the years one after the other. */
    (function initConfMap() {
        const fig = $('#confmap');
        if (!fig || !window.GEO) return;
        const G = window.GEO, ns = 'http://www.w3.org/2000/svg';
        const mk = (tag, attrs = {}) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
        const map = $('.cm-map', fig), over = $('.cm-over', fig), plot = $('.cm-plot', fig);
        const tip = $('.cm-tip', fig), yearTag = $('.cm-year', fig), bars = $('.cm-bars', fig);
        const playBtn = $('.cm-play', fig), note = $('#confNote');
        // Equal Earth, with the same numbers used to draw the base map (js/geo.js)
        const project = (lat, lon) => {
            const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
            const t = Math.asin(M * Math.sin(lat * Math.PI / 180)), t2 = t * t, t6 = t2 * t2 * t2;
            const x = lon * Math.PI / 180 * Math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
            const y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
            return [G.proj.w / 2 + x * G.proj.s, -y * G.proj.s - G.proj.oy];
        };
        // each conference: its year, kind and city; cities with a latitude go on the map
        const items = $$('.conf-list li[data-year]').map(li => {
            const p = li.dataset.lat ? project(+li.dataset.lat, +li.dataset.lon) : [null, null];
            return { li, year: +li.dataset.year, kind: li.dataset.kind, city: li.dataset.city, country: li.dataset.country || '',
                x: p[0], y: p[1], acr: li.querySelector('.acr')?.childNodes[0]?.textContent.trim() || '' };
        });
        const placed = items.filter(d => d.x !== null), online = items.filter(d => d.x === null);
        const years = [...new Set(items.map(d => d.year))].sort();
        const AR = 960 / 600, plural = n => `${n} ${n === 1 ? 'conference' : 'conferences'}`;

        const layers = {};
        ['world', 'europe', 'italy'].forEach(k => {
            const g = mk('g', { class: 'cm-l cm-' + k }), s = mk('g', { transform: `scale(${G[k].g})` });
            ['land', 'visited', 'regions'].forEach(c => { if (G[k][c]) s.append(mk('path', { class: c, d: G[k][c] })); });
            g.append(s); map.append(g); layers[k] = g;
        });
        // the box of a level, with a margin, widened to the shape of the plot
        function view(lv) {
            let [x, y, w, h] = G.views[lv];
            const pad = lv === 'world' ? 0.02 : 0.08;
            x -= w * pad; y -= h * pad; w *= 1 + 2 * pad; h *= 1 + 2 * pad;
            if (w / h > AR) { const nh = w / AR; y -= (nh - h) / 2; h = nh; } else { const nw = h * AR; x -= (nw - w) / 2; w = nw; }
            return [x, y, w, h];
        }
        let vb = null, level = null, anim = 0;
        const setVB = v => { vb = v; map.setAttribute('viewBox', v.map(n => n.toFixed(3)).join(' ')); };
        const size = () => { const r = plot.getBoundingClientRect(); return [r.width || 960, r.height || 600]; };
        const toPx = (X, Y) => { const [cw, ch] = size(); return [(X - vb[0]) / vb[2] * cw, (Y - vb[1]) / vb[3] * ch]; };

        let shown = placed, hl = null, CL = [], before = new Map();
        function clusters(lv, subset) {
            const [cw] = size(), k = cw / view(lv)[2];
            const rad = n => (cw < 560 ? 0.8 : 1) * (5 + 3.4 * Math.sqrt(n));
            const by = new Map();
            subset.forEach(d => {
                if (!by.has(d.city)) by.set(d.city, { cities: [d.city], countries: [d.country], x: d.x, y: d.y, items: [] });
                by.get(d.city).items.push(d);
            });
            const cl = [...by.values()].sort((a, b) => b.items.length - a.items.length);
            for (let merged = true; merged;) {
                merged = false;
                for (let i = 0; i < cl.length && !merged; i++) for (let j = i + 1; j < cl.length && !merged; j++) {
                    const a = cl[i], b = cl[j], na = a.items.length, nb = b.items.length;
                    if (Math.hypot(a.x - b.x, a.y - b.y) * k < 0.8 * (rad(na) + rad(nb))) {
                        a.x = (a.x * na + b.x * nb) / (na + nb); a.y = (a.y * na + b.y * nb) / (na + nb);
                        a.items = a.items.concat(b.items); a.cities = a.cities.concat(b.cities);
                        a.countries = [...new Set(a.countries.concat(b.countries))];
                        cl.splice(j, 1); merged = true;
                    }
                }
            }
            cl.forEach(c => {
                c.n = c.items.length; c.r = rad(c.n); c.home = c.cities.includes('Naples');
                c.key = c.cities.slice().sort().join('|');
                c.label = lv === 'world' && c.cities.length > 1 ? c.countries.join(' & ')
                    : c.cities.length > 2 ? `${c.cities[0]} area` : c.cities.join(' · ');
            });
            return cl;
        }
        function drawDots() {
            CL = clusters(level, shown);
            const [cw, ch] = size();
            over.setAttribute('width', cw); over.setAttribute('height', ch); over.setAttribute('viewBox', `0 0 ${cw} ${ch}`);
            over.innerHTML = '';
            CL.slice().sort((a, b) => b.n - a.n).forEach(c => {
                const g = mk('g', { class: 'cm-dot' + (c.home ? ' home' : ''), tabindex: '0', role: 'button', 'aria-label': `${c.label}: ${plural(c.n)}` });
                const was = before.get(c.key);
                if (was === undefined && before.size) g.classList.add('pop'); else if (was !== undefined && was < c.n) g.classList.add('grow');
                g.append(mk('circle', { r: c.r.toFixed(1) }));
                if (c.n > 1) { const t = mk('text', { class: 'cm-n', 'text-anchor': 'middle', dy: '.35em' }); t.textContent = c.n; g.append(t); }
                const t = mk('text', { class: 'cm-lab', dy: '.35em' }); t.textContent = c.label; g.append(t); c.lab = t;
                c.g = g; over.append(g);
                g.addEventListener('mouseenter', () => showTip(c)); g.addEventListener('mouseleave', hideTip);
                g.addEventListener('focus', () => showTip(c)); g.addEventListener('blur', hideTip);
                const pick = () => filterList(d => c.items.includes(d), `${plural(c.n)} in ${c.label}`);
                g.addEventListener('click', pick);
                g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
            });
            before = new Map(CL.map(c => [c.key, c.n]));
            place(!anim); paint();
        }
        // move the dots; with labels=true also find a free spot for each name
        // (right, left, above, below), bigger places first; names that fit
        // nowhere stay hidden and show up in the tooltip
        function place(labels) {
            const [cw, ch] = size();
            CL.forEach(c => {
                [c.px, c.py] = toPx(c.x, c.y);
                c.g.setAttribute('transform', `translate(${c.px.toFixed(1)} ${c.py.toFixed(1)})`);
                // places outside the current view (Berlin, seen from Italy) are not drawn
                c.out = c.px < 2 || c.py < 2 || c.px > cw - 2 || c.py > ch - 2;
                c.g.style.display = c.out ? 'none' : '';
            });
            fig.classList.toggle('is-zooming', !labels);
            if (!labels) return;
            const boxes = CL.map(c => (c.out ? [-9, -9, -9, -9] : [c.px - c.r - 1, c.py - c.r - 1, c.px + c.r + 1, c.py + c.r + 1]));
            const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
            CL.slice().sort((a, b) => b.n - a.n || (a.label < b.label ? -1 : 1)).forEach(c => {
                const w = c.lab.getComputedTextLength ? c.lab.getComputedTextLength() || c.label.length * 7 : c.label.length * 7, h = 15, o = c.r + 5;
                const opts = [[o, 0, 'start'], [-o, 0, 'end'], [0, -(c.r + 9), 'middle'], [0, c.r + 11, 'middle']];
                const fit = opts.find(([dx, dy, an]) => {
                    const x0 = c.px + dx - (an === 'end' ? w : an === 'middle' ? w / 2 : 0), y0 = c.py + dy - h / 2;
                    const b = [x0, y0, x0 + w, y0 + h];
                    if (b[0] < 4 || b[2] > cw - 4 || b[1] < 4 || b[3] > ch - 4) return false;
                    if (boxes.some((o2, i) => CL[i] !== c && hit(b, o2))) return false;
                    c.box = b; return true;
                });
                c.lab.style.display = fit ? '' : 'none';
                if (fit) { c.lab.setAttribute('x', fit[0]); c.lab.setAttribute('y', fit[1]); c.lab.setAttribute('text-anchor', fit[2]); boxes.push(c.box); }
            });
        }
        const paint = () => CL.forEach(c => c.g.classList.toggle('dim', hl !== null && !c.items.some(d => d.year === hl)));

        function go(lv, dur = 1500) {
            if (lv === level) return;
            level = lv;
            $$('.cm-seg button', fig).forEach(b => b.setAttribute('aria-pressed', b.dataset.level === lv ? 'true' : 'false'));
            Object.entries(layers).forEach(([k, g]) => g.classList.toggle('on', k === lv));
            const from = vb ? vb.slice() : view(lv), to = view(lv);
            cancelAnimationFrame(anim); hideTip();
            before = new Map();
            if (reduceMotion || !dur || !vb) { setVB(to); drawDots(); return; }
            anim = -1;
            drawDots();
            const t0 = performance.now(), ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
            const c0 = [from[0] + from[2] / 2, from[1] + from[3] / 2], c1 = [to[0] + to[2] / 2, to[1] + to[3] / 2];
            const step = now => {
                const p = Math.min(1, (now - t0) / dur), e = ease(p);
                // zoom in log space so it feels even, move the centre along
                const w = Math.exp(Math.log(from[2]) + (Math.log(to[2]) - Math.log(from[2])) * e), h = w / AR;
                setVB([c0[0] + (c1[0] - c0[0]) * e - w / 2, c0[1] + (c1[1] - c0[1]) * e - h / 2, w, h]);
                anim = p < 1 ? requestAnimationFrame(step) : 0;
                place(!anim);
            };
            anim = requestAnimationFrame(step);
        }
        $$('.cm-seg button', fig).forEach(b => b.addEventListener('click', () => { stop(); go(b.dataset.level); }));

        function showTip(c) {
            const yrs = c.items.slice().sort((a, b) => a.year - b.year || (a.acr < b.acr ? -1 : 1));
            tip.innerHTML = `<b>${c.label}</b><span class="tq">${plural(c.n)}</span><span>${yrs.map(d => d.acr).join(' · ')}</span><span class="tgo">Click to see them in the list</span>`;
            const [cw] = size(), below = c.py < 120;
            tip.classList.toggle('below', below);
            tip.style.left = Math.max(120, Math.min(cw - 120, c.px)) + 'px';
            tip.style.top = (below ? c.py + c.r : c.py - c.r) + 'px';
            tip.classList.add('is-on');
        }
        const hideTip = () => tip.classList.remove('is-on');

        // online conferences have no place: a small button in the corner of the map
        if (online.length) {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'cm-online';
            b.textContent = `+ ${online.length} online`;
            b.addEventListener('click', () => filterList(d => d.x === null, `${plural(online.length)} held online`));
            plot.appendChild(b);
        }

        /* the chart: conferences per year, international at the base */
        let barEls = [];
        function drawBars() {
            // phones get a narrower drawing, so the numbers stay readable
            const narrow = size()[0] < 600, W = narrow ? 480 : 960, H = narrow ? 210 : 170;
            bars.setAttribute('viewBox', `0 0 ${W} ${H}`);
            const base = H - 32, top = 26, n = years.length, slot = (W - 16) / n, bw = Math.min(70, slot * (narrow ? 0.56 : 0.42));
            const max = Math.max(...years.map(y => items.filter(d => d.year === y).length));
            const sy = (base - top) / max;
            const rect = (x, y, w, h, round) => round
                ? `M${x} ${y + h}V${y + 4}Q${x} ${y} ${x + 4} ${y}H${x + w - 4}Q${x + w} ${y} ${x + w} ${y + 4}V${y + h}Z`
                : `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
            bars.innerHTML = '';
            bars.append(mk('line', { class: 'cm-base', x1: 8, x2: W - 8, y1: base + .5, y2: base + .5 }));
            barEls = years.map((y, i) => {
                const cx = 8 + slot * (i + .5), x = cx - bw / 2;
                const ni = items.filter(d => d.year === y && d.kind === 'intl').length, nn = items.filter(d => d.year === y && d.kind !== 'intl').length;
                const g = mk('g', { class: 'cm-bar', tabindex: '0', role: 'button', 'aria-label': `${y}: ${plural(ni + nn)}, ${ni} international, ${nn} national` });
                g.append(mk('rect', { class: 'hit', x: cx - slot / 2, y: 0, width: slot, height: H }));
                const hi = ni * sy, hn = nn * sy;
                if (ni) g.append(mk('path', { class: 'b-intl', d: rect(x, base - hi, bw, hi, !nn) }));
                if (nn) g.append(mk('path', { class: 'b-nat', d: rect(x, base - hi - hn, bw, hn - (ni ? 2 : 0), true) }));
                const v = mk('text', { class: 'v', x: cx, y: base - hi - hn - 8, 'text-anchor': 'middle' }); v.textContent = ni + nn;
                const t = mk('text', { class: 'yr', x: cx, y: base + 22, 'text-anchor': 'middle' }); t.textContent = y;
                g.append(v, t);
                const sel = () => filterList(d => d.year === y, `${plural(ni + nn)} in ${y}`);
                g.addEventListener('mouseenter', () => { if (!playing) mark(y); });
                g.addEventListener('mouseleave', () => { if (!playing) mark(null); });
                g.addEventListener('focus', () => { if (!playing) mark(y); });
                g.addEventListener('blur', () => { if (!playing) mark(null); });
                g.addEventListener('click', sel);
                g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel(); } });
                bars.append(g);
                return [y, g];
            });
        }
        function mark(y) {
            hl = y; paint();
            bars.classList.toggle('has-hl', y !== null);
            barEls.forEach(([yy, g]) => g.classList.toggle('on', yy === y));
            yearTag.textContent = y === null ? '' : y;
            yearTag.classList.toggle('is-on', y !== null);
        }

        let playing = 0;
        function stop() {
            if (!playing) return;
            clearTimeout(playing); playing = 0;
            fig.classList.remove('is-playing'); $('.cm-play-l', fig).textContent = 'Play the years';
            shown = placed; before = new Map(); drawDots(); mark(null);
        }
        playBtn.addEventListener('click', () => {
            if (playing) { stop(); return; }
            fig.classList.add('is-playing'); $('.cm-play-l', fig).textContent = 'Stop';
            let i = 0; before = new Map([['', 0]]);
            const tick = () => {
                const y = years[i++];
                shown = placed.filter(d => d.year <= y);
                drawDots(); mark(y);
                playing = setTimeout(i < years.length ? tick : stop, i < years.length ? 1500 : 2200);
            };
            tick();
        });

        function filterList(pred, label) {
            stop();
            let first = null;
            $$('.conf-year').forEach(det => {
                let any = false;
                $$('li[data-year]', det).forEach(li => { const ok = pred(items.find(x => x.li === li)); li.classList.toggle('is-hidden', !ok); any = any || ok; });
                det.classList.toggle('is-hidden', !any); det.open = any;
                if (any && !first) first = det;
            });
            if (note) { note.classList.add('is-on'); $('span', note).textContent = 'Showing ' + label; note.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
        }
        if (note) $('button', note).addEventListener('click', () => {
            $$('.conf-list li[data-year]').forEach(li => li.classList.remove('is-hidden'));
            $$('.conf-year').forEach(det => { det.classList.remove('is-hidden'); det.open = false; });
            note.classList.remove('is-on');
        });

        let rz = 0;
        window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (level) { before = new Map(); drawDots(); } drawBars(); }, 200); });
        drawBars();
        // first view: the whole world, then a zoom onto Europe when the map comes into view
        if (reduceMotion) { go('europe', 0); return; }
        go('world', 0);
        const vio = new IntersectionObserver(es => es.forEach(e => {
            if (e.isIntersecting) { vio.disconnect(); setTimeout(() => { if (level === 'world') go('europe', 1800); }, 500); }
        }), { threshold: .45 });
        vio.observe(plot);
    })();

    /* ── Blog filters ───────────────────────────────────────── */
    (function initBlog() {
        const bar = $('#postFilters'); if (!bar) return;
        const posts = $$('.post');
        $$('.chip', bar).forEach(ch => ch.addEventListener('click', () => {
            const f = ch.dataset.filter;
            $$('.chip', bar).forEach(x => x.setAttribute('aria-pressed', x === ch ? 'true' : 'false'));
            posts.forEach(p => { const ok = f === 'all' || p.dataset.type === f; p.classList.toggle('is-hidden', !ok); if (ok) p.classList.add('is-in'); });
        }));
    })();

    /* ── Reading progress (articles) ────────────────────────── */
    (function initProgress() {
        const bar = $('.progress'); const art = $('.article-body');
        if (!bar || !art) return;
        const upd = () => {
            const r = art.getBoundingClientRect();
            const p = Math.min(1, Math.max(0, (window.innerHeight * 0.4 - r.top) / r.height));
            bar.style.transform = `scaleX(${p})`;
        };
        window.addEventListener('scroll', upd, { passive: true }); upd();
    })();

    /* ── Quick find: press "/" (or ⌘K / Ctrl+K) ─────────────── */
    (function initFinder() {
        const INDEX = [
            ['Page', 'Home', 'Biosketch and the site at a glance', 'index.html'],
            ['Page', 'Research', 'Areas, co-authorship network, projects', 'research.html'],
            ['Page', 'Publications', 'All publications, citations and h-index', 'publications.html'],
            ['Page', 'Software', 'TALL, bibliometrix, themescopeR', 'software.html'],
            ['Page', 'Teaching', 'University courses, doctoral courses and seminars', 'teaching.html'],
            ['Page', 'Outreach', 'Conferences, organisation, editorial roles, groups', 'outreach.html'],
            ['Page', 'Blog', 'On my desk, papers, awards and milestones', 'blog.html'],
            ['Page', 'Contact', 'Email, office, academic profiles', 'contact.html'],
            ['Section', 'Biosketch', 'Home · Abstract', 'index.html#abstract'],
            ['Section', 'Currently on my desk', 'Blog · §1', 'blog.html#now'],
            ['Section', 'Publication list', 'Publications · §1', 'publications.html#publications'],
            ['Section', 'Co-authorship network', 'Research · Who I write with', 'research.html#netfig'],
            ['Section', 'Research projects', 'Research · §3', 'research.html#projects'],
            ['Section', 'Conference talks', 'Outreach · §1', 'outreach.html#talks'],
            ['Software', 'TALL · Text Analysis for ALL', 'R package & Shiny app · 6,000+ installs', 'software.html#tall'],
            ['Software', 'bibliometrix & Biblioshiny', 'Science mapping in R', 'software.html#bibliometrix'],
            ['Software', 'themescopeR', 'Social representations via semantic networks', 'software.html#themescoper'],
            /* posts: rewritten by tools/site/refresh.py from blog.html */
            ['Post', 'Nomophobia: an award and a survey', '17 Dec 2026 · Award', 'blog/nomophobia-demetra-award/'],
            ['Post', 'Rethinking thematic evolution in science mapping', '14 Sep 2026 · Paper', 'blog/thematic-evolution/'],
            ['Post', 'Energy transition as the core of climate discourse', '5 Sep 2026 · Paper', 'blog/energy-transition/'],
            ['Post', 'A multi-phase reference matching algorithm for bibliometric analysis', '8 Aug 2026 · Paper', 'blog/reference-matching/'],
            ['Post', 'ThemeScope: mapping social representations in digital arenas', '17 Jul 2026 · Paper', 'blog/themescope/'],
            ['Post', 'VADISTAT – Per Simona Balbi Young Award at JADT 2026', '10 Jul 2026 · Award', 'blog/jadt-2026-award/'],
            ['Post', 'National Scientific Qualification as Associate Professor', '12 Jun 2026 · Milestone', 'blog/asn-associate-professor/'],
            ['Post', 'Biblioshiny and the SAAS Workflow', '1 Jun 2026 · Paper', 'blog/biblioshiny-saas/'],
            ['Post', 'TALL: Text Analysis for All, published in SoftwareX', '6 Mar 2026 · Paper', 'blog/tall/'],
            /* end of posts */
            ['Course', 'Sample Survey Methods', 'Indagini Campionarie', 'teaching.html#courses'],
            ['Course', 'Statistical Methods for Data Mining', 'Metodi Statistici per il Data Mining', 'teaching.html#courses'],
            ['Course', 'Multivariate Analysis', 'Analisi Multivariata', 'teaching.html#courses'],
            ['Contact', 'Email', 'luca.daniello@unina.it', 'mailto:luca.daniello@unina.it'],
            ['Profile', 'Google Scholar', 'Citations and h-index', 'https://scholar.google.com/citations?user=IXJxh0MAAAAJ&hl=en'],
            ['Profile', 'ORCID', '0000-0003-1019-9212', 'https://orcid.org/0000-0003-1019-9212'],
            ['Profile', 'GitHub', 'lucadaniello', 'https://github.com/lucadaniello']
        ].map(([k, t, s, u]) => ({ k, t, s, u: /^(https?:|mailto:|#)/.test(u) ? u : BASE + u }));
        // on the research page, publications are searchable too
        $$('.pub-card').forEach((c, i) => {
            if (!c.id) c.id = 'pub-' + (i + 1);
            INDEX.push({ k: 'Paper', t: $('.pub-title', c).textContent.trim(), s: ($('.pub-year', c).textContent + ' · ' + ($('.pub-venue em', c)?.textContent || '')).trim(), u: '#' + c.id });
        });

        const box = document.createElement('div');
        box.className = 'finder'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Search the site');
        box.innerHTML = `<div class="finder-scrim" data-close></div><div class="finder-box">
            <label class="finder-input"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m13 13 4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
            <input type="search" placeholder="Search pages, papers, software, posts…" aria-label="Search"><kbd>esc</kbd></label>
            <div class="finder-list" role="listbox"></div></div>`;
        document.body.appendChild(box);
        const input = $('input', box), out = $('.finder-list', box);
        let sel = 0, results = [];
        const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        function run() {
            const q = norm(input.value.trim());
            const terms = q.split(/\s+/).filter(Boolean);
            results = (terms.length ? INDEX.filter(it => { const h = norm(it.t + ' ' + it.s + ' ' + it.k); return terms.every(t => h.includes(t)); }) : INDEX.filter(it => it.k === 'Page')).slice(0, 12);
            sel = 0;
            out.innerHTML = results.length ? results.map((it, i) => `<a href="${it.u}" role="option" aria-selected="${i === 0}"><span class="k">${it.k}</span><span class="t">${it.t}<small>${it.s}</small></span></a>`).join('') : '<p class="finder-empty">Nothing found. Try “TALL”, “Scientometrics” or “survey”.</p>';
        }
        function open() { box.classList.add('is-open'); input.value = ''; run(); setTimeout(() => input.focus(), 10); }
        function close() { box.classList.remove('is-open'); }
        input.addEventListener('input', run);
        box.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); if (e.target.closest('a')) close(); });
        input.addEventListener('keydown', e => {
            const as = $$('a', out);
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault(); if (!as.length) return;
                sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length;
                as.forEach((a, i) => a.setAttribute('aria-selected', i === sel ? 'true' : 'false'));
                as[sel].scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'Enter' && as[sel]) { e.preventDefault(); as[sel].click(); window.location.href = as[sel].href; }
        });
        document.addEventListener('keydown', e => {
            const typing = /input|textarea|select/i.test(document.activeElement?.tagName || '') || document.activeElement?.isContentEditable;
            if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); open(); }
            else if (e.key === 'Escape' && box.classList.contains('is-open')) close();
        });
        $$('[data-find]').forEach(b => b.addEventListener('click', open));
    })();

    /* ── Footer year ────────────────────────────────────────── */
    $$('[data-this-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
