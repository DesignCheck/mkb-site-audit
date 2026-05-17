// SEO-checks: title/meta, Open Graph, Twitter Cards, Schema.org JSON-LD,
// canonical, sitemap, robots, headings, image alt-text.

export function runSeoChecks($, page, { robots, sitemap } = {}) {
  const checks = [];

  // 1. <title> tag
  const title = ($('head > title').text() || '').trim();
  checks.push({
    id: 'title',
    label: '<title> aanwezig + lengte 30-65',
    pass: title.length >= 30 && title.length <= 65,
    detail: title ? `"${title}" (${title.length} chars)` : 'Geen <title> tag',
    severity: 'high',
    fix: 'Schrijf een title van 30-65 chars met primary keyword + brand.',
  });

  // 2. meta description
  const desc = ($('meta[name="description"]').attr('content') || '').trim();
  checks.push({
    id: 'meta_description',
    label: 'meta description (120-160 chars)',
    pass: desc.length >= 120 && desc.length <= 160,
    detail: desc ? `${desc.length} chars` : 'Geen meta description',
    severity: 'high',
    fix: 'Schrijf 120-160 char description met USP + CTA.',
  });

  // 3. canonical URL
  const canonical = $('link[rel="canonical"]').attr('href');
  checks.push({
    id: 'canonical',
    label: 'rel="canonical" aanwezig',
    pass: !!canonical,
    detail: canonical || 'Geen canonical link',
    severity: 'medium',
    fix: 'Voeg <link rel="canonical" href="https://..."> toe in <head>.',
  });

  // 4. Open Graph tags (og:title, og:description, og:image, og:url)
  const ogTitle = $('meta[property="og:title"]').attr('content');
  const ogDesc = $('meta[property="og:description"]').attr('content');
  const ogImage = $('meta[property="og:image"]').attr('content');
  const ogUrl = $('meta[property="og:url"]').attr('content');
  const ogCount = [ogTitle, ogDesc, ogImage, ogUrl].filter(Boolean).length;
  checks.push({
    id: 'open_graph',
    label: 'Open Graph (4 tags)',
    pass: ogCount === 4,
    detail: `${ogCount}/4 OG-tags aanwezig`,
    severity: 'medium',
    fix: 'Voeg og:title, og:description, og:image (1200x630), og:url toe.',
  });

  // 5. Twitter Card
  const twCard = $('meta[name="twitter:card"]').attr('content');
  checks.push({
    id: 'twitter_card',
    label: 'Twitter Card meta',
    pass: !!twCard,
    detail: twCard ? `card="${twCard}"` : 'Geen twitter:card',
    severity: 'low',
    fix: 'Voeg <meta name="twitter:card" content="summary_large_image"> toe.',
  });

  // 6. Schema.org JSON-LD
  const jsonLdBlocks = $('script[type="application/ld+json"]');
  const schemas = [];
  jsonLdBlocks.each((_, el) => {
    try {
      const j = JSON.parse($(el).html());
      const types = Array.isArray(j) ? j.map(x => x['@type']) :
        j['@graph'] ? j['@graph'].map(x => x['@type']) :
        [j['@type']];
      schemas.push(...types.filter(Boolean));
    } catch {}
  });
  const hasLocalBusiness = schemas.some(t =>
    typeof t === 'string' ? /Business|Organization|ProfessionalService/.test(t) :
    Array.isArray(t) && t.some(x => /Business|Organization|ProfessionalService/.test(x))
  );
  checks.push({
    id: 'schema_jsonld',
    label: 'Schema.org JSON-LD (LocalBusiness)',
    pass: hasLocalBusiness,
    detail: schemas.length ? `${schemas.length} schema-blocks: ${[...new Set(schemas.flat())].slice(0, 5).join(', ')}` : 'Geen Schema.org markup',
    severity: 'high',
    fix: 'Voeg LocalBusiness/Organization JSON-LD toe — vereist voor rich-results en LLM-discoverability.',
  });

  // 7. H1 (precies 1)
  const h1Count = $('h1').length;
  checks.push({
    id: 'h1_count',
    label: 'Precies 1 <h1>',
    pass: h1Count === 1,
    detail: `${h1Count} <h1> tags`,
    severity: 'medium',
    fix: h1Count === 0 ? 'Voeg een <h1> toe met de pagina-titel.' : 'Gebruik max 1 <h1> per pagina.',
  });

  // 8. Image alt-text coverage
  const imgs = $('img');
  const imgsTotal = imgs.length;
  let imgsWithAlt = 0;
  imgs.each((_, el) => {
    if (($(el).attr('alt') || '').trim()) imgsWithAlt++;
  });
  const altPct = imgsTotal > 0 ? Math.round((imgsWithAlt / imgsTotal) * 100) : 100;
  checks.push({
    id: 'image_alt',
    label: 'Image alt-text coverage',
    pass: altPct >= 90,
    detail: `${imgsWithAlt}/${imgsTotal} images hebben alt (${altPct}%)`,
    severity: 'medium',
    fix: 'Voeg beschrijvende alt-text toe aan alle inhoudelijke images.',
  });

  // 9. robots.txt
  checks.push({
    id: 'robots_txt',
    label: 'robots.txt bestaat',
    pass: !!robots?.exists,
    detail: robots?.exists ? `${robots.content?.split('\n').length || 0} regels` : 'Geen robots.txt',
    severity: 'low',
    fix: 'Maak een /robots.txt met minimaal "User-agent: *\\nAllow: /".',
  });

  // 10. sitemap.xml
  checks.push({
    id: 'sitemap_xml',
    label: 'sitemap.xml bestaat',
    pass: !!sitemap?.exists,
    detail: sitemap?.exists ? `${sitemap.url_count} URLs` : 'Geen sitemap.xml',
    severity: 'medium',
    fix: 'Genereer een sitemap.xml en link ernaar in robots.txt + Google Search Console.',
  });

  // 11. viewport meta (mobile)
  const viewport = $('meta[name="viewport"]').attr('content') || '';
  const hasMobileViewport = /width=device-width/.test(viewport);
  checks.push({
    id: 'viewport',
    label: 'mobile viewport meta',
    pass: hasMobileViewport,
    detail: viewport || 'Geen viewport meta',
    severity: 'high',
    fix: 'Voeg <meta name="viewport" content="width=device-width, initial-scale=1"> toe.',
  });

  // 12. Favicon
  const favicon = $('link[rel*="icon"]').attr('href');
  checks.push({
    id: 'favicon',
    label: 'favicon link',
    pass: !!favicon,
    detail: favicon || 'Geen favicon',
    severity: 'low',
    fix: 'Voeg <link rel="icon" type="image/svg+xml" href="/favicon.svg"> toe.',
  });

  // Scoring
  const weights = { high: 3, medium: 2, low: 1 };
  let max = 0, got = 0;
  for (const c of checks) {
    const w = weights[c.severity] ?? 1;
    max += w;
    if (c.pass) got += w;
  }
  const score = max > 0 ? Math.round((got / max) * 100) : 100;

  return { score, checks };
}
