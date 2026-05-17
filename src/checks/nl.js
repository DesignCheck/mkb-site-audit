// NL-specifieke checks: KvK, AVG, cookies, taal, footer-compliance.
// Specifiek voor Nederlandse MKB-sites — wat de ACM en KvK verwachten.

const KVK_REGEX = /\b(KvK|Kamer van Koophandel)[\s.:-]*([0-9]{8})\b/i;
const KVK_LOOSE = /\b([0-9]{8})\s*(?:KvK)?/i;
const BTW_REGEX = /\bNL[0-9]{9}B[0-9]{2}\b/;
const IBAN_REGEX = /\bNL[0-9]{2}\s?[A-Z]{4}\s?[0-9]{4}\s?[0-9]{4}\s?[0-9]{2}\b/;
const PHONE_NL = /(\+31|0031|0)\s?6\s?[0-9]{2}[\s-]?[0-9]{2}[\s-]?[0-9]{2}[\s-]?[0-9]{2}|(\+31|0031|0)\s?[1-5]\s?[0-9]{2}[\s-]?[0-9]{6}/;

const COOKIE_VENDORS = [
  'cookiebot', 'cookieyes', 'usercentrics', 'onetrust', 'osano',
  'iubenda', 'cookieconsent', 'cookiefirst', 'borlabs', 'complianz',
];

const AVG_LINK_PATTERNS = [
  /privacy[-_ ]?(verklaring|beleid|statement|policy)/i,
  /privacy\.html?$/i,
  /\/privacy\/?$/i,
  /algemene[-_ ]?voorwaarden/i,
  /\/voorwaarden\/?$/i,
  /cookie[-_ ]?beleid/i,
];

export function runNlChecks($, page) {
  const checks = [];
  const html = page.html;
  const footerText = $('footer').text() + ' ' + $('[class*="footer"]').text();
  const fullText = $('body').text();

  // 1. KvK-nummer in footer of body
  const kvkMatch = footerText.match(KVK_REGEX) || html.match(KVK_REGEX);
  checks.push({
    id: 'kvk_number',
    label: 'KvK-nummer zichtbaar',
    pass: !!kvkMatch,
    detail: kvkMatch ? `KvK ${kvkMatch[2]}` : 'Geen KvK-nummer gevonden in footer of body. ACM verplicht dit voor alle commerciële sites.',
    severity: 'high',
    fix: 'Voeg "KvK 12345678" toe aan footer.',
  });

  // 2. BTW-nummer (optioneel, maar good practice voor B2B)
  const btwMatch = fullText.match(BTW_REGEX);
  checks.push({
    id: 'btw_number',
    label: 'BTW-nummer aanwezig',
    pass: !!btwMatch,
    detail: btwMatch ? `${btwMatch[0]}` : 'Geen BTW-nummer (optioneel, maar verhoogt B2B-vertrouwen).',
    severity: 'low',
    fix: 'Voeg BTW-id toe naast KvK in footer (vorm: NL123456789B01).',
  });

  // 3. Privacy/AVG-link
  const links = $('a[href]').map((_, el) => $(el).attr('href') + ' ' + $(el).text()).get().join(' ');
  const hasAvgLink = AVG_LINK_PATTERNS.some(p => p.test(links));
  checks.push({
    id: 'avg_link',
    label: 'AVG/Privacy-pagina link',
    pass: hasAvgLink,
    detail: hasAvgLink ? 'Privacy/AVG-link gevonden' : 'Geen privacy- of voorwaarden-link gevonden. AVG vereist toegankelijk privacybeleid.',
    severity: 'high',
    fix: 'Voeg een /privacy of /algemene-voorwaarden link in footer.',
  });

  // 4. Cookie-banner
  const htmlLower = html.toLowerCase();
  const cookieVendor = COOKIE_VENDORS.find(v => htmlLower.includes(v));
  const cookieMention = /cookie/i.test(html) && /accepteer|toestaan|consent|akkoord/i.test(html);
  const hasCookies = !!cookieVendor || cookieMention;
  checks.push({
    id: 'cookie_banner',
    label: 'Cookie-banner aanwezig',
    pass: hasCookies,
    detail: cookieVendor
      ? `Cookie-vendor gedetecteerd: ${cookieVendor}`
      : (cookieMention ? 'Cookie-banner mention gevonden (custom?)' : 'Geen cookie-banner gedetecteerd. Vereist als je analytics/marketing-cookies plaatst.'),
    severity: hasCookies ? 'low' : 'medium',
    fix: 'Voeg Cookiebot/CookieYes/Complianz toe of implementeer custom AVG-conform banner.',
  });

  // 5. Contact-mogelijkheid (NL telefoon of e-mail)
  const hasPhone = PHONE_NL.test(fullText);
  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(fullText);
  const hasContact = hasPhone || hasEmail;
  checks.push({
    id: 'contact_info',
    label: 'Contactgegevens aanwezig',
    pass: hasContact,
    detail: [hasPhone && 'telefoon', hasEmail && 'email'].filter(Boolean).join(' + ') || 'Geen telefoon of e-mail gevonden',
    severity: hasContact ? 'low' : 'high',
    fix: 'Voeg minimaal een e-mailadres + telefoonnummer toe (NL-prospects bellen liever dan formulier).',
  });

  // 6. Taal-attribuut
  const lang = $('html').attr('lang') || '';
  const isNl = lang.toLowerCase().startsWith('nl');
  checks.push({
    id: 'html_lang',
    label: 'HTML lang="nl"',
    pass: isNl,
    detail: lang ? `lang="${lang}"` : 'Geen lang-attribuut',
    severity: 'medium',
    fix: 'Voeg lang="nl" toe aan <html> tag voor screen-readers en zoekmachines.',
  });

  // 7. NL adresgegevens (postcode-patroon)
  const hasPostcode = /\b[1-9][0-9]{3}\s?[A-Z]{2}\b/.test(fullText);
  checks.push({
    id: 'nl_address',
    label: 'NL-adres in footer',
    pass: hasPostcode,
    detail: hasPostcode ? 'Postcode-patroon gevonden' : 'Geen NL-postcode gevonden. Versterkt lokale SEO + ACM-compliance.',
    severity: 'low',
    fix: 'Voeg straat + huisnr + postcode + plaats toe (mag in footer of contact-pagina).',
  });

  // 8. IBAN (voor facturatie-pagina, maakt B2B-deal trust groter)
  const hasIban = IBAN_REGEX.test(fullText);
  // Note: not a hard fail, just informational
  if (hasIban) {
    checks.push({
      id: 'iban',
      label: 'IBAN aanwezig (optioneel)',
      pass: true,
      detail: 'IBAN gedetecteerd — goede zichtbaarheid voor zakelijke klanten.',
      severity: 'info',
    });
  }

  // Calculate score: each check gets weight by severity, pass = weight, fail = 0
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
