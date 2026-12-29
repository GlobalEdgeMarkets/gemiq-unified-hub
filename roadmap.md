# Roadmap — composite score, methodology, pricing

- [x] Combined score rule + Admin weights/stages page
- [x] Customer dashboard: weighted score, "X of 6 complete", locked tiles, next suggested
- [x] HubSpot fields: combined score, stage, next suggested assessment
- [x] Methodology: Hub-wide (Admin → Combined score) + per assessment (Questions & scoring) + public /methodology page
- [x] Content prompt updated to show methodology / "why we ask this"
- [x] Pricing Option B (Starter $179 / Growth $149 mo / Complete $249 mo or $2,490 yr) in billing + site

## TariffIQ fresh-user journey test
- [x] Prepare fresh-account preflight, manual purchase journey and evidence checklist
- [x] Create and validate safe recording/checkpoint scripts without changing app behavior
- [x] Deliver test kit; registration and payment performed by the tester

## Standalone IQ PostHog coverage
- [x] Verify ProductIQ, AITransformIQ and UXIQ tracking on their live domains: no customer PostHog ingestion observed
- [ ] Enable missing tracking in the three standalone projects — blocked: their checkouts are read-only from the Hub chat
- [ ] Confirm received pageviews — blocked until tracking is enabled and published in the standalone projects

## UXIQ launch address
- [x] Correct the Hub catalog, manifest, registry, and analytics audit to use the live UXIQ domain
- [x] Verify UXIQ links and sign-in context; leave publishing to the user

## Alejandro dashboard assessment visibility
- [x] Reproduce why the new-user dashboard shows only four assessments
- [x] Show every uncompleted live assessment, including ProductIQ and AITransformIQ, and verify as Alejandro

## UXIQ exact preview access
- [x] Allow only the named UXIQ preview hostname while preserving credentials and access checks
- [x] Verify subscription, profile and existing result reads (HTTP 200), signed-out profile denial (401), and regression tests; no publishing. Local preview intercepts OPTIONS, so preflight headers are covered by helper tests, not a live browser preflight.

## Trial report unlock checkout
- [x] Reproduce signed-in trial unlock and single-purchase redirects without charging a card
- [x] Restrict duplicate-checkout skipping to trial requests; 9 regression tests and signed-in browser routing passed with checkout intercepted (no payments or publishing)

## Dimension ID registry (manifest 1.12.0)
- [x] Manifest dimensions + crm_rule, report-only submit check, Admin health line, editor warning, key/spine roll-up, tests, docs

## HubSpot retry job
- [x] Shared retry runner, rebuild from submission, Admin "Retry now", tests
- [ ] Store JOB_SECRET in the database vault so the 5-minute schedule stops getting 403 (blocked: needs Alex to re-enter the secret value)
- [x] Item 2: Hub checkout for trial/purchase links with return, /unlock picker, finishing step, manifest 1.14.0, off switch CHECKOUT_RETURN_FLOW; report Stripe mode

## Public maturity-model trademark cleanup
- [x] Apply approved public wording, tier-label cleanup, disclaimers and IQ prompt rule
- [x] Verify public pages, metadata and existing tests (145 passed); do not publish

## Sources and limits follow-up
- [x] Replace the unsupported home claim, add the approved statement and footer link, and update IQ prompts and memory
- [x] Verify public wording, link navigation and all four generated prompts; 145 existing tests passed; do not publish

## Free score: per-assessment access modes (plan approved 2026-12-29)
- [x] Approval 1 (engine, switched off): database, Admin access setting and master switch, manifest 1.15.0, plan check, submit, lock rule, free link and Hub email check, restore on delete/reset, toolkit, app prompt, tests
- [x] Approval 2 (what people see): built, not published, switch still off. Locked free results show score, tier and three gap names only; wording follows the access mode; confirm-email message and page; Admin free-start counts.
- [ ] Turn "Free score" on and set launch modes in Admin; update the five apps one by one (waits for the owner to approve the switch-on wording, publish, and each app's update)
- [ ] HubSpot: add a "free" option to gem_entitlement and a free + locked follow-up workflow (needs separate approval; until then free results are sent as "None")

