// Checks that the Fern docs match openapi.yaml:
// 1. Every public operation is listed in the fern/docs.yml sidebar exactly once.
// 2. Every operation the sidebar lists exists and is public.
// 3. Every link to an API reference page, in the pages fern/docs.yml uses, points to a public operation or a sidebar section.
// Public means the operation has no `x-fern-ignore: true`. Fern names each operation's page after its operationId in kebab case.
// Usage: node scripts/check-docs-sync.mjs (needs js-yaml@4.1.0)
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const spec = yaml.load(fs.readFileSync(path.join(root, 'openapi.yaml'), 'utf8'));
const docs = yaml.load(fs.readFileSync(path.join(root, 'fern/docs.yml'), 'utf8'));
const METHODS = ['get', 'put', 'post', 'patch', 'delete'];
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase();

const publicOps = new Map();
const internalOps = new Set();
for (const [p, item] of Object.entries(spec.paths || {}))
  for (const m of METHODS) {
    const op = item[m];
    if (!op) continue;
    const key = `${m.toUpperCase()} ${p}`;
    if (op['x-fern-ignore']) internalOps.add(key);
    else publicOps.set(key, op.operationId);
  }

const api = docs.navigation.find((entry) => entry.api);
const listed = [];
const sectionSlugs = new Set([api.slug]);
(function walk(node) {
  if (Array.isArray(node)) return node.forEach(walk);
  if (!node || typeof node !== 'object') return;
  if (typeof node.endpoint === 'string') listed.push(node.endpoint);
  if (typeof node.slug === 'string') sectionSlugs.add(node.slug);
  for (const [k, v] of Object.entries(node)) {
    if (k !== 'endpoint' && v && typeof v === 'object') {
      if (!Array.isArray(v) && !('slug' in v) && !('endpoint' in v) && 'contents' in v) sectionSlugs.add(kebab(k));
      walk(v);
    }
  }
})(api.layout);

const errors = [];
const counts = new Map();
for (const e of listed) counts.set(e, (counts.get(e) || 0) + 1);
for (const key of publicOps.keys()) if (!counts.has(key)) errors.push(`Public operation missing from fern/docs.yml: ${key}`);
for (const [e, n] of counts) {
  if (n > 1) errors.push(`Listed ${n} times in fern/docs.yml: ${e}`);
  if (internalOps.has(e)) errors.push(`Internal operation listed in fern/docs.yml: ${e}`);
  else if (!publicOps.has(e)) errors.push(`fern/docs.yml lists an operation that does not exist: ${e}`);
}

const pageSlugs = new Set([...publicOps.values()].map(kebab));
// Full page address of each public operation: /<api slug>/<top-level section slug>/<operationId in kebab case>.
// Sub-sections use skip-slug, so only the top-level section adds a segment.
const pageUrls = new Set();
const sectionUrls = new Set([`/${api.slug}`]);
for (const item of api.layout) {
  const key = Object.keys(item)[0];
  const node = item[key];
  const top = key === 'section' ? item.slug : (node && node.slug) || kebab(key);
  sectionUrls.add(`/${api.slug}/${top}`);
  const eps = [];
  (function collect(n) { if (Array.isArray(n)) return n.forEach(collect); if (!n || typeof n !== 'object') return; if (typeof n.endpoint === 'string') eps.push(n.endpoint); Object.values(n).forEach((v) => v && typeof v === 'object' && collect(v)); })(key === 'section' ? item.contents : node);
  for (const e of eps) if (publicOps.has(e)) pageUrls.add(`/${api.slug}/${top}/${kebab(publicOps.get(e))}`);
}
const pagesDir = path.join(root, 'fern/pages');
// Only pages the docs use: every ./pages/*.mdx that fern/docs.yml names.
const usedPages = [...new Set([...fs.readFileSync(path.join(root, 'fern/docs.yml'), 'utf8').matchAll(/\.\/pages\/([\w.-]+\.mdx)/g)].map((m) => m[1]))];
for (const file of usedPages) {
  if (!fs.existsSync(path.join(pagesDir, file))) { errors.push(`fern/docs.yml names a page that does not exist: pages/${file}`); continue; }
  const text = fs.readFileSync(path.join(pagesDir, file), 'utf8');
  for (const m of text.matchAll(new RegExp(`\\]\\((/${api.slug}/[^)#\\s]*)`, "g"))) {
    const url = m[1].replace(/\/$/, '');
    if (!pageUrls.has(url) && !sectionUrls.has(url)) errors.push(`fern/pages/${file} links to a page that does not exist: ${m[1]}`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} problem(s). openapi.yaml and the Fern docs are out of sync.`);
  process.exit(1);
}
console.log(`Docs in sync: ${publicOps.size} public operations listed once each; all page links resolve.`);
