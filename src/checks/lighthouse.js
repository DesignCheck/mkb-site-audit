// Lighthouse-scores via Google PageSpeed Insights API.
// Geen lokale Chromium download nodig — alle uitvoering in Google's geïsoleerde omgeving.

const PSI_BASE = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

export async function runLighthouse(url, { apiKey } = {}) {
  const params = new URLSearchParams({
    url,
    strategy: 'mobile',
    category: 'performance',
  });
  params.append('category', 'accessibility');
  params.append('category', 'best-practices');
  params.append('category', 'seo');
  if (apiKey) params.set('key', apiKey);

  const api = `${PSI_BASE}?${params.toString()}`;

  try {
    const r = await fetch(api, { signal: AbortSignal.timeout(60000) });
    if (!r.ok) {
      const status = r.status;
      if (status === 429) {
        return {
          error: 'Google PSI rate-limit (HTTP 429). Tip: voeg een API-key toe via PAGESPEED_API_KEY env var of --key flag. Gratis tier: 25k queries/dag.',
          score: null,
        };
      }
      return { error: `PSI HTTP ${status}`, score: null };
    }
    const data = await r.json();
    const cats = data.lighthouseResult?.categories || {};
    const audits = data.lighthouseResult?.audits || {};

    const perf = Math.round((cats.performance?.score ?? 0) * 100);
    const a11y = Math.round((cats.accessibility?.score ?? 0) * 100);
    const best = Math.round((cats['best-practices']?.score ?? 0) * 100);
    const seo = Math.round((cats.seo?.score ?? 0) * 100);

    // Composite Lighthouse score = average of 4 categories
    const score = Math.round((perf + a11y + best + seo) / 4);

    // Top issues (audits met failing scores)
    const issues = [];
    const keyAudits = [
      'largest-contentful-paint',
      'cumulative-layout-shift',
      'total-blocking-time',
      'first-contentful-paint',
      'render-blocking-resources',
      'unused-css-rules',
      'unused-javascript',
      'modern-image-formats',
      'uses-text-compression',
      'image-alt',
      'meta-description',
      'document-title',
    ];
    for (const id of keyAudits) {
      const a = audits[id];
      if (!a) continue;
      if (a.score != null && a.score < 0.9) {
        issues.push({
          id,
          title: a.title,
          display: a.displayValue || null,
          score: a.score,
        });
      }
    }

    return {
      score,
      categories: { performance: perf, accessibility: a11y, best_practices: best, seo },
      vitals: {
        lcp: audits['largest-contentful-paint']?.displayValue || null,
        cls: audits['cumulative-layout-shift']?.displayValue || null,
        inp: audits['interaction-to-next-paint']?.displayValue || null,
        fcp: audits['first-contentful-paint']?.displayValue || null,
        tbt: audits['total-blocking-time']?.displayValue || null,
      },
      issues: issues.slice(0, 8),
    };
  } catch (e) {
    return { error: String(e?.message || e), score: null };
  }
}
