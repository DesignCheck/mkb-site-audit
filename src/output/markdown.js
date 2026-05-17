// Markdown report renderer met optionele kleurcodering voor terminal-output.

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
};

function color(c, opts) {
  return (str) => opts?.color ? `${ANSI[c]}${str}${ANSI.reset}` : str;
}

function scoreBadge(score, opts) {
  if (score == null) return color('gray', opts)('—');
  if (score >= 90) return color('green', opts)(`${score}`);
  if (score >= 70) return color('yellow', opts)(`${score}`);
  return color('red', opts)(`${score}`);
}

function gradeBadge(grade, opts) {
  const c = grade === 'A' ? 'green' : grade === 'B' ? 'cyan' : grade === 'C' ? 'yellow' : 'red';
  return color(c, opts)(color('bold', opts)(grade));
}

function checkSymbol(pass, severity, opts) {
  if (severity === 'info') return color('gray', opts)('ℹ');
  return pass ? color('green', opts)('✓') : color('red', opts)('✗');
}

function severityTag(s, opts) {
  const c = s === 'high' ? 'red' : s === 'medium' ? 'yellow' : s === 'low' ? 'blue' : 'gray';
  return color(c, opts)(`[${s.toUpperCase()}]`);
}

function renderCheckList(checks, opts) {
  const lines = [];
  for (const c of checks) {
    const sym = checkSymbol(c.pass, c.severity, opts);
    const sev = severityTag(c.severity || 'low', opts);
    lines.push(`  ${sym} ${color('bold', opts)(c.label)} ${sev}`);
    if (c.detail) lines.push(`     ${color('dim', opts)(c.detail)}`);
    if (!c.pass && c.fix) lines.push(`     ${color('cyan', opts)('→ ' + c.fix)}`);
  }
  return lines.join('\n');
}

export function renderMarkdown(report, opts = {}) {
  const lines = [];
  const c = (col) => color(col, opts);

  lines.push(c('bold')(`╭─────────────────────────────────────────────────────────╮`));
  lines.push(c('bold')(`│  DesignCheck — MKB Site Audit                            │`));
  lines.push(c('bold')(`╰─────────────────────────────────────────────────────────╯`));
  lines.push('');
  lines.push(`${c('dim')('URL')}        ${report.url}`);
  if (report.final_url !== report.url) lines.push(`${c('dim')('Final')}      ${report.final_url}`);
  lines.push(`${c('dim')('Gemeten')}    ${report.audited_at}`);
  lines.push(`${c('dim')('Duur')}       ${(report.duration_ms / 1000).toFixed(1)}s`);
  lines.push('');

  // Summary banner
  const s = report.summary || {};
  lines.push(c('bold')('OVERALL SCORE'));
  lines.push('');
  const big = s.score != null ? `   ${scoreBadge(s.score, opts)} / 100   ${c('dim')('grade')} ${gradeBadge(s.grade, opts)}` : `   ${c('gray')('— niet beschikbaar')}`;
  lines.push(big);
  lines.push('');
  if (s.buckets) {
    lines.push(`   ${c('dim')('Lighthouse')}  ${scoreBadge(s.buckets.lighthouse, opts)}    ${c('dim')('NL-checks')}  ${scoreBadge(s.buckets.nl, opts)}    ${c('dim')('SEO')}  ${scoreBadge(s.buckets.seo, opts)}    ${c('dim')('Security')}  ${scoreBadge(s.buckets.security, opts)}`);
  }
  lines.push('');
  lines.push('');

  // Lighthouse section
  if (report.lighthouse) {
    lines.push(c('bold')(c('blue')('▸ LIGHTHOUSE')) + c('dim')(' (via Google PageSpeed Insights, mobile)'));
    lines.push('');
    if (report.lighthouse.error) {
      lines.push(`  ${c('red')('✗')} ${report.lighthouse.error}`);
    } else {
      const cats = report.lighthouse.categories || {};
      lines.push(`  ${c('dim')('Performance')}     ${scoreBadge(cats.performance, opts)}`);
      lines.push(`  ${c('dim')('Accessibility')}   ${scoreBadge(cats.accessibility, opts)}`);
      lines.push(`  ${c('dim')('Best Practices')}  ${scoreBadge(cats.best_practices, opts)}`);
      lines.push(`  ${c('dim')('SEO')}             ${scoreBadge(cats.seo, opts)}`);
      lines.push('');
      const v = report.lighthouse.vitals || {};
      lines.push(`  ${c('dim')('Core Web Vitals:')} LCP ${c('bold')(v.lcp || '—')}  CLS ${c('bold')(v.cls || '—')}  INP ${c('bold')(v.inp || '—')}  FCP ${c('bold')(v.fcp || '—')}`);
      if (report.lighthouse.issues?.length) {
        lines.push('');
        lines.push(`  ${c('dim')('Top issues:')}`);
        for (const iss of report.lighthouse.issues) {
          lines.push(`    ${c('yellow')('!')} ${iss.title}${iss.display ? ` ${c('dim')('(' + iss.display + ')')}` : ''}`);
        }
      }
    }
    lines.push('');
    lines.push('');
  }

  // NL checks
  if (report.nl) {
    lines.push(c('bold')(c('blue')('▸ NL-SPECIFIEKE CHECKS')) + ` ${scoreBadge(report.nl.score, opts)}/100`);
    lines.push('');
    lines.push(renderCheckList(report.nl.checks, opts));
    lines.push('');
    lines.push('');
  }

  // SEO checks
  if (report.seo) {
    lines.push(c('bold')(c('blue')('▸ SEO')) + ` ${scoreBadge(report.seo.score, opts)}/100`);
    lines.push('');
    lines.push(renderCheckList(report.seo.checks, opts));
    lines.push('');
    lines.push('');
  }

  // Security
  if (report.security) {
    lines.push(c('bold')(c('blue')('▸ SECURITY HEADERS')) + ` ${scoreBadge(report.security.score, opts)}/100`);
    lines.push('');
    lines.push(renderCheckList(report.security.checks, opts));
    lines.push('');
    lines.push('');
  }

  lines.push(c('dim')('───────────────────────────────────────────────────────────'));
  lines.push(c('dim')(`  Gemaakt met @designcheck/mkb-audit — https://designcheck.nl`));
  lines.push(c('dim')(`  Voeg een PAGESPEED_API_KEY env var toe voor onbeperkte Lighthouse-runs.`));

  return lines.join('\n');
}
