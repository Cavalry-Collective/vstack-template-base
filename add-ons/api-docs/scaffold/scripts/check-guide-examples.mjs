// Checks that every JSON example in the guide pages matches a schema in openapi.yaml.
// Put an MDX comment naming the schema on the line before each ```json block:
//   {/* schema: ProjectPage */}
// A JSON block with no schema comment fails, so no example escapes the check.
// Usage: node scripts/check-guide-examples.mjs (needs js-yaml@4.1.0, ajv@8.17.1, ajv-formats@3.0.1)
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const spec = yaml.load(fs.readFileSync(path.join(root, 'openapi.yaml'), 'utf8'));
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema({ $id: 'openapi', components: spec.components });

const pagesDir = path.join(root, 'fern/pages');
const problems = [];
let checked = 0;
for (const file of fs.readdirSync(pagesDir).filter((f) => f.endsWith('.mdx'))) {
  const lines = fs.readFileSync(path.join(pagesDir, file), 'utf8').split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() !== '```json') continue;
    const end = lines.indexOf('```', i + 1);
    const where = `fern/pages/${file}:${i + 1}`;
    const marker = (lines[i - 1] || '').match(/\{\/\*\s*schema:\s*(\w+)\s*\*\/\}/);
    if (!marker) { problems.push(`${where}: JSON block has no {/* schema: Name */} comment above it`); continue; }
    const validate = ajv.getSchema(`openapi#/components/schemas/${marker[1]}`);
    if (!validate) { problems.push(`${where}: schema ${marker[1]} does not exist in openapi.yaml`); continue; }
    let example;
    try { example = JSON.parse(lines.slice(i + 1, end).join('\n')); } catch (e) { problems.push(`${where}: invalid JSON (${e.message})`); continue; }
    checked++;
    if (!validate(example)) problems.push(`${where}: does not match ${marker[1]}: ${ajv.errorsText(validate.errors)}`);
    i = end;
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s) in guide-page examples.`);
  process.exit(1);
}
console.log(`Guide examples valid: ${checked} JSON block(s) match their schemas.`);
