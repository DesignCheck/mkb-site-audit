#!/usr/bin/env node
import { Command } from 'commander';
import { runAudit } from '../src/index.js';
import { renderMarkdown } from '../src/output/markdown.js';
import { renderJson } from '../src/output/json.js';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const program = new Command();

program
  .name('mkb-audit')
  .description('Audit-CLI voor NL-MKB websites — Lighthouse + NL-specifieke checks.')
  .version('0.1.0', '-v, --version')
  .argument('<url>', 'URL van de website om te auditen (incl. https://)')
  .option('-j, --json', 'Output in JSON-format i.p.v. markdown')
  .option('-o, --output <file>', 'Schrijf rapport naar bestand i.p.v. stdout')
  .option('-k, --key <key>', 'PageSpeed API-key (env: PAGESPEED_API_KEY)')
  .option('-s, --skip-lighthouse', 'Skip Lighthouse-checks (sneller, alleen HTML/headers)')
  .option('--no-color', 'Disable colored output')
  .addHelpText('after', `
Voorbeeld:
  $ mkb-audit https://klantsite.nl
  $ mkb-audit https://klantsite.nl --json --output rapport.json
  $ PAGESPEED_API_KEY=AIza... mkb-audit https://klantsite.nl

Meer info: https://designcheck.nl
`)
  .action(async (url, opts) => {
    if (!/^https?:\/\//.test(url)) {
      console.error(`Error: URL moet beginnen met http:// of https:// (kreeg: ${url})`);
      process.exit(1);
    }

    const apiKey = opts.key || process.env.PAGESPEED_API_KEY || null;
    const useColor = opts.color !== false && process.stdout.isTTY;

    try {
      const report = await runAudit(url, {
        apiKey,
        skipLighthouse: opts.skipLighthouse,
        onProgress: (msg) => {
          if (!opts.json) process.stderr.write(`  · ${msg}\n`);
        },
      });

      const output = opts.json
        ? renderJson(report)
        : renderMarkdown(report, { color: useColor && !opts.output });

      if (opts.output) {
        await writeFile(resolve(opts.output), output, 'utf8');
        process.stderr.write(`\n✓ Rapport geschreven naar ${opts.output}\n`);
      } else {
        process.stdout.write(output + '\n');
      }

      // Exit code: 0 als score >= 70, 1 als 50-69, 2 als <50
      const score = report.summary?.score ?? 100;
      process.exit(score >= 70 ? 0 : score >= 50 ? 1 : 2);
    } catch (err) {
      console.error(`\nError tijdens audit: ${err.message}`);
      if (process.env.DEBUG) console.error(err.stack);
      process.exit(3);
    }
  });

program.parse();
