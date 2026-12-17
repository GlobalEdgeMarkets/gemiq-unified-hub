# Sources, limits and unsupported scoring claims

## Scope

Wording only; no scoring, tier, stored-data, API, styling or publishing changes. The memory update requested in item 4 is saved now; app edits await approval.

## Confirmed claim inventory

| Location | Existing text | Proposal |
|---|---|---|
| `src/lib/hub-page-copy.ts`, `home.methodology.body` | Every IQ is built on a peer-reviewed framework — so scores map to language your board already speaks. | Every IQ draws on recognised frameworks in its discipline — so scores map to language your board already speaks. |
| `PLAYBOOK.md:113` | do not present them as validated norms | Keep: this is a limitation, not a scoring credential. |
| Generated preview auth storage and PostHog audit comments | Origin/date values described as validated | Keep: technical validation, not user-visible scoring claims. |

A whole-repo search found no other affirmative claims that GEM.IQ scoring is peer-reviewed, validated, certified or accredited. Stored Messaging, combined methodology and report settings had no matches.

### Stored assessment content matches — not claims about GEM.IQ scoring

These are draft version 1 questions/options about the customer's own product, pricing or compliance, not credentials for GEM.IQ. Leave all of them unchanged; keys and option points remain untouched.

| Assessment / section | Matching question or option |
|---|---|
| GTMIQ / Technology Readiness | “How validated is your core technology or product functionality?”; “Validated in real environment” |
| GTMIQ / Commercial Readiness | “How validated is your pricing and business model?” |
| GTMIQ / Regulatory & Compliance Readiness | “Certified and audited” (answer about the customer's compliance) |
| ProductIQ / Packaging & Pricing | “How validated and transparent is your pricing model?” |
| ProductIQ / Regulatory & Compliance Readiness | “Certified and audited” (answer about the customer's compliance) |
| SalesIQ / Technology Readiness | “How validated is your core technology or product functionality?”; “Validated in real environment”; “SOC 2 / ISO certified” |
| SalesIQ / Commercial Readiness | “How validated is your enterprise pricing and ROI model?”; “Customer-validated ROI” |
| SalesIQ / Regulatory & Compliance Readiness | “Fully certified” (answer about the customer's compliance) |

Machine keys containing these words are not public claims and must not change. The stored-content inventory is reported only; no proposed data edits.

## Approved statement — insert verbatim

GEM.IQ assessments are built on publicly published frameworks — including NASA/DoD Technology and Manufacturing Readiness Levels, W3C Web Content Accessibility Guidelines, U.S. Customs and international trade rules, and established process-maturity models such as CMMI® — combined with GlobalEdgeMarkets' proprietary scoring methodology. Results are self-assessment indicators, not audits, certifications or appraisals. Formal ratings (for example, CMMI® appraisals or WCAG conformance audits) are conducted by authorized or accredited bodies and may require separate licensing; GEM can prepare your organization for them or connect you with qualified partners. CMMI® is a registered trademark of ISACA; GEM.IQ is not affiliated with or endorsed by ISACA, W3C, NASA or the U.S. Department of Defense.

## Every proposed app edit

### 1. `src/lib/hub-page-copy.ts`

Replace only `home.methodology.body` as listed above. Preserve its key, label and all other home wording. No stored Messaging rewrite is needed based on the read-only search.

### 2. `src/routes/methodology.tsx`

Add a separate section headed **Sources and limits**, after the existing Hub-wide methodology blocks and before the combined-score section. Its paragraph is exactly the approved statement. Use existing heading/body text styles, without changing other sections, their content or scoring displays. Keep the existing one-line maturity disclaimer.

### 3. `src/routes/docs_.market-entry-maturity-frameworks.tsx`

Replace the current footnote paragraph:

> CMMI® is a registered trademark of ISACA. GEM.IQ is not affiliated with or endorsed by ISACA, and GEM.IQ results are self-assessments, not CMMI appraisals or ratings. TRL and MRL are public readiness scales developed by NASA and the US Department of Defense.

with the approved statement verbatim. Keep its existing small/muted text classes and position above the footer. No other guide or metadata edits.

### 4. `src/routes/index.tsx` — home Footer only

Keep the existing one-line disclaimer unchanged. Add a link labeled **Methodology & sources** pointing to `/methodology` in the existing footer links, using their current styling. No other home changes.

### 5. `src/lib/iq-prompts.ts`

Keep the existing CMMI non-endorsement rule. Add this instruction followed by the approved statement:

> Include the following statement verbatim in report footers or disclaimer sections. It describes sources and limits; never present GEM.IQ scoring as certified, validated, peer-reviewed or a CMMI-based score.

Apply to sync, report and content prompts. Onboarding already incorporates sync, so it inherits the instruction and statement without another duplicate. Assessment apps receive this wording only when admins next send them these prompts; no standalone app is changed automatically. Preserve all other instructions and integration behavior.

## Memory — saved as requested

`/mnt/project/memory/constraint/maturity-trademarks.md` now includes the approved statement and banned scoring-claim words: **certified**, **validated**, **peer-reviewed**, **CMMI-based score**. Its index entry was updated. The restriction applies to claims about GEM.IQ scoring, not negative disclaimers or questions about the customer's own credentials.

## Verification after approval

- Check the newest build result and run existing tests.
- Preview: verify the replacement home copy, footer link navigation, separate Sources and limits section, and guide footnote.
- Confirm the statement matches the approved text exactly at every placement and in all four generated prompt outputs.
- Repeat the repo claim search; ensure only limitations, technical validation and the prompt ban remain.
- No new tests for static text or styling. No manifest/SDK changes, data writes, HubSpot calls or automatic publishing.

## Limits

This inventory covers the Hub repository and its stored wording, not WordPress or the six standalone assessment projects. The approved methodology wording is supplied by you; this task does not independently verify its framework-provenance or accreditation statements.
