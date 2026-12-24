import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const inventory = JSON.parse(await readFile(new URL('./seo-inventory.json', import.meta.url), 'utf8'));
export const contentPaths = Object.keys(inventory);
assert.equal(contentPaths.length, 50, "Unexpected SEO content inventory count");
assert.ok(contentPaths.includes("index.html"), "Missing homepage from SEO content inventory");
const canonicalPaths = new Set(contentPaths.map(path => path === 'index.html' ? '/' : '/' + path));

export async function verifyNavigation(page, path) {
  const current = path === '' || path === 'index.html' ? '/' : '/' + path;
  const links = await page.locator('a[href]').evaluateAll(anchors => anchors.map(anchor => ({
    origin: anchor.origin,
    path: anchor.pathname,
    query: anchor.search,
    protocol: anchor.protocol,
    insideMain: Boolean(anchor.closest('main')),
    related: Boolean(anchor.closest('.related-labs')),
    catalogue: Boolean(anchor.closest('.osc-nav')),
    text: (anchor.getAttribute('aria-label') || anchor.textContent).trim(),
  })));
  const actual = new URL(page.url());
  assert.equal(actual.pathname, current, path + ': browser landed on an unexpected path');
  const origin = actual.origin;
  const internalLinks = links.filter(link => link.origin === origin);
  for (const link of links) {
    assert.ok(link.protocol !== 'javascript:', path + ': JavaScript-only anchor');
  }
  for (const link of internalLinks) {
    assert.ok(canonicalPaths.has(link.path) && !link.query, path + ': noncanonical rendered link to ' + link.path);
  }
  if (current === '/') {
    const catalogue = await page.locator('.domain').evaluateAll(domains => domains.map(domain => ({
      name: domain.querySelector('.domain-name').textContent.trim(),
      tiles: [...domain.querySelectorAll('a.tile')].map(tile => ({
        title: tile.querySelector('h3').textContent.trim(),
        href: tile.pathname,
      })),
    })));
    const alphabetical = labels => [...labels].sort((a,b) => a.localeCompare(b, 'en', {sensitivity:'base'}));
    const domains = catalogue.map(domain => domain.name);
    assert.ok(domains.length && new Set(domains).size === domains.length &&
      catalogue.every(domain => domain.name && domain.tiles.length), 'Empty or duplicate homepage domain');
    assert.deepEqual(domains, alphabetical(domains), 'Homepage domains must be alphabetical');
    for (const {name, tiles} of catalogue) {
      const labels = tiles.map(tile => tile.title);
      assert.deepEqual(labels, alphabetical(labels), name + ': laboratory tiles must be alphabetical');
    }
    for (const {name, tiles} of catalogue) {
      assert.equal(new Set(tiles.map(tile => tile.href)).size, tiles.length, name + ': duplicate laboratory tile in domain');
    }
    const tiles = [...new Set(catalogue.flatMap(domain => domain.tiles.map(tile => tile.href)))];
    assert.deepEqual([...tiles].sort(), [...canonicalPaths].filter(target => target !== '/').sort(),
      'Homepage catalogue must link to every canonical laboratory');
    return tiles;
  }
  assert.ok(internalLinks.some(link => link.path === '/'), path + ': missing homepage return link');
  assert.ok(internalLinks.some(link => link.path !== '/' && link.path !== current && link.text),
    path + ': missing named contextual or catalogue link');
  const contextual = internalLinks.filter(link =>
    link.insideMain && !link.catalogue && link.path !== '/' && link.path !== current);
  const staticTargets = [...new Set(contextual.map(link => link.path))].sort();
  const reviewedTargets = inventory[path].related.map(target => '/' + target).sort();
  assert.deepEqual(staticTargets, reviewedTargets, path + ': rendered contextual links differ from reviewed inventory');
  const catalogue = page.getByRole('navigation', {name:'Laboratory catalogue and feedback', exact:true});
  assert.equal(await catalogue.count(), 1, path + ': missing or duplicate catalogue landmark');
  const related = page.getByRole('navigation', {name:'Related laboratories', exact:true});
  if (path === 'acoustic-impedance.html') {
    assert.ok(await page.locator('a[href="xray.html"]').count(), path + ': missing contextual X-ray link');
    return;
  }
  assert.equal(await related.count(), 1, path + ': missing or duplicate related-labs landmark');
  const relatedLinks = links.filter(link => link.related);
  const destinations = new Set(relatedLinks.map(link => link.path));
  assert.ok(destinations.size > 0 && destinations.size === relatedLinks.length,
    path + ': missing or duplicate related-lab links');
  for (const link of relatedLinks) {
    assert.ok(link.text && link.origin === origin && link.path !== '/' && link.path !== current && canonicalPaths.has(link.path),
      path + ': invalid related-lab link');
  }
  const shortcuts = internalLinks.filter(link => link.catalogue).map(link => link.path);
  assert.ok(shortcuts.every(target => !destinations.has(target)), path + ': duplicated related-lab shortcut');
}
