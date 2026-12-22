// Checks that the public docs contain no draft content: text wrapped in a `data-draft` marker,
// which waits for the owner's review. Public content is every page fern/docs.yml uses, every
// operation without `x-fern-ignore: true`, and every component those operations reference.
// The publish workflow runs this before it publishes. Pull requests may still merge drafts, so the
// owner can review them on the preview site.
// Usage: node scripts/check-no-drafts.mjs (needs js-yaml@4.1.0)
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const spec = yaml.load(fs.readFileSync(path.join(root, 'openapi.yaml'), 'utf8'));
const docs = yaml.load(fs.readFileSync(path.join(root, 'fern/docs.yml'), 'utf8'));
const DRAFT = /data-draft/i;
const METHODS = ['get', 'put', 'post', 'delete'];
const problems = [];

const strip = (node) => {
  if (Array.isArray(node)) return node.filter((v) => !(v && v['x-fern-ignore'] === true)).map(strip);
  if (!node || typeof node !== 'object') return node;
  return Object.fromEntries(
    Object.entries(node)
      .filter(([, v]) => !(v && typeof v === 'object' && v['x-fern-ignore'] === true))
      .map(([k, v]) => [k, strip(v)]),
  );
};

const findDrafts = (node, where) => {
  if (typeof node === 'string') {
    if (DRAFT.test(node)) problems.push(where);
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) findDrafts(v, `${where}/${k}`);
  }
};

const queue = [];
const seen = new Set();
const collectRefs = (node) => {
  if (Array.isArray(node)) return node.forEach(collectRefs);
  if (!node || typeof node !== 'object') return;
  if (typeof node.$ref === 'string' && node.$ref.startsWith('#/components/') && !seen.has(node.$ref)) {
    seen.add(node.$ref);
    queue.push(node.$ref);
  }
  Object.values(node).forEach(collectRefs);
};

for (const [p, item] of Object.entries(spec.paths || {}))
  for (const m of METHODS) {
    const op = item[m];
    if (!op || op['x-fern-ignore']) continue;
    const publicOp = strip(op);
    findDrafts(publicOp, `${m.toUpperCase()} ${p}`);
    collectRefs(publicOp);
  }
findDrafts(spec.info, 'info');
findDrafts(spec.tags, 'tags');

while (queue.length) {
  const ref = queue.shift();
  const [, , kind, name] = ref.split('/');
  const raw = spec.components?.[kind]?.[name];
  if (raw?.['x-fern-ignore'] === true) continue;
  const component = strip(raw);
  findDrafts(component, ref.slice(2));
  collectRefs(component);
}

const pages = new Set();
(function walk(node) {
  if (Array.isArray(node)) return node.forEach(walk);
  if (!node || typeof node !== 'object') return;
  for (const key of ['path', 'summary'])
    if (typeof node[key] === 'string' && node[key].endsWith('.mdx')) pages.add(node[key]);
  Object.values(node).forEach(walk);
})(docs.navigation);
for (const page of pages) {
  const lines = fs.readFileSync(path.join(root, 'fern', page), 'utf8').split('\n');
  lines.forEach((line, i) => DRAFT.test(line) && problems.push(`fern/${page.replace(/^\.\//, '')}:${i + 1}`));
}

if (problems.length) {
  console.error('The public docs contain draft content. Confirm or remove it before publishing:');
  for (const where of problems) console.error(`- ${where}`);
  process.exit(1);
}
console.log('No draft content in the public docs.');
