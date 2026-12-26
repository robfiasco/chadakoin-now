// Writes the standalone legal pages into the web export from lib/legal.ts,
// the same text the in-app screens render. Plain HTML, readable without
// JavaScript. Runs after `expo export` (see vercel.json buildCommand) and
// overwrites the app shells Expo writes for the privacy and terms routes.
//
//   node lib/buildLegalPages.mjs [outDir=dist]
//
// Lives in lib/ rather than scripts/, which .vercelignore drops from builds.

import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { PRIVACY, TERMS, LEGAL_FOOTER } from './legal.ts';

const outDir = process.argv[2] ?? 'dist';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Email addresses become mailto links; everything else is plain text.
const text = s => esc(s).replace(/[\w.+-]+@chadakoindigital\.com/g, m => `<a href="mailto:${m}">${m}</a>`);

function block(b) {
  if (b.bullets) {
    return `<ul>${b.bullets.map(x => `<li>${typeof x === 'string' ? text(x) : `<strong>${text(x.label)}</strong> ${text(x.text)}`}</li>`).join('')}</ul>`;
  }
  return `<p>${b.label ? `<strong>${text(b.label)}</strong> ` : ''}${text(b.p)}</p>`;
}

function page(doc, path) {
  const body = doc.sections
    .map(s => `<h2>${text(s.title)}</h2>\n${s.blocks.map(block).join('\n')}`)
    .join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(doc.title)} — Chadakoin Now</title>
<meta name="description" content="${esc(doc.title)} for Chadakoin Now, a free local information app for Jamestown, NY." />
<link rel="canonical" href="https://now.chadakoindigital.com${path}" />
<style>
  :root { color-scheme: dark; --bg: #030a12; --text: #e2e8f0; --muted: #94a3b8; --accent: #22d3ee; --border: rgba(255,255,255,0.1); }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; padding: 32px 16px 64px; }
  main { max-width: 720px; margin: 0 auto; }
  h1 { font-size: 28px; line-height: 1.2; margin: 0 0 4px; letter-spacing: -0.4px; }
  h1 span { color: var(--accent); }
  h2 { font-size: 18px; margin: 32px 0 8px; color: var(--accent); }
  p, li { overflow-wrap: anywhere; }
  .updated { color: var(--muted); font-size: 14px; margin: 0 0 24px; }
  a { color: var(--accent); }
  ul { padding-left: 20px; }
  li { margin-bottom: 6px; }
  footer { margin-top: 48px; padding-top: 24px; border-top: 1px solid var(--border); color: var(--muted); font-size: 14px; }
</style>
</head>
<body>
<main>
<h1>Chadakoin <span>Now</span> — ${esc(doc.title)}</h1>
<p class="updated">Last updated: ${esc(doc.updated)}</p>
<p>${text(doc.intro)}</p>
${body}
<footer>${esc(LEGAL_FOOTER)} · <a href="/">Open Chadakoin Now</a></footer>
</main>
</body>
</html>
`;
}

mkdirSync(outDir, { recursive: true });
const pages = [
  ['privacy.html', PRIVACY, '/privacy'],
  ['privacy-policy.html', PRIVACY, '/privacy-policy'],
  ['terms.html', TERMS, '/terms'],
];
for (const [file, doc, path] of pages) {
  writeFileSync(join(outDir, file), page(doc, path));
  console.log(`legal pages: wrote ${join(outDir, file)}`);
}
