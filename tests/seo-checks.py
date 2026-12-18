import hashlib
import json
import pathlib
import re
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import urlopen

ROOT = "https://open-science-learning.github.io/"
LOCAL = "http://127.0.0.1:8000/"
class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.canonicals, self.directives = [], []
        self.anchors, self.ids = [], set()
        self.link_text = None
        self.titles, self.descriptions, self.viewports = [], [], []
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
        if tag == "meta" and a.get("name", "").lower() == "viewport":
            self.viewports.append([self.in_head, a.get("content", "")])
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "a" and "href" in a:
            self.link_text = []
            self.anchors.append((a, self.link_text))
        if self.link_text is not None and tag == "img" and a.get("alt"):
            self.link_text.append(a["alt"])
        if tag == "meta" and a.get("http-equiv", "").strip().lower() == "refresh":
            raise ValueError("Unexpected meta refresh redirects a crawlable page")
        if tag == "base":
            raise ValueError("Unexpected base element changes link resolution")
        if tag == "link" and set(a.get("rel", "").lower().split()) & {
            "preconnect", "dns-prefetch", "prefetch", "preload", "modulepreload", "prerender"
        }:
            url = urlsplit(urljoin(ROOT, a.get("href", "")))
            if url.netloc != urlsplit(ROOT).netloc or url.scheme != "https":
                raise ValueError("Unexpected third-party metadata resource hint")
        if tag == "link" and "canonical" in a.get("rel", "").lower().split(): self.canonicals.append(a.get("href"))
        if tag == "meta" and a.get("name", "").lower() in ("robots", "googlebot", "bingbot"): self.directives.append(a.get("content", "").lower())

    def handle_endtag(self, tag):
        if tag == self.raw_head_tag: self.raw_head_tag = None
        if tag == "head":
            self.in_head = False
            self.head_closed = True
        if tag == "title":
            self.in_title = False
        if tag == "a":
            self.link_text = None
    def handle_data(self, data):
        if self.link_text is not None:
            self.link_text.append(data)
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

def validate_viewport(page, path):
    assert len(page.viewports) == 1 and page.viewports[0][0], f"{path}: missing head viewport metadata"
    content = page.viewports[0][1].lower()
    tokens = [t.strip() for t in content.split(",") if t.strip()]
    assert "width=device-width" in tokens, f"{path}: viewport must set width=device-width ({content})"
    assert not re.search(r"\buser-scalable\s*=\s*(no|0)\b", content), (
        f"{path}: viewport disables pinch-to-zoom ({content})"
    )
    assert not re.search(r"\bmaximum-scale\s*=\s*1(\.0+)?\b", content), (
        f"{path}: viewport caps maximum-scale at 1 ({content})"
    )

def validate_navigation(pages):
    graph = {path: set() for path in pages}
    for path, page in pages.items():
        for attributes, text in page.anchors:
            href = attributes["href"]
            assert href and href.strip(), f"{path}: empty link destination"
            target = urlsplit(urljoin(ROOT + path.lstrip("/"), href))
            assert target.scheme != "javascript", f"{path}: JavaScript-only anchor"
            if target.hostname != urlsplit(ROOT).hostname:
                continue
            assert target.scheme == "https" and target.netloc == urlsplit(ROOT).netloc, (
                f"{path}: internal anchor must use the production HTTPS origin"
            )
            assert not target.query and target.path in pages, (
                f"{path}: broken or noncanonical internal destination {target.path}"
            )
            assert "nofollow" not in attributes.get("rel", "").lower().split(), (
                f"{path}: internal anchor has nofollow"
            )
            assert not target.fragment or unquote(target.fragment) in pages[target.path].ids, (
                f"{path}: missing fragment {target.path}#{target.fragment}"
            )
            label = attributes.get("aria-label") or "".join(text)
            assert label.strip(), f"{path}: unnamed link to {target.path}"
            if target.path != path:
                graph[path].add(target.path)
    discovered = {"/"}
    pending = ["/"]
    while pending:
        for target in graph[pending.pop()] - discovered:
            discovered.add(target)
            pending.append(target)
    missing = set(pages) - discovered
    assert not missing, f"Orphan content pages: {', '.join(sorted(missing))}"
    return graph


VERIFICATION = "google44c4d5874b301c4a.html"
VERIFICATION_BYTES = ("google-site-verification: " + VERIFICATION).encode("ascii")


def ownership_proof(path):
    assert path.is_file(), "Missing Google ownership verification file"
    assert path.read_bytes() == VERIFICATION_BYTES, "Wrong Google ownership verification bytes"


def expect_failure(action, diagnostic):
    try:
        action()
    except AssertionError as error:
        assert re.search(diagnostic, str(error)), f"Unexpected fixture diagnostic: {error}"
    else:
        raise AssertionError(f"Invalid SEO fixture bypassed {diagnostic}")


def run_fixtures():
    head = (
        '<title>Example Physics Simulation | Open Science Learning</title>'
        '<meta name="description" content="Explore example physics concepts.">'
    )
    for source in (
        '<!doctype html><html>' + head + '<header>Body</header>',
        '<html><head>' + head + '</head><body>Body</body>',
    ):
        metadata(Page(source), "valid fixture")
    invalid = (
        ('<html><header>Body</header>' + head, "title"),
        ('<html><head></head>' + head, "title"),
        ('<html>Body text' + head, "title"),
        ('<html><title>Example Physics Simulation | Open Science Learning</title>', "description"),
        ('<html>' + head + head, "title"),
        ('<html>' + head + '<header>Body</header><meta name="description" content="Duplicate description text">', "description"),
        ('<html>' + head.replace('physics concepts', '&lt;physics concepts&gt;'), "description"),
    )
    for source, diagnostic in invalid:
        expect_failure(lambda: metadata(Page(source), "invalid fixture"), diagnostic)

    lab = Page('<main id="lab"><a href="./">All labs</a></main>')
    expect_failure(lambda: validate_navigation({"/": Page('<a href="missing.html">Missing</a>'), "/lab.html": lab}),
                   "broken or noncanonical")
    expect_failure(lambda: validate_navigation({"/": Page('<a href="lab.html#missing">Lab</a>'), "/lab.html": lab}),
                   "missing fragment")
    expect_failure(lambda: validate_navigation({"/": Page('<main></main>'), "/lab.html": lab}), "Orphan content")
    expect_failure(lambda: validate_navigation({"/": Page('<a href="lab.html" rel="nofollow">Lab</a>'), "/lab.html": lab}),
                   "nofollow")
    from tempfile import TemporaryDirectory
    with TemporaryDirectory() as directory:
        path = pathlib.Path(directory) / VERIFICATION
        expect_failure(lambda: ownership_proof(path), "Missing Google ownership")
        path.write_bytes(b"invalid ownership bytes")
        expect_failure(lambda: ownership_proof(path), "Wrong Google ownership")
    validate_viewport(Page('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>'), "valid viewport")
    expect_failure(lambda: validate_viewport(Page("<html><head></head><body></body></html>"), "missing viewport"), "missing head viewport")
    expect_failure(lambda: validate_viewport(Page('<html><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">'), "no zoom"), "disables pinch-to-zoom")
    expect_failure(lambda: validate_viewport(Page('<html><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">'), "max scale"), "caps maximum-scale")
    print("SEO-6: 16 negative fixtures rejected for their expected diagnostics")


def load_http(path, expected_type):
    url = urljoin(LOCAL, path)
    with urlopen(url, timeout=15) as response:
        assert response.status == 200 and response.geturl() == url, f"HTTP status or redirect: {path or '/'}"
        assert response.headers.get_content_type() in expected_type, f"Unexpected HTTP media type: {path or '/'}"
        assert not re.search(r"\b(noindex|nofollow|none)\b", response.headers.get("X-Robots-Tag", ""), re.I), (
            f"Restrictive X-Robots-Tag: {path or '/'}"
        )
        return response.read()


def main():
    run_fixtures()
    ownership_proof(pathlib.Path(VERIFICATION))
    assert load_http(VERIFICATION, {"text/html"}) == VERIFICATION_BYTES
    print("SEO-4: Google ownership proof exists and matches local HTTP bytes")
    inventory = json.loads(pathlib.Path("tests/seo-inventory.json").read_text())
    assert len(inventory) == 50 and "index.html" in inventory and VERIFICATION not in inventory
    local_pages = {path.name for path in pathlib.Path(".").glob("*.html")} - {VERIFICATION, "404.html"}
    assert local_pages == inventory.keys(), f"Unexpected public content inventory: {local_pages ^ inventory.keys()}"
    expected = {ROOT + (path if path != "index.html" else "") for path in inventory}

    sitemap = pathlib.Path("sitemap.xml").read_bytes()
    assert load_http("sitemap.xml", {"application/xml", "text/xml"}) == sitemap
    ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
    tree = ET.fromstring(sitemap)
    assert tree.tag == ns + "urlset", "Invalid sitemap root namespace"
    assert all(entry.tag == ns + "url" and len(entry.findall(ns + "loc")) == 1 for entry in tree), (
        "Each sitemap URL requires exactly one loc"
    )
    locs = [entry.findtext(ns + "loc") for entry in tree]
    assert len(locs) == len(set(locs)) and set(locs) == expected, "Sitemap inventory mismatch or duplicate"
    robots = pathlib.Path("robots.txt").read_bytes()
    assert load_http("robots.txt", {"text/plain"}) == robots
    assert robots.decode().split() == ["User-agent:", "*", "Allow:", "/", "Sitemap:", ROOT + "sitemap.xml"], (
        "Unexpected robots.txt directives or sitemap URL"
    )

    titles, descriptions, pages = set(), set(), {}
    for path, reference in inventory.items():
        suffix = "" if path == "index.html" else path
        url = ROOT + suffix
        source = pathlib.Path(path).read_bytes()
        assert load_http(suffix, {"text/html"}) == source, f"Local HTML bytes differ: {path}"
        page = Page(source.decode("utf-8"))
        title, description = metadata(page, path)
        validate_viewport(page, path)
        for value, seen in ((title, titles), (description, descriptions)):
            key = " ".join(value.casefold().split())
            assert key not in seen, f"Duplicate title or description: {path}"
            seen.add(key)
        assert hashlib.sha256(description.encode()).hexdigest() == reference["descriptionSha256"], (
            f"{path}: audited description changed. Review scientific meaning and update the inventory."
        )
        assert page.canonicals == [url], f"Unexpected canonical URL: {path}"
        assert not any(re.search(r"\b(noindex|nofollow|none)\b", d) for d in page.directives), (
            f"Restrictive robots metadata: {path}"
        )
        pages["/" + suffix] = page

    graph = validate_navigation(pages)
    assert graph["/"] == set(pages) - {"/"}, "A lab is missing a direct homepage link"
    for path, destinations in graph.items():
        if path != "/":
            assert "/" in destinations, f"{path}: missing static homepage return"
            expected_related = {"/" + target for target in inventory[path.lstrip("/")]["related"]}
            actual_related = destinations - {"/"}
            assert actual_related == expected_related, (
                f"{path}: reviewed contextual links changed "
                f"(missing {sorted(expected_related-actual_related)}, extra {sorted(actual_related-expected_related)})"
            )
    links = sum(map(len, graph.values()))
    print("SEO-1: 50 canonical, indexable HTTP pages; sitemap and robots validated")
    print("SEO-2: 49 unique source/HTTP titles and descriptions; audited descriptions match")
    print(f"SEO-5: {links} crawlable page edges, 49 labs at depth one, zero broken links or orphans")


if __name__ == "__main__":
    main()
