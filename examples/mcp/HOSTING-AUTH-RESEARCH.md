# Luach hosted service, commercial use and MCP identity — feasibility note

2026-12-14 (US Eastern). Proposed direction, not an owner decision. No accounts, paid plans, deployments or public submissions authorized by this research note.

## Observed facts

- Root Luach 0.5.6 is Apache-2.0; NOTICE credits GeoNames CC-BY 4.0. Retain license/notice for redistribution. Already released open-source versions remain available under their license. Revenue can come from hosted service, integrations and optional account features; not exclusivity over already-open code.
- Luach is a stateless deterministic JS engine. No external model API is needed for calculations. Keep dependencies, authentication, storage and deployment outside core.
- OpenAI public plugin guidelines currently prohibit digital sales and subscription upgrades through the plugin. Existing subscribers may log in and access existing entitlements. No ChatGPT-specific surcharges or deliberately degraded feature parity. Billing on independent service; no checkout/upgrade funnel in plugin. Review again before submission. https://developers.openai.com/plugins/plugin-guidelines
- OAuth requirements: authorization code + S256 PKCE, protected-resource metadata and issuer discovery, audience/resource binding, scopes, token validation, refresh via offline_access when supported; CIMD preferred and DCR supported; tool-level OAuth supported with security schemes and challenge. https://developers.openai.com/plugins/build/auth ; https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt
- Cloudflare Workers: free 100k requests/day, 10 ms CPU per request; paid $5 base, 10M requests and 30M CPU-ms included per month, plus overage. Check current service terms and restrictions on free-service credit card processing. No measured Luach performance data yet. https://developers.cloudflare.com/workers/platform/pricing/ ; https://www.cloudflare.com/terms/ ; https://developers.cloudflare.com/agents/model-context-protocol/guides/remote-mcp-server/
- Google Cloud Run: request-based free allowance 2M requests/month, 180k vCPU-seconds and 360k GiB-seconds; billing account and egress/build/log costs remain relevant. Standard Node container minimizes adapter changes. https://cloud.google.com/run/pricing ; https://docs.cloud.google.com/free/docs/free-cloud-features
- Vercel Hobby is noncommercial; Pro paid. https://vercel.com/pricing
- Neon Free advertises Postgres, Functions and Managed Better Auth; 100 CU-hours, 1 GB storage and 5 GB egress per project. Managed OAuth provider is beta; verify interoperability and exact Functions quotas before committing. https://neon.com/pricing ; https://github.com/neondatabase/agent-skills/blob/main/skills/neon-auth/SKILL.md
- Auth0 Free: up to 25k monthly active users and Auth for MCP; vendor documentation describes CIMD and resource binding. Verify actual tenant feature availability, refresh and consent. https://auth0.com/pricing ; https://auth0.com/blog/registering-mcp-clients-with-cimd-in-auth0/
- Self-managed Better Auth OAuth provider is an alternative, with more operational responsibility. https://better-auth.com/docs/plugins/mcp

## Proposed decision gates

1. Keep calculation tools stateless, public or authenticated as owner elects, and add user profile storage only if needed. Separate public calculation routes from profile-scoped tools. No silent default to a user's religious practice; explicit inputs override saved choices. No persistent precise coordinates by default.
2. Benchmark Cloudflare Workers free (real CPU, not wall time; cold/warm place search, day/now, full city dataset, DST/holiday/high-latitude inputs, serialization, response size). Run same workload on a Node-compatible host (Cloud Run or Neon Functions). No justified final host preference until measurements and actual terms/quotas are checked.
3. Auth0 is first managed interoperability candidate (explicit OpenAI guide and free MCP entitlement); Neon Managed Better Auth second for integrated database/portability; self-managed Better Auth if control justifies operations. Test real ChatGPT and another MCP client, CIMD/DCR, PKCE, issuer/audience/expiry, refresh, revoked tokens, wrong scope, cross-user access. Do not implement homegrown token issuance.
4. Privacy: religious preferences can reveal sensitive beliefs; use explicit consent, least scopes, delete/export and retention, redact logs, avoid cross-user caching, no billing secrets in plugin. Review applicable privacy law and OpenAI sensitive-data rules before enabling persistent profiles.
5. Estimate hosting with measured CPU, request count including MCP protocol calls, response egress, and auth/database usage. Paid-plan activation requires owner decision. Do not assume free production service or SLA.
6. Verify dependencies and exact lockfile; keep beta warning and sources; no deployment before verification. Public directory review is separate from private plugin registration.

## Live implementation evidence

GitHub Actions run 49426539788: build, dependency install, core tests and real HTTP MCP tests passed; security audit failed for high severity Zod advisory GHSA-mrhx-c7xc-m3w5 (versions below 4.6.6). The log recommended 4.6.7; the same follow-up commit updates that pin, requiring a new successful run. Core CI run 49426539606 passed. No hosted endpoint, OAuth connection or runtime benchmark verified.


Follow-up: the patched dependency passed MCP verification and audit in run 49427228086; core CI 49427228075 passed. Preserve the exact resolved dependency lockfile. Production deployment and identity integration remain separate work.
