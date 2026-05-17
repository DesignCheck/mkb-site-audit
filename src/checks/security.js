// Security checks: SSL, HSTS, X-Frame-Options, X-Content-Type-Options,
// Referrer-Policy, Content-Security-Policy, Permissions-Policy.

export function runSecurityChecks(page) {
  const checks = [];
  const h = page.headers || {};
  const isHttps = page.finalUrl.startsWith('https://');

  // 1. HTTPS
  checks.push({
    id: 'https',
    label: 'Site serveert via HTTPS',
    pass: isHttps,
    detail: isHttps ? page.finalUrl.split('://')[0].toUpperCase() : 'Site draait op HTTP — kritiek',
    severity: 'high',
    fix: 'Activeer SSL via Let\'s Encrypt of provider (Vercel/Netlify doen dit automatisch).',
  });

  // 2. HSTS
  const hsts = h['strict-transport-security'];
  checks.push({
    id: 'hsts',
    label: 'Strict-Transport-Security header',
    pass: !!hsts,
    detail: hsts || 'Geen HSTS — browser kan eerste request via HTTP doen.',
    severity: 'medium',
    fix: 'Voeg "Strict-Transport-Security: max-age=31536000; includeSubDomains" toe.',
  });

  // 3. X-Content-Type-Options
  const nosniff = h['x-content-type-options'];
  checks.push({
    id: 'nosniff',
    label: 'X-Content-Type-Options: nosniff',
    pass: nosniff === 'nosniff',
    detail: nosniff || 'Ontbreekt',
    severity: 'medium',
    fix: 'Voeg header "X-Content-Type-Options: nosniff" toe.',
  });

  // 4. X-Frame-Options
  const frameOpts = h['x-frame-options'];
  const cspFrame = (h['content-security-policy'] || '').includes('frame-ancestors');
  checks.push({
    id: 'x_frame_options',
    label: 'X-Frame-Options of CSP frame-ancestors',
    pass: !!frameOpts || cspFrame,
    detail: frameOpts || (cspFrame ? 'Via CSP frame-ancestors' : 'Ontbreekt'),
    severity: 'medium',
    fix: 'Voeg "X-Frame-Options: DENY" toe (voorkomt clickjacking).',
  });

  // 5. Referrer-Policy
  const referrer = h['referrer-policy'];
  checks.push({
    id: 'referrer_policy',
    label: 'Referrer-Policy header',
    pass: !!referrer,
    detail: referrer || 'Ontbreekt',
    severity: 'low',
    fix: 'Voeg "Referrer-Policy: strict-origin-when-cross-origin" toe.',
  });

  // 6. Content-Security-Policy
  const csp = h['content-security-policy'];
  checks.push({
    id: 'csp',
    label: 'Content-Security-Policy',
    pass: !!csp,
    detail: csp ? 'CSP geconfigureerd' : 'Geen CSP — verhoogt XSS-risico',
    severity: 'low',
    fix: 'Implementeer CSP (begint complex; start met report-only mode).',
  });

  // 7. Permissions-Policy
  const perms = h['permissions-policy'];
  checks.push({
    id: 'permissions_policy',
    label: 'Permissions-Policy header',
    pass: !!perms,
    detail: perms || 'Ontbreekt',
    severity: 'low',
    fix: 'Voeg "Permissions-Policy: camera=(), microphone=(), geolocation=()" toe.',
  });

  // 8. Server header niet exposed (privacy)
  const server = h['server'];
  const exposesServer = server && /\d/.test(server); // versie-nummer zichtbaar = leak
  checks.push({
    id: 'server_header',
    label: 'Server header niet exposed met versie',
    pass: !exposesServer,
    detail: server ? (exposesServer ? `Lekt versie: ${server}` : `${server} (geen versie)`) : 'Geen server header',
    severity: 'info',
    fix: 'Verberg server-versie via webserver-config (kleine win).',
  });

  // Scoring
  const weights = { high: 3, medium: 2, low: 1, info: 0 };
  let max = 0, got = 0;
  for (const c of checks) {
    const w = weights[c.severity] ?? 1;
    if (c.severity === 'info') continue;
    max += w;
    if (c.pass) got += w;
  }
  const score = max > 0 ? Math.round((got / max) * 100) : 100;

  return { score, checks };
}
