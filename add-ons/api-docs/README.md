# Add-on: Public API docs

This add-on covers the documentation site for an API that outside developers call. It includes the API definition, guide pages, the endpoint reference, examples and Try it, change marking, review, and release.

It does not cover the API's own design. Paths, methods, requests, responses, pagination, errors, and status codes follow *RESTful conventions* in `apps/backend/CLAUDE.md`.

The default tooling is a hand-written OpenAPI 3.1 file rendered by [Fern](https://buildwithfern.com), linted by Redocly and Spectral.

## Prerequisites

The product has a stable credential for outside callers, such as workspace API keys.

## Common rules

- Keep one hand-written `openapi.yaml` as the source of truth. Treat bundles, Swagger pages, and the rendered site as build outputs.
- Keep the docs in their own repository or folder. Its `CLAUDE.md` links to this add-on and records only the commands and the project's decisions.
- Document only what the product already does. Every endpoint, field, permission, ID format, number, and example comes from the code or an owner decision. When a fact is missing, leave it out and tell the owner.
- Use the product's UI terms. Build a glossary of public names against internal names before the first endpoint.
- Update the docs in the same piece of work as the API change, and release both together. Keeping the docs current is the implementing agent's job.
- Pin every CLI version in commands and workflows.

## Implementation areas

### Information architecture

- Start with these guide pages: Introduction, Authentication, Versioning, Pagination, Errors, Rate limits, Webhooks, Changelog.
- Add an MCP page only when the product runs an MCP server. Give one section per client, say how to authenticate, and add tool-approval and prompt-injection guidance. Say that Fern's docs-search MCP server is a separate server, or switch it off.
- Order reference sections by the user's workflow, so a demo runs from top to bottom.
- Order operations inside a group: List, Create, Get, Update, Delete, then other actions.
- Merge a one-operation group into its neighbour. Split a group that needs scrolling by sub-resource.
- Give each section an overview page that defines the resource and links to its operations.
- Give every page a `description` in its frontmatter. Fern builds `llms.txt` from it.
- List every operation explicitly under `navigation` in `fern/docs.yml`. Set `skip-slug: true` on sub-sections so page URLs stay stable.
- Keep public and internal operations in one spec. Mark internal ones `x-internal: true` and `x-fern-ignore: true`. A Spectral rule requires both flags on every `/internal/` path.
- Publish the bundled OpenAPI file, with internal operations removed, at a stable URL. Link it from the Introduction.
- Style the docs site with the product's marketing-site fonts, colours, and logo.

### Endpoint reference

- Write a summary of a verb and a noun. Use one verb per action across the path, `operationId`, and summary.
- Limit the operation description to what the request does or returns, its default sort order, request-wide rules, real caveats, and the permission lines. A real caveat is a fact that surprises callers, such as an ID that changes on each upload.
- State allowed values, limits, and defaults in schema keywords. Use the parameter's description for meaning, units, conditions, and the error it causes.
- For each update operation, say what happens to a field the caller omits.
- Describe every response field in its schema.
- End every operation description with a `Required permission:` line. Add a `Plan requirement:` line when a plan gates the operation.
- Declare on each operation every status code it can return. Define the wording of shared responses once, as components.
- Use one syntax for list-valued query parameters across the API.
- Describe the API, not the app's screens. Do not guess who calls an endpoint or why.
- Do not write lines that only say what the API does not do.
- Do not put a `description` beside a `$ref`, because Fern ignores it.

### Examples and Try it

- Take every example from one consistent, realistic data set. Mask personal data and use generic file names.
- Pre-fill required fields only.
- End the Introduction with one request the reader can copy and run, and the response it returns. Read the key from an environment variable.
- Use the base URL that works today.
- Keep JSON in guide pages valid against a named spec schema.

### Auth, errors, limits, and webhooks

- Authentication: name one credential, how to create and revoke it, and what access it inherits from its owner.
- Errors: list each status code once with its meaning. Separate "cannot see" (`404`) from "can see, cannot do" (`403`) and state the rule once.
- Errors: index every business error code on the Errors page, with its status, its cause, and what the caller should do.
- Errors: show the `requestId` that every response returns, and tell callers to quote it to support.
- Pagination: document the cursor envelope once, and use one wording for `cursor` and `recordsPerPage` on every list operation.
- Rate limits: publish the limits, their scope, the headers, and the retry behaviour.
- Versioning: say what counts as a breaking change, and how callers hear about changes.
- Versioning: say that response enums can gain values, and tell clients to handle unknown ones.
- Webhooks: document the envelope, one payload example per event, signature steps with a tested code sample, the timestamp tolerance, secret rotation, the timeout, retries, duplicates, ordering, and how to recover missed events.
- Webhooks: keep the event list on one page. Keep `webhooks:` entries in the spec for other tools and hide them with `x-fern-ignore: true`.

### Change marking and preview

- Before launch, get owner approval for each breaking change.
- After launch, never remove or rename a path, parameter, field, enum value, or `operationId`.
- Mark a replaced operation or field deprecated with `x-fern-availability`, and name its replacement in the first sentence.
- Mark text that waits for owner review with one machine-detectable marker, such as `<span data-draft>`. Show it on the preview site only.
- Mark an operation that is not yet callable with `x-fern-availability: in-development`. Remove the mark when it ships. Do not present it as a step in a working flow.
- Add a dated changelog entry for every change that is not prose only.

### Review and release

- Publish every merge to the default branch to a stable Fern preview URL (`fern generate --docs --preview --id staging`).
- Publish live only through a manual workflow that takes an explicit commit on the default branch. Do not keep a local publish command.
- Never publish a draft marker.
- Show the owner each change as before and after, one item at a time. Record the commit the owner reviewed, and ask for a re-review only of what changed since.
- Paste owner-supplied text verbatim.
- Before the first release, audit each operation in a table: internal equivalent, anything unusual for an integrator, and contradictions with the app or other pages.

## Verify

Run these gates on every pull request and again in the live publish job:

- Redocly and Spectral lint with zero errors, and the spec parses as YAML. Turn each written convention into a Spectral rule, such as the permission line and the `403` on role-gated operations.
- A sync check fails when a public operation is missing from `fern/docs.yml`, listed twice, or internal, or when a guide link points to a missing page.
- An example check fails when a guide-page JSON block breaks its schema.
- `fern check` passes.
- A draft-marker check fails on any marker in public content.
- After launch, `oasdiff breaking` against the default branch reports no breaking change.

A scheduled job and the live publish job run a contract test against a test deployment. It replays every read example and fails on a status or response body that breaks the spec.

For a wording-only change, prove that only prose changed by diffing the spec with all descriptions stripped.

After a live publish, fetch the changed pages with `curl -sL <page-url>.md` and confirm the new text. The CDN can serve the old page briefly, so retry once.

## Binds to a stack

The active stack pack identifies:

- where the API definition lives, and whether the backend generates or validates against it;
- the test deployment the contract test calls;
- the CI runner for the docs gates and the preview and publish workflows;
- the secret store for the Fern token.

## Interactions

- **Backend RESTful conventions:** the API shape, the cursor envelope, and the error envelope come from `apps/backend/CLAUDE.md`. Record any deliberate difference in the spec for that endpoint.
- **Base security:** never show a real key, secret, or personal data in an example.
- **test-mode:** test mode does not change the documented contract.
- **saas-billing:** source each `Plan requirement:` line from the entitlement catalog.
- **multi-tenancy:** state in Authentication which organisation a key belongs to and that it cannot reach another.
