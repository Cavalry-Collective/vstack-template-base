# API docs skeleton

To start a public API docs repository that already passes every gate in the [api-docs add-on](../README.md), copy this folder.

## Use it

1. Copy every file in this folder, including `.github/` and `.spectral.yaml`, to the root of a new repository.
2. Replace each placeholder in angle brackets, such as `<Product>` and `<n>`.
3. Replace `example` in `fern/fern.config.json` and `fern/docs.yml` with the Fern organization, and replace `api.example.com`, `docs.example.com` and `api@example.com` with the real addresses.
4. Add the `FERN_TOKEN` and `CONTRACT_TEST_API_KEY` secrets and the `CONTRACT_TEST_BASE_URL` variable to the repository.
5. Run the commands in `CLAUDE.md` and confirm that each passes.
6. Replace the Projects example with the product's first real resource.
7. On launch day, set the repository variable `API_LAUNCHED` to `true`.

## What it contains

| File | Purpose |
|---|---|
| `openapi.yaml` | One resource with list, get, and update, the shared errors, cursor paging, and one webhook |
| `.spectral.yaml` | The add-on's conventions as lint rules |
| `fern/docs.yml` | The guide set and one reference section in the agreed order |
| `fern/pages/` | A starter page for each guide, each with a `description` |
| `scripts/check-docs-sync.mjs` | Fails when the sidebar and the spec disagree, or a guide link is broken |
| `scripts/check-guide-examples.mjs` | Fails when a guide-page JSON block breaks its named schema |
| `scripts/check-no-drafts.mjs` | Fails the live publish on any `data-draft` marker |
| `.github/workflows/check.yml` | Runs the lint and checks on every pull request, and the breaking-change check after launch |
| `.github/workflows/preview-docs.yml` | Publishes every merge to one stable preview URL |
| `.github/workflows/publish-docs.yml` | Publishes one reviewed commit to the live site |
| `.github/workflows/contract-test.yml` | Replays the read examples against the test deployment |
| `CLAUDE.md` | Commands and project decisions for the docs repository |

GitHub runs workflows only from the repository root, so the workflows here are inactive until you copy them.
