import pathlib, re, xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.parse import urljoin
from urllib.request import urlopen

ROOT = "https://open-science-learning.github.io/"
LOCAL = "http://127.0.0.1:8000/"
class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.links, self.canonicals, self.directives = [], [], []
        self.titles, self.descriptions = [], []
        self.in_head, self.in_title = False, False
        self.head_closed = False
        self.raw_head_tag = None
        self.feed(source)
        self.close()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        # The site uses HTML's optional head tags. Track the initial
        # metadata region conservatively; browser DOM checks remain authoritative.
        if not self.head_closed:
            if tag == "head" or tag in ("base", "link", "meta", "title", "style", "script"):
                self.in_head = True
                if tag in ("title", "style", "script"): self.raw_head_tag = tag
            elif tag != "html":
                self.in_head = False
                self.head_closed = True
        if tag == "title":
            self.titles.append([self.in_head, ""])
            self.in_title = True
        if tag == "meta" and a.get("name", "").lower() == "description":
            self.descriptions.append([self.in_head, a.get("content", "")])
        if tag == "a" and "href" in a: self.links.append(a["href"])
        if tag == "link" and "canonical" in a.get("rel", "").lower().split(): self.canonicals.append(a.get("href"))
        if tag == "meta" and a.get("name", "").lower() in ("robots", "googlebot", "bingbot"): self.directives.append(a.get("content", "").lower())

    def handle_endtag(self, tag):
        if tag == self.raw_head_tag: self.raw_head_tag = None
        if tag == "head":
            self.in_head = False
            self.head_closed = True
        if tag == "title": self.in_title = False
    def handle_data(self, data):
        if self.in_title: self.titles[-1][1] += data
        elif not self.head_closed and not self.raw_head_tag and data.strip():
            self.in_head = False
            self.head_closed = True

def metadata(page, path):
    values = []
    for kind, entries in (("title", page.titles), ("description", page.descriptions)):
        assert len(entries) == 1 and entries[0][0], (path, kind, entries)
        value = entries[0][1].strip()
        assert value and len(value.split()) >= 3, (path, kind, value)
        assert not re.search(r"[<>]|\ufffd", value), (path, kind, value)
        values.append(value)
    assert values[0].endswith(" | Open Science Learning"), (path, values[0])
    return values

# Positive and negative fixtures protect optional-head handling.
fixture = '<title>Example Physics Simulation | Open Science Learning</title><meta name="description" content="Explore example physics concepts.">'
for source in ('<!doctype html><html>'+fixture+'<header>Body</header>', '<html><head>'+fixture+'</head><body>Body</body>'):
    metadata(Page(source), "valid fixture")
for source in ('<html><header>Body</header>'+fixture, '<html><head></head>'+fixture, '<html>Body text'+fixture, '<html>'+fixture+'<header>Body</header><meta name="description" content="Duplicate description text">'):
    try:
        metadata(Page(source), "invalid fixture")
    except AssertionError:
        pass
    else:
        raise AssertionError("Invalid metadata fixture accepted")

# Google ownership proof is a public auxiliary file, not a laboratory.
VERIFICATION = "google44c4d5874b301c4a.html"
verification_bytes = ("google-site-verification: " + VERIFICATION).encode("ascii")
assert pathlib.Path(VERIFICATION).read_bytes() == verification_bytes
with urlopen(urljoin(LOCAL, VERIFICATION), timeout=15) as response:
    assert response.status == 200 and response.geturl() == urljoin(LOCAL, VERIFICATION)
    assert response.read() == verification_bytes
print("SEO-4: Google ownership proof exists and matches local HTTP bytes")

home = Page(pathlib.Path("index.html").read_text())
labs = {x for x in home.links if re.fullmatch(r"[a-z0-9-]+\.html", x) and x != "index.html"}
assert len(labs) == 43, labs
assert labs == {p.name for p in pathlib.Path(".").glob("*.html") if p.name not in ("index.html", "404.html", VERIFICATION)}
expected = {ROOT} | {ROOT + x for x in labs}
ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
tree = ET.parse("sitemap.xml").getroot()
assert tree.tag == ns + "urlset"
locs = [e.findtext(ns + "loc") for e in tree]
assert len(locs) == len(set(locs)) and set(locs) == expected
assert pathlib.Path("robots.txt").read_text().split() == ["User-agent:", "*", "Allow:", "/", "Sitemap:", ROOT + "sitemap.xml"]
titles, descriptions = set(), set()
for url in sorted(expected):
    path = url.removeprefix(ROOT) or "index.html"
    with urlopen(urljoin(LOCAL, path), timeout=15) as response:
        assert response.status == 200
        assert response.geturl() == urljoin(LOCAL, path)
        assert not re.search(r"\b(noindex|nofollow|none)\b", response.headers.get("X-Robots-Tag", ""), re.I)
        page = Page(response.read().decode("utf-8"))
    title, description = metadata(page, path)
    assert [title, description] == metadata(Page(pathlib.Path(path).read_text(encoding="utf-8")), path)
    for value, seen in ((title, titles), (description, descriptions)):
        key = " ".join(value.casefold().split())
        assert key not in seen, (path, value)
        seen.add(key)
    assert page.canonicals == [url], (path, page.canonicals)
    assert not any(re.search(r"\b(noindex|nofollow|none)\b", d) for d in page.directives), path
print("SEO-1: 44 canonical, indexable HTTP pages; sitemap and robots validated")
assert len(titles) == len(descriptions) == len(expected) == 44
print('SEO-2: 44 unique head titles and 44 unique head descriptions; source/HTTP metadata match')
