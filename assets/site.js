/* The script of every page of the site: navigation, moving between pages, entrances, and the working parts
   (fragility curves, achievements archive, gallery, feedback form, CV and DARTS downloads, citations).
   No need to edit it to change the content of a page: see README.md for where everything is. */
(function () {
    'use strict';
    const root = document.documentElement;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasIO = 'IntersectionObserver' in window;

    // ===== Parts of the pages =====
    // Each page's file holds only its own sections, and the sections of another page join this document when the
    // reader goes there (see "Pages"). part(selector, start) runs start(element) once for every matching element, as
    // soon as its section is here. early: before the page is placed and shown (parts that build or measure content).
    const earlyParts = [], laterParts = [];
    const part = (selector, start, early) => { (early ? earlyParts : laterParts).push([selector, start]); };
    const startParts = (list, secs) => {
        list.forEach(([selector, start]) => secs.forEach((sec) => {
            const found = Array.from(sec.querySelectorAll(selector));
            if (sec.matches(selector)) found.unshift(sec);
            found.forEach((el) => { try { start(el); } catch (err) { console.error(err); } });   // one part never stops the others
        }));
    };

    // ===== Fragility curves (Research) =====
    // Each model: [theta, beta] for minor, moderate, extensive and collapse damage (DS1 to DS4). theta is the median
    // EPGA in g, beta the total dispersion. The numbers come from the workbooks behind the two RMRE papers and
    // reproduce Table 8 and Fig. 14 of the first, and Table 6 and Figs. 11 and 12 of the second.
    // Links to the block: /research/#fragility opens it on flat ground, /research/#fragility-hill on the hill.
    // It stands in a fold-out that is closed until clicked; those links open it.
    let curvesAt = () => {};   // opens the curves for such a link, once the block is here
    // Back / Forward, or the address typed. Stands before "Pages", whose own listener then scrolls to the opened block.
    window.addEventListener('popstate', () => curvesAt(location.hash));
    part('#fragility', (el) => {
        const FLAT = {   // first paper: "Q|D"
            '0.01|9':  [[0.22902, 0.70030], [0.46296, 0.68307], [0.70000, 0.65299], [0.92244, 0.58722]],
            '0.1|9':   [[0.20879, 0.68910], [0.28903, 0.69367], [0.52573, 0.71443], [0.84480, 0.63063]],
            '0.01|17': [[0.38972, 0.70361], [0.64771, 0.55928], [0.81540, 0.55715], [1.03155, 0.56988]],
            '0.1|17':  [[0.63401, 0.55740], [0.84274, 0.57097], [1.21000, 0.56356], [1.40000, 0.56356]]
        };
        const HILL = {   // second paper: "Q|position"
            '0.01|Top': [[0.26586, 0.54137], [0.35000, 0.54506], [0.57026, 0.54871], [0.66000, 0.54546]],
            '0.01|Mid': [[0.35283, 0.53327], [0.48556, 0.55036], [0.67227, 0.53368], [0.80000, 0.53852]],
            '0.01|Bot': [[0.30805, 0.54626], [0.33300, 0.54626], [0.48762, 0.54626], [0.56980, 0.54822]],
            '0.1|Top':  [[0.25460, 0.55387], [0.36000, 0.55813], [0.61352, 0.55855], [0.64522, 0.56229]],
            '0.1|Mid':  [[0.33000, 0.54626], [0.40549, 0.54626], [0.51978, 0.56777], [0.57763, 0.56824]],
            '0.1|Bot':  [[0.36762, 0.54046], [0.51222, 0.57402], [0.66000, 0.55462], [0.79541, 0.55067]]
        };
        const EQUIVALENT = {   // second paper: the equivalent flat-terrain model of each hill model
            '0.01|Top': [[0.35533, 0.52202], [0.51998, 0.53086], [0.75002, 0.53066], [0.85200, 0.53007]],
            '0.01|Mid': [[0.55000, 0.53852], [0.73130, 0.54774], [0.93418, 0.57381], [1.14210, 0.57504]],
            '0.01|Bot': [[0.62454, 0.54553], [0.80000, 0.54231], [1.08000, 0.54626], null],   // no collapse occurred
            '0.1|Top':  [[0.33299, 0.52202], [0.46404, 0.56758], [0.67828, 0.55462], [0.84448, 0.53852]],
            '0.1|Mid':  [[0.41687, 0.56648], [0.63317, 0.56393], [0.78000, 0.54626], [0.90000, 0.54626]],
            '0.1|Bot':  [[0.49942, 0.56551], [0.75000, 0.53852], [0.90000, 0.54626], [1.11358, 0.54626]]
        };
        const SET = {   // MCE: EPGA of the maximum considered earthquake; max: end of the axis, as printed in the papers
            flat: { mce: 0.648, max: 1.6, source: 'Fig. 14 and Table 8', paper: 'Publication 1', link: 'https://link.springer.com/article/10.1007/s00603-026-05375-5' },
            hill: { mce: 0.59, max: 1.2, source: 'Figs. 11 and 12 and Table 6', paper: 'Publication 2', link: 'https://link.springer.com/article/10.1007/s00603-026-05416-z' }
        };
        const STATES = [   // name, range of Md/Mc, colour (as in the papers) and marker, so that colour is not the only cue
            ['Minor', '1.0–1.5', '#64748B', 'M-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0z'],
            ['Moderate', '1.5–2.5', '#D97706', 'M-4.6-4.6H4.6V4.6H-4.6z'],
            ['Extensive', '2.5–3.5', '#2563EB', 'M0-6L5.8 4.4H-5.8z'],
            ['Collapse', '> 3.5', '#B91C1C', 'M0-6.4L6.4 0L0 6.4L-6.4 0z']
        ];

        const $ = (s) => el.querySelector(s), all = (s) => Array.from(el.querySelectorAll(s));
        const box = $('.frag'), plot = $('.frag-plot'), svg = $('.frag-plot svg'), range = $('.frag-range'), sketch = $('.frag-sketch');
        const toMce = $('.frag-now button'), compare = $('#fragCompare'), list = $('.frag-list');
        const EDGE = { l: 58, r: 14, t: 26, b: 62 };   // room around the frame for the ticks and labels, in px
        const FRAME = '#334155', GRID = '#E2E8F0';
        const now = { land: 'flat', q: '0.01', d: '9', pos: 'Top', x: SET.flat.mce };
        let w = 0, h = 0, marks = null;

        const phi = (z) => {   // standard normal distribution (Abramowitz and Stegun 26.2.17, error below 1e-7)
            const t = 1 / (1 + 0.2316419 * Math.abs(z));
            const p = 0.3989422804 * Math.exp(-z * z / 2) * t *
                (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
            return z > 0 ? 1 - p : p;
        };
        const prob = (x, s) => (x > 0 ? phi(Math.log(x / s[0]) / s[1]) : 0);
        const percent = (p) => (p < 0.005 ? '<1%' : p > 0.995 ? '>99%' : Math.round(p * 100) + '%');
        const main = () => (now.land === 'flat' ? FLAT[now.q + '|' + now.d] : HILL[now.q + '|' + now.pos]);
        const other = () => (now.land === 'hill' && compare.checked ? EQUIVALENT[now.q + '|' + now.pos] : null);
        const atMce = () => Math.abs(now.x - SET[now.land].mce) < 0.0005;
        const epga = () => (atMce() ? String(SET[now.land].mce) : now.x.toFixed(2));
        // The names of the models, as in the papers. In these texts *x* is a quantity (italic) and _{x} a subscript.
        const nameOf = (kind) => (now.land === 'flat' ? '*Q*(' + now.q + ')-*D*(' + now.d + ')' : kind + ' ' + now.pos + '-*Q*(' + now.q + ')');
        const px = (x) => EDGE.l + (w - EDGE.l - EDGE.r) * x / SET[now.land].max;
        const py = (p) => h - EDGE.b - (h - EDGE.b - EDGE.t) * p;
        const put = (parent, tag, attrs, text) => {
            const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
            Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
            if (text) n.textContent = text;
            parent.append(n);
            return n;
        };
        const tag = (name, cls, text) => {
            const n = document.createElement(name);
            if (cls) n.className = cls;
            if (text) n.textContent = text;
            return n;
        };
        const rich = (to, text) => {   // a text with symbols, in HTML
            text.split(/(\*[^*]+\*|_\{[^}]+\})/).forEach((t) => {
                if (t[0] === '*') to.append(tag('var', '', t.slice(1, -1)));
                else if (t[0] === '_') to.append(rich(tag('sub'), t.slice(2, -1)));
                else if (t) to.append(t);
            });
            return to;
        };
        const label = (attrs, text) => {   // the same on the plot (no subscripts there)
            const n = put(svg, 'text', attrs);
            text.split('*').forEach((t, i) => { if (t) put(n, 'tspan', i % 2 ? { class: 'sym' } : {}, t); });
            return n;
        };
        const glyph = (i) => {   // line and marker of a damage state, as on the plot
            const g = put(document.createDocumentFragment(), 'svg', { class: 'frag-glyph', viewBox: '0 0 30 14', 'aria-hidden': 'true' });
            put(g, 'path', { d: 'M1.5 7H28.5', stroke: STATES[i][2], 'stroke-width': 2.5, 'stroke-linecap': 'round' });
            put(g, 'path', { d: STATES[i][3], transform: 'translate(15 7)', fill: STATES[i][2] });
            return g;
        };

        // the legend above the plot
        const legend = $('.frag-legend');
        STATES.forEach((s, i) => {
            const li = tag('li');
            li.append(glyph(i), rich(tag('span'), 'DS_{' + (i + 1) + '} ' + s[0]));
            legend.append(li);
        });

        // the rows beside the plot: damage state, probability, bar
        const head = tag('li', 'frag-head');
        head.append(rich(tag('span'), '*P*(DS ≥ DS_{*i*} | EPGA)'), tag('span', '', 'Hill'), tag('span', '', 'Flat'));
        list.append(head);
        const rows = STATES.map((s, i) => {
            const li = tag('li'), value = tag('b'), flat = tag('em'), bar = tag('span', 'frag-bar'), fill = tag('span'), tick = tag('u');
            fill.style.background = s[2];
            bar.append(fill, tick);
            li.append(glyph(i), tag('span', '', s[0] + (i < 3 ? ' or worse' : '')), value, flat, bar);
            list.append(li);
            return { value, flat, fill, tick };
        });

        const move = () => {   // everything that follows the slider
            const A = main(), B = other(), x = now.x;
            const reading = $('.frag-now span');
            reading.textContent = '';
            rich(reading, 'EPGA = ' + epga() + ' *g*' + (atMce() ? ' (MCE)' : ''));
            toMce.hidden = atMce();
            const place = (mark, p) => mark.setAttribute('transform', 'translate(' + px(x).toFixed(1) + ' ' + py(p).toFixed(1) + ')');
            const said = rows.map((r, i) => {
                const p = A[i] ? prob(x, A[i]) : 0;
                r.value.textContent = percent(p);
                r.fill.style.width = (p * 100).toFixed(1) + '%';
                r.flat.hidden = r.tick.hidden = !B;
                if (B) {
                    r.flat.textContent = B[i] ? percent(prob(x, B[i])) : 'none';
                    r.tick.hidden = !B[i];
                    if (B[i]) r.tick.style.left = (prob(x, B[i]) * 100).toFixed(1) + '%';
                }
                if (marks) {
                    place(marks.on[i], p);
                    if (marks.off[i]) place(marks.off[i], prob(x, B[i]));
                    if (marks.read[i]) {
                        marks.read[i][0].setAttribute('d', 'M' + px(x).toFixed(1) + ' ' + py(p).toFixed(1) + 'H' + px(0));
                        marks.read[i][1].setAttribute('d', 'M' + (px(0) + 1) + ' ' + py(p).toFixed(1) + 'l9-5v10z');
                    }
                }
                return STATES[i][0] + ' ' + percent(p);
            });
            range.setAttribute('aria-valuetext', epga() + ' g: ' + said.join(', '));
            if (marks) {
                marks.line.setAttribute('x1', px(x)); marks.line.setAttribute('x2', px(x));
                marks.line.setAttribute('visibility', atMce() ? 'hidden' : 'visible');   // the dashed line stands there
            }
        };
        const trace = (s) => {   // the points of a curve
            const points = [];
            for (let k = 0; k <= 200; k++) { const x = SET[now.land].max * k / 200; points.push(px(x).toFixed(1) + ' ' + py(prob(x, s)).toFixed(1)); }
            return points;
        };
        const curve = (s, dashed, colour) => put(svg, 'path', { d: 'M' + trace(s).join('L'), fill: 'none', stroke: colour,
            'stroke-width': dashed ? 1.75 : 2.5, 'stroke-linejoin': 'round', 'stroke-dasharray': dashed ? '6 5' : 'none' });
        const draw = () => {   // the plot as in the papers: a closed frame, ticks on the outside, a dashed line at MCE
            w = plot.clientWidth; h = plot.clientHeight;
            if (!w || !h) return;   // the Research page is not on the screen
            const S = SET[now.land], A = main(), B = other();
            const left = px(0), right = px(S.max), top = py(1), foot = py(0), frame = { x: left, y: top, width: right - left, height: foot - top };
            const rule = (x1, y1, x2, y2, stroke, width, dash) => put(svg, 'line', { x1, y1, x2, y2, stroke, 'stroke-width': width, 'stroke-dasharray': dash || 'none' });
            svg.textContent = '';
            put(svg, 'rect', Object.assign({ fill: '#fff' }, frame));
            for (let k = 0; k <= 10; k++) {   // probability: a number every 20%, a short tick between
                const y = py(k / 10), long = k % 2 === 0;
                if (long && k % 10) rule(left, y, right, y, GRID, 1);
                rule(left - (long ? 7 : 4), y, left, y, FRAME, 1.25);
                if (long) label({ x: left - 11, y: y + 4, 'text-anchor': 'end' }, String(k * 10));
            }
            const last = Math.round(S.max * 10), few = px(0.2) - left < 26;   // few: numbers at every second long tick (narrow phones)
            for (let k = 0; k <= last; k++) {   // EPGA: a number every 0.2 g, a short tick between
                const x = px(k / 10), long = k % 2 === 0;
                if (long && k % last) rule(x, top, x, foot, GRID, 1);
                rule(x, foot, x, foot + (long ? 7 : 4), FRAME, 1.25);
                if (long && !(few && k % 4)) label({ x, y: foot + 30, 'text-anchor': 'middle' }, (k / 10).toFixed(1));
            }
            label({ class: 'frag-axis', x: (left + right) / 2, y: h - 7, 'text-anchor': 'middle' }, (w > 480 ? 'Effective peak ground acceleration, ' : '') + 'EPGA (*g*)');
            label({ class: 'frag-axis', x: 0, y: 0, 'text-anchor': 'middle', transform: 'translate(13 ' + (top + foot) / 2 + ') rotate(-90)' }, 'Probability of seismic damage (%)');
            if (!B) A.forEach((s, i) => {   // the band under a curve, down to the next: the probability of that state alone
                const under = A[i + 1] ? trace(A[i + 1]).reverse() : [right + ' ' + foot, left + ' ' + foot];
                put(svg, 'path', { d: 'M' + trace(s).concat(under).join('L') + 'Z', fill: STATES[i][2], 'fill-opacity': 0.09 });
            });
            rule(px(S.mce), top, px(S.mce), foot, '#64748B', 1.5, '6 4');
            label({ x: px(S.mce), y: top - 9, 'text-anchor': 'middle' }, 'MCE (' + S.mce + ' *g*)');
            put(svg, 'rect', Object.assign({ fill: 'none', stroke: FRAME, 'stroke-width': 1.25 }, frame));
            if (B) B.forEach((s, i) => { if (s) curve(s, true, STATES[i][2]); });
            A.forEach((s, i) => { if (s) curve(s, false, STATES[i][2]); });
            marks = {
                line: rule(0, top, 0, foot, '#0D1620', 1),
                read: STATES.map((s) => (B ? null : [   // from the curve to the probability axis
                    put(svg, 'path', { stroke: s[2], 'stroke-width': 1, 'stroke-dasharray': '1.5 4' }), put(svg, 'path', { fill: s[2] })])),
                off: STATES.map((s, i) => (B && B[i] ? put(svg, 'path', { class: 'frag-mark', d: s[3], fill: '#fff', stroke: s[2] }) : null)),
                on: STATES.map((s) => put(svg, 'path', { class: 'frag-mark on', d: s[3], fill: s[2] }))
            };
            const from = 0.05 / S.max, width = right - left;   // the slider's knob rides on the axis
            range.style.left = left + width * from - 12 + 'px';
            range.style.width = width * (1 - from) + 24 + 'px';
            range.style.top = foot - 22 + 'px';
            move();
        };
        const tunnel = (x, y, size, on) => put(sketch, 'path', {   // a horseshoe section with its crown at y
            d: 'M' + (x - size / 2) + ' ' + (y + size * 0.9) + 'v' + -size * 0.4 + 'a' + size / 2 + ' ' + size / 2 + ' 0 0 1 ' + size + ' 0v' + size * 0.4 + 'z',
            fill: on ? '#2563EB' : '#fff', stroke: on ? '#1D4ED8' : '#94A3B8', 'stroke-width': 1.25 });
        const drawSketch = () => {
            sketch.textContent = '';
            sketch.setAttribute('class', 'frag-sketch' + (now.land === 'flat' ? ' plain' : ''));   // left out on phones, where it says little
            if (now.land === 'flat') {
                put(sketch, 'path', { d: 'M5 18H265V99H5z', fill: '#E2E8F0' });
                put(sketch, 'path', { d: 'M5 18H265', stroke: '#64748B', 'stroke-width': 2 });
                tunnel(135, 44, now.d === '9' ? 21 : 40, true);
            } else {   // the hill is to scale (1000 m wide, 350 m high); the tunnels are drawn larger
                put(sketch, 'path', { d: 'M5 98L135 7L265 98z', fill: '#E2E8F0', stroke: '#64748B', 'stroke-width': 2, 'stroke-linejoin': 'round' });
                tunnel(135, 20, 14, now.pos === 'Top');
                tunnel(86.7, 53.8, 14, now.pos === 'Mid');
                tunnel(42.1, 84, 14, now.pos === 'Bot');
            }
        };
        const table = $('.frag-about table');
        const fillTable = () => {
            Array.from(table.tBodies).forEach((b) => b.remove());
            const S = SET[now.land], part = (title, states) => {
                const body = table.createTBody(), first = body.insertRow(), th = rich(tag('th'), title);
                th.colSpan = 5; th.scope = 'rowgroup';
                first.append(th);
                STATES.forEach((s, i) => {
                    const v = states[i], row = body.insertRow();
                    rich(row.insertCell(), 'DS_{' + (i + 1) + '} ' + s[0]);
                    [s[1], v ? v[0].toFixed(3) : '–', v ? v[1].toFixed(3) : '–', v ? (prob(S.mce, v) * 100).toFixed(1) + '%' : '–'].forEach((t) => { row.insertCell().textContent = t; });
                });
            };
            part(nameOf('Hill'), main());
            if (other()) part(nameOf('Eq.') + ' (equivalent flat terrain)', other());
            const source = $('.frag-source'), a = tag('a', '', S.paper);
            a.href = S.link; a.target = '_blank'; a.rel = 'noopener';
            source.textContent = 'Source: ';
            source.append(a, ', ' + S.source + '.');
            if (now.land === 'hill') rich(source, ' No collapse occurred in the Eq. Bot-*Q*(0.01) model.');
        };
        const show = () => {   // after any choice
            const S = SET[now.land];
            all('[data-set]').forEach((b) => b.setAttribute('aria-pressed', String(now[b.dataset.set] === b.dataset.to)));
            all('[data-for]').forEach((n) => { n.hidden = n.dataset.for !== now.land; });
            const on = !!other(), models = $('.frag-models');
            box.classList.toggle('cmp', on);
            models.textContent = '';
            (on ? [nameOf('Hill'), nameOf('Eq.') + ', equivalent flat terrain'] : [nameOf('Hill')]).forEach((name) => models.append(rich(tag('span'), name)));
            now.x = Math.min(S.max, now.x);
            range.max = S.max;
            range.value = now.x;
            drawSketch();
            fillTable();
            marks = null;   // those of the last choice
            move();
            draw();
        };
        const pick = (key, to) => {
            if (key === 'land' && to !== now.land && atMce()) now.x = SET[to].mce;   // stay at MCE
            now[key] = to;
            show();
        };
        const setX = (x) => {   // in steps of 0.01 g, so that the probabilities belong to the EPGA shown
            const S = SET[now.land];
            now.x = Math.min(S.max, Math.max(0.05, Math.round(x * 100) / 100));
            if (Math.abs(now.x - S.mce) < 0.004) now.x = S.mce;   // settles on MCE
            range.value = now.x;
            move();
        };
        all('[data-set]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.set, b.dataset.to)));
        compare.addEventListener('change', show);
        toMce.addEventListener('click', () => { setX(SET[now.land].mce); range.focus({ preventScroll: true }); });
        range.addEventListener('input', () => setX(+range.value));
        range.addEventListener('keydown', (e) => {   // arrow keys: steps of 0.01 g
            const step = { ArrowLeft: -0.01, ArrowDown: -0.01, ArrowRight: 0.01, ArrowUp: 0.01, PageDown: -0.1, PageUp: 0.1 }[e.key];
            if (!step) return;
            e.preventDefault();
            setX(now.x + step);
        });
        // dragging on the plot moves the slider too (up and down still scrolls the page on a phone)
        const drag = (e) => setX((e.clientX - svg.getBoundingClientRect().left - EDGE.l) / (w - EDGE.l - EDGE.r) * SET[now.land].max);
        svg.addEventListener('pointerdown', (e) => { if (e.button === 0) { drag(e); if (svg.setPointerCapture) svg.setPointerCapture(e.pointerId); } });
        svg.addEventListener('pointermove', (e) => { if (e.buttons & 1) drag(e); });
        const landOf = (hash) => (hash === '#fragility-hill' ? 'hill' : hash === '#fragility' ? 'flat' : '');
        const fold = $('details.fold');
        const unfold = () => {   // at once, so that the scroll to the block knows the full height of the page
            if (fold.open) return;
            fold.classList.add('at-once');
            fold.open = true;
            setTimeout(() => fold.classList.remove('at-once'), 100);
        };
        document.addEventListener('click', (e) => {   // "Fragility curves" links beside the papers
            const a = e.target.closest ? e.target.closest('a[href*="#fragility"]') : null;
            if (a) curvesAt(a.hash);
        }, true);
        curvesAt = (hash) => { const land = landOf(hash); if (land) { pick('land', land); unfold(); } };
        if (landOf(location.hash)) { now.land = landOf(location.hash); now.x = SET[now.land].mce; unfold(); }
        el.hidden = false;
        if ('ResizeObserver' in window) new ResizeObserver(draw).observe(plot);
        else ['resize', 'site:page'].forEach((t) => window.addEventListener(t, draw));
        show();
    }, true);

    // ===== Mobile Navigation Toggle =====
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.getElementById('navLinks');
    const toggleIcon = navToggle.querySelector('i');

    function setMenu(open) {
        navLinks.classList.toggle('open', open);
        root.classList.toggle('nav-open', open);
        navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggleIcon.classList.toggle('fa-bars', !open);
        toggleIcon.classList.toggle('fa-xmark', open);
    }
    navToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
    // Close the menu with Escape or by clicking outside the navbar
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); navToggle.focus(); }
    });
    document.addEventListener('click', (e) => {
        if (navLinks.classList.contains('open') && !e.target.closest('.navbar')) setMenu(false);
    });

    // ===== Active Navigation Highlight (highlight slides between links) =====
    const indicator = document.getElementById('navIndicator');
    const navItems = Array.from(navLinks.querySelectorAll('a[data-id]'));   // data-id: the section a tab leads to
    const sections = Array.from(document.querySelectorAll('main > section[id]'));   // sections of other pages join later (see "Pages")
    let activeId = '';
    let bandId = sections.length ? sections[0].id : '';
    let navTarget = null;   // id of the section the navbar is moving to (see "Section transitions")

    function placeIndicator() {
        if (!indicator) return;
        const a = navItems.find((x) => x.classList.contains('active'));
        const collapsed = getComputedStyle(navToggle).display !== 'none';
        if (!a || collapsed) {
            indicator.classList.remove('on');
            navLinks.classList.remove('pill-on');
            return;
        }
        indicator.style.width = a.offsetWidth + 'px';
        indicator.style.height = a.offsetHeight + 'px';
        indicator.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
        indicator.classList.add('on');
        navLinks.classList.add('pill-on');
    }

    function setActive(id) {
        const sec = id && document.getElementById(id);
        const tab = (sec && sec.getAttribute('data-tab')) || id;   // the page of a paper keeps the Research tab lit
        if (tab === activeId || !navItems.some((a) => a.dataset.id === tab)) return;   // the footer has no tab: the lit one stays
        activeId = tab;
        navItems.forEach((a) => {
            const on = a.dataset.id === tab;
            a.classList.toggle('active', on);
            if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
        });
        placeIndicator();
    }

    // ===== Scroll-linked UI: navbar shadow, progress bar, back-to-top =====
    const navbar = document.getElementById('navbar');
    const progress = document.getElementById('scrollProgress');
    const scrollTopBtn = document.getElementById('scrollTop');
    let ticking = false;

    function sectionAtReadingLine() {
        // Fallback for browsers without IntersectionObserver
        const line = window.innerHeight * 0.45;
        let id = bandId;
        sections.forEach((s) => { if (!s.hidden && s.getBoundingClientRect().top <= line) id = s.id; });
        return id;
    }

    function onScroll() {
        ticking = false;
        const y = window.scrollY || window.pageYOffset;
        const max = root.scrollHeight - window.innerHeight;
        navbar.classList.toggle('scrolled', y > 50);
        if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
        scrollTopBtn.classList.toggle('show', y > 500);
        const atBottom = max > 0 && max - y < 8;
        // while the navbar is taking the page to a section, its tab stays highlighted
        if (!navTarget) {
            const shown = sections.filter((s) => !s.hidden);   // the sections of the page on screen
            setActive(atBottom && shown.length ? shown[shown.length - 1].id : (hasIO ? bandId : sectionAtReadingLine()));
        }
    }

    window.addEventListener('scroll', () => {
        if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
    }, { passive: true });
    window.addEventListener('resize', () => { placeIndicator(); onScroll(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeIndicator);

    // A thin band across the middle of the viewport decides the active section
    const spy = hasIO ? new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) bandId = en.target.id; });
        onScroll();
    }, { rootMargin: '-45% 0px -50% 0px' }) : null;
    onScroll();

    // ===== Footer year =====
    const footerYear = document.getElementById('footerYear');
    if (footerYear) footerYear.textContent = String(new Date().getFullYear());

    // ===== Achievements: Selected Honours, year summaries, category filter =====
    // Each achievement is one <li> in its year (<details class="ach-year">). The newest entries
    // marked data-featured are copied into Selected Honours; each year gets coloured category
    // dots and a one-line preview; the category buttons are built from data-cat.
    part('#achArchive', (archive) => {
        const CATS = {
            award: 'Awards & Scholarships',
            competition: 'Competitions',
            presentation: 'Presentations',
            training: 'Training & Workshops'
        };
        const catName = (c) => CATS[c] || (c ? c.charAt(0).toUpperCase() + c.slice(1) : 'Other');
        const years = Array.from(archive.querySelectorAll('details.ach-year'));
        const entries = Array.from(archive.querySelectorAll('.ach-list > li'));
        const yearOf = (li) => {
            const y = li.closest('details.ach-year');
            const t = y && y.querySelector('.yr');
            return t ? t.textContent.trim() : '';
        };
        const titleOf = (li) => {
            const h = li.querySelector('h3,h4');
            if (!h) return '';
            const c = h.cloneNode(true);
            c.querySelectorAll('.ach-month').forEach((m) => m.remove());
            return c.textContent.replace(/\s+/g, ' ').trim();
        };
        const make = (tag, cls, text) => {
            const el = document.createElement(tag);
            if (cls) el.className = cls;
            if (text) el.textContent = text;
            return el;
        };

        // Selected Honours: the newest data-featured entries (document order = newest year first)
        const honours = document.getElementById('honours');
        const honoursGrid = document.getElementById('honoursGrid');
        if (honours && honoursGrid) {
            const max = parseInt(honoursGrid.dataset.max, 10) || 6;
            const picks = entries.filter((li) => li.hasAttribute('data-featured')).slice(0, max);
            picks.forEach((li) => {
                const card = make('article', 'honour-card');
                const top = make('div', 'honour-top');
                const icon = make('span', 'honour-icon');
                const i = li.querySelector(':scope > i');
                if (i) icon.appendChild(i.cloneNode(true));
                top.append(icon, make('span', 'honour-year', yearOf(li)));
                card.append(top, make('h3', '', titleOf(li)));
                const detail = li.querySelector('p') || li.querySelector('.ach-points li');
                if (detail) card.appendChild(make('p', '', detail.textContent.replace(/\s+/g, ' ').trim()));
                honoursGrid.appendChild(card);
            });
            honours.hidden = picks.length === 0;
        }

        // Summary line of each year: category dots, preview of the titles, chevron
        years.forEach((y) => {
            const s = y.querySelector('summary');
            if (!s) return;
            const dots = make('span', 'yr-dots');
            const preview = make('span', 'yr-preview');
            const chev = make('i', 'fas fa-chevron-down yr-chev');
            dots.setAttribute('aria-hidden', 'true');
            preview.setAttribute('aria-hidden', 'true');
            chev.setAttribute('aria-hidden', 'true');
            s.append(dots, preview, chev);
        });
        const refreshYear = (y) => {
            const shown = Array.from(y.querySelectorAll('.ach-list > li')).filter((li) => !li.hidden);
            y.hidden = shown.length === 0;
            const dots = y.querySelector('.yr-dots');
            if (dots) {
                dots.textContent = '';
                Array.from(new Set(shown.map((li) => li.dataset.cat || ''))).forEach((c) => {
                    const d = make('span');
                    d.dataset.cat = c;
                    dots.appendChild(d);
                });
            }
            const preview = y.querySelector('.yr-preview');
            if (preview) preview.textContent = shown.map(titleOf).join(' · ');
        };
        years.forEach(refreshYear);

        // Expand all / Collapse all
        const toggle = document.getElementById('archiveToggle');
        const syncToggle = () => {
            if (!toggle) return;
            const vis = years.filter((y) => !y.hidden);
            const allOpen = vis.length > 0 && vis.every((y) => y.open);
            toggle.querySelector('span').textContent = allOpen ? 'Collapse all' : 'Expand all';
            toggle.querySelector('i').className = 'fas ' + (allOpen ? 'fa-angles-up' : 'fa-angles-down');
            toggle.setAttribute('aria-expanded', String(allOpen));
        };
        if (toggle && years.length > 1) {
            toggle.hidden = false;
            toggle.addEventListener('click', () => {
                const vis = years.filter((y) => !y.hidden);
                const open = !vis.every((y) => y.open);
                vis.forEach((y) => { y.open = open; });
                syncToggle();
            });
            years.forEach((y) => y.addEventListener('toggle', syncToggle));
        }

        // Category buttons: "All" plus one per category in use; a category opens every year that has it
        const filters = document.getElementById('archiveFilters');
        const counts = {};
        entries.forEach((li) => { const c = li.dataset.cat || ''; counts[c] = (counts[c] || 0) + 1; });
        const cats = Object.keys(CATS).filter((c) => counts[c])
            .concat(Object.keys(counts).filter((c) => !(c in CATS)));
        if (filters && cats.length > 1) {
            const apply = (key) => {
                filters.querySelectorAll('.chip').forEach((b) => {
                    b.setAttribute('aria-pressed', String(b.dataset.key === key));
                });
                entries.forEach((li) => { li.hidden = key !== '*' && (li.dataset.cat || '') !== key; });
                years.forEach((y) => { refreshYear(y); y.open = key !== '*' && !y.hidden; });
                syncToggle();
            };
            const chip = (key, label) => {
                const b = make('button', 'chip');
                b.type = 'button';
                b.dataset.key = key;
                b.setAttribute('aria-pressed', String(key === '*'));
                if (key !== '*') {
                    b.dataset.cat = key;
                    const dot = make('span', 'dot');
                    dot.setAttribute('aria-hidden', 'true');
                    b.appendChild(dot);
                }
                b.appendChild(document.createTextNode(label));
                b.addEventListener('click', () => apply(key));
                return b;
            };
            filters.appendChild(chip('*', 'All'));
            cats.forEach((c) => filters.appendChild(chip(c, catName(c))));
            filters.hidden = false;
        }
        syncToggle();

        // Printing shows every year, then restores what was open
        window.addEventListener('beforeprint', () => {
            years.forEach((y) => { y.dataset.wasOpen = y.open ? '1' : ''; y.open = true; });
        });
        window.addEventListener('afterprint', () => {
            years.forEach((y) => { y.open = y.dataset.wasOpen === '1'; });
        });
    }, true);

    // ===== Fold-outs (Research): one-line preview of the memberships; all open while printing =====
    part('details.fold', (f) => {
        const preview = f.querySelector('.fold-preview');
        if (preview) {
            // short names: the abbreviation in brackets when there is one (ISRM), otherwise the name
            preview.textContent = Array.from(f.querySelectorAll('.mem-item:not(.mem-past) span')).map((el) => {
                const t = el.textContent.replace(/\s+/g, ' ').trim();
                const abbr = t.match(/\(([A-Z]{2,})\)$/);
                return abbr ? abbr[1] : t.replace(/\s*\([^)]*\)$/, '');
            }).join(' · ');
        }
        window.addEventListener('beforeprint', () => { f.dataset.wasOpen = f.open ? '1' : ''; f.open = true; });
        window.addEventListener('afterprint', () => { f.open = f.dataset.wasOpen === '1'; });
    }, true);

    // ===== Reveal Animations (IntersectionObserver) =====
    // Content is visible by default. Blocks below the fold are held back and
    // revealed as they scroll into view; the cards inside them follow one
    // after another. With "reduce motion" set, blocks fade in without moving.
    const revealEls = [];
    const revealBlocks = '.fade-in, .reveal, .reveal-left, .reveal-right, .stagger';
    const cascadeGroups = '.interests-grid, .edu-grid, .membership-grid, .leadership-grid, .honours-grid, .ach-archive, ' +
        '.pub-list, .exp-timeline, .projects-grid, .activity-grid';
    // Used by the section transitions: while holdReveals is true, blocks that pass through the
    // screen keep their entrance for later; releaseReveals() then shows the blocks now in view, and
    // rewindReveals(section) returns a section's blocks to their starting state to play them again.
    let holdReveals = false;
    let releaseReveals = () => { holdReveals = false; };
    let rewindReveals = () => {};
    let addReveals = (sec) => { sec.querySelectorAll(revealBlocks).forEach((el) => el.classList.add('visible')); };

    if (hasIO) {
        const mark = (el, i) => { el.classList.add('cascade-item'); el.style.setProperty('--i', Math.min(i, 10)); };
        const fold = window.innerHeight * 0.92;
        const settleTimers = new WeakMap();
        const io = new IntersectionObserver((entries, obs) => {
            if (holdReveals) return;
            entries.forEach((en) => {
                if (!en.isIntersecting) return;
                const el = en.target;
                el.classList.add('visible');
                obs.unobserve(el);
                // Once settled, hand the cards back to their own hover transitions
                settleTimers.set(el, setTimeout(() => el.classList.remove('pending'), 2200));
            });
        }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });

        addReveals = (sec, first) => {   // first: the page the visit starts on, already on the screen
            sec.querySelectorAll(cascadeGroups).forEach((group) => { Array.from(group.children).forEach(mark); });
            sec.querySelectorAll(revealBlocks).forEach((el) => {
                revealEls.push(el);
                if (first && el.getBoundingClientRect().top < fold) {
                    el.classList.add('visible');
                } else {
                    el.classList.add('pending');
                    io.observe(el);
                }
            });
        };
        root.classList.add('reveals-on');

        // Observing a block again makes the observer report at once whether it is in view
        releaseReveals = () => {
            holdReveals = false;
            revealEls.forEach((el) => {
                if (el.classList.contains('pending') && !el.classList.contains('visible')) { io.unobserve(el); io.observe(el); }
            });
        };
        rewindReveals = (section) => {
            root.classList.add('reveal-reset');
            revealEls.forEach((el) => {
                if (!section.contains(el)) return;
                clearTimeout(settleTimers.get(el));
                el.classList.remove('visible');
                el.classList.add('pending');
            });
            void root.offsetHeight;   // apply the starting state now, with transitions off
            root.classList.remove('reveal-reset');
        };
    }

    // ===== Section transitions (navbar tabs, hero buttons, back-to-top) =====
    // (Within a page. A link to a section on another page changes the page instead: see "Pages".)
    // The browser's own smooth scroll races through every section in between and uses up their
    // entrance animations out of sight. Instead:
    // - a long move fades the page out (0.17 s), jumps to just before the destination, then glides
    //   the last stretch (0.65 s) while the page fades back in and the destination's entrance plays,
    //   also when it was seen before;
    // - a short move is an eased scroll, and the destination animates as it settles;
    // - sections passed over keep their entrance for when they are scrolled to;
    // - the clicked tab is highlighted at once instead of each tab in between;
    // - the reader's own wheel, touch, key or click stops the move where it is;
    // - with "reduce motion" set, the page goes straight to the section.
    let move = null;   // { target, frame } while a move is running
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const navOffset = () => parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    const yOf = (el) => {   // offsetTop ignores the entrance animation's temporary shift
        const max = Math.max(0, root.scrollHeight - window.innerHeight);
        let top = 0;
        for (let n = el; n; n = n.offsetParent) top += n.offsetTop;
        return Math.max(0, Math.min(max, Math.round(top - navOffset())));
    };
    let sectionY = (el) => yOf(el);   // About has its own resting place on wide screens (see "Home → About")
    const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; };
    const replayHero = () => {   // restart the page-load entrance of the photo and name
        const heroParts = Array.from(document.querySelectorAll('.hero-avatar, .hero h1, .hero .tagline, .hero .sub-tagline, .hero-badge, .hero-buttons, .hero-social a'));
        heroParts.forEach((el) => { el.style.animation = 'none'; });
        void root.offsetHeight;
        heroParts.forEach((el) => { el.style.animation = ''; });
    };

    const stopMove = (arrived) => {
        if (!move) return;
        const m = move;
        move = null;
        cancelAnimationFrame(m.frame);
        root.classList.remove('nav-fade');
        root.style.scrollBehavior = '';
        releaseReveals();
        navTarget = null;
        onScroll();
        if (arrived) {   // keyboard focus moves to the section, without a second jump
            if (!m.target.hasAttribute('tabindex')) m.target.setAttribute('tabindex', '-1');
            m.target.focus({ preventScroll: true });
        }
    };
    const glide = (from, to, ms, ease, onStep) => {
        const t0 = performance.now();
        const frame = (now) => {
            if (!move) return;
            const p = Math.min(1, (now - t0) / ms);
            window.scrollTo(0, Math.round(from + (to - from) * ease(p)));
            if (onStep) onStep(p);
            if (p < 1) move.frame = requestAnimationFrame(frame);
            else stopMove(true);
        };
        move.frame = requestAnimationFrame(frame);
    };
    const goToSection = (target) => {
        stopMove(false);
        setMenu(false);
        navTarget = target.id;
        setActive(target.id);
        move = { target, frame: 0 };
        root.style.scrollBehavior = 'auto';   // the steps below are placed exactly, not smoothed again
        const from = window.scrollY, to = sectionY(target), dist = Math.abs(to - from), vh = window.innerHeight;
        if (reduceMotion || dist < 4) {
            window.scrollTo(0, to);
            stopMove(true);
            return;
        }
        holdReveals = true;
        if (dist > vh * 1.6) {
            // fade out, and jump only once the page is actually faded (checked each frame, at most 0.32 s)
            const probe = Array.from(document.querySelectorAll('main > section, body > footer')).find(onScreen);
            const t0 = performance.now();
            root.classList.add('nav-fade');
            const whenFaded = () => {
                if (!move) return;
                if (probe && +getComputedStyle(probe).opacity > 0.03 && performance.now() - t0 < 320) {
                    move.frame = requestAnimationFrame(whenFaded);
                    return;
                }
                const lead = Math.min(dist, Math.round(vh * 0.22)) * (to > from ? -1 : 1);
                window.scrollTo(0, to + lead);
                rewindReveals(target);
                if (target.id === 'home') replayHero();
                root.classList.remove('nav-fade');
                releaseReveals();
                glide(to + lead, to, 650, easeOut);
            };
            move.frame = requestAnimationFrame(whenFaded);
        } else {
            if (!onScreen(target)) rewindReveals(target);
            let released = false;
            glide(from, to, Math.min(800, 380 + dist * 0.25), easeInOut, (p) => {
                if (!released && p > 0.55) { released = true; releaseReveals(); }
            });
        }
    };

    scrollTopBtn.addEventListener('click', () => goToSection(sections.find((s) => !s.hidden) || document.body));
    // the reader's own scrolling or clicking takes over at once
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((type) => {
        window.addEventListener(type, () => { if (move) stopMove(false); }, { passive: true });
    });

    // ===== Pages =====
    // Every tab leads to a page with its own address (/research/, /software/, ...) and its own file; Home and About
    // share the first page. Following a tab, button or link to another page does not reload the site: that page's
    // file is fetched (most often it already has been, in the background), its sections join this document, the page
    // on screen slides out and the next one slides in, starting at its top. The address, the title and the browser's
    // Back button follow. A link to a place on the same page scrolls there. If a page cannot be fetched, the browser
    // opens it in the ordinary way. "Previous / Next" links close each page. Other addresses of the site (a paper,
    // the CV) are ordinary links, and without this script all of them are.
    const mainEl = document.getElementById('main');
    const canonical = document.querySelector('link[rel="canonical"]');
    const tidy = (path) => path.replace(/index\.html$/, '').replace(/([^/])$/, '$1/');
    const pages = [];   // { id, path, first, last, title }: first and last are the page's tabs in the navbar
    navItems.forEach((a) => {
        const path = tidy(new URL(a.href).pathname);
        const p = pages.find((x) => x.path === path);
        if (p) p.last = a; else pages.push({ id: a.dataset.id, path, first: a, last: a, title: '' });
    });
    const pageIds = pages.map((p) => p.id);
    const infoOf = (pid) => pages[pageIds.indexOf(pid)];
    const pageAt = (path) => { const p = pages.find((x) => x.path === tidy(path)); return p ? p.id : ''; };
    const pageOf = (sec) => (sec ? sec.getAttribute('data-page') || sec.id : '');
    const sectionsOf = (pid) => sections.filter((s) => pageOf(s) === pid);
    const sectionOf = (el) => (el && el.closest ? el.closest('main > section[id]') : null);
    const idOf = (hash) => { try { return decodeURIComponent(hash.slice(1)); } catch (err) { return ''; } };
    let page = '';           // the page on screen; stays empty on the page of a paper
    let switching = null;    // { pid, target, phase, timer } while the page is changing
    let asked = 0;           // counts the pages asked for: only the latest one is shown
    let saveTimer = 0;
    const inStep = () => pageAt(location.pathname) === page;   // the address and the page on screen agree (not while the next page is being fetched)
    const saveY = () => { clearTimeout(saveTimer); history.replaceState({ y: Math.round(window.scrollY) }, ''); };
    window.addEventListener('scroll', () => {
        if (!page) return;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => { if (!switching && !move && inStep()) saveY(); }, 200);
    }, { passive: true });
    const focusOn = (el) => {
        if (!el || !el.focus) return;
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
        el.focus({ preventScroll: true });
    };

    const pager = document.createElement('nav');
    pager.className = 'pager';
    pager.setAttribute('aria-label', 'Previous and next page');
    const pagerLink = (tab, next) => {
        const a = document.createElement('a');
        a.className = next ? 'pager-next' : 'pager-prev';
        a.href = tab.getAttribute('href');
        const small = document.createElement('small');
        small.textContent = next ? 'Next' : 'Previous';
        const label = document.createElement('span');
        const icon = document.createElement('i');
        icon.className = 'fas ' + (next ? 'fa-chevron-right' : 'fa-chevron-left');
        icon.setAttribute('aria-hidden', 'true');
        const name = tab.textContent.trim();
        if (next) label.append(name, icon); else label.append(icon, name);
        a.append(small, label);
        return a;
    };

    function addSections(secs, first) {   // sections that are now in this document: their parts start, their blocks wait for their entrance
        startParts(earlyParts, secs);
        secs.forEach((sec) => { addReveals(sec, first); if (spy) spy.observe(sec); });
        if (!first) { startParts(laterParts, secs); checkIcons(); }
    }

    const files = {};   // page id -> its file, read and ready (or on its way)
    const fetchPage = (pid) => files[pid] || (files[pid] = fetch(infoOf(pid).path).then((r) => {
        if (!r.ok) throw new Error('page ' + pid + ': ' + r.status);
        return r.text();
    }).then((text) => {
        const doc = new DOMParser().parseFromString(text.replace(/<style>[\s\S]*?<\/style>/, ''), 'text/html');   // the styles are here already
        const secs = Array.from(doc.querySelectorAll('main > section[id]'));
        if (!secs.length || pageOf(secs[0]) !== pid) throw new Error('page ' + pid + ': not in its file');
        secs.forEach((s) => { s.hidden = true; });
        return { title: doc.title, secs };
    }).catch((err) => { delete files[pid]; throw err; }));
    const loadPage = (pid) => {   // resolves once the page's sections are in this document
        if (sectionsOf(pid).length) return Promise.resolve();
        return fetchPage(pid).then((file) => {
            if (sectionsOf(pid).length) return;
            infoOf(pid).title = file.title;
            const later = pageIds.slice(pageIds.indexOf(pid) + 1);
            const at = sections.findIndex((s) => later.indexOf(pageOf(s)) >= 0);   // the sections keep the order of the tabs
            const before = at < 0 ? pager : sections[at];
            const added = file.secs.map((s) => document.importNode(s, true));
            added.forEach((s) => mainEl.insertBefore(s, before));
            sections.splice(at < 0 ? sections.length : at, 0, ...added);
            addSections(added, false);
        });
    };

    function setPage(pid, target) {   // show the sections of page pid, hide the others
        const secs = sectionsOf(pid), info = infoOf(pid), i = pageIds.indexOf(pid);
        sections.forEach((s) => {
            s.hidden = pageOf(s) !== pid;
            s.classList.toggle('page-first', s === secs[0] && i > 0);
        });
        page = pid;
        const sec = sectionOf(target) || secs[0];
        if (sec) bandId = sec.id;
        if (info.title) document.title = info.title;
        if (canonical) canonical.href = new URL(info.path, canonical.href).href;   // the address phones share
        pager.textContent = '';
        if (i > 0) pager.append(pagerLink(pages[i - 1].last, false));   // going back to the first page lands on About
        if (i < pages.length - 1) pager.append(pagerLink(pages[i + 1].first, true));
    }

    function arrive(target, y) {   // after a change of page: place the reader, refresh what follows the scroll
        const secs = sectionsOf(page);
        const sec = sectionOf(target) || secs[0];
        window.dispatchEvent(new Event('site:page'));   // parts that measure themselves (hero drawing, About column)
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, y > 0 ? y : target && target !== secs[0] ? sectionY(target) : 0);
        root.style.scrollBehavior = '';
        if (sec) setActive(sec.id);
        window.dispatchEvent(new Event('scroll'));
    }

    function openPage(pid, id, push, y) {   // go to page pid, at the place with this id (its top when there is none)
        const address = infoOf(pid).path + (id ? '#' + encodeURIComponent(id) : '');
        if (!window.fetch) { if (push) location.href = address; else location.reload(); return; }
        stopMove(false);
        setMenu(false);
        clearTimeout(saveTimer);
        if (push) {
            if (!switching && inStep()) saveY();
            history[pageAt(location.pathname) === pid ? 'replaceState' : 'pushState'](null, '', address);
        }
        const me = ++asked;
        const slow = setTimeout(() => root.classList.add('pg-wait'), 200);
        const come = (then) => () => { clearTimeout(slow); if (me === asked) { root.classList.remove('pg-wait'); then(); } };
        loadPage(pid).then(come(() => changePage(pid, (id && document.getElementById(id)) || null, y)), come(() => location.reload()));
    }

    function changePage(pid, target, y) {
        if (switching && switching.phase === 'out') {   // still leaving: only the destination changes
            switching.pid = pid;
            switching.target = target;
            switching.y = y;
            return;
        }
        if (switching) { clearTimeout(switching.timer); root.classList.remove('pg-arrive', 'pg-back'); switching = null; }
        const back = pageIds.indexOf(pid) < pageIds.indexOf(page);
        const swap = (s) => {
            setPage(s.pid, s.target);
            sectionsOf(s.pid).forEach((sec) => rewindReveals(sec));
            holdReveals = true;
            if (s.pid === pageIds[0] && (!s.target || s.target.id === 'home') && !(s.y > 0)) replayHero();
            arrive(s.target, s.y);
        };
        if (reduceMotion) {
            swap({ pid, target, y });
            releaseReveals();
            focusOn(target || sectionsOf(pid)[0]);
            return;
        }
        switching = { pid, target, y, phase: 'out', timer: 0 };
        root.classList.toggle('pg-back', back);
        root.classList.add('pg-out');
        switching.timer = setTimeout(() => {
            const s = switching;
            s.phase = 'in';
            swap(s);
            root.classList.remove('pg-out');
            root.classList.add('pg-in');      // the new page waits, unseen, on the side it comes from
            void root.offsetHeight;
            root.classList.remove('pg-in');
            root.classList.add('pg-arrive');  // ... and slides in
            releaseReveals();
            focusOn(s.target || sectionsOf(s.pid)[0]);
            s.timer = setTimeout(() => { root.classList.remove('pg-arrive', 'pg-back'); switching = null; }, 620);
        }, 230);
    }

    document.addEventListener('click', (e) => {
        const a = e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;
        let url;
        try { url = new URL(a.href); } catch (err) { return; }
        if (url.origin !== location.origin) return;
        const id = idOf(url.hash), pid = pageAt(url.pathname);
        if (page ? pid === page && inStep() : tidy(url.pathname) === tidy(location.pathname) && id) {   // a place on this page
            const target = id ? document.getElementById(id) : sectionsOf(page)[0];
            if (!target) return;
            e.preventDefault();
            if (page) history.replaceState(null, '', location.pathname + location.search + (target === sectionsOf(page)[0] ? '' : '#' + id));
            goToSection(target);
        } else if (page && pid) {   // another page
            e.preventDefault();
            openPage(pid, id, true);
        }
    });
    // a page is fetched as soon as the finger or the pointer is on its link, if it is not here yet
    ['pointerover', 'touchstart', 'focusin'].forEach((type) => {
        document.addEventListener(type, (e) => {
            const a = page && e.target.closest ? e.target.closest('a[href]') : null;
            const pid = a && !a.target && a.origin === location.origin ? pageAt(a.pathname) : '';
            if (pid && pid !== page && window.fetch) fetchPage(pid).catch(() => {});
        }, { passive: true });
    });
    window.addEventListener('popstate', (e) => {   // Back / Forward, or an address typed with #...
        const pid = pageAt(location.pathname), id = idOf(location.hash);
        if (!page || !pid) return;
        if (pid === pageIds[0] && pageIds.indexOf(id) > 0) {   // an address from before December 2026, such as /#research
            history.replaceState(null, '', infoOf(id).path);
            openPage(id, '', false);
            return;
        }
        if (pid !== page) { openPage(pid, id, false, e.state && e.state.y); return; }
        asked++;   // a page still being fetched is no longer wanted
        root.classList.remove('pg-wait');
        goToSection((id && document.getElementById(id)) || sectionsOf(page)[0]);
    });

    // ===== Home → About: the photo and name move to the left of About as the page scrolls =====
    // Wide screens (900 px and up): About gets a left column (photo, name, role and institute, copied
    // here from the hero) that stays below the navbar while About scrolls on the right. Scrolling from
    // Home to About carries the hero photo and name into that column, in step with the scroll, while the
    // rest of the hero fades and About comes in from the right; scrolling back up returns them. Phones:
    // the photo and name move into the navbar instead. With "reduce motion" set nothing moves: the column
    // fades in as Home scrolls away. Only copies travel (in .mo-layer); the originals stay where they are.
    part('#home', (hero) => {
        const about = document.getElementById('about');
        const avatar = hero && hero.querySelector('.hero-avatar');
        const heroName = hero && hero.querySelector('h1');
        const parts = heroName ? Array.from(heroName.querySelectorAll('.nm')) : [];
        const side = about && about.querySelector('.about-side');
        const aboutMain = about && about.querySelector('.about-main');
        const logo = document.querySelector('.nav-logo');
        const logoText = logo && logo.querySelector('.logo-text');
        if (!avatar || !avatar.querySelector('picture') || parts.length !== 2 || !side || !aboutMain || !logo) return;

        const make = (tag, cls, kids) => {
            const n = document.createElement(tag);
            if (cls) n.className = cls;
            (kids || []).forEach((k) => n.append(k));
            return n;
        };
        const photo = (cls, sizes) => {   // a copy of the hero photo (the same image files)
            const pic = avatar.querySelector('picture').cloneNode(true);
            pic.querySelectorAll('img').forEach((i) => { i.alt = ''; i.removeAttribute('fetchpriority'); });
            if (sizes) pic.querySelectorAll('source').forEach((s) => s.setAttribute('sizes', sizes));
            return make('div', cls, [pic]);
        };
        const name = (tag, cls) => make(tag, cls, parts.map((p) => make('span', 'nm', [p.textContent])));
        const textOf = (sel) => { const n = hero.querySelector(sel); return n ? n.textContent.trim() : ''; };

        side.append(photo('side-photo'), name('p', 'side-name'),
            make('p', 'side-role', [textOf('.tagline')]), make('p', 'side-aff', [textOf('.sub-tagline')]));
        root.classList.add('side-on');
        const wideMQ = window.matchMedia('(min-width: 900px)');
        const box = (n) => {   // layout box in page coordinates (the entrance animations' shifts ignored)
            let x = 0, y = 0;
            for (let m = n; m; m = m.offsetParent) { x += m.offsetLeft; y += m.offsetTop; }
            return { x, y, w: n.offsetWidth, h: n.offsetHeight };
        };
        const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
        const smooth = (t) => t * t * (3 - 2 * t);

        if (reduceMotion) {
            // Nothing travels. The column fades in instead, from when the hero photo has gone under the
            // navbar to when the column sticks, and fades out on the way back, so that the photo and name
            // are never on the screen twice.
            let from = 0, to = 0, queued = 0;
            const fade = () => {
                queued = 0;
                const o = to > from ? smooth(clamp01((window.scrollY - from) / (to - from))) : 1;
                side.style.opacity = o < 1 ? o.toFixed(3) : '';
            };
            const measureFade = () => {
                from = to = 0;
                if (page === pageIds[0] && wideMQ.matches && hero.offsetHeight) {
                    const top = parseFloat(getComputedStyle(side).top) || 0;
                    side.style.position = 'static';   // where the column starts, before it sticks
                    to = box(side).y - top;
                    side.style.position = '';
                    const a = box(avatar);
                    from = Math.min(a.y + a.h - navbar.offsetHeight, to - 120);
                }
                fade();
            };
            window.addEventListener('scroll', () => { if (!queued) queued = requestAnimationFrame(fade); }, { passive: true });
            let fadeTimer = 0;
            window.addEventListener('resize', () => { clearTimeout(fadeTimer); fadeTimer = setTimeout(measureFade, 120); });
            window.addEventListener('site:page', measureFade);
            if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureFade);
            measureFade();
            return;
        }

        const dock = make('span', 'nav-dock', [photo('dock-photo'), name('span', 'dock-name')]);   // same image file as the travelling copy
        dock.setAttribute('aria-hidden', 'true');
        logo.append(dock);
        const layer = make('div', 'mo-layer', [photo('mo-photo'),
            make('span', 'mo-name', [parts[0].textContent]), make('span', 'mo-name', [parts[1].textContent])]);
        layer.setAttribute('aria-hidden', 'true');
        document.body.append(layer);
        const actorPhoto = layer.children[0];
        const actorNames = [layer.children[1], layer.children[2]];
        root.classList.add('mo-on', 'dock-on');

        const sidePhoto = side.querySelector('.side-photo');
        const sideNames = Array.from(side.querySelectorAll('.side-name .nm'));
        const sideExtras = Array.from(side.querySelectorAll('.side-role, .side-aff'));
        const dockPhoto = dock.querySelector('.dock-photo');
        const dockNames = Array.from(dock.querySelectorAll('.nm'));
        const heroText = hero.querySelector('.hero-text');
        const band = hero.querySelector('.hero-band');
        const INK = [13, 22, 32];   // --primary: the name's colour in the About column
        let M = null;      // where the photo and name start and end, or null while the first page is not shown
        let state = '';
        let frame = 0;

        const clear = () => {
            if (heroText) { heroText.style.opacity = ''; heroText.style.transform = ''; heroText.style.visibility = ''; }
            sideExtras.forEach((n) => { n.style.opacity = ''; });
            aboutMain.style.opacity = '';
            aboutMain.style.transform = '';
            if (logoText) logoText.style.opacity = '';
            handOver(0);
        };
        const handOver = (h) => {   // phones: the navbar copy fades in over the travelling one (same place)
            dock.style.visibility = h > 0 ? 'visible' : '';
            dock.style.opacity = h > 0 ? h.toFixed(3) : '';
            layer.style.opacity = h > 0 ? (1 - h).toFixed(3) : '';
        };
        const setState = (s) => {   // start: hero; mid: the copies travel; end: the column (or navbar)
            if (s === state) return;
            state = s;
            root.classList.toggle('mo-mid', s === 'mid');
            root.classList.toggle('mo-end', s === 'end');
        };
        const measure = () => {
            clear();
            M = null;
            if (page !== pageIds[0] || !hero.offsetHeight) { setState('start'); return; }
            const wide = wideMQ.matches;
            const S = { photo: box(avatar), names: parts.map(box) };
            let E, y1, edge = 0;
            if (wide) {
                const top = parseFloat(getComputedStyle(side).top) || 0;
                side.style.position = 'static';   // where the column starts, before it sticks
                const sb = box(side);
                const stuck = (n) => { const b = box(n); return { x: b.x, y: top + b.y - sb.y, w: b.w, h: b.h }; };
                E = { photo: stuck(sidePhoto), names: sideNames.map(stuck) };
                side.style.position = '';
                y1 = sb.y - top;                  // the scroll at which the column sticks: the move ends there
                if (band) {                       // the hill's ground line, where the dark hero gives way to light
                    const r = band.getBoundingClientRect();
                    const k = Math.max(r.width / 1440, r.height / 190);
                    edge = r.top + window.scrollY + r.height - (190 - 152) * k;
                }
            } else {
                const rect = (n) => { const r = n.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
                E = { photo: rect(dockPhoto), names: dockNames.map(rect) };   // the navbar never moves: exact places
                const last = S.names[S.names.length - 1];
                y1 = Math.max(160, last.y + last.h - navbar.offsetHeight);   // as the name would pass under the navbar
            }
            if (!(y1 > 0) || !S.photo.w || !E.photo.w) { setState('start'); return; }
            const cs = getComputedStyle(heroName);
            actorNames.forEach((n) => {
                n.style.fontSize = cs.fontSize;
                n.style.lineHeight = cs.lineHeight;
                n.style.letterSpacing = cs.letterSpacing;
            });
            actorPhoto.style.width = S.photo.w + 'px';
            actorPhoto.style.height = S.photo.h + 'px';
            // the name goes from one line (beside the photo) to two lines: its second part then wraps
            const [sA, sB] = S.names, [eA, eB] = E.names;
            const wrap = Math.abs(sB.y - sA.y) < sA.h / 2 && eB.y - eA.y > eA.h / 2;
            M = { wide, S, E, y1, edge, wrap };
        };
        const put = (n, x, y, k) => {
            n.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scale(' + k.toFixed(4) + ')';
        };
        const update = () => {
            frame = 0;
            if (!M) return;
            const y = window.scrollY;
            const p = clamp01(y / M.y1);
            setState(p <= 0 ? 'start' : p >= 1 ? 'end' : 'mid');
            if (state === 'mid') {
                // phones: the start places scroll with the page, so the hero text below keeps its distance,
                // and the photo leads the name into the navbar
                const lift = M.wide ? 0 : y;
                const ps = M.S.photo, pe = M.E.photo, tp = smooth(M.wide ? p : clamp01(p / 0.8));
                put(actorPhoto, ps.x + (pe.x - ps.x) * tp, ps.y - lift + (pe.y - ps.y + lift) * tp, (ps.w + (pe.w - ps.w) * tp) / ps.w);
                // The name. Wide screens: it is in place 60% of the way, before About's heading comes up beside
                // it; its first line goes down past the photo, then left, and the second wraps under the first.
                const [sA, sB] = M.S.names, [eA, eB] = M.E.names;
                const t = M.wide ? smooth(clamp01((p - 0.05) / 0.55)) : smooth(p);
                const k = (sA.w + (eA.w - sA.w) * t) / sA.w;   // both lines shrink alike
                const ty = M.wide ? smooth(clamp01(t / 0.6)) : t, tx = M.wide ? smooth(clamp01((t - 0.4) / 0.6)) : t;
                const xA = sA.x + (eA.x - sA.x) * tx, yA = sA.y - lift + (eA.y - sA.y + lift) * ty;
                let xB, yB;
                if (M.wrap) {   // B drops one line while still after A, then slides under it
                    const drop = smooth(clamp01(t / 0.45)), slide = smooth(clamp01((t - 0.45) / 0.55));
                    xB = xA + (sB.x - sA.x) * k * (1 - slide) + (eB.x - eA.x) * slide;
                    yB = yA + (sB.y - sA.y) * (1 - drop) + (sA.h + (eB.y - eA.y - sA.h) * t) * drop;
                } else {        // already two lines: B keeps its place under A
                    xB = xA + (sB.x - sA.x) + (eB.x - eA.x - (sB.x - sA.x)) * t;
                    yB = yA + (sB.y - sA.y) + (eB.y - eA.y - (sB.y - sA.y)) * t;
                }
                put(actorNames[0], xA, yA, k);
                put(actorNames[1], xB, yB, k);
                if (M.wide) {   // white over the dark hero, dark blue over About's light background
                    [[yA, actorNames[0]], [yB, actorNames[1]]].forEach(([top, n]) => {
                        const c = clamp01((top + sA.h * k / 2 - (M.edge - y)) / 40 + 0.5);
                        n.style.color = 'rgb(' + INK.map((v) => Math.round(255 + (v - 255) * c)).join(',') + ')';
                    });
                } else {
                    actorNames.forEach((n) => { n.style.color = ''; });
                }
            }
            // phones, last stretch: hand over to the navbar copy by fading, so the swap cannot be seen
            handOver(state === 'mid' && !M.wide ? smooth(clamp01((p - 0.88) / 0.12)) : 0);
            if (M.wide && heroText) {
                // the rest of the hero text dissolves where it stands (scrolling, it would rise into the name)
                const f = 1 - smooth(clamp01(p / 0.18));
                heroText.style.opacity = f < 1 ? f.toFixed(3) : '';
                heroText.style.transform = f < 1 && f > 0 ? 'translate3d(0,' + y.toFixed(1) + 'px,0)' : '';
                heroText.style.visibility = f <= 0 ? 'hidden' : '';
                const a = smooth(clamp01((p - 0.12) / 0.6));      // About comes in from the right
                aboutMain.style.opacity = a < 1 ? a.toFixed(3) : '';
                aboutMain.style.transform = a < 1 ? 'translate3d(' + (56 * (1 - a)).toFixed(1) + 'px,0,0)' : '';
                const x = smooth(clamp01((p - 0.75) / 0.25));     // role and institute settle in last
                sideExtras.forEach((n) => { n.style.opacity = x < 1 ? x.toFixed(3) : ''; });
            } else if (logoText) {
                const f = 1 - smooth(clamp01((p - 0.1) / 0.35));  // the navbar's "S. Chalavadi" makes way first
                logoText.style.opacity = f < 1 ? f.toFixed(3) : '';
            }
        };
        const remeasure = () => {
            const at = M && M.wide && Math.abs(window.scrollY - M.y1) < 2 ? M.y1 : -1;   // resting at About?
            measure();
            if (at >= 0 && M && M.wide && Math.abs(M.y1 - at) >= 1) {   // then stay at About
                root.style.scrollBehavior = 'auto';
                window.scrollTo(0, Math.round(M.y1));
                root.style.scrollBehavior = '';
            }
            update();
        };
        window.addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(update); }, { passive: true });
        let resizeTimer = 0;
        window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(remeasure, 120); });
        window.addEventListener('site:page', remeasure);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
        sectionY = (el) => (el === about && M && M.wide ? Math.round(M.y1) : yOf(el));
    }, true);

    // ===== DARTS Feedback Form (Formspree AJAX submission) =====
    part('#feedbackForm', (fbForm) => {
        if (fbForm.getAttribute('action').indexOf('YOUR_FORM_ID') !== -1) {
            const sendBtn = fbForm.querySelector('.btn-submit');
            if (sendBtn) sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send by Email';
        }
        fbForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const status = document.getElementById('formStatus');
            const btn = fbForm.querySelector('.btn-submit');
            const action = fbForm.getAttribute('action');

            // Not connected to Formspree yet: open the visitor's e-mail app with the feedback filled in
            if (action.indexOf('YOUR_FORM_ID') !== -1) {
                const v = (n) => ((fbForm.elements[n] && fbForm.elements[n].value) || '').trim();
                const body = ['Feedback type: ' + v('feedback_type'), v('rating') && 'Rating: ' + v('rating'),
                    v('name') && 'Name: ' + v('name'), v('email') && 'Email: ' + v('email')].filter(Boolean)
                    .concat(['', v('message').slice(0, 1500)]).join('\n');
                window.location.href = 'mailto:srujanchalavadi6@gmail.com?subject=' +
                    encodeURIComponent('DARTS v3.0 feedback: ' + v('feedback_type')) + '&body=' + encodeURIComponent(body);
                status.className = 'form-status success';
                status.innerHTML = 'Your email app should open with this feedback, ready to send. If it does not, please write to <a href="mailto:srujanchalavadi6@gmail.com" style="color:inherit;text-decoration:underline">srujanchalavadi6@gmail.com</a>.';
                return;
            }

            const original = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
            try {
                const res = await fetch(action, {
                    method: 'POST',
                    body: new FormData(fbForm),
                    headers: { 'Accept': 'application/json' }
                });
                if (res.ok) {
                    status.className = 'form-status success';
                    status.textContent = 'Thank you — your feedback on DARTS has been received.';
                    fbForm.reset();
                } else {
                    throw new Error('Submission failed');
                }
            } catch (err) {
                status.className = 'form-status error';
                status.innerHTML = 'Something went wrong. Please email <a href="mailto:srujanchalavadi6@gmail.com" style="color:inherit;text-decoration:underline">srujanchalavadi6@gmail.com</a> instead.';
            } finally {
                btn.disabled = false;
                btn.innerHTML = original;
            }
        });
    });

    // ===== Videos: YouTube, Vimeo, Google Drive or a video file in this site =====
    // A click-to-play cover is shown first, so nothing is loaded from the video site until a
    // visitor presses play (a lighter page, and no third-party cookies on page load).
    const fromRoot = (u) => (/^(assets|gallery|media|images)\//i.test(u) ? '/' + u : u);   // a file of this site
    const videoInfo = (url) => {
        const u = String(url || '').trim();
        let m;
        if ((m = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i.exec(u))) {
            return { kind: 'youtube', link: 'https://www.youtube.com/watch?v=' + m[1], poster: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg',
                player: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0&playsinline=1' };
        }
        if ((m = /vimeo\.com\/(?:video\/)?(\d+)/i.exec(u))) {
            return { kind: 'vimeo', link: 'https://vimeo.com/' + m[1], player: 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1&dnt=1' };
        }
        if ((m = /drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]{10,})/i.exec(u))) {
            return { kind: 'drive', link: 'https://drive.google.com/file/d/' + m[1] + '/view', player: 'https://drive.google.com/file/d/' + m[1] + '/preview' };
        }
        if (/^(https?:\/\/|\/?(?:assets|gallery|media)\/)[^\s"'<>]+\.(mp4|webm|m4v|mov)([?#][^\s"'<>]*)?$/i.test(u)) return { kind: 'file', link: fromRoot(u), file: fromRoot(u) };
        return null;
    };
    const videoPlayer = (info, title, autoplay) => {
        if (info.kind === 'file') {
            const v = document.createElement('video');
            v.src = info.file;
            v.controls = true;
            v.playsInline = true;
            v.preload = 'metadata';
            v.autoplay = !!autoplay;
            v.setAttribute('aria-label', title);
            return v;
        }
        const f = document.createElement('iframe');
        f.src = info.player;
        f.title = title;
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        f.referrerPolicy = 'strict-origin-when-cross-origin';
        return f;
    };
    const videoCover = (holder, info, title) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'video-facade';
        b.setAttribute('aria-label', 'Play video: ' + title);
        if (info.poster) {
            const im = new Image();
            im.alt = '';
            im.loading = 'lazy';
            im.decoding = 'async';
            im.src = info.poster;
            b.appendChild(im);
        }
        const play = document.createElement('span');
        play.className = 'video-play';
        play.innerHTML = '<i class="fas fa-play" aria-hidden="true"></i>';
        const t = document.createElement('span');
        t.className = 'video-title';
        t.textContent = title;
        b.append(play, t);
        b.addEventListener('click', () => {
            holder.textContent = '';
            const player = videoPlayer(info, title, true);
            holder.appendChild(player);
            player.focus();
        });
        holder.textContent = '';
        holder.appendChild(b);
    };

    // ===== Touch typing: result link, embedded result page or image, and the video =====
    // Everything comes from the data-* attributes on #typingFeature (see the comment there).
    // Without a data-video link, a video uploaded as gallery/typing.<ext> or Touch_Typing.<ext> is used (see below).
    let useTypingVideo = () => {};
    part('#typingFeature', (typing) => {
        const d = typing.dataset;
        const webOrSite = (u) => { u = String(u || '').trim(); return /^(https?:\/\/|\/?(?:assets|gallery|media)\/)[^\s"'<>]+$/i.test(u) ? fromRoot(u) : ''; };
        const testUrl = webOrSite(d.testUrl), testImage = webOrSite(d.testImage);
        const testEmbed = /^https:\/\/[^\s"'<>]+$/i.test(String(d.testEmbed || '').trim()) ? d.testEmbed.trim() : '';
        const wpm = (typing.querySelector('.wpm-num') || {}).textContent || '';
        const result = document.getElementById('typingResult');
        if (result && (testUrl || testImage)) {
            result.textContent = '';
            if (testImage) {
                const im = new Image();
                im.alt = 'Typing-test result';
                im.loading = 'lazy';
                im.src = testImage;
                result.appendChild(im);
            }
            if (testUrl) {
                const a = document.createElement('a');
                a.className = 'btn btn-outline';
                a.href = testUrl;
                a.target = '_blank';
                a.rel = 'noopener';
                let host = '';
                try { host = new URL(testUrl, location.href).hostname.replace(/^www\./, ''); } catch (e) { host = ''; }
                a.innerHTML = '<i class="fas fa-up-right-from-square" aria-hidden="true"></i>';
                a.appendChild(document.createTextNode(host && host !== location.hostname ? 'View result on ' + host : 'View the result'));
                if (testImage) a.style.marginTop = '14px';
                result.appendChild(a);
            }
        }
        const embed = document.getElementById('typingEmbed');
        if (embed && testEmbed) {
            const f = document.createElement('iframe');
            f.src = testEmbed;
            f.title = 'Typing-test result';
            f.loading = 'lazy';
            f.referrerPolicy = 'no-referrer';
            // the embedded page runs without its own scripts (no ads or trackers) unless data-test-embed-scripts="yes"
            f.setAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox' +
                (/^(yes|on|true)$/i.test(String(d.testEmbedScripts || '').trim()) ? ' allow-scripts allow-same-origin' : ''));
            embed.appendChild(f);
            embed.hidden = false;
        }
        const holder = document.getElementById('typingVideo');
        const raw = String(d.video || '').trim();
        if (holder && raw) {
            if (/^9\s*\/\s*16$/.test(String(d.videoRatio || '').trim())) {
                holder.classList.add('portrait');
                holder.style.setProperty('--vr', '9 / 16');
            }
            const v = videoInfo(raw);
            const title = 'Touch typing' + (wpm ? ' at ' + wpm + ' WPM' : '');
            if (v && v.kind === 'file') { holder.textContent = ''; holder.appendChild(videoPlayer(v, title, false)); }
            else if (v) videoCover(holder, v, title);
            else if (webOrSite(raw)) {   // a page this site cannot play inline: link to it
                const ph = holder.querySelector('.video-placeholder');
                if (ph) ph.innerHTML = '<span class="video-placeholder-icon"><i class="fas fa-play" aria-hidden="true"></i></span>';
                const a = document.createElement('a');
                a.className = 'btn btn-outline';
                a.href = raw;
                a.target = '_blank';
                a.rel = 'noopener';
                a.textContent = 'Watch the video';
                if (ph) ph.appendChild(a);
            }
        }
        useTypingVideo = (item) => {   // item: the gallery.json entry with role "typing" (gallery/typing.<ext> or Touch_Typing.<ext>)
            if (!holder || raw) return;   // a link in data-video takes precedence
            const fits = (item.widths || []).filter((w) => w <= 1280);
            const poster = fits.length ? '/assets/gallery/' + item.id + '-' + fits[fits.length - 1] + '.webp' : '';
            if (item.h > item.w && !String(d.videoRatio || '').trim()) {
                holder.classList.add('portrait');
                holder.style.setProperty('--vr', item.w + ' / ' + item.h);
            }
            videoCover(holder, { kind: 'file', file: fromRoot(item.url), link: fromRoot(item.url), poster: poster },
                'Touch typing' + (wpm ? ' at ' + wpm + ' WPM' : ''));
        };
    });

    // ===== Photos & Videos: items listed in assets/gallery/gallery.json =====
    // The list and the web-size copies (assets/gallery/<id>-<width>.webp) are written by
    // tools/build_gallery.py, which the GitHub Action runs when photos are uploaded to gallery/
    // or video links are added to gallery/captions.yml.
    part('#galleryGrid', (gGrid) => {
        if (!window.fetch) return;
        const G_DIR = '/assets/gallery/';
        const G_PAGE = 12;
        const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const fmtDate = (d) => {
            const m = /^(\d{4})(?:-(\d{2}))?/.exec(d || '');
            if (!m) return '';
            const mo = m[2] ? +m[2] : 0;
            return mo >= 1 && mo <= 12 ? MONTHS[mo - 1] + ' ' + m[1] : m[1];
        };
        const srcOf = (p, w) => G_DIR + p.id + '-' + w + '.webp';
        const srcsetOf = (p) => p.widths.map((w) => srcOf(p, w) + ' ' + w + 'w').join(', ');
        const largest = (p) => p.widths[p.widths.length - 1];
        const metaOf = (p) => [p.place, fmtDate(p.date)].filter(Boolean).join(' · ');
        const altOf = (p) => p.alt || p.caption || (p.type === 'video' ? 'Video' : 'Photograph') + (metaOf(p) ? ', ' + metaOf(p) : '');
        // a photo needs its web-size copies; a video needs a playable link (its cover image is optional)
        const valid = (p) => p && typeof p.id === 'string' && /^[a-z0-9-]+$/.test(p.id) && p.w > 0 && p.h > 0 &&
            Array.isArray(p.widths) && p.widths.every((w) => Number.isInteger(w) && w > 0) &&
            (p.type === 'video' ? !!videoInfo(p.url) : p.widths.length > 0);

        const startGallery = (all) => {
            const empty = document.getElementById('galleryEmpty');
            const filters = document.getElementById('galleryFilters');
            const moreWrap = document.getElementById('galleryMoreWrap');
            const moreBtn = document.getElementById('galleryMore');
            if (empty) empty.hidden = true;
            let list = all, shown = 0;

            const tile = (p, i) => {
                const ar = p.w / p.h;
                const isVideo = p.type === 'video';
                const a = document.createElement('a');
                a.className = 'g-item' + (isVideo ? ' is-video' : '') + (p.widths.length ? '' : ' no-poster');
                a.href = isVideo ? videoInfo(p.url).link : srcOf(p, largest(p));
                a.dataset.index = String(i);
                a.style.setProperty('--ar', ar.toFixed(4));
                if (isVideo) a.setAttribute('aria-label', 'Play video: ' + altOf(p));
                if (p.widths.length) {
                    const img = document.createElement('img');
                    // tile width is about ar x row height (104 px on phones, 210 px otherwise), stretched to fill the row
                    img.sizes = '(max-width: 600px) ' + Math.ceil(ar * 104 * 1.35) + 'px, ' + Math.ceil(ar * 210 * 1.35) + 'px';
                    img.srcset = srcsetOf(p);
                    img.src = srcOf(p, p.widths[0]);
                    img.alt = isVideo ? '' : altOf(p);
                    img.loading = 'lazy';
                    img.decoding = 'async';
                    a.appendChild(img);
                }
                const cap = [p.caption, metaOf(p)].filter(Boolean).join(' · ');
                if (cap) {
                    const c = document.createElement('span');
                    c.className = 'g-cap';
                    c.setAttribute('aria-hidden', 'true');
                    c.textContent = cap;
                    a.appendChild(c);
                }
                return a;
            };
            const more = () => {
                const frag = document.createDocumentFragment();
                list.slice(shown, shown + G_PAGE).forEach((p, k) => frag.appendChild(tile(p, shown + k)));
                shown = Math.min(list.length, shown + G_PAGE);
                gGrid.appendChild(frag);
                const left = list.length - shown;
                moreWrap.hidden = left <= 0;
                moreBtn.textContent = 'Show more (' + left + ')';
            };
            const render = () => { gGrid.textContent = ''; shown = 0; more(); };
            moreBtn.addEventListener('click', more);

            // Album buttons, only when the photos are spread over two or more albums
            const albums = [];
            all.forEach((p) => { if (p.album && albums.indexOf(p.album) < 0) albums.push(p.album); });
            if (filters && albums.length > 1) {
                const chip = (key, label) => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'chip';
                    b.setAttribute('aria-pressed', String(key === ''));
                    b.appendChild(document.createTextNode(label));
                    b.addEventListener('click', () => {
                        filters.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
                        list = key ? all.filter((p) => p.album === key) : all;
                        render();
                    });
                    return b;
                };
                filters.appendChild(chip('', 'All'));
                albums.forEach((al) => filters.appendChild(chip(al, al)));
                filters.hidden = false;
            }
            render();

            // Full-screen viewer (a modal <dialog>); without it the tile links open the photo itself
            const lb = document.getElementById('lightbox');
            if (!lb || typeof lb.showModal !== 'function') return;
            const lbImg = document.getElementById('lbImg');
            const lbVideo = document.getElementById('lbVideo');
            const lbTitle = document.getElementById('lbTitle');
            const lbMeta = document.getElementById('lbMeta');
            const lbCount = document.getElementById('lbCount');
            const lbPrev = document.getElementById('lbPrev');
            const lbNext = document.getElementById('lbNext');
            let at = 0, opener = null, swiped = false, sx = null, sy = 0;

            const fitWidth = (p) => {
                const narrow = window.innerWidth <= 640;
                const w = window.innerWidth - (narrow ? 20 : 168);
                const h = (window.innerHeight - (narrow ? 220 : 190)) * (p.w / p.h);
                return Math.max(1, Math.ceil(Math.min(w, h, largest(p))));
            };
            const show = (i) => {
                at = (i + list.length) % list.length;
                const p = list[at];
                const isVideo = p.type === 'video';
                lbVideo.textContent = '';   // stops a video that was playing
                lbVideo.hidden = !isVideo;
                lbImg.hidden = isVideo;
                if (isVideo) {
                    lbImg.removeAttribute('srcset');
                    lbImg.removeAttribute('src');
                    lbVideo.appendChild(videoPlayer(videoInfo(p.url), altOf(p), true));
                } else {
                    lbImg.classList.remove('ready');
                    lbImg.sizes = fitWidth(p) + 'px';
                    lbImg.srcset = srcsetOf(p);
                    lbImg.src = srcOf(p, largest(p));
                    lbImg.alt = altOf(p);
                }
                lbTitle.textContent = p.caption || '';
                lbMeta.textContent = metaOf(p);
                lbCount.textContent = list.length > 1 ? (at + 1) + ' / ' + list.length : '';
                lbPrev.hidden = lbNext.hidden = list.length < 2;
                if (!isVideo) requestAnimationFrame(() => { if (lbImg.complete && lbImg.naturalWidth) lbImg.classList.add('ready'); });
                if (list.length > 1) {
                    [at + 1, at - 1].forEach((j) => {   // fetch the neighbouring photos ahead of time
                        const q = list[(j + list.length) % list.length];
                        if (q.type === 'video') return;
                        const pre = new Image();
                        pre.sizes = fitWidth(q) + 'px';
                        pre.srcset = srcsetOf(q);
                    });
                }
            };
            const step = (d) => { if (list.length > 1) show(at + d); };
            lbImg.addEventListener('load', () => lbImg.classList.add('ready'));
            lbImg.addEventListener('error', () => lbImg.classList.add('ready'));

            gGrid.addEventListener('click', (e) => {
                const a = e.target.closest('.g-item');
                if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                opener = a;
                show(+a.dataset.index);
                root.classList.add('lb-open');
                lb.showModal();
            });
            lb.addEventListener('close', () => {
                root.classList.remove('lb-open');
                lbVideo.textContent = '';
                lbImg.removeAttribute('srcset');
                lbImg.removeAttribute('src');
                if (opener && opener.isConnected) opener.focus({ preventScroll: true });
            });
            document.getElementById('lbClose').addEventListener('click', () => lb.close());
            lbPrev.addEventListener('click', () => step(-1));
            lbNext.addEventListener('click', () => step(1));
            lb.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
                else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
            });
            // a click beside the photo closes the viewer; a swipe moves to the next or previous photo
            lb.addEventListener('click', (e) => {
                if (swiped) { swiped = false; return; }
                if (e.target === lb || e.target.classList.contains('lb-figure')) lb.close();
            });
            lb.addEventListener('pointerdown', (e) => {
                swiped = false;
                if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; }
            });
            lb.addEventListener('pointercancel', () => { sx = null; });
            lb.addEventListener('pointerup', (e) => {
                if (sx === null) return;
                const dx = e.clientX - sx, dy = e.clientY - sy;
                sx = null;
                if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) { swiped = true; step(dx < 0 ? 1 : -1); }
            });
        };

        fetch(G_DIR + 'gallery.json', { cache: 'no-cache' })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
                const items = data && Array.isArray(data.photos) ? data.photos.filter(valid) : [];
                const typingVideo = items.find((p) => p.role === 'typing' && p.type === 'video');
                if (typingVideo) useTypingVideo(typingVideo);
                const listed = items.filter((p) => p !== typingVideo);
                if (listed.length) startGallery(listed);
            })
            .catch(() => {});
    });

    // ==============================================================
    // HERO GRAPHICS — contour field and live seismograph
    // ==============================================================
    // ===== Contour lines: plotted level by level on load, then a slow parallax =====
    part('.hero-contours', (contour) => {
        const hero = contour.closest('.hero');
        if (!contour.getContext || !hero) return;
        const ctx = contour.getContext('2d');
        // Seeded value noise, so the terrain is the same on every visit
        const perm = new Uint8Array(512);
        let s0 = 20260602;
        const order = Array.from({ length: 256 }, (_, i) => i);
        for (let i = 255; i > 0; i--) {
            s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0;
            const j = s0 % (i + 1);
            const t = order[i]; order[i] = order[j]; order[j] = t;
        }
        for (let i = 0; i < 512; i++) perm[i] = order[i & 255];
        const smooth = (t) => t * t * (3 - 2 * t);
        const lattice = (x, y) => perm[(perm[x & 255] + y) & 511] / 255;
        const noise = (x, y) => {
            const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
            const a = lattice(xi, yi), b = lattice(xi + 1, yi), c = lattice(xi, yi + 1), d = lattice(xi + 1, yi + 1);
            const top = a + (b - a) * u, bottom = c + (d - c) * u;
            return top + (bottom - top) * v;
        };
        // Ridges and spurs; the main massif sits over the hill drawn below
        const peaks = [
            { x: 0.81, y: 0.64, h: 1.00, s: 0.16 },
            { x: 0.93, y: 0.22, h: 0.85, s: 0.13 },
            { x: 0.98, y: 0.80, h: 0.70, s: 0.14 },
            { x: 0.52, y: 0.14, h: 0.42, s: 0.10 },
            { x: 0.14, y: 0.76, h: 0.35, s: 0.15 }
        ];
        let levels = [], drawnW = 0, drawnH = 0, cw = 0, ch = 0;

        // Levels already fully drawn are kept on an off-screen canvas of the same size, so each
        // frame of the plot strokes only the level that is fading in (same pixels, far less work)
        const done = document.createElement('canvas'), dctx = done.getContext('2d');
        let doneCount = 0;

        const build = () => {
            cw = contour.clientWidth; ch = contour.clientHeight;
            if (!cw || !ch) return false;
            drawnW = cw; drawnH = ch;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            contour.width = done.width = Math.round(cw * dpr);
            contour.height = done.height = Math.round(ch * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            doneCount = 0;
            const span = Math.max(cw, 900);
            const height = (x, y) => {
                let z = 0;
                for (const p of peaks) {
                    const dx = x - p.x * cw, dy = y - p.y * ch, sg = p.s * span;
                    z += p.h * Math.exp(-(dx * dx + dy * dy) / (2 * sg * sg));
                }
                return z + 0.22 * (noise(x / 140, y / 140) - 0.5);
            };
            const step = 9, cols = Math.ceil(cw / step) + 1, rows = Math.ceil(ch / step) + 1;
            const z = new Float32Array(cols * rows);
            for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) z[j * cols + i] = height(i * step, j * step);
            levels = [];
            // Marching squares, one path per contour level
            for (let L = 1; L <= 17; L++) {
                const iso = L * 0.07 - 0.04, path = new Path2D();
                for (let j = 0; j < rows - 1; j++) {
                    for (let i = 0; i < cols - 1; i++) {
                        const a = z[j * cols + i], b = z[j * cols + i + 1];
                        const c = z[(j + 1) * cols + i + 1], d = z[(j + 1) * cols + i];
                        const k = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (c > iso ? 2 : 0) | (d > iso ? 1 : 0);
                        if (k === 0 || k === 15) continue;
                        const x = i * step, y = j * step;
                        const T = [x + step * (iso - a) / (b - a), y];
                        const R = [x + step, y + step * (iso - b) / (c - b)];
                        const Bt = [x + step * (iso - d) / (c - d), y + step];
                        const Lf = [x, y + step * (iso - a) / (d - a)];
                        const seg = (p, q) => { path.moveTo(p[0], p[1]); path.lineTo(q[0], q[1]); };
                        switch (k) {
                            case 1: case 14: seg(Lf, Bt); break;
                            case 2: case 13: seg(Bt, R); break;
                            case 3: case 12: seg(Lf, R); break;
                            case 4: case 11: seg(T, R); break;
                            case 6: case 9: seg(T, Bt); break;
                            case 7: case 8: seg(Lf, T); break;
                            case 5: seg(T, R); seg(Lf, Bt); break;
                            case 10: seg(T, Lf); seg(Bt, R); break;
                        }
                    }
                }
                levels.push(path);
            }
            return true;
        };

        // Every fifth level is an index contour, as on a topographic map
        const tint = (L, a) => 'rgba(147,197,253,' + (((L + 1) % 5 === 0 ? 0.22 : 0.095) * a).toFixed(3) + ')';
        const paint = (shown) => {
            const full = Math.max(0, Math.min(levels.length, Math.floor(shown)));
            dctx.lineWidth = 1;
            for (; doneCount < full; doneCount++) {
                dctx.strokeStyle = tint(doneCount, 1);
                dctx.stroke(levels[doneCount]);
            }
            ctx.clearRect(0, 0, cw, ch);
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.drawImage(done, 0, 0);
            ctx.restore();
            const a = Math.max(0, Math.min(1, shown - full));
            if (full < levels.length && a) {
                ctx.lineWidth = 1;
                ctx.strokeStyle = tint(full, a);
                ctx.stroke(levels[full]);
            }
            // the fade from the text column to the hill, drawn once into the canvas
            const g = ctx.createLinearGradient(0, 0, cw, 0);
            g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(.45, 'rgba(0,0,0,.75)'); g.addColorStop(1, '#000');
            ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
            ctx.globalCompositeOperation = 'source-over';
        };

        const plot = () => {
            // hero not shown (the visit started on another page): plot when the first page is shown
            if (!build()) { window.addEventListener('site:page', plot, { once: true }); return; }
            contour.classList.add('drawn');
            const start = performance.now(), dur = 1600;
            const tick = (now) => {
                const k = Math.min(1, (now - start) / dur);
                paint(k * (levels.length + 1));
                if (k < 1) requestAnimationFrame(tick);
                else done.width = done.height = 0;   // release the off-screen copy
            };
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(() => requestAnimationFrame(plot));

        let resizeTimer = 0;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (contour.clientWidth === drawnW && Math.abs(contour.clientHeight - drawnH) < 60) return;
                if (build()) paint(levels.length + 1);
            }, 200);
        });

        if (!reduceMotion) {
            let pTick = false;
            window.addEventListener('scroll', () => {
                if (pTick) return;
                pTick = true;
                requestAnimationFrame(() => {
                    pTick = false;
                    const y = window.scrollY;
                    if (y < hero.offsetHeight) contour.style.transform = 'translate3d(0,' + (y * 0.3).toFixed(1) + 'px,0)';
                });
            }, { passive: true });
        }
    });

    // ===== Seismograph: a live ground-motion record at the tunnel, and the hill's response =====
    part('.hero-band', (band) => {
        const seismoToggle = document.getElementById('seismoToggle');
        if (!seismoToggle) return;
        const PEN = +band.dataset.pen, BASE = +band.dataset.base, AMP = +band.dataset.amp, GROUND = +band.dataset.ground;
        const trace = band.querySelector('.band-trace');
        const pen = band.querySelector('.band-pen');
        const hill = band.querySelector('.band-hill');
        const lining = band.querySelector('.tunnel-lining');
        const bolts = band.querySelector('.tunnel-bolts');
        const waves = Array.from(band.querySelectorAll('.band-wave'));

        // Synthetic, periodic record (one loop = 1440 units): microtremor plus two
        // strong-motion packets with a Saragoni–Hart-type envelope
        const LOOP = 1440, DX = 2, N = LOOP / DX;
        let seed = 1999;
        const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        const tones = (count) => Array.from({ length: count }, () => ({
            k: 36 + Math.floor(rnd() * 200),   // whole cycles per loop keep the record seamless
            ph: rnd() * Math.PI * 2,
            a: 0.6 + rnd() * 0.4
        }));
        const ambient = tones(14), strong = tones(22);
        const packets = [{ x0: 170, rise: 46, amp: 1.0 }, { x0: 880, rise: 40, amp: 0.78 }];
        const sum = (set, x) => set.reduce((acc, c) => acc + c.a * Math.sin(2 * Math.PI * c.k * x / LOOP + c.ph), 0);
        const sig = new Float32Array(N), shake = new Float32Array(N);
        let peak = 0;
        for (let i = 0; i < N; i++) {
            const x = i * DX;
            let env = 0;
            for (const p of packets) {
                const u = (x - p.x0) / p.rise;
                if (u > 0) env += p.amp * u * u * Math.exp(2 * (1 - u));
            }
            shake[i] = env * sum(strong, x) / 6;
            sig[i] = 0.09 * sum(ambient, x) / 3 + shake[i];
            peak = Math.max(peak, Math.abs(sig[i]));
        }
        for (let i = 0; i < N; i++) { sig[i] /= peak; shake[i] /= peak; }

        let d = '';
        for (let i = 0; i <= 2 * N; i++) d += (i ? 'L' : 'M') + (i * DX) + ' ' + (BASE - AMP * sig[i % N]).toFixed(1);
        trace.setAttribute('d', d);

        const sampleOf = (arr, x) => {
            const f = (((x % LOOP) + LOOP) % LOOP) / DX, i = Math.floor(f), t = f - i;
            return arr[i % N] * (1 - t) + arr[(i + 1) % N] * t;
        };
        const sampleAt = (x) => sampleOf(sig, x);      // what the pen writes
        const shakeAt = (x) => sampleOf(shake, x);     // strong motion that drives the hill

        // The hill responds as a damped single-degree-of-freedom oscillator to the
        // strong motion in the record (the microtremor is too weak to move it); its
        // shear (skew about the base) grows with height, so the crest moves most.
        const SPEED = 85, W0 = 2 * Math.PI * 1.1, ZETA = 0.12;
        let umax = 0;
        {
            let uu = 0, vv = 0, off = 0;
            for (let k = 0; k < (2 * LOOP / SPEED) * 240; k++) {
                off += SPEED / 240;
                vv += (-2 * ZETA * W0 * vv - W0 * W0 * uu - shakeAt(off + PEN)) / 240;
                uu += vv / 240;
                umax = Math.max(umax, Math.abs(uu));
            }
        }
        const SKEW = 4.5 / umax;              // degrees of shear for the strongest packet
        let offset = 1252, u = 0, v = 0, clock = 0;
        const step = (dt) => {
            const sub = 6, h = dt / sub;
            for (let s = 0; s < sub; s++) {
                offset += SPEED * h;
                v += (-2 * ZETA * W0 * v - W0 * W0 * u - shakeAt(offset + PEN)) * h;
                u += v * h;
            }
            if (offset > LOOP * 100) offset %= LOOP;
        };

        const navy = [13, 22, 32], slate = [148, 163, 184], amber = [217, 119, 6];
        const mix = (a, b, t) => 'rgb(' + a.map((c, i) => Math.round(c + (b[i] - c) * t)).join(',') + ')';
        const waveBirth = [-99, -99, -99];
        let nextWave = 0, lastWave = -99;

        const render = () => {
            trace.setAttribute('transform', 'translate(' + (-(offset % LOOP)).toFixed(1) + ' 0)');
            const now = sampleAt(offset + PEN);
            pen.setAttribute('cy', (BASE - AMP * now).toFixed(1));
            const base = shakeAt(offset + PEN);
            const skew = Math.max(-6, Math.min(6, u * SKEW));
            const jolt = (1.8 * base).toFixed(2);       // the base itself shakes a little
            hill.setAttribute('transform', 'translate(' + jolt + ' 0) translate(' + PEN + ' ' + GROUND + ') skewX(' + skew.toFixed(3) + ') translate(' + (-PEN) + ' ' + (-GROUND) + ')');
            const demand = Math.min(1, Math.abs(skew) / 3.5);
            lining.style.stroke = mix(navy, amber, demand);
            if (bolts) bolts.style.stroke = mix(slate, amber, demand * 0.8);
            // Wavefronts rise through the ground while strong motion is being recorded
            if (Math.abs(base) > 0.35 && clock - lastWave > 0.45) {
                waveBirth[nextWave] = clock; nextWave = (nextWave + 1) % 3; lastWave = clock;
            }
            waves.forEach((w, i) => {
                const k = (clock - waveBirth[i]) / 1.7;
                if (k < 0 || k >= 1) { w.style.opacity = 0; return; }
                w.setAttribute('r', (k * 235).toFixed(1));
                w.style.opacity = ((1 - k) * 0.85).toFixed(2);
            });
        };

        let paused = reduceMotion, onScreen = true, running = false, last = 0;
        const frame = (ts) => {
            if (!running) return;
            const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
            last = ts;
            clock += dt;
            step(dt);
            render();
            requestAnimationFrame(frame);
        };
        const sync = () => {
            const go = !paused && onScreen && !document.hidden;
            if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
            else if (!go) running = false;
        };
        const label = () => {
            seismoToggle.setAttribute('aria-label', paused ? 'Play the seismograph animation' : 'Pause the seismograph animation');
            seismoToggle.querySelector('i').className = paused ? 'fas fa-play' : 'fas fa-pause';
            seismoToggle.querySelector('span').textContent = paused ? 'Play' : 'Pause';
        };
        seismoToggle.addEventListener('click', () => { paused = !paused; label(); sync(); });
        if (hasIO) {
            new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; sync(); }).observe(band);
        }
        document.addEventListener('visibilitychange', sync);
        seismoToggle.hidden = false;
        label();
        render();
        sync();
    });

    // ===== Experience timeline fills in as you scroll =====
    part('.exp-timeline', (timeline) => {
        if (reduceMotion) return;
        timeline.classList.add('tl-on');
        let tTick = false;
        const fill = () => {
            tTick = false;
            const r = timeline.getBoundingClientRect();
            const p = Math.max(0, Math.min(1, (window.innerHeight * 0.65 - r.top) / r.height));
            timeline.style.setProperty('--tl', p.toFixed(3));
        };
        window.addEventListener('scroll', () => {
            if (!tTick) { tTick = true; requestAnimationFrame(fill); }
        }, { passive: true });
        fill();
    });

    // ===== Icons: only the Font Awesome icons named in the pages are bundled. If an icon outside
    // that set (or a regular-style icon) is added later, load the full Font Awesome once. =====
    const checkIcons = () => {
        const check = () => {
            for (const el of document.querySelectorAll('.fa, .fas, .fab, .far, .fa-solid, .fa-brands, .fa-regular')) {
                const glyph = getComputedStyle(el, '::before').content;
                if (el.matches('.far, .fa-regular') || !glyph || glyph === 'none' || glyph === 'normal') {
                    const link = document.createElement('link');
                    link.rel = 'stylesheet';
                    link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css';
                    document.head.appendChild(link);
                    return;
                }
            }
        };
        if ('requestIdleCallback' in window) requestIdleCallback(check, { timeout: 3000 });
        else setTimeout(check, 1500);
    };

    // ===== Download CV: cv.json is written by GitHub Pages (Jekyll) on every push and names the newest
    // CV_YYYY-MM-DD.pdf in the repository. The button then downloads that file directly. Without it,
    // the button's default link "/cv/" redirects to the same file. =====
    part('#cvButton', (btn) => {
        if (!window.fetch) return;
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        fetch('/cv.json', { cache: 'no-cache' })
            .then((r) => (r.ok ? r.json() : null))
            .then((cv) => {
                if (!cv) return;
                if (!cv.file) {   // no CV uploaded yet: the button asks for it by e-mail
                    btn.href = 'mailto:srujanchalavadi6@gmail.com?subject=' + encodeURIComponent('CV request');
                    btn.title = 'CV available on request';
                    btn.setAttribute('aria-label', 'Request CV by email');
                    btn.innerHTML = '<i class="fas fa-paper-plane"></i>Request CV';
                    return;
                }
                btn.href = cv.file;
                btn.setAttribute('download', cv.name);
                const d = (cv.date || '').split('-');
                if (d.length === 3) btn.title = 'CV (PDF), updated ' + Number(d[2]) + ' ' + months[Number(d[1]) - 1] + ' ' + d[0];
            })
            .catch(() => {});
    });

    // ===== Copy buttons on the page of a paper: data-copy names the block to copy =====
    part('.paper-copy', (btn) => {
        const from = document.querySelector(btn.dataset.copy), label = btn.textContent;
        let timer = 0;
        btn.addEventListener('click', () => {
            const say = (text) => { btn.textContent = text; clearTimeout(timer); timer = setTimeout(() => { btn.textContent = label; }, 2500); };
            const select = () => {   // where the browser does not let the page copy: the text is marked, ready to copy
                const range = document.createRange(), sel = window.getSelection();
                range.selectNodeContents(from);
                sel.removeAllRanges();
                sel.addRange(range);
                say('Selected: copy it now');
            };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(from.textContent.trim()).then(() => say('Copied'), select);
            else select();
        });
    });

    // ===== Citations (Research): figures from Google Scholar =====
    // assets/scholar/scholar.json is written by tools/build_scholar.py from the Scholar profile page (each
    // week by the GitHub Action .github/workflows/scholar.yml, or from a copy of the page saved into
    // scholar/; see scholar/README.md). The card beside the Research heading shows citations, h-index and
    // i10-index. From PER_PAPER citations in all, each cited paper in Publications also shows its own count
    // ("Cited by N", linking to the works that cite it on Scholar), found by matching titles.
    part('#citeCard', (card) => {
        const PER_PAPER = 16;   // citations in all from which each paper shows its own count
        const wrap = card.closest('.research-top');
        if (!wrap || !window.fetch) return;
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const isNum = (n) => typeof n === 'number' && isFinite(n) && n >= 0;
        const pair = (m) => m && isNum(m.all) && isNum(m.since);
        const scholarLink = (u) => typeof u === 'string' && /^https:\/\/scholar\.google\.[a-z.]+\//.test(u);
        // a title as words, so that capitals, punctuation and British or American spelling do not matter
        // (both sides are treated alike: "behaviour" and "behavior" both become "behavior")
        const words = (t) => ' ' + String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ').replace(/our\b/g, 'or').replace(/([iy])s(e|es|ed|ing|ation|ations)\b/g, '$1z$2')
            .trim() + ' ';

        // Each paper in Publications whose text holds the title of a cited work on Scholar gets that work's
        // count, beside its link. Scholar may list a paper twice (for example a chapter and its symposium
        // version), or cut a long title short: the count shown is the larger one, as its link shows it.
        function perPaper(works) {
            const cited = works.filter((w) => w && w.title && isNum(w.citations) && w.citations > 0)
                .map((w) => ({ w, key: words(w.title) }))
                .filter((x) => x.key.trim().split(' ').length >= 4);   // too short a title could match anything
            if (!cited.length) return;
            document.querySelectorAll('#research .pub-item .pub-text').forEach((text) => {
                const hay = words(text.textContent);
                let best = null;
                cited.forEach((x) => { if (hay.includes(x.key) && (!best || x.w.citations > best.citations)) best = x.w; });
                if (!best) return;
                const n = best.citations;
                const tag = document.createElement(scholarLink(best.cited_by) ? 'a' : 'span');
                tag.className = 'pub-inline-cite';
                if (tag.tagName === 'A') {
                    tag.href = best.cited_by;
                    tag.target = '_blank';
                    tag.rel = 'noopener';
                    tag.title = 'Works citing this paper, on Google Scholar';
                }
                const icon = document.createElement('i');
                icon.className = 'fas fa-graduation-cap';
                icon.setAttribute('aria-hidden', 'true');
                tag.append(icon, ' Cited by ' + n);
                const link = text.querySelector('.pub-inline-link');
                if (link) link.after(' ', tag); else text.append(' ', tag);
            });
        }

        function fill(d) {
            if (!d || !pair(d.citations) || !pair(d.h_index) || !pair(d.i10_index)) return false;
            card.querySelectorAll('[data-cite]').forEach((el) => { el.textContent = d[el.getAttribute('data-cite')].all; });
            const u = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d.updated || ''));
            const foot = document.getElementById('citeFoot');
            if (u && months[u[2] - 1]) foot.textContent = 'Updated ' + Number(u[3]) + ' ' + months[u[2] - 1] + ' ' + u[1];
            else foot.hidden = true;
            card.hidden = false;
            if (d.citations.all >= PER_PAPER && Array.isArray(d.works)) perPaper(d.works);
            return true;
        }

        wrap.classList.add('has-cites');
        const giveUp = () => { wrap.classList.remove('has-cites'); card.hidden = true; };
        fetch('/assets/scholar/scholar.json', { cache: 'no-cache' })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => { if (!fill(d)) giveUp(); })
            .catch(giveUp);
    });

    // ===== DARTS download: becomes a direct download once a GitHub release exists =====
    // Asks GitHub's public API (only when the Software section comes near the screen, once per
    // visit) for the newest release of Srujan721/DARTS. With an installer (.exe, .msi or .zip)
    // attached, the button downloads it and shows the release tag; otherwise it stays
    // "Request DARTS" (e-mail). "User Manual" appears once the repository has a README.
    part('#dartsDownload', (dl) => {
        const section = document.getElementById('software');
        if (!section || !window.fetch) return;
        const API = 'https://api.github.com/repos/Srujan721/DARTS';
        const KEY = 'darts-release';
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const apply = (info) => {
            const manual = document.getElementById('dartsManual');
            if (manual && info.readme) manual.hidden = false;
            if (!info.asset) return;
            const version = String(info.tag || '').replace(/^v/i, '');
            dl.href = info.asset;
            dl.querySelector('i').className = 'fas fa-download';
            dl.querySelector('span').textContent = 'Download DARTS' + (info.tag ? ' ' + info.tag : '');
            const badge = document.getElementById('dartsVersion');
            if (badge && version) badge.innerHTML = '<i class="fas fa-circle-check"></i> Version ' + version.replace(/[<>&"]/g, '') + ' &nbsp;·&nbsp; Windows';
            const status = document.getElementById('dartsStatus');
            if (status) {
                const d = String(info.date || '').split('-');
                const when = d.length === 3 ? Number(d[2]) + ' ' + months[Number(d[1]) - 1] + ' ' + d[0] : '';
                const mb = info.size ? (info.size / 1048576).toFixed(1) + ' MB' : '';
                status.textContent = [info.file, mb, when && 'released ' + when].filter(Boolean).join(' · ');
            }
        };
        const check = () => {
            let saved = null;
            try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
            if (saved) { apply(saved); return; }
            const get = (url) => fetch(url, { headers: { Accept: 'application/vnd.github+json' } })
                .then((r) => (r.ok ? r.json().then((data) => ({ status: r.status, data })) : { status: r.status, data: null }))
                .catch(() => ({ status: 0, data: null }));
            // the release list and the file list answer with an empty list (not "404 not found")
            // when there is nothing yet, so no error appears in the visitor's browser console
            Promise.all([get(API + '/releases?per_page=5'), get(API + '/contents/')]).then(([rel, files]) => {
                const info = { readme: Array.isArray(files.data) && files.data.some((f) => /^readme(\.|$)/i.test(f.name || '')) };
                const r = Array.isArray(rel.data) ? rel.data.find((x) => x && !x.draft) : null;
                if (r) {
                    const asset = (r.assets || []).find((a) => /\.(exe|msi|zip)$/i.test(a.name || ''));
                    info.tag = r.tag_name || '';
                    info.date = String(r.published_at || '').slice(0, 10);
                    if (asset) { info.asset = asset.browser_download_url; info.size = asset.size; info.file = asset.name; }
                }
                // remember only clear answers, not network or rate-limit failures
                if (rel.status === 200) {
                    try { sessionStorage.setItem(KEY, JSON.stringify(info)); } catch (e) { /* storage may be off */ }
                }
                apply(info);
            });
        };
        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver((entries) => {
                if (entries.some((en) => en.isIntersecting)) { io.disconnect(); check(); }
            }, { rootMargin: '600px 0px' });
            io.observe(section);
        } else {
            check();
        }
    });

    // ===== The visit starts on the page its address names =====
    addSections(sections.slice(), true);
    if (pageAt(location.pathname) && sectionsOf(pageAt(location.pathname)).length) {
        const pid = pageAt(location.pathname);
        const id = idOf(location.hash), el = (id && document.getElementById(id)) || null;
        infoOf(pid).title = document.title;
        mainEl.appendChild(pager);
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
        setPage(pid, el);
        root.classList.add('pg-ready');
        if (pid !== pageIds[0]) sectionsOf(pid).forEach((s) => rewindReveals(s));
        const y = history.state && history.state.y;
        arrive(el && el !== sections[0] ? el : null, y);
        releaseReveals();
        // Parts that load late (the citation card, the gallery) change the height of the page, and the
        // browser makes its own jump to a #link. After a reload, or a link to a place inside a page, keep
        // that place until the reader moves or the page has settled.
        const inner = el && el !== sectionsOf(pid)[0];
        if (y > 0 || inner) {
            let held = true;
            const place = () => {
                if (!held) return;
                root.style.scrollBehavior = 'auto';
                window.scrollTo(0, y > 0 ? y : sectionY(el));
                root.style.scrollBehavior = '';
            };
            const watch = 'ResizeObserver' in window ? new ResizeObserver(place) : null;
            const free = () => { held = false; if (watch) watch.disconnect(); };
            if (watch) watch.observe(mainEl);
            window.addEventListener('load', () => setTimeout(place, 60));
            ['wheel', 'touchstart', 'mousedown', 'keydown', 'popstate'].forEach((t) => window.addEventListener(t, free, { once: true, passive: true }));
            setTimeout(free, 4000);
        }
        // The other pages are fetched once this one has loaded and nothing else is going on (about 26 kB each), so
        // that they open at once; on a slow connection, or one set to save data, only when their link is touched
        const net = navigator.connection || {};
        if (window.fetch && !net.saveData && !/[23]g/.test(net.effectiveType || '')) {
            const others = () => pageIds.filter((p) => p !== pid).reduce((q, p) => q.then(() => fetchPage(p)).catch(() => {}), Promise.resolve());
            const soon = () => ('requestIdleCallback' in window ? requestIdleCallback(others, { timeout: 5000 }) : setTimeout(others, 1500));
            if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon);
        }
    } else {
        root.classList.add('pg-ready');   // the page of a paper: an ordinary page
    }
    startParts(laterParts, sections);
    checkIcons();
})();
