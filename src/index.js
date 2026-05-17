import { load as cheerioLoad } from 'cheerio';
import { runLighthouse } from './checks/lighthouse.js';
import { runNlChecks } from './checks/nl.js';
import { runSeoChecks } from './checks/seo.js';
import { runSecurityChecks } from './checks/security.js';

const TIMEOUT_MS = 15000;

async function fetchPage(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'DesignCheck-MKB-Audit/0.1 (+https://designcheck.nl)',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'nl-NL,nl;q=0.9,en;q=0.8',
      },
      redirect: 'follow',
    });
    const headers = {};
    for (const [k, v] of r.headers.entries()) headers[k.toLowerCase()] = v;
    const html = await r.text();
    return {
      ok: r.ok,
      status: r.status,
      finalUrl: r.url,
      headers,
      html,
      bytes: new TextEncoder().encode(html).length,
    };
  } finally {
    clearTimeout(t);
  }
}

async function fetchRobots(baseUrl) {
  try {
    const u = new URL('/robots.txt', baseUrl).toString();
    const r = await fetch(u, { signal: AbortSignal.timeout(5000) });
    return { exists: r.ok, content: r.ok ? await r.text() : null };
  } catch {
    return { exists: false, content: null };
  }
}

async function fetchSitemap(baseUrl) {
  try {
    const u = new URL('/sitemap.xml', baseUrl).toString();
    const r = await fetch(u, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return { exists: false };
    const text = await r.text();
    const urlCount = (text.match(/<url>/g) || []).length;
    return { exists: true, url_count: urlCount };
  } catch {
    return { exists: false };
  }
}

export async function runAudit(url, opts = {}) {
  const progress = opts.onProgress || (() => {});
  const startedAt = Date.now();

  progress(`Ophalen ${url}`);
  const page = await fetchPage(url);
  if (!page.ok) {
    throw new Error(`${url} gaf HTTP ${page.status}`);
  }
  const $ = cheerioLoad(page.html);

  progress('robots.txt + sitemap.xml');
  const [robots, sitemap] = await Promise.all([
    fetchRobots(page.finalUrl),
    fetchSitemap(page.finalUrl),
  ]);

  progress('NL-specifieke checks (KvK, AVG, cookies)');
  const nl = runNlChecks($, page);

  progress('SEO checks (schema, OG, meta)');
  const seo = runSeoChecks($, page, { robots, sitemap });

  progress('Security headers');
  const security = runSecurityChecks(page);

  let lighthouse = null;
  if (!opts.skipLighthouse) {
    progress('Lighthouse via PageSpeed Insights (~25s)…');
    lighthouse = await runLighthouse(page.finalUrl, { apiKey: opts.apiKey });
  }

  // Aggregate score: weighted average
  const buckets = {
    lighthouse: { weight: 0.35, score: lighthouse?.score ?? null },
    nl: { weight: 0.25, score: nl.score },
    seo: { weight: 0.25, score: seo.score },
    security: { weight: 0.15, score: security.score },
  };
  let totalW = 0, totalS = 0;
  for (const b of Object.values(buckets)) {
    if (b.score != null) { totalW += b.weight; totalS += b.score * b.weight; }
  }
  const overall = totalW > 0 ? Math.round(totalS / totalW) : null;
  const grade = overall == null ? '—' :
    overall >= 90 ? 'A' :
    overall >= 80 ? 'B' :
    overall >= 70 ? 'C' :
    overall >= 60 ? 'D' : 'F';

  return {
    audited_at: new Date().toISOString(),
    url,
    final_url: page.finalUrl,
    duration_ms: Date.now() - startedAt,
    page_bytes: page.bytes,
    summary: {
      score: overall,
      grade,
      buckets: Object.fromEntries(
        Object.entries(buckets).map(([k, v]) => [k, v.score])
      ),
    },
    lighthouse,
    nl,
    seo,
    security,
  };
}
