# Luach MCP — initial adapter (draft)

This is a read-only MCP integration for the existing Luach calculation engine, based on main at 0.5.6. It does not change the zero-dependency library or reimplement any calendar or halachic calculation. Luach is very beta; it calculates, does not rule. See the root README, LICENSE, NOTICE and docs/halacha/choices.md.

## Local development

From the repository root, use Node 22.12+:

```sh
npm ci
npm run build
cd examples/mcp
npm ci
npm test
npm start
```

The local-only Streamable HTTP endpoint is http://127.0.0.1:3030/mcp. Use MCP Inspector or a compatible local client to initialize, list and call tools. The v2 MCP SDK handler supports both current and legacy stateless HTTP clients (see https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/serving/http.md).

| Tool | Purpose |
| --- | --- |
| luach_find_places | Resolve a city to explicit candidate IDs; do not silently choose an ambiguous city. |
| luach_day | Civil date at a place; Hebrew date, holidays, parsha, zmanim, candle lighting, fasts, optional learning. |
| luach_now | Instant at a place; Hebrew date after sunset, current/upcoming observance, fast, night, next zman and validity. |

Explicit supported opinion selections, candle minutes, Israel/diaspora override, high latitude fallback, Chanukah custom and naming locale are passed to the same library. Default locale is English for chat. Other omitted settings use Luach's defaults, not user decisions. Compact results retain sources in the document.sources table or on each zman; null is unknown, not false. City candidates may include duplicate geographic locations from the two datasets; do not treat duplicate records as independent evidence.

## Cloud plugin connection — not yet complete

No deployed MCP endpoint was found in the inspected repository. Do not expose this local example directly. Deploy the same adapter behind an HTTPS endpoint using the intended hosting environment. Before making the endpoint reachable: decide anonymous public calculation access versus authenticated access, validate Host/Origin, enforce body/concurrency/time/rate limits, audit dependencies and licenses, avoid logging queries/precise location, and verify protocol negotiation and tool schemas with a real remote client. Preserve the project's beta warning and provenance.

After the deployed MCP endpoint is verified, package a private ChatGPT plugin using the verified Streamable HTTP URL (not a guessed URL), plus Luach workflow guidance. Test live calls in ChatGPT and at least one other MCP client; verify location ambiguity, DST, sunset transition, high-latitude unknowns, Israel/diaspora and custom opinions. Keep version pinned; regenerate package lock and run dependency audit before deployment. No calendar writes, personal profiles, geolocation permission, or public plugin listing are part of this draft.

## Evidence status

Source inspected: main commit 8edb433a7bbf5b32cd40fb74e4d1794e627d6ee9 (README, package.json, examples/server, guides, place code). SDK API checked against published v2 HTTP guide. Runtime and end-to-end tests have not been run by the author of this draft because the execution environment cannot reach GitHub or npm. Review and run tests before merging; verify pinned dependency compatibility and commit a lockfile. No deployment or plugin installation is claimed.

## Verification follow-up

The separate GitHub Actions workflow builds the unmodified core, resolves the pinned adapter dependencies, executes the calculation and actual localhost HTTP protocol tests (legacy 2025-11-25 negotiation, tool discovery and calls, invalid input, Host/Origin rejection), checks high-severity npm advisories, and publishes the generated lockfile as an artifact. Commit and review that exact lockfile before releasing. This is a verification gate, not deployment. SDK reference: https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/serving/http.md. A remote service still requires verified hosting, security controls, and actual ChatGPT connection testing.

## Follow-up evidence

Run 49427228086 on 2c4bf004: MCP verification passed including the dependency audit after updating Zod; run 49427228075: core CI passed. The exact generated lockfile was retrieved from artifact 16827072998 and committed. Re-run on this new commit. This is a library example, not a claim that a consumer application is deployed; do not merge or deploy it as a competing production service.
