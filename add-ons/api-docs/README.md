# Add-on: Public API docs

This add-on covers the documentation site for an API used by external developers. It includes the API definition, guide pages, endpoint reference, examples, Try it functionality, change marking, review, and release.

It does not cover the API design itself. Paths, methods, requests, responses, pagination, errors, and status codes follow *RESTful conventions* in `apps/backend/CLAUDE.md`.

The default tooling is a hand-written OpenAPI 3.1 file, rendered by [Fern](https://buildwithfern.com) and linted by Redocly and Spectral.

Start a new docs repository from the [skeleton](scaffold/README.md). It already passes every gate in *Verify*.

## Prerequisites

The product provides a stable authentication mechanism for external callers, such as workspace API keys.

## Common rules

- Maintain a single hand-written `openapi.yaml` as the source of truth. Treat bundles, Swagger pages, and the rendered site as build outputs.
- Keep the docs in a dedicated repository or folder. Its `CLAUDE.md` links to this add-on and records only the commands and project-specific decisions.
- Document only existing product behaviour. Every endpoint, field, permission, ID format, numerical value, and example must come from the code or an owner decision. If a fact cannot be established, omit it and notify the owner.
- Use the terminology from the product's UI. Create a glossary mapping public names to internal names before documenting the first endpoint.
- Update the docs as part of the same change as the API implementation, and release both together. The implementing agent is responsible for keeping the docs up to date.
- Pin all CLI versions in commands and workflows.

## Implementation areas

### Information architecture

- Start with the following guide pages: Introduction, Authentication, Versioning, Pagination, Errors, Rate limits, Webhooks, and Changelog.
- Add an MCP page only if the product runs an MCP server. Provide one section per client, explain how to authenticate, and include guidance on tool approval and prompt injection. Clarify that Fern's docs-search MCP server is a separate server, or disable it.
- Order reference sections according to the user's workflow, so a demo can run from top to bottom.
- Order operations within each group: List, Create, Get, Update, Delete, followed by other actions.
- Merge single-operation groups into neighbouring groups. Split groups that require scrolling into sub-resource groups.
- Provide an overview page for each section that defines the resource and links to its operations.
- Include a `description` in every page's frontmatter. Fern uses it to build `llms.txt`.
- List every operation explicitly under `navigation` in `fern/docs.yml`. Set `skip-slug: true` on subsections to keep page URLs stable.
- Maintain public and internal operations in the same spec. Mark internal operations with `x-internal: true` and `x-fern-ignore: true`. Enforce both flags on every `/internal/` path using a Spectral rule.
- Publish the bundled OpenAPI file, excluding internal operations, at a stable URL. Link to it from the Introduction.
- Style the documentation site using the product's marketing website fonts, colours, and logo.

### Endpoint reference

- Follow the Stripe API reference, for example https://docs.stripe.com/api/customers/list.md and https://docs.stripe.com/api/subscriptions/list.md. State each fact once, where the reader expects to find it.
- Write each summary using a verb and a noun. Use a consistent verb for each action across the path, `operationId`, and summary.
- Limit each operation description to what the request does or returns, the default sort order, request-wide rules, meaningful caveats, and permission lines. A meaningful caveat is a behaviour that callers might not expect, such as an ID that changes with each upload.
- Mention a parameter in the operation description only when it changes the request's default behaviour, as Stripe's List subscriptions does with `status=canceled`. Do not repeat what a parameter does.
- State the rules a request must meet, such as the states that allow it, as rules: "You can archive a project only while it is active." Do not name HTTP statuses or error codes in operation or parameter descriptions. The operation's `400` or `409` response lists its business error codes. Keep facts about the whole request, such as all-or-nothing behaviour.
- Define allowed values, limits, and defaults using schema keywords. Explain each parameter once, in its own description: its meaning, units, applicable conditions and what happens when it is omitted. For `include`, list every value and what it adds.
- For every update operation, explain what happens when the caller omits a field.
- Describe every response field in its schema.
- End every operation description with a `Required permission:` line. Include a `Plan requirement:` line when the operation is restricted to specific plans.
- Declare every possible status code for each operation. Define shared response descriptions once as reusable components.
- Send several values of a list parameter by repeating the parameter. Set `explode: true` and say "Repeat the parameter for each value." Paths and IDs can contain commas, so do not use comma-separated values.
- Describe the API rather than the application's screens. Do not make assumptions about who calls an endpoint or why.
- Avoid statements that merely describe what the API does not do.
- In public text, mention only credentials and errors that public operations can use or return. Keep wording about internal credentials, such as the application's session tokens, on internal operations and their own hidden responses.
- Do not place a `description` alongside a `$ref`, as Fern ignores it.

### Examples and Try it

- Use a single, consistent, realistic dataset for all examples. Mask personal data and use generic filenames.
- Pre-fill only required fields.
- End the Introduction with a request that readers can copy and run, along with its expected response. Read the API key from an environment variable.
- Use the currently functional base URL.
- Ensure all JSON examples in guide pages conform to a named schema in the spec.

### Auth, errors, limits, and webhooks

- Authentication: identify a single credential type, explain how to create and revoke it, and describe the access it inherits from its owner.
- Errors: list each status code and its meaning once. Distinguish between inaccessible resources (`404`) and accessible resources for which the caller lacks permission to perform an action (`403`). State this rule once. Return `404` to a caller who cannot see the resource, so its existence stays hidden, and `403` to a caller who can see it but whose role or plan does not allow the action. In public text, describe `403` the standard way, as missing permission ("You do not have permission to perform this action."), without explaining visibility.
- Errors: state rules that apply to every request once, such as unknown fields returning `400`, rather than in each operation.
- Errors: list business error codes per endpoint, never in one long table. An operation that returns business codes inlines its `400` or `409` response: the description starts with "The `code` field gives the reason:", then one bullet per code with its cause and what to do. The response keeps the shared `Error` schema and uses a business code in its example. The Errors page lists only the general codes.
- Errors: document the `requestId` returned in every response and instruct callers to quote it when contacting support.
- Pagination: document the cursor envelope once and use consistent descriptions for `cursor` and `recordsPerPage` across all list operations.
- Rate limits: document the scope of the limits, any rate limit headers, and retry behaviour. Publish a number only if the owner commits to it, because lowering a published limit breaks clients.
- Versioning: define what constitutes a breaking change and explain how callers are notified of changes.
- Versioning: explain that response enums may gain new values and instruct clients to handle unknown values gracefully.
- Webhooks: document the envelope, one payload example per event, signature verification steps with a tested code sample, timestamp tolerance, secret rotation, timeout, retries, duplicate deliveries, event ordering, and recovery of missed events.
- Webhooks: maintain the event list on a single page. Retain `webhooks:` entries in the spec for other tools and hide them from Fern using `x-fern-ignore: true`.

### Change marking and preview

- Before launch, obtain owner approval for every breaking change.
- After launch, never remove or rename a path, parameter, field, enum value, or `operationId`.
- Mark superseded operations or fields as deprecated using `x-fern-availability`, and identify their replacements in the first sentence.
- Mark content awaiting owner review using a consistent, machine-detectable marker, such as `<span data-draft>`. Display this content only on the preview site.
- Mark operations that are not yet callable with `x-fern-availability: in-development`. Do not use `preview`. Remove the marker when the operation ships. Do not include these operations as steps in a working flow.
- Add a dated changelog entry for every change other than prose-only changes.

### Review and release

- Publish every merge to the default branch to a stable Fern preview URL (`fern generate --docs --preview --id staging`).
- Publish to the live site only through a manual workflow that requires an explicit commit on the default branch. Do not maintain a local publish command.
- Never publish content containing draft markers.
- Present each change to the owner individually, showing the before and after versions. Record the commit reviewed by the owner and request further review only for changes made since that commit.
- Use owner-supplied text verbatim.
- Before the first release, audit every operation in a table covering its internal equivalent, any unusual behaviour relevant to integrators, and any inconsistencies with the application or other documentation pages.

## Verify

Run the following validation gates on every pull request and again in the live publish job:

- Redocly and Spectral linting completes with zero errors, and the spec parses successfully as YAML. Enforce each written convention through a Spectral rule, such as the required permission line and the `403` response on role-gated operations.
- A synchronisation check fails if a public operation is missing from `fern/docs.yml`, an operation is listed more than once, an internal operation is listed, or a guide link points to a nonexistent page.
- An example validation check fails if a JSON block in a guide page does not conform to its schema.
- `fern check` passes.
- A draft-marker check fails if any draft marker appears in public content.
- After launch, `oasdiff breaking` reports no breaking changes against the default branch.

Run a contract test against a test deployment through both a scheduled job and the live publish job. The test replays every read example and fails if a returned status code or response body violates the spec.

For wording-only changes, verify that only prose has changed by comparing versions of the spec with all descriptions stripped.

After publishing to the live site, fetch the changed pages using `curl -sL <page-url>.md` and confirm that the updated text is present. The CDN may briefly serve stale content, so retry once if necessary.

## Binds to a stack

The active stack pack identifies:

- Where the API definition resides and whether the backend generates or validates against it.
- The test deployment used by the contract test.
- The CI runner used for documentation validation gates and preview and publish workflows.
- The secret store containing the Fern token.

## Interactions

- **Backend RESTful conventions:** the API structure, cursor envelope, and error envelope are defined in `apps/backend/CLAUDE.md`. Record any deliberate deviations in the spec for the relevant endpoint.
- **Base security:** never expose real keys, secrets, or personal data in examples.
- **test-mode:** test mode does not alter the documented API contract.
- **saas-billing:** derive each `Plan requirement:` line from the entitlement catalog.
- **multi-tenancy:** explain in Authentication which organisation an API key belongs to and clarify that it cannot access resources belonging to another organisation.
