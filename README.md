# `@designcheck/mkb-audit`

> Een 30-seconden audit-CLI voor Nederlandse MKB-websites. Lighthouse + NL-specifieke checks (KvK, AVG, cookies, Schema.org, lokale SEO, security headers).

[![npm](https://img.shields.io/npm/v/@designcheck/mkb-audit?color=6FB4FF)](https://www.npmjs.com/package/@designcheck/mkb-audit)
[![license](https://img.shields.io/badge/license-MIT-2BC56B)](LICENSE)
[![DC](https://img.shields.io/badge/by-DesignCheck-08090B)](https://designcheck.nl)

Geen Chromium-download nodig. Geen account. Geen rate-limits met een gratis Google PSI-key.

```bash
npx @designcheck/mkb-audit https://mijnsite.nl
```

```
╭─────────────────────────────────────────────────────────╮
│  DesignCheck — MKB Site Audit                            │
╰─────────────────────────────────────────────────────────╯

URL        https://mijnsite.nl
Gemeten    2026-05-17T15:08:33.211Z
Duur       28.4s

OVERALL SCORE

   74 / 100   grade  C

   Lighthouse  82    NL-checks  60    SEO  85    Security  67


▸ LIGHTHOUSE (via Google PageSpeed Insights, mobile)
  Performance     78
  Accessibility   91
  Best Practices  92
  SEO             100

  Core Web Vitals: LCP 2.4 s  CLS 0.02  INP 198 ms  FCP 1.8 s

  Top issues:
    ! Render-blocking resources (480 ms)
    ! Unused JavaScript (240 KB)

▸ NL-SPECIFIEKE CHECKS 60/100
  ✗ KvK-nummer zichtbaar [HIGH]
     Geen KvK-nummer gevonden in footer of body. ACM verplicht dit.
     → Voeg "KvK 12345678" toe aan footer.
  ✓ AVG/Privacy-pagina link [HIGH]
     Privacy/AVG-link gevonden
  ...
```

## Waarom

Elke webdesign-audit voor MKB doet hetzelfde rondje: open Lighthouse, scroll door footer voor KvK, klik op privacy-pagina, check op cookies, kijk in `<head>` voor Schema.org. Dat duurt 15 minuten per site. Deze CLI doet het in 30 seconden + geeft een gestructureerd rapport.

Gebouwd door [DesignCheck](https://designcheck.nl) — een webdesign-bureau uit Mijdrecht — als interne tool. We open-sourcen 'm omdat de NL-MKB-markt geen vergelijkbare check heeft.

## Installatie

### Eenmalig draaien (geen install)
```bash
npx @designcheck/mkb-audit https://klant.nl
```

### Globaal installeren
```bash
npm install -g @designcheck/mkb-audit
mkb-audit https://klant.nl
```

### Vereist
- Node.js 18 of hoger
- Internet (Lighthouse loopt via Google's PSI-API)

## Gebruik

```bash
mkb-audit <url> [options]
```

### Opties

| Flag | Beschrijving |
|---|---|
| `-j, --json` | Output in JSON i.p.v. gekleurde markdown |
| `-o, --output <file>` | Schrijf rapport naar bestand |
| `-k, --key <key>` | PageSpeed API-key (of via `PAGESPEED_API_KEY` env) |
| `-s, --skip-lighthouse` | Skip Lighthouse-checks (sneller, alleen HTML/headers) |
| `--no-color` | Disable terminal-kleuren |
| `-v, --version` | Versie tonen |
| `-h, --help` | Help tonen |

### Voorbeelden

```bash
# Standaard audit
mkb-audit https://klant.nl

# Met API-key voor Lighthouse zonder rate-limit
PAGESPEED_API_KEY=AIza... mkb-audit https://klant.nl

# Schrijf naar bestand
mkb-audit https://klant.nl -o rapport.md

# JSON voor CI/CD pipelines
mkb-audit https://klant.nl --json -o audit.json

# Snel zonder Lighthouse (~3 sec)
mkb-audit https://klant.nl --skip-lighthouse
```

### Exit codes
- `0` — score ≥ 70 (goed)
- `1` — score 50-69 (verbeter-punten)
- `2` — score < 50 (actie nodig)
- `3` — fout tijdens audit

Bruikbaar in CI/CD: gebruik exit-code om builds te fail bij regressie.

## Wat wordt gemeten?

### Lighthouse (35% van score, via Google PSI)
- Performance · Accessibility · Best Practices · SEO scores
- Core Web Vitals — LCP, CLS, INP, FCP, TBT
- Top issues uit Lighthouse-audits

### NL-specifieke checks (25% van score)
- KvK-nummer in footer (ACM-verplicht)
- BTW-id (optioneel, B2B-trust)
- AVG/Privacy-pagina link
- Cookie-banner aanwezig (Cookiebot, CookieYes, OneTrust, Complianz, etc.)
- Contactgegevens (NL telefoon + e-mail)
- HTML `lang="nl"`
- NL-adres met postcode-patroon
- IBAN (info-only)

### SEO (25% van score)
- `<title>` met goede lengte (30-65 chars)
- meta description (120-160 chars)
- `rel="canonical"`
- Open Graph (4 tags: title, description, image, url)
- Twitter Card
- Schema.org JSON-LD (specifiek LocalBusiness/Organization)
- Precies 1 `<h1>`
- Image alt-text coverage
- `robots.txt`
- `sitemap.xml`
- Mobile viewport meta
- Favicon

### Security headers (15% van score)
- HTTPS + Strict-Transport-Security
- X-Content-Type-Options
- X-Frame-Options (of CSP frame-ancestors)
- Referrer-Policy
- Content-Security-Policy
- Permissions-Policy
- Server header sanitization

## Programmatische API

```js
import { runAudit } from '@designcheck/mkb-audit';

const report = await runAudit('https://klant.nl', {
  apiKey: process.env.PAGESPEED_API_KEY,
  skipLighthouse: false,
  onProgress: (msg) => console.log(`progress: ${msg}`),
});

console.log(report.summary.score); // 0-100
console.log(report.summary.grade); // A | B | C | D | F
```

## PageSpeed API-key (aanbevolen)

Zonder API-key gebruikt PSI gedeelde IP-quota's die snel uitgeput zijn (HTTP 429). Met een gratis Google-key heb je 25.000 queries/dag.

1. https://console.cloud.google.com/apis/library/pagespeedonline.googleapis.com → **Enable**
2. https://console.cloud.google.com/apis/credentials → **Create credentials → API key**
3. Restrict naar PageSpeed Insights API
4. Export: `export PAGESPEED_API_KEY=AIza...`

## Roadmap

- [ ] **v0.2** — JSON-schema voor output + structured-data validatie via schema.org Validator
- [ ] **v0.3** — Branch-vergelijking (`mkb-audit diff base.json head.json`) voor CI/CD-regressie
- [ ] **v0.4** — Multi-page crawl (max 25 pagina's)
- [ ] **v0.5** — HTML-rapport met grafieken (voor klant-mailings)
- [ ] **v0.6** — Plugin-API voor eigen checks
- [ ] **v1.0** — `npx @designcheck/mkb-audit-monitor` continue monitoring (daily cron met alerts)

## Contributing

Pull requests welkom. Stick to one check per PR. Voor NL-specifieke checks: documenteer de bron (ACM, AVG-artikel, etc.) in de PR-beschrijving.

## License

MIT © 2026 [DesignCheck](https://designcheck.nl) — Twan van Hulst + Lorenzo Ruisi

---

Een tool van [designcheck.nl](https://designcheck.nl) · Webdesign-bureau uit Mijdrecht.
