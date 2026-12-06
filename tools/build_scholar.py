"""Make assets/scholar/scholar.json: the citation figures shown beside Research ("Citations" card).

The figures are read from the Google Scholar profile page, the same page a visitor sees:
  - the "Cited by" table: citations, h-index and i10-index, all-time and since <year>;
  - the citations-per-year chart, when Scholar includes one on the profile page (it does not for
    every profile; kept in the file, not shown on the site at present);
  - each publication's "Cited by" count and the link to the works that cite it (shown beside each
    paper in Publications once the citations reach 16 in all).

Two ways to bring the figures up to date:
  - Automatic: .github/workflows/scholar.yml runs this once a week and fetches the profile page.
    Scholar's robots.txt allows automated reading of profile pages ("Allow: /citations?user=") but
    not of single-article pages, so only the profile page is read, once per run. Scholar may still
    answer with a check page ("Verifying your request...") or refuse; the run then changes nothing
    and says so on its summary page.
  - By hand: save the profile page from a browser into scholar/ (see scholar/README.md). The next
    run reads that file instead of fetching. Each saved page is read once (its fingerprint is kept
    in scholar.json); later runs go back to fetching.
The figures are replaced only by a complete reading of the page. Unchanged figures are rewritten
(with a new date) at most every four weeks.

To run it yourself from the site folder (Python 3.8 or later, nothing to install):
    python tools/build_scholar.py                    a new saved page if there is one, else fetch
    python tools/build_scholar.py --fetch            fetch, even when a new saved page is waiting
    python tools/build_scholar.py --file PAGE.html   read this saved page
"""
import argparse
import datetime as dt
import hashlib
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAVED = os.path.join(ROOT, 'scholar')                       # saved copies of the profile page
OUT = os.path.join(ROOT, 'assets', 'scholar', 'scholar.json')

USER = 'x21rKZAAAAAJ'                                        # the profile's id: user=... in its address
# robots.txt allows /citations?user=... (the query must start with user=, and must not page with cstart=)
PROFILE = 'https://scholar.google.com/citations?user=' + USER + '&hl=en'
AGENT = 'Mozilla/5.0 (compatible; citation-figures/1.0)'
REFRESH_DAYS = 28                                            # rewrite unchanged figures after this long

IN_ACTIONS = os.environ.get('GITHUB_ACTIONS') == 'true'


def warn(msg):
    # In GitHub Actions the message is also shown on the run's summary page
    print(('::warning::' if IN_ACTIONS else 'WARNING: ') + msg)


def fail(msg):
    print(('::error::' if IN_ACTIONS else 'ERROR: ') + msg)
    sys.exit(1)


class Unreadable(Exception):
    """The page is not a readable Scholar profile page (check page, wrong page, changed layout)."""


# ---------- The page as a tree (enough of HTML for Scholar's markup) ----------

VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}


class Node:
    __slots__ = ('tag', 'attrs', 'kids', 'up')

    def __init__(self, tag, attrs, up):
        self.tag, self.attrs, self.kids, self.up = tag, dict(attrs), [], up

    def has(self, cls):
        return cls in (self.attrs.get('class') or '').split()

    def walk(self):
        for k in self.kids:
            if isinstance(k, Node):
                yield k
                yield from k.walk()

    def all(self, tag=None, cls=None, id=None):
        return [n for n in self.walk() if (tag is None or n.tag == tag) and (cls is None or n.has(cls))
                and (id is None or n.attrs.get('id') == id)]

    def first(self, tag=None, cls=None, id=None):
        return next((n for n in self.walk() if (tag is None or n.tag == tag) and (cls is None or n.has(cls))
                     and (id is None or n.attrs.get('id') == id)), None)

    def text(self, skip=()):
        out = []
        for k in self.kids:
            if isinstance(k, str):
                out.append(k)
            elif k.tag not in ('script', 'style') and not any(k.has(c) for c in skip):
                out.append(k.text(skip))
        return ' '.join(' '.join(out).split())


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.root = self.cur = Node('#page', (), None)
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attrs):
        node = Node(tag, attrs, self.cur)
        self.cur.kids.append(node)
        if tag not in VOID:
            self.cur = node

    def handle_startendtag(self, tag, attrs):
        self.cur.kids.append(Node(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.up
        if n is not self.root:
            self.cur = n.up

    def handle_data(self, data):
        self.cur.kids.append(data)


# ---------- Reading the profile page ----------

def number(s, what):
    digits = re.sub(r'\D', '', s or '')
    if not digits:
        raise Unreadable(f'no number for {what} (found "{s}")')
    return int(digits)


def read_years(page, total):
    """Citations per year from the chart beside the table, or [] when the page has none.
    A year without citations has no bar; each bar's z-index counts its year from the right."""
    chart = page.first(cls='gsc_g_hist_wrp') or page.first(cls='gsc_md_hist_b')
    if chart is None:
        return []
    years = [number(t.text(), 'a year of the chart') for t in chart.all(cls='gsc_g_t')]
    if not years:
        return []
    if any(b - a != 1 for a, b in zip(years, years[1:])):
        raise Unreadable(f'the chart years are not consecutive: {years}')
    counts = [0] * len(years)
    for bar in chart.all(cls='gsc_g_a'):
        z = re.search(r'z-index:\s*(\d+)', bar.attrs.get('style') or '')
        label = bar.first(cls='gsc_g_al')
        if not z or label is None or not 1 <= int(z.group(1)) <= len(years):
            raise Unreadable('a bar of the chart has no year or no value')
        counts[len(years) - int(z.group(1))] = number(label.text(), 'a bar of the chart')
    if sum(counts) > total:
        raise Unreadable(f'the chart adds up to {sum(counts)} citations, more than the {total} in the table')
    return [{'year': y, 'citations': c} for y, c in zip(years, counts)]


def read_profile(text):
    page = Page(text).root
    title = page.first('title')
    canonical = next((n.attrs.get('href') or '' for n in page.all('link')
                      if (n.attrs.get('rel') or '').lower() == 'canonical'), '')
    if canonical and 'user=' + USER not in canonical:
        raise Unreadable(f'this is not the profile page of user={USER} (the page is {canonical})')
    table = page.first('table', id='gsc_rsb_st')
    if table is None:
        shown = title.text() if title is not None else ''
        raise Unreadable('the page has no "Cited by" table' + (f' (its title is "{shown}")' if shown else ''))

    head = [th.text() for th in table.all('th')]
    since = re.search(r'(?:19|20)\d\d', head[-1] if head else '')
    rows = [tds for tds in ([td.text() for td in tr.all('td')] for tr in table.all('tr')) if len(tds) >= 3]
    if not since or len(rows) < 3:
        raise Unreadable(f'the "Cited by" table has an unexpected layout (header {head}, {len(rows)} rows)')
    # rows in Scholar's order, whatever the page's language: citations, h-index, i10-index
    figures = {key: {'all': number(r[1], key), 'since': number(r[2], key)}
               for key, r in zip(('citations', 'h_index', 'i10_index'), rows)}
    if figures['citations']['since'] > figures['citations']['all']:
        raise Unreadable('more citations since {} than in all years'.format(since.group(0)))

    try:
        per_year = read_years(page, figures['citations']['all'])
    except Unreadable as e:
        warn(f'Citations per year left out: {e}.')
        per_year = []

    works = []
    for tr in page.all('tr', cls='gsc_a_tr'):
        a = tr.first('a', cls='gsc_a_at')
        if a is None:
            continue
        gray = tr.all('div', cls='gs_gray')
        cited = tr.first('a', cls='gsc_a_ac')
        n = int(cited.text()) if cited is not None and cited.text().isdigit() else 0
        y = tr.first(cls='gsc_a_h')
        work = {
            'title': a.text(),
            'venue': gray[1].text(skip=('gs_oph',)).strip(' ,') if len(gray) > 1 else '',
            'year': int(y.text()) if y is not None and re.fullmatch(r'\d{4}', y.text()) else None,
            'citations': n,
        }
        link = urllib.parse.urljoin(PROFILE, cited.attrs.get('href') or '') if n else ''
        if re.match(r'https://scholar\.google\.[a-z.]+/', link):     # the works that cite it, on Scholar
            work['cited_by'] = link
        works.append(work)
    works.sort(key=lambda w: (-w['citations'], -(w['year'] or 0)))

    return {'since': int(since.group(0)), **figures, 'per_year': per_year, 'works': works}


def fetch():
    req = urllib.request.Request(PROFILE, headers={'User-Agent': AGENT, 'Accept-Language': 'en'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            if '/sorry/' in r.geturl():
                raise Unreadable('Google Scholar refused the request (it asks for a CAPTCHA)')
            return r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        raise Unreadable(f'Google Scholar answered "{e.code} {e.reason}"')
    except (urllib.error.URLError, OSError) as e:
        raise Unreadable(f'Google Scholar could not be reached ({e})')


# ---------- Saved pages in scholar/ ----------

def fingerprint(path):
    with open(path, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()[:20]


def git_log(path, fmt):
    try:
        return subprocess.run(['git', 'log', '-1', '--format=' + fmt, '--', path], cwd=ROOT,
                              capture_output=True, text=True, timeout=20).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return ''


def saved_pages():
    """Saved copies of the profile page, newest (last committed, else last modified) first."""
    if not os.path.isdir(SAVED):
        return []
    files = [os.path.join(SAVED, f) for f in os.listdir(SAVED) if f.lower().endswith(('.html', '.htm'))]
    when = lambda p: (int(git_log(p, '%ct') or 0), os.path.getmtime(p))
    return sorted(files, key=when, reverse=True)


def saved_date(path):
    d = git_log(path, '%cs')       # the day it was uploaded
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}', d):
        return d
    return dt.date.fromtimestamp(os.path.getmtime(path)).isoformat()


# ---------- scholar.json ----------

def load_previous():
    try:
        with open(OUT, encoding='utf-8') as f:
            data = json.load(f)
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def main():
    ap = argparse.ArgumentParser(description='Update assets/scholar/scholar.json from the Google Scholar profile page.')
    ap.add_argument('--fetch', action='store_true', help='fetch the profile page even when a new saved page is waiting in scholar/')
    ap.add_argument('--file', help='read this saved copy of the profile page')
    args = ap.parse_args()

    prev = load_previous()
    saved = prev.get('saved_page') or {}
    today = dt.datetime.now(dt.timezone.utc).date()

    path = os.path.abspath(args.file) if args.file else None
    if not path and not args.fetch:
        pages = saved_pages()
        if pages and fingerprint(pages[0]) != saved.get('sha'):
            path = pages[0]

    if path:
        name = os.path.relpath(path, ROOT)
        try:
            with open(path, encoding='utf-8', errors='replace') as f:
                figures = read_profile(f.read())
        except (OSError, Unreadable) as e:
            fail(f'{name} could not be read: {e}. Save the profile page again (see scholar/README.md) '
                 'and upload it in place of this file. The figures on the site are unchanged.')
        when, source = saved_date(path), 'saved page'
        saved = {'file': os.path.basename(path), 'sha': fingerprint(path)}
    else:
        try:
            figures = read_profile(fetch())
        except Unreadable as e:
            warn(f'The Google Scholar profile page was not read: {e}. The figures on the site stay as they are '
                 f'({prev.get("updated") or "none yet"}). To update them by hand, save the profile page into '
                 'scholar/ (see scholar/README.md).')
            return
        when, source = today.isoformat(), 'profile page'

    data = {'profile': PROFILE, 'updated': when, 'source': source, **figures, 'saved_page': saved}
    unchanged = {k: v for k, v in data.items() if k != 'updated'} == {k: v for k, v in prev.items() if k != 'updated'}
    try:
        recent = (today - dt.date.fromisoformat(prev.get('updated', ''))).days < REFRESH_DAYS
    except ValueError:
        recent = False
    c, h, i = data['citations'], data['h_index'], data['i10_index']
    summary = (f"citations {c['all']} (since {data['since']}: {c['since']}), h-index {h['all']} ({h['since']}), "
               f"i10-index {i['all']} ({i['since']}); {sum(1 for w in data['works'] if w['citations'])} of "
               f"{len(data['works'])} works cited; citations per year: "
               + (', '.join(f"{p['year']}: {p['citations']}" for p in data['per_year']) or 'no chart on the profile page'))
    if unchanged and recent:
        print(f'Unchanged since {prev["updated"]}: {summary}')
        return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'Wrote {os.path.relpath(OUT, ROOT)} from the {source} ({when}): {summary}')


if __name__ == '__main__':
    main()
