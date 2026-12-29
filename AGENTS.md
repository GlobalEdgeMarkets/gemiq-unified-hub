<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## GEM.IQ — agent notes

[`PLAYBOOK.md`](./PLAYBOOK.md) is the authority. If anything here or in the code
disagrees with it, the Playbook wins — fix the code or update the Playbook, don't
leave them divergent.

### Catalog change checklist

Adding, retiring, renaming, or re-tracking an IQ means changing all of these in the
same pass:

1. `src/lib/iq-catalog.ts` — product entry, `DISPLAY_ORDER`, track.
2. `src/lib/hub/manifest.json` — `assessments` entry (+ `track`), bump `version` and
   `updated_at`.
3. `src/lib/hub/sdk.ts` — types if the manifest shape changed, then re-run
   `node scripts/mirror-sdk.mjs`. Never hand-edit `packages/hub-sdk/sdk.ts`.
4. `src/content/llms.txt` — the file LLMs read (served at /llms.txt by `src/routes/llms[.]txt.ts`); goes stale fastest.
5. `src/routes/sitemap[.]xml.ts` — product paths.
6. `PLAYBOOK.md` — §1 table and the version header.
7. MCP server (`src/lib/mcp/`) — nothing to hand-edit: tool descriptions and the
   `list_submissions` filter derive from `manifest.json` via
   `src/lib/mcp/live-iqs.ts`. After step 2, run the MCP manifest extractor so
   `.lovable/mcp/manifest.json` reflects the new catalog, and check that no tool
   description or `defineMcp` instruction string names an IQ by hand.

Retiring an IQ: add the key to `RETIRED_KEYS` in
`src/lib/hub/assessments/index.ts` and consume `LIVE_REGISTRY`. Do not hand-filter
at call sites. Keep the spec in `REGISTRY` so historical submissions still map.

### Known duplicate

- Auth checkout intent is classified in client-safe `src/lib/auth-checkout.ts`: only repeat trial requests may skip checkout for existing access, so paid unlocks and single purchases remain actionable.
- Hub credentialed CORS permits preview hosts only by exact allowlist in `src/lib/hub/http.ts`; never use preview-domain suffix matching, to prevent unrelated previews from reading authenticated responses.

`src/routes/sitemap[.]xml.ts` hardcodes product paths instead of deriving them from `IQ_PRODUCTS`.
Report, reset and e2e rules: see `src/lib/hub/AGENTS.md`.
- HubSpot calls go through `src/lib/hub/hubspot-transport.ts` (direct with HUBSPOT_SERVICE_KEY, else connector gateway) — one place decides auth/base URL.
- PostHog read-side (admin tracking audit) lives in src/lib/posthog-audit.server.ts using POSTHOG_PERSONAL_API_KEY (phx_, Query:Read); the connector's phc_ token is send-only.
- The IQ app registry (addresses, purge/status links, lifecycle, pause/notice) lives in the `hub_iq_apps` table via `src/lib/hub/app-control.server.ts`; "Delete user", health checks and the public manifest's `control` block all read it — never re-hardcode app addresses.
- Prompts handed to IQ apps (sync + onboarding) are generated from `src/lib/iq-prompts.ts`, so contract changes are made there once.
- Follow-up emails are sent by HubSpot workflows, not the Hub: the Hub only writes trigger fields (gem_assessment_submitted_at, gem_report_url, gem_report_locked, gem_entitlement, …) on every submit via buildContactProperties — never re-add Hub-side email sequences.
- Assessment content (questions/weights/tiers) lives in `hub_iq_content` as numbered versions (one draft, one published) via `src/lib/hub/content.server.ts`; the scoring rule is defined once in `src/lib/iq-content.ts` `computeScore` and restated in manifest `contracts.scoring_rule` — change both together.
- Admin (`src/routes/admin.tsx`) is a sidebar shell selecting pages via the `?section=` search param (NAV list); shared card/chip/result primitives live in `src/components/admin/ui.tsx`, and buttons show plain-language results, never raw JSON.
- The combined GEM.IQ score rule lives once in client-safe `src/lib/composite.ts` (`computeComposite`) and is restated in manifest `contracts.composite_rule`; weights/stages/min-for-stage and the Hub-wide methodology are stored in `hub_composite_settings` (singleton) via `src/lib/hub/composite.server.ts` — dashboard, HubSpot sync and /methodology all read it.
- Per-assessment methodology and "why we ask this" are optional fields on Hub content (`methodology`, `sections[].rationale`, `questions[].rationale`), so additive changes don't bump the manifest version.
- Plan tiers and limits come from manifest pricing.plans (tier, assessments_included); Stripe prices self-create from it via ensurePlanPrice, and Growth picks are stored in subscriptions.selected_assessments, enforced in submit.ts.
- MCP tool calls are reported to PostHog MCP Analytics by wrapping each tool with `withAnalytics` in `src/lib/mcp/analytics.ts` (mcp-js exposes no SDK server for `instrument()`); events flush before the handler returns because Workers stop right after.
- Brand messaging (Admin → Brand → Messaging) lives in `hub_messaging_versions` (one draft, one published numbered version of the whole set) via `src/lib/hub/messaging.server.ts`; merge/order/vocabulary rules in client-safe `src/lib/messaging.ts`; served Approved-only at `/api/public/messaging?property=`. It is a brand feed, not part of the IQ manifest contract, so it needs no manifest bump. Hub assessment pages overlay approved `iq.<key>.*` items via `applyIqCopy` and the home page reads approved `home.*` items via `makeCopy` in `src/lib/hub-page-copy.ts` (built-in text is the fallback in both), and prices in copy are `{price.*}` tokens filled from manifest pricing — never typed.
- Dimension keys come only from manifest `dimensions` (read via client-safe `src/lib/hub/dimensions.ts`); roll-ups and benchmarks group by key and merge across IQs only for `spine` keys — never join on titles, so renamed labels can't split or merge scores.
- HubSpot retries (scheduled job and Admin "Retry now") run through `runHubspotRetry` in `src/lib/hub/hubspot-retry.server.ts` and rebuild properties from the stored submission via `src/lib/hub/submission-properties.server.ts` (shared with submit), so retries never replay outdated mappings.
- Customer report choice: only `src/lib/customer-report.ts`.
- Return addresses: only `src/lib/return-url.ts`, no suffix matching.
- Sign-in routing: `nextStep` (auth-checkout.ts); plan aliases: plan-aliases.ts.
- HubSpot site tracking: only src/components/HubSpotTracking.tsx (prod hosts, not /admin).
- Access modes (free_score / card_trial / paid_only) and what covers a submission are decided only in client-safe `src/lib/access-mode.ts` (`decideAccess`, used by both submit and check-subscription); records live in `src/lib/hub/access.server.ts`. Restated in manifest `access` + `contracts.access_rule` — change together.
- Wording that depends on the access mode (buttons, notes, labels, refusal text, llms.txt lines, manifest `access.apps.*.copy`) comes only from client-safe `src/lib/access-wording.ts`; card_trial wording there must stay the pre-access-mode wording so switch-off reads unchanged.
- What a result may send to the browser is decided only in client-safe `src/lib/result-view.ts` (`cardDimensions`, `reportShape`): locked free results send score, tier and three gap names; trial/unpaid shapes must not change.
- Email lookups that mean one exact address use `exactEmailPattern` / `exactEmailRows` from `src/lib/email-match.ts`; never pass an address straight to `ilike()` ("_" and "%" are wildcards). Partial matching is only for Admin search filters.
