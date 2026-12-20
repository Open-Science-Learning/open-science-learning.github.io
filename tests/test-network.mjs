/**
 * Shared Playwright network-isolation and failure-instrumentation helpers
 * for automated Open Science Learning regression suites (R1/R2).
 *
 * Allows all same-origin laboratory requests while stubbing third-party
 * requests (such as Cloudflare analytics and third-party video embeds) so
 * scientific and interaction tests never depend on external network
 * availability or emit transient third-party NetworkErrors.
 */

const STUB_IFRAME_HTML =
  '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
  '<title>Isolated third-party embed</title></head><body></body></html>';

export function createDiagnostics() {
  return {
    blockedThirdParty: [],
    failedRequests: [],
    pageErrors: []
  };
}

export async function isolateThirdParty(target, baseUrl, diagnostics = null) {
  const allowedOrigin = new URL(baseUrl).origin;
  await target.route('**/*', async (route) => {
    const req = route.request();
    const url = req.url();
    if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('about:')) {
      await route.continue();
      return;
    }
    let reqOrigin = '';
    try {
      reqOrigin = new URL(url).origin;
    } catch {
      await route.continue();
      return;
    }
    if (reqOrigin === allowedOrigin) {
      await route.continue();
      return;
    }
    const resourceType = req.resourceType();
    let frameUrl = '';
    try {
      frameUrl = req.frame() ? req.frame().url() : '';
    } catch {
      frameUrl = '';
    }
    if (diagnostics) {
      diagnostics.blockedThirdParty.push({ url, resourceType, frameUrl });
    }
    if (resourceType === 'document') {
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: STUB_IFRAME_HTML
      });
    } else if (resourceType === 'script') {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        headers: { 'access-control-allow-origin': '*' },
        body: ''
      });
    } else {
      await route.fulfill({ status: 204, body: '' });
    }
  });
}

export function attachFailureDiagnostics(page, baseUrl, label, diagnostics) {
  const allowedOrigin = new URL(baseUrl).origin;
  page.on('requestfailed', (req) => {
    const url = req.url();
    let reqOrigin = '';
    try {
      reqOrigin = new URL(url).origin;
    } catch {
      reqOrigin = '';
    }
    if (reqOrigin !== allowedOrigin) return;
    let frameUrl = '';
    try {
      frameUrl = req.frame() ? req.frame().url() : '';
    } catch {
      frameUrl = '';
    }
    diagnostics.failedRequests.push({
      label,
      url,
      resourceType: req.resourceType(),
      failureText: req.failure() ? req.failure().errorText : 'unknown',
      frameUrl
    });
  });
  page.on('pageerror', (err) => {
    diagnostics.pageErrors.push({
      label,
      pageUrl: page.url(),
      message: err && err.message ? err.message : String(err)
    });
  });
}
