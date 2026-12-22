# CLAUDE.md

This repository holds the <Product> public API definition and its Fern docs site.

Follow the api-docs add-on in the product repository: `add-ons/api-docs/README.md`. This file records only the commands and this project's decisions.

## Layout

| Path | What it is |
|---|---|
| `openapi.yaml` | The API definition and the source of truth |
| `fern/docs.yml` | Site settings and sidebar |
| `fern/pages/` | Guide pages and section overviews |
| `scripts/` | The docs checks |
| `.spectral.yaml` | The convention rules |
| `.github/workflows/` | Check, preview, publish, and contract test |

## Commands

```bash
npx -y @redocly/cli@1.34.3 lint openapi.yaml
npx -y @stoplight/spectral-cli@6.17.0 lint openapi.yaml --fail-severity error
npm install --no-save --no-package-lock js-yaml@4.1.0 ajv@8.17.1 ajv-formats@3.0.1
node scripts/check-docs-sync.mjs
node scripts/check-guide-examples.mjs
node scripts/check-no-drafts.mjs
cd fern && npx -y fern-api@5.159.3 check
cd fern && npx -y fern-api@5.159.3 docs dev
gh workflow run publish-docs.yml --ref main -f ref=<commit-sha>
```

Verify a live publish with `curl -sL <page-url>.md`.

## Project decisions

| Decision | Value |
|---|---|
| Live docs URL | https://docs.example.com |
| API base URL | https://api.example.com/external/v1 |
| Permission roles, lowest first | Viewer, Admin |
| Launched | No |
