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
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and "href" in a: self.links.append(a["href"])
        if tag == "link" and "canonical" in a.get("rel", "").lower().split(): self.canonicals.append(a.get("href"))
        if tag == "meta" and a.get("name", "").lower() in ("robots", "googlebot", "bingbot"): self.directives.append(a.get("content", "").lower())

home = Page(pathlib.Path("index.html").read_text())
labs = {x for x in home.links if re.fullmatch(r"[a-z0-9-]+\.html", x) and x != "index.html"}
assert len(labs) == 43, labs
assert labs == {p.name for p in pathlib.Path(".").glob("*.html") if p.name not in ("index.html", "404.html")}
expected = {ROOT} | {ROOT + x for x in labs}
ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
tree = ET.parse("sitemap.xml").getroot()
assert tree.tag == ns + "urlset"
locs = [e.findtext(ns + "loc") for e in tree]
assert len(locs) == len(set(locs)) and set(locs) == expected
assert pathlib.Path("robots.txt").read_text().split() == ["User-agent:", "*", "Allow:", "/", "Sitemap:", ROOT + "sitemap.xml"]
for url in sorted(expected):
    path = url.removeprefix(ROOT) or "index.html"
    with urlopen(urljoin(LOCAL, path), timeout=15) as response:
        assert response.status == 200
        assert response.geturl() == urljoin(LOCAL, path)
        assert not re.search(r"\b(noindex|nofollow|none)\b", response.headers.get("X-Robots-Tag", ""), re.I)
        page = Page(response.read().decode("utf-8"))
    assert page.canonicals == [url], (path, page.canonicals)
    assert not any(re.search(r"\b(noindex|nofollow|none)\b", d) for d in page.directives), path
print("SEO-1: 44 canonical, indexable HTTP pages; sitemap and robots validated")
