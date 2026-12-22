# Add-on: Public API docs

This add-on covers the documentation site for an API that outside developers call. It includes the API definition, guide pages, the endpoint reference, examples that work in Try it, change marking, review, and release.

It does not cover the API's own design. Paths, methods, requests, responses, and status codes follow *RESTful conventions* in `apps/backend/CLAUDE.md`.

The default tooling is a hand-written OpenAPI 3.1 file rendered by [Fern](https://buildwithfern.com), linted by Redocly and Spectral.

## Prerequisites

- The product has a stable credential for outside callers, such as workspace API keys.
- The product has a demo workspace that integrators can read with their own key or a shared key.

## Common rules

- Keep one hand-written `openapi.yaml` as the source of truth. Treat bundles, Swagger pages, and the rendered site as build outputs.
- Keep the docs in their own repository or folder, with its own `CLAUDE.md` that records these rules and the commands.
- Document only what the product already does. Every endpoint, field, permission, ID format, number, and example comes from the code or an owner decision. When a fact is missing, leave it out and tell the owner.
- Use the product's UI terms. Build a glossary of public names against internal names before the first endpoint.
- Update the docs in the same piece of work as the API change, and release both together. Keeping the docs current is the implementing agent's job.
- Pull the latest default branch before editing.
- Pin every CLI version in commands and workflows.

## Implementation areas

### Information architecture

- Start with these guide pages: Introduction, Authentication, Versioning, Pagination, Errors, Rate limits, Webhooks, Changelog.
- Add an MCP page only when the product runs an MCP server. Give one section per client, say how to authenticate, and add tool-approval and prompt-injection guidance.
- Order reference sections by the user's workflow, so a demo runs from top to bottom.
- Order operations inside a group: List, Create, Get, Update, Delete, then other actions.
- Keep a group to about 3 to 12 operations. Merge a one-operation group into its neighbour. Split a longer group by sub-resource.
- Give each section an overview page that defines the resource and links to its operations.
- List every operation explicitly under `navigation` in `fern/docs.yml`. Set `skip-slug: true` on sub-sections so page URLs stay stable.
- Keep public and internal operations in one spec. Mark internal ones `x-internal: true` and `x-fern-ignore: true`.
- Style the docs site with the product's marketing-site fonts, colours, and logo.

### Endpoint reference

- Write a summary of a verb and a noun. Use one verb per action across the path, `operationId`, and summary.
- Describe what the request does or returns, its default sort order, and any request-wide rule. Write nothing else in the operation description.
- Describe each parameter once, in its own description: allowed values, limits, default, and the error it causes.
- Describe every response field in its schema.
- End every operation description with a `Required permission:` line. Add a `Plan requirement:` line when a plan gates the operation.
- Declare on each operation every status code it can return. Define the wording of shared responses once, as components.
- Use one syntax for list-valued query parameters across the API.
- Describe the API, not the app's screens. Do not guess who calls an endpoint or why.
- Do not write lines that only say what the API does not do. Document a real caveat, such as an ID that changes on each upload.
- Write a description that contains `: ` as a block scalar (`description: |`). Do not put a `description` beside a `$ref`, because Fern ignores it.

### Examples and Try it

- Take every example from one seeded demo workspace in production. Mask personal data and use generic file names.
- Make every pre-filled ID and path resolve in that workspace, so Try it succeeds on the first call.
- Pre-fill required fields only.
- Say on the Introduction page which workspace the examples use, how to get access, and that its data can change.
- Use the base URL that works today.
- Keep JSON in guide pages valid against a named spec schema.

### Auth, errors, limits, and webhooks

- Authentication: name one credential, how to create and revoke it, and what access it inherits from its owner.
- Errors: list each status code once with its meaning. Separate "cannot see" (`404`) from "can see, cannot do" (`403`) and state the rule once.
- Errors: index every business error code on the Errors page, with its status and the action that raises it.
- Errors: show the request ID that every response returns, and tell callers to quote it to support.
- Pagination: use one page shape and one wording for the page-size and cursor parameters.
- Rate limits: publish the limits, their scope, the headers, and the retry behaviour.
- Versioning: say what counts as a breaking change, and how callers hear about changes.
- Webhooks: document the envelope, one payload example per event, signature steps with a tested code sample, the timeout, retries, duplicates, ordering, and how to recover missed events.
- Webhooks: keep the event list on one page. Keep `webhooks:` entries in the spec for other tools and hide them with `x-fern-ignore: true`.

### Change marking and preview

- Before launch, breaking changes need owner approval. After launch, make additive changes only. Never remove or rename a path, parameter, field, enum value, or `operationId`.
- Mark text that waits for owner review with one machine-detectable marker, such as `<span data-draft>`. Show it on the preview site only.
- Mark an operation that is not yet callable with `x-fern-availability: in-development`. Remove the mark when it ships. Do not present it as a step in a working flow.
- Add a dated changelog entry for every change that is not prose only.

### Review and release

- Publish every merge to the default branch to a stable Fern preview URL (`fern generate --docs --preview --id staging`).
- Publish live only through a manual workflow that takes an explicit commit on the default branch. Do not keep a local publish command.
- Never publish a draft marker. The live publish fails when it finds one.
- Run the proofread skill on every public text change before release.
- Show the owner each change as before and after, one item at a time. Record the commit the owner reviewed, and ask for a re-review only of what changed since.
- Paste owner-supplied text verbatim.
- Before the first release, audit each operation in a table: internal equivalent, anything unusual for an integrator, and contradictions with the app or other pages.

## Verify

Run these gates on every pull request and again in the live publish job:

- Redocly and Spectral lint with zero errors. Turn each written convention into a Spectral rule, such as the permission line and the `403` on role-gated operations.
- A sync check fails when a public operation is missing from `fern/docs.yml`, listed twice, or internal, or when a guide link points to a missing page.
- Example checks fail when a guide-page JSON block breaks its schema, or an example ID is not in the demo workspace fixture.
- `fern check` passes.
- A draft-marker check fails on any marker in public content.

For a wording-only change, prove that only prose changed by diffing the spec with all descriptions stripped.

After a live publish, fetch the changed pages with `curl -sL <page-url>.md` and confirm the new text. The CDN can serve the old page for about 20 seconds.

## Binds to a stack

The active stack pack identifies:

- where the API definition lives, and whether the backend generates or validates against it;
- the backend's request ID header and error envelope;
- the CI runner for the docs gates and the preview and publish workflows;
- the secret store for the Fern token.

## Interactions

- **Backend RESTful conventions:** the API shape comes from `apps/backend/CLAUDE.md`. Record any deliberate difference, such as cursor pagination, in the spec for that endpoint.
- **Base security:** never show a real key, secret, or personal data in an example.
- **test-mode:** point Try it at the production demo workspace, not a test sink.
- **saas-billing:** source each `Plan requirement:` line from the entitlement catalog.
- **multi-tenancy:** state in Authentication which organisation a key belongs to and that it cannot reach another.
