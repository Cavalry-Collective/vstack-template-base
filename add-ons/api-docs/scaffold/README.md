# API documentation scaffold

Copy this folder to initialise a public API documentation repository that already satisfies all checks defined in the [api-docs add-on](../README.md).

## Getting started

1. Copy all files in this folder, including `.github/` and `.spectral.yaml`, to the root of a new repository.
2. Replace all placeholders enclosed in angle brackets, such as `<Product>` and `<n>`.
3. Replace `example` in `fern/fern.config.json` and `fern/docs.yml` with your Fern organization name. Replace `api.example.com`, `docs.example.com`, and `api@example.com` with the actual addresses.
4. Configure the `FERN_TOKEN` and `CONTRACT_TEST_API_KEY` repository secrets and the `CONTRACT_TEST_BASE_URL` repository variable.
5. Run the commands listed in `CLAUDE.md` and verify that all checks pass.
6. Replace the Projects example with your product's first real resource.
7. On launch day, set the repository variable `API_LAUNCHED` to `true`.

## What it contains

| File | Purpose |
|---|---|
| `openapi.yaml` | An example resource with list, get, and update operations, shared error definitions, cursor-based pagination, and one webhook. |
| `.spectral.yaml` | Linting rules that enforce the add-on's conventions. |
| `fern/docs.yml` | The documentation guides and one API reference section, organised in the agreed order. |
| `fern/pages/` | Starter pages for each guide, each with a `description`. |
| `scripts/check-docs-sync.mjs` | Fails if the sidebar and API specification are inconsistent or a guide contains a broken link. |
| `scripts/check-guide-examples.mjs` | Fails if a JSON block in a guide does not conform to its named schema. |
| `scripts/check-no-drafts.mjs` | Prevents publishing to the live site if any `data-draft` marker is present. |
| `.github/workflows/check.yml` | Runs linting and validation checks on every pull request, including breaking-change checks after launch. |
| `.github/workflows/preview-docs.yml` | Publishes the documentation to a stable preview URL after every merge. |
| `.github/workflows/publish-docs.yml` | Publishes the documentation from a reviewed commit to the live site. |
| `.github/workflows/contract-test.yml` | Replays the read-operation examples against the test deployment. |
| `CLAUDE.md` | Documents the commands and project decisions for the API documentation repository. |

GitHub only runs workflows defined in the repository root's `.github/workflows/` directory. The workflows in this scaffold remain inactive until you copy them to the correct location.
